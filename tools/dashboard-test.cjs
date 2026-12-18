const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync('js/portal.js','utf8');
function cut(a,b){const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)}
const code=[cut('const esc =','\n'),cut('const TABS =','let current ='),cut('function operations(','let dashboardRun'),cut('const num =','async function ledgerStatus'),cut('function roadCalc(','async function roadStatus')].join('\n');
const c={};vm.runInNewContext(code+`
let me,co;
function run(role,company,missing=false){
 me={role};co=company;
 const b={name:'A < B',sizes:[{size:5,bags:3,price:750}],price_kg:100};
 const p={name:'Test',payments:[{gross:10000,rate:5}]};
 const rice={b,c:ledgerCalc(b,[{bags:1,size_kg:5,paid:true},{bags:2,size_kg:5,paid:false}])};
 return operations(id=>allowed(TABS.find(t=>t.id===id)),{data:[{status:'new'}]},{data:[{status:'on_hire'}]},
 missing?{error:true}:rice,{p,c:roadCalc(p,[{qty:2,price:1250}])});
}`,c);
const sales=c.run('sales','kanam');
for (const t of ['2,250','1,500','9,500','2,500','7,000','A &lt; B','data-go="inquiries"','On hire']) assert(sales.includes(t),t);
assert(!c.run('editor','kanam').match(/KES|Customer requests|Rice ledger|Road works/));
assert(!c.run('admin','other').includes('Rice ledger'));
assert(c.run('admin','kanam',true).includes('Ledger unavailable'));
console.log('Dashboard role, company, error and amount checks passed');
