import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const load=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const demo=['COMPTABLE','INSTANTANE','PREVISIONNEL'].map((k,i)=>({
 name:'SOLDE '+k+' au 01/01/2025',balance_type:['CLBD','XPCD','OTHR'][i],
 balance_amount:{currency:'EUR',amount:['23','21.50','-4.00'][i]},reference_date:'2025-01-01'}));
const balances=process.argv[2]?JSON.parse(readFileSync(process.argv[2])):demo;
let payload={version:1,balances,at:new Date().toISOString(),tag:'a'.repeat(64),operations:process.argv[3]?readFileSync(process.argv[3],'utf8').trim():'Test\nDébitée le 01/01/2025\n-1,50 €'};
let cfg=JSON.stringify({book:'sheet',tag:payload.tag,id:'file',account:'account'}),raw='',writes=0;
const user={getEmail:()=> 'owner'},file={isTrashed:()=>false,getName:()=>'budgetsoft-hello.json',getOwner:()=>user,getSharingAccess:()=>1,getSize:()=>1500,getEditors:()=>[],getViewers:()=>[],getBlob:()=>({getDataAsString:()=>JSON.stringify(payload)})};
const ss={getOwner:()=>user,getId:()=>'sheet',getSheetByName:n=>{
 assert.ok(['Comptes','Hello_Soldes'].includes(n));
 return {getDataRange:()=>({getValues:()=>[[],['account','','','',true]]}),
 getRange:r=>{assert.equal(r,'A12:A300');return {getValues:()=>[[raw]],setValues:v=>{writes++;raw=v[0][0]}}}};
}};
const ctx={Session:{getActiveUser:()=>user,getEffectiveUser:()=>user},PropertiesService:{getUserProperties:()=>({getProperty:()=>cfg,setProperty:(k,v)=>cfg=v})},
 SpreadsheetApp:{getActiveSpreadsheet:()=>ss,openById:()=>ss,flush(){}},DriveApp:{Access:{PRIVATE:1},getFileById:()=>file},
 LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},Utilities:{formatDate:()=> '2099-12-31'},convertirBooleen_:Boolean};
vm.runInNewContext(load('appscript/HelloSync.gs'),ctx);
const sync=ctx.budgetSoftHelloRead;
const first=sync();
assert.equal(first.operations,payload.operations);
assert.equal(ctx.bsHelloRefresh_({triggerUid:'1'}).at,first.at);
assert.equal(writes,1);
for(const patch of [{tag:'b'.repeat(64)},{balances:balances.slice(0,2)},{balances:[...balances,balances[0]]},{at:'2010-01-01T00:00:00.000Z'},{operations:'=X'+payload.operations}]){
 const original=payload; payload={...original,...patch};assert.throws(sync);payload=original;
}
file.getViewers=()=>[user];assert.throws(sync);assert.equal(writes,1);
console.log('OK · lecture, déclencheur, réimport, compte, format, ancienneté, confidentialité.',first.operations.split('\n').length/3,'mouvements');
const elements={};
function element(){
 return {children:[],style:{},classList:{contains:()=>true},before(){},append(...nodes){this.children.push(...nodes)},replaceChildren(){this.children=[]},addEventListener(){},click(){this.onclick?.()}};
}
const buttons=[element(),element()],status=element();
const document={
 addEventListener:(name,fn)=>fn(),
 createElement:()=>Object.assign(element(),{querySelectorAll:()=>buttons,querySelector:s=>s==='span'?status:document.getElementById(s.slice(1))}),
 getElementById:id=>elements[id]??=element()
};
const run={withSuccessHandler(fn){this.fn=fn;return this},withFailureHandler(){return this},budgetSoftHelloRead(){this.fn(first)}};
let analyse=0;
document.getElementById('hello-bank-analyze').onclick=()=>analyse++;
vm.runInNewContext(load('appscript/HelloSyncUI.html').split('<script>')[1].split('</script>')[0],
 {document,MutationObserver:class{observe(){}},google:{script:{run}},state:{data:{}},ouvrirVue(){}});
assert.equal(elements['bs-hb-grid'].children.length,4);
buttons[1].click();
assert.equal(analyse,1);
assert.equal(elements['hello-bank-text'].value,payload.operations);
assert.equal(elements['hello-bank-account'].value,'account');
console.log('OK · tableau de bord et transfert vers la simulation sur DOM simulé.');
