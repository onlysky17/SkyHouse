import assert from 'node:assert/strict'
import fs from 'node:fs'
import ts from 'typescript'
const source=fs.readFileSync(new URL('../../src/lib/customerCRM.ts', import.meta.url),'utf8')
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText
const { crmSearch, crmMoney }=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
const x={customer_name:'Đặng Ánh',phone:'0900000001'}
assert.equal(crmSearch(x,'dang anh'),true)
assert.equal(crmSearch(x,'+84 900 000 001'),true)
assert.equal(crmSearch(x,'000001'),true)
assert.equal(crmSearch(x,'other'),false)
assert.equal(crmMoney(null),'Chưa chốt')
assert.equal(crmMoney(0),'0đ')
console.log('PASS: name and phone search, explicit zero vs not finalized')
