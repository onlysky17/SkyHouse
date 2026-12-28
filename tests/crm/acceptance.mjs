/* Isolated in-memory PostgreSQL WASM only. No network/database credentials.
   Install @electric-sql/pglite@0.3.15 OUTSIDE the repository and set
   CRM_PGLITE_DIST to its dist directory. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
const dist = process.env.CRM_PGLITE_DIST
assert.ok(dist, 'Set CRM_PGLITE_DIST to local PGlite dist directory')
const { PGlite } = await import(pathToFileURL(path.join(dist,'index.js')))
const { pgcrypto } = await import(pathToFileURL(path.join(dist,'contrib/pgcrypto.js')))
const db = await PGlite.create({ extensions:{pgcrypto} })
const read = file => fs.readFileSync(new URL('../../'+file,import.meta.url),'utf8')
const rows = async sql => (await db.query(sql)).rows
const reject = async sql => assert.rejects(() => db.exec(sql), /permission denied|row-level security|check constraint/i)
try {
  await db.exec('create role anon; create role authenticated; grant usage on schema public to anon, authenticated;')
  await db.exec(read('tests/inventory/bootstrap.sql'))
  await db.exec(`create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;`)
  await db.exec(read('supabase/schema.sql'))
  // Only isolated, ephemeral fixtures. Install before inventory so old orders are legacy.
  await db.exec(`insert into public.orders (id, customer_name, customer_phone, status, final_total, created_at, customer_note)
   values (101,'Test A','090 000 0001','completed',100,'2026-01-01','Giao tận nơi · Địa chỉ: A'),
   (102,'Test A','+84 900 000 001','completed',null,'2026-01-02','Giao tận nơi · Địa chỉ: A · Ghi chú: hello'),
   (103,'Test A','0084900000001','completed',0,'2026-01-03','Giao tận nơi · Địa chỉ: B'),
   (104,'Test A latest','0900000001','new',500,'2026-01-04','Tự đến lấy · Ghi chú: Địa chỉ: false'),
   (105,'Test A','0900000001','cancelled',900,'2026-01-03','Giao tận nơi · Địa chỉ: C'),
   (106,'Excluded fixture','0900000002','completed',9999,'2026-01-04','Giao tận nơi · Địa chỉ: TEST'),
   (107,'No phone','abc','completed',5,'2026-01-04',''),
   (108,'New only','0900000003','new',null,'2026-01-04',''),
   (109,'No finalized amount','0900000004','completed',null,'2026-01-04','');`)
  await db.exec(read('supabase/migrations/20260917_add_order_tracking_rpc.sql'))
  await db.exec(read('supabase/migrations/20261002_merge_pending_storefront_orders.sql'))
  await db.exec(read('supabase/migrations/20261002_harden_pending_order_merge_key.sql'))
  await db.exec(read('supabase/migrations/20261007_inventory_management.sql'))
  await db.exec(read('supabase/migrations/20261228071111_customer_crm.sql'))
  await db.exec("insert into public.crm_excluded_orders(order_id,reason) values (106,'isolated fixture')")
  await db.exec("set role anon")
  for (const relation of ['crm_orders','crm_customers','crm_customer_notes','crm_excluded_orders','crm_activation']) await reject('select * from public.'+relation)
  await reject("insert into public.crm_customer_notes values ('0900000001','bad')")
  await reject("select public.crm_normalize_phone('0900000001')")
  await reject("select public.crm_save_note('0900000001','bad')")
  await db.exec("reset role; set role authenticated;")
  assert.equal((await rows('select * from public.crm_customers')).length,0,'missing JWT subject cannot read')
  await db.exec("select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false)")
  await db.exec(`select set_config('request.jwt.claims','{"is_anonymous":true}',false)`)
  assert.equal((await rows('select * from public.crm_customers')).length,0,'anonymous auth session cannot read')
  await reject("insert into public.crm_customer_notes values ('0900000001','bad')")
  await db.exec(`select set_config('request.jwt.claims','{"is_anonymous":false}',false)`)
  assert.equal((await rows('select * from public.crm_customers')).length,0,'not activated: fail closed')
  await reject('insert into public.crm_activation(id) values (1)')
  await db.exec('reset role; insert into public.crm_activation(id) values(1); set role authenticated')
  const all=await rows('select * from public.crm_customers order by phone')
  assert.equal(all.length,3)
  const a=all[0]
  assert.equal(a.phone,'0900000001')
  assert.equal(a.customer_name,'Test A latest')
  assert.equal(Number(a.order_count),5)
  assert.equal(Number(a.purchase_count),3)
  assert.equal(Number(a.total_spent),100)
  assert.equal(Number(a.unpriced_count),1)
  assert.equal(a.address,'A')
  assert.equal(Number(all[1].total_spent),0)
  assert.equal(all[2].total_spent,null)
  assert.deepEqual((await rows("select id from public.crm_orders where phone='0900000001' order by id")).map(r=>Number(r.id)),[101,102,103,104,105])
  await db.exec("select public.crm_save_note('0900000001','first')")
  await db.exec("select public.crm_save_note('0900000001','updated')")
  assert.equal((await rows("select note from public.crm_customers where phone='0900000001'"))[0].note,'updated')
  await reject("insert into public.crm_customer_notes values ('0900000002','excluded')")
  await reject("insert into public.crm_customer_notes values ('0900000001',repeat('a',2001)) on conflict(phone) do update set note=excluded.note")
  await reject("update public.crm_customer_notes set phone='0900000003'")
  await reject("delete from public.crm_customer_notes")
  await reject("insert into public.crm_excluded_orders values(101,'bad',now())")
  await reject("update public.crm_orders set final_total=0")
  await db.exec('reset role; set role anon')
  const tracked=(await rows("select * from public.track_order(101,'0900000001')"))[0]
  assert.ok(tracked && !('note' in tracked) && !('admin_note' in tracked))
  await db.exec('reset role')
  assert.equal(Number((await rows('select count(*) from public.orders'))[0].count),9)
  assert.equal(Number((await rows('select count(*) from public.inventory_movements'))[0].count),0)
  assert.equal(Number((await rows('select count(*) from public.admin_order_reads'))[0].count),0)
  console.log('PASS: actual schema + inventory/checkout migrations + CRM SQL; grouping, completed/final totals, address, test exclusions, history, RLS/permissions, no changes to order/read/stock rows')
} finally { await db.close() }
