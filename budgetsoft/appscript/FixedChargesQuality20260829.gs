const FIXED_CHARGES_QUALITY_20260829_VERSION='2026-08-29.6';
const FIXED_CHARGES_QUALITY_MIGRATION_KEY_='FIXED_CHARGES_QUALITY_MIGRATION_20260829_1';
const FIXED_CHARGES_TELECOM_MIGRATION_KEY_='FIXED_CHARGES_TELECOM_MIGRATION_20260829_1';
const FIXED_CHARGES_ACCESSIO_MIGRATION_KEY_='FIXED_CHARGES_ACCESSIO_MIGRATION_20260829_1';

function normaliserChargeFixeQualite20260829_(v){
  return String(v||'')
    .toLowerCase()
    .replace(/d[\W_]*g[\W_]*f[\W_]*i[\W_]*p/g,'dgfip')
    .normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .replace(/[^a-z0-9]+/g,' ')
    .replace(/\s+/g,' ')
    .trim();
}

function motsCrediteurChargeFixe20260829_(v){
  const stop=new Set(['prelevement','prelev','prlv','sepa','facture','factures','carte','ech','emetteur','id','mdt','ref','lib','du','de','la','le','les','des','et','eng','engt','echeance','pret','reference','client','contrat','cotisation','fact','numero','nr','par','cb']);
  return normaliserChargeFixeQualite20260829_(v).split(' ').filter(x=>x.length>=4&&!/^\d+$/.test(x)&&!stop.has(x)&&!/^[a-z]{0,3}\d{4,}/.test(x));
}

function similariteCrediteurChargeFixe20260829_(chargeBank,operationBank){
  const a=motsCrediteurChargeFixe20260829_(chargeBank),b=motsCrediteurChargeFixe20260829_(operationBank);
  if(!a.length||!b.length)return 0;
  let commun=0;
  a.forEach(x=>{if(b.some(y=>x===y||(x.length>=4&&y.length>=4&&(x.startsWith(y)||y.startsWith(x)))))commun++;});
  return commun/Math.max(1,Math.min(a.length,b.length));
}

function operationCarteDiffereeChargeFixe20260829_(o){
  if(String(o.carte_fin||'').trim())return true;
  if(String(o.date_achat||'').trim())return true;
  const t=normaliserChargeFixeQualite20260829_([o.source_bancaire,o.libelle_bancaire,o.commentaire].filter(Boolean).join(' '));
  return /(^| )(cb|carte)( |$)/.test(t)||t.includes('facture carte')||t.includes('factures carte');
}

function dateRapprochementChargeFixe20260829_(o){
  const comptable=o.date_comptable?new Date(o.date_comptable):null;
  if(comptable&&!isNaN(comptable))return comptable;
  const base=new Date(o.date_achat||o.date);
  if(isNaN(base))return null;
  if(operationCarteDiffereeChargeFixe20260829_(o))return new Date(base.getFullYear(),base.getMonth()+1,0,23,59,59,999);
  return base;
}

function cleCycleChargeFixe20260829_(d){
  const c=cycle28DepuisDate20260828_(d);
  return c?c.cle:'';
}

function dateBudgetSoftQualite20260829_(v){
  if(v instanceof Date)return isNaN(v)?null:new Date(v);
  const s=String(v||'').trim();if(!s)return null;
  let m=s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);if(m)return new Date(Number(m[3]),Number(m[2])-1,Number(m[1]),12);
  m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return new Date(Number(m[1]),Number(m[2])-1,Number(m[3]),12);
  const d=new Date(s);return isNaN(d)?null:d;
}

function chargeApplicableCycle20260829_(charge,cycle){
  if(!convertirBooleen_(charge.actif)||!cycle)return false;
  const debut=dateBudgetSoftQualite20260829_(charge.date_debut),fin=dateBudgetSoftQualite20260829_(charge.date_fin);
  if(debut&&debut>cycle.fin)return false;
  if(fin&&fin<cycle.debut)return false;
  return true;
}

function categorieRevolving20260829_(charge){
  const c=normaliserChargeFixeQualite20260829_(charge&&charge.categorie);
  return c.includes('revolving')||c.includes('renouvelable');
}

function migrerCategoriesChargesFixes20260829_(){
  const props=PropertiesService.getDocumentProperties();
  if(props.getProperty(FIXED_CHARGES_QUALITY_MIGRATION_KEY_)==='1')return {ok:true,modifiees:0,dejaFaite:true};
  const ss=SpreadsheetApp.getActiveSpreadsheet(),feuille=ss.getSheetByName('Charges_fixes');
  if(!feuille||feuille.getLastRow()<2){props.setProperty(FIXED_CHARGES_QUALITY_MIGRATION_KEY_,'1');return {ok:true,modifiees:0};}
  const h=TABLES.Charges_fixes,idxLib=h.indexOf('libelle'),idxCat=h.indexOf('categorie');
  if(idxLib<0||idxCat<0)return {ok:false,modifiees:0};
  const n=feuille.getLastRow()-1,valeurs=feuille.getRange(2,1,n,h.length).getValues();let modifiees=0;
  valeurs.forEach((row,i)=>{
    const lib=normaliserChargeFixeQualite20260829_(row[idxLib]),cat=String(row[idxCat]||'');
    if((lib==='cofidis accessio'||lib==='floa')&&cat!=='Crédits revolving'){
      feuille.getRange(i+2,idxCat+1).setValue('Crédits revolving');modifiees++;
    }
  });
  if(modifiees&&typeof supprimerSnapshotChargesFixes20260828_==='function')supprimerSnapshotChargesFixes20260828_();
  props.setProperty(FIXED_CHARGES_QUALITY_MIGRATION_KEY_,'1');
  return {ok:true,modifiees};
}

function migrerDoublonTelecom20260829_(){
  const props=PropertiesService.getDocumentProperties();
  if(props.getProperty(FIXED_CHARGES_TELECOM_MIGRATION_KEY_)==='1')return {ok:true,modifiees:0,dejaFaite:true};
  const ss=SpreadsheetApp.getActiveSpreadsheet(),feuille=ss.getSheetByName('Charges_fixes');
  if(!feuille||feuille.getLastRow()<2){props.setProperty(FIXED_CHARGES_TELECOM_MIGRATION_KEY_,'1');return {ok:true,modifiees:0};}
  const h=TABLES.Charges_fixes,idxMontant=h.indexOf('montant'),idxBank=h.indexOf('libelle_bancaire'),idxActif=h.indexOf('actif');
  if(idxMontant<0||idxBank<0||idxActif<0)return {ok:false,modifiees:0};
  const n=feuille.getLastRow()-1,valeurs=feuille.getRange(2,1,n,h.length).getValues();
  const memeReference=row=>normaliserChargeFixeQualite20260829_(row[idxBank]).includes('ref0018919719');
  const existeCourante=valeurs.some(row=>memeReference(row)&&Math.abs(Number(row[idxMontant]||0)-16.96)<.01&&convertirBooleen_(row[idxActif]));
  let modifiees=0;
  if(existeCourante){
    valeurs.forEach((row,i)=>{
      if(memeReference(row)&&Math.abs(Number(row[idxMontant]||0)-13.99)<.01&&convertirBooleen_(row[idxActif])){
        feuille.getRange(i+2,idxActif+1).setValue(false);modifiees++;
      }
    });
  }
  if(modifiees&&typeof supprimerSnapshotChargesFixes20260828_==='function')supprimerSnapshotChargesFixes20260828_();
  props.setProperty(FIXED_CHARGES_TELECOM_MIGRATION_KEY_,'1');
  return {ok:true,modifiees};
}

function migrerDebutAccessio20260829_(){
  const props=PropertiesService.getDocumentProperties();
  if(props.getProperty(FIXED_CHARGES_ACCESSIO_MIGRATION_KEY_)==='1')return {ok:true,modifiees:0,dejaFaite:true};
  const ss=SpreadsheetApp.getActiveSpreadsheet(),feuille=ss.getSheetByName('Charges_fixes');
  if(!feuille||feuille.getLastRow()<2){props.setProperty(FIXED_CHARGES_ACCESSIO_MIGRATION_KEY_,'1');return {ok:true,modifiees:0};}
  const h=TABLES.Charges_fixes,idxLib=h.indexOf('libelle'),idxDebut=h.indexOf('date_debut');
  if(idxLib<0||idxDebut<0)return {ok:false,modifiees:0};
  const n=feuille.getLastRow()-1,valeurs=feuille.getRange(2,1,n,h.length).getValues();
  const debutOctobre=new Date(2026,9,1,12);let modifiees=0;
  valeurs.forEach((row,i)=>{
    if(normaliserChargeFixeQualite20260829_(row[idxLib])!=='cofidis accessio')return;
    const actuel=dateBudgetSoftQualite20260829_(row[idxDebut]);
    if(!actuel||actuel<debutOctobre){
      feuille.getRange(i+2,idxDebut+1).setValue('01/10/2026');modifiees++;
    }
  });
  if(modifiees&&typeof supprimerSnapshotChargesFixes20260828_==='function')supprimerSnapshotChargesFixes20260828_();
  props.setProperty(FIXED_CHARGES_ACCESSIO_MIGRATION_KEY_,'1');
  return {ok:true,modifiees};
}

function preparerReferentielChargesFixes20260829_(){
  migrerCategoriesChargesFixes20260829_();
  migrerDoublonTelecom20260829_();
  migrerDebutAccessio20260829_();
}

function chargerChargesFixesReview20260829(){
  preparerReferentielChargesFixes20260829_();
  const r=chargerChargesFixesReview20260828();if(!r||!r.ok)return r;
  const dc=dateBudgetSoftQualite20260829_(r.cycles&&r.cycles.courant&&r.cycles.courant.debut),fc=dateBudgetSoftQualite20260829_(r.cycles&&r.cycles.courant&&r.cycles.courant.fin);
  const dp=dateBudgetSoftQualite20260829_(r.cycles&&r.cycles.precedent&&r.cycles.precedent.debut),fp=dateBudgetSoftQualite20260829_(r.cycles&&r.cycles.precedent&&r.cycles.precedent.fin);
  const courant=dc&&fc?{debut:dc,fin:fc}:null,precedent=dp&&fp?{debut:dp,fin:fp}:null;
  r.Charges_fixes=(r.Charges_fixes||[]).map(c=>Object.assign({},c,{applicable_cycle_courant:chargeApplicableCycle20260829_(c,courant),applicable_cycle_precedent:chargeApplicableCycle20260829_(c,precedent)}));
  const actives=r.Charges_fixes.filter(c=>convertirBooleen_(c.actif)),applicables=r.Charges_fixes.filter(c=>c.applicable_cycle_courant);
  r.synthese=Object.assign({},r.synthese||{},{chargesActives:actives.length,chargesApplicables:applicables.length,montantMensuel:Math.round(actives.reduce((s,c)=>s+equivalentMensuelChargeFixe20260828_(c),0)*100)/100});
  // Réutiliser la prévision du tableau de bord sans déduire le payé du coût moyen.
  const synth=r.synthese;
  synth.resteCycle=null;
  synth.noteReste='Prévision indisponible';
  try {
    const d=chargerDashboardSyntheseV3BudgetSoft20260907(), c=d&&d.courtTerme;
    const jour=v=>Utilities.formatDate(new Date(v),Session.getScriptTimeZone(),'yyyy-MM-dd');
    if(d&&d.snapshotPerime)synth.noteReste='Prévision à actualiser';
    else if(c&&d.ok!==false&&courant&&jour(c.debut)===jour(dc)&&jour(c.fin)===jour(fc)&&
      c.chargesFixes!=null&&String(c.chargesFixes).trim()!==''&&Number.isFinite(Number(c.chargesFixes))){
      synth.resteCycle=Math.abs(Number(c.chargesFixes));
      synth.noteReste='Échéances prévues au plus tard le '+Utilities.formatDate(fc,Session.getScriptTimeZone(),'dd/MM/yyyy');
    }
  } catch(e){console.warn('Prévision des charges fixes indisponible',String(e));}
  r.versionQualite=FIXED_CHARGES_QUALITY_20260829_VERSION;
  return r;
}

function evaluerRapprochementChargeFixeSouple20260829_(charge,operation,contexte){
  if(String(operation.type||'').toLowerCase()!=='depense')return null;
  const opDate=dateRapprochementChargeFixe20260829_(operation),debut=charge.date_debut?new Date(charge.date_debut):null,fin=charge.date_fin?new Date(charge.date_fin):null;
  if(!opDate)return null;
  const derniereDate=contexte&&contexte.derniereDate?new Date(contexte.derniereDate):null;
  const avantDebut=!!(debut&&!isNaN(debut)&&opDate<debut);
  if(avantDebut&&(!derniereDate||isNaN(derniereDate)||debut>derniereDate))return null;
  if(fin&&!isNaN(fin)&&opDate>fin)return null;

  const montantReel=Math.abs(Number(operation.montant||0)),montantAttendu=Math.abs(Number(charge.montant||0));
  if(!Number.isFinite(montantReel)||montantReel<=0)return null;
  const tolerance=Math.max(Number(charge.tolerance||0.5),Math.max(1,montantAttendu*0.05));
  const ecartMontant=Math.abs(montantReel-montantAttendu),jourAttendu=Math.max(1,Math.min(31,Number(charge.jour_execution)||opDate.getDate())),ecartJours=Math.abs(opDate.getDate()-jourAttendu);
  const brut=typeof brutAudit_==='function'?brutAudit_(operation):[operation.libelle,operation.libelle_bancaire,operation.commentaire].filter(Boolean).join(' ');
  const banqueCharge=String(charge.libelle_bancaire||charge.libelle||'').trim();
  const motifCharge=typeof extraireMotifStableBanque_==='function'?extraireMotifStableBanque_(banqueCharge):normaliserChargeFixeQualite20260829_(banqueCharge);
  const motifOperation=typeof extraireMotifStableBanque_==='function'?extraireMotifStableBanque_(brut):normaliserChargeFixeQualite20260829_(brut);
  const texteCharge=normaliserChargeFixeQualite20260829_(banqueCharge),texteOperation=normaliserChargeFixeQualite20260829_(brut);
  const simCrediteur=similariteCrediteurChargeFixe20260829_(banqueCharge,brut);

  let scoreLibelle=0;
  if(motifCharge&&motifOperation&&motifCharge===motifOperation)scoreLibelle=55;
  else if(motifCharge&&texteOperation.includes(normaliserChargeFixeQualite20260829_(motifCharge)))scoreLibelle=48;
  else if(simCrediteur>=.99)scoreLibelle=48;
  else if(simCrediteur>=.5)scoreLibelle=38;
  else if(simCrediteur>0)scoreLibelle=28;
  else if(texteCharge&&texteOperation&&(texteOperation.includes(texteCharge)||texteCharge.includes(texteOperation)))scoreLibelle=35;
  if(scoreLibelle===0)return null;

  const revolving=categorieRevolving20260829_(charge);
  let scoreMontant=0;
  const exactMontant=ecartMontant<=Math.max(.01,Math.min(tolerance,1));
  if(revolving){
    if(!exactMontant&&scoreLibelle<38)return null;
    scoreMontant=exactMontant?30:(ecartMontant<=tolerance?24:8);
  }else if(exactMontant)scoreMontant=40;
  else if(ecartMontant<=tolerance)scoreMontant=32;
  else scoreMontant=Math.max(0,25-(ecartMontant/Math.max(1,montantAttendu))*100);

  const carte=operationCarteDiffereeChargeFixe20260829_(operation);
  const scoreDate=carte?0:(ecartJours<=2?20:ecartJours<=4?16:ecartJours<=7?10:ecartJours<=12?5:0);
  const compteCharge=String(charge.compte||''),compteOperation=String(operation.compte||''),compteCompatible=!compteCharge||!compteOperation||compteCharge===compteOperation,scoreCompte=compteCompatible?5:0;
  const score=Math.round(Math.min(100,scoreLibelle+scoreMontant+scoreDate+scoreCompte));
  return {score,date_operation:opDate.toISOString(),montant_reel:montantReel,montant_attendu:montantAttendu,ecart_montant:Math.round(ecartMontant*100)/100,ecart_jours:ecartJours,libelle_operation:String(operation.libelle||''),libelle_charge:String(charge.libelle||''),compte:compteOperation,compte_charge:compteCharge,compte_compatible:compteCompatible,score_libelle:Math.round(scoreLibelle),score_montant:Math.round(scoreMontant),score_date:scoreDate,similarite_crediteur:Math.round(simCrediteur*100)/100,carte_differee:carte,date_debut_ignoree:avantDebut,revolving};
}

function chargerPropositionsRapprochementChargesFixes20260829(){
  preparerReferentielChargesFixes20260829_();verifierInitialisation_();const t0=Date.now();
  const charges=lireTable_('Charges_fixes').filter(c=>convertirBooleen_(c.actif)),operations=lireTable_('Operations').filter(operationReelleChargeFixe20260828_),dates=operations.map(dateRapprochementChargeFixe20260829_).filter(Boolean);
  const derniere=dates.length?new Date(Math.max.apply(null,dates.map(d=>d.getTime()))):new Date(),courant=cycle28DepuisDate20260828_(derniere),precedent=cyclePrecedent20260828_(courant),debutRecherche=precedent.debut;
  const historique=typeof lireRapprochementsChargesFixes==='function'?lireRapprochementsChargesFixes():[],traites=new Set(historique.filter(r=>['Validé','Ignoré'].includes(String(r.statut))).map(r=>String(r.charge_fixe_id)+'|'+String(r.operation_id)));
  const opsCandidates=operations.filter(o=>{if(chargeFixeLieeOperation20260828_(o))return false;const d=dateRapprochementChargeFixe20260829_(o);return d&&d>=debutRecherche&&d<=courant.fin;});
  const candidats=[];
  charges.forEach(charge=>opsCandidates.forEach(operation=>{
    const cle=String(charge.id)+'|'+String(operation.id);if(traites.has(cle))return;
    const r=evaluerRapprochementChargeFixeSouple20260829_(charge,operation,{derniereDate:derniere});
    const seuil=categorieRevolving20260829_(charge)?60:65;
    if(!r||r.score<seuil)return;
    candidats.push(Object.assign({},r,{charge_fixe_id:String(charge.id),operation_id:String(operation.id),cycle_cle:cleCycleChargeFixe20260829_(new Date(r.date_operation))}));
  }));

  const operationPrise=new Set(),chargeCyclePris=new Set(),propositions=[];
  candidats.sort((a,b)=>Number(b.score)-Number(a.score)||Number(a.ecart_montant)-Number(b.ecart_montant)||Number(a.ecart_jours)-Number(b.ecart_jours)).forEach(c=>{
    const op=String(c.operation_id),cc=String(c.charge_fixe_id)+'|'+String(c.cycle_cle||'');
    if(operationPrise.has(op)||chargeCyclePris.has(cc))return;
    operationPrise.add(op);chargeCyclePris.add(cc);propositions.push(c);
  });
  return {ok:true,version:FIXED_CHARGES_QUALITY_20260829_VERSION,propositions,nombre:propositions.length,_performance:{serveurMs:Date.now()-t0,operationsCandidates:opsCandidates.length,comparaisons:charges.length*opsCandidates.length}};
}

function auditerChargesFixesCyclePrecedent20260829(){
  preparerReferentielChargesFixes20260829_();verifierInitialisation_();
  const charges=lireTable_('Charges_fixes').filter(c=>convertirBooleen_(c.actif)),operations=lireTable_('Operations').filter(operationReelleChargeFixe20260828_),dates=operations.map(dateRapprochementChargeFixe20260829_).filter(Boolean);
  const derniere=dates.length?new Date(Math.max.apply(null,dates.map(d=>d.getTime()))):new Date(),courant=cycle28DepuisDate20260828_(derniere),precedent=cyclePrecedent20260828_(courant);
  const opsPrev=operations.filter(o=>{const d=dateRapprochementChargeFixe20260829_(o);return d&&d>=precedent.debut&&d<=precedent.fin;});
  return charges.map(charge=>{
    const liees=opsPrev.filter(o=>chargeFixeLieeOperation20260828_(o)===String(charge.id));
    if(liees.length)return {charge_fixe_id:String(charge.id),libelle:String(charge.libelle||''),categorie:String(charge.categorie||''),statut:'rapprochee',operations:liees.length,reel:Math.round(liees.reduce((s,o)=>s+Math.abs(Number(o.montant||0)),0)*100)/100};
    const meilleurs=opsPrev.map(o=>({o,r:evaluerRapprochementChargeFixeSouple20260829_(charge,o,{derniereDate:derniere})})).filter(x=>x.r).sort((a,b)=>b.r.score-a.r.score).slice(0,3);
    const best=meilleurs[0];return {charge_fixe_id:String(charge.id),libelle:String(charge.libelle||''),categorie:String(charge.categorie||''),statut:'non_rapprochee',meilleur_score:best?best.r.score:0,meilleur_operation:best?String(best.o.libelle||''):'',meilleur_montant:best?Math.abs(Number(best.o.montant||0)):null,compte_compatible:best?best.r.compte_compatible:null,score_libelle:best?best.r.score_libelle:0,score_montant:best?best.r.score_montant:0,score_date:best?best.r.score_date:0,date_debut_ignoree:best?!!best.r.date_debut_ignoree:false,revolving:best?!!best.r.revolving:false};
  });
}
