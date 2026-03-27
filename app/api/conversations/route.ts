import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET() {
	try {
		const { data, error } = await supabaseAdmin
			.from('conversations')
			.select('*')
			.order('created_at', { ascending: false });

		if (error) throw error;

		return NextResponse.json(data);
	} catch (error: any) {
		return NextResponse.json({ error: error.message }, { status: 500 });
	}
}

export async function POST(req: Request) {
	try {
		const { title } = await req.json();
		const { data, error } = await supabaseAdmin
			.from('conversations')
			.insert([{ title }])
			.select()
			.single();

		if (error) throw error;

		return NextResponse.json(data);
	} catch (error: any) {
		return NextResponse.json({ error: error.message }, { status: 500 });
	}
}

export async function DELETE(req: Request) {
	try {
		const { searchParams } = new URL(req.url);
		const id = searchParams.get('id');

		if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

		const { error } = await supabaseAdmin
			.from('conversations')
			.delete()
			.eq('id', id);

		if (error) throw error;

		return NextResponse.json({ success: true });
	} catch (error: any) {
		return NextResponse.json({ error: error.message }, { status: 500 });
	}
}
