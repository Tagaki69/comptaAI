-- Create a bucket for storing documents
insert into storage.buckets (id, name, public)
values ('documents', 'documents', true)
on conflict (id) do nothing;

-- Create a table to store processed document metadata and results
create table if not exists public.processed_documents (
  id uuid default gen_random_uuid() primary key,
  filename text not null,
  storage_path text not null,
  upload_date timestamp with time zone default timezone('utc'::text, now()) not null,
  status text not null default 'pending', -- 'pending', 'processing', 'completed', 'error'
  extracted_data jsonb, -- Stores the full AI result
  error_message text
);

-- Enable RLS (optional, but good practice)
alter table public.processed_documents enable row level security;

-- Policy to allow public read access (for simplicity in this demo, adjust for production)
create policy "Allow public read access"
  on public.processed_documents for select
  using (true);

-- Conversations table
create table if not exists public.conversations (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Messages table
create table if not exists public.messages (
  id uuid default gen_random_uuid() primary key,
  conversation_id uuid references public.conversations(id) on delete cascade not null,
  role text not null, -- 'user' or 'assistant'
  content text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS for new tables
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

-- Policies (Public access for demo)
-- Drop existing policies to avoid errors on re-run (or use DO blocks, but dropping is simpler for dev)
drop policy if exists "Allow public read access conversations" on public.conversations;
create policy "Allow public read access conversations"
  on public.conversations for select using (true);

drop policy if exists "Allow public insert access conversations" on public.conversations;
create policy "Allow public insert access conversations"
  on public.conversations for insert with check (true);

drop policy if exists "Allow public delete access conversations" on public.conversations;
create policy "Allow public delete access conversations"
  on public.conversations for delete using (true);

drop policy if exists "Allow public read access messages" on public.messages;
create policy "Allow public read access messages"
  on public.messages for select using (true);

drop policy if exists "Allow public insert access messages" on public.messages;
create policy "Allow public insert access messages"
  on public.messages for insert with check (true);
