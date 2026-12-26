// Tests isolés, sans lecture de données utilisateur.
process.env.TZ='UTC'
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
class Jour extends Date { constructor(...a){super(...(a.length?a:['2026-12-26T14:00:00Z']))} }
const ctx=vm.createContext({Date:Jour,Utilities:{formatDate:d=>d.toISOString().slice(0,10)},Session:{getScriptTimeZone:()=> 'UTC'},
  dedoublonnerOperationsCartesBudgetSoft_:o=>o,vigilanceExpress_:()=>({niveau:'vert'})})
const src=name=>fs.readFileSync(require('node:path').join(__dirname,'../appscript',name),'utf8')
for(const name of ['OperationsVentilation','BudgetSoftEnvelopePilotable20260913','BudgetSoftEnvelopeSante20260915','CerbereExpressEngine20260827','BudgetSoftDashboardCanonicalOwner20260918','BudgetSoftDashboardSynthese20260907'])
  vm.runInContext(src(name+'.gs'),ctx)
const cats=[{nom:'Santé',type:'depense'},{nom:'Remboursements santé',type:'revenu'}]
const periode={debut:'2026-11-28',fin:'2026-12-27'}
function check(debit,credit,bonus,dispo){
  const op=(montant,date='2026-12-20')=>({montant,date,categorie:montant>0?cats[1].nom:cats[0].nom})
  const ops=[op(-debit),op(credit),op(300,'2026-12-27'),{...op(250),commentaire:'[RECURRENCE:ab]'},
    {...op(-75),charge_fixe_id:'mutuelle'},op(40,'2026-11-20')]
  const v=ctx.construireVentilationOperationsBudgetSoft_(ops,cats,[periode],['Santé']).buckets[0]
  assert.equal(v.santeRemboursements,credit)
  const p={periode,enveloppes:[{categorie:'Santé',prevu:100,canon:100},{categorie:'Divers',prevu:50,canon:50,reelImpute:10}],
    roulant:{sante:{depenses:v.santeNonCb+v.santeCb,net:v.santeNette,remboursements:v.santeRemboursements,detail:v.detailSante}},
    v37:{cockpit20260902:{p1Total:300},detailEp:[{montant:-10,categorie:'Divers'}]}}
  const base={ok:true,periodes:[p]}
  for(let i=0;i<2;i++){
    ctx.normaliserCerbereSantePourSnapshot20260915_(base)
    ctx.synchroniserAgregatsApresSante20260915_(base)
    const ep=p.enveloppePilotable
    assert.equal(ep.total,150)
    assert.equal(ep.excedentSante,bonus)
    assert.equal(ep.reste,dispo)
    assert.equal(ep.lignes[0].reste,Math.round((dispo-40)*100)/100)
    assert.equal(p.v37.cockpit20260902.pDisponible,Math.round((290-Math.max(0,debit-credit))*100)/100)
    const e=ctx.composerCerbereExpressDepuisCockpit20260910_(base)
    assert.equal(e.pilotable.reste,dispo)
    assert.equal(e.pilotable.lignes[0].reste,ep.lignes[0].reste)
    const c=ctx.composerDashboardSyntheseBudgetSoft20260907_({cerbere:base,tresorerieComptable:{soldeReel:500,dateReference:'2026-12-26'}}).courtTerme
    assert.equal(c.soldeBancaire,500)
    assert.equal(c.epDisponible,dispo)
    assert.equal(c.pilotableParJour,Math.round(dispo/2*100)/100)
    assert.equal(Math.round(c.detailsCartes.ep.reduce((n,a)=>n+a.montant,0)*100),Math.round((dispo-150)*100))
    assert(!c.detailsCartes.ep.some(a=>a.categorie==='Ajustement de calcul'))
  }
}
check(50,70,20,160)
check(30,30,0,140)
check(0,14.26,14.26,154.26)
check(62.4,41.65,0,119.25)
check(19.99,0,0,120.01)
console.log('Santé, EP, Express, P1 et tableau de bord OK')
const cartes=[10.60,51.80].map((n,i)=>({categorie:'Santé',libelle:'CB Pharmacie',montant:-n,date_achat:i?'2026-12-19':'2026-12-21',date_comptable:'2026-12-31',carte_fin:''}))
const versements=[1.89,7.50,18,14.26].map(montant=>({categorie:'Remboursements santé',montant,date:'2026-12-21'}))
const [courant,suivant]=ctx.construireVentilationOperationsBudgetSoft_(cartes.concat(versements),cats,[periode,{debut:'2026-12-28',fin:'2027-01-27'}],['Santé']).buckets
assert.equal(courant.santeNette,20.75)
assert.equal(courant.detailSante.length,6)
assert.equal(suivant.santeNette,0)
assert(cartes.every(a=>a.date_comptable==='2026-12-31'))
