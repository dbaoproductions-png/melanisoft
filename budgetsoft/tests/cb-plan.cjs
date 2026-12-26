const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
process.env.TZ='Europe/Paris'
const c=vm.createContext({Session:{getScriptTimeZone:()=>process.env.TZ},Utilities:{formatDate:d=>new Date(d).toLocaleDateString('sv-SE')},normaliserRechercheAction_:s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ')})
for(const f of ['PlanActionsV4','TreasuryForecast20260830','TreasuryForecastCorrections20260831','TreasuryForecastDoctrine20260901']){
 vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../appscript',f+'.gs'),'utf8'),c)
}
const ref=new Date('2026-12-26T23:59:59+01:00')
function forecast(ev,hard=[],end='2027-03-01'){
 const fin=new Date(end+'T23:59:59+01:00')
 const base=c.occurrencesEvenementsTresorerie_(ev,hard,ref,fin,[])
 const list=c.completerEvenementsEffectifsTresorerie20260831_(base.concat(hard),ev,ref,fin)
 const lines=c.recalerFluxPlanCarteTresorerie20260901_(c.dedoublonnerPrevisionsTresorerie20260831_(list),ev,[],hard,ref,fin)
 return c.dedoublonnerPrevisionsTresorerie20260831_(lines).filter(x=>x.source==='evenement')
}
module.exports=forecast
const event={id:'a',statut:'Prévu',libelle:'Meuble (Marchand) – échéances 2 et 3',type:'depense',montant:100.01,date_effet:'2026-12-26',mode_paiement:'CB',fractionne:true,nombre_fois:2}
const rows=forecast([event])
assert.equal(rows.length,2)
assert.equal(rows[0].montantSigne,-50)
assert.equal(rows[1].montantSigne,-50.01)
assert.equal(rows[0].date.slice(0,10),'2026-12-31')
assert.equal(rows[1].date.slice(0,10),'2027-01-29')
assert(rows[1].libelle.endsWith('échéance 3'))
assert.equal(forecast([event],[],'2027-01-27').length,1)
assert.equal(forecast([{...event,rapprochements_occurrences_json:'{"1":{"operation_id":"x"}}'}]).length,1)
for(const statut of ['Annulé','Rapproché'])assert.equal(forecast([{...event,statut}]).length,0)
const one={...event,fractionne:false,montant:50,libelle:'Marchand',date_effet:'2026-12-30'}
const previous={source:'operation_future',sourceId:'p',date:'2026-12-31',date_achat:'2026-11-30',libelle:'CB Marchand',montantSigne:-50}
assert.equal(forecast([one],[previous]).length,1)
assert.equal(forecast([one],[{...previous,date_achat:'2026-12-30'}]).length,0)
assert.equal(forecast([one],[{...previous,date_achat:'2026-12-30',montantSigne:-49}]).length,1)
assert.equal(forecast([{...one,date_effet:'2026-12-28'}])[0].date.slice(0,10),'2026-12-31')
assert.equal(forecast([one])[0].date.slice(0,10),'2027-01-29')
assert.equal(forecast([{...one,date_effet:'2027-01-29'}])[0].date.slice(0,10),'2027-02-26')
assert.equal(forecast([{...one,mode_paiement:'Prélèvement'}])[0].date.slice(0,10),'2026-12-30')
console.log('Échéances et rapprochements CB OK')
