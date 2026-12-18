// Run from project root with node tools/shop-test.cjs. No external requests.
const assert=require('node:assert/strict'),vm=require('node:vm'),read=f=>require('node:fs').readFileSync('js/'+f+'.js','utf8');
const node=()=>({querySelector:node,closest:node,setCustomValidity(){},scrollIntoView(){},classList:{add(){}},value:''});
const note=node(),f={dataset:{},querySelector:node,querySelectorAll:()=>[],reset(){}};
for (const key of 'kind name phone email website message product quantity destination fulfilment'.split(' ')) f[key]=node();
f.kind.options=[];f.kind.value='Rice order';f.name.value='Test';f.phone.value='0700000000';f.quantity.value='3';
const rows=[];
let ok=true;
const ctx={URLSearchParams,location:{search:''},window:{KANAM_CONFIG:{supabaseUrl:'https://example.invalid',supabaseAnonKey:'mock'}},crypto:require('node:crypto').webcrypto,document:{body:{dataset:{}},querySelector:s=>s==='#quote-form'?f:note},fetch:async (url,o)=>{rows.push(JSON.parse(o.body)[0]);return {ok,status:ok?201:500,json:async()=>({})}}};
vm.runInNewContext(read('data')+read('site').split('  layout();')[0]+'products=D.products;window.basket=basket;form();})();',ctx);
const submit=()=>f.onsubmit({preventDefault(){}});
(async()=>{
const p=ctx.window.KANAM_DEFAULTS.products[0];
f.product.value=p.name+' – '+p.size_kg+' kg';
f.fulfilment.value='Delivery';
await submit();assert.equal(rows.length,0);
f.destination.value='Test town';
await submit();assert.match(rows[0].message,/KL-[A-F0-9]{12}.*3 bags.*15 kg.*2,250.*Test town/);assert.match(note.innerHTML,/request received/);
f.fulfilment.value='Collection';ok=false;
await submit();assert.match(rows[1].message,/Collection/);assert(!rows[1].message.includes('Test town'));assert.match(note.innerHTML,/Open WhatsApp/);
for(const q of ['0','1.5','-1','']){f.quantity.value=q;await submit()}
assert.equal(rows.length,2);
f.quantity.value='1';p.price=null;assert.match(ctx.window.basket(f).summary,/Price to confirm/);
p.in_stock=false;assert.equal(ctx.window.basket(f),null);
f.kind.value='Other';ok=true;await submit();assert.equal(rows[2].product,'');assert.equal(rows[2].message,'');
console.log('Shop submission checks passed');
})().catch(e=>{console.error(e);process.exitCode=1});
