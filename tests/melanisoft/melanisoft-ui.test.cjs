'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const src=fs.readFileSync(path.join(__dirname,'..','..','Melanisoft_finition_rose.html'),'utf8');
assert.match(src,/background:#64162d;color:#fff/);
assert.match(src,/--bg:#fff;--panel:#fff;--panel-soft:#fff/);
assert.match(src,/<details id="automaticChecks"/);
assert.match(src,/<details id="qualityReport"/);
assert.match(src,/id="reviewTable"/);
assert.match(src,/id="saveReview"/);
assert.match(src,/id="checkTechnicalImages"/,'Option de contrôle technique présente');
assert.match(src,/<input type="checkbox" id="checkTechnicalImages">/,'Analyse technique désactivée par défaut');
assert.match(src,/performTechnicalImages=\$\('checkTechnicalImages'\)\.checked/);
assert.match(src,/NON EFFECTUÉ/,'Les contrôles sautés doivent être explicitement indiqués');
assert.match(src,/<colgroup><col style="width:13%"><col style="width:26%"><col style="width:34%"><col style="width:27%"><\/colgroup>/,
  'Quatre colonnes à largeurs garanties');
assert.match(src,/table-layout:fixed;width:100%;min-width:1150px/,'Ne pas écraser les colonnes sur petits écrans');

assert.match(src,/id="loadReview"/);
const code=src.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(code,'Le script applicatif est présent.');
const els=new Map();
const element=id=>{
 if(!els.has(id))els.set(id,{id,value:'',checked:false,disabled:false,
   files:[],style:{},dataset:{},innerHTML:'',textContent:'',addEventListener(){},
   appendChild(){},remove(){},click(){}});
 return els.get(id);
};
const storage=new Map();
const ctx=vm.createContext({
 console,TextEncoder,TextDecoder,Blob,Uint8Array,DataView,ArrayBuffer,
 Math,Date,JSON,setTimeout,clearTimeout,
 localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,v)=>storage.set(key,v)},
 document:{
  getElementById:element,querySelectorAll:()=>[],
  createElement:()=>({style:{},dataset:{},addEventListener(){},appendChild(){},click(){},remove(){}}),
  body:{appendChild(){}}
 },
 URL:{createObjectURL:()=> 'blob:temp',revokeObjectURL(){}},
 navigator:{}
});
ctx.window=ctx;
vm.runInContext(code[1],ctx,{filename:'Melanisoft_finition_rose.html'});
const review=ctx.MelanisoftReview;
assert.ok(review);
assert.equal(review.visualChecks.length,8,'Huit vérifications visuelles doivent être disponibles');
assert.deepEqual([...review.options],[
 'Non vérifié','À contrôler','Contrôlé — conforme',
 'Contrôlé — anomalie confirmée','Contrôlé — sans suite'
]);
const plan=ctx.GallicaQC.iso2859.plan(120);
assert.equal(plan.level,'II');
assert.equal(plan.nqa,'1 %');
assert.equal(plan.code,'F');
assert.equal(plan.sampleSize,20);
assert.equal(plan.accept,0);
assert.equal(plan.reject,1);
const mkFile=(name,size=100)=>({name,webkitRelativePath:'LOT/TITRE/TIFF/19001104/'+name,size});
const tiffA=mkFile('FRB315556101_P015_19001104_0001.tif',500);
const tiffB=mkFile('FRB315556101_P015_19001104_0002.tif',600);
const reco={name:'reco.xlsx',webkitRelativePath:'LOT/reco.xlsx',size:900};
const setup=()=>{
 ctx.__testFiles=[tiffA,tiffB,reco];
 vm.runInContext("files=__testFiles; validatedReco='LOT/reco.xlsx'; aleaRows=[{path:__testFiles[0].webkitRelativePath,name:__testFiles[0].name,size:__testFiles[0].size,parts:__testFiles[0].webkitRelativePath.split('/'),ext:'.tif',isoTitle:'TITRE',isoCode:'F',isoLotSize:120,isoAccept:0,isoReject:1}]; anomalies=[];lastIsoPlan={title:'TITRE',titlePath:'LOT/TITRE',lotSize:120,code:'F',accept:0,reject:1};",ctx);
};
setup();
const scope=review.scope();
assert.ok(scope.length>10);
const key=review.keyForSample({path:tiffA.webkitRelativePath,size:tiffA.size});
assert.equal(review.keyForSample({path:tiffA.webkitRelativePath,size:tiffA.size}),key);
assert.equal(review.rows().length,1);
ctx.__tiffForTest=tiffA;
vm.runInContext("anomalies=[{type:'ALERTE',control:53,path:__tiffForTest.webkitRelativePath,msg:'Profil ICC absent',line:15}]",ctx);
const merged=review.rows();
assert.equal(merged.length,1,'Même fascicule dans anomalies et échantillon : une ligne commune');
assert.equal(merged[0].samples.length,1,'Une vue ISO reste traçable individuellement');
vm.runInContext("anomalies=[]",ctx);
const saved={
 format:'melanisoft-suivi-v1',scope,selection:[key],
 samples:[{key,status:'Contrôlé — conforme'}],
 anomalies:[],comments:[{key,comment:'Cadrage vérifié'}],
 checks:[{key,values:[0,1,7]}]
};
assert.equal(review.restore(saved),1);
assert.deepEqual([...review.save().selection],[key]);
assert.equal(review.save().samples[0].status,'Contrôlé — conforme');
assert.equal(review.save().comments[0].comment,'Cadrage vérifié');
assert.deepEqual([...review.save().checks[0].values],[0,1,7]);
// Restaurer un tirage précédent différent du nouveau tirage aléatoire.
const otherKey=review.keyForSample({path:tiffB.webkitRelativePath,size:tiffB.size});
assert.equal(review.restore({...saved,selection:[otherKey],
  samples:[{key:otherKey,status:'À contrôler'}],
  comments:[{key:otherKey,comment:'Vue initialement tirée'}],
  checks:[{key:otherKey,values:[0,3]}]}),1);
assert.deepEqual([...review.save().selection],[otherKey],'Le même tirage doit être repris.');
assert.equal(review.save().samples[0].status,'À contrôler');
assert.equal(review.save().comments[0].comment,'Vue initialement tirée');
assert.deepEqual([...review.save().checks[0].values],[0,3]);
assert.throws(()=>review.restore({...saved,scope:'AUTRE LIVRAISON'}),/ne correspond pas/);
assert.equal(review.scope(),scope,'Le contrôle ne doit pas changer le périmètre.');
// Sans récolement, aucune vue présente sur le disque n'est une preuve
// qu'un fascicule est « absent du récolement ».
const audit=vm.runInContext(`buildExhaustivityAudit([
  {path:'LOT/TITRE/TIFF/1945/FRB315556101_P011_19451008/FRB315556101_P011_19451008_0001.tif',
   ext:'.tif',parsed:{ok:true,fascicule:'FRB315556101_P011_19451008',viewNumber:1}},
  {path:'LOT/TITRE/JPEG07/1945/FRB315556101_P011_19451008/FRB315556101_P011_19451008_0001.jpg',
   ext:'.jpg',parsed:{ok:true,fascicule:'FRB315556101_P011_19451008',viewNumber:1}}
],{status:'missing',entries:[]})`,ctx);
assert.equal(audit.extraFascicules,0,'Sans récolement, aucun fascicule supplémentaire ne peut être établi');
assert.equal(audit.diagnostics.length,0,'Pas de faux positif lié à un récolement absent');
assert.equal(audit.foundFascicules,1,'JPEG et TIFF d’un fascicule doivent compter pour un seul');
const auditValid=vm.runInContext(`buildExhaustivityAudit([
  {path:'LOT/TITRE/TIFF/1945/FRB315556101_P011_19451008/FRB315556101_P011_19451008_0001.tif',
   ext:'.tif',parsed:{ok:true,fascicule:'FRB315556101_P011_19451008',viewNumber:1}}
],{status:'ok',entries:[]})`,ctx);
assert.equal(auditValid.extraFascicules,1,'Avec récolement validé, le contrôle d’exhaustivité reste actif');
assert.match(src,/recoViewCounts.status==='ok'\?\s*\(anomalies.some\(a=>a.control===34/,
  'Contrôle récolement 34 marqué NON EFFECTUÉ en absence de fichier');
assert.match(src,/irrégularité de périodicité/,'Les écarts calendaires ne sont plus classés comme pages en trop');
assert.equal(ctx.GallicaQC.iso2859.plan(120).sampleSize,20,'Le tirage ISO demeure identique.');
console.log('Mélanisoft : ergonomie, suivi JSON, périmètre et ISO — tests réussis.');
