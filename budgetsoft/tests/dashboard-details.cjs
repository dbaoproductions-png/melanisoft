// Test hors ligne, données fictives, aucune connexion à Google.
process.env.TZ='UTC'
const root=require('node:path').join(__dirname,'../appscript/')
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ops=[{id:'a',montant:-22.33,date:'2026-12-08',categorie:'Divers',libelle:'Marché <img src=x>'},{id:'b',montant:-10,date_achat:'2026-12-12',date_comptable:'2026-12-31',carte_fin:'9999',libelle:'CB test'},{id:'c',montant:-20,date:'2026-12-09',categorie:'Divers',charge_fixe_id:'fixe'},{id:'d',montant:100,date:'2026-12-11'},{id:'e',montant:55,date:'2026-11-11'}]
class JourTest extends Date {
  constructor(...args){super(...(args.length?args:['2026-12-26T12:00:00Z']))}
}
const ctx={Date:JourTest,Utilities:{formatDate:d=>d.toISOString().slice(0,10)},Session:{getScriptTimeZone:()=> 'UTC'},lireTable_:n=>n==='Operations'?ops:[],dateCockpit20260902_:s=>new Date(s),dateAchatCbDoubleRole20260905_:o=>new Date(o.date_achat),arrCockpit20260902_:v=>Math.round(v*100)/100,console}
vm.createContext(ctx)
for(const name of ['BudgetSoftDashboardSynthese20260907','BudgetSoftDashboardCanonicalOwner20260918','BudgetSoftEnvelopePilotable20260913','CerbereCbDateComptableFix','OperationsVentilation','BudgetSoftEnvelopeSante20260915'])vm.runInContext(fs.readFileSync(root+name+'.gs','utf8'),ctx)
const periods=[['2026-11-28','2026-12-27'],['2026-12-28','2027-01-27']].map(([debut,fin])=>({periode:{debut,fin},enveloppes:[{categorie:'Divers',prevu:100,canon:100}],v37:{cockpit20260902:{p1Total:200,cbDejaEngagee:10,cbEpEstimee:10,reportCbCycle:20},rt1:100}}))
const cf={ok:true,lignes:[]}
const cer={periodes:periods,diagnostic:{p1Doctrine20260912:{ss1:100,rt1:100,cft1:0,cft1Audit:cf,het1:0,cbHeritees:0,detailHerite:[]},p2Doctrine20260913:{ss2:120,rt2:100,cft2:0,cft2Audit:cf,het2:0,reportCb:20},cbDoubleRole:{lignes:[{libelle:'carte',montant:10}],epResteAEngager:20,tauxDifferePct:50}}}
periods[0].v37.recettesBudgetCycle={salaire:1200,date:'2026-11-26',acquis:1300,encaisse:100,attendu:0}
ctx.corrigerReelPilotableDateAchat20260902_(cer)
const d=ctx.composerDashboardSyntheseBudgetSoft20260907_({sources:{Operations:ops},cerbere:cer,tresorerieComptable:{soldeReel:777,dateReference:'2026-12-26'},projectionEtendue:{lignes:[]}})
assert.equal(d.courtTerme.epDisponible,67.67)
assert.equal(d.courtTerme.detailsCartes.ep.length,2)
assert.equal(d.courtTerme.detailsCartes.ep[1].date,'2026-12-12')
assert.equal(d.courtTerme.detailsCartes.ep[1].origine,'Sans catégorie')
assert.equal(d.cyclePrecedent.detailsCartes.reel.length,1)
Object.assign(d.cycleSuivant,{depensesAttenduesEconomiquesPubliees:true,depensesAttenduesEconomiques:550,reportProvisionsAttenteEconomique:550})

const html=fs.readFileSync(root+'DashboardThreeFramesUI.html','utf8')
const data=JSON.parse(JSON.stringify(d))
let events={},dialog,focused
const fields={'dash-current':{},'dash-forecast':{},'dash-previous':{}}
const doc={getElementById:id=>fields[id],addEventListener:(name,f)=>events[name]=f,body:{appendChild:x=>dialog=x},createElement:()=>({style:{},addEventListener:(n,f)=>{if(n==='keydown')events[n]=f},querySelector:()=>({focus(){},addEventListener(){}})})}
const browser={document:doc,window:{}}
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0].replace('function render(d){','window.render=function render(d){').replace('  function charger(){','  ;const render=window.render;function charger(){'),browser)
function run(){
 browser.window.render(data)
 const cards=Object.values(fields).map(x=>x.innerHTML).join('')
 const keys=new Set()
 for(const m of cards.matchAll(/data-bs-detail="([^"]+)"[^>]*><div[^>]*><span[^>]*>(.*?)<\/span><strong[^>]*>(.*?)<\/strong>/g)){
  const key=m[1]
  assert(!keys.has(key));keys.add(key)
  const b={closest(){return this},querySelector:q=>({textContent:q==='span'?m[2]:m[3]}),getAttribute:()=>key,isConnected:true,focus(){focused=key}}
  dialog=null
  events.click({target:b})
  assert(dialog,key)
  if(key==='c.epDisponible'&&data.courtTerme.detailsCartes?.ep.length===3)assert(dialog.innerHTML.includes('Écart avec le montant retenu'))
  assert(key!=='undefined' && key!=='',key)
  const text=dialog.innerHTML
  assert(!/undefined|NaN|<img/.test(text),key)
  if(key==='c.ep'&&data.courtTerme.detailsCartes){assert(text.includes('Sans catégorie'));assert(text.includes('Marché &lt;img'));assert(text.includes('67,67'))}
  if(key==='c.ep'&&!data.courtTerme.detailsCartes)assert(text.includes('absent'))
  events.keydown({key:'Escape',preventDefault(){}})
  assert.equal(focused,key)
 }
 assert.equal(keys.size,37)
}
run()
data.courtTerme.detailsCartes.ep.push({montant:-1,libelle:'Écart simulé'})
run()
delete data.courtTerme.detailsCartes;delete data.cycleSuivant.detailsCartes;delete data.cyclePrecedent.detailsCartes;run()
console.log('37 cartes, données détaillées et anciennes OK')
