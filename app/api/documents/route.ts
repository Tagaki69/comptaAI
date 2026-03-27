import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
	try {
		const { data, error } = await supabaseAdmin
			.from('processed_documents')
			.select('id, filename, upload_date, storage_path, extracted_data')
			.eq('status', 'completed')
			.order('upload_date', { ascending: false });

		if (error) {
			console.error("Supabase Fetch Error:", error);
			return NextResponse.json({ error: 'Failed to fetch documents' }, { status: 500 });
		}

		return NextResponse.json(data);

	} catch (error) {
		console.error("Error fetching documents:", error);
		return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
	}
}

export async function DELETE(req: Request) {
	try {
		const { searchParams } = new URL(req.url);
		const id = searchParams.get('id');

		if (!id) {
			return NextResponse.json({ error: 'Missing id' }, { status: 400 });
		}

		// 1. Get storage path
		const { data: doc, error: fetchError } = await supabaseAdmin
			.from('processed_documents')
			.select('storage_path')
			.eq('id', id)
			.single();

		if (fetchError) {
			return NextResponse.json({ error: 'Document not found' }, { status: 404 });
		}

		// 2. Delete from Storage
		if (doc.storage_path) {
			const { error: storageError } = await supabaseAdmin
				.storage
				.from('documents')
				.remove([doc.storage_path]);

			if (storageError) console.error("Storage delete error:", storageError);
		}

		// 3. Delete from DB
		const { error: deleteError } = await supabaseAdmin
			.from('processed_documents')
			.delete()
			.eq('id', id);

		if (deleteError) {
			return NextResponse.json({ error: 'Failed to delete document' }, { status: 500 });
		}

		return NextResponse.json({ success: true });

	} catch (error) {
		console.error("Error deleting document:", error);
		return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
	}
}
