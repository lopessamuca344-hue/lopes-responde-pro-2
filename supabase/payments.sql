-- Lopes Responde Pro: pagamentos PIX manuais e liberação controlada pelo Administrador Master.
-- Execute este arquivo no SQL Editor do projeto Supabase correto.
create extension if not exists pgcrypto;

create table if not exists public.lopes_payment_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  user_email text not null,
  plan text not null check (plan = 'pro'),
  amount_cents integer not null check (amount_cents = 1990),
  status text not null default 'pending' check (status in ('pending','under_review','approved','rejected')),
  proof_reference text,
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by uuid,
  admin_note text,
  created_at timestamptz not null default now()
);
create index if not exists lopes_payment_orders_user_created_idx
  on public.lopes_payment_orders(user_id, created_at desc);
create index if not exists lopes_payment_orders_status_created_idx
  on public.lopes_payment_orders(status, created_at desc);

create table if not exists public.lopes_user_entitlements (
  user_id uuid not null,
  user_email text not null,
  plan text not null check (plan = 'pro'),
  active boolean not null default true,
  source_order_id uuid not null references public.lopes_payment_orders(id),
  updated_at timestamptz not null default now(),
  primary key (user_id, plan)
);

alter table public.lopes_payment_orders enable row level security;
alter table public.lopes_user_entitlements enable row level security;
-- Sem políticas para acesso público/anon: somente a API de servidor com service-role acessa estas tabelas.

-- Comprovantes ficam em bucket privado; somente a API de servidor usa service-role para upload/leitura.
alter table public.lopes_payment_orders add column if not exists receipt_path text;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lopes-payment-proofs', 'lopes-payment-proofs', false, 3145728, array['image/jpeg','image/png','application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 3145728, allowed_mime_types = excluded.allowed_mime_types;
