const HELLOBANK_CLIPBOARD_V3='3.5';

function hb3Date_(s){
  const m=String(s||'').match(/(\d{2})\/(\d{2})\/(\d{4})/);if(!m)return'';
  return new Date(Number(m[3]),Number(m[2])-1,Number(m[1]),12,0,0,0);
}
function hb3Achat_(s){
  const m=String(s||'').match(/\b(?:CB\s+)?DU\s+(\d{2})(\d{2})(\d{2})\b/i);if(!m)return'';
  return new Date(2000+Number(m[3]),Number(m[2])-1,Number(m[1]),12,0,0,0);
}
function hb3Montant_(s){
  const m=String(s||'').replace(/\u00a0/g,' ').match(/([+\-−]?\s*\d[\d ]*,\d{2})\s*€/);if(!m)return NaN;
  let t=m[1].replace(/\s/g,'').replace('−','-').replace(',','.');return Number(t);
}
function hb3Ignorer_(s){return !s||/^cat[ée]gorie\s*libell[ée]\s*montant(?:\s*pointage)?$/i.test(s)||/^(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\b/i.test(s);}

function hb3CarteFin_(texte){
  const s=String(texte||'');
  const m=s.match(/\b(?:CARTE|CARD)\s+\d{0,8}[Xx*]{4,}(\d{4})\b/i)||s.match(/\b\d{0,8}[Xx*]{4,}(\d{4})\b/);
  return m?m[1]:'';
}
function hb3Contrepartie_(texte){
  const brut=String(texte||'').replace(/\s+/g,' ').trim();if(!brut)return'';
  let m;
  if(/^paiement\s+cb\b/i.test(brut)){
    let s=brut.replace(/^paiement\s+cb\s+du\s+\d{6}\s+/i,'');
    s=s.replace(/\s+carte\s+\d{0,8}[Xx*]{4,}\d{4}.*$/i,'').replace(/\s+(?:fra|irl|nld|esp|deu)\s+\d+[,.]\d{2}\s*eur.*$/i,'').trim();
    return normaliserTexteBanqueFiable_(s).slice(0,90);
  }
  m=brut.match(/^virement\s+instantane\s+emis\b.*?\/ben\s+(.+?)(?:\s+\/refdo\b|\s+\/refben\b|$)/i);
  if(m)return normaliserTexteBanqueFiable_(m[1]).slice(0,90);
  m=brut.match(/^virement(?:\s+instantane)?\s+recu\b.*?\/de\s+(.+?)(?:\s+\/ref\b|\s+\/motif\b|$)/i);
  if(m)return normaliserTexteBanqueFiable_(m[1]).slice(0,90);
  m=brut.match(/^virement\s+\/de\s+(.+?)(?:\s+\/motif\b|\s+\/ref\b|$)/i);
  if(m)return normaliserTexteBanqueFiable_(m[1]).slice(0,90);
  m=brut.match(/^prelevement\s+(.+?)(?:\s+ech\/|$)/i);
  if(m)return normaliserTexteBanqueFiable_(m[1]).slice(0,90);
  if(/^retrait\s+distributeur\b/i.test(brut)){
    m=brut.match(/\b(?:banque|bnp|credit|cr[eé]dit)\s+(.+?)(?:\s+\d{6,}|$)/i);
    return normaliserTexteBanqueFiable_(m?m[0]:'retrait distributeur').slice(0,90);
  }
  if(/^remise\s+cheques?\b/i.test(brut))return 'remise cheques';
  if(/^commissions?\b/i.test(brut))return normaliserTexteBanqueFiable_(brut.replace(/^commissions?\s+/i,'')).slice(0,90);
  const fallback=normaliserTexteBanqueFiable_(marchandBanque_(brut,brut)||'').slice(0,90);
  return fallback||normaliserTexteBanqueFiable_(brut).slice(0,90);
}
function hb3LibelleLisible_(texte,contrepartie){
  const brut=String(texte||'').trim(),cp=String(contrepartie||'').trim();
  const joli=cp?(typeof titreLibelle==='function'?titreLibelle(cp):cp):'';
  if(/^virement\s+instantane\s+emis\b/i.test(brut)&&joli)return 'Virement à '+joli;
  if(/^virement(?:\s+instantane)?\s+recu\b/i.test(brut)&&joli)return 'Virement reçu de '+joli;
  if(/^virement\s+\/de\b/i.test(brut)&&joli)return 'Virement reçu de '+joli;
  if(/^prelevement\b/i.test(brut)&&joli)return 'Prélèvement '+joli;
  if(/^retrait\s+distributeur\b/i.test(brut))return joli&&joli!=='Retrait Distributeur'?'Retrait '+joli:'Retrait distributeur';
  if(/^remise\s+cheques?\b/i.test(brut))return 'Remise de chèques';
  if(/^commissions?\b/i.test(brut)&&joli)return 'Commission '+joli;
  return joli||(typeof titreLibelle==='function'?titreLibelle(brut):brut);
}

function hb3Parser_(texte,compte){
  const lines=String(texte||'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean),out=[];let lib='';
  for(let i=0;i<lines.length;i++){
    const s=lines[i];if(hb3Ignorer_(s))continue;
    if(/^D[ée]bit[ée]e?\s+le\s+/i.test(s)||/^Cr[ée]dit[ée]e?\s+le\s+/i.test(s))continue;
    const amount=hb3Montant_(s);
    if(Number.isFinite(amount)){
      let debitLine='',j=i-1;while(j>=0&&hb3Ignorer_(lines[j]))j--;
      if(j>=0&&/^(D[ée]bit[ée]e?|Cr[ée]dit[ée]e?)\s+le\s+/i.test(lines[j])){debitLine=lines[j];j--;}
      while(j>=0&&hb3Ignorer_(lines[j]))j--;
      if(j>=0)lib=lines[j];
      const dc=hb3Date_(debitLine),da=hb3Achat_(lib)||'';
      if(!dc||!lib)continue;
      const signed=/^Cr[ée]dit/i.test(debitLine)?Math.abs(amount):-Math.abs(amount);
      const carte=hb3CarteFin_(lib),contrepartie=hb3Contrepartie_(lib),libelleLisible=hb3LibelleLisible_(lib,contrepartie);
      out.push({compte:String(compte||''),date:da||dc,date_achat:da,date_comptable:dc,libelle_bancaire:lib,libelle:libelleLisible,marchand_normalise:contrepartie,carte_fin:carte,montant:signed,type:signed<0?'depense':'revenu',source_bancaire:'flux',statut_bancaire:'provisoire'});
      lib='';continue;
    }
    lib=s;
  }
  return out;
}

function analyserCollerHelloBankEnrichiV34(texte,compte){
  const legacy=analyserCollerHelloBank(texte,compte),lignes=(legacy.lignes||[]).map(x=>{
    const brut=String(x.libelle||'').trim();
    const dc=String(x.date||'');
    const da=String(x.dateAchat||'')||isoJourBanque_(hb3Achat_(brut));
    const cp=hb3Contrepartie_(brut),carte=hb3CarteFin_(brut);
    const signed=String(x.type||'').toLowerCase()==='depense'?-Math.abs(Number(x.montant||0)):Math.abs(Number(x.montant||0));
    return {date:da||dc,date_comptable:dc,date_achat:da||'',libelle:hb3LibelleLisible_(brut,cp),libelle_bancaire:brut,marchand_normalise:cp,carte_fin:carte,montant:signed,type:signed<0?'depense':'revenu',compte:String(compte||''),source_bancaire:'flux',statut_bancaire:'provisoire'};
  });
  return {version:HELLOBANK_CLIPBOARD_V3,lignes:lignes,total:lignes.length,legacy:{total:legacy.total,importables:legacy.importables,doublons:legacy.doublons,avantReleve:legacy.avantReleve}};
}

function hbParserJourPur20260929_(texte,compte){
  const brut=String(texte||'').replace(/\u00a0/g,' ').replace(/\u202f/g,' ').replace(/\r\n?/g,'\n');
  const lignes=brut.split(/\n/).map(function(s){return String(s||'').trim();}).filter(Boolean);
  const mois={janvier:0,fevrier:1,'février':1,mars:2,avril:3,mai:4,juin:5,juillet:6,aout:7,'août':7,septembre:8,octobre:9,novembre:10,decembre:11,'décembre':11};
  const reJour=/^(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\s+(\d{1,2})\s+([A-Za-zÀ-ÿ]+)$/i;
  const reCreditee=/^Cr[ée]dit[ée]e?\s+le\s+(\d{2})\/(\d{2})\/(\d{4})$/i;
  const reDebitee=/^D[ée]bit[ée]e?\s+le\s+(\d{2})\/(\d{2})\/(\d{4})$/i;
  const reMontant=/^\*{0,2}([+−-])\s*([\d\s]+,\d{2})\s*(?:€|EUR)\*{0,2}$/i;
  const categoriesTexte=new Set(['Autres dépenses à catégoriser','À catégoriser']);
  const structure=new Set(['CatégorieLibelléMontantPointage','CatégorieLibelléMontant'].concat(Array.from(categoriesTexte)));
  const annee=new Date().getFullYear(),out=[];let dateCourante=null;
  const iso=function(d){return Utilities.formatDate(d,Session.getScriptTimeZone(),'yyyy-MM-dd');};
  const montant=function(m){const n=Number(String(m[2]).replace(/\s/g,'').replace(',','.'));return m[1]==='+'?n:-n;};
  function pousser(date,lib,mont,dateComptable,dateAchat){
    const brutLib=String(lib||'').trim();if(!brutLib)return;
    const dc=dateComptable||date,da=dateAchat||hb3Achat_(brutLib)||'';
    const signed=mont>=0?Math.abs(mont):-Math.abs(mont);
    const cp=hb3Contrepartie_(brutLib),carte=hb3CarteFin_(brutLib);
    out.push({
      compte:String(compte||''),
      date:da?iso(da):iso(date),
      date_achat:da?iso(da):'',
      date_comptable:iso(dc),
      libelle_bancaire:brutLib,
      libelle:hb3LibelleLisible_(brutLib,cp),
      marchand_normalise:cp,
      carte_fin:carte,
      montant:signed,
      type:signed<0?'depense':'revenu',
      source_bancaire:'flux',
      statut_bancaire:'provisoire'
    });
  }
  for(let i=0;i<lignes.length;i++){
    const l=lignes[i];let m=l.match(reJour);
    if(m){const idx=mois[String(m[2]).toLowerCase()];if(idx!==undefined)dateCourante=new Date(annee,idx,Number(m[1]),12);continue;}
    m=l.match(reCreditee);
    if(m){
      const d=new Date(Number(m[3]),Number(m[2])-1,Number(m[1]),12),am=i+1<lignes.length?lignes[i+1].match(reMontant):null;
      if(i>0&&am){pousser(d,lignes[i-1],montant(am),d,'');i++;}
      continue;
    }
    m=l.match(reDebitee);
    if(m){
      const d=new Date(Number(m[3]),Number(m[2])-1,Number(m[1]),12),am=i+1<lignes.length?lignes[i+1].match(reMontant):null;
      if(i>0&&am){pousser(d,lignes[i-1],montant(am),d,hb3Achat_(lignes[i-1])||'');i++;}
      continue;
    }
    if(structure.has(l))continue;
    if(dateCourante&&i+2<lignes.length&&categoriesTexte.has(lignes[i+1])){
      const am=lignes[i+2].match(reMontant);
      if(am){pousser(dateCourante,l,montant(am),dateCourante,'');i+=2;}
    }
  }
  return out;
}

/**
 * Copier-coller Hello bank! : tableau de paiements CB avec une date
 * comptable commune et catégories répétées. Parsing pur, sans accès au classeur.
 * Retour null si ce format n'est pas reconnu ; sinon aucun résultat partiel.
 */
function hbParserTableauCb20261220_(texte,compte,reference){
  const lignes=String(texte||'').replace(/\u00a0|\u202f/g,' ').replace(/\t+/g,'\n').replace(/\r\n?/g,'\n').split('\n').map(s=>s.trim()).filter(Boolean);
  const normaliser=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
  const jours=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
  const mois=['janvier','fevrier','mars','avril','mai','juin','juillet','aout','septembre','octobre','novembre','decembre'];
  const reJour=/^(dimanche|lundi|mardi|mercredi|jeudi|vendredi|samedi) (\d{1,2}) ([a-z]+)(?: (\d{4}))?$/;
  const reMontant=/^\*{0,2}([+−-])\s*(\d[\d ]*,\d{2})\s*(?:€|EUR)\*{0,2}$/i;
  const reCb=/^(?:CB\s+|(?:REMBOURST|REMBOURSEMENT|PAIEMENT)\s+CB\s+)/i;
  const reDebitCredit=/^(?:debitee?|creditee?) le \d{2}\/\d{2}\/\d{4}$/;
  function sautEntete(i){
    const l=normaliser(lignes[i]);
    if(/^categorielibellemontant(?:pointage)?$/.test(l.replace(/ /g,'')))return i+1;
    if(l==='categorie'&&normaliser(lignes[i+1])==='libelle'&&normaliser(lignes[i+2])==='montant'){
      return normaliser(lignes[i+3])==='pointage'?i+4:i+3;
    }
    return i;
  }
  if(!lignes.length||!reJour.test(normaliser(lignes[0]))||sautEntete(1)===1||!lignes.some(l=>reCb.test(l))||lignes.some(l=>reDebitCredit.test(normaliser(l))))return null;
  const dateRef=reference||new Date(),out=[];
  const iso=d=>Utilities.formatDate(d,Session.getScriptTimeZone(),'yyyy-MM-dd');
  const erreur=s=>({lignes:[],erreur:s});
  function dateValide(a,m,j){
    const d=new Date(a,m,j,12);
    return d.getFullYear()===a&&d.getMonth()===m&&d.getDate()===j?d:null;
  }
  function dateGroupe(m){
    const idx=mois.indexOf(m[3]),j=Number(m[2]),jour=jours.indexOf(m[1]);
    if(idx<0)return null;
    const annee=dateRef.getFullYear(),candidats=m[4]?[Number(m[4])]:[annee-1,annee,annee+1];
    const dates=candidats.map(a=>dateValide(a,idx,j)).filter(d=>d&&d.getDay()===jour&&(m[4]||Math.abs(d-dateRef)<=184*86400000));
    return dates.length===1?dates[0]:null;
  }
  function dateAchat(lib,dc){
    let m=lib.match(/\bdu\s+(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\s*$/i);
    if(m){
      let d=dateValide(m[3]?Number(m[3]):dc.getFullYear(),Number(m[2])-1,Number(m[1]));
      if(d&&d>dc&&!m[3])d=dateValide(dc.getFullYear()-1,Number(m[2])-1,Number(m[1]));
      if(!d||d>dc||(!m[3]&&dc-d>62*86400000))return null;
      return d;
    }
    m=lib.match(/\bdu\s+(\d{2})(\d{2})(\d{2})\b/i);
    if(m){
      const d=dateValide(2000+Number(m[3]),Number(m[2])-1,Number(m[1]));
      return d&&d<=dc?d:null;
    }
    return null;
  }
  let dc=null,bloc=[];
  for(let i=0;i<lignes.length;){
    const l=lignes[i],mJour=normaliser(l).match(reJour);
    if(mJour){
      if(bloc.length)return erreur('Bloc CB incomplet avant changement de date.');
      dc=dateGroupe(mJour);
      if(!dc)return erreur('Date comptable CB ambiguë ou invalide : '+l);
      i++;
      const suivant=sautEntete(i);
      if(suivant===i)return erreur('En-tête de tableau CB manquant.');
      i=suivant;
      continue;
    }
    const suivant=sautEntete(i);
    if(suivant!==i){
      if(bloc.length)return erreur('En-tête rencontré au milieu d’une opération CB.');
      i=suivant;continue;
    }
    const am=l.match(reMontant);
    if(!am){
      bloc.push(l);
      if(bloc.length>3)return erreur('Structure de ligne CB non reconnue.');
      i++;continue;
    }
    const labels=bloc.filter(x=>reCb.test(x));
    if(!dc||labels.length!==1||bloc.length>3)return erreur('Libellé CB manquant ou ambigu avant le montant.');
    const lib=labels[0],labelIndex=bloc.indexOf(lib);
    if(labelIndex>1||bloc.length-labelIndex-1>1)return erreur('Catégories CB ambiguës.');
    const da=dateAchat(lib,dc);
    if(!da)return erreur('Date d’achat CB manquante ou ambiguë : '+lib);
    const signed=Number(am[2].replace(/ /g,'').replace(',','.'))*(am[1]==='+'?1:-1);
    if(!Number.isFinite(signed)||signed===0)return erreur('Montant CB invalide.');
    const cp=hb3Contrepartie_(lib),carte=hb3CarteFin_(lib);
    out.push({compte:String(compte||''),date:iso(da),date_achat:iso(da),date_comptable:iso(dc),
      libelle_bancaire:lib,libelle:hb3LibelleLisible_(lib,cp),marchand_normalise:cp,carte_fin:carte,
      montant:signed,type:signed<0?'depense':'revenu',source_bancaire:'flux',statut_bancaire:'provisoire'});
    bloc=[];i++;
  }
  if(bloc.length||!out.length)return erreur('Dernière opération CB incomplète.');
  return {lignes:out,erreur:''};
}

// Relevé du compte : ignorer entièrement les soldes et les opérations à venir.
function hbEnregistrees20261220_(texte,compte,reference){
  const lignes=texte.split('\n').map(s=>s.trim()).filter(Boolean);
  const debut=lignes.findIndex(s=>/^enregistr[ée]es$/i.test(s));
  if(debut<0)return null;
  const rows=lignes.slice(debut+1);
  if(!/^(?:\?)?catégorieLibelléMontant/i.test(rows.slice(0,5).join('').replace(/\s/g,'')))return null;
  if(rows.some(s=>/^(?:débitée?|créditée?) le /i.test(s)))return null;
  const mois='janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre'.split(' ');
  const jours='dimanche lundi mardi mercredi jeudi vendredi samedi'.split(' ');
  const iso=d=>Utilities.formatDate(d,'Europe/Paris','yyyy-MM-dd');
  const today=iso(reference||new Date());
  let limite=today,date='',bloc=[],provisoires=0;
  const out=[];
  const erreur=()=>({lignes:[],erreur:'Bloc Enregistrées incomplet ou date incohérente. Vérifier le collage.'});
  for(const s of rows){
    if(/^(?:\?|catégorie|libellé|montant|pointage|catégorie\s*libellé\s*montant(?:\s*pointage)?|afficher plus d.opérations)$/i.test(s))continue;
    const j=s.match(/^(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\s+(\d{1,2})\s+([a-zéûôè]+)(?:\s+(\d{4}))?$/i);
    if(j){
      const m=mois.indexOf(normaliserTexteBanqueFiable_(j[3]));
      if(bloc.length||m<0)return erreur();
      const d=new Date(Number(j[4]||limite.slice(0,4)),m,Number(j[2]),12);
      if(!j[4]&&iso(d)>limite)d.setFullYear(d.getFullYear()-1);
      if(d.getMonth()!==m||jours[d.getDay()]!==j[1].toLowerCase()||iso(d)>limite)return erreur();
      date=limite=iso(d);continue;
    }
    const a=s.match(/^([+−-]?)\s*(\d+(?: \d{3})*,\d{2})\s*(?:€|EUR)$/i);
    if(!a){bloc.push(s);continue;}
    if(bloc.length===3&&bloc[0].toLowerCase()===bloc[2].toLowerCase())bloc.shift();
    if(bloc.length!==2||(!date&&!a[1])||bloc.some(x=>/^(solde|total|opérations à venir|carte débit différé)\b/i.test(x)))return erreur();
    const lib=bloc[0],cp=hb3Contrepartie_(lib),achat=hb3Achat_(lib);
    const v=Number(a[2].replace(/ /g,'').replace(',','.'))*(/[-−]/.test(a[1])?-1:1);
    if(!date)provisoires++;
    out.push({compte:String(compte||''),date:achat?iso(achat):date||today,date_comptable:date||today,
      date_achat:achat?iso(achat):'',libelle_bancaire:lib,libelle:hb3LibelleLisible_(lib,cp),
      marchand_normalise:cp,carte_fin:hb3CarteFin_(lib),montant:v,type:v<0?'depense':'revenu',
      source_bancaire:'flux',statut_bancaire:'provisoire',commentaire:date?'':'[HB_DATE_PROVISOIRE] Enregistrée sans date le '+today});
    bloc=[];
  }
  return bloc.length||!out.length?erreur():{lignes:out,provisoires};
}

function analyserCollerHelloBankRobuste20260929(texte,compte){
  const normalise=String(texte||'')
    .replace(/\u00a0/g,' ')
    .replace(/\u202f/g,' ')
    .replace(/\t+/g,'\n')
    .replace(/\r\n?/g,'\n');
  const diagnosticBase={
    caracteres:normalise.length,
    lignes:normalise.split('\n').filter(Boolean).length,
    contientDebitCredit:/D[ée]bit[ée]e?|Cr[ée]dit[ée]e?/i.test(normalise),
    contientMontant:/[+\-−]?\s*\d[\d ]*,\d{2}\s*(?:€|EUR)/i.test(normalise)
  };
  const compteCourant=hbEnregistrees20261220_(normalise,compte);
  if(compteCourant)return {version:'2026-12-20.2',parseur:compteCourant.erreur?'aucun':'enregistrees',
    lignes:compteCourant.lignes,total:compteCourant.lignes.length,
    diagnostic:Object.assign({},diagnosticBase,{erreurJour:compteCourant.erreur||'',datesProvisoires:compteCourant.provisoires||0})};
  let tableauCb=null;
  try{tableauCb=hbParserTableauCb20261220_(normalise,compte);}catch(e){tableauCb={lignes:[],erreur:String(e&&e.message||e)};}
  if(tableauCb){
    return {version:'2026-12-20.1',parseur:tableauCb.erreur?'aucun':'cb_differee_tableau',
      lignes:tableauCb.lignes,total:tableauCb.lignes.length,
      diagnostic:Object.assign({},diagnosticBase,{erreurTableauCb:tableauCb.erreur})};
  }
  let lignesJour=[],erreurJour='';
  try{lignesJour=hbParserJourPur20260929_(normalise,compte)||[];}catch(e){erreurJour=String(e&&e.message||e);}
  if(lignesJour.length){
    return {version:'2026-09-29.2',parseur:'jour_pur',lignes:lignesJour,total:lignesJour.length,diagnostic:Object.assign({},diagnosticBase,{erreurJour:''})};
  }
  let lignesV3=[],erreurV3='';
  try{lignesV3=hb3Parser_(normalise,compte)||[];}catch(e){erreurV3=String(e&&e.message||e);}
  if(lignesV3.length){
    return {version:'2026-09-29.2',parseur:'hb3_pur',lignes:lignesV3,total:lignesV3.length,diagnostic:Object.assign({},diagnosticBase,{erreurJour:erreurJour,erreurV3:''})};
  }
  return {
    version:'2026-09-29.2',
    parseur:'aucun',
    lignes:[],
    total:0,
    diagnostic:Object.assign({},diagnosticBase,{erreurJour:erreurJour,erreurV3:erreurV3})
  };
}

/**
 * Point d'entrée public canonique du copier-coller Hello bank!.
 * Contrat : parsing pur du texte, aucune lecture/écriture du classeur.
 * Les anciens noms datés restent des adaptateurs de compatibilité.
 */
function analyserCollerHelloBankCanonique(texte,compte){
  return analyserCollerHelloBankRobuste20260929(texte,compte);
}

function hb3Identity_(o){
  const amount=centimesBanque_(o.montant),achat=isoJourBanque_(o.date_achat||o.date),carte=String(o.carte_fin||''),march=normaliserTexteBanqueFiable_(o.marchand_normalise||hb3Contrepartie_(o.libelle_bancaire||o.libelle)).replace(/\s/g,'').slice(0,60);
  if(carte)return ['CB',String(o.compte||''),achat,amount,carte,march].join('|');
  const raw=normaliserTexteBanqueFiable_(o.libelle_bancaire||o.libelle).replace(/\s/g,'').slice(0,120);
  return ['OP',String(o.compte||''),isoJourBanque_(o.date_comptable||o.date),amount,raw].join('|');
}

function hb3ReparerEnrichissementFlux_(lignes,compte){
  const signatures={};
  (lignes||[]).forEach(o=>{const k=[isoJourBanque_(o.date_comptable||o.date),centimesBanque_(o.montant),normaliserTexteBanqueFiable_(o.libelle_bancaire||o.libelle)].join('|');signatures[k]=(signatures[k]||0)+1;});
  const f=SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Operations'),headers=assurerColonnesBancaires_(),ops=lireOperationsBancaires_();let n=0;
  ops.forEach(o=>{
    if(String(o.compte||'')!==String(compte||''))return;
    if(String(o.source_bancaire||'').toLowerCase()!=='flux'||String(o.statut_bancaire||'').toLowerCase()!=='provisoire')return;
    const k=[isoJourBanque_(o.date_comptable||o.date),centimesBanque_(o.montant),normaliserTexteBanqueFiable_(o.libelle_bancaire||o.libelle)].join('|');if(!signatures[k])return;
    const brut=String(o.libelle_bancaire||'').trim(),da=hb3Achat_(brut)||'',cp=hb3Contrepartie_(brut);
    o.date_achat=da;o.date=da||o.date_comptable||o.date;o.carte_fin=hb3CarteFin_(brut);o.marchand_normalise=cp;o.libelle=hb3LibelleLisible_(brut,cp);
    if(typeof cleTransactionUnique_==='function')o.cle_rapprochement=cleTransactionUnique_(o);else o.cle_rapprochement=cleBanqueFiable_(o,1,1)+'|ID:'+String(o.id||Utilities.getUuid());n++;
  });
  if(n){const values=ops.map(o=>serialiserOpBancaire_(o,headers));f.clearContents();f.getRange(1,1,1,headers.length).setValues([headers]);if(values.length)f.getRange(2,1,values.length,headers.length).setValues(values);f.setFrozenRows(1);SpreadsheetApp.flush();}
  return n;
}

function analyserCollerHelloBankV3(texte,compte){
  const lignes=hb3Parser_(texte,compte),ctl=controlerLotBancaire_(lignes,null),ops=lireOperationsBancaires_().map(enrichirDepuisCommentaireBanque_),index={};
  ops.filter(o=>String(o.compte||'')===String(compte||'')).forEach(o=>{const k=hb3Identity_(o);(index[k]||(index[k]=[])).push(o);});
  let existantes=0,nouvelles=0,ambigues=0;const details=[];
  lignes.forEach(n=>{const c=index[hb3Identity_(n)]||[];if(c.length===1)existantes++;else if(c.length>1){ambigues++;details.push({libelle:n.libelle_bancaire,montant:n.montant,candidats:c.length});}else nouvelles++;});
  return {version:HELLOBANK_CLIPBOARD_V3,controle:ctl,recues:lignes.length,existantes,nouvelles,ambigues,pret:lignes.length>0&&ambigues===0,lignes:lignes.map(o=>({date:isoJourBanque_(o.date),date_achat:isoJourBanque_(o.date_achat),date_comptable:isoJourBanque_(o.date_comptable),libelle:o.libelle,libelle_bancaire:o.libelle_bancaire,marchand_normalise:o.marchand_normalise,carte_fin:o.carte_fin,montant:o.montant,type:o.type,compte:o.compte,source_bancaire:o.source_bancaire,statut_bancaire:o.statut_bancaire})),detailsAmbigues:details.slice(0,30),lectureSeule:true};
}

/**
 * Applique aux nouvelles lignes copier-coller exactement le meme matcher automatique
 * que l'import PDF via le coeur commun. On n'auto-persiste que les reconnaissances
 * issues du matcher PDF historique ; l'evaluateur Operations reste diagnostic.
 */
function hb3PersisterChargesFixesCommunes_(lignes,compte){
  if(typeof reconnaitreChargeFixeCommune_!=='function')return{analysees:0,rapprochees:0,raison:'coeur commun indisponible'};
  const charges=lireTable_('Charges_fixes').filter(c=>typeof convertirBooleen_==='function'?convertirBooleen_(c.actif):c.actif!==false);
  const rap=typeof lireRapprochementsChargesFixes==='function'?lireRapprochementsChargesFixes():[];
  const ids=new Set((lignes||[]).map(hb3Identity_));
  const ops=lireOperationsBancaires_().map(enrichirDepuisCommentaireBanque_);
  let analysees=0,rapprochees=0,deja=0,diagnostic=0;
  ops.forEach(o=>{
    if(String(o.compte||'')!==String(compte||''))return;
    if(String(o.source_bancaire||'').toLowerCase()!=='flux')return;
    if(!ids.has(hb3Identity_(o)))return;
    analysees++;
    if(String(o.charge_fixe_id||'').trim()||/\[CHARGE_FIXE:[^\]]+\]/i.test(String(o.commentaire||''))){deja++;return;}
    const r=reconnaitreChargeFixeCommune_(o,charges,rap);
    if(!r||!r.charge_fixe_id)return;
    if(String(r.source||'')!=='legacy_pdf_matcher'){diagnostic++;return;}
    const marqueur='[CHARGE_FIXE:'+String(r.charge_fixe_id)+']',commentaire=String(o.commentaire||'');
    enregistrerLigne('Operations',Object.assign({},o,{charge_fixe_id:String(r.charge_fixe_id),statut_bancaire:'rapprochee_charge_fixe',commentaire:commentaire.includes(marqueur)?commentaire:[commentaire,marqueur].filter(Boolean).join(' ')}));
    if(r.charge){
      enregistrerLigne('Charges_fixes',Object.assign({},r.charge,{dernier_rapprochement_id:String(o.cle_rapprochement||o.id||''),dernier_rapprochement_date:isoJourBanque_(o.date_comptable||o.date),dernier_montant_reel:Math.abs(Number(o.montant||0)),statut_rapprochement:'Rapprochée'}));
    }
    rapprochees++;
  });
  return{analysees:analysees,rapprochees:rapprochees,deja:deja,diagnosticSeulement:diagnostic,moteur:'commun '+(typeof FIXED_CHARGE_RECOGNITION_CORE_VERSION!=='undefined'?FIXED_CHARGE_RECOGNITION_CORE_VERSION:'?')};
}

function importerCollerHelloBankV3(texte,compte){
  const sim=analyserCollerHelloBankV3(texte,compte);if(!sim.pret)throw new Error('Import refusé : simulation vide ou ambiguë.');
  const lignes=hb3Parser_(texte,compte),ops=lireOperationsBancaires_().map(enrichirDepuisCommentaireBanque_),existing=new Map();ops.filter(o=>String(o.compte||'')===String(compte||'')).forEach(o=>existing.set(hb3Identity_(o),o));
  const nouvelles=lignes.filter(n=>!existing.has(hb3Identity_(n)));if(!nouvelles.length)return{ok:true,creees:0,existantes:lignes.length,message:'Import idempotent : aucune nouvelle opération.'};
  const res=upsertOperationsBancairesTransactionnel(nouvelles,compte,'flux',null),enrichies=hb3ReparerEnrichissementFlux_(nouvelles,compte),cf=hb3PersisterChargesFixesCommunes_(nouvelles,compte);
  return Object.assign({ok:true,existantes:sim.existantes,enrichies:enrichies,chargesFixes:cf},res);
}

/** Filtrage réservé au relevé complet dans les deux écrans de simulation. */
function analyserReleveHelloBankPourImport(texte,compte){
  const r=analyserCollerHelloBankCanonique(texte,compte);
  if(r.parseur!=='enregistrees')return r;
  const param=lireTable_('Parametres').find(p=>p.cle==='date_solde_releve_'+compte);
  const ancre=param&&param.valeur?isoJourBanque_(param.valeur):'';
  if(ancre)r.lignes=r.lignes.filter(n=>n.date_comptable>ancre);
  const exclues=r.total-r.lignes.length;
  r.lignes.forEach(n=>{n.releve_enregistre=true;});
  r.total=r.lignes.length;
  r.infoReleve=(exclues?' '+exclues+' opération(s) exclue(s) jusqu’au '+ancre+' inclus.':'')+
    (r.diagnostic.datesProvisoires?' '+r.diagnostic.datesProvisoires+' date(s) provisoire(s) à vérifier.':'');
  return r;
}
