const CREDIT_AMORTIZATION_CATCHUP_20260915_VERSION='2026-12-20.1';

function dateFrRattrapageCredit20260915_(s){
  const m=String(s||'').match(/\b(\d{1,2})\/(\d{1,2})\/(20\d{2})\b/);if(!m)return null;
  const d=new Date(Number(m[3]),Number(m[2])-1,Number(m[1]),12);return isNaN(d)?null:d;
}

function dateIsoRattrapageCredit20260915_(s){
  const m=String(s||'').match(/^(20\d{2})-(\d{2})-(\d{2})$/);if(!m)return null;
  const d=new Date(Number(m[1]),Number(m[2])-1,Number(m[3]),12);return isNaN(d)?null:d;
}

// Le remboursement de l'encours ne vaut pas résiliation d'une réserve.
function encoursRegroupeSolde20261220_(credit){
  if(!credit||credit.statut_documentaire!=='solde_regroupement_confirme')return false;
  return ['capital_restant','mensualite','echeances_restantes'].every(k=>{
    const v=credit[k];
    return v===0||(typeof v==='string'&&/^0+(?:[.,]0+)?$/.test(v.trim()));
  });
}

function referenceContractuelleCreditRattrapage20260915_(credit){
  // Une référence plus récente, importée et contrôlée, prime sur les anciens
  // relevés 2026-08/09. Le journal ne doit soustraire que les opérations
  // effectivement appliquées APRES cette nouvelle date.
  // Les cellules de date à minuit sont sérialisées en UTC la veille à Paris.
  const brute=credit&&credit.date_reference_documentaire;
  const instant=brute instanceof Date?brute:/^\d{4}-\d{2}-\d{2}T/.test(String(brute))?new Date(brute):null;
  const dateDoc=instant&&!isNaN(instant)?Utilities.formatDate(instant,Session.getScriptTimeZone(),'yyyy-MM-dd'):String(brute||'').slice(0,10);
  const sourceDoc=String(credit&&credit.source_reference_documentaire||'');
  const capitalDoc=Number(credit&&credit.capital_reference_documentaire);
  // Échéancier rectificatif après remboursement partiel, hors renouvelables.
  if(credit && credit.statut_documentaire==='documente' &&
     credit.type_credit==='amortissable' && /échéancier/i.test(sourceDoc) &&
     /^20\d{2}-\d{2}-\d{2}$/.test(dateDoc) && credit.capital_reference_documentaire!=='' &&
     credit.capital_reference_documentaire!=null && Number.isFinite(capitalDoc) && capitalDoc>=0){
    const jour=dateIsoRattrapageCredit20260915_(dateDoc);
    if(jour && jour<=new Date() && Utilities.formatDate(jour,Session.getScriptTimeZone(),'yyyy-MM-dd')===dateDoc)
      return {date:jour,capital:capitalDoc,source:sourceDoc};
  }
  // Le capital constaté prime sur les commentaires historiques. Les
  // ventilations ultérieures restent simulées sans échéancier officiel.
  if(credit&&credit.statut_documentaire==='solde_confirme_echeancier_simule'&&
     /^espace_client_capital_confirme_\d{8}$/.test(sourceDoc)&&
     sourceDoc.endsWith(dateDoc.replace(/-/g,''))&&Number.isFinite(capitalDoc)&&capitalDoc>0){
    const jour=dateIsoRattrapageCredit20260915_(dateDoc);
    if(jour&&Utilities.formatDate(jour,Session.getScriptTimeZone(),'yyyy-MM-dd')===dateDoc)
      return {date:jour,capital:capitalDoc,source:sourceDoc};
  }
  if(sourceDoc==='import_doc_20261104'&&/^20\d{2}-\d{2}-\d{2}$/.test(dateDoc)&&Number.isFinite(capitalDoc)&&capitalDoc>=0){
    return {date:dateIsoRattrapageCredit20260915_(dateDoc),capital:capitalDoc,source:sourceDoc};
  }
  if(typeof estCreditCasdenEcheancier20260915_==='function'&&estCreditCasdenEcheancier20260915_(credit))return{date:dateIsoRattrapageCredit20260915_('2026-08-04'),capital:40562.30,source:'echeancier_exact_CASDEN'};
  if(typeof estCreditAccessio20260915_==='function'&&estCreditAccessio20260915_(credit))return{date:dateIsoRattrapageCredit20260915_('2026-08-21'),capital:800.00,source:'releve_exact_ACCESSIO'};
  if(typeof referenceSiteCofidis20260915_==='function'){const c=referenceSiteCofidis20260915_(credit);if(c)return{date:dateIsoRattrapageCredit20260915_(c.date),capital:Number(c.capital),source:c.source};}
  if(typeof referenceReleveCarrefourPass20260915_==='function'){const c=referenceReleveCarrefourPass20260915_(credit);if(c)return{date:dateIsoRattrapageCredit20260915_(c.date),capital:Number(c.capital),source:c.source};}
  if(typeof referenceReleveFloa20260916_==='function'){const c=referenceReleveFloa20260916_(credit);if(c)return{date:dateIsoRattrapageCredit20260915_(c.date),capital:Number(c.capital),source:c.source};}
  if(typeof referenceReleveOney20260916_==='function'){const c=referenceReleveOney20260916_(credit);if(c)return{date:dateIsoRattrapageCredit20260915_(c.date),capital:Number(c.capital),source:c.source};}
  return null;
}

function dateReferenceCreditRattrapage20260915_(credit){
  const contractuelle=referenceContractuelleCreditRattrapage20260915_(credit);if(contractuelle&&contractuelle.date)return contractuelle.date;
  const t=String(credit&&credit.commentaire||'');
  const motifs=[/capital\s+restant\s+d[uû].{0,40}apr[eè]s\s+l['’]?[ée]ch[ée]ance\s+du\s+(\d{1,2}\/\d{1,2}\/20\d{2})/i,/relev[ée].{0,24}arr[êe]t[ée]\s+au\s+(\d{1,2}\/\d{1,2}\/20\d{2})/i,/situation\s+communiqu[ée]e\s+le\s+(\d{1,2}\/\d{1,2}\/20\d{2})/i,/encours\s+utilis[ée]\s+au\s+(\d{1,2}\/\d{1,2}\/20\d{2})/i,/au\s+(\d{1,2}\/\d{1,2}\/20\d{2})/i];
  for(const r of motifs){const m=t.match(r);if(m){const d=dateFrRattrapageCredit20260915_(m[1]);if(d)return d;}}return null;
}

function capitalReferenceCreditRattrapage20260915_(credit){
  const contractuelle=referenceContractuelleCreditRattrapage20260915_(credit);if(contractuelle&&contractuelle.capital!=null)return contractuelle.capital;
  const t=String(credit&&credit.commentaire||'');
  const motifs=[/capital\s+restant\s+d[uû][^:;]{0,80}:\s*([\d\s]+(?:[,.]\d+)?)\s*€/i,/encours\s+utilis[ée][^:;]{0,80}:\s*([\d\s]+(?:[,.]\d+)?)\s*€/i,/encours\s+restant\s+d[uû][^:;]{0,80}:\s*([\d\s]+(?:[,.]\d+)?)\s*€/i];
  for(const r of motifs){const m=t.match(r);if(m)return Math.round(nombreCreditAmort20260915_(m[1])*100)/100;}return null;
}

function sourceReferenceCreditRattrapage20260915_(credit){const c=referenceContractuelleCreditRattrapage20260915_(credit);return c?c.source:'commentaire_credit';}
function sourceReferenceResynchronisableCredit20260915_(source){return ['site_COFIDIS_2026-09-15','releve_exact_CARREFOUR_PASS','releve_exact_CARREFOUR_PASS_2026-08-20','releve_exact_FLOA_2026-08-24','releve_exact_ONEY_2026-08-25'].includes(String(source||''));}

function datesSuspenduesCreditRattrapage20260915_(credit){
  const t=String(credit&&credit.commentaire||''),dates=[];
  const segments=t.split(/[.;]/).filter(s=>/suspend|report/i.test(s));
  segments.forEach(s=>{const re=/(\d{1,2}\/\d{1,2}\/20\d{2})/g;let m;while((m=re.exec(s))){const d=dateFrRattrapageCredit20260915_(m[1]);if(d)dates.push(d);}});
  return dates;
}
function operationSurDateSuspendueCreditRattrapage20260915_(credit,date){return datesSuspenduesCreditRattrapage20260915_(credit).some(d=>d.getFullYear()===date.getFullYear()&&d.getMonth()===date.getMonth()&&d.getDate()===date.getDate());}
function montantCompatibleEcheanceCreditRattrapage20260915_(credit,operation){
  const mens=Math.abs(Number(credit&&credit.mensualite||0)),montant=Math.abs(Number(operation&&operation.montant||0));if(!mens||!montant)return true;
  const tolerance=Math.max(10,mens*.15);return Math.abs(montant-mens)<=tolerance;
}
function methodeDocumenteeRattrapage20260915_(methode){return /^(echeancier_exact_|echeancier_officiel_prive_20261104$|releve_exact_|ventilation_explicite_commentaire_datee|contrat_COFIDIS_)/.test(String(methode||''));}

function journalAppliqueDepuisReferenceCredit20260916_(creditId,refDate){
  if(!refDate||typeof lireJournalAmortissementsCredits20260915_!=='function')return[];
  return (lireJournalAmortissementsCredits20260915_()||[]).filter(x=>{
    if(String(x.credit_id||'')!==String(creditId||'')||String(x.statut||'')!=='applique')return false;
    if(String(x.operation_id||'').indexOf('SOURCE|')===0)return false;
    const d=new Date(x.date_operation||0);return !isNaN(d)&&d>refDate;
  }).sort((a,b)=>new Date(a.date_operation)-new Date(b.date_operation));
}

function capitalReferenceApresJournalCredit20260916_(creditId,refDate,refCapital){
  if(refCapital==null)return{capital:null,operations:[]};
  const ops=journalAppliqueDepuisReferenceCredit20260916_(creditId,refDate),capital=Math.round((Number(refCapital)-ops.reduce((s,x)=>s+Number(x.part_capital||0),0))*100)/100;
  return{capital,operations:ops};
}

function rapprochementsCreditsValidesRattrapage20260915_(){
  const ops=lireTable_('Operations'),opsParId=new Map(ops.map(o=>[String(o.id||''),o])),charges=lireTable_('Charges_fixes'),chargesParId=new Map(charges.map(c=>[String(c.id||''),c]));
  const journal=typeof lireJournalAmortissementsCredits20260915_==='function'?lireJournalAmortissementsCredits20260915_():[],deja=new Set(journal.filter(x=>String(x.statut)==='applique').map(x=>String(x.operation_id||''))),vus=new Set(),out=[];
  const pousser=(chargeId,operationId,source)=>{const cid=String(chargeId||''),oid=String(operationId||'');if(!cid||!oid||vus.has(oid)||deja.has(oid))return;const charge=chargesParId.get(cid),operation=opsParId.get(oid);if(!charge||!operation)return;const d=new Date(operation.date_comptable||operation.date||operation.date_operation||0);if(isNaN(d))return;vus.add(oid);out.push({charge,operation,date:d,source});};
  if(typeof lireRapprochementsChargesFixes==='function')(lireRapprochementsChargesFixes()||[]).filter(r=>['validé','valide'].includes(String(r.statut||'').toLowerCase())).forEach(r=>pousser(r.charge_fixe_id,r.operation_id,'Rapprochements_charges_fixes'));
  ops.forEach(o=>{const cid=String(o.charge_fixe_id||'').trim();if(cid)pousser(cid,o.id,'Operations.charge_fixe_id');});return out.sort((a,b)=>a.date-b.date);
}

function calculerAmortissementRattrapage20260916_(credit,operation){
  const exactOney=typeof ventilationReleveOney20260916_==='function'?ventilationReleveOney20260916_(credit,operation):null;
  if(exactOney){const capital=Math.max(0,Number(credit&&credit.capital_restant||0)),partCapital=Math.min(capital,Math.max(0,Number(exactOney.partCapital||0)));return{montant:arrCreditAmort20260915_(Math.abs(Number(operation&&operation.montant||0))),partCapital:arrCreditAmort20260915_(partCapital),partInterets:arrCreditAmort20260915_(exactOney.partInterets),partAssurance:arrCreditAmort20260915_(exactOney.partAssurance),partFrais:0,capitalAvant:arrCreditAmort20260915_(capital),capitalApres:arrCreditAmort20260915_(capital-partCapital),capitalApresTheorique:arrCreditAmort20260915_(exactOney.capitalApresTheorique),methode:exactOney.methode};}
  const exactFloa=typeof ventilationReleveFloa20260916_==='function'?ventilationReleveFloa20260916_(credit,operation):null;
  if(exactFloa){const capital=Math.max(0,Number(credit&&credit.capital_restant||0)),partCapital=Math.min(capital,Math.max(0,Number(exactFloa.partCapital||0)));return{montant:arrCreditAmort20260915_(Math.abs(Number(operation&&operation.montant||0))),partCapital:arrCreditAmort20260915_(partCapital),partInterets:arrCreditAmort20260915_(exactFloa.partInterets),partAssurance:arrCreditAmort20260915_(exactFloa.partAssurance),partFrais:arrCreditAmort20260915_(exactFloa.partFrais),capitalAvant:arrCreditAmort20260915_(capital),capitalApres:arrCreditAmort20260915_(capital-partCapital),capitalApresTheorique:arrCreditAmort20260915_(exactFloa.capitalApresTheorique),methode:exactFloa.methode};}
  return calculerAmortissementCredit20260915_(credit,operation);
}

/**
 * Des charges historiques Cofidis peuvent pointer vers le pret amortissable
 * alors que le flux de 33,60 EUR appartient a Accessio (et inversement).
 * On utilise d'abord le montant de l'operation bancaire, uniquement lorsque
 * la famille Cofidis est identifiee et que le montant designe un seul pret.
 * Aucun fallback montant seul entre creanciers differents.
 */
function trouverCreditRattrapageCofidis20261012_(rapprochement,credits){
  const charge=rapprochement&&rapprochement.charge||{};
  const operation=rapprochement&&rapprochement.operation||{};
  const txt=texteCreditAmort20260915_([charge.libelle,charge.libelle_bancaire,charge.commentaire,
    operation.libelle,operation.libelle_bancaire].join(' '));
  if(!txt.includes('COFIDIS')&&!txt.includes('ACCESSIO'))return trouverCreditPourChargeFixe20260915_(charge,credits);
  const montant=Math.abs(Number(operation.montant||0));
  const famille=(credits||[]).filter(c=>/COFIDIS|ACCESSIO/.test(texteCreditAmort20260915_(c.nom)));
  const compatibles=famille.filter(c=>Math.abs(Math.abs(Number(c.mensualite||0))-montant)<=.02);
  if(compatibles.length===1)return{ok:true,credit:compatibles[0],score:110,source:'operation_cofidis_montant_unique'};
  // Ambiguite : ne jamais forcer une attribution sur une simple ressemblance.
  if(compatibles.length>1)return{ok:false,raison:'cofidis_montant_ambigu',candidats:compatibles.map(c=>({id:c.id,nom:c.nom}))};
  // Si le montant ne correspond a AUCUN pret Cofidis, interdire l'attribution
  // issue de la seule marque du libelle (risque de capital indu).
  return{ok:false,raison:'cofidis_montant_sans_credit_compatible',candidats:[]};
}

function simulerRattrapageAmortissementsCredits20260915(){
  verifierInitialisation_();
  const credits=typeof lireCreditsEtendusV2_==='function'?lireCreditsEtendusV2_():[],rappros=rapprochementsCreditsValidesRattrapage20260915_(),lignes=[];
  const dateReferenceExecution=Utilities.formatDate(new Date(),Session.getScriptTimeZone(),'yyyy-MM-dd');
  credits.forEach(credit=>{
    if(encoursRegroupeSolde20261220_(credit)){
      lignes.push({credit_id:String(credit.id||''),credit:String(credit.nom||''),capital_actuel:0,
        date_reference:'',capital_reference:0,capital_reference_apres_journal:0,
        operations_journalisees_depuis_reference:0,source_reference:credit.statut_documentaire,
        confiance:'haute',raison:'encours_rembourse_par_regroupement',resynchronisation_source:false,
        ajustement_direct_source:0,operations_a_rattraper:0,operations_documentees:0,
        operations_estimees:0,operations_exclues:0,capital_a_deduire:0,capital_documente_a_deduire:0,
        capital_simule_apres:0,variation_nette_capital:0,application_automatique_autorisable:false,
        operations:[],exclues:[]});
      return;
    }
    const refDate=dateReferenceCreditRattrapage20260915_(credit),refCapital=capitalReferenceCreditRattrapage20260915_(credit),sourceReference=sourceReferenceCreditRattrapage20260915_(credit),capitalActuel=Math.round(Math.max(0,Number(credit.capital_restant||0))*100)/100,refApresJournal=capitalReferenceApresJournalCredit20260916_(credit.id,refDate,refCapital),capitalReferenceEffectif=refApresJournal.capital;
    let confiance='insuffisante',raison='date_reference_absente',resynchronisationSource=false,ajustementDirectSource=0;
    if(refDate){
      if(refCapital==null){confiance='moyenne';raison='date_reference_trouvee_sans_capital_reference_dans_commentaire';}
      else if(Math.abs(Number(capitalReferenceEffectif)-capitalActuel)<=.01){confiance='haute';raison=refApresJournal.operations.length?'reference_documentaire_plus_journal_concordante':(sourceReference==='commentaire_credit'?'date_et_capital_reference_concordent_avec_capital_actuel':'reference_documentaire_exacte_concordante');}
      else if(sourceReferenceResynchronisableCredit20260915_(sourceReference)){confiance='haute';raison='reference_documentaire_plus_recente_a_resynchroniser';resynchronisationSource=true;ajustementDirectSource=Math.round((capitalActuel-Number(capitalReferenceEffectif))*100)/100;}
      else{confiance='conflit';raison='capital_actuel_differe_du_capital_reference';}
    }
    const virtuel=Object.assign({},credit),operations=[],exclues=[];
    if(confiance==='haute'&&capitalReferenceEffectif!=null)virtuel.capital_restant=capitalReferenceEffectif;
    const candidates=rappros.filter(r=>{const liaison=trouverCreditRattrapageCofidis20261012_(r,credits);return liaison.ok&&String(liaison.credit.id)===String(credit.id)&&refDate&&r.date>refDate;});
    candidates.forEach(r=>{
      // Une opération importée dans le futur ne représente pas un capital déjà amorti.
      // Comparaison en date civile du script, indépendamment du fuseau UTC du flux.
      const jourOperation=Utilities.formatDate(r.date,Session.getScriptTimeZone(),'yyyy-MM-dd');
      if(jourOperation>dateReferenceExecution){exclues.push({operation_id:String(r.operation.id||''),date:r.date.toISOString(),montant:Math.abs(Number(r.operation.montant||0)),raison:'operation_bancaire_future_non_debitee'});return;}
      // Une suspension contractuelle ne suffit pas a nier un debit bancaire
      // reellement comptabilise et rapproche. La majoration au-dela de la
      // mensualite de reference est traitee comme frais, jamais capital.
      const dateReportee=operationSurDateSuspendueCreditRattrapage20260915_(credit,r.date);
      if(!montantCompatibleEcheanceCreditRattrapage20260915_(credit,r.operation)){exclues.push({operation_id:String(r.operation.id||''),date:r.date.toISOString(),montant:Math.abs(Number(r.operation.montant||0)),raison:'montant_incompatible_avec_mensualite'});return;}
      const avant=Math.round(Math.max(0,Number(virtuel.capital_restant||0))*100)/100,brut=Math.abs(Number(r.operation.montant||0)),mensReference=Math.abs(Number(credit.mensualite||0)),majoration=dateReportee&&mensReference>0?Math.max(0,brut-mensReference):0,operationAmort=majoration?Object.assign({},r.operation,{montant:-mensReference}):r.operation,calc=calculerAmortissementRattrapage20260916_(virtuel,operationAmort),documentee=methodeDocumenteeRattrapage20260915_(calc.methode);virtuel.capital_restant=calc.capitalApres;
      operations.push({montant_bancaire_brut:brut,majoration_hors_capital:Math.round(majoration*100)/100,operation_reportee_mais_prelevee:dateReportee,operation_id:String(r.operation.id||''),charge_fixe_id:String(r.charge.id||''),date:r.date.toISOString(),montant:calc.montant,capital_avant:avant,part_capital:calc.partCapital,part_interets:calc.partInterets,part_assurance:calc.partAssurance,part_frais:Number(calc.partFrais||0),capital_apres:calc.capitalApres,methode:calc.methode,ventilation_documentee:documentee,source_rapprochement:r.source});
    });
    const operationsDocumentees=operations.filter(x=>x.ventilation_documentee),operationsEstimees=operations.filter(x=>!x.ventilation_documentee),capitalDocumente=Math.round(operationsDocumentees.reduce((s,x)=>s+Number(x.part_capital||0),0)*100)/100;
    if(credit.statut_documentaire==='solde_confirme_echeancier_simule'&&operationsEstimees.length&&confiance==='haute'){
      confiance='moyenne';
      raison='capital_confirme_ventilation_estimee';
    }
    const applicationAutorisee=confiance==='haute'&&exclues.length===0&&operationsEstimees.length===0;
    const capitalOperations=Math.round(operations.reduce((s,x)=>s+Number(x.part_capital||0),0)*100)/100,capitalSimule=Math.round(Number(virtuel.capital_restant||0)*100)/100,variationNette=Math.round((capitalSimule-capitalActuel)*100)/100;
    lignes.push({credit_id:String(credit.id||''),credit:String(credit.nom||''),capital_actuel:capitalActuel,date_reference:refDate?Utilities.formatDate(refDate,Session.getScriptTimeZone(),'yyyy-MM-dd'):'',capital_reference:refCapital,capital_reference_apres_journal:capitalReferenceEffectif,operations_journalisees_depuis_reference:refApresJournal.operations.length,source_reference:sourceReference,confiance,raison,resynchronisation_source:resynchronisationSource,ajustement_direct_source:ajustementDirectSource,operations_a_rattraper:operations.length,operations_documentees:operationsDocumentees.length,operations_estimees:operationsEstimees.length,operations_exclues:exclues.length,capital_a_deduire:capitalOperations,capital_documente_a_deduire:capitalDocumente,capital_simule_apres:capitalSimule,variation_nette_capital:variationNette,application_automatique_autorisable:applicationAutorisee,operations,exclues});
  });
  const autorisables=lignes.filter(x=>x.application_automatique_autorisable),out={ok:true,version:CREDIT_AMORTIZATION_CATCHUP_20260915_VERSION,lecture_seule:true,nombre_credits:lignes.length,nombre_operations:lignes.reduce((s,x)=>s+x.operations_a_rattraper,0),nombre_operations_documentees:lignes.reduce((s,x)=>s+x.operations_documentees,0),nombre_operations_estimees:lignes.reduce((s,x)=>s+x.operations_estimees,0),nombre_operations_exclues:lignes.reduce((s,x)=>s+x.operations_exclues,0),capital_total_a_deduire:Math.round(lignes.reduce((s,x)=>s+x.capital_a_deduire+Math.max(0,Number(x.ajustement_direct_source||0)),0)*100)/100,capital_total_documente:Math.round(lignes.reduce((s,x)=>s+x.capital_documente_a_deduire+Math.max(0,Number(x.ajustement_direct_source||0)),0)*100)/100,capital_total_autorisable:Math.round(autorisables.reduce((s,x)=>s+x.capital_a_deduire+Math.max(0,Number(x.ajustement_direct_source||0)),0)*100)/100,variation_nette_capital_autorisable:Math.round(autorisables.reduce((s,x)=>s+Number(x.variation_nette_capital||0),0)*100)/100,credits:lignes};
  console.log('[SIMULATION RATTRAPAGE AMORTISSEMENTS CREDITS 20260915] '+JSON.stringify(out));return out;
}