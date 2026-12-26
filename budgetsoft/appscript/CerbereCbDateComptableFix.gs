const CERBERE_CB_DATE_COMPTABLE_FIX_VERSION = '2026-09-05.5';
const CERBERE_CANON_SCHEMA_MARKER_20260905_='CERBERE_CANON_SCHEMA_20260905_1';
const CERBERE_R0_SCHEMA_MARKER_20260905_='CERBERE_R0_SCHEMA_20260905_1';
var CERBERE_P0_LECTURE_CACHE_20260905_=null;
var CERBERE_R0_LECTURE_CACHE_20260905_=null;

/**
 * Correctif Cerbère : pour une CB différée, la date comptable réelle est
 * autoritaire dès qu'elle est connue. La projection par date d'achat n'est
 * utilisée qu'en l'absence de date comptable.
 */
function dateImputationCarteCerbereCanonique20260919_(o) {
  const dateComptable = dateValideVentilationBudgetSoft_(o && o.date_comptable);
  if (dateComptable) return dateComptable;
  const d = dateAchatMetierBudgetSoft_(o);
  if (!d) return null;
  const debut = d.getDate() >= 28 ? new Date(d.getFullYear(), d.getMonth(), 28) : new Date(d.getFullYear(), d.getMonth() - 1, 28);
  return new Date(debut.getFullYear(), debut.getMonth() + 1, 28);
}

/** Validation de schéma P0 une fois par version, pas à chaque lecture. */
function assurerCanonCerbereV1_(){
  const ss=SpreadsheetApp.getActiveSpreadsheet();if(!ss)throw new Error('Classeur BudgetSoft introuvable.');
  let sh=ss.getSheetByName('Cerbere_Canon_V1');const props=PropertiesService.getDocumentProperties();
  if(sh&&props.getProperty(CERBERE_CANON_SCHEMA_MARKER_20260905_)==='ok')return sh;
  if(sh){assurerPosteDiversCerbereCanon_(sh);props.setProperty(CERBERE_CANON_SCHEMA_MARKER_20260905_,'ok');return sh;}
  sh=ss.insertSheet('Cerbere_Canon_V1');sh.getRange(1,1,1,7).setValues([['categorie','monetaire','pluxee','nature','ordre','protege','actif']]);
  const d=[['Courses',656,94,'essentiel',1,false,true],['Santé',50,0,'essentiel',2,false,true],['Animaux',50,0,'ajustable',3,false,true],['Maison / entretien',0,0,'ajustable',4,false,true],['Voitures',95,0,'ajustable',5,false,true],['Transports',39,0,'essentiel',6,false,true],['Restaurants',79,60,'discretionnaire',7,false,true],['Loisirs',100,0,'discretionnaire',8,false,true],['Achats personnels',200,0,'discretionnaire',9,false,true],['Divers',0,0,'ajustable',10,false,true],['Épargne',50,0,'protection',11,true,true],['Projet',0,0,'solde',12,false,true]];
  sh.getRange(2,1,d.length,7).setValues(d);sh.setFrozenRows(1);props.setProperty(CERBERE_CANON_SCHEMA_MARKER_20260905_,'ok');return sh;
}

/** Validation de schéma R0 une fois par version, pas à chaque lecture. */
function assurerCanonRecettesCerbereV1_() {
  const ss=SpreadsheetApp.getActive();let sh=ss.getSheetByName(CERBERE_RECETTES_CANON_SHEET);const props=PropertiesService.getDocumentProperties();
  const headers=['categorie','montant','nature','ordre','actif','commentaire','montant_precedent','date_effet'];
  if(sh&&props.getProperty(CERBERE_R0_SCHEMA_MARKER_20260905_)==='ok')return sh;
  if(!sh){sh=ss.insertSheet(CERBERE_RECETTES_CANON_SHEET);sh.getRange(1,1,1,headers.length).setValues([headers]);const defaults=[['Salaires',2455.90,'structurelle',1,true,'Revenu mensuel canonique','',''],['France Travail',1046.93,'structurelle',2,true,'Revenu mensuel canonique','',''],['Revenus fonciers',780.00,'structurelle',3,true,'750 € logement + 30 € garage à partir du cycle de septembre 2026',755.00,'2026-08-28'],['Cours',416.09,'variable',4,true,'Montant mensuel de référence','',''],['Concerts',283.62,'variable',5,true,'Montant mensuel de référence','','']];sh.getRange(2,1,defaults.length,headers.length).setValues(defaults);sh.setFrozenRows(1);props.setProperty(CERBERE_R0_SCHEMA_MARKER_20260905_,'ok');return sh;}
  const current=sh.getLastColumn()?sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(x=>String(x||'').trim()):[],missing=headers.filter(h=>!current.includes(h));
  if(!current.length)sh.getRange(1,1,1,headers.length).setValues([headers]);else if(missing.length)sh.getRange(1,current.length+1,1,missing.length).setValues([missing]);
  sh.setFrozenRows(1);props.setProperty(CERBERE_R0_SCHEMA_MARKER_20260905_,'ok');return sh;
}

/** P0 et R0 ne sont relus qu'une fois pendant un calcul lecture seule. */
function chargerCanonCerbereV1() {
  const lecture=typeof BUDGETSOFT_READ_CONTEXT_ACTIVE_!=='undefined'&&!!BUDGETSOFT_READ_CONTEXT_ACTIVE_;
  if(lecture&&CERBERE_P0_LECTURE_CACHE_20260905_)return CERBERE_P0_LECTURE_CACHE_20260905_;
  const sh=assurerCanonCerbereV1_();
  const rows=lireCanonCerbereV1_(sh).filter(r=>String(r.actif).toLowerCase()!=='false').sort((a,b)=>Number(a.ordre||99)-Number(b.ordre||99));
  const pluxee=rows.reduce((s,r)=>s+Number(r.pluxee||0),0),monetaire=rows.reduce((s,r)=>s+Number(r.monetaire||0),0);
  const out={version:CERBERE_CANON_V1_VERSION,principe:'P0 est la référence maître persistante. Le Réel ne le modifie jamais ; seule une validation explicite de P0 change la référence.',pluxeeMensuel:154,moisSansPluxee:5,epargneProtegee:50,postes:rows.map(r=>({categorie:String(r.categorie||''),monetaire:Number(r.monetaire||0),pluxee:Number(r.pluxee||0),nature:String(r.nature||'ajustable'),ordre:Number(r.ordre||99),protege:String(r.protege).toLowerCase()==='true'})),totaux:{monetaire,pluxee,total:monetaire+pluxee}};
  if(lecture)CERBERE_P0_LECTURE_CACHE_20260905_=out;return out;
}

function normaliserCategorieRecetteGlissante20260925_(s){
  return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').replace(/\s+/g,' ').trim();
}

function moyenneRecetteMoisComplets20260925_(operations,categorie,reference,nombreMois){
  const ref=reference instanceof Date?new Date(reference):new Date(reference||new Date());
  const n=Math.max(1,Math.min(12,Number(nombreMois||6)));
  const cible=normaliserCategorieRecetteGlissante20260925_(categorie),mois=[];
  for(let k=n;k>=1;k--){
    const d=new Date(ref.getFullYear(),ref.getMonth()-k,1,12,0,0,0);
    mois.push(Utilities.formatDate(d,Session.getScriptTimeZone(),'yyyy-MM'));
  }
  const totaux={};mois.forEach(m=>totaux[m]=0);
  (operations||[]).forEach(o=>{
    const montant=Number(o&&o.montant||0);if(!(montant>0))return;
    const cat=normaliserCategorieRecetteGlissante20260925_(o&&o.categorie||'');
    if(cat!==cible)return;
    const d=typeof dateOperationCouranteBudgetSoft_==='function'
      ?dateOperationCouranteBudgetSoft_(o)
      :(typeof dateComptableCerbere_==='function'?dateComptableCerbere_(o):new Date(o&&o.date_comptable||o&&o.date||0));
    if(!d||isNaN(d))return;
    const mk=Utilities.formatDate(d,Session.getScriptTimeZone(),'yyyy-MM');
    if(Object.prototype.hasOwnProperty.call(totaux,mk))totaux[mk]+=montant;
  });
  const valeurs=mois.map(m=>Number(totaux[m]||0));
  const moyenne=valeurs.length?valeurs.reduce((s,x)=>s+x,0)/valeurs.length:0;
  return{montant:Math.round(moyenne*100)/100,mois:mois,totaux:totaux,nombreMois:valeurs.length};
}

function appliquerDoctrineRecettesEffectives20260925_(postes,operations,reference){
  const fixes={'salaires':2567,'revenus fonciers':780};
  const glissantes=new Set(['france travail','cours','concerts']);
  return (postes||[]).map(p=>{
    const x=Object.assign({},p),cle=normaliserCategorieRecetteGlissante20260925_(x.categorie);
    x.montant_reference_persistant=Math.round(Math.abs(Number(x.montant||0))*100)/100;
    if(Object.prototype.hasOwnProperty.call(fixes,cle)){
      x.montant=fixes[cle];
      x.mode_prevision='fixe';
      x.source_prevision=cle==='salaires'?'montant conventionnel après avancement':'montant canonique validé';
      return x;
    }
    if(glissantes.has(cle)){
      const h=moyenneRecetteMoisComplets20260925_(operations,x.categorie,reference,6);
      if(h.montant>0)x.montant=h.montant;
      x.mode_prevision='moyenne_glissante_6_mois_complets';
      x.source_prevision='Operations réelles';
      x.historique_prevision={mois:h.mois,totaux:h.totaux};
      return x;
    }
    x.mode_prevision='canon_persistant';
    x.source_prevision='Cerbere_Recettes_Canon_V1';
    return x;
  });
}

function chargerCanonRecettesCerbereV1() {
  const lecture=typeof BUDGETSOFT_READ_CONTEXT_ACTIVE_!=='undefined'&&!!BUDGETSOFT_READ_CONTEXT_ACTIVE_;
  if(lecture&&CERBERE_R0_LECTURE_CACHE_20260905_)return CERBERE_R0_LECTURE_CACHE_20260905_;
  const sh=assurerCanonRecettesCerbereV1_(),hs=sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0].map(x=>String(x||'').trim()),rows=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,hs.length).getValues():[];
  const bruts=rows.filter(r=>r.some(v=>v!==''&&v!==null)).map(r=>Object.fromEntries(hs.map((h,i)=>[h,r[i]]))).filter(x=>String(x.actif).toLowerCase()!=='false').map(x=>({categorie:String(x.categorie||'').trim(),montant:Math.max(0,Number(x.montant||0)),nature:String(x.nature||'structurelle'),ordre:Number(x.ordre||99),commentaire:String(x.commentaire||''),montant_precedent:(x.montant_precedent===''||x.montant_precedent==null)?null:Math.max(0,Number(x.montant_precedent||0)),date_effet:normaliserDateCanonRecettes_(x.date_effet)})).filter(x=>x.categorie&&x.montant>0).sort((a,b)=>a.ordre-b.ordre||a.categorie.localeCompare(b.categorie,'fr'));
  let operations=[];
  try{
    operations=typeof lireTableDirecteBudgetSoft20260905_==='function'?lireTableDirecteBudgetSoft20260905_('Operations'):(typeof lireTable_==='function'?lireTable_('Operations'):[]);
  }catch(e){operations=[];}
  const postes=appliquerDoctrineRecettesEffectives20260925_(bruts,operations,new Date());
  const out={version:'2026-09-25.1',versionCanon:CERBERE_RECETTES_CANON_VERSION,principe:'R0 effectif intermodule : salaire 2 567 €, foncier 780 €, France Travail/Cours/Concerts en moyenne glissante sur 6 mois complets ; le réel courant ne réécrit pas la référence.',postes,total:arrondirCerbereV3_(postes.reduce((s,x)=>s+x.montant,0)),doctrineRecettes20260925:true};
  if(lecture)CERBERE_R0_LECTURE_CACHE_20260905_=out;return out;
}

/** Même logique métier, Plan_Actions lu sans clone JSON dans le contexte lecture. */
function previsionsEvenementsLegacyCbDateComptableV371_(events,periode,p0Cats,catType){
  const out={recettesInitiales:0,recettesFutures:0,depensesFutures:0,depensesHorsPilotable:0,depensesHorsPilotableFutures:0,remboursementsSante:0,depensesPilotablesParCategorie:{},recettesActions:0,depensesActions:0,actionsRetenues:0,evenementsRetenus:0,previsionsNeutraliseesParReel:0},maintenant=new Date();
  function estNeutralise_(x){const statut=normaliserV37_(x.statut||''),rappro=normaliserV37_(x.rapprochement_statut||'');return !!String(x.operation_reelle_id||'').trim()||rappro==='rapproche'||['rapproche','realise','effective','effectif','annule','abandonnee','abandonne'].includes(statut);}
  function ajouterOccurrence_(x,o,source){let impact=o.date;const typeExplicite=normaliserV37_(x.type||x.sens||''),impactType=normaliserV37_(x.impact_type||''),nature=normaliserV37_(x.nature_action||''),estRecette=typeExplicite==='recette'||impactType==='hausse revenu'||nature==='encaisser'||nature==='recouvrer',estDepense=typeExplicite==='depense'||['acheter','rembourser','reserver','investir','payer'].includes(nature);if(source==='Action'&&!estRecette&&!estDepense)return;if(!estRecette&&normaliserV37_(x.mode_paiement)==='cb')impact=dateImpactCbPlanV37_(o.date);if(!dateDansPeriodeV37_(impact,periode))return;const dateImpact=dateValideVentilationBudgetSoft_(impact),futur=!dateImpact||dateImpact>maintenant,m=Math.abs(Number(o.montant||0)),cat=String(x.categorie||'').trim();if(!m)return;if(estRecette){out.recettesInitiales+=m;if(futur)out.recettesFutures+=m;if(source==='Action')out.recettesActions+=m;if(/sante|remboursement/.test(normaliserV37_(cat+' '+(x.libelle||''))))out.remboursementsSante+=m;return;}if(p0Cats.has(cat)){out.depensesPilotablesParCategorie[cat]=(out.depensesPilotablesParCategorie[cat]||0)+m;if(futur)out.depensesFutures+=m;}else{out.depensesHorsPilotable+=m;if(futur)out.depensesHorsPilotableFutures+=m;}if(source==='Action')out.depensesActions+=m;}
  (events||[]).forEach(e=>{if(estNeutralise_(e)){out.previsionsNeutraliseesParReel++;return;}if(String(e.certitude||'certaine')==='possible')return;out.evenementsRetenus++;const occ=typeof occurrencesEvenementV4_==='function'?occurrencesEvenementV4_(e):[{montant:Math.abs(Number(e.montant||0)),date:e.date_effet}];occ.forEach(o=>ajouterOccurrence_(e,o,'Événement'));});
  let actions=[];try{actions=typeof lirePlanDynamiqueDirectBudgetSoft20260905_==='function'?lirePlanDynamiqueDirectBudgetSoft20260905_('Plan_Actions'):(typeof lireFeuilleDynamiquePlan_==='function'?lireFeuilleDynamiquePlan_('Plan_Actions'):[]);}catch(e){actions=[];}
  (actions||[]).forEach(a=>{if(!yesPlanV4_(a.impact_confirme))return;if(estNeutralise_(a)){out.previsionsNeutraliseesParReel++;return;}out.actionsRetenues++;const occ=typeof occurrencesActionV46_==='function'?occurrencesActionV46_(a):[{montant:Math.abs(Number(a.impact_montant||0)),date:a.date_effet}];occ.forEach(o=>ajouterOccurrence_(a,o,'Action'));});
  Object.keys(out).forEach(k=>{if(typeof out[k]==='number')out[k]=arrV37_(out[k]);});return out;
}

/**
 * V37 optimisé : même doctrine, mais les dates/opérations sont préparées une
 * seule fois et les propriétés documentaires sont lues en bloc. Le diagnostic
 * sépare désormais le coût du moteur roulant du coût propre à V37.
 */
function chargerCerbereV37(){
  const t0=Date.now();
  const base=chargerCerbereRoulant(),tRoulant=Date.now();
  if(!base||base.ok===false)return base;
  const lireDirect=typeof lireTableDirecteBudgetSoft20260905_==='function'?lireTableDirecteBudgetSoft20260905_:lireTable_;
  const operations=dedoublonnerOperationsCartesBudgetSoft_(lireDirect('Operations')||[]);
  const charges=lireDirect('Charges_fixes')||[],categories=lireDirect('Categories')||[];
  const events=typeof lirePlanDynamiqueDirectBudgetSoft20260905_==='function'?lirePlanDynamiqueDirectBudgetSoft20260905_('Plan_Evenements'):(typeof lireFeuilleDynamiquePlan_==='function'?lireFeuilleDynamiquePlan_('Plan_Evenements'):lireTablePlanCerbere_('Plan_Evenements'));
  const periodes=base.periodes||[],maintenant=new Date(),nowMs=maintenant.getTime();
  const p0Total=Number(base.p0&&base.p0.totaux&&base.p0.totaux.monetaire||0),r0Postes=(base.recettesCanon&&base.recettesCanon.postes)||[],r0Total=Number(base.recettesCanon&&base.recettesCanon.total||0);
  const r0Cats=new Set(r0Postes.map(x=>String(x.categorie||'').trim()).filter(Boolean)),p0Cats=new Set((base.p0&&base.p0.postes||[]).map(x=>String(x.categorie||'').trim()).filter(Boolean));p0Cats.add('Divers');
  const catType={};categories.forEach(c=>catType[String(c.nom||c.categorie||'').trim()]=String(c.type||'').trim().toLowerCase());
  const soldeActuel=Number(base.reel&&base.reel.soldeBancaire||0),chargeById={};charges.forEach(c=>{const id=String(c&&c.id||'').trim();if(id)chargeById[id]=c;});
  const bornes=periodes.map(p=>{const pi=p&&p.periode||p,a=dateValideVentilationBudgetSoft_(pi&&pi.debut),z=dateValideVentilationBudgetSoft_(pi&&pi.fin);return{a:a?new Date(a.getFullYear(),a.getMonth(),a.getDate()).getTime():NaN,z:z?new Date(z.getFullYear(),z.getMonth(),z.getDate()).getTime():NaN};});
  const opsParCycle=periodes.map(()=>[]);
  operations.forEach(o=>{const d=dateOperationCouranteBudgetSoft_(o);if(!d)return;const td=new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime();for(let i=0;i<bornes.length;i++){const b=bornes[i];if(td>=b.a&&td<=b.z){opsParCycle[i].push({o,d,m:Number(o&&o.montant||0),cat:String(o&&o.categorie||'').trim(),cfId:String(o&&o.charge_fixe_id||'').trim(),t:d.getTime()});break;}}});
  const props=PropertiesService.getDocumentProperties().getProperties();
  function jokerRapide_(p,auto){const cle='CERBERE_JOKER_'+String(p.clePilotage||p.periode&&p.periode.debut||''),v=props[cle],actif=v==='on'?true:v==='off'?false:!!auto;return{actif,automatique:v==null&&!!auto,raison:actif?'Engagements hérités supérieurs à la capacité de compensation : P0 sert temporairement de garde-fou.':'Joker désactivé : le Réel et les ajustements locaux reprennent la main.',cle};}
  let reportProjete=null;
  periodes.forEach((p,i)=>{
    const pi=p.periode||p,meta=opsParCycle[i]||[];assurerDiversV37_(p);const ev=previsionsEvenementsV371_(events,pi,p0Cats,catType);
    const passes=i===0?meta.filter(x=>x.t<=nowMs):[];
    const reelR0={};meta.forEach(x=>{if(x.t<=nowMs&&x.m>0&&r0Cats.has(x.cat))reelR0[x.cat]=(reelR0[x.cat]||0)+x.m;});
    let rt1Socle=0,correctionR0=0,recettesR0Restantes=0;r0Postes.forEach(x=>{const cat=String(x.categorie||'').trim(),canon=Number(x.montant||0),reel=Number(reelR0[cat]||0),retenu=reel>0?reel:canon;rt1Socle+=retenu;if(i===0){if(reel>0)correctionR0+=reel-canon;else recettesR0Restantes+=canon;}});
    let recettesHorsR0Reelles=0;if(i===0)meta.forEach(x=>{if(x.t<=nowMs&&x.m>0&&!r0Cats.has(x.cat))recettesHorsR0Reelles+=x.m;});
    const rt1=arrV37_(rt1Socle+recettesHorsR0Reelles+ev.recettesFutures);
    const cfSocle=Number(p.fixesPonderees!=null?p.fixesPonderees:p.fixesBrutes||0),cfTotal=arrV37_(cfSocle>0?cfSocle:cfTotalSecoursV372_(charges,pi));let cfAttenduRealise=0,cfReelRealise=0,nbCfRealises=0;
    if(i===0){const vus=new Set();meta.forEach(x=>{const id=x.cfId;if(x.t>nowMs||!id||vus.has(id))return;vus.add(id);nbCfRealises++;const c=chargeById[id];cfAttenduRealise+=Math.abs(Number(c&&(c.montant!=null?c.montant:c.montant_indicatif)||0));cfReelRealise+=Math.abs(x.m);});}
    const cft1=arrV37_(Math.max(0,cfTotal-cfAttenduRealise)+cfReelRealise),cfRestantes=i===0?arrV37_(Math.max(0,cfTotal-cfAttenduRealise)):cfTotal;
    const clePeriode=String(p.clePilotage||pi.debut||''),mouvementBancairePasse=passes.reduce((s,x)=>s+x.m,0);
    const debutCycleSs1=pi&&pi.debut?new Date(pi.debut):null;
    const frontiereSs1=debutCycleSs1&&!isNaN(debutCycleSs1.getTime())?new Date(debutCycleSs1):null;
    if(frontiereSs1){frontiereSs1.setDate(frontiereSs1.getDate()-1);frontiereSs1.setHours(23,59,59,999);}
    const ss1Canonique=i===0&&frontiereSs1&&typeof soldeHistoriqueCompteCourantCanoniqueBudgetSoft20260928_==='function'
      ?Number(soldeHistoriqueCompteCourantCanoniqueBudgetSoft20260928_(frontiereSs1,{soldeReel:soldeActuel,operations:operations,dateReference:maintenant}))
      :null;
    const ss1Valide=i===0?Number.isFinite(ss1Canonique):Number.isFinite(Number(reportProjete));
    const ss1=i===0?arrV37_(ss1Valide?ss1Canonique:soldeActuel):arrV37_(Number(reportProjete||0));
    const cbHeritee=Number(p.roulant&&p.roulant.cbHeritee||0),jokerAuto=cbHeritee>Math.max(0,ss1+rt1-cft1),joker=jokerRapide_(p,jokerAuto);if(joker.actif)(p.enveloppes||[]).forEach(x=>x.prevu=Number(x.canon||0));
    const allocationAvant=arrV37_((p.enveloppes||[]).reduce((s,x)=>s+Number(x.prevu||0),0));let engagePilotable=0,restePilotable=0,dpt1=0;
    (p.enveloppes||[]).forEach(x=>{const cat=String(x.categorie||'').trim(),santeAttendue=cat==='Santé'?Number(ev.remboursementsSante||0):0,reelBrut=Math.max(0,Number(x.reelImpute||0)),reelNet=Math.max(0,reelBrut-santeAttendue),plan=arrV37_(Math.max(Number(x.planifie||0),Number(ev.depensesPilotablesParCategorie[cat]||0))),engage=arrV37_(reelNet+plan),allocation=Math.max(0,Number(x.prevu||0));x.planifie=plan;x.reelNetPrevisionnel=arrV37_(reelNet);x.remboursementsAttendus=arrV37_(santeAttendue);x.engageV37=engage;x.resteV37=arrV37_(allocation-engage);x.dpt1=arrV37_(Math.max(allocation,engage));engagePilotable+=engage;restePilotable+=x.resteV37;dpt1+=x.dpt1;});
    dpt1=arrV37_(dpt1);restePilotable=arrV37_(restePilotable);engagePilotable=arrV37_(engagePilotable);const dt1=arrV37_(cft1+dpt1),sct1=arrV37_(ss1+rt1-dt1),scPresent=i===0?arrV37_(ss1+mouvementBancairePasse):null,ecartHelloCerbere=i===0?arrV37_(soldeActuel-scPresent):null,disponibleJusquau27=i===0?restePilotable:null;reportProjete=sct1;
    const pointDepart=arrV37_(ss1+rt1-cft1),margeInitiale=arrV37_(pointDepart-allocationAvant),ecartInitial=arrV37_(pointDepart-p0Total);
    p.v37={pointDepart,soldeOuverture:ss1,ss1,ss1Valide,ss1Statut:i===0?(ss1Valide?'solde canonique des comptes courants à la clôture du 27':'secours solde bancaire courant · frontière historique indisponible'):'report projeté de la période précédente',rt1,cft1,dpt1,dt1,sct1,scPresent,shbt1:i===0?arrV37_(soldeActuel):null,ecartHelloCerbere,ecartInitial,margeInitiale,recettesCanon:arrV37_(r0Total),recettesR0Restantes:arrV37_(recettesR0Restantes),correctionRecettesReelles:arrV37_(correctionR0),recettesEvenements:arrV37_(ev.recettesFutures),recettesHorsR0Reelles:arrV37_(recettesHorsR0Reelles),chargesFixesTotal:cfTotal,chargesFixesRestantes:cfRestantes,chargesFixesAttenduRealise:arrV37_(cfAttenduRealise),chargesFixesReelRealise:arrV37_(cfReelRealise),chargesFixesRealisees:nbCfRealises,remboursementsSanteAttendus:arrV37_(ev.remboursementsSante),depensesEvenementsHorsPilotable:arrV37_(ev.depensesHorsPilotable),disponibleJusquau27,finProjetee:sct1,capaciteProjetee:sct1,disponibleEnveloppes:restePilotable,engagePilotable,joker,doctrine:i===0?'RPt1 = P1 − pilotable consommé/engagé. SCt1 = SS1 + Rt1 − CFt1 − DPt1. SHBt1 est contrôlé séparément contre le solde Cerbère présent.':'M+1 utilise comme SS1 le SCt1 projeté de M, puis applique Rt1 − CFt1 − DPt1.'};
    p.capaciteTresorerie=sct1;p.capacitePilotable=restePilotable;p.resteBudgetPilotable=restePilotable;p.resteBudgetAlloue=restePilotable;p.budgetReparti=allocationAvant;
  });
  base.version=CERBERE_V37_VERSION;base.principe='Cerbère 3.7.3 : P1 mesure l’autorisation pilotable ; RPt1 son reliquat. SS1 + Rt1 − CFt1 − DPt1 produit SCt1, trajectoire réévaluée de fin de cycle. SHBt1 est contrôlé séparément.';base.fenetreRoulante=fenetreV37_(periodes);base.diagnostic=base.diagnostic||{};base.diagnostic.moteur_37=CERBERE_V37_VERSION;base.diagnostic.doctrine_pt='RPt1 = P1 - consommé/engagé ; SCt1 = SS1 + Rt1 - CFt1 - DPt1';base.diagnostic.doctrine_coherence='SHBt1 comparé au solde Cerbère présent ; tout écart doit être mathématiquement explicable';base.diagnostic.performanceV37={roulantMs:tRoulant-t0,v37PropreMs:Date.now()-tRoulant};
  return serialiserCerberePourClient_(base);
}

/**
 * Même doctrine que le correctif cockpit 2026-09-02, mais les opérations sont
 * parcourues une seule fois pour C1/C2. La date d'achat n'est calculée qu'après
 * les filtres montant/catégorie/CF, puis l'opération est affectée directement au
 * cycle correspondant.
 */
function corrigerReelPilotableDateAchat20260902_(base){
  const periodes=Array.isArray(base&&base.periodes)?base.periodes:[];if(!periodes.length)return;
  const lireDirect=typeof lireTableDirecteBudgetSoft20260905_==='function'?lireTableDirecteBudgetSoft20260905_:lireTable_;
  const ops0=lireDirect('Operations')||[],operations=typeof dedoublonnerOperationsCartesBudgetSoft_==='function'?dedoublonnerOperationsCartesBudgetSoft_(ops0):ops0;
  const charges=lireDirect('Charges_fixes')||[],rapprochements=typeof lireRapprochementsCfDirectBudgetSoft20260905_==='function'?lireRapprochementsCfDirectBudgetSoft20260905_():(typeof lireRapprochementsChargesFixes==='function'?lireRapprochementsChargesFixes():[]);
  const liensCf=typeof construireLiensCfCertainsV377_==='function'?construireLiensCfCertainsV377_(operations,charges,rapprochements):{};
  const maintenantDate=new Date(),maintenant=maintenantDate.getTime(),finJourMaintenant=new Date(maintenantDate.getFullYear(),maintenantDate.getMonth(),maintenantDate.getDate(),23,59,59,999).getTime(),cfg=periodes.map(p=>{const env=Array.isArray(p&&p.enveloppes)?p.enveloppes:[],debut=dateCockpit20260902_(p&&p.periode&&p.periode.debut),fin=dateCockpit20260902_(p&&p.periode&&p.periode.fin);return{p,env,cats:new Set(env.map(x=>String(x&&x.categorie||'').trim()).filter(Boolean)),a:debut?debut.setHours(0,0,0,0):NaN,z:fin?fin.setHours(23,59,59,999):NaN,reel:{},detailEp:[],sansCategorie:0,nombreSansCategorie:0};});
  const categorieEp=categorieEnveloppeBudgetSoft20261221_(operations);
  const toutesCats=new Set();cfg.forEach(c=>c.cats.forEach(x=>toutesCats.add(x)));
  operations.forEach(o=>{
    const montant=Number(o&&o.montant||0);if(!Number.isFinite(montant)||montant>=0)return;
    const cat=categorieEp(o);if(!toutesCats.has(cat))return;
    const id=String(o&&o.id||'').trim();if((id&&liensCf[id])||String(o&&o.charge_fixe_id||'').trim())return;
    if(typeof estReglementCbTechniqueV377_==='function'&&estReglementCbTechniqueV377_(o))return;
    // CB pilotable : imputation à la date d'achat. Hors CB (chèque, virement,
    // prélèvement manuel, etc.) : imputation à la date bancaire/comptable.
    // Sans ce repli, les mouvements non-CB d'une enveloppe (ex. Épargne) étaient
    // visibles dans reelImpute mais disparaissaient des dérivés reelNet/engagé/reste.
    const estCb=typeof estAchatCbDoubleRole20260905_==='function'
      ?!!estAchatCbDoubleRole20260905_(o)
      :!!(String(o&&o.carte_fin||'').trim()||String(o&&o.date_achat||'').trim());
    const dateAchat=estCb
      ?(typeof dateAchatCbDoubleRole20260905_==='function'
        ?dateAchatCbDoubleRole20260905_(o)
        :(typeof dateAchatCockpit20260902_==='function'?dateAchatCockpit20260902_(o):null))
      :null;
    const d=dateAchat||dateOperationCouranteBudgetSoft_(o);if(!d)return;
    const t=d.getTime();if(!Number.isFinite(t))return;
    const banqueConnue=!!String(o&&o.source_bancaire||'').trim();
    // Un achat CB consomme l'EP à sa date d'achat. Pour un mouvement non-CB
    // déjà importé par la banque (ex. virement d'épargne daté du lendemain),
    // la date comptable future ne doit pas l'exclure : il est déjà engagé/certain.
    // Seules les opérations futures non bancaires restent écartées jusqu'à réalisation.
    // Le Réel est piloté au jour civil, pas à l'heure. Une opération bancaire
    // datée d'aujourd'hui doit consommer immédiatement sa molette même si le parseur
    // lui donne 12:00 et qu'il est encore le matin.
    if(t>finJourMaintenant&&dateAchat)return;
    if(t>finJourMaintenant&&!dateAchat&&!banqueConnue)return;
    for(let i=0;i<cfg.length;i++){const c=cfg[i];if(t>=c.a&&t<=c.z&&c.cats.has(cat)){c.reel[cat]=Number(c.reel[cat]||0)+Math.abs(montant);
      c.detailEp.push({date:isoEpBudgetSoft20260913_(d),libelle:String(o.libelle||o.libelle_bancaire||'Opération'),
        categorie:cat,origine:String(o.categorie||'').trim()?'':'Sans catégorie',montant:arrCockpit20260902_(montant)});
      if(cat==='Divers'&&!String(o.categorie||'').trim()){
        c.sansCategorie+=Math.round(Math.abs(montant)*100);c.nombreSansCategorie++;
      }
      break;}}
  });
  cfg.forEach(c=>{
    let engagePilotable=0,restePilotable=0,dpt1=0;
    c.env.forEach(x=>{
      const cat=String(x&&x.categorie||'').trim();
      const reel=arrCockpit20260902_(Number(c.reel[cat]||0));
      const plan=arrCockpit20260902_(Math.max(0,Number(x&&x.planifie||0)));
      const allocation=Math.max(0,Number(x&&x.prevu||0));
      const engage=arrCockpit20260902_(reel+plan);
      const reste=arrCockpit20260902_(allocation-engage);
      const dpt=arrCockpit20260902_(Math.max(allocation,engage));
      if(cat==='Divers')x.reelImpute=reel;
      x.reelNetPrevisionnel=reel;
      x.reelPilotableDepuisDebutCycle=reel;
      x.engageV37=engage;
      x.resteV37=reste;
      x.dpt1=dpt;
      engagePilotable+=engage;
      restePilotable+=reste;
      dpt1+=dpt;
    });
    engagePilotable=arrCockpit20260902_(engagePilotable);
    restePilotable=arrCockpit20260902_(restePilotable);
    dpt1=arrCockpit20260902_(dpt1);
    const v=c.p.v37||(c.p.v37={});
    v.detailEp=c.detailEp;
    v.diversSansCategorie={nombre:c.nombreSansCategorie,montant:c.sansCategorie/100};
    v.engagePilotable=engagePilotable;
    v.disponibleEnveloppes=restePilotable;
    v.disponibleJusquau27=restePilotable;
    v.dpt1=dpt1;
    if(Number.isFinite(Number(v.ss1))&&Number.isFinite(Number(v.rt1))&&Number.isFinite(Number(v.cft1))){
      v.dt1=arrCockpit20260902_(Number(v.cft1)+dpt1);
      v.sct1=arrCockpit20260902_(Number(v.ss1)+Number(v.rt1)-v.dt1);
      v.finProjetee=v.sct1;
      v.capaciteProjetee=v.sct1;
      c.p.capaciteTresorerie=v.sct1;
    }
    c.p.capacitePilotable=restePilotable;
    c.p.resteBudgetPilotable=restePilotable;
    c.p.resteBudgetAlloue=restePilotable;
  });
}


/**
 * Audit lecture seule de l'imputation réelle des CB pilotables du cycle courant.
 * Ne modifie aucune donnée et n'alimente aucun calcul métier.
 */
function auditerImputationReelleCbPilotableBudgetSoft20260921(){
  const snap=typeof lireModuleSnapshotGlobalBudgetSoft20260906_==='function'
    ?lireModuleSnapshotGlobalBudgetSoft20260906_('cerbere')
    :null;
  const p=snap&&Array.isArray(snap.periodes)?snap.periodes[0]:null;
  if(!p||!p.periode)return{ok:false,erreur:'Cycle courant Cerbère indisponible dans le snapshot.'};

  const env=Array.isArray(p.enveloppes)?p.enveloppes:[];
  const pilotables=new Set(env.map(x=>String(x&&x.categorie||'').trim()).filter(Boolean));
  const debut=dateCockpit20260902_(p.periode.debut),fin=dateCockpit20260902_(p.periode.fin),maintenant=new Date();
  if(!debut||!fin)return{ok:false,erreur:'Bornes du cycle courant invalides.'};

  debut.setHours(0,0,0,0);fin.setHours(23,59,59,999);maintenant.setHours(23,59,59,999);
  const ops0=lireTable_('Operations')||[];
  const operations=typeof dedoublonnerOperationsCartesBudgetSoft_==='function'
    ?dedoublonnerOperationsCartesBudgetSoft_(ops0):ops0;
  const charges=lireTable_('Charges_fixes')||[];
  const rapprochements=typeof lireRapprochementsChargesFixes==='function'?lireRapprochementsChargesFixes():[];
  const liensCf=typeof construireLiensCfCertainsV377_==='function'
    ?construireLiensCfCertainsV377_(operations,charges,rapprochements):{};

  const categorieEp=categorieEnveloppeBudgetSoft20261221_(operations);
  const attenduParCategorie={};
  const candidatesCb=[];
  const toutesPilotables=[];

  operations.forEach(o=>{
    const montant=Number(o&&o.montant||0);
    if(!Number.isFinite(montant)||montant>=0)return;
    const id=String(o&&o.id||'').trim();
    const cat=categorieEp(o);
    const estPilotable=pilotables.has(cat);
    const lienCf=String(o&&o.charge_fixe_id||'').trim()||(id&&liensCf[id]||'');
    const technique=typeof estReglementCbTechniqueV377_==='function'&&estReglementCbTechniqueV377_(o);
    const estCb=typeof estAchatCbDoubleRole20260905_==='function'
      ?estAchatCbDoubleRole20260905_(o)
      :!!(String(o&&o.carte_fin||'').trim()&&String(o&&o.date_achat||'').trim());
    const da=typeof dateAchatCbDoubleRole20260905_==='function'
      ?dateAchatCbDoubleRole20260905_(o)
      :dateAchatCockpit20260902_(o);
    const db=typeof dateOperationBanqueV377_==='function'
      ?dateOperationBanqueV377_(o)
      :dateOperationCouranteBudgetSoft_(o);
    const dansCycleAchat=!!(da&&da>=debut&&da<=fin&&da<=maintenant);
    const dateEp=estCb&&da?da:db;
    const retenue=estPilotable&&!lienCf&&!technique&&dateEp&&dateEp>=debut&&dateEp<=fin&&
      (dateEp<=maintenant||(!estCb&&!!o.source_bancaire));

    if(retenue){
      attenduParCategorie[cat]=Number(attenduParCategorie[cat]||0)+Math.abs(montant);
      toutesPilotables.push(id);
    }

    if(estCb&&da&&da>=debut&&da<=maintenant){
      candidatesCb.push({
        id:id,
        libelle:String(o&&o.libelle_bancaire||o&&o.libelle||''),
        categorie:cat,
        montant:Math.round(Math.abs(montant)*100)/100,
        dateAchat:Utilities.formatDate(da,Session.getScriptTimeZone(),'yyyy-MM-dd'),
        dateComptable:db?Utilities.formatDate(db,Session.getScriptTimeZone(),'yyyy-MM-dd'):'',
        carteFin:String(o&&o.carte_fin||''),
        pilotable:estPilotable,
        lienChargeFixe:lienCf||'',
        reglementTechnique:!!technique,
        dansCycleAchat:dansCycleAchat,
        retenueEp:retenue,
        raisonExclusion:retenue?'':(!estPilotable?'categorie_non_pilotable':lienCf?'liee_charge_fixe':technique?'reglement_cb_technique':!dansCycleAchat?'hors_cycle_achat':'autre')
      });
    }
  });

  Object.keys(attenduParCategorie).forEach(k=>attenduParCategorie[k]=Math.round(attenduParCategorie[k]*100)/100);

  // Doctrine Santé : utiliser exactement le même propriétaire de faits Santé que le moteur.
  const faitsSante=typeof faitsSantePeriode20260915_==='function'
    ?faitsSantePeriode20260915_(p)
    :{depenses:Number(attenduParCategorie['Santé']||0),remboursements:0,source:'fallback audit'};
  const remboursementsSante=Math.max(0,Number(faitsSante&&faitsSante.remboursements||0));
  if(Object.prototype.hasOwnProperty.call(attenduParCategorie,'Santé')){
    attenduParCategorie['Santé']=Math.round(Math.max(0,Number(faitsSante&&faitsSante.depenses||attenduParCategorie['Santé']||0)-remboursementsSante)*100)/100;
  }

  const publieParCategorie={};
  env.forEach(x=>{
    const cat=String(x&&x.categorie||'').trim();
    publieParCategorie[cat]=Math.round(Number(x&&x.reelNetPrevisionnel!=null?x.reelNetPrevisionnel:(x&&x.reelImpute||0))*100)/100;
  });
  const categories=Array.from(new Set(Object.keys(attenduParCategorie).concat(Object.keys(publieParCategorie)))).sort();
  const ecarts=categories.map(cat=>({
    categorie:cat,
    attendu:Number(attenduParCategorie[cat]||0),
    publie:Number(publieParCategorie[cat]||0),
    ecart:Math.round((Number(publieParCategorie[cat]||0)-Number(attenduParCategorie[cat]||0))*100)/100
  })).filter(x=>Math.abs(x.ecart)>.01);

  const totalAttendu=Math.round(Object.values(attenduParCategorie).reduce((s,v)=>s+Number(v||0),0)*100)/100;
  const totalPublie=Math.round(Object.values(publieParCategorie).reduce((s,v)=>s+Number(v||0),0)*100)/100;
  const out={
    ok:ecarts.length===0,
    version:'2026-09-21.3',
    lectureSeule:true,
    revisionBudgetSoft:String(snap&&snap.revisionBudgetSoft||''),
    cycle:{debut:p.periode.debut,fin:p.periode.fin,maintenant:maintenant.toISOString()},
    totaux:{attendu:totalAttendu,publie:totalPublie,ecart:Math.round((totalPublie-totalAttendu)*100)/100},
    sante:{depensesBrutes:Math.round(Number(faitsSante&&faitsSante.depenses||0)*100)/100,remboursementsEncaisses:Math.round(remboursementsSante*100)/100,source:String(faitsSante&&faitsSante.source||'')},
    ecartsCategories:ecarts,
    candidatesCb:candidatesCb.sort((a,b)=>String(a.dateAchat).localeCompare(String(b.dateAchat))||a.categorie.localeCompare(b.categorie,'fr')),
    retenuesPilotablesNombre:toutesPilotables.length
  };
  console.log('[AUDIT IMPUTATION REELLE CB PILOTABLE 20260921] '+JSON.stringify(out));
  return out;
}
