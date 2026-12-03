// Media, viewer and profile utilities — extracted without changing runtime logic.
function editFamSheet(){openSheet(`<div class="bar" style="justify-content:space-between"><b>${t('famCode')}</b><button class="ibtn" data-act="close">${ic('close')}</button></div><div class="sub">${t('famHint')}</div><input id="famIn" placeholder="${t('famCode')}" autocapitalize="none" value="${esc((users()[me]||{}).fam||'')}">${(users()[me]||{}).fam?'<button class="btn ghost" data-act="famCopy" style="margin-bottom:8px">Скопировать</button>':''}<button class="btn" data-act="saveFam">${t('save')}</button>`)}
async function saveFam(){const v=$('#famIn').value.trim().toLowerCase().replace(/\s+/g,' ');if(v.length<4){toast(t('famShort'));return}const old=((users()[me]||{}).fam||'');if(old&&old!==v){famConfirm(v);return}applyFam(v)}



const unreadOf=k=>msgs(k).filter(m=>m.from!==me&&!m.s).length;
function updateNavBadge(){let n=0;try{chatIdx().filter(k=>k.split('::').includes(me)).forEach(k=>n+=unreadOf(k))}catch(e){}
const b=document.querySelector('.nb[data-view="chats"]');if(!b)return;if(n>0)b.setAttribute('data-badge',n>99?'99+':n);else b.removeAttribute('data-badge')}
function migrateSeen(){if(localStorage['psSeen_'+me])return;chatIdx().forEach(k=>{if(!k.split('::').includes(me))return;const a=msgs(k);a.forEach(m=>{if(m.from!==me)m.s=true});saveMsgs(k,a)});localStorage['psSeen_'+me]='1'}

function openViewer(src){$('#vImg').src=src;const v=$('#viewer');v.classList.remove('zoom');v.style.display='flex';try{if(v.requestFullscreen)v.requestFullscreen().catch(()=>{})}catch(e){}}
function closeViewer(){const v=$('#viewer');v.style.display='none';try{if(document.fullscreenElement)document.exitFullscreen()}catch(e){}}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)$('#viewer').style.display='none'});
document.addEventListener('dblclick',e=>{if(e.target.id==='vImg')$('#viewer').classList.toggle('zoom')});

let pNoOld=false;
async function deviceAuth(){try{if(!window.PublicKeyCredential||!navigator.credentials||!isSecureContext)return null;const ch=crypto.getRandomValues(new Uint8Array(32)),saved=localStorage['psWa_'+me];
if(saved){await navigator.credentials.get({publicKey:{challenge:ch,allowCredentials:[{type:'public-key',id:unb64u(saved),transports:['internal']}],userVerification:'required',timeout:60000}});return true}
const cred=await navigator.credentials.create({publicKey:{challenge:ch,rp:{name:'ArevChat'},user:{id:crypto.getRandomValues(new Uint8Array(16)),name:me,displayName:me},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'},timeout:60000,attestation:'none'}});
localStorage['psWa_'+me]=b64u(cred.rawId);return true}catch(e){if(e&&e.name==='NotAllowedError'){delete localStorage['psWa_'+me];return false}return null}}
async function passStart(){const r=await deviceAuth();if(r===false){toast(t('authCancel'));return}passSheet(r===true)}
function passSheet(noOld){pNoOld=!!noOld;openSheet(`<div class="bar" style="justify-content:space-between"><b>${t('chPass')}</b><button class="ibtn" data-act="close">${ic('close')}</button></div>${noOld?'':`<input id="pOld" type="password" placeholder="${t('oldPass')}" autocomplete="current-password">`}<input id="pNew" type="password" placeholder="${t('newPass')}" autocomplete="new-password" inputmode="numeric"><input id="pNew2" type="password" placeholder="${t('confirmPass')}" autocomplete="new-password" inputmode="numeric"><div class="sub">${t('passRule')}</div><div class="err" id="pErr2"></div><button class="btn" data-act="savePass">${t('save')}</button>`)}
async function savePass(){const n=$('#pNew').value,n2=$('#pNew2').value,db=users(),a=db[me];if(!a||a.hash==='peer:')return;
if(!pNoOld&&await hashPw($('#pOld').value,a.salt)!==a.hash){$('#pErr2').textContent=t('passBad');return}
if((n.match(/\d/g)||[]).length<5){$('#pErr2').textContent=t('passRule');return}
if(n!==n2){$('#pErr2').textContent=t('passMismatch');return}
const salt=Math.random().toString(36).slice(2);a.salt=salt;a.hash=await hashPw(n,salt);saveUsers(db);closeSheet();toast(t('passDone'))}
function spKey(c){return 'psSp_'+me+'_'+c}
function archiveSpace(code){const idx=chatIdx().filter(k=>k.split('::').includes(me)),d={idx,m:{},peers:{}};idx.forEach(k=>{d.m[k]=localStorage.getItem('psM2_'+k);localStorage.removeItem('psM2_'+k)});
const db=users();Object.keys(db).forEach(u=>{if(db[u].peer){d.peers[u]=db[u];delete db[u]}});saveUsers(db);saveIdx(chatIdx().filter(k=>!k.split('::').includes(me)));localStorage[spKey(code)]=JSON.stringify(d)}
function restoreSpace(code){const raw=localStorage[spKey(code)];if(!raw)return;try{const d=JSON.parse(raw),idx=chatIdx();d.idx.forEach(k=>{if(d.m[k]!=null)localStorage.setItem('psM2_'+k,d.m[k]);if(!idx.includes(k))idx.push(k)});saveIdx(idx);const db=users();Object.keys(d.peers).forEach(u=>{if(!db[u])db[u]=d.peers[u]});saveUsers(db);localStorage.removeItem(spKey(code))}catch(e){}}
function applyFam(v){const db0=users(),old=(db0[me]||{}).fam||'';if(old&&old!==v){archiveSpace(old);restoreSpace(v)}const db=users();db[me].fam=v;saveUsers(db);closeSheet();localStorage['psSb_'+me]=0;location.reload()}
function famConfirm(v){openSheet(`<div class="bar" style="justify-content:space-between"><b>${t('famCode')}</b><button class="ibtn" data-act="close">${ic('close')}</button></div><div class="sub" style="font-size:15px;color:var(--text)">${t('famChangeWarn')}</div><button class="btn" data-act="famGo" data-v="${esc(v)}">${t('famGo')}</button>`)}
let nbT;function banner(title,text,k){const b=$('#nbn');if(!b)return;b.innerHTML=`<b>${esc(title)}</b><div>${esc(text)}</div>`;b.dataset.k=k||'';b.classList.add('show');clearTimeout(nbT);nbT=setTimeout(()=>b.classList.remove('show'),4500);try{if(navigator.vibrate)navigator.vibrate([120,60,120]);beep(880,.14,.2)}catch(e){}}

/* ---- media over relay (voice, circles, photos, video) ---- */
const MEDIA_MAX=8*1024*1024;
async function uploadMedia(to,m){const blob=await idbGet(m.mid);if(!blob)throw new Error('nofile');if(blob.size>MEDIA_MAX)throw new Error('big');
let au='';try{au=await sbUpload(new Uint8Array(await blob.arrayBuffer()))}catch(e){}
if(!au&&blob.size<=300*1024){try{au=await new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>res('');r.readAsDataURL(blob)})}catch(e){}
if(au){const kk=chatIdx().find(k=>msgs(k).some(y=>y.id===m.id));if(kk){const a=msgs(kk),x=a.find(y=>y.id===m.id);if(x){x.au=au;saveMsgs(kk,a)}adDump().catch(()=>{})}}}
if(au){const kk=chatIdx().find(k=>msgs(k).some(y=>y.id===m.id));if(kk){const a=msgs(kk),x=a.find(y=>y.id===m.id);if(x){x.au=au;saveMsgs(kk,a)}adDump().catch(()=>{})}}
const iv=crypto.getRandomValues(new Uint8Array(12)),ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},fam.key,await blob.arrayBuffer())),body=new Uint8Array(12+ct.length);body.set(iv);body.set(ct,12);
const meta=await seal({t:'media',id:m.id,from:me,to,kind:m.kind,mime:blob.type,dur:m.dur||0,ts:m.t,nick:nickOf(me),rp:m.rp,fw:m.fw});
const url=await sbUpload(body);await sbPost(fam.topic,meta+'|'+url);
const lbl={voice:t('lblVoice'),circle:t('lblCircle'),video:t('lblVideo'),image:t('lblPhoto')}[m.kind]||'📎';
pushRemote(to,'ArevChat · '+nickOf(me),localStorage.psPushText==='0'?t('newMsg'):lbl,4)}
async function recvMedia(o,url,evId,old){try{const r=await sbFileFetch(url);if(!r.ok)throw 0;const buf=new Uint8Array(await r.arrayBuffer()),pt=await famDec(buf);
const mid='m'+o.id;await idbPut(mid,new Blob([pt],{type:o.mime||'application/octet-stream'}));
const u=o.from,db=users();if(!db[u])db[u]={nick:o.nick||u,salt:'',hash:'peer:',peer:true,t:Date.now()};saveUsers(db);
const k=ckey(me,u),i=chatIdx();if(!i.includes(k)){i.push(k);saveIdx(i)}
if(addMsg(k,{id:o.id,from:u,text:'',kind:o.kind,mid,dur:o.dur||0,t:o.ts||Date.now(),rp:o.rp,fw:o.fw})){if(!old)pubX({t:'dlv',from:me,to:u,ids:[o.id]},u);
if(view==='chat'&&chat===k&&!document.hidden){drawMsgs();markRead(k)}else{if(!old){banner('ArevChat · '+nickOf(u),preview({kind:o.kind,mid:1}),k);notifyLocal(nickOf(u),preview({kind:o.kind,mid:1}),'m-'+u)}if(view==='chats')drawChatList();updateNavBadge()}}}catch(e){if(evId)delete seen[evId]}}
/* ---- voice messages & video circles ---- */
let rec=null;
async function recStart(kind){if(rec||!chat||!fam)return;if(!canMessage(peerOf(chat))){toast(t('restricted'));return}let st,pipe=null;
try{if(kind==='circle'){pipe=await circleStart($('#recPrev'));st=pipe.out}else st=await navigator.mediaDevices.getUserMedia({audio:voiceAC()})}catch(e){toast(t('noMedia'));return}
const mimes=kind==='circle'?['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm','video/mp4']:['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus'];
const mime=(window.MediaRecorder&&mimes.find(x=>MediaRecorder.isTypeSupported(x)))||'';let mr;
try{mr=new MediaRecorder(st,Object.assign(mime?{mimeType:mime}:{},kind==='circle'?{videoBitsPerSecond:1200000,audioBitsPerSecond:128000}:{audioBitsPerSecond:128000}))}catch(e){st.getTracks().forEach(x=>x.stop());if(pipe)pipe.stop();toast(t('noMedia'));return}
const r=rec={kind,st,mr,pipe,chunks:[],t0:Date.now(),send:false,k:chat};
mr.ondataavailable=e=>{if(e.data&&e.data.size)r.chunks.push(e.data)};
mr.onstop=()=>{rec=null;clearInterval(r.iv);st.getTracks().forEach(x=>x.stop());if(pipe)pipe.stop();$('#recF').style.display='none';$('#rec').style.display='none';$('#recPrev').srcObject=null;if(!r.send)return;
const dur=Math.round((Date.now()-r.t0)/1000);if(dur<1){toast(t('recShort'));return}
sendRec(r.k,kind,new Blob(r.chunks,{type:mr.mimeType||mime||(kind==='circle'?'video/webm':'audio/webm')}),dur)};
$('#rec').style.display='flex';$('#recPrev').style.display=kind==='circle'?'block':'none';$('#recT').textContent='0:00';
$('#recF').style.display=kind==='circle'?'':'none';if(kind==='circle'&&pipe)pipe.attach($('#recPrev'));
mr.start(500);r.iv=setInterval(()=>{const x=Math.round((Date.now()-r.t0)/1000);$('#recT').textContent=fmtDur(x);if(x>=(kind==='circle'?40:300))recStop(true)},300)}
function recStop(send){if(!rec)return;rec.send=!!send;try{rec.mr.stop()}catch(e){}}
async function sendRec(k,kind,blob,dur){const id=uid(),mid='m'+id;await idbPut(mid,blob);addMsg(k,{id,from:me,text:'',kind,mid,dur,t:Date.now(),ok:false});if(view==='chat'&&chat===k)drawMsgs();flushRelay()}

const TH=[['bg','cBg'],['card','cCard'],['text','cText'],['a','cA'],['a2','cA2']];