const TREASURY_FORECAST_DOCTRINE_20260901_VERSION='2026-09-28.2';

function chargerSocleTresorerie20260831SansDebitCbLegacy20260910_(dateCible,ctx){
  if(typeof chargerTresoreriePrevisionnelle20260831!=='function')return null;
  if(typeof estimationDebitCbDiffereTresorerie20260901_!=='function')return chargerTresoreriePrevisionnelle20260831(dateCible,ctx);
  const legacy=estimationDebitCbDiffereTresorerie20260901_;
  try{estimationDebitCbDiffereTresorerie20260901_=function(){return null;};return chargerTresoreriePrevisionnelle20260831(dateCible,ctx);}finally{estimationDebitCbDiffereTresorerie20260901_=legacy;}
}
function filtrerRevenusCanonCycleCourantTresorerie20260922_(lignes,reference){
  // Déprécié 2026-09-28 : la projection bancaire doit conserver les R0 du cycle courant.
  // Leur présence/absence est décidée exclusivement par revenusCanoniquesTresorerie20260831_.
  return (lignes||[]).slice();
}

function completerRecettesPlanDuesTresorerie20260927_(lignes,reference,cible){
  const out=(lignes||[]).slice();
  if(typeof occurrencesRecettesCertainesDuesRevenuePublicationFix20260922_!=='function')return out;
  const ref=reference instanceof Date?new Date(reference):new Date(reference||0);
  const finCible=cible instanceof Date?new Date(cible):new Date(cible||0);
  if(isNaN(ref)||isNaN(finCible))return out;
  const finCycle=typeof dateFinCycleCanonBudgetSoft20260906_==='function'
    ?dateFinCycleCanonBudgetSoft20260906_(ref)
    :new Date(ref.getFullYear(),ref.getMonth(),27,23,59,59,999);
  finCycle.setHours(23,59,59,999);
  const fin=new Date(Math.min(finCycle.getTime(),finCible.getTime()));
  const debut=new Date(ref.getFullYear(),ref.getMonth(),1,0,0,0,0);
  const report=typeof dateJourSuivantPlanForecast20260912_==='function'
    ?dateJourSuivantPlanForecast20260912_(ref)
    :new Date(ref.getFullYear(),ref.getMonth(),ref.getDate()+1,12,0,0,0);
  const dus=occurrencesRecettesCertainesDuesRevenuePublicationFix20260922_(ref,debut,fin)||[];
  dus.forEach(function(o){
    const id=String(o&&o.eventId||o&&o.id||''),idx=Number(o&&o.occurrence||1),montant=Math.abs(Number(o&&o.montant||0));
    if(!id||!montant)return;
    const deja=out.some(function(x){
      return String(x&&x.source||'')==='evenement'&&String(x&&x.sourceId||'')===id&&
        (Number(x&&x.occurrence||0)===idx||Math.abs(Number(x&&x.montantSigne||0)-montant)<.011);
    });
    if(deja)return;
    const origine=typeof dateRevenuePublicationFix20260912_==='function'
      ?dateRevenuePublicationFix20260912_(o&&o.date_effet||o&&o.date_prevue)
      :new Date(o&&o.date_effet||o&&o.date_prevue||0);
    let d=origine&&!isNaN(origine)&&origine>ref?new Date(origine):new Date(report);
    if(d<=ref||d>finCible)return;
    out.push({
      id:'event:'+id+':'+idx+(origine&&origine<=ref?':retard':''),
      source:'evenement',sourceId:id,occurrence:idx,occurrences:Number(o&&o.occurrences||1),
      date:d.toISOString(),libelle:String(o&&o.libelle||'Événement recette'),
      categorie:String(o&&o.categorie||''),compte:String(o&&o.compte||''),
      montantSigne:arrondiTresorerie_(montant),certitude:'tres_probable',
      preuve:origine&&origine<=ref
        ?'Occurrence de recette Plan encore due · date prévue '+(typeof isoPlanForecast20260912_==='function'?isoPlanForecast20260912_(origine):String(origine))+' · reportée au premier jour projetable'
        :'Occurrence future de recette Plan encore due',
      dateConventionnelle:false,
      datePrevueOrigine:origine&&typeof isoPlanForecast20260912_==='function'?isoPlanForecast20260912_(origine):'',
      enRetard:!!(origine&&origine<=ref),
      ownerRecetteDue:'occurrencesRecettesCertainesDuesRevenuePublicationFix20260922_'
    });
  });
  return out;
}

function auditerRecettesPlanDuesTresorerie20260927(){
  const cible='2026-10-27';
  const t=typeof chargerTresoreriePrevisionnelle20260901==='function'?chargerTresoreriePrevisionnelle20260901(cible):null;
  const ref=t&&t.dateReference?new Date(t.dateReference):new Date();
  const fin=typeof dateFinCycleCanonBudgetSoft20260906_==='function'?dateFinCycleCanonBudgetSoft20260906_(ref):new Date(ref.getFullYear(),ref.getMonth(),27,23,59,59,999);
  const debut=new Date(ref.getFullYear(),ref.getMonth(),1,0,0,0,0);
  const dus=typeof occurrencesRecettesCertainesDuesRevenuePublicationFix20260922_==='function'
    ?occurrencesRecettesCertainesDuesRevenuePublicationFix20260922_(ref,debut,fin):[];
  const lignes=Array.isArray(t&&t.lignes)?t.lignes:[];
  const controles=(dus||[]).map(function(o){
    const id=String(o&&o.eventId||o&&o.id||''),idx=Number(o&&o.occurrence||1),montant=Math.abs(Number(o&&o.montant||0));
    const ll=lignes.filter(function(x){return String(x&&x.source||'')==='evenement'&&String(x&&x.sourceId||'')===id&&Number(x&&x.montantSigne||0)>0;});
    return{id:id,occurrence:idx,libelle:String(o&&o.libelle||''),montant:montant,couvert:ll.some(function(x){return Math.abs(Number(x&&x.montantSigne||0)-montant)<.011;}),lignes:ll};
  });
  const out={ok:!!t&&t.ok!==false&&controles.every(function(x){return x.couvert;}),lectureSeule:true,version:'2026-09-27.1',dateReference:String(t&&t.dateReference||''),controles:controles};
  console.log('[AUDIT RECETTES PLAN DUES TRESORERIE 20260927] '+JSON.stringify(out));
  return out;
}

function chargerTresoreriePrevisionnelle20260901(dateCible,cerberePrecharge,ctx){
  const r=chargerSocleTresorerie20260831SansDebitCbLegacy20260910_(dateCible,ctx);if(!r||!r.ok)return r;
  const reference=new Date(r.dateReference||new Date()),cible=new Date(r.dateCible||new Date()),evenements=lireFeuilleDynamiquePlan_('Plan_Evenements'),actions=lireFeuilleDynamiquePlan_('Plan_Actions'),ops=lireTable_('Operations'),hard=(r.lignes||[]).filter(x=>x.source==='operation_future');
  let lignes=recalerFluxPlanCarteTresorerie20260901_(r.lignes||[],evenements,actions,hard,reference,cible);
  lignes=filtrerRevenusCanonCycleCourantTresorerie20260922_(lignes,reference);
  lignes=filtrerActionsPlanEffectivesTresorerie20260908_(lignes,actions).filter(x=>!['debit_cb_estime','ep_immediat_estime'].includes(String(x&&x.source||'')));
  // Garde terminale 2026-09-27 : une recette Plan explicitement encore due ne
  // peut jamais disparaître de la projection au passage d'une journée.
  lignes=completerRecettesPlanDuesTresorerie20260927_(lignes,reference,cible);
  const projectionEp=projectionEnvelopePilotableTresorerie20260913_(ops,reference,cible,cerberePrecharge);
  if(projectionEp.immediat)lignes.push(projectionEp.immediat);if(projectionEp.debitsCb.length)lignes.push.apply(lignes,projectionEp.debitsCb);
  lignes=dedoublonnerPrevisionsTresorerie20260831_(lignes);lignes.sort((a,b)=>new Date(a.date)-new Date(b.date)||rangCertitudeTresorerie_(a.certitude)-rangCertitudeTresorerie_(b.certitude));
  const out=recalculerSortieTresorerie20260901_(r,lignes,reference,cible);out.diagnostic20260831=out.diagnostic20260831||{};out.diagnostic20260831.cerberePrechargeProjection=!!cerberePrecharge;out.diagnostic20260831.enveloppePilotable20260913=projectionEp.diagnostic;return out;
}
function listerMouvementsFutursTresorerie20260901(dateCible){const r=chargerTresoreriePrevisionnelle20260901(dateCible||dateDansJoursTresorerie_(45));return{ok:r.ok,version:r.version,dateReference:r.dateReference,dateCible:r.dateCible,lignes:r.lignes||[],confiance:r.confiance,diagnostic20260831:r.diagnostic20260831||{}};}
function normaliserStatutActionTresorerie20260908_(v){return String(v||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');}
function actionPlanEffectiveTresorerie20260908_(a){if(!a)return false;const confirme=a.impact_confirme===true||String(a.impact_confirme)==='true',statut=normaliserStatutActionTresorerie20260908_(a.statut);return confirme&&['effective','effectif'].includes(statut);}
function filtrerActionsPlanEffectivesTresorerie20260908_(lignes,actions){const index=Object.fromEntries((actions||[]).map(a=>[String(a.id||''),a]));return(lignes||[]).filter(x=>String(x&&x.source||'')!=='action'||actionPlanEffectiveTresorerie20260908_(index[String(x.sourceId||'')]));}
function paiementCartePlanTresorerie20260901_(o){return /^(cb|carte|carte bancaire)$/i.test(String(o&&o.mode_paiement||'').trim());}
// Carte à débit différé du compte Hello. La date de facture reste indicative.
// Un mouvement importé prévaut toujours sur cette estimation.
function debitEstimeCartePlan20261226_(achat){
  const mois=achat.getMonth()+(achat.getDate()>28?1:0);
  const d=new Date(achat.getFullYear(),mois+1,0,12);
  while(d.getDay()===0||d.getDay()===6)d.setDate(d.getDate()-1);
  // Un achat en fin de week-end ne peut être débité avant sa date.
  if(d<debutJourTresorerie20260831_(achat)){
    d.setMonth(d.getMonth()+2,0);
    while(d.getDay()===0||d.getDay()===6)d.setDate(d.getDate()-1);
  }
  return d;
}

function recalerFluxPlanCarteTresorerie20260901_(lignes,evenements,actions,hard,reference,cible){
  const ev=Object.fromEntries((evenements||[]).map(x=>[String(x.id||''),x]));
  const ac=Object.fromEntries((actions||[]).map(x=>[String(x.id||''),x]));
  const out=[],utilises=new Set();
  const carte=e=>e&&e.id&&e.date_effet&&paiementCartePlanTresorerie20260901_(e)&&
    String(e.type||'').toLowerCase()==='depense'&&!isNaN(new Date(e.date_effet));
  (lignes||[]).forEach(x=>{
    const src=x.source==='evenement'?ev[String(x.sourceId||'')]:x.source==='action'?ac[String(x.sourceId||'')]:null;
    // Reconstruire les échéances datées avant tout rapprochement par montant.
    if(x.source==='evenement'&&carte(src))return;
    if(!src||Number(x.montantSigne||0)>=0||!paiementCartePlanTresorerie20260901_(src)){out.push(x);return;}
    const d0=new Date(x.date);if(isNaN(d0)){out.push(x);return;}
    const d=dernierJourMoisTresorerie20260901_(d0.getFullYear(),d0.getMonth());
    if(d<=reference||d>cible||operationCouvrePrevisionTresorerie_(hard,d,Number(x.montantSigne||0),x.libelle||''))return;
    out.push(Object.assign({},x,{date:d.toISOString(),preuve:String(x.preuve||'Flux Plan')+' · paiement CB : débit bancaire différé fin de mois'}));
  });
  (evenements||[]).filter(carte).forEach(e=>{
    if(evenementProuveClosPlanForecast20260912_(e)||estSuspensionTemporaireTresorerie20260831_(e))return;
    const cert=statutNormaliseEvenementPlanForecast20260912_(e.certitude||'certaine');
    if(['incertaine','incertain','hypothetique'].includes(cert))return;
    const mots=normaliserLibelleTresorerie20260831_(e.libelle).split(' ').filter(m=>m.length>=4&&!['salle','bains','carte','paiement','echeance','echeances'].includes(m));
    occurrencesEvenementEtatBudgetSoft20260922_(e).forEach(o=>{
      if(o.rapprochee)return;
      const achat=new Date(o.date),m=-Math.abs(Number(o.montant));
      if(isNaN(achat)||!Number.isFinite(m)||!m)return;
      const d=debitEstimeCartePlan20261226_(achat);
      if(d<=reference||d>cible)return;
      const origine=isoPlanForecast20260912_(achat);
      const candidats=(hard||[]).filter(h=>{
        if(utilises.has(h)||!h.date_achat||Math.round(h.montantSigne*100)!==Math.round(m*100))return false;
        const jour=new Date(h.date_achat);
        if(isNaN(jour)||Math.abs(debutJourTresorerie20260831_(jour)-debutJourTresorerie20260831_(achat))>3.1*86400000)return false;
        const banque=normaliserLibelleTresorerie20260831_(h.libelle).split(' ');
        return mots.some(mot=>banque.includes(mot));
      });
      if(candidats.length===1){utilises.add(candidats[0]);return;}
      let libelle=String(e.libelle||'Événement');
      const serie=libelle.match(/échéances\s+(\d+)\s+et\s+(\d+)$/i);
      if(serie&&o.total===2)libelle=libelle.replace(serie[0],'échéance '+serie[o.index]);
      else if(o.total>1)libelle+=' · échéance '+o.index+'/'+o.total;
      out.push({id:'eventcb:'+e.id+':'+o.index,source:'evenement',sourceId:e.id,occurrence:o.index,occurrences:o.total,
        date:d.toISOString(),datePrevueOrigine:origine,debitCarteEstime:true,libelle:libelle,
        categorie:e.categorie||'',compte:e.compte||'',montantSigne:m,
        certitude:cert==='certaine'?'tres_probable':'prevu',preuve:'CB prévue le '+origine+' · débit estimé après arrêté du 28',dateConventionnelle:false});
    });
  });
  return out;
}

/**
 * Le snapshot global fournit historiquement une base Cerbère brute à la projection.
 * Pour EP, une base brute n'est pas suffisante : la consommation pilotable doit avoir
 * traversé les mêmes corrections et propriétaires que le cockpit publié. On compose
 * donc le cockpit final depuis cette base avant de lire EP. Aucune formule parallèle.
 */
function cerbereProjectionEpTresorerie20260913_(cerberePrecharge){
  let c=cerberePrecharge||null;
  try{
    const p0=c&&Array.isArray(c.periodes)?c.periodes[0]:null;
    const estFinal=!!(p0&&p0.v37&&p0.v37.cockpit20260902&&c.diagnostic&&c.diagnostic.p1Doctrine20260912);
    if(c&&!estFinal&&typeof composerCerbereCockpitDepuisBaseSnapshotBudgetSoft20260910_==='function')c=composerCerbereCockpitDepuisBaseSnapshotBudgetSoft20260910_(c);
    if(!c){const chargeur=typeof chargerCerbereCockpit20260902==='function'?chargerCerbereCockpit20260902:(typeof chargerCerbereV374==='function'?chargerCerbereV374:null);if(chargeur)c=chargeur();}
    if(c&&typeof enrichirEnvelopePilotableBudgetSoft20260913_==='function')enrichirEnvelopePilotableBudgetSoft20260913_(c);
  }catch(e){c=null;}
  return c;
}
const BUDGETSOFT_CB_PREVISION_CALIBRATION_20260925=1950;
const BUDGETSOFT_CB_PREVISION_CALIBRATION_MOIS_20260925='2026-09';

function totalCbConnuPourDebitTresorerie20260925_(ops,debit){
  const y=debit.getFullYear(),m=debit.getMonth();
  return arrondiTresorerie_((ops||[]).reduce((s,o)=>{
    if(!estOperationCarteTresorerie20260901_(o))return s;
    if(/\[RECURRENCE:[^\]]+\]/.test(String(o&&o.commentaire||'')))return s;
    const montant=Number(o&&o.montant||0);if(!(montant<0))return s;
    const d=typeof dateOpTresorerie_==='function'?dateOpTresorerie_(o):new Date(o&&o.date_comptable||o&&o.date||0);
    if(!d||isNaN(d)||d.getFullYear()!==y||d.getMonth()!==m)return s;
    return s+Math.abs(montant);
  },0));
}

function cibleCbMensuelleGlissanteTresorerie20260925_(ops,debit){
  const calibration=new Date(2026,8,1,12,0,0,0),fin=new Date(debit.getFullYear(),debit.getMonth(),1,12,0,0,0);
  const valeurs=[BUDGETSOFT_CB_PREVISION_CALIBRATION_20260925],historique=[];
  let d=new Date(calibration.getFullYear(),calibration.getMonth(),1,12,0,0,0),guard=0;
  while(d<fin&&guard++<24){
    const prochain=new Date(d.getFullYear(),d.getMonth()+1,1,12,0,0,0);
    // Septembre 2026 est la période d'étalonnage : sa réalisation ne devient
    // disponible pour la cible suivante qu'une fois le mois clos.
    const total=totalCbConnuPourDebitTresorerie20260925_(ops,new Date(d.getFullYear(),d.getMonth()+1,0,12,0,0,0));
    if(total>0){valeurs.push(total);historique.push({mois:Utilities.formatDate(d,Session.getScriptTimeZone(),'yyyy-MM'),total:total});}
    d=prochain;
  }
  const fenetre=valeurs.slice(-4),cible=arrondiTresorerie_(fenetre.reduce((s,x)=>s+x,0)/Math.max(1,fenetre.length));
  return{cible:cible,calibration:BUDGETSOFT_CB_PREVISION_CALIBRATION_20260925,fenetre:fenetre,historique:historique};
}

function projectionEnvelopePilotableTresorerie20260913_(ops,reference,cible,cerberePrecharge){
  const c=cerbereProjectionEpTresorerie20260913_(cerberePrecharge),ps=c&&Array.isArray(c.periodes)?c.periodes:[];
  const courant=ps[0]||null;
  let impactCourant=null,immediat=null;

  if(courant&&typeof calculerImpactPrevisionnelEpBudgetSoft20260913_==='function'){
    impactCourant=calculerImpactPrevisionnelEpBudgetSoft20260913_(courant,ops,reference);
    const fin=dateCockpit20260902_(courant&&courant.periode&&courant.periode.fin);
    const immediatMontant=Math.max(0,Number(impactCourant&&impactCourant.immediat||0));
    if(immediatMontant>0&&fin&&fin>reference&&fin<=cible)immediat={
      id:'ep_immediat_estime:'+courant.clePilotage,
      source:'ep_immediat_estime',
      sourceId:String(courant.clePilotage||''),
      date:fin.toISOString(),
      libelle:'Part non CB estimée de l’EP restant',
      categorie:'Enveloppe pilotable',
      compte:'',
      montantSigne:-arrondiTresorerie_(immediatMontant),
      certitude:'estime',
      preuve:'EP décidé - Réel pilotable ; 10 % du reliquat projeté hors CB différée',
      dateConventionnelle:true,
      ownerEp:BUDGETSOFT_EP_OWNER_20260913,
      tauxCbPilotablePct:90
    };
  }

  /*
   * Doctrine bancaire :
   * - les achats CB déjà réels restent des lignes certaines à leur date de débit ;
   * - ils ont déjà consommé l'EP et ne sont donc jamais soustraits une seconde fois ;
   * - pour chaque cycle Cerbère disponible, 90 % de l'EP restant est projeté
   *   au prochain débit CB ;
   * - les charges fixes CB sont hors EP et restent au propriétaire Charges_fixes ;
   * - 1 950 € reste seulement un étalon statistique de cohérence, jamais un plafond
   *   ni une cible qui modifie le calcul.
   */
  const debitsCb=[],diagnosticsCycles=[];
  (ps||[]).forEach(function(p,index){
    if(!p||typeof calculerImpactPrevisionnelEpBudgetSoft20260913_!=='function')return;
    const periode=p.periode||p,fin=dateCockpit20260902_(periode&&periode.fin);
    if(!fin)return;
    const impact=index===0&&impactCourant?impactCourant:calculerImpactPrevisionnelEpBudgetSoft20260913_(p,ops,reference);
    const debit=prochaineDateDebitCbTresorerie20260901_(fin);
    if(!debit||isNaN(debit)||debit<=reference||debit>cible)return;
    const residuel=arrondiTresorerie_(Math.max(0,Number(impact&&impact.differe||0)));
    const connu=totalCbConnuPourDebitTresorerie20260925_(ops,debit);
    const totalProjete=arrondiTresorerie_(connu+residuel);
    const ecartEtalon=arrondiTresorerie_(totalProjete-BUDGETSOFT_CB_PREVISION_CALIBRATION_20260925);
    diagnosticsCycles.push({
      index:index+1,
      cle:String(p.clePilotage||''),
      finCycle:Utilities.formatDate(fin,Session.getScriptTimeZone(),'yyyy-MM-dd'),
      dateDebit:Utilities.formatDate(debit,Session.getScriptTimeZone(),'yyyy-MM-dd'),
      ep:Number(impact&&impact.ep||0),
      consomme:Number(impact&&impact.consomme||0),
      resteAEngager:Number(impact&&impact.resteAEngager||0),
      cbDejaConnue:connu,
      cbEstimeeSurEp:residuel,
      totalCbProjete:totalProjete,
      etalon1950:BUDGETSOFT_CB_PREVISION_CALIBRATION_20260925,
      ecartEtalon:ecartEtalon
    });
    if(residuel<=0)return;
    debitsCb.push({
      id:'debit_cb_estime:'+debit.getTime()+':ep:'+String(p.clePilotage||index),
      source:'debit_cb_estime',
      sourceId:'cb:'+debit.getFullYear()+'-'+(debit.getMonth()+1),
      date:debit.toISOString(),
      libelle:'Part CB différée estimée de l’EP restant',
      categorie:'Carte à débit différé',
      compte:'',
      montantSigne:-residuel,
      certitude:'estime',
      preuve:'EP décidé - Réel pilotable ; 90 % du reliquat projeté en CB différée ; charges fixes CB exclues',
      dateConventionnelle:false,
      ep:Number(impact&&impact.ep||0),
      epConsomme:Number(impact&&impact.consomme||0),
      epRestant:Number(impact&&impact.resteAEngager||0),
      tauxCbPilotablePct:90,
      cbDejaEngage:connu,
      residuelCb:residuel,
      calibrationCb:BUDGETSOFT_CB_PREVISION_CALIBRATION_20260925,
      ecartEtalon1950:ecartEtalon,
      partCerbere:residuel,
      partEp:residuel,
      partFinMois:0,
      moteurCerbere:String(c&&c.version||''),
      ownerCb:'ep_restant_90pct_20260925'
    });
  });

  return{
    immediat:immediat,
    debitsCb:debitsCb,
    diagnostic:{
      version:'2026-09-25.2',
      ownerEp:!!(courant&&impactCourant),
      proprietaireEp:typeof BUDGETSOFT_EP_OWNER_20260913!=='undefined'?BUDGETSOFT_EP_OWNER_20260913:'',
      ownerCb:'ep_restant_90pct_20260925',
      doctrineCb:'CB bancaire = achats réels déjà connus + 90 % de l’EP restant ; charges fixes CB hors EP ; 1 950 € = étalon de contrôle uniquement',
      calibrationCb:BUDGETSOFT_CB_PREVISION_CALIBRATION_20260925,
      ep:Number(impactCourant&&impactCourant.ep||0),
      consomme:Number(impactCourant&&impactCourant.consomme||0),
      resteAEngager:Number(impactCourant&&impactCourant.resteAEngager||0),
      immediat:Number(impactCourant&&impactCourant.immediat||0),
      differe:Number(impactCourant&&impactCourant.differe||0),
      differeEpDiagnostic:Number(impactCourant&&impactCourant.differe||0),
      tauxDifferePct:Number(impactCourant&&impactCourant.tauxDifferePct||0),
      tauxObservePct:Number(impactCourant&&impactCourant.tauxObservePct||0),
      reconciliation:Number(impactCourant&&impactCourant.reconciliation||0),
      profil:impactCourant&&impactCourant.profil||null,
      cycles:diagnosticsCycles
    }
  };
}
function estimationsDebitsCbDiffereTresorerie20260908_(ops,reference,cible,cerberePrecharge){return projectionEnvelopePilotableTresorerie20260913_(ops,reference,cible,cerberePrecharge).debitsCb;}
function estimationDebitCbDiffereTresorerie20260901V2_(ops,reference,cible,cerberePrecharge){const xs=estimationsDebitsCbDiffereTresorerie20260908_(ops,reference,cible,cerberePrecharge);return xs.length?xs[0]:null;}
function recalculerSortieTresorerie20260901_(r,lignes,reference,cible){const variation=arrondiTresorerie_((lignes||[]).reduce((s,x)=>s+Number(x.montantSigne||0),0)),certain=arrondiTresorerie_((lignes||[]).filter(x=>x.certitude==='certain').reduce((s,x)=>s+Number(x.montantSigne||0),0)),tresProbable=arrondiTresorerie_((lignes||[]).filter(x=>['certain','tres_probable'].includes(x.certitude)).reduce((s,x)=>s+Number(x.montantSigne||0),0));r.version=TREASURY_FORECAST_DOCTRINE_20260901_VERSION;r.lignes=lignes;r.variationPrevue=variation;r.soldePrevisionnel=arrondiTresorerie_(Number(r.soldeReel||0)+variation);r.fourchette={certain:arrondiTresorerie_(Number(r.soldeReel||0)+certain),tresProbable:arrondiTresorerie_(Number(r.soldeReel||0)+tresProbable),toutesHypotheses:r.soldePrevisionnel};r.resume=resumeTresorerie20260831_(lignes);r.confiance=confianceTresorerie_(reference,cible,lignes);r.diagnostic20260831=r.diagnostic20260831||{};r.diagnostic20260831.passeTerminalePlanCb=true;r.diagnostic20260831.actionsPlanTresorerie='uniquement impact_confirme + statut Effectif/Effective';r.diagnostic20260831.revenusR0CycleCourant='R0 du cycle courant conservé ; le Réel remplace ou consomme la prévision selon le propriétaire canonique des recettes';r.diagnostic20260831.debitCbDoctrine='CB bancaire : achats réels déjà connus + 90 % de l’EP restant ; charges fixes CB séparées ; 1 950 € conservé comme étalon statistique uniquement';r.diagnostic20260831.optimisationCerbereCb='Cerbère préchargé finalisé en cockpit avant lecture EP';r.diagnostic20260831.suppressionCbLegacy20260831='estimation legacy neutralisée sur le chemin canonique';r.diagnostic20260831.reutilisationCerbereSnapshot='snapshot peut fournir une base Cerbère, finalisée avant projection EP';return r;}
