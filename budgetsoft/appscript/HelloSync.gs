// Configuration depuis l'éditeur du projet lié au classeur, jamais depuis le navigateur client.
function bsHelloOwner_(book,scheduled){
  const email=(scheduled?Session.getEffectiveUser():Session.getActiveUser()).getEmail();
  if(!email||email!==Session.getEffectiveUser().getEmail()||
     (book||SpreadsheetApp.getActiveSpreadsheet()).getOwner().getEmail()!==email)
    throw Error('Accès réservé au propriétaire du classeur.');
  return email;
}
function bsHelloBalances_(list){
  if(!Array.isArray(list))throw Error('Export de soldes illisible.');
  const result=['COMPTABLE','INSTANTANE','PREVISIONNEL'].map((kind,i)=>{
    const rows=list.filter(x=>x&&x.balance_type===['CLBD','XPCD','OTHR'][i]&&
      String(x.name).startsWith('SOLDE '+kind+' au '));
    if(rows.length!==1)throw Error('Solde absent ou ambigu.');
    const {name,balance_amount:a,balance_type,reference_date:d}=rows[0];
    if(!/^\d{4}-\d\d-\d\d$/.test(d)||!Number.isFinite(Date.parse(d))||
       new Date(d).toISOString().slice(0,10)!==d||name!=='SOLDE '+kind+' au '+d.split('-').reverse().join('/')||
       !a||a.currency!=='EUR'||! /^-?\d{1,12}(\.\d{1,2})?$/.test(String(a.amount)))
      throw Error('Date, devise ou montant non conforme.');
    return {name,balance_amount:{currency:'EUR',amount:Number(a.amount).toFixed(2)},balance_type,reference_date:d};
  });
  if(result[0].reference_date>result[1].reference_date||result[1].reference_date>result[2].reference_date)
    throw Error('Chronologie des soldes incohérente.');
  return result;
}
function bsHelloFile_(id,email){
  const f=DriveApp.getFileById(id);
  if(f.isTrashed()||f.getName()!=='budgetsoft-hello.json'||f.getSize()>1000000||
    f.getOwner().getEmail()!==email||f.getSharingAccess()!==DriveApp.Access.PRIVATE||
    f.getEditors().some(u=>u.getEmail()!==email)||f.getViewers().length)
    throw Error('Vérifier le fichier privé et son propriétaire.');
  let x;
  try{x=JSON.parse(f.getBlob().getDataAsString('UTF-8'))}catch(e){throw Error('Export invalide.')}
  if(x.version!==1||!/^[a-f0-9]{64}$/.test(x.tag)||typeof x.operations!=='string'||
    !Number.isFinite(Date.parse(x.at))||new Date(x.at).toISOString()!==x.at||Date.parse(x.at)>Date.now()+300000)
    throw Error('Format ou horodatage invalide.');
  x.balances=bsHelloBalances_(x.balances);
  const lines=x.operations?x.operations.split('\n'):[];
  if(lines.length%3||lines.some((s,i)=>i%3===0?(!s||/^[\s=+@-]|[\r\0]/.test(s)):
    i%3===1?!/^(Créditée|Débitée) le \d\d\/\d\d\/\d{4}$/.test(s):!/^[+-]\d{1,12},\d\d €$/.test(s)))
    throw Error('Format des opérations incorrect.');
  return x;
}
function bsHelloSetup_(){
  const email=bsHelloOwner_(),ss=SpreadsheetApp.getActiveSpreadsheet(),ui=SpreadsheetApp.getUi();
  const answer=ui.prompt('Hello bank!', 'Identifiant Drive du fichier privé budgetsoft-hello.json',ui.ButtonSet.OK_CANCEL);
  if(answer.getSelectedButton()!==ui.Button.OK)return;
  const id=answer.getResponseText().trim(),x=bsHelloFile_(id,email);
  const list=lireTable_('Comptes').filter(c=>c.type==='courant'&&convertirBooleen_(c.actif));
  if(list.length!==1)throw Error('Association automatique impossible. Vérifier les comptes courants actifs.');
  const b=x.balances[1];
  if(ui.alert('Confirmer le compte',list[0].nom+' • '+b.name+' • '+b.balance_amount.amount+' €\nActualiser chaque heure les soldes depuis ce fichier ?',ui.ButtonSet.YES_NO)!==ui.Button.YES)return;
  PropertiesService.getUserProperties().setProperty('BS_HELLO',JSON.stringify({id,tag:x.tag,account:list[0].id,book:ss.getId()}));
  bsHelloRefresh_();
  if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='bsHelloRefresh_'))
    ScriptApp.newTrigger('bsHelloRefresh_').timeBased().everyHours(1).create();
}
function bsHelloStop_(){
  bsHelloOwner_();
  ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()==='bsHelloRefresh_').forEach(t=>ScriptApp.deleteTrigger(t));
  PropertiesService.getUserProperties().deleteProperty('BS_HELLO');
}
function bsHelloRefresh_(event){
  const lock=LockService.getScriptLock();
  lock.waitLock(12000);
  try{
    const p=PropertiesService.getUserProperties(),cfg=JSON.parse(p.getProperty('BS_HELLO')||'null');
    const scheduled=!!(event&&event.triggerUid);
    const ss=SpreadsheetApp.getActiveSpreadsheet()||(cfg&&SpreadsheetApp.openById(cfg.book));
    const email=bsHelloOwner_(ss,scheduled);
    const sheet=ss.getSheetByName('Hello_Soldes');
    if(!sheet)throw Error('Onglet Hello_Soldes absent.');
    const range=sheet.getRange('A12:A300'),raw=range.getValues().flat().join('');

    let old;
    if(raw){try{old=bsHelloBalances_(JSON.parse(raw))}catch(e){throw Error('Contrôler les données de Hello_Soldes avant mise à jour.')}}
    if(!cfg)return {balances:old||[],operations:'',at:null};
    if(cfg.book!==ss.getId()||!ss.getSheetByName('Comptes').getDataRange().getValues().slice(1).some(c=>c[0]===cfg.account&&convertirBooleen_(c[4])))throw Error('Compte à associer de nouveau.');
    const x=bsHelloFile_(cfg.id,email);
    if(cfg.tag!==x.tag)throw Error('Le compte bancaire a changé.');
    const d=x.balances[1].reference_date;
    if((old&&old[1].reference_date>d)||(cfg.at&&cfg.at>x.at)||d>Utilities.formatDate(new Date(),'Europe/Paris','yyyy-MM-dd'))
      throw Error('Export ancien ou daté dans le futur.');
    const json=JSON.stringify(x.balances);
    if(cfg.at===x.at&&cfg.json!==json)throw Error('Deux soldes pour le même export.');
    if(raw!==json){
      range.setValues(Array.from({length:289},(_,i)=>[i?'':json]));
      SpreadsheetApp.flush();
    }
    if(x.at!==cfg.at)p.setProperty('BS_HELLO',JSON.stringify({...cfg,at:x.at,json}));
    return {balances:x.balances,operations:x.operations,at:x.at,account:cfg.account};
  }finally{lock.releaseLock()}
}
function budgetSoftHelloRead(){return bsHelloRefresh_()}
