import {client,authorize,collect} from './hello.mjs';
import {readFileSync,writeFileSync,renameSync,mkdirSync,unlinkSync} from 'node:fs';
import {createInterface} from 'node:readline/promises';
import {execFileSync} from 'node:child_process';
import {homedir} from 'node:os';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';

process.umask(0o077);
const dir=join(homedir(),'.budgetsoft-hello');
mkdirSync(dir,{recursive:true,mode:0o700});
const local=join(dir,'profil.json'),out=join(dir,'budgetsoft-hello.json');
function save(path,data){
  const temp=path+'.'+process.pid;
  writeFileSync(temp,JSON.stringify(data),{flag:'wx',mode:0o600});
  renameSync(temp,path);
}
async function run(mode){
  if(mode==='oublier'){for(const p of [local,out])try{unlinkSync(p)}catch(e){if(e.code!=='ENOENT')throw e}return}
  if(!['lier','lire','envoyer'].includes(mode))throw Error('mode');
  if(mode==='lier'){
    const rl=createInterface({input:process.stdin,output:process.stdout});
    try{
      const id=(await rl.question('Identifiant Enable Banking > ')).trim();
      const pem=resolve((await rl.question('Chemin du PEM [private.pem] > ')).trim()||'private.pem');
      const api=client(id,readFileSync(pem));
      if((await api('/application')).environment!=='PRODUCTION')throw Error('env');
      const banks=(await api('/aspsps?country=FR&service=AIS')).aspsps.filter(b=>/^hello\s*bank!?$/i.test(b.name));
      if(banks.length!==1)throw Error('banque');
      console.log('Accès en lecture seule demandé pour 30 jours maximum. Profil privé conservé sur ce téléphone.');
      const session=await authorize(api,banks[0],false,true,30*86400);
      session.accounts.forEach((a,i)=>console.log(i+1,a.name||'Compte','…'+String(a.account_id?.iban||a.uid).slice(-4)));
      const a=session.accounts[Number(await rl.question('Numéro du compte courant à associer > '))-1];
      if(!a?.uid)throw Error('compte');
      const tag=createHash('sha256').update(a.account_id?.iban||a.uid).digest('hex');
      save(local,{id,pem,uid:a.uid,tag});
    }finally{rl.close()}
  }
  const {id,pem,uid,tag}=JSON.parse(readFileSync(local,'utf8'));
  const api=client(id,readFileSync(pem));
  const from=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris'}).format(Date.now()-6*86400000);
  const operations=await collect(api,uid,from);
  const {balances}=await api('/accounts/'+encodeURIComponent(uid)+'/balances');
  if(!Array.isArray(balances)||!balances.length)throw Error('soldes');
  save(out,{version:1,tag,at:new Date().toISOString(),balances,operations});
  console.log('Export local prêt dans',out);
  if(mode==='envoyer'){
    execFileSync('rclone',['copyto',out,'bsdrive:budgetsoft-hello.json','--ignore-times'],{stdio:'ignore',timeout:120000});
    console.log('Export envoyé sur le Drive configuré.');
  }
}
run(process.argv[2]).catch(e=>{
  console.error(e.status!=null?'Transfert Drive en échec. Contrôler rclone et le compte cible.':
    'Synchronisation interrompue. Vérifier le profil, la connexion et le consentement bancaire. Relancer lier si nécessaire.');
  process.exitCode=1;
});
