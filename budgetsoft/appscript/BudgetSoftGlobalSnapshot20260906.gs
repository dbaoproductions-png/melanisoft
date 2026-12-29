const BUDGETSOFT_GLOBAL_SNAPSHOT_VERSION='2026-09-14.2';
const BUDGETSOFT_GLOBAL_SNAPSHOT_PREFIX='BUDGETSOFT_GLOBAL_SNAPSHOT_';
const BUDGETSOFT_GLOBAL_SNAPSHOT_CHUNK=7000;
const BUDGETSOFT_HISTORY_SHEET='BudgetSoft_History';

/**
 * Etat global atomique BudgetSoft.
 * Une révision n'est publiée que si les valeurs transversales sont cohérentes.
 * Les sources brutes ne sont jamais stockées dans le snapshot : elles sont lues
 * une fois pendant la construction puis réduites en sorties canoniques.
 */
function reconstruireSnapshotGlobalLegacyBudgetSoft20260906_(origine){
  verifierInitialisation_();
  const lock=LockService.getDocumentLock();
  if(!lock.tryLock(3000))return{ok:false,version:BUDGETSOFT_GLOBAL_SNAPSHOT_VERSION,enCours:true,message:'Une reconstruction BudgetSoft est déjà en cours.'};
  const t0=Date.now();
  try{
    const construire=function(){
      const genereLe=new Date().toISOString(),modules={},erreurs=[];
      function prendre(nom,fn){
        try{const v=typeof fn==='function'?fn():null;modules[nom]=v;return v;}
        catch(e){const x={module:nom,erreur:String(e&&e.message||e)};erreurs.push(x);modules[nom]={ok:false,erreur:x.erreur};return modules[nom];}
      }

      const sources=chargerToutesLesDonnees();
      modules.sourceMeta={version:sources&&sources.meta&&sources.meta.version||'',tables:{}};
      Object.keys(sources||{}).forEach(k=>{if(Array.isArray(sources[k]))modules.sourceMeta.tables[k]=sources[k].length;});

      const comptes=prendre('comptes',()=>typeof construireSyntheseComptes20260828_==='function'?construireSyntheseComptes20260828_():chargerSyntheseComptes20260828());
      const credits=prendre('credits',()=>typeof chargerCreditsEtDettesV2==='function'?chargerCreditsEtDettesV2():null);
      const dashboard=prendre('dashboard',()=>typeof chargerDashboardReelV2==='function'?chargerDashboardReelV2():(typeof chargerDashboardReel==='function'?chargerDashboardReel():null));
      const patrimoine=prendre('patrimoine',()=>typeof composerPatrimoineCanoniqueBudgetSoft20260906_==='function'?composerPatrimoineCanoniqueBudgetSoft20260906_(sources,comptes,credits):chargerPatrimoine());

      // Trésorerie canonique = math comptable pure. Elle seule fait autorité pour
      // les soldes prévisionnels BudgetSoft. L'ancien moteur enrichi est conservé
      // temporairement comme projection étendue/diagnostic, jamais comme vérité.
      const cibleFinCycle=typeof dateFinCycleCanonBudgetSoft20260906_==='function'?dateFinCycleCanonBudgetSoft20260906_(new Date()):new Date();
      const tresorerieComptable=prendre('tresorerieComptable',()=>typeof construireTresorerieComptableCanoniqueBudgetSoft20260906_==='function'
        ?construireTresorerieComptableCanoniqueBudgetSoft20260906_(sources,comptes,cibleFinCycle,new Date())
        :null);
      prendre('projectionEtendue',()=>typeof chargerTresorerieFinCycle20260830==='function'?chargerTresorerieFinCycle20260830():null);

      const cerbere=prendre('cerbere',()=>{
        const brut=typeof recalculerCerbereCockpitP1Frais20260912_==='function'
          ?recalculerCerbereCockpitP1Frais20260912_({contexteExterne:true})
          :(typeof chargerCerbereCockpit20260902==='function'?chargerCerbereCockpit20260902():null);
        if(!brut)throw new Error('Cerbère frais absent pendant la construction du snapshot.');
        if(brut.ok===false)throw new Error('Cerbère frais en erreur : '+String(brut.erreur||brut.stage||brut.message||'cause inconnue'));
        if(!Array.isArray(brut.periodes)||brut.periodes.length<2)throw new Error('Cerbère frais incomplet : deux périodes C1/C2 sont requises.');
        const normalise=typeof normaliserCerbereCfPourSnapshot20260914_==='function'
          ?normaliserCerbereCfPourSnapshot20260914_(brut,sources)
          :brut;
        const attendu=typeof BUDGETSOFT_CERBERE_CF_SNAPSHOT_BUILD_20260914_VERSION!=='undefined'
          ?String(BUDGETSOFT_CERBERE_CF_SNAPSHOT_BUILD_20260914_VERSION)
          :'2026-09-14.4';
        const obtenu=String(normalise&&normalise.diagnostic&&normalise.diagnostic.cfSnapshotBuild20260914&&normalise.diagnostic.cfSnapshotBuild20260914.version||'');
        if(obtenu!==attendu)throw new Error('Normalisation Charges_fixes absente du Cerbère construit : attendu '+attendu+', obtenu '+(obtenu||'vide'));
        return normalise;
      });
      const cerbereExpress=prendre('cerbereExpress',()=>typeof chargerVueCerbereExpressSansContexte20260827_==='function'?chargerVueCerbereExpressSansContexte20260827_():null);

      const transversales=typeof construireTransversalesBudgetSoft20260906_==='function'
        ?construireTransversalesBudgetSoft20260906_(Object.assign({sources:sources},modules))
        :{};
      if(tresorerieComptable&&transversales&&transversales.tresorerie){
        transversales.tresorerie={
          version:tresorerieComptable.version||'',
          soldeReel:Number(tresorerieComptable.soldeReel),
          variationComptableCertaine:Number(tresorerieComptable.variationComptableCertaine),
          soldePrevisionnel:Number(tresorerieComptable.soldePrevisionnel),
          dateCible:tresorerieComptable.dateCible||'',
          nombreOperationsFutures:Number(tresorerieComptable.nombreOperationsFutures||0)
        };
      }

      const provisoire={modules:modules,erreurs:erreurs,transversales:transversales};
      const coherence=typeof auditerCoherenceRevisionBudgetSoft20260906_==='function'
        ?auditerCoherenceRevisionBudgetSoft20260906_(provisoire)
        :{ok:true,version:'absent',erreurs:[],avertissements:[]};
      const revision=empreinteRevisionGlobaleBudgetSoft20260906_(genereLe,modules);
      return serialiserEtatGlobalBudgetSoft20260906_({
        ok:erreurs.length===0&&coherence.ok===true,
        publie:false,
        version:BUDGETSOFT_GLOBAL_SNAPSHOT_VERSION,
        versionDoctrine:'2026-09-06',
        revisionBudgetSoft:revision,
        genereLe,
        origine:String(origine||'manuel'),
        erreurs,
        coherence,
        transversales,
        modules,
        performance:{dureeMs:Date.now()-t0}
      });
    };

    const etat=typeof avecContexteLectureBudgetSoft20260827_==='function'
      ?avecContexteLectureBudgetSoft20260827_('budgetsoft-global-snapshot',construire)
      :construire();

    if(!etat||!etat.revisionBudgetSoft)throw new Error('Etat global BudgetSoft invalide.');
    if(etat.ok!==true){
      etat.publie=false;
      etat.message='Nouvelle révision non publiée : l’ancienne révision cohérente reste active.';
      etat.performance=Object.assign({},etat.performance||{},{dureeTotaleMs:Date.now()-t0});
      return etat;
    }

    etat.publie=true;
    ecrireSnapshotGlobalBudgetSoft20260906_(etat);
    archiverEtatBudgetSoftSiNecessaire20260906_(etat,String(origine||'manuel'));
    return Object.assign({},etat,{performance:Object.assign({},etat.performance||{},{dureeTotaleMs:Date.now()-t0})});
  }finally{lock.releaseLock();}
}

function chargerSnapshotGlobalLegacyBudgetSoft20260906_(){
  const props=PropertiesService.getDocumentProperties(),rawMeta=props.getProperty(BUDGETSOFT_GLOBAL_SNAPSHOT_PREFIX+'META');
  if(!rawMeta)return{ok:true,disponible:false,version:BUDGETSOFT_GLOBAL_SNAPSHOT_VERSION};
  try{
    const meta=JSON.parse(rawMeta),n=Number(meta.morceaux||0);if(!n)return{ok:true,disponible:false,corrompu:true,version:BUDGETSOFT_GLOBAL_SNAPSHOT_VERSION};
    let raw='';for(let i=0;i<n;i++){const part=props.getProperty(BUDGETSOFT_GLOBAL_SNAPSHOT_PREFIX+'PART_'+i);if(part==null)throw new Error('Snapshot incomplet');raw+=part;}
    const etat=JSON.parse(decoderEtatGlobalBudgetSoft20260906_(raw));
    return{ok:true,disponible:true,version:BUDGETSOFT_GLOBAL_SNAPSHOT_VERSION,revisionBudgetSoft:etat.revisionBudgetSoft,genereLe:etat.genereLe,etat};
  }catch(e){return{ok:false,disponible:false,corrompu:true,version:BUDGETSOFT_GLOBAL_SNAPSHOT_VERSION,erreur:String(e&&e.message||e)};}
}

function ecrireSnapshotGlobalBudgetSoft20260906_(etat){
  const props=PropertiesService.getDocumentProperties(),json=JSON.stringify(etat),zip=encoderEtatGlobalBudgetSoft20260906_(json),parts=[];
  for(let i=0;i<zip.length;i+=BUDGETSOFT_GLOBAL_SNAPSHOT_CHUNK)parts.push(zip.slice(i,i+BUDGETSOFT_GLOBAL_SNAPSHOT_CHUNK));
  const ancien=Number(props.getProperty(BUDGETSOFT_GLOBAL_SNAPSHOT_PREFIX+'COUNT')||0);
  parts.forEach((p,i)=>props.setProperty(BUDGETSOFT_GLOBAL_SNAPSHOT_PREFIX+'PART_'+i,p));
  for(let i=parts.length;i<ancien;i++)props.deleteProperty(BUDGETSOFT_GLOBAL_SNAPSHOT_PREFIX+'PART_'+i);
  props.setProperty(BUDGETSOFT_GLOBAL_SNAPSHOT_PREFIX+'COUNT',String(parts.length));
  props.setProperty(BUDGETSOFT_GLOBAL_SNAPSHOT_PREFIX+'META',JSON.stringify({version:BUDGETSOFT_GLOBAL_SNAPSHOT_VERSION,revisionBudgetSoft:etat.revisionBudgetSoft,genereLe:etat.genereLe,morceaux:parts.length,tailleCompressee:zip.length}));
  if(typeof invaliderCacheLectureSnapshotGlobalBudgetSoft20260925_==='function')invaliderCacheLectureSnapshotGlobalBudgetSoft20260925_();
}

function empreinteRevisionGlobaleBudgetSoft20260906_(genereLe,modules){
  const brut=JSON.stringify({version:BUDGETSOFT_GLOBAL_SNAPSHOT_VERSION,doctrine:'2026-09-06',genereLe,versions:{
    comptes:modules&&modules.comptes&&modules.comptes.version||'',credits:modules&&modules.credits&&modules.credits.version||'',
    dashboard:modules&&modules.dashboard&&modules.dashboard.versionCorrection||'',
    tresorerie:modules&&modules.tresorerieComptable&&modules.tresorerieComptable.version||'',projection:modules&&modules.projectionEtendue&&modules.projectionEtendue.version||'',
    cerbere:modules&&modules.cerbere&&modules.cerbere.version||'',cerbereExpress:modules&&modules.cerbereExpress&&modules.cerbereExpress.version||''
  }});
  const digest=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,brut,Utilities.Charset.UTF_8);
  return digest.map(b=>('0'+((b+256)%256).toString(16)).slice(-2)).join('').slice(0,20);
}

function serialiserEtatGlobalBudgetSoft20260906_(v){if(v instanceof Date)return v.toISOString();if(Array.isArray(v))return v.map(serialiserEtatGlobalBudgetSoft20260906_);if(v&&typeof v==='object'){const r={};Object.keys(v).forEach(k=>r[k]=serialiserEtatGlobalBudgetSoft20260906_(v[k]));return r;}return v;}
function encoderEtatGlobalBudgetSoft20260906_(texte){return Utilities.base64EncodeWebSafe(Utilities.gzip(Utilities.newBlob(String(texte||''),'application/json','budgetsoft-global.json')).getBytes());}
function decoderEtatGlobalBudgetSoft20260906_(texte){return Utilities.ungzip(Utilities.newBlob(Utilities.base64DecodeWebSafe(String(texte||'')),'application/gzip','budgetsoft-global.json.gz')).getDataAsString('UTF-8');}

// Expose uniquement les clôtures de la projection canonique, sans détail des écritures.
function cloturesCerbereTelegram20261229_(etat,jour){
  try{
    const p=etat.modules.projectionEtendue,c=etat.modules.dashboard.courtTerme;
    if(!p||p.ok===false||!Array.isArray(p.lignes)||c.dateReference!==jour)return '';
    const iso=x=>isoDashboardSynthese20260907_(dateDashboardSynthese20260907_(x));
    const cents=x=>{if(!Number.isFinite(x))throw Error('Montant absent');return Math.round(x*100);};
    const fin=iso(p.dateCible), flux=new Map();
    if(iso(p.dateReference)!==jour||fin<c.fin||!Number.isFinite(Date.parse(fin))||Date.parse(fin)-Date.parse(jour)>100*86400000)return '';
    let solde=cents(p.soldeReel);
    if(solde!==cents(c.soldeBancaire))return '';
    for(const l of p.lignes){
      const date=iso(l.date);
      if(!date||date<=jour||date>fin)return '';
      flux.set(date,(flux.get(date)||0)+cents(l.montantSigne));
    }
    const points=[];
    for(let t=Date.parse(jour);t<=Date.parse(fin);t+=86400000){
      const date=new Date(t).toISOString().slice(0,10);
      solde+=flux.get(date)||0;
      if(date===c.fin&&solde!==cents(c.soldeFinCycle))return '';
      points.push([date,solde]);
    }
    if(!points.length||solde!==cents(p.soldePrevisionnel))return '';
    return JSON.stringify({rev:etat.revisionBudgetSoft,unite:'centimes',points});
  }catch(e){return '';}
}

function archiverEtatBudgetSoftSiNecessaire20260906_(etat,origine){
  if(!etat||!etat.revisionBudgetSoft||etat.ok!==true)return;
  const ss=SpreadsheetApp.getActiveSpreadsheet();let sh=ss.getSheetByName(BUDGETSOFT_HISTORY_SHEET);
  if(!sh){sh=ss.insertSheet(BUDGETSOFT_HISTORY_SHEET);sh.getRange(1,1,1,18).setValues([['date_snapshot','revision','origine','version_doctrine','solde_reel','solde_previsionnel_fin_cycle','cb_deja_engagee','p1','reste_pilotable','capital_amortissable','encours_revolving','dettes_hors_credit','patrimoine_net','revenus_cycle','depenses_cycle','pluxee','erreurs','json_compact']]);sh.setFrozenRows(1);}
  const aujourd=Utilities.formatDate(new Date(etat.genereLe),Session.getScriptTimeZone(),'yyyy-MM-dd'),evenement=/import|mutation|cloture|crédit|credit|dette|plan|p0|manuel_force/i.test(String(origine||''));
  if(!evenement&&sh.getLastRow()>1){const dates=sh.getRange(2,1,sh.getLastRow()-1,1).getDisplayValues().flat();if(dates.includes(aujourd))return;}

  const m=etat.modules||{},t=etat.transversales||{},tc=t.credits||{},tt=t.tresorerie||{},tcer=t.cerbere||{},pat=m.patrimoine||{},dash=m.dashboard||{},comptes=m.comptes||{};
  const pluxee=Number.isFinite(Number(comptes.synthese&&comptes.synthese.pluxee))?Number(comptes.synthese.pluxee):'';
  const estimation=m.situationPatrimonialeEstimee;
  const totaux=estimation&&estimation.ok?Object.assign({},tc,{
    capitalAmortissable:estimation.credits.filter(c=>c.type!=='revolving').reduce((s,c)=>s+Math.round(c.capitalEstime*100),0)/100,
    encoursRevolving:estimation.credits.filter(c=>c.type==='revolving').reduce((s,c)=>s+Math.round(c.capitalEstime*100),0)/100,
    dettesHorsCredit:estimation.dettesHorsCredit
  }):tc;
  const net=estimation&&estimation.ok?estimation.patrimoineNetEstime:pat.patrimoineNet;
  const compact={transversales:t,estimation:estimation&&estimation.ok?{...totaux,patrimoineNet:net}:null,cycle:m.cerbereExpress&&m.cerbereExpress.cycle||null,patrimoine:{net:pat.patrimoineNet},dashboard:{courtTerme:dash.courtTerme||null}};
  const ligne=[
    aujourd,etat.revisionBudgetSoft,String(origine||''),etat.versionDoctrine||'',Number.isFinite(Number(tt.soldeReel))?Number(tt.soldeReel):'',Number.isFinite(Number(tt.soldePrevisionnel))?Number(tt.soldePrevisionnel):'',
    Number.isFinite(Number(tcer.cbDejaEngagee))?Number(tcer.cbDejaEngagee):'',Number.isFinite(Number(tcer.p1))?Number(tcer.p1):'',Number.isFinite(Number(tcer.restePilotable))?Number(tcer.restePilotable):'',
    Number.isFinite(Number(totaux.capitalAmortissable))?Number(totaux.capitalAmortissable):'',Number.isFinite(Number(totaux.encoursRevolving))?Number(totaux.encoursRevolving):'',Number.isFinite(Number(totaux.dettesHorsCredit))?Number(totaux.dettesHorsCredit):'',
    Number.isFinite(Number(net))?Number(net):'',Number.isFinite(Number(dash.courtTerme&&dash.courtTerme.revenusConstates))?Number(dash.courtTerme.revenusConstates):'',Number.isFinite(Number(dash.courtTerme&&dash.courtTerme.depensesConstatees))?Number(dash.courtTerme.depensesConstatees):'',
    pluxee,(etat.erreurs||[]).length,JSON.stringify(compact)
  ];
  // S est facultative. Une colonne déjà affectée à un autre usage reste intacte.
  try{
    const titre='cerbere_clotures_centimes_v1';
    if(sh.getMaxColumns()>=19){
      const h=sh.getRange(1,19);
      if(h.isBlank()&&sh.getRange(1,19,sh.getLastRow(),1).isBlank())h.setValue(titre);
      if(h.getValue()===titre)ligne.push(cloturesCerbereTelegram20261229_(etat,aujourd));
    }
  }catch(e){console.warn('Export Cerbère indisponible');}
  try{
    if(ligne.length===19&&colonneCartesTelegram20261229_(sh))ligne.push(cartesTelegram20261229_(etat,aujourd));
  }catch(e){console.warn('Cartes Telegram indisponibles');}
  sh.appendRow(ligne);
}

function installerActualisationGlobaleBudgetSoft20260906(){
  const nom='actualiserBudgetSoftToutesLes30Minutes20260906';
  ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()===nom).forEach(t=>ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger(nom).timeBased().everyMinutes(30).create();
  return{ok:true,version:BUDGETSOFT_GLOBAL_SNAPSHOT_VERSION,frequenceMinutes:30};
}
function actualiserBudgetSoftToutesLes30MinutesLegacy20260906_(){return reconstruireSnapshotGlobalLegacyBudgetSoft20260906_('planifie_30min');}
function actualiserBudgetSoftMaintenantLegacy20260906_(){return reconstruireSnapshotGlobalLegacyBudgetSoft20260906_('manuel_force');}
function initialiserArchitectureSnapshotLegacyBudgetSoft20260906_(){const installation=installerActualisationGlobaleBudgetSoft20260906(),etat=reconstruireSnapshotGlobalLegacyBudgetSoft20260906_('initialisation');return{ok:!!(installation.ok&&etat.ok),installation,etat};}

function auditerSnapshotGlobalLegacyBudgetSoft20260906_(){
  const s=chargerSnapshotGlobalBudgetSoft20260906();if(!s.disponible)return s;const e=s.etat,m=e.modules||{};
  return{ok:e.ok,version:e.version,revisionBudgetSoft:e.revisionBudgetSoft,genereLe:e.genereLe,coherence:e.coherence,transversales:e.transversales,erreurs:e.erreurs||[],clesModules:Object.keys(m),
    dashboard:m.dashboard?{versionCorrection:m.dashboard.versionCorrection||'',sourceBudgetSoft:m.dashboard.sourceBudgetSoft||'',soldeBancaire:m.dashboard.courtTerme&&m.dashboard.courtTerme.soldeBancaire,revenusConstates:m.dashboard.courtTerme&&m.dashboard.courtTerme.revenusConstates,depensesConstatees:m.dashboard.courtTerme&&m.dashboard.courtTerme.depensesConstatees}:null,
    credits:m.credits?{capitalCredits:m.credits.capitalCredits,capitalRenouvelable:m.credits.capitalRenouvelable,amortissables:(m.credits.amortissables||[]).length,renouvelables:(m.credits.renouvelables||[]).length}:null,
    tresorerieComptable:m.tresorerieComptable?{soldeReel:m.tresorerieComptable.soldeReel,variationComptableCertaine:m.tresorerieComptable.variationComptableCertaine,soldePrevisionnel:m.tresorerieComptable.soldePrevisionnel,dateCible:m.tresorerieComptable.dateCible,nombreOperationsFutures:m.tresorerieComptable.nombreOperationsFutures}:null,
    projectionEtendue:m.projectionEtendue?{soldeReel:m.projectionEtendue.soldeReel,soldePrevisionnel:m.projectionEtendue.soldePrevisionnel,dateCible:m.projectionEtendue.dateCible}:null,
    cerbereExpress:m.cerbereExpress?{contexte:m.cerbereExpress.contexte,pilotable:m.cerbereExpress.pilotable}:null,
    patrimoine:m.patrimoine?{patrimoineNet:m.patrimoine.patrimoineNet,totalDettes:m.patrimoine.totalDettes}:null};
}

// Projection de lecture seule des indicateurs de la révision courante.
// Aucun identifiant, texte libre de mouvement, référence de contrat ou commentaire.
function cartesTelegram20261229_(e,jour){
  const m=e.modules,c=m.dashboard.courtTerme, cr=m.credits||{}, est=m.situationPatrimonialeEstimee||{};
  if(!e.ok||!e.revisionBudgetSoft||jour!==c.dateReference||(e.erreurs||[]).length)return '';
  const pick=(o,names)=>{
    const out={};
    for(const k of names.split(' ')){
      const v=o&&o[k];
      if(Number.isFinite(v)||typeof v==='boolean')out[k]=typeof v==='number'?Math.round(v*10000)/10000:v;
      else if(typeof v==='string'&&/^\d{4}-\d\d-\d\d(?:T.*)?$/.test(v))out[k]=v.length===10?v:Utilities.formatDate(new Date(v),'Europe/Paris','yyyy-MM-dd');
    }
    return out;
  };
  const arr=x=>Array.isArray(x)?x:[];
  const title=x=>String(x||'').replace(/\d{5,}/g,'…').replace(/[\r\n]/g,' ').slice(0,65);
  const loans=arr(cr.lignes).map(l=>{
    const row=pick(l,'capital_restant mensualite date_fin plafond_credit disponible_credit taux_nominal assurance_mensuelle date_reference_documentaire date_dernier_paiement_confirme');
    const sim=arr(est.credits).find(x=>x.id&&x.id===l.id);
    if(est.ok!==false&&String(est.dateReference).slice(0,10)===jour&&sim&&sim.estimationDisponible===true&&Number.isFinite(sim.capitalEstime)&&Math.round(sim.capitalReference*100)===Math.round(l.capital_restant*100))row.capitalEstime=sim.capitalEstime;
    return Object.assign({nom:title(l.nom),renouvelable:l.type_credit==='revolving'},row);
  });
  const a=m.analyses?.variantes?.[12]||m.analyses?.variantes?.[6]||{}, plan=m.cerbere?.plan||{};
  const fixes={};
  for(const x of arr(c.detailsCartes?.chargesFixes)){
    const k=title(x.categorie)||'Divers';
    if(Number.isFinite(x.montant))fixes[k]=Math.round(((Object.hasOwnProperty.call(fixes,k)?fixes[k]:0)+x.montant)*100)/100;
  }
  const modules={
    credits:{...pick(cr,'capitalCredits dettesHorsCredit endettementTotal mensualitesCredits mensualitesDettes capitalAmortissable capitalRenouvelable disponibleRenouvelable'),...pick(est,'capitalCreditsEstime endettementTotalEstime'),prets:loans},
    patrimoine:{...pick(m.patrimoine,'totalActifsPatrimoniaux totalLivrets totalPlacements totalFinancier totalActifs totalDettes patrimoineNet'),...pick(est,'patrimoineNetEstime'),actifs:arr(m.patrimoine?.actifs).map(x=>({nom:title(x.nom),...pick(x,'valeur date_valeur')}))},
    comptes:pick(m.comptes?.synthese,'disponible epargne placements pluxee'),
    pluxee:{...pick(m.pluxee,'solde dateReference netMouvements nombreOperations'),categories:Object.fromEntries(Object.entries(m.pluxee?.depensesParCategorie||{}).filter(([k,v])=>Number.isFinite(v)).map(([k,v])=>[title(k),v]))},
    budget:{periode:typeof m.budget?.periode==='string'?title(m.budget.periode):pick(m.budget?.periode,'debut fin'),...pick(m.budget?.totaux,'depensesPrevues depensesReelles revenusPrevus revenusReels'),postes:arr(m.budget?.postes).map(x=>({poste:title(x.poste),...pick(x,'prevu reel ecart')}))},
    analyses:arr(a.periodes).map(x=>pick(x,'debut fin constateJusquAu periodeComplete revenus depenses solde tauxEpargne tresorerie')),
    conseiller:{...pick(m.conseiller,'score'),...pick(m.conseiller?.indicateurs,'revenusMoyens depensesMoyennes epargneMoyenne tauxEndettement poidsChargesFixes'),categories:arr(m.conseiller?.categories).map(x=>({nom:title(x.nom),...pick(x,'montant part')}))},
    plan:{objectifs:arr(plan.objectifs).map(x=>({nom:title(x.nom),statut:title(x.statut),...pick(x,'montant_cible date_cible')})),actions:arr(plan.actions_valides).map(x=>({type:title(x.type),...pick(x,'date_prevue date_effet impact_montant')}))},
    charges:{...pick(m.cerbere?.cf0,'nombreActives totalCourant totalPondereCourant'),...pick(c,'chargesFixesReference chargesFixesReevaluees'),echeancesCycleParCategorie:fixes},
    engagements:pick(m.engagementsBancaires?.resultat,'prelevements nombrePrelevements cbDifferees nombreCb chargesFixesRestantes nombreChargesFixesRestantes chargesFixesCouvertes'),
    cycle:pick(c,'debut fin revenusConstates revenusAttendus depensesConstatees depensesAttendues ep epConsomme epDisponible pilotableParJour pSoutenable pDisponible cbFinMoisCivil soldeMiCycle soldeFinCycle'),
    suivant:pick(m.dashboard.cycleSuivant,'debut fin soldeJ1 soldeMiCycle soldeFinCycle revenusPrevisionnels depensesPrevisionnelles epPrevisionnel p2Previsionnel')
  };
  const raw=JSON.stringify({rev:e.revisionBudgetSoft,jour,modules});
  return raw.length<49000?raw:'';
}
function colonneCartesTelegram20261229_(sh){
  if(sh.getMaxColumns()<20)return false;
  const h=sh.getRange(1,20), titre='cerbere_cartes_v1';
  if(h.isBlank()&&sh.getRange(1,20,sh.getLastRow(),1).isBlank())h.setValue(titre);
  return h.getValue()===titre;
}
