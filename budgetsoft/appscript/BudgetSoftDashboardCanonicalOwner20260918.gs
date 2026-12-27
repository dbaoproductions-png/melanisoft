const BUDGETSOFT_DASHBOARD_CANONICAL_OWNER_20260918_VERSION='2026-09-28.3';

function arrDashboardCanonicalOwner20260918_(n){return Math.round(Number(n||0)*100)/100;}
function jourDashboardCanonicalOwner20260918_(v){
  if(v==null||v==='')return'';
  const d=v instanceof Date?new Date(v):new Date(v);
  return isNaN(d.getTime())?'':Utilities.formatDate(d,Session.getScriptTimeZone(),'yyyy-MM-dd');
}
function joursRestantsDashboardCanonicalOwner20260918_(fin){
  const d=new Date(fin||0),n=new Date();
  if(isNaN(d.getTime()))return 1;
  return Math.max(1,Math.ceil((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(n.getFullYear(),n.getMonth(),n.getDate()))/86400000)+1);
}

/**
 * Propriétaire unique de la composition Dashboard.
 * Le moteur source 20260907 compose la structure ; cette façade ne recalcule
 * aucune vérité métier et publie uniquement les valeurs détenues par Cerbère
 * et la projection de trésorerie canonique de la même révision.
 */
function composerDashboardSyntheseBudgetSoft20260907_(ctx){
  const r=composerDashboardSyntheseSourceBudgetSoft20260907_(ctx);
  if(!r||r.ok===false)return r;
  ctx=ctx||{};
  const proj=ctx.projectionEtendue||{},cer=ctx.cerbere||{},ps=Array.isArray(cer.periodes)?cer.periodes:[];

  // Recettes attendues : Rt1 Cerbère est l'unique propriétaire.
  const p0=ps[0]||null,v0=p0&&p0.v37||{},rt1=Number(v0.rt1);
  if(r.courtTerme&&Number.isFinite(rt1)){
    if(v0.recettesBudgetCycle)r.courtTerme.recettesBudgetCycle=v0.recettesBudgetCycle;
    r.courtTerme.revenusAttendus=arrDashboardCanonicalOwner20260918_(rt1);
    r.courtTerme.revenusReevaluees=arrDashboardCanonicalOwner20260918_(rt1);
    r.courtTerme.revenusPrevisionnelsRestants=arrDashboardCanonicalOwner20260918_(rt1-Number(r.courtTerme.revenusConstates||0));
    r.provenance=r.provenance||{};
    r.provenance.revenusAttendus='cerbere.periodes[0].v37.rt1';
    r.provenance.revenusReevaluees='cerbere.periodes[0].v37.rt1';
    r.provenance.revenusPrevisionnels='projectionEtendue canonique ; aucun recalcul local dans Dashboard';
  }
  if(r.courtTerme&&p0){
    const c0=v0.cockpit20260902||{};
    const ss1=Number(v0.ss1),cf1=Number(v0.cft1);
    if(Number.isFinite(ss1)){
      r.courtTerme.soldeInitialReference=arrDashboardCanonicalOwner20260918_(ss1);
      r.courtTerme.soldeInitialSource=String(v0.ss1Statut||'trésorerie canonique · solde au 27');
    }
    if(Number.isFinite(cf1)){
      r.courtTerme.chargesFixesReevaluees=arrDashboardCanonicalOwner20260918_(cf1);
      r.courtTerme.chargesFixesReference=arrDashboardCanonicalOwner20260918_(Number(v0.cft1Audit20260912&&v0.cft1Audit20260912.brutAvantSuspensions!=null?v0.cft1Audit20260912.brutAvantSuspensions:cf1));
    }
    r.provenance=r.provenance||{};
    r.provenance.soldeInitialReference='cerbere.periodes[0].v37.ss1 · propriétaire trésorerie canonique au 27';
    r.provenance.chargesFixesReevaluees='cerbere.periodes[0].v37.cft1';
  }

  // EP/P : publication en lecture seule des propriétaires Cerbère.
  if(typeof enrichirEnvelopePilotableBudgetSoft20260913_==='function')try{enrichirEnvelopePilotableBudgetSoft20260913_(cer);}catch(e){}
  const publierDecision=function(cible,p,index){
    if(!cible||!p)return;
    const v=p.v37||{},c=v.cockpit20260902||{};
    const ep=p.enveloppePilotable||(typeof calculerEnvelopePilotableBudgetSoft20260913_==='function'?calculerEnvelopePilotableBudgetSoft20260913_(p):null);
    if(!ep)return;
    const soutenable=Number(c.pSoutenable!=null?c.pSoutenable:(c.p1Total||0));
    const pDisponible=Number(c.pDisponible!=null?c.pDisponible:(soutenable-Number(ep.consomme||0)));
    // Traces de la même révision, sans relire le classeur ni recalculer les montants.
    const diag=cer.diagnostic||{},cb=diag.cbDoubleRole||{};
    const trace=(index?diag.p2Doctrine20260913:diag.p1Doctrine20260912)||{};
    const cf=(index?trace.cft2Audit:trace.cft1Audit)||v.cft1Audit20260912||{};
    const cartes=cible.detailsCartes||(cible.detailsCartes={});
    cartes.allocations=ep.lignes;
    cartes.ep=v.detailEp;
    const sante=p.roulant&&p.roulant.sante;
    if(Array.isArray(cartes.ep)&&sante&&Array.isArray(sante.detail)&&ep.lignes.some(a=>estCategorieSante20260915_(a.categorie))){
      const soins=sante.detail.map(a=>Object.assign({},a,{date:jourDashboardCanonicalOwner20260918_(a.date)}));
      cartes.ep=cartes.ep.filter(a=>!estCategorieSante20260915_(a.categorie)).concat(soins);
    }
    cartes.jours=joursRestantsDashboardCanonicalOwner20260918_(p.periode&&p.periode.fin);
    cartes.capacite={
      initial:index?trace.ss2:trace.ss1,recettes:index?trace.rt2:trace.rt1,
      fixes:index?trace.cft2:trace.cft1,hors:index?trace.het2:trace.het1,
      cartes:index?trace.reportCb:trace.cbHeritees,detailHors:v.detailHors,
      frais:cf.ok?cf.lignes:undefined,
      debits:(index?cb.lignes:trace.detailHerite)||undefined,
      base:cb.epResteAEngager,taux:cb.tauxDifferePct
    };
    cible.ep=Number(ep.total||0);
    cible.epDisponible=Number(ep.reste||0);
    cible.excedentSante=Number(ep.excedentSante||0);
    cible.epConsomme=Number(ep.consomme||0);
    if(v.diversSansCategorie)cible.diversSansCategorie=v.diversSansCategorie;
    cible.epSource=String(ep.source||'');
    cible.pSoutenable=soutenable;
    cible.pDisponible=pDisponible;
    cible.ecartEpP=arrDashboardCanonicalOwner20260918_(Number(ep.total||0)-soutenable);
    cible.proprietaireEp=String(typeof BUDGETSOFT_EP_OWNER_20260913!=='undefined'?BUDGETSOFT_EP_OWNER_20260913:'');
    cible.proprietaireP='Cerbère · P soutenable';
    cible.pilotableDisponible=Number(ep.reste||0);
    cible.pilotableParJour=arrDashboardCanonicalOwner20260918_(Number(ep.reste||0)/joursRestantsDashboardCanonicalOwner20260918_(p.periode&&p.periode.fin));
    cible.pilotableSemantique='alias EP disponible';
    if(index===1){
      cible.epPrevisionnel=Number(ep.total||0);
      cible.p2Previsionnel=soutenable;
      cible.ecartEpP2=cible.ecartEpP;
      cible.cbDejaEngagee=Number(c.cbDejaEngagee||0);
      cible.cbEpEstimee=Number(c.cbEpEstimee||0);
      cible.reportCbCycle=Number(c.reportCbCycle||0);
    }
  };
  publierDecision(r.courtTerme||{},ps[0],0);
  publierDecision(r.cycleSuivant||{},ps[1],1);

  // Soldes prévisionnels : projection canonique de la même révision uniquement.
  const appliquerProjection=function(cible,avecPrelevements){
    if(!cible||!cible.debut||!cible.fin||!proj||proj.ok===false||typeof pointProjectionTresorerieUnifiee20260907_!=='function')return;
    const a=new Date(String(cible.debut)+'T12:00:00'),b=new Date(String(cible.fin)+'T12:00:00');
    if(isNaN(a.getTime())||isNaN(b.getTime()))return;
    const mi=Utilities.formatDate(new Date(a.getTime()+Math.floor((b.getTime()-a.getTime())/2)),Session.getScriptTimeZone(),'yyyy-MM-dd');
    const courant=cible===r.courtTerme;
    const jourMi=courant&&cible.detailsCartes.milieu||mi;
    cible.detailsCartes.milieu=jourMi;
    // Un point de projection antérieur à la référence renverrait le solde du jour.
    if(!courant||jourMi>cible.dateReference)cible.soldeMiCycle=Number(pointProjectionTresorerieUnifiee20260907_(proj,jourMi));
    if(!courant||cible.fin>cible.dateReference)cible.soldeFinCycle=Number(pointProjectionTresorerieUnifiee20260907_(proj,cible.fin));
    if(cible!==r.courtTerme)cible.soldeJ1=Number(pointProjectionTresorerieUnifiee20260907_(proj,cible.debut));
    cible.sourceSoldesPrevisionnels='projectionEtendue canonique';
    cible.proprietaireSoldesPrevisionnels='construireTrajectoireTresorerieCanoniqueBudgetSoft20260907';
    cible.versionAlignementSoldes='2026-09-13.3';
    if(typeof resumePeriodeTresorerieUnifiee20260907_==='function'&&cible!==r.courtTerme){
      const rs=resumePeriodeTresorerieUnifiee20260907_(proj,cible.debut,cible.fin);
      cible.revenusPrevisionnels=rs.recettes;
      cible.depensesPrevisionnelles=rs.depenses;
      cible.nombreLignesProjectionCycle=rs.nombreLignes;
      cible.projectionTresorerieDisponible=true;
      cible.sourceProjection='tresorerie_unifiee_contexte';
    }
    if(avecPrelevements){
      // Le total des prélèvements appartient au propriétaire bancaire du Dashboard
      // (même liste d'opérations que detailsCartes.prelevements).
      // Les lignes source=charge_fixe de la projection sont déjà représentées
      // séparément par chargesFixes : ne pas substituer leurs montants ici.
      cible.sourcePrelevements='Operations · débits bancaires futurs hors CB';
    }
  };
  appliquerProjection(r.courtTerme||{},true);
  appliquerProjection(r.cycleSuivant||{},false);

  r.provenance=r.provenance||{};
  r.provenance.enveloppePilotable='ctx.cerbere · BudgetSoftEnvelopePilotable20260913';
  r.provenance.soutenabilite='ctx.cerbere · P lecture seule';
  r.provenance.soldesPrevisionnels='ctx.projectionEtendue canonique · même révision';
  r.versionEp=typeof BUDGETSOFT_EP_20260913_VERSION!=='undefined'?BUDGETSOFT_EP_20260913_VERSION:'';
  r.versionDashboardCanonicalOwner=BUDGETSOFT_DASHBOARD_CANONICAL_OWNER_20260918_VERSION;
  // Publication informative des decisions persistantes ; aucun impact chiffre.
  if(typeof enrichirDashboardAttentesPersistantesCf20261021_==='function'&&
     typeof lireDecisionsOccurrencesCfBudgetSoft20261021_==='function'){
    try{
      enrichirDashboardAttentesPersistantesCf20261021_(r,lireDecisionsOccurrencesCfBudgetSoft20261021_());
    }catch(erreur){
      r.suiviAttentesChargesFixes20261021={ok:false,lectureSeule:true,
        erreur:String(erreur&&erreur.message||erreur),
        montantAAjouterDepensesAttendues:0,impactCft1:0,impactTresorerie:0,
        publicationFinanciereActive:false};
    }
  }
  // C2 : vue economique separee, sans ecriture sur les montants canoniques.
  if(typeof calculerVueEconomiqueCoproC2BudgetSoft20261021_==='function'){
    try{
      r.vueEconomiqueCoproC2BudgetSoft20261021=calculerVueEconomiqueCoproC2BudgetSoft20261021_({
        dashboard:r,lignesProjection:Array.isArray(proj.lignes)?proj.lignes:[],
        decisions:lireDecisionsOccurrencesCfBudgetSoft20261021_()
      });
    }catch(erreur){
      r.vueEconomiqueCoproC2BudgetSoft20261021={ok:false,applicable:false,
        erreur:String(erreur&&erreur.message||erreur),impactFinancierCanonique:0};
    }
  }
  // Affichage principal de pilotage C2 : total economique explicite,
  // distinct de depensesPrevisionnelles (proprietaire tresorerie canonique).
  // Aucun autre agregat, solde ou capacite n'est touche.
  if(r.cycleSuivant){
    const v=r.vueEconomiqueCoproC2BudgetSoft20261021||{};
    const c=r.cycleSuivant;
    const autorise=v.ok===true&&v.applicable===true&&
      Number(v.totalCoproDistinctes)===1100&&
      Number(v.reportEconomique)===550&&
      Number(v.impactFinancierCanonique)===0&&
      Number(c.depensesPrevisionnelles)===Number(v.depensesPrevisionnellesCanoniques);
    c.depensesAttenduesEconomiques=autorise?Number(v.depensesEconomiquesAvecReport):null;
    c.reportProvisionsAttenteEconomique=autorise?550:0;
    c.depensesAttenduesEconomiquesSource=autorise?
      'vueEconomiqueCoproC2BudgetSoft20261021 · total de pilotage, hors tresorerie':
      'non_publie_garde_copro';
    c.depensesAttenduesEconomiquesPubliees=autorise;
  }
  separerTresorerieDashboard20261227_(r);
  return r;
}

// Le solde et la capacité du compte conservent les flux. Seul le budget les exclut.
function separerTresorerieDashboard20261227_(r){
  const arr=arrDashboardCanonicalOwner20260918_;
  const hors=o=>{
    const cat=String(o.categorie||'').trim().toLowerCase();
    return cat==='virements internes'||(cat==='crédits de trésorerie'&&Number(o.montant)>0);
  };
  const somme=l=>l.reduce((s,o)=>s+Math.round(Number(o.montant)*100),0)/100;
  const retirer=(obj,k,n)=>{if(obj[k]!=null)obj[k]=arr(Number(obj[k])-n);};
  for(const x of [r.courtTerme,r.cyclePrecedent,r.cycleSuivant]){
    const d=x&&x.detailsCartes;
    if(!d||d.tresorerie)continue;
    const actuel=x===r.courtTerme,precedent=x===r.cyclePrecedent;
    const entrees=d.recettes,sorties=d.depenses;
    if(actuel&&(!entrees||!sorties))continue;
    const reel=actuel?entrees.constatees.concat(sorties.constatees):d.reel||[];
    const futur=actuel?entrees.attendues.concat(sorties.attendues):d.projection||[];
    const flux=reel.filter(hors),prev=futur.filter(hors);
    d.tresorerie={constatees:flux,attendues:prev};
    x.tresorerieNette=somme(flux);
    x.tresoreriePrevue=somme(prev);
    const plus=somme(flux.filter(o=>o.montant>0)),moins=-somme(flux.filter(o=>o.montant<0));
    const aRecevoir=somme(prev.filter(o=>o.montant>0)),aPayer=-somme(prev.filter(o=>o.montant<0));
    if(precedent){
      d.reel=reel.filter(o=>!hors(o));
      retirer(x,'revenus',plus);retirer(x,'depenses',moins);
    }else if(actuel){
      for(const groupe of [entrees,sorties]){
        for(const cle of ['constatees','attendues'])groupe[cle]=groupe[cle].filter(o=>!hors(o));
      }
      retirer(x,'depensesConstatees',moins);retirer(x,'depensesAttendues',moins+aPayer);
      retirer(x,'revenusConstates',plus);
      const b=x.recettesBudgetCycle;
      if(b){
        x.recettesBudgetCycle=Object.assign({},b);
        for(const k of ['encaisse','acquis'])retirer(x.recettesBudgetCycle,k,plus);
        retirer(x.recettesBudgetCycle,'attendu',aRecevoir);
        retirer(x.recettesBudgetCycle,'total',plus+aRecevoir);
        x.revenusAttendus=arr(x.recettesBudgetCycle.encaisse+x.recettesBudgetCycle.attendu);
      }else if(plus||aRecevoir){
        x.revenusAttendus=arr(x.revenusConstates+somme(entrees.attendues));
      }
      x.revenusPrevisionnelsRestants=arr(x.revenusAttendus-x.revenusConstates);
      x.resultat=arr((b?x.recettesBudgetCycle.acquis:x.revenusConstates)-x.depensesConstatees);
    }else{
      d.projection=futur.filter(o=>!hors(o));
      retirer(x,'revenusPrevisionnels',aRecevoir);
      retirer(x,'depensesPrevisionnelles',aPayer);
      retirer(x,'depensesAttenduesEconomiques',aPayer);
    }
  }
}
