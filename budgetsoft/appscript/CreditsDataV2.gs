const CREDITS_DATA_V2_VERSION = '2.7-2026-09-21';

function lireCreditsEtendusV2_() {
  const f=SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Credits');
  if(!f||f.getLastRow()<2)return [];
  const largeur=Math.max(1,f.getLastColumn()),entetes=f.getRange(1,1,1,largeur).getValues()[0].map(v=>String(v||'').trim());
  const valeurs=f.getRange(2,1,f.getLastRow()-1,largeur).getValues();
  return valeurs.filter(l=>l.some(v=>v!==''&&v!==null)).map(ligne=>{const o={};entetes.forEach((h,i)=>{if(h)o[h]=serialiserValeur_(ligne[i]);});return o;});
}

function typeCreditV2_(c) {
  const explicite=String(c.type_credit||'').toLowerCase();
  if(explicite==='revolving'||explicite==='amortissable')return explicite;
  const brut=[c.nom||'',c.numero_pret||''].join(' ').toUpperCase(),normalise=normaliserTexteBanque_(brut),texte=brut+' '+normalise;
  return /CARREFOUR.*PASS|ACCESSIO|FLOA|CDISCOUNT|ONEY|CARTE\s+B/.test(texte)?'revolving':'amortissable';
}

function enrichirCreditV2_(c) {
  const x=enrichirCredit_(c);
  if(String(c.disponible_credit??'').trim()==='')x.disponible_credit=null;x.type_credit=typeCreditV2_(c);
  const coutBrut=c.cout_restant,coutSaisi=coutBrut!==''&&coutBrut!==null&&coutBrut!==undefined&&Number(coutBrut)>=0;
  if(!coutSaisi&&x.echeances_restantes>0&&x.mensualite>0&&x.capital_restant>0)x.cout_restant=Math.max(0,Math.round((x.echeances_restantes*x.mensualite-x.capital_restant)*100)/100);
  return x;
}

function statutDetteSoldeeV2_(statut){
  const s=String(statut||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\s-]+/g,'_');
  return ['paye','payee','paye_e','solde','soldee','clos','close','cloture','cloturee'].includes(s);
}

function analyserCoherenceCreditsV2_(credits,dettes){
  const alertes=[],now=new Date();now.setHours(0,0,0,0);
  (credits||[]).forEach(c=>{
    const nom=String(c.nom||'Crédit'),capital=Math.max(0,Number(c.capital_restant||0)),mens=Math.max(0,Number(c.mensualite||0)),type=String(c.type_credit||'amortissable');
    if(capital>0&&mens<=0)alertes.push({niveau:'attention',type:'credit',id:c.id,nom,message:'Capital restant positif mais mensualité nulle.'});
    if(c.prochaine_echeance&&capital>0){const d=new Date(c.prochaine_echeance);if(!isNaN(d)&&d<now)alertes.push({niveau:'info',type:'credit',id:c.id,nom,message:'Prochaine échéance enregistrée déjà passée : '+Utilities.formatDate(d,Session.getScriptTimeZone(),'dd/MM/yyyy')+'.'});}
    if(type==='revolving'){
      const plafond=Math.max(0,Number(c.plafond_credit||0)),dispo=Math.max(0,Number(c.disponible_credit||0));
      if(plafond>0&&capital>plafond+.01)alertes.push({niveau:'attention',type:'credit',id:c.id,nom,message:'Encours supérieur au plafond déclaré.'});
      if(plafond>0&&dispo>plafond+.01)alertes.push({niveau:'attention',type:'credit',id:c.id,nom,message:'Disponible supérieur au plafond déclaré.'});
      if(plafond>0&&capital+dispo>plafond+Math.max(10,plafond*.05))alertes.push({niveau:'info',type:'credit',id:c.id,nom,message:'Encours + disponible ne concordent pas avec le plafond ; vérifier le dernier relevé.'});
    }
  });
  (dettes||[]).forEach(d=>{
    const nom=String(d.nom||'Dette'),capital=Math.max(0,Number(d.capital_restant||0)),actif=String(d.actif).toLowerCase()!=='false',soldee=statutDetteSoldeeV2_(d.statut);
    if(capital<=0&&actif)alertes.push({niveau:'info',type:'dette',id:d.id,nom,message:'Dette active avec un reste à payer nul.'});
    if(capital>0&&!actif)alertes.push({niveau:'attention',type:'dette',id:d.id,nom,message:'Dette inactive alors qu’un capital reste à payer.'});
    if(capital>0&&soldee)alertes.push({niveau:'attention',type:'dette',id:d.id,nom,message:'Statut payé/soldé mais capital restant positif.'});
  });
  return alertes;
}

function construireCreditsEtDettesV2_() {
  verifierInitialisation_();
  const credits=lireCreditsEtendusV2_().map(enrichirCreditV2_),dettes=typeof lireDettesV2_==='function'?lireDettesV2_():lireTable_('Dettes');
  const dettesActives=dettes.filter(d=>!statutDetteSoldeeV2_(d.statut)&&String(d.actif).toLowerCase()!=='false'&&Number(d.capital_restant||0)>0);
  const tous=[...credits.map(c=>Object.assign({table:'Credits',nature:c.type_credit==='revolving'?'Crédit renouvelable':'Crédit'},c)),...dettes.map(d=>Object.assign({table:'Dettes',nature:'Dette hors crédit'},d))].sort((a,b)=>String(a.nom||'').localeCompare(String(b.nom||''),'fr'));
  const capitalCredits=credits.reduce((s,c)=>s+Math.abs(Number(c.capital_restant||0)),0),dettesHorsCredit=dettesActives.reduce((s,d)=>s+Math.abs(Number(d.capital_restant||0)),0),capitalRestant=capitalCredits+dettesHorsCredit;
  const mensualitesCredits=credits.reduce((s,c)=>s+Math.abs(Number(c.mensualite||0)),0),mensualitesDettes=dettesActives.reduce((s,d)=>s+Math.abs(Number(d.mensualite||0)),0),mensualites=mensualitesCredits+mensualitesDettes;
  const tauxPondere=capitalCredits?credits.reduce((s,c)=>s+Math.abs(Number(c.capital_restant||0))*Math.abs(Number(c.taux||0)),0)/capitalCredits:0;
  const echeancesRestantes=credits.reduce((s,c)=>s+Math.max(0,Number(c.echeances_restantes||0)),0),coutRestant=credits.reduce((s,c)=>s+Math.max(0,Number(c.cout_restant||0)),0);
  const amortissables=credits.filter(c=>c.type_credit==='amortissable'),renouvelables=credits.filter(c=>c.type_credit==='revolving');
  const somme=(xs,champ)=>Math.round((xs||[]).reduce((s,x)=>s+Math.max(0,Number(x&&x[champ]||0)),0)*100)/100;
  const capitalAmortissable=somme(amortissables,'capital_restant'),mensualitesAmortissables=somme(amortissables,'mensualite'),coutAmortissable=somme(amortissables,'cout_restant'),echeancesAmortissables=Math.round(amortissables.reduce((s,c)=>s+Math.max(0,Number(c.echeances_restantes||0)),0));
  const capitalRenouvelable=somme(renouvelables,'capital_restant'),mensualitesRenouvelables=somme(renouvelables,'mensualite'),coutRenouvelable=somme(renouvelables,'cout_restant'),plafondRenouvelable=somme(renouvelables,'plafond_credit'),disponibleRenouvelable=renouvelables.some(c=>c.disponible_credit==null)?null:somme(renouvelables,'disponible_credit'),assuranceRenouvelable=somme(renouvelables,'assurance_mensuelle'),echeancesRenouvelables=Math.round(renouvelables.reduce((s,c)=>s+Math.max(0,Number(c.echeances_restantes||0)),0)),tauxRenouvelablePondere=capitalRenouvelable?renouvelables.reduce((s,c)=>s+Number(c.capital_restant||0)*Number(c.taux||0),0)/capitalRenouvelable:0;
  const alertes=analyserCoherenceCreditsV2_(credits,dettes);
  return {version:CREDITS_DATA_V2_VERSION,lignes:tous,capitalRestant,capitalCredits,dettesHorsCredit,endettementTotal:capitalRestant,mensualites,mensualitesCredits,mensualitesDettes,tauxPondere,echeancesRestantes,coutRestant,amortissables,renouvelables,dettes,dettesActives,capitalAmortissable,mensualitesAmortissables,coutAmortissable,echeancesAmortissables,capitalRenouvelable,mensualitesRenouvelables,coutRenouvelable,plafondRenouvelable,disponibleRenouvelable,assuranceRenouvelable,echeancesRenouvelables,tauxRenouvelablePondere,alertes,sourceBudgetSoft:'constructeur_snapshot'};
}

function chargerCreditsEtDettesV2(force) {
  if(force!==true){
    const precedent=lireModuleSnapshotGlobalBudgetSoft20260906_('credits');
    const empreinte=ds=>JSON.stringify(ds.map(d=>[String(d.id),String(d.statut),Number(d.capital_restant),String(d.actif).toLowerCase()]).sort());
    if(precedent&&Array.isArray(precedent.situationPatrimonialeEstimee?.credits)&&
       empreinte(precedent.dettes||[])===empreinte(lireDettesV2_()))return precedent;
    force=true;
  }
  if(force===true){
    const revision=reconstruireSnapshotGlobalSyntheseBudgetSoft20260907('manuel_force_credits');
    if(!revision||!revision.publie)throw new Error(revision&&revision.message||'La nouvelle révision des crédits reste indisponible.');
    invaliderCacheLectureSnapshotGlobalBudgetSoft20260925_();
  }
  const global=typeof lireModuleSnapshotGlobalBudgetSoft20260906_==='function'?lireModuleSnapshotGlobalBudgetSoft20260906_('credits'):null;
  if(global)return global;
  return{ok:false,version:CREDITS_DATA_V2_VERSION,sourceBudgetSoft:'snapshot_global_indisponible',erreur:'Crédits/Dettes absents du snapshot global.'};
}

function enregistrerCreditV2(d){
  verifierInitialisation_();
  if(!d||typeof d!=='object')throw new Error('Données du crédit invalides.');
  const nom=String(d.nom||'').trim();if(!nom)throw new Error('Le nom du crédit est obligatoire.');
  const c={
    id:d.id||'',nom,numero_pret:String(d.numero_pret||'').trim(),type_credit:String(d.type_credit||'amortissable').toLowerCase()==='revolving'?'revolving':'amortissable',
    capital_restant:Math.max(0,convertirNombre_(d.capital_restant||0)),mensualite:Math.max(0,convertirNombre_(d.mensualite||0)),taux:Math.max(0,convertirNombre_(d.taux||0)),
    date_debut:d.date_debut?new Date(d.date_debut):'',prochaine_echeance:d.prochaine_echeance?new Date(d.prochaine_echeance):'',date_fin:d.date_fin?new Date(d.date_fin):'',
    echeances_restantes:Math.max(0,parseInt(d.echeances_restantes,10)||0),cout_restant:Math.max(0,convertirNombre_(d.cout_restant||0)),cout_restant_precision:String(d.cout_restant_precision||'').trim(),
    plafond_credit:Math.max(0,convertirNombre_(d.plafond_credit||0)),disponible_credit:String(d.disponible_credit??'').trim()===''?'':Math.max(0,convertirNombre_(d.disponible_credit)),assurance_mensuelle:Math.max(0,convertirNombre_(d.assurance_mensuelle||0)),commentaire:String(d.commentaire||'').trim()
  };
  if(typeof enregistrerCreditEtendu_==='function')enregistrerCreditEtendu_(c);else enregistrerLigne('Credits',c);
  return {ok:true,credit:enrichirCreditV2_(c)};
}

function diagnostiquerCreditsV2() {
  const d=chargerCreditsEtDettesV2();
  const resume={version:d.version,sourceBudgetSoft:d.sourceBudgetSoft||'',revisionBudgetSoft:d.revisionBudgetSoft||'',capitalCredits:d.capitalCredits,dettesHorsCredit:d.dettesHorsCredit,endettementTotal:d.endettementTotal,capitalRenouvelable:d.capitalRenouvelable,coutRenouvelable:d.coutRenouvelable,alertes:d.alertes,dettes:(d.dettes||[]).map(x=>({nom:x.nom,creancier:x.creancier,capital_restant:x.capital_restant,statut:x.statut,actif:x.actif})),renouvelables:(d.renouvelables||[]).map(c=>({nom:c.nom,type_credit:c.type_credit,capital_restant:c.capital_restant,cout_restant:c.cout_restant,plafond_credit:c.plafond_credit,disponible_credit:c.disponible_credit,assurance_mensuelle:c.assurance_mensuelle,prochaine_echeance:c.prochaine_echeance})),amortissables:(d.amortissables||[]).map(c=>({nom:c.nom,capital_restant:c.capital_restant,mensualite:c.mensualite,taux:c.taux,cout_restant:c.cout_restant,prochaine_echeance:c.prochaine_echeance,date_fin:c.date_fin}))};
  console.log(JSON.stringify(resume,null,2));return resume;
}
