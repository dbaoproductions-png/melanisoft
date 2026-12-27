const BUDGETSOFT_GLOBAL_SYNTHESE_20260907_VERSION='2026-09-28.4';

/**
 * Adapte le chargeur Cerbère classique à une base déjà calculée sans modifier son
 * API publique. Le remplacement est strictement local et restauré dans finally.
 */
function composerCerbereCockpitDepuisBaseSnapshotBudgetSoft20260910_(base,projectionTresoreriePrecalculee){
  if(!base||base.ok===false)return base;
  if(typeof chargerCerbereV374!=='function')return base;
  if(typeof recalculerCerbereCockpitP1Frais20260912_!=='function')return base;

  const chargeurV374Original=chargerCerbereV374;
  const chargeurBaseRapideOriginal=typeof chargerCerbereCockpitBaseRapide20260903_==='function'
    ?chargerCerbereCockpitBaseRapide20260903_
    :null;
  const calculSs2Original=typeof calculerSs2TresorerieCanoniqueCerbere20260913_==='function'
    ?calculerSs2TresorerieCanoniqueCerbere20260913_
    :null;
  const baseCockpit=JSON.parse(JSON.stringify(base));

  try{
    chargerCerbereV374=function(){return base;};
    if(chargeurBaseRapideOriginal){
      chargerCerbereCockpitBaseRapide20260903_=function(){return baseCockpit;};
    }
    if(calculSs2Original&&projectionTresoreriePrecalculee&&projectionTresoreriePrecalculee.ok!==false){
      calculerSs2TresorerieCanoniqueCerbere20260913_=function(baseSs2,p2){
        return calculSs2Original(baseSs2,p2,projectionTresoreriePrecalculee);
      };
    }
    const cockpit=typeof recalculerCerbereCockpitP1Frais20260912_==='function'
      ?recalculerCerbereCockpitP1Frais20260912_({contexteExterne:true})
      :base;
    return typeof enrichirCerbereRecettesCertainesDues20260919_==='function'
      ?enrichirCerbereRecettesCertainesDues20260919_(cockpit)
      :cockpit;
  }finally{
    chargerCerbereV374=chargeurV374Original;
    if(chargeurBaseRapideOriginal){
      chargerCerbereCockpitBaseRapide20260903_=chargeurBaseRapideOriginal;
    }
    if(calculSs2Original){
      calculerSs2TresorerieCanoniqueCerbere20260913_=calculSs2Original;
    }
  }
}

/**
 * Optimisation 2026-09-11.1 : sur le seul chemin snapshot, Cerbère réutilise les
 * tableaux déjà chargés par chargerToutesLesDonnees(). Les chargeurs autonomes
 * V33/V374 restent inchangés. Les substitutions sont strictement locales et
 * restaurées dans finally.
 */
function trouverTableSnapshotCerbere20260911_(sources,nom){
  if(!sources||typeof sources!=='object')return null;
  const cible=String(nom||'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const cles=Object.keys(sources);
  for(let i=0;i<cles.length;i++){
    const k=cles[i],nk=String(k).toLowerCase().replace(/[^a-z0-9]/g,'');
    if(nk===cible&&Array.isArray(sources[k]))return{cle:k,valeur:sources[k]};
  }
  return null;
}

function chargerCerbereBaseDepuisSourcesSnapshotBudgetSoft20260911_(sources){
  const chargeurBase=typeof chargerCerbereV374==='function'?chargerCerbereV374:(typeof chargerCerbereV37==='function'?chargerCerbereV37:null);
  if(!chargeurBase)return{base:null,partage:false,reutilisees:[]};
  if(typeof lireTable_!=='function'||typeof lireTablePlanCerbere_!=='function'||typeof lireFeuilleDynamiqueCerbereV3_!=='function'||typeof lireAjustementsCerbereV33_!=='function')return{base:chargeurBase(),partage:false,reutilisees:[]};

  const map={},reutilisees=[];
  ['Operations','Charges_fixes','Comptes','Parametres','Categories'].forEach(function(n){
    const x=trouverTableSnapshotCerbere20260911_(sources,n);
    if(x){map[n]=x.valeur;reutilisees.push({table:n,source:x.cle,lignes:x.valeur.length});}
  });

  const prechargePlan={
    objectifs:lireTablePlanCerbere_('Plan_Objectifs'),
    actions:lireFeuilleDynamiqueCerbereV3_('Plan_Actions'),
    evenements:lireTablePlanCerbere_('Plan_Evenements'),
    ajustements:lireAjustementsCerbereV33_()
  };
  const originaux={lireTable:lireTable_,lirePlanTable:lireTablePlanCerbere_,lirePlanDyn:lireFeuilleDynamiqueCerbereV3_,lireAjust:lireAjustementsCerbereV33_};
  try{
    lireTable_=function(nom){const n=String(nom||'');return Object.prototype.hasOwnProperty.call(map,n)?map[n]:originaux.lireTable.apply(this,arguments);};
    lireTablePlanCerbere_=function(nom){const n=String(nom||'');if(n==='Plan_Objectifs')return prechargePlan.objectifs;if(n==='Plan_Evenements')return prechargePlan.evenements;return originaux.lirePlanTable.apply(this,arguments);};
    lireFeuilleDynamiqueCerbereV3_=function(nom){if(String(nom||'')==='Plan_Actions')return prechargePlan.actions;return originaux.lirePlanDyn.apply(this,arguments);};
    lireAjustementsCerbereV33_=function(){return prechargePlan.ajustements;};
    return{base:chargeurBase(),partage:true,reutilisees:reutilisees};
  }finally{
    lireTable_=originaux.lireTable;
    lireTablePlanCerbere_=originaux.lirePlanTable;
    lireFeuilleDynamiqueCerbereV3_=originaux.lirePlanDyn;
    lireAjustementsCerbereV33_=originaux.lireAjust;
  }
}

function reconstruireSnapshotGlobalSyntheseBudgetSoft20260907(origine){
  verifierInitialisation_();
  const lock=LockService.getDocumentLock()||LockService.getScriptLock();
  if(!lock.tryLock(3000))return{ok:false,version:BUDGETSOFT_GLOBAL_SYNTHESE_20260907_VERSION,enCours:true,message:'Une reconstruction BudgetSoft est déjà en cours.'};
  const t0=Date.now(),perf={};
  try{
    const construire=function(){
      const genereLe=new Date().toISOString(),modules={},erreurs=[];
      function prendre(nom,fn){const t=Date.now();console.log('[SNAPSHOT ETAPE DEBUT] '+JSON.stringify({module:nom,elapsedMs:t-t0}));try{const v=fn();modules[nom]=v;perf[nom]=Date.now()-t;console.log('[SNAPSHOT ETAPE FIN] '+JSON.stringify({module:nom,dureeMs:perf[nom],elapsedMs:Date.now()-t0,ok:!(v&&v.ok===false)}));return v;}catch(e){perf[nom]=Date.now()-t;const x={module:nom,erreur:String(e&&e.message||e)};console.log('[SNAPSHOT ETAPE ERREUR] '+JSON.stringify({module:nom,dureeMs:perf[nom],erreur:x.erreur}));erreurs.push(x);modules[nom]={ok:false,erreur:x.erreur};return modules[nom];}}
      console.log('[SNAPSHOT RECONSTRUCTION DEBUT] '+JSON.stringify({origine:String(origine||''),horodatage:genereLe}));
      const tSources=Date.now();let sources;
      try{sources=chargerToutesLesDonnees();perf.sources=Date.now()-tSources;console.log('[SNAPSHOT SOURCES FIN] '+JSON.stringify({dureeMs:perf.sources}));}
      catch(e){perf.sources=Date.now()-tSources;const x={module:'sources',erreur:String(e&&e.message||e)};erreurs.push(x);sources={};}
      modules.sourceMeta={version:sources&&sources.meta&&sources.meta.version||'',tables:{}};
      Object.keys(sources||{}).forEach(k=>{if(Array.isArray(sources[k]))modules.sourceMeta.tables[k]=sources[k].length;});

      const budget=prendre('budget',()=>typeof chargerBudgetPeriodeSource20260918_==='function'?chargerBudgetPeriodeSource20260918_(''):{ok:false,erreur:'Constructeur source Budget absent.'});
      const pluxee=prendre('pluxee',()=>typeof chargerPluxeeSource20260918_==='function'?chargerPluxeeSource20260918_():{ok:false,erreur:'Constructeur source Pluxee absent.'});
      const comptes=prendre('comptes',()=>typeof construireSyntheseComptes20260828_==='function'?construireSyntheseComptes20260828_({pluxee:pluxee}):{ok:false,erreur:'Constructeur interne Comptes absent.'});
      const credits=prendre('credits',()=>typeof construireCreditsEtDettesV2_==='function'?construireCreditsEtDettesV2_():null);
      const patrimoine=prendre('patrimoine',()=>typeof composerPatrimoineCanoniqueBudgetSoft20260906_==='function'?composerPatrimoineCanoniqueBudgetSoft20260906_(sources,comptes,credits):{ok:false,erreur:'Constructeur interne Patrimoine absent.'});
      const maintenant=new Date(),finCourant=typeof dateFinCycleCanonBudgetSoft20260906_==='function'?dateFinCycleCanonBudgetSoft20260906_(maintenant):new Date(maintenant.getFullYear(),maintenant.getMonth(),27),finSuivant=new Date(finCourant.getFullYear(),finCourant.getMonth()+1,finCourant.getDate());
      const finBancaireSuivante=new Date(finSuivant.getFullYear(),finSuivant.getMonth()+1,0,23,59,59,999);
      const cibleSuivante=Utilities.formatDate(finSuivant,Session.getScriptTimeZone(),'yyyy-MM-dd');
      const cibleCalculUnique=Utilities.formatDate(finBancaireSuivante,Session.getScriptTimeZone(),'yyyy-MM-dd');
      const tresorerieComptable=prendre('tresorerieComptable',()=>typeof construireTresorerieComptableCanoniqueBudgetSoft20260906_==='function'?construireTresorerieComptableCanoniqueBudgetSoft20260906_(sources,comptes,finCourant,maintenant):null);

      // Une seule base Cerbère brute alimente d'abord la projection CB multi-cycle,
      // puis le cockpit/Express. Depuis 2026-09-11.1, cette base réutilise les données
      // déjà chargées par le snapshot ; les chargeurs autonomes restent inchangés.
      let cerbereBase=null,cerbereBaseMs=0,cerberePartageDonnees=false,cerbereTablesReutilisees=[];
      const tCerbereBase=Date.now();
      try{
        const charge=chargerCerbereBaseDepuisSourcesSnapshotBudgetSoft20260911_(sources);
        cerbereBase=charge&&charge.base||null;
        cerberePartageDonnees=!!(charge&&charge.partage);
        cerbereTablesReutilisees=charge&&charge.reutilisees||[];
      }catch(e){cerbereBase=null;cerberePartageDonnees=false;cerbereTablesReutilisees=[];}
      cerbereBaseMs=Date.now()-tCerbereBase;

      let projectionCalculUnique=null;
      const projectionEtendue=prendre('projectionEtendue',()=>{
        if(typeof construireTrajectoireTresorerieCanoniqueBudgetSoft20260907!=='function')return{ok:false,erreur:'Propriétaire canonique de trésorerie absent.'};
        if(typeof sousVueTrajectoireTresorerieCanoniqueBudgetSoft20260910_!=='function')return{ok:false,erreur:'Sous-vue canonique anti-régression absente.'};
        projectionCalculUnique=construireTrajectoireTresorerieCanoniqueBudgetSoft20260907(cibleCalculUnique,cerbereBase&&cerbereBase.ok!==false?cerbereBase:null,{operationsPaie:sources.Operations,comptes:comptes,tresorerieComptable:tresorerieComptable,pluxee:pluxee});
        if(!projectionCalculUnique||projectionCalculUnique.ok===false)return projectionCalculUnique;
        // Repli documentaire : le 28/10, la base Cerbere partagee peut omettre
        // le cycle termine le 27/10 alors que son debit CB reste du le 31/10.
        // Ne jamais forcer la garde a vert ou inventer un residuel nul.
        // La seule alternative admise est un second calcul par le MEME
        // proprietaire canonique, puis validation stricte de sa couverture CB.
        if(typeof verifierGardeCbMultiCycleDepuisProjectionBudgetSoft20260910_==='function'){
          const gardePartagee=verifierGardeCbMultiCycleDepuisProjectionBudgetSoft20260910_(projectionCalculUnique,finSuivant);
          const uniquementQueueOctobre=!gardePartagee.ok&&
            Array.isArray(gardePartagee.erreurs)&&gardePartagee.erreurs.length>0&&
            gardePartagee.erreurs.every(e=>e.code==='CB_DEBIT_CYCLE_NON_COUVERT'&&e.date==='2026-10-31')&&
            String(projectionCalculUnique.dateReference||'').slice(0,10)==='2026-10-28';
          console.log('[DIAG REPLI CB OCTOBRE SNAPSHOT] '+JSON.stringify({
            phase:'garde_partagee',
            dateReference:String(projectionCalculUnique.dateReference||''),
            gardeOk:gardePartagee.ok===true,
            erreurs:(gardePartagee.erreurs||[]).map(e=>({code:e.code,date:e.date})),
            repliEligible:uniquementQueueOctobre
          }));
          if(uniquementQueueOctobre){
            // Reutiliser le meme contexte bancaire canonique que la projection
            // partagee. Sans cela, le repli lit un solde reel nul dans le
            // contexte de reconstruction (alors que le compte vaut 160,47 EUR).
            const autonome=construireTrajectoireTresorerieCanoniqueBudgetSoft20260907(
              cibleCalculUnique,null,
              {comptes:comptes,tresorerieComptable:tresorerieComptable,pluxee:pluxee}
            );
            const gardeAutonome=autonome&&autonome.ok===true?
              verifierGardeCbMultiCycleDepuisProjectionBudgetSoft20260910_(autonome,finSuivant):null;
            const lignesOctobre=(autonome&&autonome.lignes||[]).filter(l=>
              l.source==='debit_cb_estime'&&
              Utilities.formatDate(new Date(l.date),Session.getScriptTimeZone(),'yyyy-MM-dd')==='2026-10-31');
            console.log('[DIAG CYCLES EP SNAPSHOT] '+JSON.stringify({
              partage:(projectionCalculUnique.diagnostic20260831&&projectionCalculUnique.diagnostic20260831.enveloppePilotable20260913||{}).cycles||[],
              autonome:(autonome&&autonome.diagnostic20260831&&autonome.diagnostic20260831.enveloppePilotable20260913||{}).cycles||[],
              basePeriodes:(cerbereBase&&cerbereBase.periodes||[]).map(p=>({cle:p.clePilotage,fin:p.periode&&p.periode.fin}))
            }));
            console.log('[DIAG REPLI CB OCTOBRE SNAPSHOT] '+JSON.stringify({
              phase:'validation_autonome',
              projectionOk:!!(autonome&&autonome.ok===true),
              gardeOk:!!(gardeAutonome&&gardeAutonome.ok===true),
              erreurs:(gardeAutonome&&gardeAutonome.erreurs||[]).map(e=>({code:e.code,date:e.date})),
              lignesOctobre:lignesOctobre.map(x=>({id:String(x.id||''),montant:Number(x.montantSigne)})),
              referenceAutonome:String(autonome&&autonome.dateReference||''),
              referencePartagee:String(projectionCalculUnique.dateReference||''),
              soldeAutonome:Number(autonome&&autonome.soldeReel),
              soldePartage:Number(projectionCalculUnique.soldeReel)
            }));
            if(gardeAutonome&&gardeAutonome.ok===true&&lignesOctobre.length===1&&
              Number(lignesOctobre[0].montantSigne)<0&&
              String(autonome.dateReference||'')===String(projectionCalculUnique.dateReference||'')&&
              Number(autonome.soldeReel)===Number(projectionCalculUnique.soldeReel)){
              projectionCalculUnique=autonome;
              projectionCalculUnique.auditRepliCbOctobre20261028={
                actif:true,raison:'cycle_precedent_absent_cerbere_partage',
                dateDebit:'2026-10-31',montant:Number(lignesOctobre[0].montantSigne),
                gardeAutonomeOk:true,sansModificationBancaire:true};
            }
          }
        }
        // Pont de bascule strict : report de l'echeance du cycle clos le 27/10,
        // depuis le dernier snapshot VALIDE, jamais depuis une valeur codee en dur.
        // Une double preuve (garde precedente ET ligne canonique precedente)
        // est requise. La garde CB et le contrat de tresorerie sont rejoues.
        if(typeof verifierGardeCbMultiCycleDepuisProjectionBudgetSoft20260910_==='function'&&
           typeof chargerSnapshotGlobalLegacyBudgetSoft20260906_==='function'&&
           typeof recalculerSortieTresorerie20260901_==='function'&&
           typeof decomposerTrajectoireTresorerieCanoniqueBudgetSoft20260907_==='function'){
          const avant=verifierGardeCbMultiCycleDepuisProjectionBudgetSoft20260910_(projectionCalculUnique,finSuivant);
          const queueSeulement=avant.ok===false&&
            (avant.erreurs||[]).length===1&&
            avant.erreurs[0].code==='CB_DEBIT_CYCLE_NON_COUVERT'&&
            avant.erreurs[0].date==='2026-10-31'&&
            String(projectionCalculUnique.dateReference||'').slice(0,10)==='2026-10-28';
          if(queueSeulement){
            const dernier=chargerSnapshotGlobalLegacyBudgetSoft20260906_();
            const ancien=dernier&&dernier.disponible&&dernier.etat&&dernier.etat.ok===true?dernier.etat:null;
            const modulesAnciens=ancien&&ancien.modules||{};
            const gardeAncienne=modulesAnciens.gardeCbMultiCycle||{};
            const ancienneTrajectoire=modulesAnciens.projectionEtendue||{};
            const jourCb=l=>Utilities.formatDate(new Date(l.date),Session.getScriptTimeZone(),'yyyy-MM-dd');
            const preuves=(gardeAncienne.publiees||[]).filter(l=>jourCb(l)==='2026-10-31');
            const anciennesLignes=(ancienneTrajectoire.lignes||[]).filter(l=>
              l.source==='debit_cb_estime'&&jourCb(l)==='2026-10-31');
            const aucuneLigne=(projectionCalculUnique.lignes||[]).every(l=>jourCb(l)!=='2026-10-31'||l.source!=='debit_cb_estime');
            const preuveValide=!!(ancien&&gardeAncienne.ok===true&&ancienneTrajectoire.ok===true&&
              ['2026-10-27','2026-10-28'].includes(String(ancienneTrajectoire.dateReference||'').slice(0,10))&&
              String(anciennesLignes[0]&&anciennesLignes[0].id||'').includes('2026-09-28__2026-10-27')&&
              preuves.length===1&&anciennesLignes.length===1&&aucuneLigne&&
              Number(anciennesLignes[0].montantSigne)<0&&
              Math.abs(Number(anciennesLignes[0].montantSigne)-Number(preuves[0].montant))<.01&&
              Math.abs(Number(anciennesLignes[0].partEp)-Number(preuves[0].partEp))<.01&&
              String(anciennesLignes[0].ownerCb||'')===String(preuves[0].ownerCb||''));
            let gardeCandidate=null,contrat=null;
            if(preuveValide){
              const lignes=(projectionCalculUnique.lignes||[]).slice();
              lignes.push(Object.assign({},anciennesLignes[0]));
              lignes.sort((a,b)=>new Date(a.date)-new Date(b.date));
              const candidate=Object.assign({},projectionCalculUnique,{lignes:lignes});
              const reference=new Date(projectionCalculUnique.dateReference);
              const cible=new Date(projectionCalculUnique.dateCible);
              recalculerSortieTresorerie20260901_(candidate,lignes,reference,cible);
              contrat=decomposerTrajectoireTresorerieCanoniqueBudgetSoft20260907_(candidate);
              candidate.decompositionCanonique=contrat;
              gardeCandidate=contrat&&contrat.ok===true?
                verifierGardeCbMultiCycleDepuisProjectionBudgetSoft20260910_(candidate,finSuivant):null;
              if(contrat&&contrat.ok===true&&gardeCandidate&&gardeCandidate.ok===true){
                candidate.auditReportCbCycleClos20261028={actif:true,
                  sourceRevision:String(ancien.revisionBudgetSoft||''),
                  dateDebit:'2026-10-31',
                  montant:Number(anciennesLignes[0].montantSigne),
                  gardePrecedenteOk:true,gardeCandidateOk:true,
                  sansOperationBancaireCreee:true};
                projectionCalculUnique=candidate;
              }
            }
            console.log('[DIAG REPORT CB CYCLE CLOS] '+JSON.stringify({
              derniereRevision:String(ancien&&ancien.revisionBudgetSoft||''),
              ancienneReference:String(ancienneTrajectoire.dateReference||''),
              preuvesGarde:preuves.length,preuvesLignes:anciennesLignes.length,
              absenceDoublon:aucuneLigne,preuveValide:preuveValide,
              contratOk:contrat&&contrat.ok===true,
              gardeCandidateOk:gardeCandidate&&gardeCandidate.ok===true,
              reporte:!!projectionCalculUnique.auditReportCbCycleClos20261028
            }));
          }
        }
        return sousVueTrajectoireTresorerieCanoniqueBudgetSoft20260910_(projectionCalculUnique,cibleSuivante);
      });
      if(!projectionEtendue||projectionEtendue.ok===false)erreurs.push({module:'projectionEtendue',erreur:String(projectionEtendue&&projectionEtendue.erreur||'Projection canonique invalide'),diagnostic:projectionEtendue&&projectionEtendue.decompositionCanonique||null});

      const gardeRecettesCanoniques=prendre('gardeRecettesCanoniques',()=>{
        if(typeof auditerGardeRecettesCanoniquesBudgetSoft20260908!=='function')return{ok:false,erreur:'Garde métier R0 absente.'};
        return auditerGardeRecettesCanoniquesBudgetSoft20260908(projectionEtendue);
      });
      if(!gardeRecettesCanoniques||gardeRecettesCanoniques.ok!==true)erreurs.push({module:'gardeRecettesCanoniques',erreur:'Invariant métier R0 non satisfait',diagnostic:gardeRecettesCanoniques||null});

      const gardeCbMultiCycle=prendre('gardeCbMultiCycle',()=>{
        if(typeof verifierGardeCbMultiCycleDepuisProjectionBudgetSoft20260910_!=='function')return{ok:false,erreur:'Garde CB multi-cycle sur projection précalculée absente.'};
        return verifierGardeCbMultiCycleDepuisProjectionBudgetSoft20260910_(projectionCalculUnique,finSuivant);
      });
      if(!gardeCbMultiCycle||gardeCbMultiCycle.ok!==true)erreurs.push({module:'gardeCbMultiCycle',erreur:'Invariant CB multi-cycle non satisfait',diagnostic:gardeCbMultiCycle||null});

      const cerbere=prendre('cerbere',()=>{
        const brut=(cerbereBase&&cerbereBase.ok!==false)
          ?composerCerbereCockpitDepuisBaseSnapshotBudgetSoft20260910_(cerbereBase,projectionCalculUnique)
          :(typeof recalculerCerbereCockpitP1Frais20260912_==='function'
            ?recalculerCerbereCockpitP1Frais20260912_({contexteExterne:true})
            :null);
        if(!brut)throw new Error('Cerbère frais absent pendant la construction synthèse.');
        if(brut.ok===false)throw new Error('Cerbère frais en erreur : '+String(brut.erreur||brut.stage||brut.message||'cause inconnue'));
        if(!Array.isArray(brut.periodes)||brut.periodes.length<2)throw new Error('Cerbère frais incomplet : deux périodes C1/C2 sont requises.');

        // Le compositeur partagé peut porter reelImpute à jour tout en conservant
        // des dérivés reelNetPrevisionnel / engageV37 / resteV37 calculés avant
        // les dernières opérations. Rejouer ici le propriétaire du Réel pilotable
        // garantit que le snapshot publie les mêmes faits que l'onglet Analyses.
        if(typeof corrigerReelPilotableDateAchat20260902_==='function'){
          corrigerReelPilotableDateAchat20260902_(brut);
        }
        if(typeof enrichirEnvelopePilotableBudgetSoft20260913_==='function'){
          enrichirEnvelopePilotableBudgetSoft20260913_(brut);
        }

        integrerSalaireAvantCycleBudgetSoft20261221_(brut,sources,tresorerieComptable,projectionEtendue);
        const normalise=typeof normaliserCerbereCfPourSnapshot20260914_==='function'
          ?normaliserCerbereCfPourSnapshot20260914_(brut,sources)
          :brut;
        const attendu=typeof BUDGETSOFT_CERBERE_CF_SNAPSHOT_BUILD_20260914_VERSION!=='undefined'
          ?String(BUDGETSOFT_CERBERE_CF_SNAPSHOT_BUILD_20260914_VERSION)
          :'2026-09-14.4';
        const obtenu=String(normalise&&normalise.diagnostic&&normalise.diagnostic.cfSnapshotBuild20260914&&normalise.diagnostic.cfSnapshotBuild20260914.version||'');
        if(obtenu!==attendu)throw new Error('Normalisation Charges_fixes absente du Cerbère synthèse : attendu '+attendu+', obtenu '+(obtenu||'vide'));
        const sante=typeof normaliserCerbereSantePourSnapshot20260915_==='function'
          ?normaliserCerbereSantePourSnapshot20260915_(normalise)
          :normalise;
        if(typeof synchroniserAgregatsApresSante20260915_==='function')synchroniserAgregatsApresSante20260915_(sante);
        const attenduSante=typeof BUDGETSOFT_ENVELOPPE_SANTE_20260915_VERSION!=='undefined'
          ?String(BUDGETSOFT_ENVELOPPE_SANTE_20260915_VERSION)
          :'2026-09-15.1';
        const obtenuSante=String(sante&&sante.diagnostic&&sante.diagnostic.enveloppeSante20260915&&sante.diagnostic.enveloppeSante20260915.version||'');
        if(obtenuSante!==attenduSante)throw new Error('Normalisation enveloppe Santé absente du Cerbère synthèse : attendu '+attenduSante+', obtenu '+(obtenuSante||'vide'));
        return sante;
      });
      perf.cerbere=Number(perf.cerbere||0)+cerbereBaseMs;
      const soldeReelUnifie=Number(tresorerieComptable&&tresorerieComptable.soldeReel);
      if(cerbere&&Number.isFinite(soldeReelUnifie)){
        cerbere.reel=cerbere.reel||{};
        cerbere.reel.soldeBancaire=soldeReelUnifie;
        cerbere.reel.dateReference=String(tresorerieComptable&&tresorerieComptable.dateReference||'');
        cerbere.reel.sourceSoldeBancaire='tresorerieComptable.soldeReel';
        cerbere.reel.revisionOwner='snapshot_global';
      }

      const cerbereExpress=prendre('cerbereExpress',()=>{
        if(typeof composerCerbereExpressDepuisCockpit20260910_!=='function')return{ok:false,erreur:'Compositeur Express depuis Cerbère précalculé absent.'};
        return composerCerbereExpressDepuisCockpit20260910_(cerbere);
      });
      const dashboard=prendre('dashboard',()=>composerDashboardSyntheseBudgetSoft20260907_({sources:sources,comptes:comptes,credits:credits,tresorerieComptable:tresorerieComptable,projectionEtendue:projectionEtendue,cerbere:cerbere,cerbereExpress:cerbereExpress}));
      const situationPatrimonialeEstimee=prendre('situationPatrimonialeEstimee',()=>{
        const simulation=simulerRattrapageAmortissementsCredits20260915();
        return construireSituationPatrimonialeEstimeeBudgetSoft20261014_(credits,patrimoine,simulation);
      });
      const analyses=prendre('analyses',()=>typeof construireModuleAnalysesSnapshotBudgetSoft20260912_==='function'?construireModuleAnalysesSnapshotBudgetSoft20260912_(situationPatrimonialeEstimee):null);
      if(analyses&&typeof analyses==='object')analyses.revisionBudgetSoft='';
      // Vue patrimoniale estimee unique, reutilisee par les trois onglets.
      // Les champs canoniques historiques demeurent inchanges jusqu'a validation.
      if(situationPatrimonialeEstimee&&situationPatrimonialeEstimee.ok===true){
        const vue={version:situationPatrimonialeEstimee.version,dateReference:situationPatrimonialeEstimee.dateReference,
          endettementTotalEstime:situationPatrimonialeEstimee.endettementTotalEstime,
          capitalCreditsEstime:situationPatrimonialeEstimee.capitalCreditsEstime,
          dettesHorsCredit:situationPatrimonialeEstimee.dettesHorsCredit,
          patrimoineNetEstime:situationPatrimonialeEstimee.patrimoineNetEstime};
        [credits,patrimoine,analyses].forEach(m=>{if(m&&typeof m==='object')m.situationPatrimonialeEstimee=vue;});
        credits.situationPatrimonialeEstimee=Object.assign({},vue,{credits:situationPatrimonialeEstimee.credits});
      }

      const conseiller=prendre('conseiller',()=>{
        if(typeof construireConseillerFinancierSource20260921_!=='function')return{ok:false,erreur:'Constructeur Conseiller snapshot absent.'};
        const analyse6=analyses&&analyses.variantes&&analyses.variantes['6']||null;
        return construireConseillerFinancierSource20260921_({
          analyse:analyse6,
          credits:credits,
          objectifs:Array.isArray(sources&&sources.Objectifs)?sources.Objectifs:[],
          charges:Array.isArray(sources&&sources.Charges_fixes)?sources.Charges_fixes:[]
        });
      });
      const engagementsBancaires=prendre('engagementsBancaires',()=>typeof construireModuleEngagementsBancairesSnapshotBudgetSoft20260912_==='function'?construireModuleEngagementsBancairesSnapshotBudgetSoft20260912_(dashboard):null);
      if(engagementsBancaires&&typeof engagementsBancaires==='object')engagementsBancaires.revisionBudgetSoft='';
      const transversales=prendre('transversales',()=>typeof construireTransversalesBudgetSoft20260906_==='function'?construireTransversalesBudgetSoft20260906_(Object.assign({sources:sources},modules)):{});
      if(tresorerieComptable&&transversales&&transversales.tresorerie)transversales.tresorerie={version:tresorerieComptable.version||'',soldeReel:Number(tresorerieComptable.soldeReel),variationComptableCertaine:Number(tresorerieComptable.variationComptableCertaine),soldePrevisionnel:Number(tresorerieComptable.soldePrevisionnel),dateCible:tresorerieComptable.dateCible||'',nombreOperationsFutures:Number(tresorerieComptable.nombreOperationsFutures||0)};

      // Contrat de complétude : une révision globale n'est jamais publiée si un
      // module transversal attendu est absent ou s'est déclaré en erreur.
      const modulesObligatoires=['comptes','credits','patrimoine','budget','pluxee','tresorerieComptable','projectionEtendue','cerbere','cerbereExpress','dashboard','analyses','engagementsBancaires','conseiller'];
      modulesObligatoires.forEach(function(nom){
        const module=modules[nom];
        if(!module||module.ok===false){
          const deja=erreurs.some(function(x){return String(x&&x.module||'')===nom;});
          if(!deja)erreurs.push({module:nom,erreur:String(module&&module.erreur||module&&module.message||'module obligatoire absent ou invalide')});
        }
      });
      modules.contratCompletudeSnapshot={ok:erreurs.filter(function(x){return modulesObligatoires.indexOf(String(x&&x.module||''))>=0;}).length===0,version:'2026-09-21.1',modulesObligatoires:modulesObligatoires.slice()};

      const unite=typeof auditerUniteModulesTresorerieBudgetSoft20260907_==='function'?auditerUniteModulesTresorerieBudgetSoft20260907_(modules):{ok:false,erreur:'Garde unité trésorerie absente'};
      modules.uniteTresorerie=unite;
      if(!unite.ok)erreurs.push({module:'uniteTresorerie',erreur:'Divergence inter-modules ou propriétaire canonique non conforme',diagnostic:unite});

      const contrat=projectionEtendue&&projectionEtendue.decompositionCanonique||null;
      if(!contrat||contrat.ok!==true)erreurs.push({module:'contratTresorerieCanonique',erreur:'Décomposition canonique absente ou non réconciliée',diagnostic:contrat});

      modules.optimisationProjectionUnique={version:'2026-09-10.1',active:true,ciblePublication:cibleSuivante,cibleCalculUnique:cibleCalculUnique,sousVueSansRecalculMetier:!!(projectionEtendue&&projectionEtendue.optimisationSnapshot&&projectionEtendue.optimisationSnapshot.sansRecalculMetier),gardeCbSansRecalculMetier:!!(gardeCbMultiCycle&&gardeCbMultiCycle.sansRecalculMetier)};
      modules.optimisationExpressDepuisCerbere={version:'2026-09-10.1',active:true,sansRecalculCerbere:true,source:'cerbere déjà calculé par le snapshot'};
      modules.optimisationCerberePartage={version:'2026-09-10.1',active:!!(cerbereBase&&cerbereBase.ok!==false),uneSeuleBaseCerbere:true,projectionDepuisBasePrecalculee:!!(projectionCalculUnique&&projectionCalculUnique.diagnostic20260831&&projectionCalculUnique.diagnostic20260831.cerberePrechargeProjection),cockpitDepuisMemeBase:!!(cerbereBase&&cerbereBase.ok!==false),dureeBaseCerbereMs:cerbereBaseMs};
      modules.optimisationCerbereDonneesPartagees={version:'2026-09-11.1',active:cerberePartageDonnees,source:'chargerToutesLesDonnees',chargeursAutonomesInchanges:true,reutilisation:cerbereTablesReutilisees,dureeBaseCerbereMs:cerbereBaseMs};
      const provisoire={modules:modules,erreurs:erreurs,transversales:transversales},coherence=typeof auditerCoherenceRevisionBudgetSoft20260906_==='function'?auditerCoherenceRevisionBudgetSoft20260906_(provisoire):{ok:true,version:'absent',erreurs:[],avertissements:[]},revision=empreinteRevisionGlobaleBudgetSoft20260906_(genereLe,modules);
      if(modules.analyses&&typeof modules.analyses==='object')modules.analyses.revisionBudgetSoft=revision;
      if(modules.conseiller&&typeof modules.conseiller==='object')modules.conseiller.revisionBudgetSoft=revision;
      if(modules.engagementsBancaires&&typeof modules.engagementsBancaires==='object')modules.engagementsBancaires.revisionBudgetSoft=revision;
      return serialiserEtatGlobalBudgetSoft20260906_({ok:erreurs.length===0&&coherence.ok===true&&unite.ok===true&&contrat&&contrat.ok===true&&gardeRecettesCanoniques&&gardeRecettesCanoniques.ok===true&&gardeCbMultiCycle&&gardeCbMultiCycle.ok===true,publie:false,version:BUDGETSOFT_GLOBAL_SNAPSHOT_VERSION,versionConstructeur:BUDGETSOFT_GLOBAL_SYNTHESE_20260907_VERSION,versionDoctrine:'2026-09-06',versionDoctrineTresorerie:'2026-09-07-canonique',revisionBudgetSoft:revision,genereLe:genereLe,origine:String(origine||'manuel_synthese'),erreurs:erreurs,coherence:coherence,uniteTresorerie:unite,transversales:transversales,modules:modules,performance:{dureeMs:Date.now()-t0,modules:perf}});
    };
    const etat=typeof avecContexteLectureBudgetSoft20260827_==='function'?avecContexteLectureBudgetSoft20260827_('budgetsoft-global-snapshot',construire):construire();
    if(!etat||!etat.revisionBudgetSoft)throw new Error('Etat global BudgetSoft synthèse invalide.');
    if(etat.ok!==true){etat.publie=false;etat.message='Nouvelle révision non publiée : doctrine/unité/contrat/gardes R0 et CB multi-cycle non garantis ; ancienne révision conservée.';console.log('[SNAPSHOT Synthese] '+JSON.stringify({ok:false,dureeMs:Date.now()-t0,performance:perf,erreurs:etat.erreurs,coherence:etat.coherence,uniteTresorerie:etat.uniteTresorerie,contratTresorerie:etat.modules&&etat.modules.projectionEtendue&&etat.modules.projectionEtendue.decompositionCanonique||null,gardeRecettesCanoniques:etat.modules&&etat.modules.gardeRecettesCanoniques||null,gardeCbMultiCycle:etat.modules&&etat.modules.gardeCbMultiCycle||null}));return etat;}
    etat.publie=true;ecrireSnapshotGlobalBudgetSoft20260906_(etat);archiverEtatBudgetSoftSiNecessaire20260906_(etat,String(origine||'manuel_synthese'));
    const dash=etat.modules&&etat.modules.dashboard||{},proj=etat.modules&&etat.modules.projectionEtendue||{};console.log('[SNAPSHOT Synthese] '+JSON.stringify({ok:true,revisionBudgetSoft:etat.revisionBudgetSoft,dureeMs:Date.now()-t0,performance:perf,dashboardVersion:dash.version||'',projectionVersion:proj.version||'',projectionOwner:proj.proprietaireBudgetSoft||'',contratVersion:proj.versionContratCanonique||'',optimisationProjectionUnique:etat.modules&&etat.modules.optimisationProjectionUnique||null,optimisationExpressDepuisCerbere:etat.modules&&etat.modules.optimisationExpressDepuisCerbere||null,optimisationCerberePartage:etat.modules&&etat.modules.optimisationCerberePartage||null,optimisationCerbereDonneesPartagees:etat.modules&&etat.modules.optimisationCerbereDonneesPartagees||null,gardeRecettesCanoniques:etat.modules&&etat.modules.gardeRecettesCanoniques||null,gardeCbMultiCycle:etat.modules&&etat.modules.gardeCbMultiCycle||null,uniteTresorerie:etat.uniteTresorerie,sourceBruteStockee:!!(etat.modules&&etat.modules.sources)}));return etat;
  }finally{lock.releaseLock();}
}
function actualiserBudgetSoftSyntheseMaintenant20260907(){return reconstruireSnapshotGlobalSyntheseBudgetSoft20260907('manuel_force_synthese');}
function auditerSnapshotDashboardSynthesePublie20260907(){const s=chargerSnapshotGlobalBudgetSoft20260906(),e=s&&s.disponible&&s.etat,m=e&&e.modules||{},d=m.dashboard||{},p=m.projectionEtendue||{},contrat=p.decompositionCanonique||null,g=m.gardeRecettesCanoniques||null,gcb=m.gardeCbMultiCycle||null;const r={ok:!!(e&&e.ok&&e.uniteTresorerie&&e.uniteTresorerie.ok&&contrat&&contrat.ok&&g&&g.ok&&gcb&&gcb.ok&&d.version===BUDGETSOFT_DASHBOARD_SYNTHESE_VERSION&&!m.sources),revisionBudgetSoft:e&&e.revisionBudgetSoft||'',dashboardVersion:d.version||'',versionCorrection:d.versionCorrection||'',projectionVersion:p.version||'',projectionOwner:p.proprietaireBudgetSoft||'',contratVersion:p.versionContratCanonique||'',versionDoctrineTresorerie:e&&e.versionDoctrineTresorerie||'',gardeRecettesCanoniques:g,gardeCbMultiCycle:gcb,optimisationProjectionUnique:m.optimisationProjectionUnique||null,optimisationExpressDepuisCerbere:m.optimisationExpressDepuisCerbere||null,optimisationCerberePartage:m.optimisationCerberePartage||null,optimisationCerbereDonneesPartagees:m.optimisationCerbereDonneesPartagees||null,uniteTresorerie:e&&e.uniteTresorerie||null,contratTresorerie:contrat,solde:d.courtTerme&&d.courtTerme.soldeBancaire,pilotable:d.courtTerme&&d.courtTerme.pilotableDisponible,progression:d.courtTerme&&d.courtTerme.progression,sourceBruteStockee:!!m.sources,performance:e&&e.performance||null};console.log(JSON.stringify(r));return r;}
// Un salaire explicitement affecté au cycle suivant finance son budget.
// Le solde d'ouverture du compte l'inclut déjà. Seules les entrées du cycle
// et les recettes projetées par la trésorerie peuvent augmenter P1.
// Une paie anticipée reste sur le relevé bancaire. Seul le budget change de cycle.
function cyclePaieAnticipee20261227_(o){
  if(!o||o.categorie!=='Salaires'||!(Number(o.montant)>0)||!o.compte||o.source_bancaire==='manuel')return '';
  const date=dateDashboardSynthese20260907_(o.date_comptable||o.date);
  if(!date||!(o.date_comptable||o.date))return '';
  const iso=isoDashboardSynthese20260907_(date);
  const tag=String(o.commentaire||'').match(/\[SALAIRE_CYCLE:(\d{4}-\d\d-\d\d)\]/);
  if(tag)return iso<tag[1]?tag[1]:'';
  // Le flux bancaire peut remplacer la ligne provisoire et perdre son commentaire.
  const motif=String(o.libelle_bancaire||'')+' '+String(o.libelle||'');
  if(iso.slice(5,7)==='12'&&iso.slice(8)<'28'&&/MAIRIE\s+DE\s+TOULOUSE/i.test(motif)&&
      /(?:PAYE|PAY)\s*12[\s/.-]*/i.test(motif)&&motif.includes(iso.slice(0,4)))return iso.slice(0,7)+'-28';
  return '';
}
function paieReserveeApres20261227_(o,fin){
  const cycle=cyclePaieAnticipee20261227_(o);
  return !!cycle&&cycle>isoDashboardSynthese20260907_(fin);
}

function salaireAvantCycleBudgetSoft20261221_(ops,debut){
  if(!debut)return null;
  const cle=isoDashboardSynthese20260907_(debut);
  const salaires=(ops||[]).filter(o=>cyclePaieAnticipee20261227_(o)===cle);
  if(salaires.length>1)throw new Error('Plusieurs salaires affectés au même cycle. Vérifier les rattachements.');
  return salaires[0]||null;
}

function integrerSalaireAvantCycleBudgetSoft20261221_(base,sources,tres,projection){
  const p=base.periodes[0],v=p&&p.v37,d=base.diagnostic&&base.diagnostic.p1Doctrine20260912;
  if(!v||!d||!p.periode)return;
  const debut=dateDashboardSynthese20260907_(p.periode.debut),fin=dateDashboardSynthese20260907_(p.periode.fin);
  const ops=sources.Operations||[],salaire=salaireAvantCycleBudgetSoft20261221_(ops,debut);
  if(!salaire)return;
  if(!projection||projection.ok===false||!Array.isArray(projection.lignes))throw new Error('Projection des recettes indisponible.');
  const ref=dateDashboardSynthese20260907_(tres.dateReference||new Date());
  const comptes=new Set();
  (tres.comptes||[]).forEach(c=>{if(c.id)comptes.add(String(c.id));if(c.nom)comptes.add(String(c.nom));});
  if(comptes.size&&!comptes.has(String(salaire.compte)))return;
  const reel=typeof dedoublonnerOperationsCartesBudgetSoft_==='function'?dedoublonnerOperationsCartesBudgetSoft_(ops):ops;
  let encaisse=0,attendu=0;
  reel.forEach(o=>{
    if(comptes.size?!comptes.has(String(o.compte)):o.compte!==salaire.compte)return;
    const jour=dateDashboardSynthese20260907_(o.date_comptable||o.date);
    if(!jour||jour<debut||jour>ref||jour>fin||paieReserveeApres20261227_(o,fin))return;
    if(typeof operationReelleCanoniqueBudgetSoft20260906_==='function'&&!operationReelleCanoniqueBudgetSoft20260906_(o))return;
    const montant=signeDashboardSynthese20260907_(o);
    if(montant>0)encaisse+=Math.round(montant*100);
  });
  projection.lignes.forEach(l=>{
    const jour=dateDashboardSynthese20260907_(l.date);
    if(jour&&jour>ref&&jour>=debut&&jour<=fin&&Number(l.montantSigne)>0)
      attendu+=Math.round(Number(l.montantSigne)*100);
  });
  const montant=Math.round(Number(salaire.montant)*100);
  v.recettesBudgetCycle={libelle:String(salaire.libelle||salaire.libelle_bancaire||'Salaire'),salaire:montant/100,date:isoDashboardSynthese20260907_(dateDashboardSynthese20260907_(salaire.date_comptable||salaire.date)),
    encaisse:encaisse/100,attendu:attendu/100,acquis:(encaisse+montant)/100,total:(encaisse+attendu+montant)/100};
  v.rt1=d.rt1=(encaisse+attendu)/100;
  const cockpit=v.cockpit20260902||{};
  if(cockpit.detailActualise)cockpit.detailActualise.recettesReevaluees=v.rt1;
}
