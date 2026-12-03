// Authentication and account lifecycle — extracted without changing runtime logic.
async function register(){const n=$('#rNick').value.trim(),u=$('#rUser').value.trim().toLowerCase(),p=genCode(),fc=$('#rFam').value.trim().toLowerCase().replace(/\s+/g,' '),E=k=>$('#rErr').textContent=t(k);
if(!n||!u||!p)return E('e1r');if(fc&&fc.length<4)return E('famShort');if(!/^[a-z0-9_]{3,20}$/.test(u))return E('e5');if(u===SYSU)return E('e3');
try{await serverRegister(n,u,p,fc)}catch(e){console.warn('server register failed, using local',e)}
try{await adSync()}catch(e){}
if(ADS.u[u]&&ADS.u[u].b)return E('e3');
const db=users();if(db[u])return E('e3');
const salt=Math.random().toString(36).slice(2);db[u]={nick:n,salt,hash:await hashPw(p,salt),fam:fc,lc:p,lcT:Date.now(),t:Date.now(),ruid:newUid(),rt:Date.now()};saveUsers(db);start(u)}
async function serverLogin(u,p){try{const r=await fetch('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({user:u,password:p})});if(!r.ok)return null;return await r.json()}catch(e){return null}}
const CODE_AL='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',CODE_TTL=20*60*1000;
function genCode(){const a=crypto.getRandomValues(new Uint8Array(12));return [...a].map(x=>CODE_AL[x%32]).join('')}
function normCode(c){return String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'')}
function fmtCode(c){return (String(c).match(/.{1,4}/g)||[]).join('-')}
function codeLeft(a){return (a&&a.lc&&a.lcT)?Math.max(0,a.lcT+CODE_TTL-Date.now()):0}
function codeMin(ms){return Math.max(1,Math.ceil(ms/60000))}
async function codeTopic(c){const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('arevchat-code-v2:'+c));return 'impc_'+[...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,40)}
async function codeKey(c){const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(c),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt:new TextEncoder().encode('arevchat-code-v2'),iterations:300000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function codePush(strict){try{const a=users()[me];if(!a||!a.lc||codeLeft(a)<=0)return;const c=a.lc,rec={u:me,n:a.nick||me,f:a.fam||'',b:String(a.bio||'').slice(0,200),t:a.lcT,r:a.ruid||'',rt:a.rt||0};const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await codeKey(c),new TextEncoder().encode(JSON.stringify(rec)));await sbPost(await codeTopic(c),b64u(iv)+'.'+b64u(ct))}catch(e){console.warn('codePush',e);if(strict)throw e}}
async function codeDec(c,msg){const p=msg.split('.');const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64u(p[0])},await codeKey(c),unb64u(p[1]));return JSON.parse(new TextDecoder().decode(pt))}
async function codeFetch(c){let err=null,last=null;try{const ev=await sbGet(await codeTopic(c),0,true);last=ev[0]}catch(e){err=e}
if(last){try{return await codeDec(c,last.message)}catch(e){}}
if(err)throw err;return null}
function codeEnsure(){try{const db=users(),a=db[me];if(!a||a.peer||a.bot||a.hash==='peer:')return;if(!a.lc||codeLeft(a)<=0){a.lc=genCode();a.lcT=Date.now();saveUsers(db)}codePush(true).catch(e=>{try{toast('Код входа не опубликован: '+(e&&e.message?e.message:e))}catch(x){}});if(!window.__codeT)window.__codeT=setInterval(codePush,600000);if(!window.__codeW)window.__codeW=setInterval(codeWatch,5000)}catch(e){console.error(e)}}
function codeRow(){let a=users()[me]||{};if(!a.lc){try{codeEnsure()}catch(e){}a=users()[me]||{}}const l=codeLeft(a);return `<div class="r2" data-act="codeSheet"><div class="ico" style="background:#34c759;font-size:20px;line-height:1">🔒</div><div class="grow"><b>Код входа</b><small>${a.lc?(l>0?('Действует ещё '+codeMin(l)+' мин'):'Нажмите, чтобы обновить'):'Нажмите, чтобы создать'}</small></div></div>`}
function codeSheet(first){try{const db=users();let a=db[me];if(!a){toast('Аккаунт не найден');return}
if(!a.lc||codeLeft(a)<=0){a.lc=genCode();a.lcT=Date.now();saveUsers(db);a=users()[me]}
const l=codeLeft(a),hm=new Date((a.lcT||0)+CODE_TTL).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
openSheet(`<div class="bar" style="justify-content:space-between"><b>Код входа</b><button class="ibtn" data-act="close">${ic('close')}</button></div><div class="sub">Код одноразовый: после входа по нему или по ссылке он сразу гаснет, а здесь появляется новый. Если им не воспользоваться, он сам обновится в ${hm} (через ${codeMin(l)} мин). Никому его не показывайте.</div><div id="codeBig" style="font-size:26px;font-weight:800;letter-spacing:2px;text-align:center;margin:14px 0;user-select:all">${esc(fmtCode(a.lc))}</div><button class="btn" data-act="codeCopy">Скопировать</button>`);
codePush(true).catch(x=>{try{toast('Код не опубликован: '+(x&&x.message?x.message:x))}catch(e){}})}catch(e){console.error(e);toast('Ошибка: '+(e&&e.message?e.message:e))}}
async function codeConsume(c,u){const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await codeKey(c),new TextEncoder().encode(JSON.stringify({u,rev:1,used:1,t:Date.now()})));await sbPost(await codeTopic(c),b64u(iv)+'.'+b64u(ct))}
async function codeRotate(msg){const db=users();if(!db[me])return;db[me].lc=genCode();db[me].lcT=Date.now();saveUsers(db);await codePush(true);if(msg){try{toast(msg)}catch(e){}}if(document.querySelector('#codeBig'))codeSheet(false)}
async function codeWatch(){try{if(!me||document.hidden)return;const a=users()[me];if(!a||a.peer||a.hash==='peer:'||a.bot)return;if(!a.lc||codeLeft(a)<=0){await codeRotate();return}const c=a.lc,ev=await sbGet(await codeTopic(c),0,true);if(!ev[0])return;let r;try{r=await codeDec(c,ev[0].message)}catch(e){return}if(r&&r.rev&&r.used){const d2=users();if(d2[me]&&d2[me].lc===c)await codeRotate('Код использован для входа. Создан новый')}}catch(e){}}
async function codeRevoke(c){try{const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await codeKey(c),new TextEncoder().encode(JSON.stringify({u:me,rev:1,t:Date.now()})));await sbPost(await codeTopic(c),b64u(iv)+'.'+b64u(ct))}catch(e){console.warn('codeRevoke',e)}}
function codeReissue(){try{const db=users(),a=db[me];if(!a)return;if(a.lc)codeRevoke(a.lc);a.lc=genCode();a.lcT=Date.now();saveUsers(db);codeSheet(false);toast('Новый код создан. Старый больше не работает')}catch(e){toast('Ошибка: '+(e&&e.message?e.message:e))}}
function codeCopy(){const a=users()[me]||{};if(!a.lc||codeLeft(a)<=0){codeReissue();return}const v=fmtCode(a.lc),ok=()=>toast('Код входа скопирован');const fb=()=>{try{const r=document.createRange();r.selectNodeContents($('#codeBig'));const sl=getSelection();sl.removeAllRanges();sl.addRange(r);document.execCommand('copy');ok()}catch(e){toast('Выделите код и скопируйте вручную')}};try{navigator.clipboard.writeText(v).then(ok,fb)}catch(e){fb()}}
async function login(cArg){try{const E=$('#lErr'),c=normCode(typeof cArg==='string'?cArg:($('#lCode')||{}).value);if(c.length!==12){E.textContent='Введите код входа из 12 символов';return}
try{await adSync()}catch(e){}
const ac=ADS.ac&&Object.entries(ADS.ac).find(([u,v])=>v&&v.code===c&&v.exp>Date.now());
if(ac){E.textContent='';try{localStorage.gLoginPend='1'}catch(e){}start(ac[0]);return}
const EXP='Код уже использован или устарел. На старом устройстве откройте Конфиденциальность → Код входа: там уже новый код.';
let db=users(),u=Object.keys(db).find(k=>db[k].lc&&db[k].lc===c);
if(u){if(codeLeft(db[u])<=0){E.textContent=EXP;return}}
else{E.textContent='Ищем аккаунт…';let rec=null,fe=null;try{rec=await codeFetch(c)}catch(e){console.warn(e);fe=e}
if(fe&&!rec){E.textContent='Нет связи с сервером: '+(fe.message||fe);return}
if(rec&&rec.rev){E.textContent=EXP;return}
if(rec&&rec.u){if(!rec.t||rec.t+CODE_TTL<=Date.now()){E.textContent=EXP;return}try{await codeConsume(c,rec.u)}catch(e){E.textContent='Не удалось погасить код, попробуйте ещё раз';return}db=users();db[rec.u]=Object.assign(db[rec.u]||{},{nick:rec.n,salt:'',hash:'code:'+rec.u,fam:rec.f||'',bio:rec.b||'',ruid:rec.r||(db[rec.u]||{}).ruid||'',rt:rec.rt||(db[rec.u]||{}).rt||0,lc:c,lcT:rec.t,t:Date.now()});saveUsers(db);u=rec.u}}
if(!u){E.textContent='Код не найден. Проверьте, что код введён верно и что на старом устройстве открыто приложение.';return}
E.textContent='';try{localStorage.gLoginPend='1'}catch(e){}start(u)}catch(e){console.error(e);$('#lErr').textContent='Ошибка входа: '+(e&&e.message?e.message:String(e))}}
function renderAuthTiles(){const b=$('#accTiles');if(b)b.innerHTML=''}
function authPage(m){$('#pageLogin').classList.toggle('hidden',m!=='login');$('#pageReg').classList.toggle('hidden',m!=='reg');$('#lErr').textContent='';$('#rErr').textContent=''}
function seedBots(){return;const db=users();if(db.__botsSeeded||Object.values(db).filter(x=>x.bot).length>=100)return;
const M=['Александр','Дмитрий','Максим','Иван','Артём','Михаил','Никита','Егор','Кирилл','Андрей','Илья','Роман','Сергей','Владимир','Павел'];
const F=['Анастасия','Мария','Дарья','Анна','Екатерина','Виктория','Полина','Алиса','София','Елизавета','Ксения','Валерия','Юлия','Ольга','Татьяна'];
const LM=['Иванов','Смирнов','Кузнецов','Попов','Соколов','Лебедев','Козлов','Новиков','Морозов','Петров','Волков','Соловьёв','Васильев','Зайцев','Павлов'];
const pre=['user','id','acc','usr','member','p'];let n=0,guard=0;
while(Object.values(db).filter(x=>x.bot).length<100&&guard++<5000){const fem=Math.random()<.5,fn=(fem?F:M)[Math.floor(Math.random()*15)];let ln=LM[Math.floor(Math.random()*15)];if(fem)ln+=ln.endsWith('ов')||ln.endsWith('ев')||ln.endsWith('ин')?'а':ln.endsWith('ий')?'ая':'а';
const u=pre[Math.floor(Math.random()*pre.length)]+'_'+Math.floor(10000000+Math.random()*89999999);
if(db[u])continue;db[u]={nick:fn+' '+ln,salt:Math.random().toString(36).slice(2),hash:'bot:'+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2),bot:true,t:Date.now()-Math.floor(Math.random()*8e9)}}
db.__botsSeeded&&delete db.__botsSeeded;saveUsers(db)}
function bioOn(){return false}
function bioSupported(){return !!(window.PublicKeyCredential&&navigator.credentials&&navigator.credentials.create)}
async function bioEnroll(){if(!bioSupported())return toast('Отпечаток не поддерживается на этом устройстве');try{const c=await navigator.credentials.create({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),rp:{name:'ArevChat'},user:{id:new TextEncoder().encode(me),name:me,displayName:nickOf(me)},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'preferred'},timeout:60000}});if(!c)return toast('Отпечаток не добавлен');localStorage['psBio_'+me]='1';privacySheet();toast('Отпечаток включён')}catch(e){console.error(e);toast('Не удалось включить отпечаток')}}
async function bioUnlock(){if(!bioSupported()||!bioOn())return true;try{const c=await navigator.credentials.get({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),rpId:location.hostname,allowCredentials:[],userVerification:'required',timeout:60000}});return !!c}catch(e){console.error(e);return false}}
function lockApp(){if(!bioOn())return;const d=document.createElement('div');d.id='bioLock';d.style.cssText='position:fixed;inset:0;background:var(--bg);z-index:9999;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:14px';d.innerHTML='<div style="font-size:40px">🔒</div><div style="font-weight:700">ArevChat заблокирован</div><button class="btn" id="bioGo">Разблокировать</button>';document.body.appendChild(d);$('#bioGo').onclick=async()=>{const ok=await bioUnlock();if(ok)d.remove();else toast('Отпечаток не подтверждён')}}
try{if(!/^https?:$/.test(location.protocol))setTimeout(()=>uiAlert('Внимание: ArevChat открыт как файл, а не как сайт. В таком режиме чаты и аккаунт НЕ сохраняются. Откройте ссылку сайта в Chrome.'),800);else if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
async function start(u){me=u;localStorage.psMe=u;try{addMyAcc(u)}catch(e){}setTimeout(checkSched,3000);$('#auth').style.display='none';$('#app').style.display='flex';updateMeAv();purgeBots();migrateSeen();famStart(u).catch(e=>{console.error(e);toast('Не удалось подключиться к семейному каналу: '+(e&&e.message?e.message:e))}).finally(()=>{try{render()}catch(e){}});try{if(localStorage.gView==='chat'&&(!localStorage.gChat||!String(localStorage.gChat).split('::').includes(me))){localStorage.gView='chats';localStorage.removeItem('gChat')}}catch(e){}
goRestore();const __nav=document.querySelector('nav');if(__nav&&view!=='chat')__nav.style.display='';
setTimeout(lockApp,300);codeEnsure();
window.__annNeeded=false;
try{const pending=localStorage.gLoginPend==='1';localStorage.removeItem('gLoginPend');const switched=localStorage.gAccSwitched==='1';localStorage.removeItem('gAccSwitched');window.__annNeeded=pending&&!switched}catch(e){window.__annNeeded=false}sysEnsure();setTimeout(devAnnounce,2500);setTimeout(devAnnounce,8000);try{localStorage.removeItem('gAddFrom');localStorage.removeItem('psPushText');const ab=document.getElementById('addBack');if(ab)ab.remove()}catch(e){}setTimeout(sbDiag,1500);setTimeout(pushSync,2500);setTimeout(regSync,300)}
function logout(keep){try{peer&&peer.destroy()}catch{}if(keep!==true){try{localStorage.gAccs=JSON.stringify(myAccs().filter(x=>x!==me))}catch(e){}}try{localStorage.removeItem('psMe')}catch(e){}try{sessionStorage.setItem('psForcedOut','1')}catch(e){}location.reload()}

function purgeBots(){const db=users();let ch=false;for(const k of Object.keys(db)){if(db[k].bot||k==='__botsSeeded'){delete db[k];ch=true}}if(ch){saveUsers(db);saveIdx(chatIdx().filter(k=>!k.split('::').some(x=>!db[x])))}}
try{if(!localStorage.gBotsPurged){purgeBots();localStorage.gBotsPurged='1'}}catch(e){}
function goRestore(){let v='chats',c='';try{v=localStorage.gView||'chats';c=localStorage.gChat||''}catch(e){}if(c&&c.split('::').includes(me)&&chatIdx().includes(c)){try{$$('.nb').forEach(b=>b.classList.toggle('on',b.dataset.view==='chats'));openChat(c);return}catch(e){}}if(!['chats','profile','settings'].includes(v))v='chats';go(v)}