-- CUSTOMER-CRM-001. Source only; production application and exclusion marking
-- require separate Owner authorization. Existing orders/stock are untouched.
begin;

create function public.crm_normalize_phone(value text)
returns text language sql immutable strict security invoker set search_path = '' as $$
  select case
    when digits ~ '^84[35789][0-9]{8}$' then '0' || substring(digits from 3)
    when digits ~ '^0084[35789][0-9]{8}$' then '0' || substring(digits from 5)
    when digits ~ '^[0-9]{8,15}$' then digits
    else null
  end
  from (select regexp_replace(value, '[^0-9]', '', 'g') as digits) cleaned;
$$;
revoke all on function public.crm_normalize_phone(text) from public, anon, authenticated;
grant execute on function public.crm_normalize_phone(text) to authenticated;

-- Only an explicitly authorized database operator may mark known test orders.
-- No global ID blacklist, heuristic detection, deletion or order mutation.
create table public.crm_excluded_orders (
  order_id bigint primary key references public.orders(id) on delete cascade,
  reason text not null check (length(btrim(reason)) between 1 and 500),
  created_at timestamptz not null default now()
);
alter table public.crm_excluded_orders enable row level security;
revoke all on public.crm_excluded_orders from public, anon, authenticated;
grant select on public.crm_excluded_orders to authenticated;
create policy crm_exclusions_read on public.crm_excluded_orders for select
  to authenticated using ((select auth.uid()) is not null and coalesce((select auth.jwt()->>'is_anonymous'), 'false') = 'false');

-- Fail closed until the Owner's known test-order exclusion review is recorded.
-- Fresh environments also explicitly acknowledge that there are no test orders.
create table public.crm_activation (
  id integer primary key check (id = 1),
  reviewed_at timestamptz not null default now()
);
alter table public.crm_activation enable row level security;
revoke all on public.crm_activation from public, anon, authenticated;
grant select on public.crm_activation to authenticated;
create policy crm_activation_read on public.crm_activation for select to authenticated
  using ((select auth.uid()) is not null and coalesce((select auth.jwt()->>'is_anonymous'), 'false') = 'false');

create view public.crm_orders with (security_invoker = true) as
select o.id, public.crm_normalize_phone(o.customer_phone) as phone,
  o.customer_name, o.status, o.created_at, o.final_total,
  o.subtotal_known, o.has_contact_price, o.shipping_fee, o.items,
  case when o.customer_note like 'Giao tận nơi · Địa chỉ: %'
       then nullif(btrim(split_part(substr(o.customer_note, length('Giao tận nơi · Địa chỉ: ') + 1), ' · Ghi chú:', 1)), '')
       else null end as address
from public.orders o
where (select auth.uid()) is not null and coalesce((select auth.jwt()->>'is_anonymous'), 'false') = 'false'
  and exists (select 1 from public.crm_activation where id = 1)
  and public.crm_normalize_phone(o.customer_phone) is not null
  and not exists (select 1 from public.crm_excluded_orders e where e.order_id = o.id);
revoke all on public.crm_orders from public, anon, authenticated;
grant select on public.crm_orders to authenticated;

create table public.crm_customer_notes (
  phone text primary key check (phone = public.crm_normalize_phone(phone) and public.crm_normalize_phone(phone) is not null),
  note text not null default '' check (length(note) <= 2000)
);
alter table public.crm_customer_notes enable row level security;
revoke all on public.crm_customer_notes from public, anon, authenticated;
grant select, insert on public.crm_customer_notes to authenticated;
grant update (note) on public.crm_customer_notes to authenticated;
create policy crm_notes_read on public.crm_customer_notes for select to authenticated
  using ((select auth.uid()) is not null and coalesce((select auth.jwt()->>'is_anonymous'), 'false') = 'false' and exists (select 1 from public.crm_orders o where o.phone = crm_customer_notes.phone));
create policy crm_notes_insert on public.crm_customer_notes for insert to authenticated
  with check ((select auth.uid()) is not null and coalesce((select auth.jwt()->>'is_anonymous'), 'false') = 'false' and exists (select 1 from public.crm_orders o where o.phone = crm_customer_notes.phone));
create policy crm_notes_update on public.crm_customer_notes for update to authenticated
  using ((select auth.uid()) is not null and coalesce((select auth.jwt()->>'is_anonymous'), 'false') = 'false' and exists (select 1 from public.crm_orders o where o.phone = crm_customer_notes.phone))
  with check ((select auth.uid()) is not null and coalesce((select auth.jwt()->>'is_anonymous'), 'false') = 'false' and exists (select 1 from public.crm_orders o where o.phone = crm_customer_notes.phone));

create function public.crm_save_note(p_phone text, p_note text)
returns void language sql security invoker set search_path = '' as $$
  insert into public.crm_customer_notes(phone, note) values (p_phone, p_note)
  on conflict (phone) do update set note = excluded.note;
$$;
revoke all on function public.crm_save_note(text,text) from public, anon, authenticated;
grant execute on function public.crm_save_note(text,text) to authenticated;

create view public.crm_customers with (security_invoker = true) as
with totals as (
  select phone, count(*) as order_count,
    count(*) filter (where status = 'completed') as purchase_count,
    case when count(*) filter (where status = 'completed') = 0 then 0
         else sum(final_total) filter (where status = 'completed') end as total_spent,
    count(*) filter (where status = 'completed' and final_total is null) as unpriced_count,
    max(created_at) as last_order_at
  from public.crm_orders group by phone
), names as (
  select distinct on (phone) phone, customer_name
  from public.crm_orders where btrim(customer_name) <> ''
  order by phone, created_at desc, id desc
), addresses as (
  select distinct on (phone) phone, address
  from public.crm_orders where address is not null and status <> 'cancelled'
  group by phone, address
  order by phone, count(*) desc, max(created_at) desc, address
)
select t.*, coalesce(n.customer_name,'') as customer_name, a.address, coalesce(c.note,'') as note
from totals t left join names n using (phone) left join addresses a using (phone)
left join public.crm_customer_notes c using (phone);
revoke all on public.crm_customers from public, anon, authenticated;
grant select on public.crm_customers to authenticated;

commit;
