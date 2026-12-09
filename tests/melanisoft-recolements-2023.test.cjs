'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const test = require('node:test');
const src = fs.readFileSync(path.resolve(__dirname, '../Melanisoft_finition_rose.html'), 'utf8');
const slice = (a,b) => {
 const i=src.indexOf(a), j=src.indexOf(b,i+1);
 assert.ok(i>=0&&j>i,a+' / '+b);
 return src.slice(i,j);
};
const f = new Function(
 slice('function normHeader(', 'function findHeaderRow(') +
 slice('function findHeaderRow(', 'function normMetadataText(') +
 slice('function daysBetween(', 'function updateRecurrencePreview(') +
 '\nreturn {normHeader,findHeaderRow,inferRecurrenceMode,melDeclaredRecurrence,melObservedRecurrence,recurrenceLabel};'
)();
const items = ds=>ds.map(date=>({date,dt:new Date(+date.slice(0,4),+date.slice(4,6)-1,+date.slice(6,8))}));
test('Historical workbook with heading on line 2',()=>{
 const rows=[['Entête','niveau « Titre »'],
 ['Année début','Établissement de conservation','Cote titre','Réf. fichier numérique (JPEG)','Nbre de fichiers produits']];
 assert.equal(f.findHeaderRow(rows),1);
});
test('Tarn-et-Garonne damaged directory heading recognized',()=>{
 assert.equal(f.normHeader('RéPER3toire'),'reper3toire');
 assert.match(src,/reper\[0-9\]\+toire/);
});
test('Recollection may rely on JPEG and TIFF without repertoire column',()=>{
 assert.match(src,/idx\.repertoire<0&&idx\.firstJpeg<0&&idx\.firstTiff<0/);
});
test('Excel original physical row numbers survive skipped blank rows',()=>{
 assert.match(src,/__excelRow=Number\(rowNodes\[i\]\.getAttribute\('r'\)\)/);
 assert.match(src,/const excelLine=cols\.__excelRow\|\|i\+1/);
});
test('Multi-title workbook must not use first data sheet silently',()=>{
 assert.match(src,/id="recoSheetSelect"/);
 assert.match(src,/Plusieurs feuilles de récolement/);
});
test('Two-per-week and three-per-week publications are supported',()=>{
 assert.equal(f.melDeclaredRecurrence('2 fois par semaine'),'twiceWeekly');
 assert.equal(f.melDeclaredRecurrence('Bi-hebdomadaire'),'twiceWeekly');
 assert.equal(f.melDeclaredRecurrence('Tri-hebdomadaire'),'threeWeekly');
});
test('Publication frequency changed during serial run',()=>{
 assert.equal(f.melDeclaredRecurrence('Tous les dix jours puis hebdomadaire'),'variable');
});
test('Observed twice-weekly gap recovers from old irregular diagnosis',()=>{
 const dates=items(['19470102','19470106','19470109','19470113','19470116']);
 assert.equal(f.inferRecurrenceMode(dates),'irregular');
 assert.equal(f.melObservedRecurrence(dates,'twiceWeekly','irregular'),'twiceWeekly');
});
test('Do not force twice-weekly metadata on genuinely weekly issue dates',()=>{
 const dates=items(['19470106','19470113','19470120','19470127']);
 assert.equal(f.melObservedRecurrence(dates,'twiceWeekly','weekly'),'weekly');
});
test('Variable cadence must not be reported as checked automatically',()=>{
 assert.match(src,/setC\(ctrlId,alerts\?'ALERTE':\(usable\.length\?'OK':'NON APPLICABLE'\),alerts\)/);
});
