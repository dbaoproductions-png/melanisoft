// Exécuter avec Node, sans connexion au classeur.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=name=>fs.readFileSync(require('node:path').join(__dirname,'../appscript',name),'utf8')
const server={}
vm.runInNewContext(read('BudgetSoftGlobalSnapshotPublicEndpoint.gs'),server)
const requests=[],nodes={}
for(const id of ['bs-rebuild','bs-rebuild-status','refresh-button','dash-current','dash-forecast','dash-previous']){
  if(!id.startsWith('dash-'))assert(read('Index.html').includes('id="'+id+'"'))
  nodes[id]={addEventListener(k,f){this[k]=f},setAttribute(){},removeAttribute(){}}
}
const run={
  withSuccessHandler(fn){this.ok=fn;return this},
  withFailureHandler(fn){this.fail=fn;return this},
  actualiserTableauBudgetSoft20261226(){requests.push({...this,action:'rebuild'})},
  chargerDashboardSyntheseV3BudgetSoft20260907(){requests.push({...this,action:'read'})}
}
const context={window:{},google:{script:{run}},document:{getElementById:id=>nodes[id],addEventListener(){}}}
vm.runInNewContext(read('DashboardThreeFramesUI.html').split('<script>')[1].split('</script>')[0],context)
const button=nodes['bs-rebuild'],status=nodes['bs-rebuild-status']
const data={ok:true,revisionBudgetSoft:'v2',courtTerme:{libelle:'Nouveau cycle'}}
function start(etat){
  server.actualiserBudgetSoftMaintenant20260906=()=>etat
  button.click();button.click()
  assert(button.disabled&&nodes['refresh-button'].disabled)
  assert.equal(requests.length,1)
  const q=requests.shift()
  assert.equal(q.action,'rebuild')
  if(!etat)return q.fail()
  const result=server.actualiserTableauBudgetSoft20261226()
  assert(!result.modules)
  q.ok(result)
}
const success={ok:true,publie:true,revisionBudgetSoft:'v2',modules:{secret:true}}
for(const [etat,pattern] of [[{enCours:true},/déjà en cours/],[{ok:true,publie:false},/pas été publiée/],[null,/non confirmée/]]){
  start(etat);assert.match(status.textContent,pattern);assert(!button.disabled)
}
for(const value of [null,{...data,snapshotPerime:true},{...data,revisionBudgetSoft:'v1'},data]){
  context.window.chargerDashboardTroisCadres()
  const old=requests.shift()
  start(success)
  const readBack=requests.shift()
  assert.equal(readBack.action,'read')
  if(value)readBack.ok(value);else readBack.fail()
  old.ok({courtTerme:{libelle:'Ancien cycle'}})
  assert(!button.disabled&&!nodes['refresh-button'].disabled)
  assert.match(status.textContent,value===data?/actualisé à/:/non vérifié/)
}
assert.match(nodes['dash-current'].innerHTML,/Nouveau cycle/)
console.log('Actualisation complète OK')
