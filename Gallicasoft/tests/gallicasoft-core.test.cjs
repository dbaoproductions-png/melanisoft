const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const { TextDecoder, TextEncoder } = require('node:util');

const htmlPath = path.join(__dirname, '..', 'Gallicasoft_VERT.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, 'Le script principal doit être présent.');
assert.doesNotMatch(html, /ÉDITION VERTE — 29 JUILLET 2026/);
assert.match(html, /<aside class="sidebar">[\s\S]*?<nav aria-label="Navigation dans le contrôle">/);
const navigationLabels = [...html.matchAll(/<a class="navlink" href="#[^"]+"><strong>([^<]+)<\/strong><span>\d{2}<\/span><\/a>/g)]
  .map(match => match[1]);
assert.deepEqual(navigationLabels, [
  'Fichiers à comparer',
  'Paramètres du contrôle',
  'Synthèse du contrôle',
  'Rapport de contrôle qualité',
  'Contrôles automatiques (déplier)',
  'Points d’attention et suivi',
  'Contrôle manuel sur échantillon',
  'Bilan général consolidé',
]);
assert.match(html, /\.layout\{display:grid;grid-template-columns:245px minmax\(0,1fr\)/);
assert.match(html, /@media\(max-width:850px\)\{[\s\S]*?\.sidebar\{position:static\}/);

const elements = new Map();
function element(id) {
  if (!elements.has(id)) {
    elements.set(id, {
      id,
      value: id === 'sampleSize' ? '10' : '',
      checked: id === 'admissionsOnly',
      disabled: false,
      textContent: '',
      innerHTML: '',
      className: '',
      files: [],
      style: {},
      dataset: {},
      addEventListener() {},
      appendChild() {},
      remove() {},
    });
  }
  return elements.get(id);
}
const document = {
  getElementById: element,
  querySelectorAll() { return []; },
  createElement() {
    return {
      style: {},
      dataset: {},
      click() {},
      appendChild() {},
      remove() {},
      addEventListener() {},
    };
  },
  body: { appendChild() {} },
};
const context = vm.createContext({
  console,
  document,
  navigator: {},
  Blob,
  Response,
  DecompressionStream,
  TextDecoder,
  TextEncoder,
  Uint8Array,
  ArrayBuffer,
  DataView,
  URL: { createObjectURL() { return 'blob:test'; }, revokeObjectURL() {} },
  setTimeout,
  clearTimeout,
});
context.window = context;
vm.runInContext(scriptMatch[1], context, { filename: htmlPath });
const api = context.__GallicasoftTest;

function fileLike(filePath, forcedName = path.basename(filePath)) {
  const source = fs.readFileSync(filePath);
  return {
    name: forcedName,
    async arrayBuffer() {
      return source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength);
    },
    async text() { return source.toString('utf8'); },
  };
}

(async () => {
  // Guide de contrôle du 31/07/2023, échantillonnage général II par titre.
  assert.deepEqual(JSON.parse(JSON.stringify(api.guideSamplingForLot(112))), {code:'F',size:20});
  assert.deepEqual(JSON.parse(JSON.stringify(api.guideSamplingForLot(2138))), {code:'K',size:125});
  assert.deepEqual(JSON.parse(JSON.stringify(api.guideSamplingForLot(45000))), {code:'N',size:500});
  const sampledTitleResult={
    expected:[
      ...Array.from({length:112},(_,i)=>({reference:'ar_'+i,collectionKey:'2per13',line:i+2,dateKey:'19000101',pages:4,title:"L'Arièjo",cote:'2PER13'})),
      ...Array.from({length:2138},(_,i)=>({reference:'et_'+i,collectionKey:'2per57',line:i+2,dateKey:'19000101',pages:4,title:"L'Étoile",cote:'2PER57'}))
    ],
    titleSummaries:[
      {title:"L'Arièjo",cote:'2PER13',key:'2per13',expectedCount:112},
      {title:"L'Étoile",cote:'2PER57',key:'2per57',expectedCount:2138}
    ],
    integrated:[
      ...Array.from({length:111},(_,i)=>({id:'ar'+i,collectionKey:'2per13',line:i+2,url:'https://gallica.bnf.fr/ark:/12148/ar'+i})),
      ...Array.from({length:2139},(_,i)=>({id:'et'+i,collectionKey:'2per57',line:i+2,url:'https://gallica.bnf.fr/ark:/12148/et'+i}))
    ]
  };
  const perTitlePlan=api.computeSamplingPlan(sampledTitleResult);
  assert.deepEqual(Array.from(perTitlePlan,item=>item.size),[20,125]);
  assert.deepEqual(Array.from(perTitlePlan,item=>item.code),['F','K']);
  const perTitleSample=api.createGuideSample(sampledTitleResult,perTitlePlan);
  assert.equal(perTitleSample.length,145);
  assert.equal(new Set(perTitleSample.map(item=>item.reference)).size,145);
  assert.equal(perTitleSample.filter(item=>item.cote==='2PER13').length,20);
  assert.equal(perTitleSample.filter(item=>item.cote==='2PER57').length,125);
  assert.deepEqual(Array.from(api.createGuideSample(sampledTitleResult,perTitlePlan,'stable'),item=>item.reference),Array.from(api.createGuideSample(sampledTitleResult,perTitlePlan,'stable'),item=>item.reference));
  assert.ok(perTitleSample.every(item=>item.reference&&item.linkStatus==='Aucun document Gallica identifié'));
  assert.ok(perTitleSample.every(item=>item.titleCheck==='Non vérifié'&&item.dateCheck==='Non vérifié'));
  assert.ok(perTitleSample.every(item=>item.result==='Non vérifié'));
  assert.doesNotMatch(html, /<section id="cibles">/);
  assert.match(html, /id="attention"/);
  assert.match(html, /id="verifyTomaison"/);
  assert.match(html, /id="exportExcel"/);
  assert.doesNotMatch(html, /id="exportAttentionExcel"/);
  assert.match(html, /data-review-kind/);
  assert.match(html, /Suivi_anomalies/);
  assert.deepEqual(Array.from(api.computeSamplingPlan(sampledTitleResult,12),item=>item.size),[12,12]);
  assert.match(html, /<section id="parametres">[\s\S]*?<details id="automatiques"[\s\S]*?<section id="synthese">/);
  assert.equal(api.parseGallicaDate(3771), '19100428');
  assert.equal(api.parseGallicaDate('28/04/1910'), '19100428');
  assert.equal(api.parseGallicaDate('1910/04/28'), '19100428');
  assert.equal(api.parseGallicaDate('02/01/1910-03/01/1910'), '19100102-19100103');
  assert.equal(api.parseGallicaDate('31/02/1910'), '');

  // Régression "synthese_inte23_ariege.xlsx" : les cinq onglets Gallica
  // ont exactement les mêmes en-têtes BnF. Le premier "ax thermal" ne doit
  // pas supplanter l'onglet "l'ariejo" attendu pour la cote 2PER13.
  const sourceHeaders=[
    'Id doc num (LIV02)','=> Origine collection (DOC111)',
    'Identifiant pérenne du doc source (DOC121)','==> Cote original (DOC130)',
    'Titre (DOC160)','Auteur (DOC170)','Date édition (DOC181)',
    'Tomaisons 123 (LIV240)','==> Décision doc num (LIV250)',
    'Nb doc num livrés (LIV260)','Nb doc num validés (LIV270)',
    'Nb pages livrées (LIV280)','Nb pages valides (LIV290)','Url gallica (LIV360)'
  ];
  const stateRow=(cote,title,id)=>[
    id,'Archives départementales de l’Ariège','ark:/12148/cb000000000',
    cote,title,'','1921/07/10','Année 1 Numéro 1','AdmissionPartielle',
    1,1,4,4,'https://gallica.bnf.fr/ark:/12148/example'
  ];
  const workbookAriege={name:'synthese_inte23_ariege.xlsx',sheets:[
    {name:'ax thermal',rows:[sourceHeaders,stateRow('2PER31','Ax-thermal',101)]},
    {name:'etoile',rows:[sourceHeaders,stateRow('2PER57','L’Étoile',102)]},
    {name:"l'ariejo",rows:[sourceHeaders,stateRow('2PER13',"L'Arièjo",103)]},
    {name:'croix du saint gironnais',rows:[sourceHeaders,stateRow('2PER47','La Croix',104)]},
    {name:"croix de l'Ariege",rows:[sourceHeaders,stateRow('2PER49','La Croix',105)]},
  ]};
  const recoAriejo={entries:[
    {cote:'2PER13',collectionKey:'2per13',title:"L'Arièjo",dateKey:'19210710',pages:4}
  ]};
  assert.equal(api.detectSheetIndex(workbookAriege,'gallica'),0); // défaut historique
  assert.equal(api.gallicaSheetScore(workbookAriege.sheets[2],recoAriejo).headerScore,20);
  assert.equal(api.gallicaSheetScore(workbookAriege.sheets[2],recoAriejo).matchedCotes,1);
  const preferred=api.chooseGallicaSheetForReco(workbookAriege,recoAriejo,0,false);
  assert.equal(preferred.sheet.name,"l'ariejo");
  assert.equal(preferred.index,2);
  assert.equal(api.parseGallicaSheet(preferred.sheet,true).entries.length,1);
  assert.equal(api.chooseGallicaSheetForReco(workbookAriege,recoAriejo,0,true).index,0,
    'Un choix valide fait explicitement par le contrôleur doit rester prioritaire');
  const unrelated={name:'REC23_OLL_AD09_LIVRAISON.xlsx',sheets:[
    {name:'Fichier de récolement',rows:[
      ["Titre du périodique","Répertoire","Nb de fichiers produits"],
      ["L'Arièjo",'FRAD009_2PER13_19210710',4]
    ]}
  ]};
  assert.match(api.wrongSourceDiagnostic(unrelated,'gallica'),
    /ressemble à un récolement prestataire/);
  assert.match(api.wrongSourceDiagnostic(unrelated,'gallica'),
    /zone « État Gallica »/);
  assert.equal(api.wrongSourceDiagnostic(workbookAriege,'gallica'),'');
  assert.match(api.wrongSourceDiagnostic(workbookAriege,'reco'),
    /ressemble à un état Gallica/);
  assert.throws(()=>api.chooseGallicaSheetForReco(unrelated,recoAriejo,0,false),
    /Placez-le dans « Récolement prestataire »/);
  const unknown={name:'inconnu.xlsx',sheets:[{name:'Données',rows:[['Colonne 1','Colonne 2']]}]};
  assert.equal(api.wrongSourceDiagnostic(unknown,'gallica'),'');
  assert.throws(()=>api.chooseGallicaSheetForReco(unknown,recoAriejo,0,false),
    /Date édition \(DOC181\)/);
  assert.match(html,/sourceIssue\?'status-line error'/);

  // Régression des plages de dates BnF (cas de figure de L'Arièjo).
  // Les références et numéros sont synthétiques : aucune ligne du récolement
  // transmis n'est publiée dans le dépôt.
  const pItem=(dateKey,pages,line)=>({
    dateKey,pages,line,collectionKey:'2per13',title:'Titre test',cote:'2PER13',
    reference:'TEST_2PER13_'+dateKey
  });
  const stateItem=(dateKey,validPages,id)=>({
    dateKey,validPages,id:String(id),line:id+2,collectionKey:'2per13',cote:'2PER13',
    title:'Titre test',origin:'Archives départementales',
    url:'https://gallica.bnf.fr/ark:/12148/test'+id,
    tomaison:'Année 1 Numéro '+id
  });
  const recoRange={
    entries:[
      pItem('19210710',5,2),
      pItem('19221201',7,3),
      pItem('19370401',4,4),
      pItem('19380301',2,5),
      pItem('19380315',8,6)
    ],
    diagnostics:{sheetName:'Récolement'}
  };
  const stateRange={
    entries:[
      stateItem('19210710',5,1),
      stateItem('19221201',7,2),
      stateItem('19370331-19370430',4,3),
      stateItem('19380301-19380331',10,4)
    ],
    diagnostics:{sheetName:'État Gallica'},
    excluded:0
  };
  const reconciled=api.reconcileGallicaPeriods(recoRange.entries,stateRange.entries);
  assert.equal(reconciled.matches.length,4);
  assert.equal(reconciled.unmatchedExpected.length,0);
  assert.equal(reconciled.unmatchedState.length,0);
  assert.equal(reconciled.grouped,1);
  assert.equal(reconciled.dateOffsets,1);
  assert.equal(reconciled.periodMatched,1);
  assert.equal(stateRange.entries[2].dateKey,'19370331-19370430',
    'Ne jamais effacer les dates de début et de fin de la source BnF.');
  const resultRange=api.compareData(recoRange,stateRange);
  assert.equal(resultRange.summary.expectedCount,5);
  assert.equal(resultRange.summary.integratedCount,4);
  assert.equal(resultRange.summary.documentDelta,-1);
  assert.equal(resultRange.summary.missingCount,0);
  assert.equal(resultRange.summary.unexpectedCount,0);
  assert.equal(resultRange.summary.pageMismatchCount,0);
  assert.equal(resultRange.summary.pageDelta,0);
  assert.equal(resultRange.summary.regularityBreakCount,0);
  assert.equal(resultRange.summary.groupedCount,1);
  assert.equal(resultRange.summary.dateOffsetCount,1);
  assert.equal(resultRange.anomalies.filter(a=>a.type==='REGROUPEMENT_A_VERIFIER').length,1);
  const grouping=resultRange.anomalies.find(a=>a.type==='REGROUPEMENT_A_VERIFIER');
  assert.equal(grouping.pagesExpected,10,
    'Le total affiché dans le CSV/Excel doit être 2 + 8 et non la première référence seule.');
  assert.equal(grouping.pagesGallica,10);
  assert.match(grouping.providerRef,/TEST_2PER13_19380301/);
  assert.match(grouping.providerRef,/TEST_2PER13_19380315/);
  assert.match(grouping.recoLine,/5 ; 6/);
  assert.equal(resultRange.anomalies.filter(a=>a.type==='DEBUT_PLAGE_A_VERIFIER').length,1);
  assert.ok(resultRange.controls.some(x=>x.name==='Plages de dates et regroupements documentaires'));
  assert.ok(resultRange.titleSummaries.every(x=>x.missing===0&&x.unexpected===0));

  // Contre-exemples : un vrai écart de pages continue d'être remonté et
  // deux plages concurrentes ne sont jamais rapprochées arbitrairement.
  const wrongPages=api.compareData(
    {entries:[pItem('19400101',5,1)],diagnostics:{sheetName:'Récolement'}},
    {entries:[stateItem('19400101-19400131',4,5)],
      diagnostics:{sheetName:'Gallica'},excluded:0}
  );
  assert.equal(wrongPages.summary.pageMismatchCount,1);
  assert.ok(wrongPages.anomalies.some(a=>a.type==='ECART_PAGES'));
  const uncertain=api.reconcileGallicaPeriods(
    [pItem('19400115',4,1)],
    [stateItem('19400101-19400131',4,5),stateItem('19400110-19400120',4,6)]
  );
  assert.equal(uncertain.matches.length,0);
  assert.equal(uncertain.unmatchedExpected.length,1);
  assert.equal(uncertain.unmatchedState.length,2);
  assert.equal(api.gallicaDateSpan('19380231-19380331'),null);

  // Régression de volume : 112 unités attendues / 111 Gallica /
  // 555 pages des deux côtés, avec exactement deux rapprochements à revoir.
  // Cas entièrement généré, distinct du récolement du contrôleur.
  function syntheticMonth(i,endOfMonth=false){
    const d=endOfMonth?new Date(Date.UTC(2010,i+1,0)):new Date(Date.UTC(2010,i,1));
    return ''+d.getUTCFullYear()+String(d.getUTCMonth()+1).padStart(2,'0')+
      String(d.getUTCDate()).padStart(2,'0');
  }
  const manyExpected=[],manyGallica=[];
  for(let i=0;i<109;i++){
    const date=syntheticMonth(i),pages=i<5?4:5;
    manyExpected.push(pItem(date,pages,i+2));
    manyGallica.push(stateItem(i>=40?date+'-'+syntheticMonth(i,true):date,pages,i+1));
  }
  manyExpected.push(pItem('20190301',5,200),pItem('20190401',2,201),pItem('20190415',8,202));
  manyGallica.push(stateItem('20190228-20190331',5,110));
  manyGallica.push(stateItem('20190401-20190430',10,111));
  const large=api.compareData(
    {entries:manyExpected,diagnostics:{sheetName:'Récolement généré'}},
    {entries:manyGallica,diagnostics:{sheetName:'Gallica généré'},excluded:0}
  );
  assert.equal(large.summary.expectedCount,112);
  assert.equal(large.summary.integratedCount,111);
  assert.equal(large.summary.expectedPages,555);
  assert.equal(large.summary.validPages,555);
  assert.equal(large.summary.periodMatchedCount,70);
  assert.equal(large.summary.groupedCount,1);
  assert.equal(large.summary.dateOffsetCount,1);
  assert.equal(large.summary.missingCount,0);
  assert.equal(large.summary.unexpectedCount,0);
  assert.equal(large.summary.pageMismatchCount,0);
  assert.equal(large.summary.regularityBreakCount,0);
  assert.equal(large.anomalies.filter(a=>a.type==='REGROUPEMENT_A_VERIFIER').length,1);
  assert.equal(large.anomalies.filter(a=>a.type==='DEBUT_PLAGE_A_VERIFIER').length,1);
  // Plusieurs fascicules le même jour : ne pas masquer l'alerte métier.
  const sameDate=api.compareData(
    {entries:[pItem('19400101',4,1),pItem('19400101',8,2)],diagnostics:{sheetName:'r'}},
    {entries:[stateItem('19400101',8,31),stateItem('19400101',4,32)],
      diagnostics:{sheetName:'g'},excluded:0}
  );
  assert.equal(sameDate.summary.missingCount,0);
  assert.equal(sameDate.summary.unexpectedCount,0);
  assert.equal(sameDate.summary.pageMismatchCount,0);
  assert.ok(sameDate.anomalies.some(a=>a.type==='DATE_MULTIPLE'));

  const provider = api.parseProviderRef('FRB315556101_P015_1910_1_19100102-19100103.pdf');
  assert.equal(provider.dateKey, '19100102-19100103');
  assert.equal(provider.cote, 'P015');
  assert.equal(provider.sourceCode, 'FRB315556101');
  assert.equal(api.parseProviderRef('FRB315556101_P015_1910_1_19100101_bis').bis, true);

  const datedItems = dates => dates.map(dateKey => ({ dateKey }));
  assert.equal(api.inferPeriodicity(datedItems(['19100101', '19100102', '19100103', '19100104'])).label, 'Quotidien');
  assert.equal(api.inferPeriodicity(datedItems(['19100101', '19100104', '19100108', '19100111'])).label, 'Bihebdomadaire');
  assert.equal(api.inferPeriodicity(datedItems(['19100101', '19100108', '19100115', '19100122'])).label, 'Hebdomadaire');
  assert.equal(api.inferPeriodicity(datedItems(['19100101', '19100201', '19100301', '19100401'])).label, 'Mensuel');
  const regularity = api.analyzeRegularity(
    datedItems(['19100101', '19100102', '19100103', '19100104', '19100105']),
    datedItems(['19100101', '19100102', '19100104', '19100105']),
  );
  assert.equal(regularity.label, 'Quotidien');
  assert.equal(regularity.missingIssues, 1);
  assert.equal(regularity.breakCount, 1);

  const completeTomaison = api.parseTomaison('Année 19 Edition 14 Numéro 4679');
  assert.equal(completeTomaison.yearNumber, 19);
  assert.equal(completeTomaison.edition, '14');
  assert.equal(completeTomaison.issueNumber, 4679);
  assert.deepEqual([...completeTomaison.issues], []);
  const tomaisonWithoutEdition = api.parseTomaison('Année 16 Numéro 3598');
  assert.equal(tomaisonWithoutEdition.yearNumber, 16);
  assert.equal(tomaisonWithoutEdition.hasEdition, false);
  assert.equal(tomaisonWithoutEdition.issueNumber, 3598);
  assert.deepEqual([...tomaisonWithoutEdition.issues], []);
  const malformedTomaison = api.parseTomaison('Année 22 Edition 13-15 Edition 5948');
  assert.ok(malformedTomaison.issues.some(issue => issue.includes('Numéro')));
  assert.ok(malformedTomaison.issues.some(issue => issue.includes('Édition')));
  assert.ok(api.parseTomaison('').issues.some(issue => issue.includes('absente')));
  const chronologicalTomaisons = api.analyzeTomaisonEntries([
    { line: 2, dateKey: '19100101', tomaison: 'Année 1 Numéro 10' },
    { line: 3, dateKey: '19100102', tomaison: 'Année 1 Numéro 9' },
  ]);
  assert.equal(chronologicalTomaisons.chronologyCount, 1);
  // Une hausse disproportionnée doit être signalée même si la tomaison ne recule jamais.
  const abruptTomaisonJump = api.analyzeTomaisonEntries([
    { line: 2, dateKey: '19301201', tomaison: 'Année 31 Numéro 100' },
    { line: 3, dateKey: '19310201', tomaison: 'Année 45 Numéro 101' },
  ]);
  assert.equal(abruptTomaisonJump.chronologyCount, 1);
  assert.ok(abruptTomaisonJump.checks[1].issues.some(issue => issue.includes('Saut de tomaison')));
  // Progression annuelle ordinaire : aucune alerte supplémentaire.
  const ordinaryTomaisonChange = api.analyzeTomaisonEntries([
    { line: 2, dateKey: '19301201', tomaison: 'Année 31 Numéro 100' },
    { line: 3, dateKey: '19310201', tomaison: 'Année 32 Numéro 1' },
  ]);
  assert.equal(ordinaryTomaisonChange.chronologyCount, 0);
  // Une interruption documentaire de plusieurs années ne constitue pas un saut excessif.
  const multiYearGap = api.analyzeTomaisonEntries([
    { line: 2, dateKey: '19300101', tomaison: 'Année 31 Numéro 100' },
    { line: 3, dateKey: '19340101', tomaison: 'Année 35 Numéro 1' },
  ]);
  assert.equal(multiYearGap.chronologyCount, 0);
  const intraYearJump = api.analyzeTomaisonEntries([
    { line: 2, dateKey: '19300101', tomaison: 'Année 31 Numéro 1' },
    { line: 3, dateKey: '19300601', tomaison: 'Année 45 Numéro 2' },
  ]);
  assert.equal(intraYearJump.chronologyCount, 1);
  assert.equal(api.tomaisonCategory(intraYearJump.checks[1]), 'Variation inhabituelle de tomaison');
  assert.equal(api.tomaisonPriority(intraYearJump.checks[1]), 'Prioritaire');
  const absentTomaisonCheck = api.analyzeTomaisonEntries([
    { line: 2, dateKey: '19500101', tomaison: '' },
  ]).checks[0];
  assert.equal(api.tomaisonCategory(absentTomaisonCheck), 'Tomaison non renseignée');
  assert.equal(api.tomaisonPriority(absentTomaisonCheck), 'Vérification sur l’original');
  const missingYearCheck = api.analyzeTomaisonEntries([
    { line: 2, dateKey: '19500101', tomaison: 'Numéro 7' },
  ]).checks[0];
  assert.equal(api.tomaisonCategory(missingYearCheck), 'Année de tomaison non renseignée');
  assert.equal(api.tomaisonCategory(ordinaryTomaisonChange.checks[1]), 'Aucune anomalie automatique détectée');

  // Une correspondance proche ne doit jamais être convertie en rapprochement certain.
  const neighbor=api.suggestNearbyDateMatches(
    [{reference:'P_19000106',dateKey:'19000106',pages:4}],
    [{id:'g1',dateKey:'19000105',validPages:4}]
  );
  assert.equal(neighbor.length,1);
  assert.equal(neighbor[0].deltaDays,-1);
  assert.equal(api.suggestNearbyDateMatches([{dateKey:'19000106',pages:4}],[{dateKey:'19000105',validPages:6}]).length,0);
  assert.equal(api.suggestNearbyDateMatches([{dateKey:'19000106',pages:4}],[{dateKey:'19000115',validPages:4}]).length,0);
  assert.equal(api.suggestNearbyDateMatches(
    [{dateKey:'19000106',pages:4}],
    [{dateKey:'19000105',validPages:4},{dateKey:'19000107',validPages:4}]
  ).length,0);
  assert.equal(api.suggestNearbyDateMatches(
    [{dateKey:'19000106',pages:4},{dateKey:'19000107',pages:4}],
    [{dateKey:'19000105',validPages:4}]
  ).length,0);
  const closeReco={entries:[{reference:'P_19000106',dateKey:'19000106',pages:4,cote:'P 1',title:'Hebdo',line:2,collectionKey:'p1'}],diagnostics:{sheetName:'Récolement'}};
  const closeState={entries:[{id:'g1',dateKey:'19000105',validPages:4,cote:'P 1',title:'Hebdo',line:2,origin:'Bibliothèque',url:'https://gallica.bnf.fr/ark:/12148/test1',collectionKey:'p1',tomaison:'Année 1 Numéro 1'}],excluded:0,diagnostics:{sheetName:'Gallica'}};
  const closeResult=api.compareData(closeReco,closeState);
  assert.equal(closeResult.summary.probableMatchCount,1);
  assert.equal(closeResult.summary.missingCount,1);
  assert.equal(closeResult.summary.unexpectedCount,1);
  assert.equal(closeResult.summary.pageMismatchCount,0);
  assert.equal(closeResult.anomalies.filter(a=>a.type==='DATE_PROBABLE_A_CONFIRMER').length,1);
  assert.equal(closeResult.summary.anomalyCount,1);
  assert.ok(closeResult.anomalies[0].finding.includes('Correspondance proposée'));
  assert.equal(closeResult.anomalies.filter(a=>a.type==='ATTENDU_NON_INTEGRE'||a.type==='INTEGRE_NON_ATTENDU').length,0);

  // V6 : une série hebdomadaire décalée de -1 jour doit être proposée
  // même si chaque fascicule possède plusieurs candidats dans la fenêtre ±7 jours.
  const seriesDate=day=>new Date(Date.UTC(1900,0,day)).toISOString().slice(0,10).replace(/-/g,'');
  const seriesReco=Array.from({length:8},(_,i)=>({
    reference:'P_'+seriesDate(6+i*7),dateKey:seriesDate(6+i*7),pages:4,
    title:'Hebdomadaire',cote:'P 1',collectionKey:'p1',line:i+2
  }));
  const seriesState=Array.from({length:8},(_,i)=>({
    id:'G'+i,dateKey:seriesDate(5+i*7),validPages:4,
    title:'Hebdomadaire',cote:'P 1',origin:'Bibliothèque',tomaison:'Année 1 Numéro '+(i+1),
    collectionKey:'p1',line:i+2,url:'https://gallica.bnf.fr/ark:/12148/test'+i
  }));
  const seriesSuggestions=api.suggestNearbyDateMatches(seriesReco,seriesState);
  assert.equal(seriesSuggestions.length,8);
  assert.ok(seriesSuggestions.every(m=>m.kind==='SERIE'&&m.deltaDays===-1));
  assert.equal(new Set(seriesSuggestions.map(m=>m.state.id)).size,8);
  const seriesReport=api.compareData(
    {entries:seriesReco,diagnostics:{sheetName:'Récolement'}},
    {entries:seriesState,excluded:0,diagnostics:{sheetName:'État Gallica'}}
  );
  assert.equal(seriesReport.summary.probableMatchCount,8);
  assert.equal(seriesReport.summary.probableSeriesCount,1);
  assert.equal(seriesReport.summary.missingCount,8);
  assert.equal(seriesReport.summary.unexpectedCount,8);
  assert.equal(seriesReport.summary.pageDelta,0);
  assert.equal(seriesReport.anomalies.filter(a=>a.type==='DATE_PROBABLE_A_CONFIRMER').length,8);
  assert.equal(seriesReport.anomalies.filter(a=>a.type==='ATTENDU_NON_INTEGRE'||a.type==='INTEGRE_NON_ATTENDU').length,0);
  assert.equal(seriesReport.summary.anomalyCount,8);
  assert.equal(api.suggestNearbyDateMatches(
    [{dateKey:'19000106',pages:4}],
    [{dateKey:'19000105',validPages:4},{dateKey:'19000107',validPages:4}]
  ).length,0);

  // V8 : une référence absente de Gallica doit rester éligible au tirage normalisé.
  const v8Reco={entries:[
    {line:2,reference:'P_19000106',dateKey:'19000106',pages:4,cote:'P 1',title:'Titre complet du récolement',collectionKey:'p1'},
    {line:3,reference:'P_19000113',dateKey:'19000113',pages:4,cote:'P 1',title:'Titre complet du récolement',collectionKey:'p1'}
  ],diagnostics:{sheetName:'Récolement'}};
  const v8State={entries:[
    {line:2,id:'G1',dateKey:'19000105',validPages:4,cote:'P 1',title:'Titre tronqué',
      origin:'Bibliothèque',tomaison:'Année 1 Numéro 1',collectionKey:'p1',
      url:'https://gallica.bnf.fr/ark:/12148/test1'}
  ],excluded:0,diagnostics:{sheetName:'État Gallica'}};
  const v8Result=api.compareData(v8Reco,v8State);
  const v8Plan=api.computeSamplingPlan(v8Result);
  const v8Sample=api.createGuideSample(v8Result,v8Plan,'tirage-stable');
  assert.equal(v8Sample.length,2);
  assert.deepEqual(Array.from(v8Sample,item=>item.reference).sort(),['P_19000106','P_19000113']);
  assert.deepEqual(Array.from(api.createGuideSample(v8Result,v8Plan,'tirage-stable'),item=>item.reference),
    Array.from(v8Sample,item=>item.reference));
  assert.equal(v8Sample.find(item=>item.reference==='P_19000106').linkStatus,'Correspondance probable — à confirmer');
  assert.equal(v8Sample.find(item=>item.reference==='P_19000113').linkStatus,'Aucun document Gallica identifié');
  assert.equal(v8Sample[0].title,'Titre complet du récolement');
  assert.equal(v8Sample[0].result,'Non vérifié');
  assert.ok(['dateCheck','titleCheck','tomaisonCheck','sourceCheck','imageNumbers','errorCode','issueOrigin','comment']
    .every(field=>Object.prototype.hasOwnProperty.call(v8Sample[0],field)));
  v8Result.samplePlan=v8Plan;
  v8Result.sampleSeed='tirage-stable';
  v8Result.targetedReviews=v8Result.anomalies.map(item=>({...item,result:'À corriger',imageNumbers:'2-3',
    errorCode:'CODE-EXEMPLE',issueOrigin:'Prestataire / traitement',comment:'À reprendre'}));
  const htmlReportV8=api.reportHtml(v8Result,v8Sample);
  assert.ok(htmlReportV8.includes('Suivi manuel des anomalies ciblées'));
  assert.ok(htmlReportV8.includes('CODE-EXEMPLE'));
  assert.ok(htmlReportV8.includes('tirage-stable'));
  assert.match(html,/name:'Suivi_anomalies'/);

  // V9 : les circuits se recoupent sans fusionner leurs conclusions.
  const crossSample=[
    {sampleNumber:1,reference:'P_19000106',id:'G1',result:'Non vérifié',
      titleCheck:'Non vérifié',dateCheck:'Non vérifié',tomaisonCheck:'Non vérifié',
      sourceCheck:'Non vérifié',imageNumbers:'',errorCode:'',issueOrigin:'À déterminer',comment:''},
    {sampleNumber:2,reference:'P_19000113',id:'G2',result:'Non vérifié',
      titleCheck:'Non vérifié',dateCheck:'Non vérifié',tomaisonCheck:'Non vérifié',
      sourceCheck:'Non vérifié',imageNumbers:'',errorCode:'',issueOrigin:'À déterminer',comment:''}
  ];
  const crossTarget=[
    {number:8,providerRef:'P_19000106',id:'G1',result:'Non vérifié',imageNumbers:'',errorCode:'',issueOrigin:'À déterminer',comment:''},
    {number:9,providerRef:'',id:'G1',result:'Non vérifié',imageNumbers:'',errorCode:'',issueOrigin:'À déterminer',comment:''},
    {number:10,providerRef:'autre',id:'G9',result:'Non vérifié',imageNumbers:'',errorCode:'',issueOrigin:'À déterminer',comment:''}
  ];
  const overlap=api.linkReviewCircuits(crossSample,crossTarget);
  assert.deepEqual(JSON.parse(JSON.stringify(overlap)),{linkedSamples:1,linkedTargets:2});
  assert.deepEqual(Array.from(crossSample[0].relatedTargetIndexes),[0,1]);
  assert.deepEqual(Array.from(crossSample[1].relatedTargetIndexes),[]);
  assert.deepEqual(Array.from(crossTarget[0].relatedSampleIndexes),[0]);
  assert.deepEqual(Array.from(crossTarget[2].relatedSampleIndexes),[]);
  crossSample[0].sharedObservation.text='Observation commune après consultation de l’original';
  assert.equal(crossTarget[1].sharedObservation.text,crossSample[0].sharedObservation.text);
  assert.equal(crossTarget[0].result,'Non vérifié');
  assert.equal(api.reviewStage(crossSample[0],'sample'),'Non commencé');
  crossSample[0].result='Conforme';
  assert.equal(api.reviewStage(crossSample[0],'sample'),'En cours');
  for(const field of ['titleCheck','dateCheck','tomaisonCheck','sourceCheck'])crossSample[0][field]='Conforme';
  assert.equal(api.reviewStage(crossSample[0],'sample'),'Terminé');
  assert.equal(api.countReviewProgress(crossSample,'sample').done,1);
  assert.equal(api.countReviewProgress(crossTarget,'target').done,0);
  assert.match(html,/data-review-jump/);
  assert.match(html,/Constat commun sur le fascicule/);
  assert.match(html,/Tomaisons : uniquement les points à vérifier/);

  // Le rapport V9 conserve toutes les tomaisons dans Excel, mais n'affiche
  // dans le rapport HTML que les lignes nécessitant une vérification automatique.
  const v9TomaisonChecks=api.analyzeTomaisonEntries([
    {line:2,dateKey:'18550430',tomaison:'Année 11 Numéro 12',title:'Titre test',cote:'P 1',id:'T1'},
    {line:3,dateKey:'18550510',tomaison:'Année 15 Numéro 13',title:'Titre test',cote:'P 1',id:'T2'},
    {line:4,dateKey:'18550520',tomaison:'Année 11 Numéro 14',title:'Titre test',cote:'P 1',id:'T3'}
  ]).checks;
  const v9Report=api.reportHtml({...v8Result,tomaisonChecks:v9TomaisonChecks,targetedReviews:[]},v8Sample);
  const tomaisonHtmlSection=v9Report.match(/<h2>Tomaisons : uniquement les points à vérifier<\/h2>[\s\S]*?<table>([\s\S]*?)<\/table>/);
  assert.ok(tomaisonHtmlSection);
  assert.equal((tomaisonHtmlSection[1].match(/<tr>/g)||[]).length-1,2);
  assert.ok(v9Report.includes('2 tomaison(s) présentant au moins une anomalie automatique sur 3'));
  assert.ok(v9Report.includes('ne signifie pas'));
  assert.ok(v9Report.includes('Avancement des vérifications visuelles'));

  // V10 : catalogue réel des codes visibles dans le guide et bilan consolidé.
  assert.equal(api.ERROR_CODES.length,40);
  assert.ok(api.ERROR_CODES.some(c=>c.code==='CA000302'&&c.group==='Métadonnées'));
  assert.ok(api.ERROR_CODES.some(c=>c.code==='CA000110'&&c.group==='Images — prises de vues'));
  assert.ok(api.ERROR_CODES.some(c=>c.code==='CA000121'&&c.group==='Traitement de l’image'));
  assert.match(api.errorCodeMeaning('CA000302'),/Références bibliographiques/);
  assert.equal(api.displayErrorCode({errorCode:'AUTRE',errorCodeOther:'CA000153'}),'CA000153');
  assert.match(html,/id="exportGeneral"/);
  assert.match(html,/id="exportGeneralBottom"/);
  assert.match(html,/id="generalOverview"/);
  assert.match(html,/Ouvrir le cadre/);
  assert.match(html,/Liste de suivi des anomalies — cliquer pour déplier \/ replier/);
  const cSample=v8Sample.map(item=>({...item,result:'Non vérifié',
    titleCheck:'Non vérifié',dateCheck:'Non vérifié',tomaisonCheck:'Non vérifié',sourceCheck:'Non vérifié',
    errorCode:'',errorCodeOther:'',comment:''}));
  const cTarget=v8Result.anomalies.map(item=>({...item,result:'Non vérifié',
    errorCode:'',errorCodeOther:'',comment:''}));
  const cResult={...v8Result,targetedReviews:cTarget};
  cResult.reviewOverlap=api.linkReviewCircuits(cSample,cTarget);
  const cBefore=api.consolidatedStats(cResult,cSample);
  assert.equal(cBefore.complete,false);
  assert.match(cBefore.label,/provisoire/);
  cSample.forEach(item=>{item.result='Conforme';for(const key of ['titleCheck','dateCheck','tomaisonCheck','sourceCheck'])item[key]='Conforme';});
  cTarget.forEach(item=>item.result='Conforme');
  const cAfter=api.consolidatedStats(cResult,cSample);
  assert.equal(cAfter.complete,true);
  assert.equal(cAfter.pending,0);
  assert.match(cAfter.label,/complété/);
  cTarget[0].result='À corriger';
  assert.equal(api.consolidatedStats(cResult,cSample).unresolvedCode,1);
  cTarget[0].errorCode='CA000302';
  assert.equal(api.consolidatedStats(cResult,cSample).unresolvedCode,0);
  const cReport=api.consolidatedReportHtml(cResult,cSample);
  assert.match(cReport,/Bilan général consolidé/);
  assert.match(cReport,/CA000302/);
  assert.match(cReport,/Suites demandées et points à approfondir/);
  const cXlsx=api.buildResultsWorkbook(cResult,cSample);
  assert.ok(cXlsx.length>1000);
  assert.match(html,/name:'Bilan_general'/);
  assert.match(html,/name:'Codes_erreur'/);
  assert.match(html,/name:'Actions_a_traiter'/);

  // V11 — contrôle de tomaison facultatif et rubriques fusionnées.
  const optionalReco={entries:[
    {line:2,reference:'P_18550430',dateKey:'18550430',pages:4,cote:'P 1',title:'Titre test',collectionKey:'p1'},
    {line:3,reference:'P_18550510',dateKey:'18550510',pages:4,cote:'P 1',title:'Titre test',collectionKey:'p1'},
    {line:4,reference:'P_18550520',dateKey:'18550520',pages:4,cote:'P 1',title:'Titre test',collectionKey:'p1'}
  ],diagnostics:{sheetName:'Récolement'}};
  const optionalGallica={entries:[
    {line:2,id:'G1',dateKey:'18550430',validPages:4,cote:'P 1',title:'Titre test',collectionKey:'p1',tomaison:'Année 11 Numéro 12',origin:'Bibliothèque'},
    {line:3,id:'G2',dateKey:'18550510',validPages:5,cote:'P 1',title:'Titre test',collectionKey:'p1',tomaison:'Année 15 Numéro 13',origin:'Bibliothèque'},
    {line:4,id:'G3',dateKey:'18550520',validPages:4,cote:'P 1',title:'Titre test',collectionKey:'p1',tomaison:'Année 11 Numéro 14',origin:'Bibliothèque'}
  ],excluded:0,diagnostics:{sheetName:'État Gallica'}};
  const optionalOn=api.compareData(optionalReco,optionalGallica,{verifyTomaison:true});
  const optionalOff=api.compareData(optionalReco,optionalGallica,{verifyTomaison:false});
  assert.equal(optionalOn.summary.tomaisonChecked,true);
  assert.equal(optionalOff.summary.tomaisonChecked,false);
  assert.equal(optionalOn.summary.tomaisonIssueCount,2);
  assert.equal(optionalOff.summary.tomaisonIssueCount,0);
  assert.equal(optionalOn.summary.anomalyCount-optionalOff.summary.anomalyCount,2);
  assert.equal(optionalOn.summary.pageMismatchCount,optionalOff.summary.pageMismatchCount);
  assert.equal(optionalOn.summary.expectedCount,optionalOff.summary.expectedCount);
  assert.equal(optionalOn.summary.integratedCount,optionalOff.summary.integratedCount);
  assert.equal(optionalOff.tomaisonChecks.length,0);
  assert.equal(optionalOff.controls.find(c=>c.domain==='Tomaison').status,'NON_EXECUTE');
  optionalOff.samplePlan=api.computeSamplingPlan(optionalOff);
  optionalOff.sampleSeed='v11-stable';
  optionalOff.sampleDrawnAt='03/12/2026';
  optionalOff.targetedReviews=optionalOff.anomalies.map(a=>({...a,result:'Non vérifié',errorCode:'',comment:''}));
  const optionalSample=api.createGuideSample(optionalOff,optionalOff.samplePlan,'v11-stable');
  assert.ok(optionalSample.every(item=>item.tomaisonCheck==='Sans objet'));
  optionalSample[0].titleCheck='Conforme';
  optionalSample[0].dateCheck='Conforme';
  optionalSample[0].sourceCheck='Conforme';
  optionalSample[0].result='Conforme';
  assert.equal(api.reviewStage(optionalSample[0],'sample'),'Terminé');
  const optionalReport=api.reportHtml(optionalOff,optionalSample);
  assert.match(optionalReport,/Tomaisons — contrôle non effectué/);
  assert.doesNotMatch(optionalReport,/Tomaisons : uniquement les points à vérifier/);
  const optionalConsolidated=api.consolidatedReportHtml(optionalOff,optionalSample);
  assert.match(optionalConsolidated,/Contrôle des tomaisons : <strong>NON EFFECTUÉ<\/strong>/);
  const optionalXlsx=api.buildResultsWorkbook(optionalOff,optionalSample,'attention');
  const optionalWorkbook=await api.readWorkbookFile({name:'Gallicasoft_points_et_suivi.xlsx',
    arrayBuffer:async()=>optionalXlsx.buffer.slice(optionalXlsx.byteOffset,optionalXlsx.byteOffset+optionalXlsx.byteLength)});
  assert.deepEqual(Array.from(optionalWorkbook.sheets,item=>item.name),['Points_et_suivi','Codes_erreur','Consignes','Listes']);
  const unified=optionalWorkbook.sheets[0];
  assert.equal(unified.rows.length,optionalOff.anomalies.length+1);
  assert.equal(unified.rows[0][14],'Constat automatique');
  assert.equal(unified.rows[0][16],'Conclusion manuelle');
  assert.equal(unified.rows[1][2],optionalOff.anomalies[0].nature);
  const fullWorkbook=await api.readWorkbookFile({name:'Gallicasoft_resultats_controle.xlsx',
    arrayBuffer:async()=>{const bytes=api.buildResultsWorkbook(optionalOff,optionalSample);return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);}});
  assert.equal(fullWorkbook.sheets[0].name,'Demande réfection 712');
  assert.equal(fullWorkbook.sheets[1].name,'Liste des type Erreurs');
  assert.ok(fullWorkbook.sheets.some(item=>item.name==='Bilan automatisé'));
  assert.ok(fullWorkbook.sheets.some(item=>item.name==='Réfections à compléter'));
  assert.ok(fullWorkbook.sheets.some(item=>item.name==='Bilan_general'));
  assert.ok(fullWorkbook.sheets.some(item=>item.name==='Echantillon_manuel'));


  // V13 : seuls les codes très directement justifiés sont suggérés.
  const suggestDate=api.suggestErrorCode({type:'DATE_GALLICA_ABSENTE'});
  const suggestTomaison=api.suggestErrorCode({type:'TOMAISON_ABSENTE'});
  assert.equal(suggestDate.code,'CA000302');
  assert.equal(suggestTomaison.code,'CA000302');
  for(const type of ['ECART_PAGES','TOMAISON_CHRONOLOGIE','DATE_PROBABLE_A_CONFIRMER',
      'ATTENDU_NON_INTEGRE','ID_DOC_NUM_DUPLIQUE']){
    assert.equal(api.suggestErrorCode({type}),null);
  }
  const proposed=api.initErrorCodeSuggestion({type:'TOMAISON_ABSENTE'});
  assert.equal(proposed.errorCode,'CA000302');
  assert.equal(proposed.codeConfirmation,'Non — à confirmer');
  const repairItem={
    type:'TOMAISON_ABSENTE',number:1,providerRef:'P_18550510',id:'DOC1',
    url:'https://gallica.bnf.fr/ark:/12148/bpt6k1',
    nature:'Tomaison absente',finding:'Métadonnée absente',
    ...proposed,result:'Non vérifié',severity:'À qualifier',
    repairDecision:'À décider',imageNumbers:'',comment:''
  };
  assert.equal(api.reviewStage(repairItem,'target'),'Non commencé');
  const repairResult={targetedReviews:[repairItem]};
  const initialRepair=api.collectRefectionRequests(repairResult,[]);
  assert.equal(initialRepair.requests.length,0);
  repairItem.result='À corriger';repairItem.repairDecision='Oui — réfection justifiée';
  repairItem.severity='Majeure';repairItem.imageNumbers='1';
  const notYetConfirmed=api.collectRefectionRequests(repairResult,[]);
  assert.equal(notYetConfirmed.requests.length,0);
  assert.match(notYetConfirmed.pending[0].reason,/non confirmé/);
  repairItem.codeConfirmation='Oui — code confirmé';
  const withConfirmation=api.collectRefectionRequests(repairResult,[]);
  assert.equal(withConfirmation.requests.length,1);
  assert.equal(withConfirmation.requests[0].code,'CA000302');
  const ollWorkbookBytes=api.buildResultsWorkbook(
    {...optionalOff,targetedReviews:[repairItem],reviewOverlap:{linkedSamples:0}}, optionalSample
  );
  const ollWorkbook=await api.readWorkbookFile({
    name:'dossier_OLL.xlsx',
    arrayBuffer:async()=>ollWorkbookBytes.buffer.slice(ollWorkbookBytes.byteOffset,
      ollWorkbookBytes.byteOffset+ollWorkbookBytes.byteLength)
  });
  assert.equal(ollWorkbook.sheets[0].name,'Demande réfection 712');
  assert.equal(ollWorkbook.sheets[0].rows[1][3],'CA000302');
  assert.equal(ollWorkbook.sheets[0].rows[1][2],'1');
  assert.equal(ollWorkbook.sheets[1].name,'Liste des type Erreurs');
  assert.equal(ollWorkbook.sheets[2].name,'Explication type Erreurs');
  assert.equal(ollWorkbook.sheets[3].name,'Bilan automatisé');
  assert.equal(ollWorkbook.sheets[3].rows[0][0],'GALLICASOFT — BILAN PUREMENT AUTOMATISÉ');

  const syntheticReco = {
    entries: [
      { line: 2, reference: 'A_19100101', dateKey: '19100101', pages: 6, cote: 'P 015', title: 'Titre test', collectionKey: 'p015' },
      { line: 3, reference: 'A_19100102', dateKey: '19100102', pages: 8, cote: 'P 015', title: 'Titre test', collectionKey: 'p015' },
    ],
    diagnostics: { sheetName: 'Récolement test' },
  };
  const syntheticState = {
    entries: [
      { line: 2, id: '1', dateKey: '19100101', tomaison: 'Année 1 Numéro 1', validPages: 6, cote: 'P 015', title: 'Titre test', origin: 'Bibliothèque', url: 'https://gallica.bnf.fr/ark:/12148/test1', collectionKey: 'p015' },
      { line: 3, id: '2', dateKey: '19100102', tomaison: 'Année 1 Numéro 2', validPages: 4, cote: 'P 015', title: 'Titre test', origin: 'Bibliothèque', url: 'https://gallica.bnf.fr/ark:/12148/test2', collectionKey: 'p015' },
      { line: 4, id: '3', dateKey: '', tomaison: 'Année 1 Numéro 3', validPages: 2, cote: 'P 015', title: 'Titre test', origin: 'Bibliothèque', url: 'https://gallica.bnf.fr/ark:/12148/test3', collectionKey: 'p015' },
    ],
    excluded: 0,
    diagnostics: { sheetName: 'État test' },
  };
  const syntheticResult = api.compareData(syntheticReco, syntheticState);
  assert.equal(syntheticResult.summary.pageMismatchCount, 1);
  assert.equal(syntheticResult.summary.blankStateDates, 1);
  assert.equal(syntheticResult.summary.missingCount, 0);
  assert.equal(syntheticResult.summary.unexpectedCount, 0);
  assert.equal(syntheticResult.summary.regularityBreakCount, 0);
  assert.equal(syntheticResult.summary.tomaisonIssueCount, 0);
  assert.ok(syntheticResult.anomalies.some(item => item.type === 'ECART_PAGES'));
  assert.ok(syntheticResult.anomalies.some(item => item.type === 'DATE_GALLICA_ABSENTE'));

  // Les contrôles documentaires doivent suivre les incohérences prioritaires.
  const sortedReco = {
    entries: [
      {line:2,reference:'A_19301201',dateKey:'19301201',pages:4,cote:'P 015',title:'Titre test',collectionKey:'p015'},
      {line:3,reference:'A_19310201',dateKey:'19310201',pages:4,cote:'P 015',title:'Titre test',collectionKey:'p015'},
      {line:4,reference:'A_19500101',dateKey:'19500101',pages:4,cote:'P 015',title:'Titre test',collectionKey:'p015'}
    ],diagnostics:{sheetName:'Récolement test'}
  };
  const sortedState = {
    entries: [
      {line:2,id:'1',dateKey:'19301201',tomaison:'Année 31 Numéro 79',validPages:4,cote:'P 015',title:'Titre test',origin:'Bibliothèque',url:'https://gallica.bnf.fr/ark:/12148/test1',collectionKey:'p015'},
      {line:3,id:'2',dateKey:'19310201',tomaison:'Année 45 Numéro 81',validPages:4,cote:'P 015',title:'Titre test',origin:'Bibliothèque',url:'https://gallica.bnf.fr/ark:/12148/test2',collectionKey:'p015'},
      {line:4,id:'3',dateKey:'19500101',tomaison:'',validPages:4,cote:'P 015',title:'Titre test',origin:'Bibliothèque',url:'https://gallica.bnf.fr/ark:/12148/test3',collectionKey:'p015'}
    ],excluded:0,diagnostics:{sheetName:'État test'}
  };
  const prioritized = api.compareData(sortedReco,sortedState);
  const tomaisonAnomalies = prioritized.anomalies.filter(item=>item.type.startsWith('TOMAISON_'));
  assert.equal(tomaisonAnomalies.length,2);
  assert.equal(tomaisonAnomalies[0].type,'TOMAISON_CHRONOLOGIE');
  assert.equal(tomaisonAnomalies[0].number,1);
  assert.equal(tomaisonAnomalies[1].type,'TOMAISON_ABSENTE');
  assert.ok(tomaisonAnomalies[1].finding.includes('Vérifier si elle figure sur le fascicule'));
  assert.equal(prioritized.summary.pageMismatchCount,0);
  assert.equal(prioritized.summary.missingCount,0);

  const workbookBytes = api.buildResultsWorkbook(
    syntheticResult,
    api.createManualSample(syntheticResult.integrated, 2),
  );
  assert.equal(workbookBytes[0], 0x50);
  assert.equal(workbookBytes[1], 0x4b);
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gallicasoft-test-'));
  const workbookPath = path.join(tempDir, 'resultats.xlsx');
  fs.writeFileSync(workbookPath, workbookBytes);
  execFileSync('unzip', ['-t', workbookPath], { stdio: 'pipe' });

  const recoPath = process.argv[2];
  const statePath = process.argv[3];
  if (recoPath && statePath) {
    const recoWorkbook = await api.readWorkbookFile(fileLike(recoPath));
    const stateWorkbook = await api.readWorkbookFile(fileLike(statePath));
    const recoIndex = api.detectSheetIndex(recoWorkbook, 'reco');
    const stateIndex = api.detectSheetIndex(stateWorkbook, 'gallica');
    assert.equal(recoWorkbook.sheets[recoIndex].name, 'Feuil1');
    assert.equal(stateWorkbook.sheets[stateIndex].name, 'BEP');
    const reco = api.parseRecoSheet(recoWorkbook.sheets[recoIndex]);
    const state = api.parseGallicaSheet(stateWorkbook.sheets[stateIndex], true);
    const result = api.compareData(reco, state);
    assert.equal(reco.entries.length, 5447);
    assert.equal(state.entries.length, 5446);
    assert.equal(result.summary.documentDelta, -1);
    assert.equal(result.summary.missingCount, 35);
    assert.equal(result.summary.unexpectedCount, 0);
    assert.equal(result.summary.blankStateDates, 34);
    assert.equal(result.summary.pageMismatchCount, 2);
    assert.equal(result.summary.expectedPages, 26106);
    assert.equal(result.summary.validPages, 26092);
    assert.equal(result.summary.pageDelta, -14);
    assert.equal(result.summary.tomaisonIssueCount, 307);
    assert.equal(result.summary.blankTomaisonCount, 45);
    assert.equal(result.summary.tomaisonStructureCount, 75);
    assert.equal(result.summary.tomaisonChronologyCount, 232);
    assert.equal(result.summary.anomalyCount, 378);
    assert.equal(result.titleSummaries[0].periodicity, 'Quotidien');
    assert.ok(result.summary.regularityBreakCount > 0);
    const mismatchDates = [...result.anomalies]
      .filter(item => item.type === 'ECART_PAGES')
      .map(item => item.dateExpected)
      .sort();
    assert.deepEqual(mismatchDates, ['19180605', '19200321']);
    fs.writeFileSync(
      workbookPath,
      api.buildResultsWorkbook(result, api.createManualSample(result.integrated, 10)),
    );
    execFileSync('unzip', ['-t', workbookPath], { stdio: 'pipe' });
    console.log(JSON.stringify(result.summary));
  }

  console.log('Tests GALLICASOFT : OK');
  console.log(workbookPath);
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
