/*
BudgetSoft • essai local en lecture seule • Node.js 22 ou 24
node hello.mjs test             hors ligne, données fictives
node hello.mjs sandbox          application de test Enable Banking
node hello.mjs hello            application personnelle restreinte Hello Bank FR
Dans https://enablebanking.com/cp sélectionner uniquement Account Information.
Production : https://dbaoproductions-png.github.io/melanisoft/retour.html
Sandbox : http://127.0.0.1:49172/retour
En production GitHub Pages reçoit le code temporaire et le state dans la requête.
La page les transmet au connecteur local. Ne jamais partager le lien.
Garder le PEM et l'identifiant d'application sur l'ordinateur, hors du dépôt.
Pour le mode hello, lier ses propres comptes dans le portail avant de lancer.
Ouvrir le lien affiché dans un navigateur sur le même ordinateur.
Aucune session enregistrée. Le terminal affiche des données sensibles.
Copier uniquement le bloc du compte choisi dans l'import Hello bank! de
BudgetSoft après vérification de la confidentialité du déploiement.
Contrôler la simulation, les doublons et les montants avant validation.
Le solde est informatif. Aucun envoi vers Google ni écriture bancaire.
*/
import {readFileSync} from 'node:fs';
import {randomBytes,sign} from 'node:crypto';
import {createServer} from 'node:http';
import {createInterface} from 'node:readline/promises';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const productionCallback='https://dbaoproductions-png.github.io/melanisoft/retour.html';
const callback='http://127.0.0.1:49172/retour';
const clean=x=>String(x??'').replace(/[\p{Cc}\p{Cf}\s]+/gu,' ').trim();
function check(ok,msg){if(!ok) throw new Error(msg)}
export function render(rows){
  const blocks=[],seen=new Map();
  for(const t of rows){
    if(t.status==='PDNG')continue;
    const a=t.transaction_amount,d=t.booking_date,credit=t.credit_debit_indicator==='CRDT';
    check(t.status==='BOOK' && (credit||t.credit_debit_indicator==='DBIT') &&
      a?.currency==='EUR' && /^\d{1,12}(\.\d{1,2})?$/.test(a.amount) && Number(a.amount)>0 &&
      /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d)) &&
      new Date(d).toISOString().slice(0,10)===d,'Opération ambiguë, export interrompu.');
    const rem=t.remittance_information;
    const label=clean(Array.isArray(rem)?rem.join(' '):rem)||clean((credit?t.debtor:t.creditor)?.name);
    check(label&&!/^[=+@\-]|^(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\b|\d,\d\d\s*€/i.test(label),'Libellé à vérifier manuellement.');
    const amount=Number(a.amount).toFixed(2).replace('.',',');
    const line=[label,(credit?'Créditée':'Débitée')+' le '+d.split('-').reverse().join('/'),(credit?'+':'-')+amount+' €'].join('\n');
    if(t.entry_reference){
      if(seen.has(t.entry_reference)){
        check(seen.get(t.entry_reference)===line,'Référence bancaire contradictoire.');
        continue;
      }
      seen.set(t.entry_reference,line);
    }
    blocks.push(line);
  }
  return blocks.join('\n');
}
export async function collect(api,uid,from){
  const rows=[],keys=new Set();
  const q=new URLSearchParams({date_from:from,transaction_status:'BOOK'});
  do{
    const page=await api('/accounts/'+encodeURIComponent(uid)+'/transactions?'+q);
    check(Array.isArray(page.transactions),'Réponse incomplète.');
    rows.push(...page.transactions);
    const k=page.continuation_key;
    if(!k)return render(rows);
    check(!keys.has(k)&&keys.size<100,'Pagination interrompue.');
    keys.add(k);q.set('continuation_key',k);
  }while(true);
}
export function client(kid,pem){
  const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
  return async(path,body)=>{
    const iat=Math.floor(Date.now()/1000);
    const data=encode({typ:'JWT',alg:'RS256',kid})+'.'+encode({iss:'enablebanking.com',aud:'api.enablebanking.com',iat,exp:iat+300});
    const jwt=data+'.'+sign('RSA-SHA256',Buffer.from(data),pem).toString('base64url');
    const r=await fetch('https://api.enablebanking.com'+path,{redirect:'error',signal:AbortSignal.timeout(30000),
      method:body?'POST':'GET',headers:{Authorization:'Bearer '+jwt,'Content-Type':'application/json'},body:JSON.stringify(body)});
    check(r.ok,'Enable Banking HTTP '+r.status);
    return r.json();
  };
}
export async function authorize(api,bank,offline=false,production=false,duration=3600){
  const state=randomBytes(32).toString('hex');
  const server=createServer();
  server.listen(49172,'127.0.0.1');
  try{
    await once(server,'listening');
    const seconds=Math.min(Number(bank.maximum_consent_validity)||3600,duration);
    const result=await api('/auth',{access:{valid_until:new Date(Date.now()+seconds*1000).toISOString()},
      aspsp:{name:bank.name,country:bank.country},state,redirect_url:production?productionCallback:callback,psu_type:'personal'});
    const url=new URL(result.url);
    check(url.protocol==='https:','Adresse invalide.');
    if(!offline)console.log('Ouvrir sur ce poste uniquement',url.href);
    const code=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('Délai expiré.')),300000);
      server.on('request',(req,res)=>{
        const u=new URL(callback),q=new URLSearchParams(req.url.split('?')[1]);
        res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');
        if(req.method!=='GET'||req.headers.host!==u.host||req.url.split('?')[0]!==u.pathname||q.getAll('state').length!==1||q.get('state')!==state||q.getAll('code').length>1){
          res.writeHead(403);res.end();return;
        }
        clearTimeout(timer);res.end('Retour recu. Consultez le terminal.');
        if(q.get('code')&&!q.has('error'))resolve(q.get('code'));else reject(new Error('Autorisation refusée.'));
      });
    });
    return await api('/sessions',{code});
  }finally{server.close();server.closeAllConnections();}
}
export const sample={status:'BOOK',booking_date:'2026-12-01',credit_debit_indicator:'DBIT',transaction_amount:{currency:'EUR',amount:'10.40'},remittance_information:['Vélo test'],entry_reference:'a'};
export const income={...sample,entry_reference:'b',credit_debit_indicator:'CRDT',remittance_information:['Remboursement test']};
async function main(mode){
  if(mode==='test'){
    let denied;
    const fake=await authorize(async (path,data)=>{
      if(path==='/auth'){
        assert.equal(data.redirect_url,productionCallback);
        setTimeout(async()=>{
          denied=(await fetch(callback+'?code=x&state=invalid')).status;
          await fetch(callback+'?code=fictif&state='+data.state);
        },30);
        return {url:'https://example.invalid/'};
      }
      assert.equal(path,'/sessions');
      assert.equal(data.code,'fictif');
      return {accounts:[{uid:'fake'}]};
    },{name:'Test',country:'FR'},true,true);
    assert.equal(denied,403);
    assert.equal(fake.accounts[0].uid,'fake');
    const block=await collect(async p=>p.includes('continuation_key=')?{transactions:[sample,income]}:{transactions:[sample,{status:'PDNG'}],continuation_key:'next'},'fake','2026-12-01');
    assert.equal(block,'Vélo test\nDébitée le 01/12/2026\n-10,40 €\nRemboursement test\nCréditée le 01/12/2026\n+10,40 €');
    assert.throws(()=>render([sample,{...income,entry_reference:'a'}]));
    assert.throws(()=>render([{...sample,transaction_amount:{amount:'2',currency:'USD'}}]));
    assert.equal(render([sample,{...sample,entry_reference:'c'}]).split('\n').length,6);
    console.log('Tests hors ligne réussis. Données fictives uniquement.');return;
  }
  check(['sandbox','hello'].includes(mode),'Choisir test, sandbox ou hello.');
  const rl=createInterface({input:process.stdin,output:process.stdout});
  try{
    const id=(await rl.question('Identifiant application Enable Banking > ')).trim();
    const api=client(id,readFileSync((await rl.question('Chemin local du PEM > ')).trim().replace(/^"|"$/g,'')));
    const app=await api('/application');
    check(app.environment===(mode==='hello'?'PRODUCTION':'SANDBOX'),'Environnement incompatible.');
    const banks=(await api('/aspsps?country=FR&service=AIS')).aspsps.filter(b=>mode==='sandbox'||/^hello\s*bank!?$/i.test(b.name));
    async function choose(list,display){
      check(list.length,'Aucun choix disponible.');
      list.forEach((v,i)=>console.log(i+1,clean(display(v))));
      const v=list[Number(await rl.question('Numéro > '))-1];check(v,'Choix incorrect.');return v;
    }
    const bank=await choose(banks,b=>b.name);
    const session=await authorize(api,bank,false,mode==='hello');
    const account=await choose(session.accounts,a=>(a.name||'Compte')+' …'+String(a.account_id?.iban||a.uid).slice(-4));
    check(account.uid,'Compte indisponible.');
    const from=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris'}).format(Date.now()-6*86400000);
    const block=await collect(api,account.uid,from);
    const balances=await api('/accounts/'+encodeURIComponent(account.uid)+'/balances');
    for(const b of balances.balances)console.log('Solde',clean(b.balance_type),clean(b.balance_amount.amount),clean(b.balance_amount.currency));
    console.log('Depuis le',from,mode==='sandbox'?'SIMULATION — ne pas importer':'Vérifier le compte et les doublons avant import');
    console.log(block||'Aucune opération comptabilisée.');
  }finally{rl.close();}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)main(process.argv[2]).catch(e=>{
  console.error(/^(Enable Banking HTTP|Aucun choix|Environnement|Opération|Référence|Libellé|Choisir|Délai|Autorisation|Pagination)/.test(e.message)?e.message:'Échec. Vérifier la clé, le port local et la connexion.');process.exitCode=1;
});

