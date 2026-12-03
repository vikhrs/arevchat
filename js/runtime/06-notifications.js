// Notifications, installation and connectivity — extracted without changing runtime logic.
(function(){const FS=new Set(UI_FR),CY=/[А-Яа-яЁё]/,SK='.bubble:not(.sysm),#ml,.chat,.stcap,.sttxt,input,textarea,[data-nt],script,style';
let cache={},cl='',q=[],busy=0,tmr=0,ft=0;
const ld=l=>{if(cl===l)return;cl=l;let st={};try{st=JSON.parse(localStorage['psTrU_'+l]||'{}')}catch(e){}cache=Object.assign({},st,(window.UI_PACK||{})[l]||{},l==='hy'?UI_HY:{})};
const sv=()=>{clearTimeout(tmr);tmr=setTimeout(()=>{try{localStorage['psTrU_'+cl]=JSON.stringify(cache)}catch(e){}walk(document.body)},150)};
async function trB(arr,c){const e=encodeURIComponent,txt=arr.join('\n');let res=null;
try{const j=await jget('https://translate.googleapis.com/translate_a/single?client=gtx&sl=ru&tl='+e(c)+'&dt=t&q='+e(txt));res=j[0].map(z=>z[0]).join('')}catch(x){}
if(!res){try{const j=await jget('https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=ru&tl='+e(c)+'&q='+e(txt));let x=j&&j.sentences?j.sentences.map(z=>z.trans).join(''):Array.isArray(j)?(Array.isArray(j[0])?j[0][0]:j[0]):'';if(x)res=x}catch(x){}}
if(res){const ls=res.split('\n');if(ls.length===arr.length)return arr.map((a,i)=>[a,ls[i]])}
if(arr.length>1){const out=[];for(const a of arr){const r=await trB([a],c);out.push(...r)}return out}
const a=arr[0];
try{const j=await jget('https://lingva.ml/api/v1/ru/'+e(c)+'/'+e(a));if(j.translation)return [[a,j.translation]]}catch(x){}try{const j=await jget('https://api.mymemory.translated.net/get?q='+e(a.slice(0,480))+'&langpair=ru|'+e(c)),x=j.responseData&&j.responseData.translatedText;if(x&&!/MYMEMORY WARNING|INVALID/i.test(x))return [[a,x]]}catch(x){}
return []}
function need(f){if(cache[f]||q.includes(f))return;q.push(f);clearTimeout(ft);ft=setTimeout(pump,30)}
function pump(){while(busy<4&&q.length){const part=q.splice(0,25),L=lang;busy++;trB(part,L).then(r=>{if(L!==lang)return;r.forEach(([a,b])=>{if(b&&b.trim())cache[a]=b.trim()});sv()}).catch(()=>{}).finally(()=>{busy--;if(q.length)pump()})}}
function conv(t){if(!CY.test(t))return t;const tr=t.trim();if(FS.has(tr)){const c=cache[tr];if(c)return t.replace(tr,c);need(tr);return t}
let o=t;if(/\d\s*мин(?![а-яё])/.test(o)){const c=cache['мин'];if(c)o=o.replace(/(\d\s*)мин(?![а-яё])/g,(m,d)=>d+c);else need('мин')}
for(const f of UI_FR){if(f.length<4)continue;if(o.indexOf(f)>=0){const c=cache[f];if(c)o=o.split(f).join(c);else need(f)}}return o}
function fix(n){const p=n.parentElement;if(!p||p.closest(SK))return;const v=n.nodeValue;if(!CY.test(v))return;const c=conv(v);if(c!==v)n.nodeValue=c}
function walk(root){if(!root||lang==='ru')return;ld(lang);const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),l=[];let n;while(n=w.nextNode())l.push(n);l.forEach(fix);
if(root.querySelectorAll)root.querySelectorAll('[placeholder],[title]').forEach(e=>{['placeholder','title'].forEach(a=>{const v=e.getAttribute(a);if(v&&CY.test(v)){const c=conv(v);if(c!==v)e.setAttribute(a,c)}})})}
window.uiTrWalk=()=>walk(document.body);
window.uiTrPrefetch=async function(c){if(c==='ru')return true;ld(c);UI_FR.filter(z=>!cache[z]).forEach(need);for(let i=0;i<120&&(q.length||busy);i++)await new Promise(r=>setTimeout(r,250));walk(document.body);return UI_FR.every(z=>cache[z])};
let ob=0;new MutationObserver(ms=>{if(lang==='ru'||ob)return;ob=1;try{ms.forEach(m=>{if(m.type==='characterData')fix(m.target);else m.addedNodes.forEach(n=>{if(n.nodeType===3)fix(n);else if(n.nodeType===1)walk(n)})})}finally{ob=0}}).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
if(lang!=='ru'){ld(lang);setTimeout(()=>{walk(document.body);uiTrPrefetch(lang)},200)}})();
/* ---- read receipts, notifications, install ---- */
const readBusy={};
function markRead(k){if(document.hidden)return;const a=msgs(k);let ch=false;a.forEach(m=>{if(m.from!==me&&!m.s){m.s=true;ch=true}});if(ch)saveMsgs(k,a);updateNavBadge();
if(!fam)return;try{pub({t:'selfread',user:me,did:devId(),k,ts:Date.now()})}catch(e){}const ids=a.filter(m=>m.from!==me&&m.id&&!m.r).map(m=>m.id);if(!ids.length||readBusy[k])return;readBusy[k]=1;
if(peerOf(k)===SYSU){readBusy[k]=0;return}if((users()[peerOf(k)]||{}).ext)pubP({t:'read',from:me,to:peerOf(k),ids}).catch(()=>{});pub({t:'read',from:me,to:peerOf(k),ids}).then(()=>{const b=msgs(k);b.forEach(m=>{if(ids.includes(m.id))m.r=true});saveMsgs(k,b)}).catch(()=>{setTimeout(()=>markRead(k),5000)}).finally(()=>{readBusy[k]=0})}
function notifyLocal(title,body,tag,strong){try{if(typeof Notification==='undefined'||Notification.permission!=='granted'||!document.hidden)return;
const o={body,tag,icon:window.__I192||'assets/icons/icon-192.png',badge:window.__I192||'assets/icons/icon-192.png',renotify:true,data:{url:location.href}};o.vibrate=[200,100,200];if(strong){o.requireInteraction=true;o.vibrate=[300,150,300,150,300]}
showNote(title,o)}catch(e){}}
async function ntopic(u){const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('arevchat-notify:'+((users()[me]||{}).fam||'')+':'+u));return 'pfn_'+[...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,32)}
async function pushRemote(to,title,message,prio){try{const tp=await ntopic(to);fetch(SB_URL+'/functions/v1/push',{method:'POST',headers:SBH,body:JSON.stringify({to:tp,title,message,url:location.href.split('#')[0]})}).catch(()=>{})}catch(e){}}
async function pushSheet(){openSheet(`<div class="bar" style="justify-content:space-between"><b>${t('pushTitle')}</b><button class="ibtn" data-act="close">${ic('close')}</button></div><div class="sub">Уведомления приходят, пока приложение открыто или свёрнуто.</div>`)}
const VAPID_PUB='BGCVdVUu2WqRwXFv6WE2WAYXPoP2NYyCjypi41pWHK1PIec5NCsw5_-KbTuKZPEN759MhXplfu2FX6RUJdRo1xs';
const u8=b=>Uint8Array.from(atob(b.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-b.length%4)%4)),c=>c.charCodeAt(0));
async function pushSync(){try{if(!me||!fam||!('serviceWorker' in navigator)||!('PushManager' in window)||typeof Notification==='undefined'||Notification.permission!=='granted')return;const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();if(sub&&localStorage.psVapid!=='3'){try{await sub.unsubscribe()}catch(e){}sub=null}if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(VAPID_PUB)});localStorage.psVapid='3';const j=sub.toJSON();await fetch(SB_URL+'/rest/v1/push_subs?on_conflict=endpoint',{method:'POST',headers:Object.assign({Prefer:'resolution=merge-duplicates,return=minimal'},SBH),body:JSON.stringify({endpoint:j.endpoint,usr:await ntopic(me),sub:j})})}catch(e){console.warn('pushSync',e)}}
function notifState(){if(typeof Notification!=='undefined'&&Notification.permission==='granted')return 'granted';if(typeof Notification==='undefined')return 'unsupported';if(!window.isSecureContext||location.protocol==='file:')return 'insecure';return Notification.permission}
function enableNotif(){const st=notifState();if(st==='granted'){toast(t('notifDone'));return}notifSheet(st)}
function notifSheet(st){const txt=st==='frame'?t('notifFrame'):st==='noprompt'?t('notifNoPrompt'):st==='denied'?t('notifDeniedHow'):st==='unsupported'?t('notifUnsup'):st==='insecure'?t('notifInsecure'):t('notifAskBody');
openSheet(`<div style="text-align:center;padding:8px 4px"><div class="ico" style="background:var(--a);width:64px;height:64px;border-radius:20px;margin:0 auto 12px;display:grid;place-items:center;color:#1a0a00"><span style="width:34px;height:34px;display:block">${ic('chat')}</span></div><h3 style="margin:0 0 8px">${t('notifAskT')}</h3><div class="sub" style="white-space:pre-line;font-size:15px;color:var(--text);margin-bottom:14px">${txt}</div>${st==='default'?`<button class="btn" data-act="notifAllow">${t('notifAllow')}</button><button class="btn ghost" data-act="close">${t('notNow')}</button>`:`<button class="btn" data-act="close">${t('okT')}</button>`}</div>`)}
function showNote(title,o){try{if(navigator.serviceWorker&&navigator.serviceWorker.getRegistration)return navigator.serviceWorker.getRegistration().then(r=>{if(r)return r.showNotification(title,o);new Notification(title,o)}).catch(()=>{try{new Notification(title,o)}catch(e){}});new Notification(title,o)}catch(e){}}
async function notifAllow(){closeSheet();await doEnableNotif()}
const inFrame=()=>{try{return window.top!==window}catch(e){return true}},inApp=()=>/; wv\)|FBAN|FBAV|Instagram|Telegram|Line\//i.test(navigator.userAgent);
function askPerm(){return new Promise(res=>{try{const p=Notification.requestPermission(x=>res(x));if(p&&p.then)p.then(res,()=>res(Notification.permission))}catch(e){res(Notification.permission)}})}
async function finishNotif(){if(finishNotif.d)return;finishNotif.d=1;localStorage['psNotifOn_'+me]='1';toast(t('notifDone'));showNote(t('notifTestT'),{body:t('notifTestB'),icon:window.__I192||'assets/icons/icon-192.png',tag:'arevchat-test'});
await pushSync();
if(view==='settings')renderSettings()}
function watchNotif(){try{navigator.permissions.query({name:'notifications'}).then(s=>{s.onchange=()=>{if(s.state==='granted'&&localStorage.psWant==='1')finishNotif()}})}catch(e){}}
function maybeFinishNotif(){if(typeof Notification!=='undefined'&&Notification.permission==='granted'&&localStorage.psWant==='1'&&localStorage['psNotifOn_'+me]!=='1'){closeSheet();finishNotif()}}
async function doEnableNotif(){localStorage.psWant='1';finishNotif.d=0;watchNotif();let r=await askPerm();if(r!=='granted'&&r!=='denied')r=Notification.permission;
if(r==='default'&&'serviceWorker' in navigator&&'PushManager' in window){try{const reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,j)=>setTimeout(j,3000))]);await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(VAPID_PUB)})}catch(e){}r=Notification.permission}
if(r==='granted')await finishNotif();else if(r==='denied')notifSheet('denied');else notifSheet(inFrame()||inApp()?'frame':'noprompt');if(view==='settings')renderSettings()}
let deferredInstall=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e});
async function installApp(){if(deferredInstall){deferredInstall.prompt();deferredInstall=null}else toast(t('installHow'))}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pingSeen(true,true);else{lastAct=Date.now();maybeFinishNotif();pingSeen(true);if(view==='chat'&&chat)markRead(chat)}});setInterval(()=>pingSeen(),2000);setTimeout(()=>pingSeen(true),4000);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});

/* ---- Online messaging & calls: WebRTC via PeerJS public broker (internet / mobile data) ---- */
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
let peer=null,conns={},peerReady=false,call=null,localStream=null,pendingCall=null,callTimer=null,retryTimer=null;
const PID=u=>'pf'+(fam?fam.hash:'x')+'-'+u,PUSER=id=>id.slice(id.indexOf('-')+1);
function netStart(){if(typeof Peer==='undefined'){toast(t('netNoLib'));return}
if(peer){try{peer.destroy()}catch{}}
peer=new Peer(PID(me),{config:{iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:global.stun.twilio.com:3478'}]}});
peer.on('open',()=>{peerReady=true;retryAll()});
peer.on('connection',c=>wire(c));
peer.on('call',c=>{try{if(!allowIn(PUSER(c.peer))){try{c.close()}catch(x){}return}}catch(e){}incomingCall(c)});
peer.on('disconnected',()=>{peerReady=false;setTimeout(()=>{try{peer.reconnect()}catch{}},2000)});
peer.on('error',e=>{if(e.type==='unavailable-id'){peer.destroy();setTimeout(netStart,15000)}else if(e.type==='peer-unavailable'){}else if(e.type==='network'||e.type==='server-error'||e.type==='socket-error'){peerReady=false}});
clearInterval(retryTimer);retryTimer=setInterval(retryAll,3000)}
function wire(c){if(!c||!c.peer)return;const u=PUSER(c.peer);
const hello=()=>{try{c.send({t:'hello',user:me,nick:nickOf(me),bio:(((users()[me]||{}).bio)||'').slice(0,200)})}catch{}};
c.on('open',()=>{conns[u]=c;hello();flush(u);if(view==='chat'&&peerOf(chat)===u&&$('#onl'))$('#onl').textContent='● '+t('online')});
c.on('data',d=>onData(u,c,d));
c.on('close',()=>{if(conns[u]===c){delete conns[u];try{chatState()}catch(e){}}});
c.on('error',()=>{})}
function getConn(u){if(!peer||!peerReady||users()[u]?.bot||u===SYSU)return null;const c=conns[u];if(c&&c.open)return c;if(c)return null;
let n;try{n=peer.connect(PID(u),{reliable:true})}catch(e){return null}if(!n)return null;conns[u]=n;wire(n);setTimeout(()=>{if(conns[u]===n&&!n.open){delete conns[u];try{n.close()}catch{}}},9000);return null}
function retryAll(){if(!me)return;chatIdx().filter(k=>k.split('::').includes(me)).forEach(k=>{const u=peerOf(k);if(msgs(k).some(m=>m.id&&m.mid&&m.from===me&&!m.ok))flush(u)})}
async function flush(u){return;const c=getConn(u);if(!c||!c.open)return;const k=ckey(me,u);
for(const m of msgs(k).filter(x=>x.id&&x.mid&&x.from===me&&!x.ok)){try{
if(m.mid){const blob=await idbGet(m.mid);if(!blob)continue;c.send({t:'msg',id:m.id,kind:m.kind,mime:blob.type,text:m.text||'',ts:m.t,data:await blob.arrayBuffer()})}
else c.send({t:'msg',id:m.id,text:m.text,ts:m.t})}catch(e){}}}
async function onData(u,c,d){if(!d||typeof d!=='object')return;
if(d.t==='hello'){const db=users();if(!db[u])db[u]={nick:d.nick||u,salt:'',hash:'peer:',peer:true,t:Date.now()};else if(db[u].peer)db[u].nick=d.nick||u;saveUsers(db);const k=ckey(me,u),i=chatIdx();if(!i.includes(k)){i.push(k);saveIdx(i)}if(view==='chats')drawChatList();if(view==='chat'&&peerOf(chat)===u)renderChat()}
else if(d.t==='msg'){if(!allowIn(u))return;const k=ckey(me,u);let mid;if(d.data){mid='m'+d.id;await idbPut(mid,new Blob([d.data],{type:d.mime||''}))}
const ok=addMsg(k,{id:d.id,from:u,text:d.text||'',kind:d.kind,mid,t:d.ts||Date.now()});try{c.send({t:'ack',id:d.id})}catch{}
const i=chatIdx();if(!i.includes(k)){i.push(k);saveIdx(i)}
if(ok){if(view==='chat'&&chat===k)drawMsgs();else{toast(nickOf(u)+': '+(d.kind?(d.kind==='video'?'🎬':'📷'):d.text));if(view==='chats')drawChatList()}}}
else if(d.t==='ack'){const k=ckey(me,u),a=msgs(k),m=a.find(x=>x.id===d.id);if(m&&!m.ok){m.ok=true;saveMsgs(k,a);if(view==='chat'&&chat===k)drawMsgs()}}}


/* ---- ringtones ---- */
let ac=null,ringTimer=null;