/**
 * Remboursements mensuels constates : exclusivement operations bancaires
 * passees, rapprochees aux credits ou aux dettes hors credit.
 * Les flux ne sont jamais deduits a nouveau du capital estime.
 */
function chargerHistoriqueRemboursementsCredits20261014(){
  verifierInitialisation_();
  const today=new Date(),zone=Session.getScriptTimeZone();
  const aujourdhui=Utilities.formatDate(today,zone,'yyyy-MM-dd');
  const arr=n=>Math.round(Number(n||0)*100)/100;
  // Inclure les échéances déjà amorties et les anciens prêts soldés.
  const charges=new Map(lireTable_('Charges_fixes').map(c=>[String(c.id),c]));
  const liens=new Map(lireRapprochementsChargesFixes().filter(r=>/^valid[ée]$/i.test(r.statut)).map(r=>[String(r.operation_id),String(r.charge_fixe_id)]));
  const montantParMois={};
  const compter=(op,category)=>{
    const d=new Date(op&&((op.date_comptable||op.date)||op.date_operation)||0);
    if(isNaN(d))return;
    const date=Utilities.formatDate(d,zone,'yyyy-MM-dd');
    if(date>aujourdhui)return;
    const mois=date.slice(0,7);
    const montant=Number(op.montant||0);
    if(!Number.isFinite(montant)||montant>=0)return;
    if(!montantParMois[mois])montantParMois[mois]={credits:0,dettes:0,assurances:0};
    montantParMois[mois][category]+=Math.abs(montant);
  };
  const idsComptes=new Set();
  const ops=lireTable_('Operations'),parId=new Map(ops.map(o=>[String(o.id||''),o]));
  const dettes=typeof lireDettesV2_==='function'?lireDettesV2_():lireTable_('Dettes');
  dettes.forEach(d=>{
    const ids=typeof idsOperationsRapprocheesDetteV2_==='function'?idsOperationsRapprocheesDetteV2_(d):[];
    ids.forEach(id=>{
      if(idsComptes.has(id))return;
      const op=parId.get(String(id));
      if(!op)return;
      idsComptes.add(id);compter(op,'dettes');
    });
  });
  ops.forEach(op=>{
    const id=String(op.id||'');
    if(!id||idsComptes.has(id)||Number(op.montant)>=0)return;
    const origine=String(op.source_bancaire||'').toLowerCase();
    if(origine==='manuel'&&/\[RECURRENCE:/i.test(op.commentaire||''))return;
    const cf=charges.get(String(op.charge_fixe_id||liens.get(id)||''))||{};
    const nature=classeVersementCredit20261223_(op,cf);
    if(nature){idsComptes.add(id);compter(op,nature);}
  });
  const mois=[];
  for(let i=11;i>=0;i--){
    const d=new Date(today.getFullYear(),today.getMonth()-i,1,12);
    const key=Utilities.formatDate(d,zone,'yyyy-MM');
    const p=montantParMois[key]||{credits:0,dettes:0};
    mois.push({mois:key,credits:arr(p.credits),dettes:arr(p.dettes),assurances:arr(p.assurances),total:arr(p.credits+p.dettes+arr(p.assurances))});
  }
  return {ok:true,version:'2026-12-23.1',lectureSeule:true,reference:aujourdhui,mois,
    couverture:'débits identifiés, assurances liées comprises; les dettes marquees payees sans operation rapprochee sont absentes du graphique'};
}

function assuranceFinancement20261223_(charge){
  const nom=String(charge.libelle||'').trim();
  return /\bKOZOO\b|AVANSSUR\s*[-–—]\s*ASSURANCE B\b/i.test(nom)||
    (/^Crédits/i.test(charge.categorie||'')&&/SURAVENIR|ASSURANCE/i.test(nom));
}

function classeVersementCredit20261223_(op,charge){
  const lib=String(op.libelle||'').trim().toUpperCase();
  const credit=/^Crédits(?: revolving)?$/i.test(op.categorie||'');
  if(assuranceFinancement20261223_(charge)||/\bKOZOO\b/.test(lib)||(/SURAVENIR/.test(lib)&&credit))return 'assurances';
  if(/\bAMAZON\b|COMPTANT IMMEDIAT|ACHATS DIFF|^CB\b/.test(lib+' '+String(op.libelle_bancaire||'').toUpperCase()))return '';
  const preteur=/\b(CASDEN|CREATIS|COFIDIS|ONEY|FLOA|BNP PARIBAS PERSONAL FINANCE|CETELEM)\b/.test(lib);
  const pass=/CARREFOUR BANQUE/.test(lib)&&Number(charge.montant)>0&&Math.abs(Number(op.montant)+Number(charge.montant))<0.01;
  return (credit&&preteur||/^Crédits/i.test(charge.categorie||'')&&(preteur||pass))?'credits':'';
}
