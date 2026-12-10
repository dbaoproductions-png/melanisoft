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
assert.match(html, /body\{margin:0;background:#ffffff/,'Le fond de page doit être blanc pur');
assert.match(html, /--burgundy:#64162d/,'La couleur principale doit être un bordeaux profond');
assert.match(html, /header\{background:var\(--burgundy\)/,'Le bandeau doit être bordeaux');
assert.match(html, /<table class="review-table"><thead><tr><th scope="col">Identification<\/th><th scope="col">Document<\/th><th scope="col">Constat \/ point à vérifier<\/th><th scope="col">Validation<\/th><th scope="col">Réfection OLL<\/th>/,'Le tableau de vérification comporte cinq colonnes');
assert.match(html, /#anomalies table\{table-layout:fixed;width:100%;min-width:0\}/,'Pas de largeur minimale forcée pour les vérifications');
assert.match(html, /#anomalies\.table-wrap\{max-height:none;min-height:0;overflow:visible;/,'Aucun défilement interne au tableau de vérification');
assert.doesNotMatch(html, /id="sampleSize"[^>]*value="10"/,'Pas de taille fixe de dix fascicules');
assert.match(html, /\.layout\.wide-view>\.sidebar\{display:none\}/,'Le mode pleine largeur masque la navigation');
assert.match(html, /id="toggleWideView" aria-pressed="false"/);
assert.match(html, /id="toggleReviewWidth" aria-pressed="false"/);
assert.match(html, /th\{position:sticky;top:0;background:var\(--burgundy\)/,'Les tableaux utilisent le bordeaux');
assert.doesNotMatch(html, /background:#f6faf7/,'Aucun fond général vert pâle ne doit subsister');

assert.doesNotMatch(html, /ÉDITION VERTE — 29 JUILLET 2026/);
assert.match(html, /<aside class="sidebar">[\s\S]*?<nav aria-label="Navigation dans le contrôle">/);
const navigationLabels = [...html.matchAll(/<a class="navlink" href="#[^"]+"><strong>([^<]+)<\/strong><span>\d{2}<\/span><\/a>/g)]
  .map(match => match[1]);
assert.deepEqual(navigationLabels, [
  'Fichiers à comparer',
  'Paramètres du contrôle',
  'Synthèse du contrôle',
  'Contrôles effectués automatiquement',
  'Tableau unifié de vérification',
  'Exporter les résultats',
]);
assert.match(html, /\.layout\{display:grid;grid-template-columns:245px minmax\(0,1fr\)/);
assert.match(html, /@media\(max-width:850px\)\{[\s\S]*?\.sidebar\{position:static\}/);

const elements = new Map();
function element(id) {
  if (!elements.has(id)) {
    elements.set(id, {
      id,
      value: '',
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
  assert.equal(api.parseGallicaDate(3771), '19100428');
  for(const [serial,expected] of [[1,'19000101'],[31,'19000131'],[32,'19000201'],[59,'19000228'],[60,''],[61,'19000301'],[59.75,'19000228']]){
    assert.equal(api.parseGallicaDate(serial),expected);
    assert.equal(api.parseGallicaDate(String(serial)),expected);
  }
  assert.equal(api.parseGallicaDate('28/04/1910'), '19100428');
  assert.equal(api.parseGallicaDate('1910/04/28'), '19100428');
  assert.equal(api.parseGallicaDate('02/01/1910-03/01/1910'), '19100102-19100103');
  assert.equal(api.parseGallicaDate('31/02/1910'), '');

  const provider = api.parseProviderRef('FRB315556101_P015_1910_1_19100102-19100103.pdf');
  assert.equal(provider.dateKey, '19100102-19100103');
  assert.equal(provider.cote, 'P015');
  assert.equal(provider.sourceCode, 'FRB315556101');
  assert.equal(api.parseProviderRef('FRB315556101_P015_1910_1_19100101_bis').bis, true);

  // Recette des évolutions du croisement documentaire (8 décembre 2026).
  const crossReco=(date,issue,pages,line)=>({dateKey:date,issueRaw:String(issue),pages,line,reference:'REF_'+date,cote:'PAR 1',title:'Test',collectionKey:'par1',bis:''});
  const crossGal=(date,issue,pages,line)=>({dateKey:date,tomaison:'Année 1 Numéro '+issue,validPages:pages,line,id:String(line),cote:'PAR 1',title:'Test',origin:'Test',url:'https://gallica.bnf.fr/ark:/12148/test'+line,collectionKey:'par1'});
  const crossCompare=(e,g,a=[],checkTomaison=true)=>api.compareData({entries:e,absentEntries:a,diagnostics:{sheetName:'reco'}},{entries:g,excluded:0,diagnostics:{sheetName:'gallica'}},{checkTomaison});
  let cross=crossCompare([crossReco('19200101',1,2,1),crossReco('19200102',2,2,2)],[crossGal('19200101',9,2,1),crossGal('19200102',2,2,2)]);
  assert.equal(cross.summary.issueCompared,2);
  assert.equal(cross.summary.issueDivergent,1);
  assert.ok(cross.anomalies.some(a=>a.type==='TOMAISON_NUMERO_DIVERGENT'&&a.priorityRank===0));
  cross=crossCompare([crossReco('19200101',1,2,1)],[crossGal('19200101-19910102',1,2,1)]);
  assert.equal(cross.summary.matchedExpectedCount,0);
  assert.equal(cross.summary.invalidStateRanges,1);
  assert.equal(cross.candidates.length,1);
  cross=crossCompare([crossReco('19200101',1,2,1),crossReco('19200102',2,2,2)],[crossGal('19200101-19200102',1,2,1),crossGal('19200102-19200103',2,2,2)]);
  assert.equal(cross.summary.matchedExpectedCount,2);
  assert.equal(cross.summary.matchedStateCount,2);
  assert.equal(cross.summary.rangeStartMatchCount,2,'Les plages concordantes restent tracées');
  assert.equal(cross.summary.anomalyCount,0,'Un rapprochement concordant ne crée pas de constat individuel');
  assert.equal(cross.rangeStartMatches.length,2);
  assert.ok(cross.controls.some(c=>c.name.startsWith('Rapprochements par début de plage')&&c.count===2&&c.status==='OK'));
  assert.match(new TextDecoder().decode(api.buildResultsWorkbook(cross,[])),/Plages_rapprochees/);
  cross=crossCompare([crossReco('19200102',2,4,2)],[crossGal('19200101',1,2,1),crossGal('19200102',2,2,2)],[{...crossReco('19200101',1,0,1),observation:'Document manquant'}]);
  assert.equal(cross.summary.compensationCount,1);
  assert.equal(cross.compensationCases[0].gap,-1);
  cross=crossCompare([crossReco('19200101',1,2,1)],[crossGal('19200101-19200102',1,2,1)],[crossReco('19200102',2,0,2)]);
  assert.equal(cross.summary.absentCoveredCount,1);
  assert.equal(cross.summary.absentPresentCount,0);
  assert.equal(cross.summary.absentInformationCount,1);
  assert.equal(cross.summary.absentTargetedSampleCount,1);
  assert.ok(!cross.anomalies.some(a=>a.type==='ABSENCE_COUVERTURE_A_VERIFIER'));
  assert.ok(cross.absenceLinks[0].informationOnly);
  assert.match(api.summaryNoteHtml(cross),/Contrôle ciblé des dates déclarées absentes/);
  cross=crossCompare([crossReco('19200101',1,2,1)],[crossGal('19200101-19200102',1,3,1)],[crossReco('19200102',2,0,2)]);
  assert.equal(cross.summary.absentInformationCount,0);
  assert.ok(cross.anomalies.some(a=>a.type==='ABSENCE_COUVERTURE_A_VERIFIER'));
  // Les suffixes ne sont ni supprimés ni assimilés à un numéro simple.
  const suffixReco=[crossReco('18821130',144,4,1),crossReco('18821202','144BIS',4,2),crossReco('18821203',145,4,3)];
  const suffixGal=[crossGal('18821130',144,4,1),crossGal('18821202','144BIS',4,2),crossGal('18821203',145,4,3)];
  const suffixResult=crossCompare(suffixReco,suffixGal);
  assert.equal(suffixResult.summary.tomaisonIssueCount,0);
  assert.equal(suffixResult.tomaisonChecks.find(c=>c.item.line===2).number,'144 BIS');
  assert.equal(suffixResult.summary.issueCompared,2);
  // Identifiants voisins : une proposition, jamais un rapprochement strict.
  const undatedReco=[crossReco('18981201',278,4,1),crossReco('18981202',279,4,2),crossReco('18981203',280,4,3)];
  const undatedGal=[crossGal('18981201',278,4,10),{...crossGal('',279,4,11),tomaison:''},crossGal('18981203',280,4,12)];
  const undated=crossCompare(undatedReco,undatedGal);
  assert.equal(undated.summary.undatedCandidateCount,1);
  assert.equal(undated.summary.matchedExpectedCount,2);
  assert.equal(undated.candidates[0].dateExpected,'18981202');
  assert.equal(undated.candidates[0].idGallica,'11');
  assert.ok(undated.verificationGroups.some(g=>g.kind==='Fascicule sans date à identifier'&&g.diagnostic&&g.anomalies.length===3));
  assert.equal(crossCompare(undatedReco,[undatedGal[0],{...undatedGal[1],validPages:5},undatedGal[2]]).summary.undatedCandidateCount,0);
  assert.equal(crossCompare(undatedReco,[undatedGal[0],{...undatedGal[1],id:'99'},undatedGal[2]]).summary.undatedCandidateCount,0);
  const runReco=[1,2,3].map(n=>crossReco('1920010'+n,n,4,n));
  const runGal=[1,2,3].map(n=>crossGal('1920010'+n,n+1,4,n));
  const numberRun=crossCompare(runReco,runGal);
  assert.equal(numberRun.summary.numberShiftSeriesCount,1);
  assert.equal(numberRun.summary.numberShiftSeriesFindings,3);
  assert.ok(api.groupReviewRows(numberRun.anomalies.map(item=>({kind:'anomaly',item})),true).every(r=>r.documentGroupSize===3));
  cross=crossCompare([crossReco('19200101',1,2,1),crossReco('19200102',2,4,2)],[crossGal('19200101',1,3,1),crossGal('19200102',2,3,2)]);
  assert.equal(cross.summary.symmetricPageCount,1);
  assert.equal(cross.symmetricPageCases[0].days,-1);
  cross=crossCompare([crossReco('19200101',1,2,1)],[crossGal('19200101',9,2,1)],[],false);
  assert.equal(cross.summary.issueCompared,0);
  assert.equal(cross.summary.tomaisonIssueCount,0);
  cross=crossCompare([crossReco('19200101',1,2,1),crossReco('19200101',2,3,2)],[crossGal('19200101',9,2,1),crossGal('19200101',2,3,2)]);
  assert.equal(cross.summary.issueCompared,0);
  cross=crossCompare([crossReco('19200101',1,2,1)],[crossGal('19200101',1,2,1)],[crossReco('19200101',1,0,2)]);
  assert.equal(cross.summary.absentAmbiguousCount,1);
  assert.equal(cross.summary.absentPresentCount,0);

  // Dimensionnement ISO niveau II : fascicules, par titre/cote.
  assert.equal(api.isoSampleSize(0),0);
  assert.equal(api.isoSampleSize(1),1);
  assert.equal(api.isoSampleSize(3200),125);
  assert.equal(api.isoSampleSize(3201),200);
  assert.equal(api.isoSampleSize(5609),200);
  const isoLot=Array.from({length:5609},(_,i)=>({line:i+1,id:String(i+1),cote:'PAR 622',title:'Test',collectionKey:'par622'}));
  const isoSample=api.createIsoManualSample(isoLot);
  assert.equal(isoSample.length,200);
  assert.equal(new Set(isoSample.map(x=>x.line)).size,200);
  const otherLot=Array.from({length:80},(_,i)=>({line:6000+i,id:'b'+i,cote:'PAR 2',title:'Second',collectionKey:'par2'}));
  const multiSample=api.createIsoManualSample([...isoLot,...otherLot]);
  assert.equal(multiSample.length,213);
  assert.equal(multiSample.filter(x=>x.cote==='PAR 2').length,13);

  // Recette 2023 : cas synthétiques, aucune donnée métier originale.
  const recHeader=['Titre du périodique','Notice BnF','Cote titre','Etablissement de conservation','Année début','Mois début','Jour début','Numérotation des fascicules','Répertoire','Réf. 1er fichier numérique (JPEG)','Nbre de fichiers produits','Observations','Auxiliaire'];
  const recRow=(date,ref,image,pages,obs='',aux='',n=1)=>['Journal test','https://catalogue.bnf.fr/ark:/12148/cb123456789','FOPER 258','Archives du test',1900,1,date,n,ref,image,pages,obs,aux];
  const rec2023=api.parseRecoSheet({name:'Test',rows:[recHeader,recRow(1,'FRAD001_FOPER258_19000101','FRAD001_FOPER258_19000101_0001.jpg',4),recRow(1,'FRAD001_FOPER258_19000101','',null),recRow(2,'','',null,'Document manquant','FRAD001_FOPER258_19000102'),recRow(3,'','FRAD001_FOPER258_19000103_0001.jpg',4),recRow(4,'FRAD001_FOPER258_19000104_ter','',4),recRow('','FRAD001_FOPER258_1900XXXX','',2)]});
  assert.equal(rec2023.entries.length,4);
  assert.equal(rec2023.absentEntries.length,1);
  assert.equal(rec2023.diagnostics.ignoredRows.length,1);
  assert.equal(rec2023.entries[3].dateKey,'');
  assert.equal(rec2023.entries[3].pages,2);
  assert.equal(rec2023.entries[2].bis,true);
  const recState=(date,line,num=1)=>({dateKey:date,line,id:String(line),title:'Journal test / sous-titre',cote:'FOPER 258/1',collectionKey:'foper2581',sourceArk:'ark:/12148/cb123456789',origin:'Archives du test',tomaison:'Année 1 Numéro '+num,validPages:4,url:'https://gallica.bnf.fr/ark:/12148/test'+line});
  const result2023=api.compareData(rec2023,{entries:[recState('19000101',2),recState('19000103',3),recState('19000104',4)],excluded:0,diagnostics:{sheetName:'Gallica'}});
  assert.equal(result2023.summary.collectionMappingCount,1);
  assert.equal(result2023.summary.matchedExpectedCount,3);
  assert.throws(()=>api.compareData(rec2023,{entries:[{...recState('19000101',2),title:'Autre journal',cote:'FOPER 258/2',collectionKey:'foper2582',sourceArk:'ark:/12148/cb123456780'}],excluded:0,diagnostics:{sheetName:'Gallica'}}),/Collections incompatibles/);
  assert.match(api.reportHtml(result2023,[]),/Audit de lecture du récolement/);
  assert.match(new TextDecoder().decode(api.buildResultsWorkbook(result2023,[])),/Audit_lecture_recolement/);
  const seriesReco=api.parseRecoSheet({name:'Test série',rows:[recHeader,...Array.from({length:6},(_,i)=>recRow(i+1,'FRAD001_FOPER258_1900010'+(i+1),'',4,'','',i+1))]});
  const seriesGal={entries:Array.from({length:6},(_,i)=>recState('1900010'+(i+1),i+2,i+3)),excluded:0,diagnostics:{sheetName:'Gallica'}};
  const series2023=api.compareData(seriesReco,seriesGal);
  assert.equal(series2023.summary.issueDivergent,6);
  assert.equal(series2023.summary.numberShiftSeriesCount,1);
  assert.equal(series2023.summary.numberShiftSeriesFindings,6);
  assert.equal(series2023.summary.verificationGroupCount,1);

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
  // Une mention Numéro seule est normale ; pas de 40 fausses alertes.
  const partial=api.parseTomaison('Numéro 12');
  assert.equal(partial.yearNumber,null);
  assert.equal(partial.issueNumber,12);
  assert.deepEqual([...partial.issues],[]);
  assert.ok(partial.information.some(info=>info.includes('Année non renseignée')));
  assert.ok(api.parseTomaison('Année Numéro 12').issues.some(issue=>issue.includes('Année')));
  const numberOnly=api.analyzeTomaisonEntries(Array.from({length:40},(_,i)=>({
    line:i+2,dateKey:String(1921+Math.floor(i/12))+String(i%12+1).padStart(2,'0')+'01',
    tomaison:'Numéro '+(i+1)
  })));
  assert.equal(numberOnly.issueCount,0,'Une série Numéro sans Année ne doit pas générer d’alertes');
  assert.equal(numberOnly.partialCount,40);
  const numberOnlyDrop=api.analyzeTomaisonEntries([
    {line:2,dateKey:'19230101',tomaison:'Numéro 17'},
    {line:3,dateKey:'19230201',tomaison:'Numéro 18'},
    {line:4,dateKey:'19230301',tomaison:'Numéro 10'},
    {line:5,dateKey:'19230401',tomaison:'Numéro 20'}
  ]);
  assert.equal(numberOnlyDrop.issueCount,1,'Une seule anomalie pour le numéro 10 après le numéro 18');
  assert.equal(numberOnlyDrop.checks[2].chronologyIssue,true);
  assert.equal(numberOnlyDrop.checks[3].chronologyIssue,false);
  const isolatedYear=api.analyzeTomaisonEntries([
    {line:2,dateKey:'18550430',tomaison:'Année 11 Numéro 12'},
    {line:3,dateKey:'18550510',tomaison:'Année 15 Numéro 13'},
    {line:4,dateKey:'18550520',tomaison:'Année 11 Numéro 14'}
  ]);
  assert.equal(isolatedYear.issueCount,1,'L’année isolée 15 doit être signalée, pas l’année 11 suivante');
  assert.equal(isolatedYear.checks[1].chronologyIssue,true);
  assert.equal(isolatedYear.checks[2].chronologyIssue,false);

  // Une notice exprimant seulement l’année n’est pas fautive sans « Numéro ».
  const yearOnly=api.parseTomaison('Année 70');
  assert.equal(yearOnly.yearNumber,70);
  assert.equal(yearOnly.issueNumber,null);
  assert.deepEqual([...yearOnly.issues],[]);
  assert.ok(yearOnly.information.some(info=>info.includes('Numéro non renseigné')));
  const yearsOnlySeries=api.analyzeTomaisonEntries(Array.from({length:66},(_,i)=>({
    line:i+2,dateKey:String(1940+Math.floor(i/16))+String(i%12+1).padStart(2,'0')+'01',
    tomaison:'Année '+(70+Math.floor(i/16))
  })));
  assert.equal(yearsOnlySeries.issueCount,0,'66 années seules ne sont pas 66 anomalies');
  assert.equal(yearsOnlySeries.partialCount,66);
  assert.ok(api.parseTomaison('Année 70 Numéro').issues.some(issue=>issue.includes('Numéro')));
  
  // Feuille de récolement du type PAR599 : « Document absent » en observations,
  // avec date en colonnes Année/Mois/Jour et référence de livraison vide.
  const absentRow=(date,ref,pages,observation='')=>{
    const row=Array(34).fill('');
    row[12]=Number(date.slice(0,4));row[13]=Number(date.slice(4,6));row[14]=Number(date.slice(6,8));
    row[25]=ref;row[28]=pages??'';row[32]=observation;
    return row;
  };
  const headerRow=Array(34).fill('');
  headerRow[9]='Cote titre';
  headerRow[12]='Année début';headerRow[13]='Mois début';headerRow[14]='jour début';
  headerRow[25]='Répertoire';headerRow[28]='Nbre de fichiers produits ';
  headerRow[32]='Observations';
  const recoSheetRows=[
    headerRow,
    ['','Journal test','','','','','','','','PAR/599'],
    absentRow('19171028','FRAD034_PAR599_19171028',4),
    absentRow('19171104','',null,'Document absent'),
    absentRow('19171111','FRAD034_PAR599_19171111',2),
    absentRow('19171201','',null,'Document absent'),
  ];
  const parsedAbsence=api.parseRecoSheet({name:'PAR599',rows:recoSheetRows});
  assert.equal(parsedAbsence.entries.length,2);
  assert.equal(parsedAbsence.absentEntries.length,2);
  assert.equal(parsedAbsence.absentEntries[0].dateKey,'19171104');
  assert.equal(parsedAbsence.absentEntries[0].collectionKey,'par599');
  assert.equal(parsedAbsence.diagnostics.absentDeclared,2);
  const mkJournalState=(dateKey,id,pages)=>({
    line:Number(id),dateKey,id:String(id),validPages:pages,tomaison:'Année 47',
    title:'Journal test',cote:'PAR 599',collectionKey:'par599',
    origin:'Archives départementales',
    url:'https://gallica.bnf.fr/ark:/12148/test'+id
  });
  const resultAbsence=api.compareData(parsedAbsence,{
    entries:[mkJournalState('19171028',1,2),mkJournalState('19171104',2,2),mkJournalState('19171111',3,2)],
    excluded:0,diagnostics:{sheetName:'Gallica test'}
  },{checkTomaison:true});
  assert.throws(()=>api.compareData(parsedAbsence,{
    entries:[{...mkJournalState('19171028',1,2),cote:'PAR 622',collectionKey:'par622'}],
    excluded:0,diagnostics:{sheetName:'information meridionale'}
  },{checkTomaison:false}),error=>
    /Collections incompatibles/.test(error.message)&&/PAR599/.test(error.message)&&
    /PAR622/.test(error.message)&&/feuilles sélectionnées/.test(error.message),
    'Refuser PAR599 comparé à PAR622, même si les dates coïncident');
  assert.doesNotThrow(()=>api.verifyComparableCollections({
    entries:[{cote:'PAR 599'}]
  },{entries:[{cote:'PAR599'}]}));
  assert.match(html, /<details id="qualityReport">/);
  assert.doesNotMatch(html, /<details id="qualityReport" open/);
  assert.match(html, /id="rowOriginFilter"/);
  assert.match(html, /<details id="automaticChecks">/);
  assert.doesNotMatch(html, /<details id="automaticChecks" open/);
  assert.match(html, /id="reviewFilter"/);
  assert.match(html, /id="exportFollowup"/);
  assert.equal(api.REVIEW_STATES.length,5);
  const families=api.groupAutomaticControls([
    {domain:'Sources',name:'A'}, {domain:'Exhaustivité',name:'B'},
    {domain:'Pages',name:'C'}, {domain:'Tomaison',name:'D'},
    {domain:'Dates',name:'E'}, {domain:'Métadonnées',name:'F'}
  ]);
  assert.equal(families.length,6);
  const originalAnomaly=resultAbsence.anomalies[0];
  const savedReview=api.anomalyIdentity(originalAnomaly);
  assert.equal(typeof savedReview,'string');
  assert.equal(api.followupScope(resultAbsence),api.followupScope(resultAbsence));
  assert.equal(typeof api.makeFollowupData(resultAbsence).scope,'string');
  assert.throws(()=>api.restoreFollowup({format:'gallicasoft-suivi-v1',scope:'autre-corpus',reviews:[]},resultAbsence),/ne correspond pas/);
  const restoredReview=api.restoreFollowup({
    format:'gallicasoft-suivi-v1',scope:api.followupScope(resultAbsence),
    reviews:[{key:api.anomalyIdentity(resultAbsence.anomalies[0]),status:'Contrôlé — conforme'}]
  },resultAbsence);
  assert.equal(restoredReview,1);
  assert.ok(api.makeFollowupData(resultAbsence).reviews.some(row=>row.status==='Contrôlé — conforme'));
  assert.ok(api.buildResultsWorkbook(resultAbsence,[]).length>0);
  const sourceSample={id:resultAbsence.anomalies.find(a=>a.id)?.id||'2',
    cote:'PAR 599',dateKey:'19171104',url:'https://gallica.bnf.fr/ark:/12148/test2',
    line:3,sampleNumber:1,tomaison:'Année 47',result:'Non vérifié',comment:''};
  const mergedRows=api.unifiedReviewRows(resultAbsence,[sourceSample]);
  assert.equal(mergedRows.length,resultAbsence.anomalies.length,
    'Un fascicule échantillonné déjà présent dans les anomalies ne doit pas créer de doublon');
  assert.equal(mergedRows.filter(row=>row.sample).length,1);
  assert.equal(api.sampleIdentity(sourceSample),api.sampleIdentity({...sourceSample,sampleNumber:99}),
    'Les clés de suivi ne doivent pas dépendre du tirage ou du numéro d’affichage');
  // Réimport JSON : retrouver le tirage de l'échantillon et ses décisions.
  context.__sampleRowForTest={...resultAbsence.integrated[0],sampleNumber:1,
    result:'Non vérifié',comment:''};
  vm.runInContext('appState.manualSample=[__sampleRowForTest]; appState.sampleReviews=new Map(); appState.sampleComments=new Map();',context);
  const sampleKey=api.sampleIdentity(context.__sampleRowForTest);
  const followupWithSample={
    format:'gallicasoft-suivi-v1',scope:api.followupScope(resultAbsence),
    reviews:[],sampleSelection:[sampleKey],
    samples:[{key:sampleKey,status:'Contrôlé — conforme',comment:'Contrôle visuel effectué'}]
  };
  const importedCount=api.restoreFollowup(followupWithSample,resultAbsence);
  assert.equal(importedCount,1);
  const exportedFollowup=api.makeFollowupData(resultAbsence);
  assert.equal(exportedFollowup.sampleSelection[0],sampleKey);
  assert.equal(exportedFollowup.samples[0].status,'Contrôlé — conforme');
  assert.equal(exportedFollowup.samples[0].comment,'Contrôle visuel effectué');
  vm.runInContext('appState.manualSample=[]; appState.sampleReviews=new Map(); appState.sampleComments=new Map();',context);
  assert.equal(resultAbsence.summary.expectedCount,2,'Les lignes « absent » ne sont pas des références livrées');
  assert.equal(resultAbsence.summary.integratedCount,3);
  assert.equal(resultAbsence.summary.absentDeclaredCount,2);
  assert.equal(resultAbsence.summary.absentPresentCount,1);
  assert.equal(resultAbsence.summary.absentNotFoundCount,1);
  assert.match(api.explainCoverage(resultAbsence.summary),/Les 2 fascicules livrés ont tous été retrouvés dans Gallica/);
  assert.match(api.explainCoverage(resultAbsence.summary),/reste à vérifier|restent à vérifier/);
  assert.match(api.explainUncontestedAbsences(resultAbsence.summary),/Aucune anomalie d’intégration détectée/);
  assert.match(api.explainCoverage({...resultAbsence.summary,unmatchedReferences:1}),/Un fascicule livré reste à retrouver/);
  assert.equal(api.explainUncontestedAbsences({...resultAbsence.summary,absentNotFoundCount:0}),'');

  assert.equal(resultAbsence.summary.unexpectedCount,1);
  assert.equal(resultAbsence.summary.compensationCount,1);
  assert.equal(resultAbsence.summary.multipleFindingGroupCount,1);
  assert.equal(resultAbsence.summary.verificationGroupCount,resultAbsence.summary.anomalyCount-1,
    'Un couple lié constitue un dossier mais les deux constats sont conservés');
  const grouped=resultAbsence.verificationGroups.find(group=>group.kind==='Compensation possible');
  assert.ok(grouped);
  assert.equal(grouped.numbers.length,2);
  assert.ok(grouped.anomalies.some(item=>item.type==='ECART_PAGES'));
  assert.ok(grouped.anomalies.some(item=>item.type==='DECLARE_ABSENT_PRESENT'));
  assert.equal(grouped.anomalies[0].verificationGroup,grouped.id);
  assert.equal(grouped.anomalies[1].verificationGroup,grouped.id);
  assert.equal(new Set(resultAbsence.verificationGroups.flatMap(group=>group.numbers)).size,
    resultAbsence.summary.anomalyCount,'Chaque constat doit appartenir à un dossier unique');

  assert.equal(resultAbsence.summary.pageMismatchCount,1,'Le déficit initial reste une anomalie');
  assert.equal(resultAbsence.summary.pageDelta,0,'Un total global équilibré ne masque pas les écarts individuels');
  assert.equal(resultAbsence.summary.tomaisonIssueCount,0,'Année seule non fautive');
  assert.equal(resultAbsence.summary.tomaisonPartialCount,3);
  assert.ok(resultAbsence.anomalies.some(a=>a.type==='DECLARE_ABSENT_PRESENT'));
  assert.ok(!resultAbsence.anomalies.some(a=>a.type==='INTEGRE_NON_ATTENDU'));
  assert.equal(resultAbsence.compensationCases[0].pages,2);
  assert.equal(resultAbsence.compensationCases[0].absentState.id,'2');
  assert.ok(html.includes("paragraph('Fascicules signalés manquants'"),'Le résumé doit distinguer les absences déclarées des anomalies');
  assert.ok(html.includes('Exhaustivité.</strong>'),'La synthèse doit être organisée par domaine');
  assert.ok(html.includes('Compensations de pages possibles'),'Le rapport doit rendre les hypothèses visibles');
  assert.equal(resultAbsence.absenceLinks.filter(a=>a.status==='Présent dans Gallica').length,1);
  assert.equal(resultAbsence.absenceLinks.filter(a=>a.status==='Non retrouvé dans Gallica').length,1);
  assert.ok(resultAbsence.anomalies.some(a=>a.type==='ECART_PAGES'&&a.finding.includes('Hypothèse de répartition de pages')));
  assert.equal(resultAbsence.controls.find(c=>c.name==='Répartition des pages et absences déclarées').count,1);

  const absentBook=api.buildResultsWorkbook(resultAbsence,[]);
  const absentZip=Buffer.from(absentBook);
  assert.ok(absentZip.includes(Buffer.from('Absences_declarees')));
  assert.ok(absentZip.includes(Buffer.from('Compensations_pages')));
  assert.ok(absentZip.includes(Buffer.from('Dossiers_verification')));


  // Plage aberrante : aucune date 1922 ne peut être « couverte » par 1922-1991.
  assert.match(api.dateRangeProblem('19221101-19911102'),/supérieure à 366 jours/);
  assert.match(api.dateRangeProblem('19221102-19221101'),/précède le début/);
  assert.equal(api.dateRangeProblem('19221101-19221201'),'');
  const sourceRange={entries:[{line:2,reference:'REF_19221101',dateKey:'19221101',pages:2,cote:'PAR 622',
    title:'Information méridionale',collectionKey:'par622'}],diagnostics:{sheetName:'PAR622'}};
  const stateRange={entries:[{...mkJournalState('19221101-19911102',100,2),
    cote:'PAR 622',collectionKey:'par622'}],diagnostics:{sheetName:'information meridionale'},excluded:0};
  const rangeResult=api.compareData(sourceRange,stateRange,{checkTomaison:false});
  assert.equal(rangeResult.summary.invalidStateRanges,1);
  assert.equal(rangeResult.summary.matchedExpectedCount,0);
  assert.ok(rangeResult.anomalies.some(a=>a.type==='DATE_PLAGE_SUSPECTE'));
  assert.ok(rangeResult.anomalies.some(a=>a.type==='ATTENDU_NON_INTEGRE'));

  // Deux fascicules correctement datés avec déficit puis excédent exact :
  // une seule situation, mais toujours deux anomalies de pages.
  const sourcePages={entries:[
    {line:2,reference:'REF_19210910',dateKey:'19210910',pages:3,cote:'PAR 622',title:'Information méridionale',collectionKey:'par622'},
    {line:3,reference:'REF_19210911',dateKey:'19210911',pages:1,cote:'PAR 622',title:'Information méridionale',collectionKey:'par622'}
  ],diagnostics:{sheetName:'PAR622'}};
  const statePages={entries:[
    {...mkJournalState('19210910',101,2),cote:'PAR 622',collectionKey:'par622'},
    {...mkJournalState('19210911',102,2),cote:'PAR 622',collectionKey:'par622'}
  ],excluded:0,diagnostics:{sheetName:'information meridionale'}};
  const pagesResult=api.compareData(sourcePages,statePages,{checkTomaison:false});
  assert.equal(pagesResult.summary.pageMismatchCount,2);
  assert.equal(pagesResult.summary.pageDelta,0);
  assert.equal(pagesResult.summary.symmetricPageCount,1);
  const related=pagesResult.verificationGroups.find(g=>g.kind==='Compensation de pages entre fascicules');
  assert.ok(related);
  assert.equal(related.numbers.length,2);
  assert.equal(pagesResult.summary.verificationGroupCount,pagesResult.summary.anomalyCount-1);
  const symmetricBook=Buffer.from(api.buildResultsWorkbook(pagesResult,[]));
  assert.ok(symmetricBook.includes(Buffer.from('Compensations_entre_fascicules')));

  // Trois alertes chronologiques proches sur le même titre : un dossier
  // collectif sans perte des trois constats de tomaison.
  const sourceT={entries:[1,2,3].map((n)=>({
    line:n+1,reference:'REF_1933080'+n,dateKey:'1933080'+n,pages:2,
    cote:'PAR 622',title:'Information méridionale',collectionKey:'par622'
  })),diagnostics:{sheetName:'PAR622'}};
  const stateT={entries:[1,2,3].map((n)=>({
    ...mkJournalState('1933080'+n,200+n,2),cote:'PAR 622',collectionKey:'par622',
    tomaison:'Année 57 Numéro 100'
  })),excluded:0,diagnostics:{sheetName:'information meridionale'}};
  const tomResult=api.compareData(sourceT,stateT,{checkTomaison:true});
  // Les deux numéros répétés constituent deux alertes ; la troisième
  // alerte supplémentaire provient d'une régression introduite dans la notice.
  assert.equal(tomResult.summary.tomaisonIssueCount,2);
  assert.equal(tomResult.summary.anomalyCount,2);
  const sourceSeries={entries:[1,2,3,4].map(n=>({
    line:n+1,reference:'REF_1933081'+n,dateKey:'1933081'+n,pages:2,
    cote:'PAR 622',title:'Information méridionale',collectionKey:'par622'
  })),diagnostics:{sheetName:'PAR622'}};
  const stateSeries={entries:[1,2,3,4].map(n=>({
    ...mkJournalState('1933081'+n,300+n,2),cote:'PAR 622',collectionKey:'par622',
    tomaison:'Année 57 Numéro 100'
  })),excluded:0,diagnostics:{sheetName:'information meridionale'}};
  const seriesResult=api.compareData(sourceSeries,stateSeries,{checkTomaison:true});
  assert.equal(seriesResult.summary.tomaisonIssueCount,3);
  assert.equal(seriesResult.summary.anomalyCount,3);
  const tomGroup=seriesResult.verificationGroups.find(g=>g.kind==='Série de tomaisons à vérifier');
  assert.ok(tomGroup,'Une série d’alertes contiguës doit former un dossier');
  assert.equal(tomGroup.numbers.length,3,'Tous les constats de la série doivent rester traçables');
  assert.equal(seriesResult.summary.verificationGroupCount,1);


  const chronologicalTomaisons = api.analyzeTomaisonEntries([
    { line: 2, dateKey: '19100101', tomaison: 'Année 1 Numéro 10' },
    { line: 3, dateKey: '19100102', tomaison: 'Année 1 Numéro 9' },
  ]);
  assert.equal(chronologicalTomaisons.chronologyCount, 1);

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
  assert.equal(syntheticResult.summary.fullCoverage,false,'Un document Gallica non rapproché empêche de conclure à l’exhaustivité');
  assert.equal(syntheticResult.summary.blankStateDates, 1);
  assert.equal(syntheticResult.summary.missingCount, 0);
  assert.equal(syntheticResult.summary.unexpectedCount, 0);
  assert.equal(syntheticResult.summary.regularityBreakCount, 0);
  assert.equal(syntheticResult.summary.tomaisonIssueCount, 0);
  assert.equal(api.OLL_CODES.length, 37, 'Le référentiel OLL comporte 37 codes.');
  assert.deepEqual([...api.OLL_HEADERS], [
    'ID DOC NUM', 'Ark Gallica', 'N°Image (pas N° de page)', 'Code Erreur',
    'Commentaire', 'Type réfection', 'Prestation réfection ', 'Contrôlé par',
    'Traité par ', 'Rejet à faire O/N', 'Prestation 714 Rejet réalisé N°de BCAT',
  ]);
  assert.equal(api.suggestOLLCode({type:'DATE_GALLICA_ABSENTE'}), 'CA000302');
  assert.equal(api.suggestOLLCode({type:'ECART_PAGES'}), '');
  const tomaisonSkipped = api.compareData(syntheticReco, syntheticState, {checkTomaison:false});
  assert.equal(tomaisonSkipped.summary.checkTomaison, false);
  assert.equal(tomaisonSkipped.summary.tomaisonIssueCount, 0);
  assert.equal(tomaisonSkipped.controls.find(item=>item.domain==='Tomaison').status, 'NON RÉALISÉ');
  assert.ok(html.indexOf('id="exports"') > html.indexOf('id="manuel"'));
  assert.ok(html.indexOf('id="exportExcel"') > html.indexOf('id="manuel"'));
  assert.ok(html.indexOf('id="exportReport"') > html.indexOf('id="manuel"'));
  assert.equal((html.match(/id="exportExcel"/g) || []).length, 1);
  assert.equal((html.match(/id="exportReport"/g) || []).length, 1);
  assert.ok(syntheticResult.anomalies.some(item => item.type === 'ECART_PAGES'));
  assert.ok(syntheticResult.anomalies.some(item => item.type === 'DATE_GALLICA_ABSENTE'));


  // Deux fascicules rattachés à une seule plage Gallica + date intérieure à la plage.
  const rangeReco={
    entries:[
      {line:2,reference:'FRAD009_2PER13_19380301',dateKey:'19380301',pages:5,title:'L Ariéjo',cote:'2PER13',collectionKey:'2per13'},
      {line:3,reference:'FRAD009_2PER13_19380315',dateKey:'19380315',pages:5,title:'L Ariéjo',cote:'2PER13',collectionKey:'2per13'},
      {line:4,reference:'FRAD009_2PER13_19370401',dateKey:'19370401',pages:4,title:'L Ariéjo',cote:'2PER13',collectionKey:'2per13'},
    ],diagnostics:{sheetName:'Récolement'}
  };
  const mkState=(dateKey,pages,id)=>({
    line:id,dateKey,validPages:pages,id:String(id),title:'L Ariéjo',
    cote:'2PER13',tomaison:'Année 37 Numéro '+id,origin:'Archives',
    url:'https://gallica.bnf.fr/ark:/12148/test'+id,collectionKey:'2per13'
  });
  const rangeState={
    entries:[mkState('19380301-19380331',10,10),mkState('19370331-19370430',4,11)],
    excluded:0,diagnostics:{sheetName:'État Gallica'}
  };
  const joined=api.compareData(rangeReco,rangeState,{checkTomaison:false});
  assert.equal(joined.summary.expectedCount,3);
  assert.equal(joined.summary.integratedCount,2);
  assert.equal(joined.summary.matchedExpectedCount,3);
  assert.equal(joined.summary.matchedStateCount,2);
  assert.equal(joined.summary.groupedDocuments,1);
  assert.equal(joined.summary.fullCoverage,true,'Deux fascicules dans un même document ne doivent pas créer une fausse erreur de quantité');
  assert.equal(joined.summary.unmatchedReferences,0);
  assert.equal(joined.summary.unmatchedDocuments,0);
  assert.equal(joined.summary.groupingDifference,1);
  assert.equal(joined.summary.documentDelta,-1,'L’écart brut reste tracé');
  const adjusted=joined.controls.find(item=>item.name==='Bilan des rapprochements récolement / Gallica');
  assert.ok(adjusted);
  assert.equal(adjusted.status,'OK');
  assert.equal(adjusted.count,0);
  assert.match(adjusted.detail,/sous réserve/i);
  const groupingControl=joined.controls.find(item=>item.name==='Regroupements de fascicules à confirmer');
  assert.equal(groupingControl.status,'ALERTE');
  assert.equal(groupingControl.count,1);
  assert.equal(joined.summary.rangeDateOffsets,1);
  assert.equal(joined.summary.missingCount,0);
  assert.equal(joined.summary.unexpectedCount,0);
  assert.equal(joined.summary.pageMismatchCount,0);
  assert.equal(joined.summary.regularityBreakCount,0);
  assert.deepEqual([...joined.anomalies.map(item=>item.type)].sort(),['DATE_DANS_PLAGE','GROUPEMENT_FASCICULES']);


  // Décalages proches : quatre cas dont trois cas à -1 jour, sans confirmer d'erreur.
  const sourceCandidate=(dateKey,pages,line)=>({
    dateKey,pages,line,reference:'TEST_'+dateKey,cote:'P015',title:'Hebdomadaire test',collectionKey:'p015'
  });
  const stateCandidate=(dateKey,pages,line)=>({
    dateKey,validPages:pages,line,id:'doc'+line,url:'https://gallica.bnf.fr/ark:/12148/test'+line,
    cote:'P015',title:'Hebdomadaire test',collectionKey:'p015',origin:'Bibliothèque'
  });
  const nearExpected=[
    sourceCandidate('19000106',4,1),sourceCandidate('19000113',4,2),
    sourceCandidate('19000120',4,3),sourceCandidate('19000201',6,4)
  ];
  const nearStates=[
    stateCandidate('19000105',4,11),stateCandidate('19000112',4,12),
    stateCandidate('19000119',4,13),stateCandidate('19000203',6,14)
  ];
  const probable=api.suggestNearbyMatches(nearExpected,nearStates);
  assert.equal(probable.length,4,'Chaque candidat unique doit figurer une seule fois');
  assert.equal(probable[0].delta,-1);
  assert.equal(probable[3].delta,2);
  const sequences=api.detectSystematicShifts(probable);
  assert.equal(sequences.length,1);
  assert.equal(sequences[0].count,3);
  assert.equal(sequences[0].delta,-1);
  assert.equal(api.suggestNearbyMatches([sourceCandidate('19000101',4,1)],
    [stateCandidate('19000102',5,1)]).length,0,'Pagination différente : aucune suggestion');
  assert.equal(api.suggestNearbyMatches([sourceCandidate('19000101',4,1)],
    [stateCandidate('19000112',4,1)]).length,0,'Décalage supérieur à 7 jours : aucune suggestion');
  assert.equal(api.suggestNearbyMatches([sourceCandidate('19000101',4,1)],
    [stateCandidate('18991231',4,1),stateCandidate('19000102',4,2)]).length,0,
    'Distance ex aequo : ne pas inventer de rapprochement certain');
  const nearbyReco={entries:nearExpected,diagnostics:{sheetName:'Récolement'}};
  const nearbyGal={entries:nearStates.map(entry=>({...entry,tomaison:'Année 1 Numéro 3'})),
    excluded:0,diagnostics:{sheetName:'Gallica'}};
  const nearbyResult=api.compareData(nearbyReco,nearbyGal,{checkTomaison:false});
  assert.equal(nearbyResult.summary.candidateCount,4);
  assert.equal(nearbyResult.summary.systematicShiftCount,1);
  assert.equal(nearbyResult.summary.missingCount,4,'Les candidats ne doivent pas effacer les alertes');
  assert.equal(nearbyResult.summary.unexpectedCount,4);
  assert.equal(nearbyResult.summary.pageMismatchCount,0);
  assert.equal(nearbyResult.summary.matchedExpectedCount,0);
  assert.equal(nearbyResult.summary.fullCoverage,false,'Les correspondances proposées ne doivent pas être considérées comme confirmées');
  assert.equal(nearbyResult.controls.find(item=>item.name==='Bilan des rapprochements récolement / Gallica').status,'ALERTE');
  assert.equal(nearbyResult.candidates.length,4);
  assert.ok(html.includes('id="candidateMatches"'));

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
  const bookList=execFileSync('unzip',['-p',workbookPath,'xl/workbook.xml'],{encoding:'utf8'});
  assert.match(bookList,/name="Bilan_automatise"/);
  assert.match(bookList,/name="Demande réfection 712"/);
  assert.match(bookList,/name="Codes_OLL"/);
  assert.match(bookList,/name="Anomalies"/);
  assert.match(bookList,/name="Correspondances_probables"/);
  assert.match(bookList,/name="Tomaisons"/);


  // Vérification de l'enrichissement d'un classeur de réfection OLL sans altérer ses feuilles existantes.
  const xmlNs='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const relNs='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const fakeWb='<?xml version="1.0"?><workbook xmlns="'+xmlNs+'" xmlns:r="'+relNs+'"><sheets>'+
    '<sheet name="Explication type Erreurs" sheetId="23" r:id="rId1"/>'+
    '<sheet name="Liste des type Erreurs" sheetId="4" r:id="rId2"/>'+
    '<sheet name="Demande réfection 712" sheetId="30" r:id="rId3"/>'+
    '</sheets></workbook>';
  const fakeRels='<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+
    [1,2,3].map(i=>'<Relationship Id="rId'+i+'" Type="'+relNs+'/worksheet" Target="worksheets/sheet'+i+'.xml"/>').join('')+
    '</Relationships>';
  const fakeTypes='<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'+
    [1,2,3].map(i=>'<Override PartName="/xl/worksheets/sheet'+i+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+
    '</Types>';
  const originalOllZip=api.zipStore({
    'xl/workbook.xml':fakeWb,
    'xl/_rels/workbook.xml.rels':fakeRels,
    '[Content_Types].xml':fakeTypes,
    'xl/worksheets/sheet1.xml':api.worksheetXml([['Code erreur','Explication']],[22,40]),
    'xl/worksheets/sheet2.xml':api.worksheetXml([['Code','INTITULE'],['CA000302','Références bibliographiques incohérentes / incomplètes']],[22,70]),
    'xl/worksheets/sheet3.xml':api.worksheetXml([[...api.OLL_HEADERS]],[22,28,25,20,60,30,30,25,25,25,25]),
  });
  const mockTemplate={name:'ControleOLL_modele.xlsx',async arrayBuffer(){
    return originalOllZip.buffer.slice(originalOllZip.byteOffset,originalOllZip.byteOffset+originalOllZip.byteLength);
  }};
  const fromOriginal=await api.buildWorkbookUsingOLLTemplate(mockTemplate,syntheticResult,[]);
  const templateOutput=path.join(tempDir,'resultats_oll.xlsx');
  fs.writeFileSync(templateOutput,fromOriginal);
  execFileSync('unzip',['-t',templateOutput],{stdio:'pipe'});
  const resultingBook=execFileSync('unzip',['-p',templateOutput,'xl/workbook.xml'],{encoding:'utf8'});
  assert.match(resultingBook,/name="Explication type Erreurs"/);
  assert.match(resultingBook,/name="Liste des type Erreurs"/);
  assert.match(resultingBook,/name="Demande réfection 712"/);
  assert.match(resultingBook,/name="Bilan_automatise"/);
  assert.match(resultingBook,/name="Anomalies"/);
  const originalRef=execFileSync('unzip',['-p',templateOutput,'xl/worksheets/sheet2.xml'],{encoding:'utf8'});
  assert.match(originalRef,/CA000302/);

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
