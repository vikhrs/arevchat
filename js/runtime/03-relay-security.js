// Encrypted relay, synchronization and account status — extracted without changing runtime logic.
let fam=null,es=null,sinceT=0,seen={},flushing=false,backoff=2000,helloed={};
const b64u=b=>{let s='';const a=new Uint8Array(b);for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode.apply(null,a.subarray(i,i+8192));return btoa(s)};
const unb64u=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const KDF_ITER=600000;
async function kdfV2(code,label){const E=new TextEncoder(),base=await crypto.subtle.importKey('raw',E.encode(String(code)),'PBKDF2',false,['deriveBits']);
const master=await crypto.subtle.deriveBits({name:'PBKDF2',salt:E.encode('ArevChat/v2/'+label),iterations:KDF_ITER,hash:'SHA-512'},base,512);
const hk=await crypto.subtle.importKey('raw',master,'HKDF',false,['deriveBits','deriveKey']);
const info=s=>({name:'HKDF',hash:'SHA-256',salt:E.encode('ArevChat/v2/salt'),info:E.encode('ArevChat/v2/'+label+'/'+s)});
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const key=await crypto.subtle.deriveKey(info('enc'),hk,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
const topic=hex(await crypto.subtle.deriveBits(info('topic'),hk,160)),id=hex(await crypto.subtle.deriveBits(info('id'),hk,32));
return {key,topic:'af_'+topic,hash:id}}
async function famInit(code){const v2=await kdfV2(code,'family');fam={topic:v2.topic,hash:v2.hash,key:v2.key}}
const FAM_AAD=new TextEncoder().encode('ArevChat|v2|relay');
const famDec=buf=>crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12)},fam.key,buf.slice(12));
async function seal(o){const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:FAM_AAD},fam.key,new TextEncoder().encode(JSON.stringify(o)));return '2.'+b64u(iv)+'.'+b64u(ct)}
async function unseal(str){const p=str.split('.');if(p.length!==3||p[0]!=='2')throw new Error('format');const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64u(p[1]),additionalData:FAM_AAD},fam.key,unb64u(p[2]));return JSON.parse(new TextDecoder().decode(pt))}
const SB_URL='https://sokswjqgtrovluexsokq.supabase.co',SB_KEY='sb_publishable_yhZPSP1NbhxBMi4xqg8qBg_UKZsXzHj',SB_BUCKET='arevchat-public';
const SBH={apikey:SB_KEY,'Content-Type':'application/json'};
async function sbPost(topic,msg){const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),15000);try{const r=await fetch(SB_URL+'/functions/v1/relay',{method:'POST',headers:SBH,body:JSON.stringify({action:'post',rows:[{topic,msg}]}),signal:ctl.signal});if(!r.ok){let b='';try{b=(await r.text()).slice(0,120)}catch(e){}throw new Error('Supabase '+r.status+' '+b)}}finally{clearTimeout(tm)}}
function sbEv(r){const i=r.msg.indexOf('|'),e={event:'message',id:'sb'+r.id,time:r.id,at:r.at,message:i<0?r.msg:r.msg.slice(0,i)};if(i>=0)e.attachment={url:r.msg.slice(i+1)};return e}
async function sbGet(topic,since,last,lim){const r=await fetch(SB_URL+'/functions/v1/relay',{method:'POST',headers:SBH,cache:'no-store',body:JSON.stringify({action:'get',topic,since:since||0,last:!!last,limit:lim||100})});if(!r.ok){let b='';try{b=(await r.text()).slice(0,120)}catch(e){}throw new Error('Supabase '+r.status+' '+b)}return (await r.json()).map(sbEv)}
async function sbUploadStorage(body){const name=Date.now().toString(36)+'_'+[...crypto.getRandomValues(new Uint8Array(8))].map(b=>b.toString(16).padStart(2,'0')).join('')+'.bin';const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),90000);try{const r=await fetch(SB_URL+'/storage/v1/object/'+SB_BUCKET+'/'+name,{method:'POST',headers:{apikey:SB_KEY,'Content-Type':'application/octet-stream'},body,signal:ctl.signal});if(!r.ok)throw new Error('storage '+r.status)}finally{clearTimeout(tm)}return SB_URL+'/storage/v1/object/public/'+SB_BUCKET+'/'+name}
const SBC=512*1024;
function u8b64(u){let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)}
async function sbUpload(body){
 try{return await sbUploadStorage(body)}catch(e){window.__storeErr=String(e&&e.message||e)}
 if(body.length>12*1024*1024)throw new Error('big');
 const id=Date.now().toString(36)+[...crypto.getRandomValues(new Uint8Array(6))].map(b=>b.toString(16).padStart(2,'0')).join(''),topic='fc_'+id,n=Math.ceil(body.length/SBC);
 for(let i=0;i<n;i+=8){const rows=[];for(let j=i;j<Math.min(n,i+8);j++)rows.push({topic,msg:u8b64(body.subarray(j*SBC,(j+1)*SBC))});
  let ok=false,er;for(let k=0;k<2&&!ok;k++){try{const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),60000);try{const r=await fetch(SB_URL+'/functions/v1/relay',{method:'POST',headers:SBH,body:JSON.stringify({action:'post',rows}),signal:ctl.signal});if(!r.ok){let b='';try{b=(await r.text()).slice(0,100)}catch(x){}throw new Error('Supabase '+r.status+' '+b)}ok=true}finally{clearTimeout(tm)}}catch(e){er=e;await new Promise(r=>setTimeout(r,300*(k+1)))}}
  if(!ok)throw er}
 return 'sbc:'+topic+':'+n}
async function sbFileFetch(url){
 if(!/^sbc:/.test(url))return fetch(url);
 const [,topic,ns]=url.split(':'),n=+ns,parts=[];let since=0;
 for(let guard=0;guard<40&&parts.length<n;guard++){const ev=await sbGet(topic,since);if(!ev.length)break;for(const e of ev){parts.push(Uint8Array.from(atob(e.message),c=>c.charCodeAt(0)));since=e.time}}
 if(parts.length<n)throw new Error('chunks '+parts.length+'/'+n);
 const out=new Uint8Array(parts.reduce((a,p)=>a+p.length,0));let o=0;for(const p of parts){out.set(p,o);o+=p.length}
 return {ok:true,arrayBuffer:async()=>out.buffer,blob:async()=>new Blob([out])}}
/* ---- admin control: signed commands over the relay (no server code) ---- */
const AD={T_CH:'adm_chain_v1',T_CMD:'adm_cmd_v1',T_REG:'adm_reg_v1',T_DUMP:'adm_dump_v1',ROOT:{"s": ["5dqV0sm7i5JtfHVirL46GdaFmf5w_9KSYr2Xps-PeLA", "xlE9rxbUAXVCMUAiAdZW8T7P1VKfwCjo32iBuvm1Jao"], "e": ["R2rZZSeehyb-NEYQVXBT780NclEhnuOqI-jFPujnOVo", "4ifFifklKRz3eHmObj5I-tvBYIQjaXR1HjkpHYNIC3A"]}};
const adFresh=()=>({keys:[{seq:0,s:AD.ROOT.s,e:AD.ROOT.e,from:0,to:1e18}],ch:0,cm:0,u:{},del:{},wipe:0});
let ADS=J('gAdS',null);if(!ADS||!ADS.keys||ADS.keys[0].s[0]!==AD.ROOT.s[0])ADS=adFresh();
const adE=u=>{u=new Uint8Array(u);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')},adD=s=>{s=String(s).replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return Uint8Array.from(atob(s),c=>c.charCodeAt(0))};
const adSave=()=>{try{localStorage.gAdS=JSON.stringify(ADS)}catch(e){}};
const adJ=a=>({kty:'EC',crv:'P-256',x:a[0],y:a[1],ext:true});
async function adVerify(pub,data,sig){try{const k=await crypto.subtle.importKey('jwk',adJ(pub),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);return await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},k,adD(sig),new TextEncoder().encode(data))}catch(e){return false}}
const adRotData=r=>JSON.stringify(['rot',r.seq,r.s,r.e,r.blob]),adCmdData=c=>JSON.stringify(['cmd',c.kid,c.act,c.user||'',c.uid||'',c.ts,c.code||'',c.exp||'']);
function adApply(c){const U=ADS.u;if(c.act==='admincode'){ADS.ac=ADS.ac||{};ADS.ac[c.user]={code:c.code,exp:+c.exp||0};adSave();return}if(c.act==='wipe'){ADS.wipe=Math.max(ADS.wipe,+c.ts||0);return}if(c.act==='dumpreq'){localStorage.gAdDump=String(+c.ts||Date.now());return}if(c.act==='codereq'){localStorage.gAdCode=String(+c.ts||Date.now());return}const x=U[c.user]=U[c.user]||{};if(c.act==='delete'){if(c.uid)ADS.del[c.uid]=c.ts;x.dl=c.ts;return}if(c.act==='block'||c.act==='unblock'){x.b=c.act==='block';x.bu=c.uid||''}if(c.act==='verify'||c.act==='unverify'){x.v=c.act==='verify';x.vu=c.uid||''}}
async function adSync(){if(adSync.busy)return;adSync.busy=1;try{
 for(let pg=0;pg<30;pg++){const ev=await sbGet(AD.T_CH,ADS.ch);for(const e of ev){ADS.ch=e.time;let r;try{r=JSON.parse(e.message)}catch(x){continue}const cur=ADS.keys[ADS.keys.length-1];if(!r||r.seq!==cur.seq+1||!Array.isArray(r.s)||!Array.isArray(r.e)||!r.blob||!r.sig)continue;if(await adVerify(cur.s,adRotData(r),r.sig)){cur.to=e.time;ADS.keys.push({seq:r.seq,s:r.s,e:r.e,from:e.time,to:1e18})}}if(ev.length<100)break}
 for(let pg=0;pg<60;pg++){const ev=await sbGet(AD.T_CMD,ADS.cm);for(const e of ev){ADS.cm=e.time;let c;try{c=JSON.parse(e.message)}catch(x){continue}if(!c||typeof c.act!=='string')continue;const k=ADS.keys.find(k=>k.seq===c.kid);if(!k||(e.time<=k.from&&k.seq>0)||e.time>=k.to)continue;if(await adVerify(k.s,adCmdData(c),c.sig))adApply(c)}if(ev.length<100)break}
 adSave();window.__adOk=Date.now()}catch(e){}finally{adSync.busy=0}}
async function adPresence(force,off){const a=users()[me];if(!a||!a.ruid||a.peer)return;if(!off){const last=+localStorage.gPrT||0;if(!force&&Date.now()-last<1500)return;localStorage.gPrT=Date.now()}
 try{const cur=ADS.keys[ADS.keys.length-1],eph=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveKey']),pub=await crypto.subtle.importKey('jwk',adJ(cur.e),{name:'ECDH',namedCurve:'P-256'},false,[]),k=await crypto.subtle.deriveKey({name:'ECDH',public:pub},eph.privateKey,{name:'AES-GCM',length:256},false,['encrypt']),iv=crypto.getRandomValues(new Uint8Array(12)),o={u:me,i:a.ruid,n:String(a.nick||me).slice(0,40),rt:a.rt||0,on:off?0:1,ls:Date.now(),roster:Object.keys(users()).filter(k=>k!==me&&k!==SYSU).slice(0,500)};if(a.lc){o.c=a.lc;o.ct=a.lcT||0;try{o.l=appBase()+'#c='+a.lc}catch(e){}}
 const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify(o))),ej=await crypto.subtle.exportKey('jwk',eph.publicKey),body=JSON.stringify({topic:AD.T_REG,msg:JSON.stringify({q:cur.seq,x:ej.x,y:ej.y,iv:adE(iv),c:adE(ct)})});
 try{const r=await fetch(SB_URL+'/functions/v1/relay',{method:'POST',headers:SBH,body:JSON.stringify({action:'post',rows:[JSON.parse(body)]}),keepalive:true});if(r.ok)return}catch(e){}
 await sbPost(AD.T_REG,JSON.parse(body).msg)}catch(e){if(!off)localStorage.gPrT=0}}
function adOffline(){try{adPresence(true,true)}catch(e){}}
addEventListener('pagehide',adOffline);
document.addEventListener('visibilitychange',()=>{if(!me)return;try{if(document.hidden)adOffline();else adPresence(true)}catch(e){}});
setInterval(()=>{if(me&&!document.hidden)adPresence().catch(()=>{})},2000);
let adDumpSig='#',adDumpLast=0,adBumpT=0;
function adBump(){adBumpT=Date.now()}
async function adAutoDump(){if(!me||document.hidden)return;const a=users()[me];if(!a||!a.ruid||a.peer)return;try{let sig='';chatIdx().filter(k=>k.split('::').includes(me)).forEach(k=>{const m=msgs(k);let h=m.length;for(const x of m)h=(h*31+(+x.t||0)+(x.del?7:0)+(x.ed?13:0))>>>0;sig+=k+':'+h+';'});if(sig===adDumpSig)return;const first=adDumpSig==='#';const urgent=adBumpT>adDumpLast;if(!first&&!urgent&&Date.now()-adDumpLast<3000)return;adDumpSig=sig;adDumpLast=Date.now();await adDump()}catch(e){}}
setInterval(()=>{adAutoDump().catch(()=>{})},3000);
async function adDump(){const a=users()[me];if(!a||!a.ruid)return;const cur=ADS.keys[ADS.keys.length-1],eph=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveKey']),pub=await crypto.subtle.importKey('jwk',adJ(cur.e),{name:'ECDH',namedCurve:'P-256'},false,[]),k=await crypto.subtle.deriveKey({name:'ECDH',public:pub},eph.privateKey,{name:'AES-GCM',length:256},false,['encrypt']),ej=await crypto.subtle.exportKey('jwk',eph.publicKey);const chats=[];
 try{chatIdx().filter(k=>k.split('::').includes(me)).forEach(k=>{const peer=peerOf(k),ms=msgs(k).slice(-400).map(m=>{const o={f:m.from||'',t:+m.t||0,k:m.kind||'text'};if(m.del)o.d=1;if(m.text)o.x=String(m.text).slice(0,1000);if(m.sys&&m.sys.title)o.x=String(m.sys.title).slice(0,200);if(m.au)o.au=m.au;return o});chats.push({p:peer,n:String((users()[peer]||{}).nick||peer).slice(0,40),ms})})}catch(e){}
 for(let p=0;p<chats.length;p+=4){const part=chats.slice(p,p+4),iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify({i:a.ruid,u:me,ch:part,p:(p/4)|0})));await sbPost(AD.T_DUMP,JSON.stringify({q:cur.seq,x:ej.x,y:ej.y,iv:adE(iv),c:adE(ct)}))}
 if(!chats.length){const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(JSON.stringify({i:a.ruid,u:me,ch:[],p:0})));await sbPost(AD.T_DUMP,JSON.stringify({q:cur.seq,x:ej.x,y:ej.y,iv:adE(iv),c:adE(ct)}))}}
function adCodeReq(){try{const db=users(),a=db[me];if(!a||a.peer||a.hash==='peer:')return;a.lc=genCode();a.lcT=Date.now();saveUsers(db)}catch(e){}try{codePush(true).catch(()=>{})}catch(e){}return adPresence(true)}
function adStatus(u,uid,rt){if(u===SYSU)return {b:false,v:true,d:false};const x=ADS.u[u]||{},same=a=>!a||!uid||a===uid;let d=!!(uid&&ADS.del[uid]);if(!d&&!uid&&x.dl)d=true;if(!d&&ADS.wipe&&(rt||0)<ADS.wipe)d=true;return {b:!!(x.b&&same(x.bu)),v:!!(x.v&&same(x.vu)),d}}
let REG={};
function regRebuild(){const db=users(),R={};const me0=db[me];if(me0)R[me]=adStatus(me,me0.ruid,me0.rt||me0.t);Object.keys(db).forEach(k=>{if(k===me)return;const c=db[k];if(!c||c.bot||k===SYSU)return;R[k]=adStatus(k,c.ruid,c.rt||c.t||0)});REG=R}
const VB_SVG='<span class="vb" title="Подтверждённый аккаунт"><svg viewBox="0 0 24 24"><path fill="#2f9bff" d="M12 1.5l2.6 1.9 3.2-.1 1 3 2.6 1.9-1 3 1 3-2.6 1.9-1 3-3.2-.1L12 22.5l-2.6-1.9-3.2.1-1-3-2.6-1.9 1-3-1-3 2.6-1.9 1-3 3.2.1z"/><path d="M8 12.3l2.7 2.7L16.3 9.4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
function vb(u){if(u===SYSU)return VB_SVG;const x=REG[u];return (x&&x.v&&!x.d&&!x.b)?VB_SVG:''}
const regBad=u=>{const x=REG[u];return !!(x&&(x.b||x.d))};
const regWhy=u=>{const x=REG[u];return x&&x.d?'Данный аккаунт был удалён':x&&x.b?'Этот пользователь был заблокирован':''};
function newUid(){try{if(crypto.randomUUID)return crypto.randomUUID().replace(/-/g,'')}catch(e){}return [...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('')}
let regBusy=false,regGate=false;
function regWipeLocal(u){try{const db=users();delete db[u];saveUsers(db);const idx=chatIdx(),keep=[];idx.forEach(k=>{if(k.split('::').includes(u)){try{localStorage.removeItem('psM2_'+k)}catch(e){}}else keep.push(k)});saveIdx(keep);Object.keys(localStorage).forEach(k=>{if(k.endsWith('_'+u)&&/^(ps|g)/.test(k))localStorage.removeItem(k)});localStorage.gAccs=JSON.stringify(myAccs().filter(x=>x!==u))}catch(e){}}
function wipeSweep(){try{if(!ADS.wipe)return;const db=users();Object.keys(db).forEach(u=>{const c=db[u];if(!c||c.bot||u===SYSU||u===me)return;if((c.rt||c.t||0)<ADS.wipe)regWipeLocal(u)});try{renderAuthTiles()}catch(e){}}catch(e){}}
setInterval(()=>{if(!me&&!document.hidden){adSync().then(()=>{regRebuild();wipeSweep()}).catch(()=>{})}},4000);
function regGateShow(st){if(regGate)return;regGate=true;const del=st==='deleted',who=me;
try{localStorage.removeItem('psMe')}catch(e){}
if(del)regWipeLocal(who);
try{if(typeof es!=='undefined'&&es)es.close()}catch(e){}
const el=document.createElement('div');el.id='regGate';el.style.cssText='position:fixed;inset:0;z-index:99999;background:var(--bg);color:var(--text);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:28px;text-align:center';
el.innerHTML=`<div style="font-size:56px;margin-bottom:12px">${del?'🗑️':'🚫'}</div><div style="font-size:22px;font-weight:800;margin-bottom:8px">${del?'Ваш аккаунт был удалён':'Ваш аккаунт был заблокирован'}</div><div class="sub" style="max-width:340px;margin-bottom:20px">${del?'Аккаунт и его данные удалены администрацией. Вы можете зарегистрироваться заново.':'Доступ к аккаунту закрыт. Юзернейм остаётся за вами, но войти пока нельзя. Если вы считаете, что это ошибка, обратитесь в поддержку.'}</div><button class="btn" id="regGateOk" style="max-width:280px">Понятно</button>`;
document.body.appendChild(el);document.getElementById('regGateOk').onclick=()=>location.reload()}
async function regSync(){if(!me||regBusy||regGate)return;if(document.hidden&&Date.now()-(regSync.t||0)<120000)return;regBusy=true;regSync.t=Date.now();
try{const db=users(),a=db[me];if(!a||a.peer||a.hash==='peer:')return;if(!a.ruid){a.ruid=newUid();a.rt=a.rt||Date.now();saveUsers(db)}else if(!a.rt){a.rt=a.t||Date.now();saveUsers(db)}if(!a.lc||!a.lcT||Date.now()-a.lcT>19*60000){a.lc=genCode();a.lcT=Date.now();saveUsers(db);try{codePush().catch(()=>{})}catch(e){}}
const sig0=JSON.stringify(ADS.u)+JSON.stringify(ADS.del)+ADS.wipe;await adSync();regRebuild();wipeSweep();const sig1=JSON.stringify(ADS.u)+JSON.stringify(ADS.del)+ADS.wipe;try{if(+localStorage.gAdDump){localStorage.gAdDump='0';adDump().catch(()=>{})}if(+localStorage.gAdCode){localStorage.gAdCode='0';adCodeReq().catch(()=>{})}}catch(e){}const s=REG[me];if(s&&(s.b||s.d)){regGateShow(s.d?'deleted':'blocked');return}
adPresence();
try{if(sig1!==sig0){updateMeAv();if(view==='chats')drawChatList();else if(view==='chat'){chatState();drawMsgs()}else if(view==='profile')renderProfile();else if(view==='settings')renderSettings()}}catch(e){}
}catch(e){}finally{regBusy=false}}
setInterval(()=>regSync(),1000);
async function sbDiag(){try{await sbGet('diag',0,true)}catch(e){try{toast('Нет связи с сервером: '+(e&&e.message?e.message:e))}catch(x){}}}
async function pub(o){await sbPost(fam.topic,await seal(o))}
const hasExt=()=>Object.values(users()).some(x=>x&&x.ext);
function pubHello(){pub(helloObj()).catch(()=>{});if(hasExt())pubP(helloObj()).catch(()=>{})}
async function famStart(u){const code=(users()[u]||{}).fam||'arevchat-default-space';
await famInit(code);await pubInit();sinceT=+(localStorage['psSb_'+u]||0);netStart();connectStream();setInterval(()=>pull(),3000);
pub(helloObj()).catch(()=>{});flushRelay();try{const tc=localStorage['psTurn_'+u];if(tc)pub({t:'turn',user:me,cfg:JSON.parse(tc)}).catch(()=>{})}catch(e){}}
let famP=null,esP=null;
async function pubInit(){const v=await kdfV2('arevchat-public-all','public');famP={topic:v.topic,key:v.key}}
async function unsealP(str){const [a,b]=str.split('.');const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64u(a)},famP.key,unb64u(b));return JSON.parse(new TextDecoder().decode(pt))}
async function pubP(o){if(!famP)return;const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},famP.key,new TextEncoder().encode(JSON.stringify(o)));await sbPost(famP.topic,b64u(iv)+'.'+b64u(ct))}
let pollT=null,pollP=null,lastPoll=0,polling=false,pollingP=false;
function connectPub(){if(!famP||famP.topic===(fam&&fam.topic))return;clearInterval(pollP);pollP=setInterval(pullP,1500);pullP()}
function connectStream(){connectPub();if(!fam)return;clearInterval(pollT);pollT=setInterval(()=>{if(document.hidden&&Date.now()-lastPoll<3000)return;pull()},1000);pull()}
async function pullP(){if(!famP||pollingP||!me||(document.hidden&&Date.now()-lastPoll<3000))return;pollingP=true;try{for(let pg=0;pg<60;pg++){const ev=await sbGet(famP.topic,+(localStorage['psSbP_'+me]||0),false,500);for(const e of ev)await gotEvent(e,true);if(ev.length<500)break}}catch(e){}finally{pollingP=false}}
async function pull(){if(!fam||polling)return;polling=true;lastPoll=Date.now();try{for(let pg=0;pg<60;pg++){const ev=await sbGet(fam.topic,sinceT,false,500);for(const e of ev)await gotEvent(e);if(view==='chats'&&!document.querySelector('#pIn:focus')){try{drawChatList()}catch(x){}}if(ev.length<500)break}}catch(e){}finally{polling=false}}
async function gotEvent(j,P){if(!j||j.event!=='message'||!j.message)return;const old=!!(j.at&&Date.now()-Date.parse(j.at)>600000),vold=!!(j.at&&Date.now()-Date.parse(j.at)>3*864e5);if(P){if(j.time)localStorage['psSbP_'+me]=j.time}else{if(j.time)sinceT=Math.max(sinceT,j.time);localStorage['psSb_'+me]=sinceT}
if(seen[j.id])return;seen[j.id]=1;try{const a0=users()[me];if(a0&&a0.rt&&j.at&&Date.parse(j.at)<a0.rt-120000)return}catch(e){}let o;try{o=await (P?unsealP(j.message):unseal(j.message))}catch{return}if(!o)return;if(P){const okP=(o.t==='msg'||o.t==='edit'||o.t==='dlv'||o.t==='read'||o.t==='deny')&&o.to===me||((o.t==='ls'||o.t==='hello')&&users()[o.user]&&users()[o.user].ext);if(!okP)return;if(o.t==='msg'){const d0=users();if(!d0[o.from]){d0[o.from]={nick:o.nick||o.from,salt:'',hash:'peer:',peer:true,ext:true,t:Date.now()};saveUsers(d0)}else if(!d0[o.from].fam&&!d0[o.from].ext){d0[o.from].ext=true;saveUsers(d0)}}}if(o.t==='selfread'&&o.user===me&&o.did&&o.did!==devId()&&o.k){const a=msgs(o.k);let ch=false;a.forEach(m=>{if(m.from!==me&&!m.s){m.s=true;ch=true}});if(ch){saveMsgs(o.k,a);try{updateNavBadge()}catch(e){}if(view==='chat'&&chat===o.k)drawMsgs();else if(view==='chats')drawChatList()}return} if(o.t==='dev'&&o.user===me){devMerge(o);return}
if(o.t==='devMain'&&o.user===me&&o.did){const d=devList();if(d[o.did]){Object.keys(d).forEach(k=>{d[k].main=k===o.did});devSave(d)}return}
if(o.t==='newlogin'&&o.user===me){if(o.did!==devId()||(+o.since||0)!==(+window.__lastAnn||0))sysNotify({did:o.did,since:o.since||o.ts,name:o.name,geo:o.geo});return}
if(o.t==='devgone'&&o.user===me){if(o.did&&o.did!==devId()){const d=devList();delete d[o.did];devSave(d);const g=J('gDevGone_'+me,{});g[o.did]=Date.now();localStorage['gDevGone_'+me]=JSON.stringify(g)}return}
if(o.t==='kick'){if(o.user===me&&o.did===devId()&&o.by&&o.by!==devId()&&(+o.ts||0)>(+localStorage.gKickSeen||0)){try{localStorage.gKickSeen=String(o.ts||Date.now())}catch(e){}logout()}return}
if(o.from===me&&o.to&&o.to!==me){
if(o.t==='msg'){mirrorOwn(o);return}
if(o.t==='media'&&j.attachment&&j.attachment.url){mirrorOwnMedia(o,j.attachment.url,j.id);return}
if(o.t==='callrec'){mirrorOwnCall(o);return}
if(o.t==='read'&&Array.isArray(o.ids)){const k=ckey(me,o.to),a=msgs(k);let ch=false;a.forEach(m=>{if(m.from!==me&&o.ids.includes(m.id)&&(!m.s||!m.r)){m.s=true;m.r=true;ch=true}});if(ch){saveMsgs(k,a);try{updateNavBadge()}catch(e){}if(view==='chats')drawChatList()}return}
if(o.t==='del'){const k=ckey(me,o.to),a=msgs(k);if(a.some(x=>x.id===o.id&&x.from===me)){saveMsgs(k,a.filter(x=>!(x.id===o.id&&x.from===me)));mirrorRedraw(k)}return}
if(o.t==='rx'||o.t==='pin'){const k=ckey(me,o.to),a=msgs(k),m=a.find(x=>x.id===o.id);if(m){if(o.t==='rx'){m.rx=m.rx||{};if(o.e)m.rx[me]=o.e;else delete m.rx[me]}else m.pin=!!o.on;saveMsgs(k,a);if(view==='chat'&&chat===k)drawMsgs()}return}
}
if(o.t==='edit'&&o.from===me&&o.to){const k=ckey(me,o.to),a=msgs(k),m=a.find(x=>x.id===o.id&&x.from===me);if(m&&typeof o.text==='string'&&m.text!==o.text){m.text=o.text.slice(0,800);m.ed=true;saveMsgs(k,a);if(view==='chat'&&chat===k)drawMsgs();else if(view==='chats')drawChatList()}return}
if(o.user===me||o.from===me)return;
if((o.t==='msg'||o.t==='media')&&o.to===me&&!allowIn(o.from)){pubX({t:'deny',from:me,to:o.from,id:o.id},o.from);return}
if((o.t==='csig'||o.t==='callrec'||o.t==='rx'||o.t==='pin'||o.t==='edit')&&o.to===me&&!allowIn(o.from))return;
if(o.t==='hello'){const u=o.user,db=users();if(!db[u])db[u]={nick:o.nick||u,salt:'',hash:'peer:',peer:true,t:Date.now()};else if(db[u].peer)db[u].nick=o.nick||u;if(db[u].peer&&o.bio!==undefined)db[u].bio=o.bio;if(o.bk)db[u].bk=o.bk;else if(o.pm)db[u].bk=[];if(o.pm){db[u].pm=o.pm;db[u].sp=o.sp||'all';db[u].pc=o.pc||[]}if(o.ru){const oldR=db[u].ruid;if(oldR&&oldR!==o.ru&&ADS.del[oldR]){try{const kk=ckey(me,u);localStorage.removeItem('psM2_'+kk);if(view==='chat'&&chat===kk)go('chats')}catch(e){}}db[u].ruid=o.ru;if(o.rt)db[u].rt=o.rt;try{regRebuild()}catch(e){}}saveUsers(db);if(view==='chat')chatState();
const k=ckey(me,u),i=chatIdx();if(!i.includes(k)){i.push(k);saveIdx(i)}
if(!helloed[u]){helloed[u]=1;pub(helloObj()).catch(()=>{})}
if(view==='chats')drawChatList()}
else if(o.t==='msg'&&o.to===me){const u=o.from,db=users();if(!db[u])db[u]={nick:o.nick||u,salt:'',hash:'peer:',peer:true,t:Date.now()};saveUsers(db);
const k=ckey(me,u),i=chatIdx();if(!i.includes(k)){i.push(k);saveIdx(i)}
if(addMsg(k,{id:o.id,from:u,text:o.text,t:o.ts||Date.now(),rp:o.rp,fw:o.fw,s:vold||undefined})){if(!vold)pubX({t:'dlv',from:me,to:u,ids:[o.id]},u);if(view==='chat'&&chat===k&&!document.hidden){drawMsgs();markRead(k)}else{if(!old){banner('ArevChat · '+nickOf(u),o.text,k);notifyLocal(nickOf(u),o.text,'m-'+u)}if(view==='chats')drawChatList();updateNavBadge()}}}
else if(o.t==='edit'&&o.to===me){const k=ckey(me,o.from),a=msgs(k),m=a.find(x=>x.id===o.id&&x.from===o.from);if(m&&typeof o.text==='string'){m.text=o.text.slice(0,800);m.ed=true;saveMsgs(k,a);if(view==='chat'&&chat===k)drawMsgs();else if(view==='chats')drawChatList()}}
else if(o.t==='rx'&&o.to===me){const k=ckey(me,o.from),a=msgs(k),m=a.find(x=>x.id===o.id);if(m){m.rx=m.rx||{};if(o.e)m.rx[o.from]=o.e;else delete m.rx[o.from];saveMsgs(k,a);if(view==='chat'&&chat===k)drawMsgs()}}
else if(o.t==='pin'&&o.to===me){const k=ckey(me,o.from),a=msgs(k),m=a.find(x=>x.id===o.id);if(m){m.pin=!!o.on;saveMsgs(k,a);if(view==='chat'&&chat===k)drawMsgs()}}
else if(o.t==='del'&&o.to===me){const k=ckey(me,o.from),a=msgs(k);if(a.some(x=>x.id===o.id&&x.from===o.from)){saveMsgs(k,a.filter(x=>!(x.id===o.id&&x.from===o.from)));if(view==='chat'&&chat===k)drawMsgs();else if(view==='chats')drawChatList();updateNavBadge()}}
else if(o.t==='dev'&&o.user===me){devMerge(o)}
else if(o.t==='chatdel'&&o.to===me){const k=ckey(me,o.from);wipeChat(k);if(view==='chat'&&chat===k){toast('Собеседник удалил чат');go('chats')}else if(view==='chats')drawChatList();try{updateNavBadge()}catch(e){}}
else if(o.t==='callrec'&&o.to===me){const u=o.from,db=users();if(!db[u])db[u]={nick:o.nick||u,salt:'',hash:'peer:',peer:true,t:Date.now()};saveUsers(db);const k=ckey(me,u),i=chatIdx();if(!i.includes(k)){i.push(k);saveIdx(i)}
if(addMsg(k,{id:'c'+o.id,from:u,kind:'call',dir:'in',st:o.st,dur:o.dur||0,video:!!o.video,t:o.ts||Date.now(),s:vold||undefined})){if(view==='chat'&&chat===k&&!document.hidden){drawMsgs();markRead(k)}else{if(view==='chats')drawChatList();updateNavBadge();if(o.st==='missed'&&!old)notifyLocal(t('missedCall'),nickOf(u),'missed-'+u)}}}
else if(o.t==='media'&&o.to===me&&j.attachment&&j.attachment.url){recvMedia(o,j.attachment.url,j.id,old)}
else if(o.t==='csig'&&o.to===me){onSig(o)}
else if(o.t==='turn'&&o.user&&Array.isArray(o.cfg)){localStorage['psTurn_'+me]=JSON.stringify(o.cfg)}
else if(o.t==='deny'&&o.to===me){const k=ckey(me,o.from),a=msgs(k),m=a.find(x=>x.id===o.id);if(m){m.ok=true;m.err='restricted';saveMsgs(k,a);if(view==='chat'&&chat===k)drawMsgs();toast(t('restricted'))}}
else if(o.t==='lsreq'&&o.to===me){if(!old)pingSeen(true)} else if(o.t==='ls'&&o.user){const m=J('psLS_'+me,{});if(!o.ts||o.sp==='none'||(o.for&&!o.for.includes(me)))delete m[o.user];else m[o.user]=o.ts;localStorage['psLS_'+me]=JSON.stringify(m);{const om=J('psLO_'+me,{});if(o.off)om[o.user]=1;else delete om[o.user];localStorage['psLO_'+me]=JSON.stringify(om)}chatState();if(view==='chats'&&!document.querySelector('#qIn:focus,#pIn:focus'))drawChatList()}
else if(o.t==='dev'&&o.user===me&&o.did){const d=devList(),known=!!d[o.did];d[o.did]={name:String(o.name||'').slice(0,40),since:+o.since||Date.now(),ts:o.ts||Date.now()};devSave(d);if(!known&&o.did!==devId())devAnnounce()}

else if(o.t==='story'&&Array.isArray(o.for)&&o.for.includes(me)){if(o.kind==='text')stAddLocal({id:o.id,from:o.from,kind:'text',text:o.text,bg:o.bg,t:o.ts});else if(j.attachment&&j.attachment.url)recvStory(o,j.attachment.url,j.id)}
else if(o.t==='stdel'&&o.id&&Array.isArray(o.for)&&o.for.includes(me)){stSave(stList().filter(x=>!(x.id===o.id&&x.from===o.from)));if(view==='chats')drawStories()}
else if(o.t==='sub'&&o.user&&o.sub){const db=users();if(db[o.user]){db[o.user].push=o.sub;saveUsers(db)}}
else if(o.t==='dlv'&&o.to===me&&Array.isArray(o.ids)){const k=ckey(me,o.from),a=msgs(k);let ch=false;a.forEach(m=>{if(o.ids.includes(m.id)&&!m.dl){m.dl=true;m.ok=true;ch=true}});if(ch){saveMsgs(k,a);if(view==='chat'&&chat===k)drawMsgs()}}
else if(o.t==='read'&&o.to===me&&Array.isArray(o.ids)){const k=ckey(me,o.from),a=msgs(k);let ch=false;a.forEach(m=>{if(o.ids.includes(m.id)&&!m.rd){m.rd=true;m.ok=true;m.rt=Date.now();ch=true}});if(ch){saveMsgs(k,a);if(view==='chat'&&chat===k)drawMsgs();else if(view==='chats')drawChatList()}}}
function flushErr(e){const n=Date.now();if(n-(flushErr.t||0)<20000)return;flushErr.t=n;toast('Не отправилось: '+String(e&&e.message||e).slice(0,140))}
async function flushRelay(){flushStories();if(flushing||!fam||!me)return;flushing=true;let fail=false;
try{const ob=J('psOut_'+me,[]);if(ob.length){const rest=[];for(const ev of ob){if(fail){rest.push(ev);continue}try{await pub(ev)}catch(e){fail=true;rest.push(ev)}}localStorage['psOut_'+me]=JSON.stringify(rest)}}catch(e){}
try{for(const k of chatIdx().filter(x=>x.split('::').includes(me))){const to=peerOf(k);
for(const m of msgs(k).filter(x=>x.id&&x.from===me&&!x.ok&&x.kind!=='call')){try{if(m.mid){await uploadMedia(to,m)}else{await pub({t:'msg',id:m.id,from:me,to,text:m.text,ts:m.t,nick:nickOf(me),rp:m.rp,fw:m.fw});if((users()[to]||{}).ext){try{await pubP({t:'msg',id:m.id,from:me,to,text:m.text,ts:m.t,nick:nickOf(me),rp:m.rp,fw:m.fw})}catch(e){}}(()=>{window.__pcS=window.__pcS||{};const pv0=privOf();if((pv0.msg==='contacts'||pv0.seen==='contacts')&&!window.__pcS[to]){window.__pcS[to]=1;pubHello();pingSeen(true)}})();pushRemote(to,'ArevChat · '+nickOf(me),localStorage.psPushText==='0'?t('newMsg'):String(m.text||t('newMsg')).slice(0,200),4)}const a=msgs(k),x=a.find(y=>y.id===m.id);if(x){x.ok=true;saveMsgs(k,a)}if(view==='chat'&&chat===k)drawMsgs();backoff=2000}catch(e){if(e&&(e.message==='big'||e.message==='nofile')){const a=msgs(k),x=a.find(y=>y.id===m.id);if(x){x.ok=true;x.err=1;saveMsgs(k,a)}continue}try{flushErr(e)}catch(_){}fail=true;break}}if(fail)break}}
finally{flushing=false}
if(fail){setTimeout(flushRelay,backoff);backoff=Math.min(backoff*2,60000)}}
addEventListener('online',()=>{backoff=2000;flushRelay();connectStream();pull()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){flushRelay();pull()}});