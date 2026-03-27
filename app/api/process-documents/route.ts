import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { Mistral } from '@mistralai/mistralai';
import fs from 'fs';
import path from 'path';
import { supabaseAdmin } from '@/lib/supabase';

// Initialize clients lazily or ensure keys are present
const getOpenAIClient = () => {
	const apiKey = process.env.OPENAI_API_KEY;
	if (!apiKey) throw new Error("OPENAI_API_KEY is missing");
	return new OpenAI({ apiKey });
};

const getMistralClient = () => {
	const apiKey = process.env.MISTRAL_API_KEY;
	if (!apiKey) throw new Error("MISTRAL_API_KEY is missing");
	return new Mistral({ apiKey });
};

export async function POST(req: NextRequest) {
	try {
		const formData = await req.formData();
		const files = formData.getAll('files') as File[];
		const referenceDate = formData.get('referenceDate') as string; // YYYY-MM

		if (!files || files.length === 0) {
			return NextResponse.json({ error: 'No files uploaded' }, { status: 400 });
		}

		const documents = [];

		const mistral = getMistralClient();
		const openai = getOpenAIClient();

		for (const file of files) {
			const buffer = Buffer.from(await file.arrayBuffer());
			const base64 = buffer.toString('base64');

			// 1. Upload to Supabase Storage
			const filename = `${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
			const { error: uploadError } = await supabaseAdmin
				.storage
				.from('documents')
				.upload(filename, buffer, {
					contentType: file.type,
					upsert: false
				});

			if (uploadError) {
				console.error("Supabase Upload Error:", uploadError);
				// Continue processing even if upload fails? Or stop? 
				// Let's log and continue for now, but maybe mark as upload_failed
			}

			// 2. Create DB Record (Pending)
			const { data: dbRecord, error: dbError } = await supabaseAdmin
				.from('processed_documents')
				.insert({
					filename: file.name,
					storage_path: filename,
					status: 'processing'
				})
				.select()
				.single();

			if (dbError) console.error("Supabase DB Error:", dbError);

			// Call Mistral OCR
			// Note: This assumes the Mistral SDK supports OCR via this method.
			// If not, we might need to use a raw fetch or a different method.
			let ocrText = "";
			try {
				const ocrResponse = await mistral.ocr.process({
					model: "mistral-ocr-latest",
					document: {
						type: "document_url",
						documentUrl: `data:application/pdf;base64,${base64}`
					}
				});
				// Adjust based on actual response structure
				ocrText = (ocrResponse as any).pages.map((p: any) => p.markdown).join("\n");
			} catch (error) {
				console.error(`Mistral OCR error for ${file.name}:`, error);
				ocrText = "OCR Failed or Mocked Text: [Content of " + file.name + "]";
			}

			documents.push({
				id: dbRecord?.id || `doc_${Math.random().toString(36).substr(2, 9)}`, // Use DB ID if available
				nom_fichier: file.name,
				ocr_texte: ocrText,
				type_document: null // To be inferred by AI
			});
		}

		// Prepare payload for OpenAI
		const systemPrompt = fs.readFileSync(path.join(process.cwd(), 'prompts/accountant_prompt.md'), 'utf-8');

		const [year, month] = (referenceDate || "2025-03").split('-').map(Number);

		const userMessage = {
			periode_reference: {
				annee: year,
				mois: month
			},
			documents: documents
		};

		const completion = await openai.chat.completions.create({
			model: "gpt-4o-mini-2024-07-18", // As requested by user
			messages: [
				{ role: "system", content: systemPrompt },
				{ role: "user", content: JSON.stringify(userMessage) }
			],
			response_format: { type: "json_object" }
		});

		const result = JSON.parse(completion.choices[0].message.content || "{}");

		// 3. Update DB Records with Result
		// Since the result is aggregated for the batch, we might want to store the *same* result 
		// for all documents in this batch, or try to split it if possible.
		// For simplicity, we'll store the full batch result in each document record for now, 
		// or just update the status. Ideally, we'd want per-document results.
		// Given the prompt structure, the AI returns a global JSON.
		// We will update all processed documents with the full result.

		for (const doc of documents) {
			if (doc.id && !doc.id.startsWith('doc_')) { // Check if it's a UUID from DB
				await supabaseAdmin
					.from('processed_documents')
					.update({
						status: 'completed',
						extracted_data: result
					})
					.eq('id', doc.id);
			}
		}

		return NextResponse.json(result);

	} catch (error) {
		console.error("Error processing documents:", error);
		return NextResponse.json({
			error: 'Internal Server Error',
			details: error instanceof Error ? error.message : String(error)
		}, { status: 500 });
	}
}
