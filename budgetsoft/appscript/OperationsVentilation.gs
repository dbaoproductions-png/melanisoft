const OPERATIONS_VENTILATION_VERSION = '2026-12-21.1';

/**
 * Socle commun de lecture des opérations BudgetSoft.
 * - catégorie enregistrée = autorité ; Categories porte le type ;
 * - seules les orphelines tombent dans Divers ;
 * - CB différée = données structurées date_achat/carte_fin/cle_rapprochement ;
 * - Cerbère : dépense CB pilotable => date d'achat/engagement ; impact bancaire => date_comptable ;
 * - réel CF0 = charge_fixe_id renseigné ;
 * - trésorerie livrée avec son signe.
 */
// Ne retenir que les formats bancaires précis. Le nom seul n'est pas une preuve.
function empreinteInterneBudgetSoft_(o){
  if(!o.compte||!Number.isFinite(+o.montant)||!+o.montant||o.charge_fixe_id||
     /\[RECURRENCE:/i.test(o.commentaire||''))return null;
  const t=normaliserTexteVentilationBudgetSoft_(o.libelle_bancaire||o.libelle);
  if(!/^vir(?:t|ement)?\b/.test(t)||/\b(?:wero|annulation|rejet|frais)\b/.test(t))return null;
  const debit=+o.montant<0;
  let famille='';
  if(debit&&/\bsur le ce \d{8,}$/.test(t)||!debit&&/\bdu compte \d{8,}$/.test(t))famille='ce';
  else if(/\bvers (?:le )?livret hello(?: plus)?(?: ben | ref|$)/.test(t))famille='hello';
  else if(/\bmotif virement vers compte de cheques(?: ben | ref|$)/.test(t))famille='retour';
  if(!famille)return null;
  const motif=famille==='ce'?t.match(/\d+$/)[0]:t.replace(/ ref(?:do|ben)?\b.*$/,'');
  return {debit,famille,cle:[o.compte,debit,famille,motif].join('|')};
}

// Distinguer une signature déjà validée sur un compte d'un rapprochement
// dans le lot. Exiger l'unicité dans les deux sens, au centime et au jour.
function indexInternesBudgetSoft_(ops){
  const connus=new Set(),groupes=new Map(),paires=new Set();
  (ops||[]).forEach(o=>{
    const f=empreinteInterneBudgetSoft_(o);
    if(!f)return;
    if(String(o.categorie||'').trim()==='Virements internes')connus.add(f.cle);
    const d=dateOperationCouranteBudgetSoft_(o);
    if(!d)return;
    const k=[d.getFullYear(),d.getMonth(),d.getDate(),Math.round(Math.abs(+o.montant)*100),f.famille].join('|');
    if(!groupes.has(k))groupes.set(k,[]);
    groupes.get(k).push(o);
  });
  groupes.forEach(g=>{
    if(g.length!==2||g[0].compte===g[1].compte||g[0].montant*g[1].montant>=0)return;
    if(g.some(o=>String(o.categorie||'').trim()&&!['Virements internes','Épargne','Crédits de trésorerie'].includes(o.categorie)))return;
    g.forEach(o=>paires.add(o));
  });
  // Pour les écritures décalées, exiger un trajet déjà établi par une
  // paire Hello, le même titulaire complet et un motif explicite d'épargne.
  const trajets=new Set(),liens=new Map();
  groupes.forEach(g=>{
    if(g.length!==2||!paires.has(g[0])||empreinteInterneBudgetSoft_(g[0]).famille!=='hello')return;
    const [a,b]=g[0].montant<0?g:[g[1],g[0]];
    trajets.add(a.compte+'|'+b.compte);
  });
  const lier=(a,b)=>{if(!liens.has(a))liens.set(a,[]);liens.get(a).push(b);};
  if(trajets.size){
    const sorties=[],entrees=[];
    (ops||[]).forEach(o=>{
      if(!o.compte||o.charge_fixe_id||!Number.isFinite(+o.montant)||!+o.montant||
         /\[RECURRENCE:/i.test(o.commentaire||'')||o.categorie&&o.categorie!=='Virements internes')return;
      const t=normaliserTexteVentilationBudgetSoft_(o.libelle_bancaire||o.libelle);
      const m=o.montant<0?t.match(/^virement a ([a-z]+(?: [a-z]+)+) [a-z0-9]{8,}$/):
        t.match(/^virement de ([a-z]+(?: [a-z]+)+) motif epargne(?: ref)?$/);
      if(!m||/\bwero\b/.test(t))return;
      const d=dateOperationCouranteBudgetSoft_(o);
      if(d)(o.montant<0?sorties:entrees).push({o,nom:m[1],jour:Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000});
    });
    sorties.forEach(a=>entrees.forEach(b=>{
      if(a.nom!==b.nom||b.jour<a.jour||b.jour-a.jour>2||!trajets.has(a.o.compte+'|'+b.o.compte)||
         Math.round(-a.o.montant*100)!==Math.round(b.o.montant*100))return;
      lier(a.o,b.o);lier(b.o,a.o);
    }));
    liens.forEach((v,o)=>{if(v.length===1&&liens.get(v[0]).length===1)paires.add(o);});
  }
  return o=>{
    if(paires.has(o))return true;
    const f=empreinteInterneBudgetSoft_(o);
    return !!f&&connus.has(f.cle);
  };
}

function classerInternesImportBudgetSoft_(ops,ids){
  const interne=indexInternesBudgetSoft_(ops);
  ops.forEach(o=>{
    if(ids.has(o.id)&&!String(o.categorie||'').trim()&&interne(o))o.categorie='Virements internes';
  });
}

function categorieEnveloppeBudgetSoft20261221_(operations){
  const interne=indexInternesBudgetSoft_(operations);
  return o=>{
    const c=String(o.categorie||'').trim();
    if(!c&&interne(o))return 'Virements internes';
    if(!(Number(o.montant)<0))return c;
    if(c==='Dépenses diverses')return 'Divers';
    if(c&&!/^(?:non class[ée]e?|sans cat[ée]gorie|(?:autres d[ée]penses )?[àa] cat[ée]goriser)$/i.test(c))return c;
    if(/^tresorerie/.test(normaliserTexteVentilationBudgetSoft_(o.type)))return 'Virements internes';
    if(String(o.charge_fixe_id||'').trim()||/\[RECURRENCE:/i.test(o.commentaire||'')||
       (typeof estReglementCbTechniqueV377_==='function'&&estReglementCbTechniqueV377_(o)))return c;
    return 'Divers';
  };
}

function construireVentilationOperationsBudgetSoft_(operations, categories, periodes, categoriesPilotables) {
  const pilotables = categoriesPilotables instanceof Set ? categoriesPilotables : new Set(Array.isArray(categoriesPilotables)?categoriesPilotables:[]);
  const ref = construireReferentielCategoriesBudgetSoft_(categories || []);
  const ops = dedoublonnerOperationsCartesBudgetSoft_(operations || []);
  const categorieEp=categorieEnveloppeBudgetSoft20261221_(ops);
  const buckets = (periodes || []).map(() => creerBucketVentilationBudgetSoft_());
  const stats = {source:(operations||[]).length,apresDedoublonnage:ops.length,doublonsCbRetires:(operations||[]).length-ops.length,orphelines:0,cbStructurees:0,chargesFixesReelles:0};

  ops.forEach(o => {
    const montant = Number(o.montant || 0);
    if (!Number.isFinite(montant) || Math.abs(montant) < .0001) return;
    const catBrute = String(o.categorie || '').trim();
    const catValide = catBrute && Object.prototype.hasOwnProperty.call(ref, catBrute);
    const cibleEp=categorieEp(o);
    if(montant<0&&cibleEp!=='Divers'&&!catValide&&cibleEp!=='Virements internes'&&!o.charge_fixe_id&&(!cibleEp||/\[RECURRENCE:/i.test(o.commentaire||'')))return;
    const categorie = cibleEp==='Divers'||cibleEp==='Virements internes'?cibleEp:(catValide?catBrute:'Divers');
    const typeCategorie = cibleEp==='Virements internes'?'tresorerie':(catValide?ref[catBrute].type:'orpheline');
    if (!catValide) stats.orphelines++;

    const chargeFixe = !!String(o.charge_fixe_id || '').trim();
    if (chargeFixe) stats.chargesFixesReelles++;
    // Les flux CB de pharmacie peuvent omettre les quatre derniers chiffres.
    // Seule la date de consommation change, jamais la date du débit bancaire.
    const achatSante=categorie==='Santé'&&montant<0&&!chargeFixe&&
      !!dateValideVentilationBudgetSoft_(o.date_achat)&&
      /\b(?:CB|CARTE)\b/i.test(String(o.libelle_bancaire||'')+' '+String(o.libelle||''));
    const cb = achatSante||estCarteStructureeBudgetSoft_(o, montant)||(cibleEp==='Divers'&&montant<0&&!!o.date_achat);
    if (cb) stats.cbStructurees++;
    const pilotableCb = cb && !chargeFixe && (cibleEp==='Divers'||(catValide&&pilotables.has(catBrute)));
    const dateImputation = achatSante&&pilotableCb?dateValideVentilationBudgetSoft_(o.date_achat):cb
      ? dateImputationCarteCerbereBudgetSoft_(o,pilotableCb)
      : dateOperationCouranteBudgetSoft_(o);
    if (!dateImputation) return;
    const pi = indicePeriodeVentilationBudgetSoft_(dateImputation, periodes || []);
    if (pi < 0) return;

    const b = buckets[pi]; b.operations++;
    if (!catValide) b.orphelines[categorie] = (b.orphelines[categorie] || 0) + 1;
    if (chargeFixe) { b.chargesFixesReelles += Math.abs(Math.min(0, montant)); b.nombreChargesFixesReelles++; return; }

    // Les remboursements prévus ne constituent pas une ressource disponible.
    if(catBrute==='Remboursements santé'&&montant>0){
      const finJour=new Date();finJour.setHours(23,59,59,999);
      if(dateImputation>finJour||/\[RECURRENCE:/i.test(o.commentaire||''))return;
    }
    if((categorie==='Santé'&&montant<0)||(catBrute==='Remboursements santé'&&montant>0)){
      if(!b.detailSante)b.detailSante=[];
      b.detailSante.push({date:dateImputation,libelle:String(o.libelle||o.libelle_bancaire||catBrute),categorie:catBrute,montant:montant});
    }
    // Santé nette : un remboursement diminue le coût Santé et n'est pas recompté comme renfort.
    if (categorie === 'Santé' && montant < 0) { if (cb) b.santeCb += Math.abs(montant); else b.santeNonCb += Math.abs(montant); return; }
    if (catBrute === 'Remboursements santé' && montant > 0) { b.santeRemboursements += montant; return; }

    if (typeCategorie === 'tresorerie') {
      b.tresorerieNette += montant;
      if (montant > 0) b.tresoreriePositive += montant; else b.tresorerieNegative += Math.abs(montant);
      return;
    }
    if (typeCategorie === 'revenu' || (typeCategorie === 'orpheline' && montant > 0)) {
      if (montant > 0) { b.revenusReels[categorie] = (b.revenusReels[categorie] || 0) + montant; b.revenusReelsTotal += montant; }
      return;
    }
    if (montant < 0) {
      const cible = cb ? b.cbParCategorie : b.nonCbParCategorie;
      cible[categorie] = (cible[categorie] || 0) + Math.abs(montant);
      if (cb) b.cbTotal += Math.abs(montant); else b.nonCbTotal += Math.abs(montant);
    }
  });

  buckets.forEach(b => {
    const netSante = Math.max(0, b.santeNonCb + b.santeCb - b.santeRemboursements);
    const cbNet = Math.min(b.santeCb, netSante), nonCbNet = Math.max(0, netSante - cbNet);
    if (nonCbNet > 0) b.nonCbParCategorie['Santé'] = nonCbNet;
    if (cbNet > 0) b.cbParCategorie['Santé'] = cbNet;
    b.nonCbTotal = sommeObjetVentilationBudgetSoft_(b.nonCbParCategorie);
    b.cbTotal = sommeObjetVentilationBudgetSoft_(b.cbParCategorie);
    b.santeNette = arrondirVentilationBudgetSoft_(netSante);
    ['tresorerieNette','tresoreriePositive','tresorerieNegative','revenusReelsTotal','chargesFixesReelles'].forEach(k=>b[k]=arrondirVentilationBudgetSoft_(b[k]));
  });
  return {version:OPERATIONS_VENTILATION_VERSION,referentiel:ref,buckets,stats};
}

function construireReferentielCategoriesBudgetSoft_(categories) {
  const out = {};
  (categories || []).forEach(c => { const nom=String(c.nom||'').trim(); if(!nom)return; out[nom]={type:String(c.type||'').trim().toLowerCase()||'inconnu',famille:String(c.famille_analytique||'').trim()||nom,actif:String(c.actif).toLowerCase()!=='false'}; });
  return out;
}
function creerBucketVentilationBudgetSoft_(){return{operations:0,nonCbParCategorie:{},cbParCategorie:{},revenusReels:{},orphelines:{},nonCbTotal:0,cbTotal:0,revenusReelsTotal:0,tresorerieNette:0,tresoreriePositive:0,tresorerieNegative:0,chargesFixesReelles:0,nombreChargesFixesReelles:0,santeNonCb:0,santeCb:0,santeRemboursements:0,santeNette:0};}

/**
 * Un même achat peut exister en ligne FLOW provisoire puis PDF définitive.
 * La clé métier utilise les champs structurés de cle_rapprochement lorsqu'ils sont
 * présents (date d'achat, cents, marchand, carte), puis les colonnes dédiées.
 * La ligne définitive gagne ; sa catégorie devient donc la catégorie autoritaire.
 */
function dedoublonnerOperationsCartesLegacyVentilationBudgetSoft_(operations) {
  const groupes={},horsCb=[];
  (operations||[]).forEach((o,index)=>{
    const m=Number(o.montant||0); if(!estCarteStructureeBudgetSoft_(o,m)){horsCb.push({o,index});return;}
    const meta=metaCleRapprochementBudgetSoft_(o),d=dateAchatMetierBudgetSoft_(o);
    const date=d?Utilities.formatDate(d,Session.getScriptTimeZone(),'yyyy-MM-dd'):'';
    const carte=(meta.carte||String(o.carte_fin||'')).replace(/\D/g,'').slice(-4);
    const cents=meta.cents||String(Math.round(Math.abs(m)*100));
    const marchand=normaliserTexteVentilationBudgetSoft_(meta.marchand||o.marchand_normalise||o.libelle||o.libelle_bancaire||'');
    const cle=[date,carte,cents,marchand].join('|');
    (groupes[cle]||(groupes[cle]=[])).push({o,index});
  });
  const gardees=horsCb.slice();
  Object.keys(groupes).forEach(cle=>{const rows=groupes[cle];rows.sort((a,b)=>scoreStatutBancaireVentilationBudgetSoft_(b.o)-scoreStatutBancaireVentilationBudgetSoft_(a.o)||b.index-a.index);gardees.push(rows[0]);});
  gardees.sort((a,b)=>a.index-b.index);return gardees.map(x=>x.o);
}
function scoreStatutBancaireVentilationBudgetSoft_(o){const s=normaliserTexteVentilationBudgetSoft_(o&&o.statut_bancaire);if(s==='definitif')return 3;if(s==='provisoire')return 1;return 2;}
function metaCleRapprochementBudgetSoft_(o){
  const s=String(o&&o.cle_rapprochement||''),p=s.split('|');
  if(p.length>=7&&/^\d{4}-\d{2}-\d{2}$/.test(p[3]||''))return{dateAchat:p[3],cents:String(p[4]||''),marchand:String(p[5]||''),carte:String(p[6]||'')};
  return{dateAchat:'',cents:'',marchand:'',carte:''};
}
function dateAchatMetierBudgetSoft_(o){const m=metaCleRapprochementBudgetSoft_(o);return dateValideVentilationBudgetSoft_(m.dateAchat)||dateValideVentilationBudgetSoft_(o&&o.date_achat);}
function carteMetierBudgetSoft_(o){const m=metaCleRapprochementBudgetSoft_(o);return String(m.carte||o&&o.carte_fin||'').trim();}
function estCarteStructureeBudgetSoft_(o,montant){if(Number(montant)>=0)return false;return !!dateAchatMetierBudgetSoft_(o)&&!!carteMetierBudgetSoft_(o);}
function dateImputationCarteCerbereBudgetSoft_(o,pilotable){
  if(pilotable===true){
    const achat=dateAchatMetierBudgetSoft_(o);
    if(achat)return achat;
  }
  return dateOperationCouranteBudgetSoft_(o);
}
function dateOperationCouranteBudgetSoft_(o){return dateValideVentilationBudgetSoft_(o&&o.date_comptable)||dateValideVentilationBudgetSoft_(o&&o.date);}
function dateValideVentilationBudgetSoft_(v){if(!v)return null;const d=v instanceof Date?new Date(v.getTime()):new Date(v);return isNaN(d.getTime())?null:d;}
function indicePeriodeVentilationBudgetSoft_(date,periodes){const d=dateValideVentilationBudgetSoft_(date);if(!d)return-1;const t=new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime();for(let i=0;i<(periodes||[]).length;i++){const p=periodes[i].periode||periodes[i],a=dateValideVentilationBudgetSoft_(p.debut),z=dateValideVentilationBudgetSoft_(p.fin);if(!a||!z)continue;const ta=new Date(a.getFullYear(),a.getMonth(),a.getDate()).getTime(),tz=new Date(z.getFullYear(),z.getMonth(),z.getDate()).getTime();if(t>=ta&&t<=tz)return i;}return-1;}
function sommeObjetVentilationBudgetSoft_(o){return arrondirVentilationBudgetSoft_(Object.keys(o||{}).reduce((s,k)=>s+Math.max(0,Number(o[k]||0)),0));}
function arrondirVentilationBudgetSoft_(n){return Math.round(Number(n||0)*100)/100;}
function normaliserTexteVentilationBudgetSoft_(v){return String(v||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').replace(/\s+/g,' ').trim();}


/**
 * Garde pure de non-régression de la doctrine CB double rôle.
 * Aucune lecture/écriture de feuille : uniquement des fixtures synthétiques.
 */
function auditerDoctrineImputationCbPilotableBudgetSoft20260921(){
  const periodes=[
    {periode:{debut:'2026-08-28',fin:'2026-09-27'}},
    {periode:{debut:'2026-09-28',fin:'2026-10-27'}}
  ];
  const categories=[
    {nom:'Restaurants',type:'depense',actif:true},
    {nom:'Télécom / Internet / TV',type:'depense',actif:true}
  ];
  const pilotables=new Set(['Restaurants']);
  const base={montant:-10,date_achat:'2026-09-17',date_comptable:'2026-09-30',carte_fin:'8938',source_bancaire:'flux'};
  const ops=[
    Object.assign({id:'pilotable',categorie:'Restaurants',libelle:'Achat restaurant'},base),
    Object.assign({id:'orpheline',categorie:'Non classée',libelle:'Achat non classé'},base),
    Object.assign({id:'cf',categorie:'Télécom / Internet / TV',libelle:'Abonnement CB',charge_fixe_id:'cf-1'},base)
  ];
  const r=construireVentilationOperationsBudgetSoft_(ops,categories,periodes,pilotables),b0=r.buckets[0]||{},b1=r.buckets[1]||{};
  const pilotableC1=Number(b0.cbParCategorie&&b0.cbParCategorie.Restaurants||0);
  const pilotableC2=Number(b1.cbParCategorie&&b1.cbParCategorie.Restaurants||0);
  const orphelineC1=Number(b0.cbParCategorie&&b0.cbParCategorie.Divers||0);
  const orphelineC2=Number(b1.cbParCategorie&&b1.cbParCategorie.Divers||0);
  const cfC1=Number(b0.nombreChargesFixesReelles||0),cfC2=Number(b1.nombreChargesFixesReelles||0);
  const controles=[
    {code:'CB_PILOTABLE_DATE_ACHAT_C1',ok:Math.abs(pilotableC1-10)<.001&&Math.abs(pilotableC2)<.001,detail:{c1:pilotableC1,c2:pilotableC2}},
    {code:'CB_SANS_CATEGORIE_DIVERS_DATE_ACHAT_C1',ok:Math.abs(orphelineC1-10)<.001&&Math.abs(orphelineC2)<.001,detail:{c1:orphelineC1,c2:orphelineC2}},
    {code:'CF_CB_DATE_BANQUE_C2',ok:cfC1===0&&cfC2===1,detail:{c1:cfC1,c2:cfC2}}
  ];
  return{ok:controles.every(x=>x.ok),version:'2026-12-21.1',lectureSeule:true,fixtures:true,controles};
}
