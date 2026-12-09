'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const test=require('node:test');
const src=fs.readFileSync(path.resolve(__dirname,'../Melanisoft_finition_rose.html'),'utf8');
const slice=(a,b)=>{
  const i=src.indexOf(a), j=src.indexOf(b,i+1);
  assert.ok(i>=0&&j>i,'Missing code: '+a+' / '+b);
  return src.slice(i,j);
};
const f=new Function(
  "const melReadableLongDate=d=>d.slice(6,8)+'/'+d.slice(4,6)+'/'+d.slice(0,4);\n"+
  "const validDate=d=>/^\\d{8}$/.test(d);\n"+
  "const anomalyBusinessLabel=a=>'Autre point';\n"+
  "const anomalyFasciculeKey=a=>String(a.path||'').replace(/\\\\/g,'/').split('/').pop().replace(/\\.(?:jpe?g|tiff?)$/i,'').replace(/_\\d{4}$/,'');\n"+
  "const esc=s=>String(s).replace(/</g,'&lt;').replace(/>/g,'&gt;');\n"+
  slice('function melCarefulNature(', 'function melGroupNature(')+
  slice('function anomalySentence(', 'function topAnomalies(')+
  slice('function melConsolidatedFindingBlocks(', 'function renderReviewTable(){')+
  '\nreturn {melConsolidatedFindingBlocks,melGroupHypothesis,melFindingReferenceInfo,melReviewDetailsHtml,melReviewDetailsPlain,melPublicationGapDetails};'
)();
const i='FRB315556101_P011_19451120';
const count=(path,initial,produced,line,extra='')=>({
  control:34,path,line,
  msg:'Quantités à contextualiser : récolement initial '+initial+
    ' pages ; prestataire '+produced+' fichiers produits ; sur disque : '+
    produced+' JPEG et '+produced+' TIFF. '+extra
});
const seq=[
  {control:26,path:'BEP_TOULOUSE_DEMOCRATIE/JPEG07/1945/'+i,
   msg:'La suite des vues n’est pas continue. Une ou plusieurs vues semblent manquer.'}
];
const g1={path:i,items:[
  count(i,2,4,43,'Observation de l’établissement : « Suite date 19451120 ».'),
  count('BEP_TOULOUSE_DEMOCRATIE/TIFF/1945/'+i,2,4,43,
    'Observation de l’établissement : « Suite date 19451120 ».'),
  ...seq
]};
test('No repeating non-informative disclaimers in page/view findings',()=>{
  const text=f.melReviewDetailsPlain(g1);
  assert.match(text,/Récolement : 2 pages.*Prestataire : 4 fichiers produits/);
  assert.doesNotMatch(text,/Ces données ne mesurent pas nécessairement|Ce constat ne prouve|différence numérique/);
});
test('20 November 1945 combines count and file-sequence findings',()=>{
  const blocks=f.melConsolidatedFindingBlocks(g1);
  assert.equal(blocks.length,2);
  const hypothesis=f.melGroupHypothesis(g1,blocks);
  assert.match(hypothesis.text,/vue|numérotation/i);
  assert.match(hypothesis.text,/Suite date 19451120/);
  assert.doesNotMatch(hypothesis.text,/«\s{2}/);
});
test('Facts are displayed before hypothesis and action',()=>{
  const html=f.melReviewDetailsHtml(g1);
  assert.ok(html.indexOf('Constat 1')<html.indexOf('Hypothèse commune'));
  assert.ok(html.indexOf('Constat 2')<html.indexOf('Hypothèse commune'));
  assert.ok(html.indexOf('Hypothèse commune')<html.indexOf('À vérifier :'));
  const plain=f.melReviewDetailsPlain(g1);
  assert.ok(plain.indexOf('Constat 1')<plain.indexOf('Hypothèse commune'));
});
test('24 December 1945 count and unusual views share an explanation',()=>{
  const g={path:'FRB315556101_P011_19451224',items:[
    count('FRB315556101_P011_19451224',4,6,72),
    {control:35,path:'JPEG07/1945/FRB315556101_P011_19451224',
     msg:'Le fascicule contient 6 vues documentaires, alors que la valeur la plus fréquente du lot est 4.'}
  ]};
  assert.match(f.melReviewDetailsPlain(g),/Hypothèse commune/);
  assert.match(f.melReviewDetailsPlain(g),/6 vues, contre 4 habituellement/);
});
test('10 December 1945 uses the observed duplicate-leaf note carefully',()=>{
  const g={path:'FRB315556101_P011_19451210',items:[
    count('FRB315556101_P011_19451210',4,2,60,
      'Observation de l’établissement : « feuillets en double ».')
  ]};
  assert.match(f.melReviewDetailsPlain(g),/Hypothèse : Les feuillets en double/);
});
test('8 August 1947 links two missing fields without asserting a defect',()=>{
  const g={path:'FRB315556101_P011_19470808',items:[
    {control:36,path:'FRB315556101_P011_19470808',line:534,
     msg:'Récolement incomplet : Etablissement de conservation non renseigné(s)'},
    {control:34,path:'FRB315556101_P011_19470808',line:534,
     msg:'Date initiale non exploitable dans le récolement : la référence prestataire indique 19470808. Observation du prestataire : « Cote ajoutée ».'}
  ]};
  assert.match(f.melReviewDetailsPlain(g),/Hypothèse commune/);
  assert.match(f.melReviewDetailsPlain(g),/ajout de la cote/);
});
test('Same fascicule identifier and TIFF folder count as one reference',()=>{
  const blocks=f.melConsolidatedFindingBlocks(g1);
  const info=f.melFindingReferenceInfo(g1,blocks);
  assert.equal(info.reference,i);
  assert.equal(info.imagePaths.length,0);
  const html=f.melReviewDetailsHtml(g1);
  assert.doesNotMatch(html,/2 références concernées/);
  assert.doesNotMatch(html,/BEP_TOULOUSE_DEMOCRATIE\\/TIFF\\/1945\\/FRB315556101_P011_19451120/);
  assert.equal((html.match(/<strong>Fascicule :<\\/strong>/g)||[]).length,1);
});
test('Real image files remain individually available for checking',()=>{
  const g={path:i,items:[
    {control:32,path:'BEP/JPEG07/1945/'+i+'/'+i+'_0002.jpg',
     msg:'JPEG sans TIFF'},
    {control:33,path:'BEP/TIFF/1945/'+i+'/'+i+'_0003.tif',
     msg:'TIFF sans JPEG'}
  ]};
  const info=f.melFindingReferenceInfo(g,f.melConsolidatedFindingBlocks(g));
  assert.equal(info.reference,i);
  assert.equal(info.imagePaths.length,2);
  assert.match(f.melReviewDetailsHtml(g),/2 fichiers image concernés/);
});
test('Historical Easter gap is short and qualified',()=>{
  const p=f.melPublicationGapDetails(
    'Périodicité quotidienne atypique : 3 jours entre 19460420 et 19460423. '+
    'Contexte du calendrier : 1 jour(s) de non-parution habituelle déduit(s) du corpus ; '+
    'repère(s) calendaire(s) à confirmer : 22 avril 1946 (lundi de Pâques). Priorité indicative : modérée.');
  assert.match(p.description,/22 avril 1946/);
  assert.match(p.hypothesis,/pourrait expliquer/);
  assert.doesNotMatch(p.description,/date\(s\)|jour\(s\)|Un jour férié n’atteste/);
});
test('Long gap preserves uncertainty and asks verification',()=>{
  const p=f.melPublicationGapDetails(
    'Périodicité quotidienne atypique : 23 jours entre 19451231 et 19460123. '+
    'Contexte du calendrier : 3 jour(s) de non-parution habituelle déduit(s) du corpus ; '+
    '18 date(s) de parution possible non expliquée(s). Priorité indicative : élevée.');
  assert.match(p.description,/18 dates de parution possible à expliquer/);
  assert.match(p.action,/numéros imprimés/);
});
test('HTML JavaScript code parses',()=>{
  const script=src.match(/<script[^>]*>([\s\S]*?)<\/script>/i);
  assert.ok(script);
  assert.doesNotThrow(()=>new Function(script[1]));
});