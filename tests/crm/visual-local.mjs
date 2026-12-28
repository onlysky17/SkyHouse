/* Run only against loopback Vite with fixture-only VITE_SUPABASE_URL and key.
   Set CRM_PLAYWRIGHT_MODULE to local playwright entry point and CHROMIUM_PATH
   to a local browser executable. All non-loopback requests are blocked. */
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
assert.ok(process.env.CRM_PLAYWRIGHT_MODULE && process.env.CHROMIUM_PATH)
const { chromium }=await import(pathToFileURL(process.env.CRM_PLAYWRIGHT_MODULE))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']})
const base='http://127.0.0.1:5199'
let calls=0
try {
 const context=await browser.newContext()
 await context.route('**/*',async route=>{
   const url=new URL(route.request().url())
   if (url.origin!==base) return route.abort()
   if (!url.pathname.startsWith('/rest/v1/')) return route.continue()
   if (url.pathname.endsWith('/crm_activation')) return route.fulfill({json:{id:1}})
   if (url.pathname.endsWith('/crm_customers')) return route.fulfill({json:[{phone:'0900000001',customer_name:'Khách minh họa (local)',order_count:3,purchase_count:1,total_spent:120000,unpriced_count:0,last_order_at:'2026-12-28T00:00:00Z',address:'Địa chỉ minh họa, không phải dữ liệu thật',note:'Giao buổi chiều'}]})
   if (url.pathname.endsWith('/crm_orders')) return route.fulfill({json:[{id:101,phone:'0900000001',status:'completed',created_at:'2026-12-28T00:00:00Z',final_total:120000,address:'Địa chỉ minh họa',items:[{name:'Món minh họa',qty:2,unit:'kg'}]}]})
   if (url.pathname.endsWith('/rpc/crm_save_note')) {calls++; assert.equal(route.request().postDataJSON().p_note,'Ghi chú local'); return route.fulfill({status:200,body:'null',contentType:'application/json'})}
   return route.abort()
 })
 const page=await context.newPage()
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 for (const width of [1440,768,320]) {
   await page.setViewportSize({width,height:900})
   await page.goto(base+'/tests/crm/visual-local.html')
   await page.getByRole('button',{name:/Khách minh họa/}).click()
   await page.getByText('Lịch sử đơn hàng').waitFor()
   await page.locator('.crmOrder').first().waitFor()
   await page.locator('.crmOrder summary').click()
   await page.getByText('Món minh họa · 2 kg').waitFor()
   await page.locator('#crm-note').fill('Ghi chú local')
   await page.getByRole('button',{name:'Lưu ghi chú'}).click()
   await page.getByText('Đã lưu ghi chú.').waitFor()
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'overflow at '+width)
   if(process.env.CRM_SCREENSHOT_DIR) await page.screenshot({path:process.env.CRM_SCREENSHOT_DIR+'/crm-'+width+'.png',fullPage:true})
 }
 assert.equal(calls,3)
 assert.deepEqual(errors,[])
 console.log('PASS: fixture-only rendered CRM, detail/history, explicit save (mock), no overflow at 1440/768/320, no page errors')
} finally {await browser.close()}
