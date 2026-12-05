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
  expires_at timestamptz not null default (now() + interval '30 days'),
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

-- Aprovação e concessão do plano ocorrem na mesma transação do banco.
create or replace function public.lopes_admin_decide_payment_order(
  p_order_id uuid,
  p_decision text,
  p_admin_user_id uuid,
  p_admin_note text default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.lopes_payment_orders%rowtype;
begin
  if p_decision not in ('approved', 'rejected') then
    raise exception 'Decisão inválida';
  end if;

  select * into v_order
  from public.lopes_payment_orders
  where id = p_order_id
  for update;

  if not found or v_order.status not in ('pending', 'under_review') then
    raise exception 'Pedido não existe ou já foi analisado';
  end if;
  if p_decision = 'approved' and v_order.status <> 'under_review' then
    raise exception 'O cliente precisa enviar a referência ou comprovante antes da aprovação';
  end if;

  update public.lopes_payment_orders
  set status = p_decision,
      reviewed_at = now(),
      reviewed_by = p_admin_user_id,
      admin_note = nullif(left(coalesce(p_admin_note, ''), 300), '')
  where id = p_order_id;

  if p_decision = 'approved' then
    insert into public.lopes_user_entitlements (user_id, user_email, plan, active, source_order_id, updated_at)
    values (v_order.user_id, v_order.user_email, 'pro', true, v_order.id, now())
    on conflict (user_id, plan) do update
      set user_email = excluded.user_email,
          active = true,
          expires_at = now() + interval '30 days',
          source_order_id = excluded.source_order_id,
          updated_at = now();
  end if;

  return jsonb_build_object('order_id', v_order.id, 'status', p_decision);
end;
$$;

revoke all on function public.lopes_admin_decide_payment_order(uuid, text, uuid, text) from public, anon, authenticated;
grant execute on function public.lopes_admin_decide_payment_order(uuid, text, uuid, text) to service_role;

alter table public.lopes_user_entitlements add column if not exists expires_at timestamptz not null default (now() + interval '30 days');
