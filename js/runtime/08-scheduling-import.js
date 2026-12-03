// Scheduled messages and account import/export — extracted without changing runtime logic.
function schedLiveStop(){try{if(schedRec&&schedRec.state!=='inactive'){schedRec.onstop=null;schedRec.stop()}}catch(e){}schedRec=null;if(schedPipe){try{schedPipe.stop()}catch(e){}schedPipe=null}if(schedStream){schedStream.getTracks().forEach(x=>x.stop());schedStream=null}clearInterval(schedTick);schedCamOn=false}
function schedCleanup(){schedLiveStop();Object.keys(schedAtt).forEach(k=>{try{URL.revokeObjectURL(schedAtt[k].url)}catch(e){}});schedAtt={};schedTab=null}
function toLocalInput(ts){const d=new Date(ts);return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate())+'T'+pad2(d.getHours())+':'+pad2(d.getMinutes())}
function schedHuman(ts){const d=new Date(ts),n=new Date();const day=d.toDateString()===n.toDateString()?'сегодня':(d.toDateString()===new Date(n.getTime()+864e5).toDateString()?'завтра':d.toLocaleDateString());return day+' в '+pad2(d.getHours())+':'+pad2(d.getMinutes())}
function fmtCd(ms){if(ms<=0)return 'сейчас';const s=Math.ceil(ms/1000),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60),x=s%60;if(d)return d+' д '+h+' ч '+m+' мин';if(h)return h+' ч '+pad2(m)+' мин '+pad2(x)+' с';if(m)return m+' мин '+pad2(x)+' с';return x+' с'}
setInterval(()=>{document.querySelectorAll('.cd[data-when]').forEach(e=>{e.textContent=fmtCd(+e.dataset.when-Date.now())})},1000);
function schedWhenUpd(){const w=$('#schedWhen'),h=$('#schedHuman');if(!w||!h)return;const ts=new Date(w.value).getTime();h.innerHTML=ts&&ts>Date.now()?'Отправится '+schedHuman(ts)+' · через <b class="cd" data-when="'+ts+'">'+fmtCd(ts-Date.now())+'</b>':'Выберите время в будущем'}
function schedQuick(v){const n=new Date();let d;if(v==='h1')d=new Date(Date.now()+36e5);else if(v==='eve'){d=new Date();d.setHours(20,0,0,0);if(d<=n)d=new Date(d.getTime()+864e5)}else{d=new Date(Date.now()+864e5);d.setHours(9,0,0,0)}const w=$('#schedWhen');if(w)w.value=toLocalInput(d.getTime());schedWhenUpd()}
const SCH_TABS=[['voice','🎤','Голосовое'],['photo','📷','Фото'],['video','🎬','Видео'],['circle','⭕','Кружочек']];
function drawSchedChips(){const c=$('#schedChips');if(!c)return;c.innerHTML=SCH_TABS.map(([k,i,n])=>`<button class="tab ${schedTab===k?'on':''}" data-act="schedTab" data-v="${k}">${i}<span>${n}${schedAtt[k]?' ✓':''}</span></button>`).join('')}
function scheduleSheet(){if(!chat)return;schedCleanup();const def=Date.now()+36e5;
openSheet(`<div class="bar" style="justify-content:space-between"><b>${t('schedT')} · ${esc(nickOf(peerOf(chat)))}</b><button class="ibtn" data-act="close">${ic('close')}</button></div>
<textarea id="schedText" placeholder="Текст сообщения (можно оставить пустым)" style="min-height:70px"></textarea>
<div class="sub">Можно добавить сразу несколько вложений: всё уйдёт в выбранное время.</div>
<div class="tabs" id="schedChips"></div>
<div id="schedBody"></div>
<div class="sub" style="margin-top:10px">${t('schedWhen')}</div>
<div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0"><button class="pill" data-act="schedQuick" data-v="h1">Через час</button><button class="pill" data-act="schedQuick" data-v="eve">Сегодня 20:00</button><button class="pill" data-act="schedQuick" data-v="morn">Завтра 09:00</button></div>
<input type="datetime-local" id="schedWhen" value="${toLocalInput(def)}">
<div class="sub" id="schedHuman" style="color:var(--a)"></div>
<button class="btn" id="schedGo" data-act="saveSched">${ic('clock')} ${t('schedSave')}</button>
<div class="err" id="schedErr"></div>`);const w=$('#schedWhen');if(w){w.oninput=schedWhenUpd;w.onchange=schedWhenUpd}drawSchedChips();drawSchedBody();schedWhenUpd()}
function schedTabSet(v){schedLiveStop();schedTab=v;drawSchedChips();drawSchedBody()}
function schedAgain(){const k=schedTab;if(k&&schedAtt[k]){try{URL.revokeObjectURL(schedAtt[k].url)}catch(e){}delete schedAtt[k]}schedLiveStop();drawSchedChips();drawSchedBody()}
function schedTimeTxt(){const s=Math.floor((Date.now()-schedT0)/1000);return '● '+Math.floor(s/60)+':'+pad2(s%60)}
function schedPreviewHTML(a){const tb=schedTab;if(tb==='voice')return `<audio controls src="${a.url}" style="width:100%;margin:10px 0"></audio>`;if(tb==='circle')return `<video id="schedPrev" class="sprev" src="${a.url}" playsinline loop></video><div class="sub" style="text-align:center">Нажмите на кружочек, чтобы посмотреть</div>`;if(tb==='photo')return `<img src="${a.url}" class="slive" style="object-fit:contain">`;return `<video src="${a.url}" controls playsinline class="slive" style="object-fit:contain"></video>`}
function drawSchedBody(){const b=$('#schedBody');if(!b)return;const tb=schedTab;if(!tb){b.innerHTML='';return}
const cur=schedAtt[tb];
if(cur&&!schedRec){b.innerHTML=schedPreviewHTML(cur)+`<button class="btn ghost" data-act="schedAgain">🔄 ${tb==='voice'||tb==='circle'?'Перезаписать':'Выбрать заново'}</button>`;if(tb==='circle'){const v=$('#schedPrev');if(v)v.onclick=()=>{v.paused?v.play():v.pause()}}return}
if(tb==='voice'){b.innerHTML=`<div class="sub" id="schedRecState" style="text-align:center">${schedRec?schedTimeTxt():'Нажмите «Записать» и говорите'}</div><button class="btn" data-act="schedShot">${schedRec?'⏹ Остановить':'🎤 Записать'}</button>`;return}
const circ=tb==='circle';
if(schedCamOn){b.innerHTML=`<video id="schedPrev" class="${circ?'sprev':'slive'}" muted playsinline autoplay></video><div class="sub" id="schedRecState" style="text-align:center">${schedRec?schedTimeTxt():''}</div><div style="display:flex;gap:10px;align-items:center;justify-content:center"><button class="ibtn" data-act="schedFlip" style="font-size:20px">🔄</button><button class="btn" style="flex:1" data-act="schedShot">${tb==='photo'?'📸 Сделать фото':(schedRec?'⏹ Остановить':'● Записать')}</button><button class="ibtn" data-act="schedCamOff">✕</button></div>`;
const el=$('#schedPrev');if(el){if(schedPipe)schedPipe.attach(el);else if(schedStream){el.srcObject=schedStream;el.classList.toggle('mir',schedFacing==='user');el.play().catch(()=>{})}}return}
b.innerHTML=circ?`<div class="sprev" style="display:grid;place-items:center;font-size:40px;color:#666">⭕</div><button class="btn" data-act="schedCamOn">📷 Включить камеру</button>`:`<div style="display:flex;gap:10px"><button class="btn" style="flex:1" data-act="schedCamOn">📷 Снять</button><label class="btn ghost" style="flex:1;text-align:center;cursor:pointer">🖼 Из галереи<input type="file" id="schedFile" accept="${tb==='photo'?'image/*':'video/*'}" style="display:none"></label></div>`;
const f=$('#schedFile');if(f)f.onchange=()=>{const x=f.files[0];if(!x)return;if(schedAtt[tb])try{URL.revokeObjectURL(schedAtt[tb].url)}catch(e){}schedAtt[tb]={file:x,url:URL.createObjectURL(x)};drawSchedChips();drawSchedBody()}}
async function schedOpenStream(){if(schedStream){schedStream.getTracks().forEach(x=>x.stop());schedStream=null}const aud=schedTab==='video'?voiceAC():false;let s;try{s=await camGetExact(schedFacing,false,aud)}catch(e){s=await camGet(schedFacing,false,aud)}if(schedFacing==='user'){try{s=mirrorStream(s)}catch(e){}}schedStream=s;const el=$('#schedPrev');if(el){el.srcObject=s;el.play().catch(()=>{})}}
async function schedCamOpen(){schedLiveStop();schedCamOn=true;drawSchedBody();try{if(schedTab==='circle'){schedPipe=await circleStart($('#schedPrev'))}else{schedFacing='environment';await schedOpenStream()}}catch(e){schedCamOn=false;drawSchedBody();toast(t('noMedia'))}}
async function schedFlip(){if(schedPipe){await schedPipe.flip();return}if(schedRec){toast('Камеру можно переключить до начала записи');return}const old=schedFacing;schedFacing=old==='user'?'environment':'user';try{await schedOpenStream()}catch(e){schedFacing=old;toast('Не удалось переключить камеру');try{await schedOpenStream()}catch(x){}}}
function schedShot(){const tb=schedTab;
if(tb==='photo'){const v=$('#schedPrev');if(!v||!v.videoWidth)return;const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);c.toBlob(bl=>{if(!bl)return;if(schedStream){schedStream.getTracks().forEach(x=>x.stop());schedStream=null}schedCamOn=false;if(schedAtt.photo)try{URL.revokeObjectURL(schedAtt.photo.url)}catch(e){}schedAtt.photo={file:bl,url:URL.createObjectURL(bl)};drawSchedChips();drawSchedBody()},'image/jpeg',.95);return}
if(schedRec){schedRecStop();return}schedRecStart()}
async function schedRecStart(){const tb=schedTab,isV=tb!=='voice';let src=null;
if(!isV){try{schedStream=await navigator.mediaDevices.getUserMedia({audio:voiceAC()})}catch(e){schedStream=null;const s=$('#schedRecState');if(s)s.textContent='Нет доступа к микрофону';return}src=schedStream}else src=schedPipe?schedPipe.out:schedStream;
if(!src)return;
const mimes=isV?['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm','video/mp4']:['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus'];
const mime=(window.MediaRecorder&&mimes.find(x=>MediaRecorder.isTypeSupported(x)))||'';let mr;
try{mr=new MediaRecorder(src,Object.assign(mime?{mimeType:mime}:{},isV?{videoBitsPerSecond:tb==='circle'?2500000:5000000,audioBitsPerSecond:128000}:{audioBitsPerSecond:128000}))}catch(e){toast(t('noMedia'));return}
schedRec=mr;schedChunks=[];
mr.ondataavailable=e=>{if(e.data&&e.data.size)schedChunks.push(e.data)};
mr.onstop=()=>{clearInterval(schedTick);const type=mr.mimeType||mime||(isV?'video/webm':'audio/webm');const blob=new Blob(schedChunks,{type});if(schedPipe){schedPipe.stop();schedPipe=null}if(schedStream){schedStream.getTracks().forEach(x=>x.stop());schedStream=null}schedRec=null;schedCamOn=false;if(blob.size<500){toast(t('recShort'))}else{if(schedAtt[tb])try{URL.revokeObjectURL(schedAtt[tb].url)}catch(e){}schedAtt[tb]={file:blob,url:URL.createObjectURL(blob)}}drawSchedChips();drawSchedBody()};
mr.start(500);schedT0=Date.now();clearInterval(schedTick);const lim=tb==='circle'?60000:300000;schedTick=setInterval(()=>{const s=$('#schedRecState');if(s)s.textContent=schedTimeTxt();if(Date.now()-schedT0>lim)schedRecStop()},250);
drawSchedBody()}
function schedRecStop(){if(schedRec&&schedRec.state!=='inactive')schedRec.stop()}
function updateSchedGo(){}
function saveSched(){const er=$('#schedErr');try{if(schedRec){er.textContent='Сначала остановите запись';return}
const v=$('#schedWhen').value,when=new Date(v).getTime();if(!when||when<=Date.now()){er.textContent='Выберите будущую дату и время';return}
const text=(($('#schedText')||{}).value||'').trim();
const atts=['voice','circle','photo','video'].filter(k=>schedAtt[k]).map(k=>[k,schedAtt[k].file]);
if(!text&&!atts.length){er.textContent='Введите текст или добавьте вложение';return}
const list=schedList(),puts=[];let n=0;const k0=chat;
if(text)list.push({id:uid(),chat:k0,text,kind:'text',mid:'',when:when+(n++),created:Date.now()});
atts.forEach(([k,f])=>{const id=uid();list.push({id,chat:k0,text:'',kind:k,mid:'m'+id,when:when+(n++),created:Date.now()});puts.push(idbPut('m'+id,f))});
saveSchedList(list);
const done=()=>{closeSheet();toast(t('schedDone'));checkSched();if(view==='chat')drawMsgs()};
Promise.all(puts).then(done).catch(e=>{console.error(e);done()})}catch(e){if(er)er.textContent='Ошибка: '+(e&&e.message?e.message:e)}}
function checkSched(){if(!me)return;const a=schedList();if(!a.length)return;let ch=false;const now=Date.now();
a.filter(s=>s.when<=now&&!s.sent).sort((x,y)=>x.when-y.when).forEach(s=>{s.sent=true;ch=true;try{const k=s.chat,pe=peerOf(k);if(!canMessage(pe)){toast(t('restricted'));return}const m={id:s.id,from:me,to:pe,text:s.text||'',t:Date.now(),ok:false,sch:1};if(s.kind&&s.kind!=='text'){m.kind=s.kind==='photo'?'image':s.kind;m.mid=s.mid}addMsg(k,m);if(view==='chat'&&chat===k)drawMsgs()}catch(e){console.error(e)}});
if(ch){saveSchedList(a.filter(x=>!x.sent));if(view==='chats')drawChatList();flushRelay()}}
setInterval(checkSched,3000);
const SK={voice:['🎤','Голосовое сообщение'],photo:['📷','Фото'],video:['🎬','Видео'],circle:['⭕','Кружочек'],text:['✏️','']};
function schedSheet(){const a=schedList().sort((x,y)=>x.when-y.when);
const items=a.length?a.map(s=>`<div class="r2" data-act="schedView" data-sid="${s.id}"><div class="ico" style="background:var(--card)">${(SK[s.kind]||SK.text)[0]}</div><div class="grow"><b>${esc((s.text||(SK[s.kind]||SK.text)[1]).slice(0,60))}</b><small>${esc(nickOf(peerOf(s.chat)))} · ${schedHuman(s.when)} · через <span class="cd" data-when="${s.when}">${fmtCd(s.when-Date.now())}</span></small></div><button class="ibtn" data-act="schedCancel" data-id="${s.id}">${ic('trash')}</button></div>`).join(''):`<div class="sub" style="text-align:center">${t('schedEmpty')}</div>`;
openSheet(`<div class="bar" style="justify-content:space-between"><b>${t('schedList')}</b><button class="ibtn" data-act="close">${ic('close')}</button></div>${items}`)}
async function schedView(id){const s=schedList().find(x=>x.id===id);if(!s)return;
openSheet(`<div class="bar" style="justify-content:space-between"><b>Запланировано</b><button class="ibtn" data-act="close">${ic('close')}</button></div><div class="sub">${esc(nickOf(peerOf(s.chat)))} · ${schedHuman(s.when)}</div><div style="text-align:center;font-size:24px;font-weight:800;margin:10px 0;color:var(--a)">через <span class="cd" data-when="${s.when}">${fmtCd(s.when-Date.now())}</span></div><div id="svBody">${s.kind==='text'?`<div class="bubble me">${esc(s.text)}</div>`:'<div class="sub">Загрузка…</div>'}</div><button class="btn" data-act="schedNow" data-id="${s.id}">Отправить сейчас</button><button class="btn ghost" data-act="schedCancel" data-id="${s.id}">Отменить отправку</button>`);
if(s.kind!=='text'){try{const bl=await idbGet(s.mid);const b=$('#svBody');if(!b)return;if(!bl){b.innerHTML='<div class="sub">Файл не найден</div>';return}const u=URL.createObjectURL(bl);b.innerHTML=s.kind==='voice'?`<audio controls src="${u}" style="width:100%"></audio>`:s.kind==='photo'?`<img src="${u}" class="slive" style="object-fit:contain">`:s.kind==='circle'?`<video class="sprev" src="${u}" playsinline loop onclick="this.paused?this.play():this.pause()"></video>`:`<video src="${u}" controls playsinline class="slive" style="object-fit:contain"></video>`}catch(e){}}}
/* link transfer */
const APP_URL=''; /* сюда впишите свой домен, например 'https://arevchat.example/' — иначе берётся адрес, с которого открыто приложение */
function appBase(){const u=String(APP_URL||'').trim();if(u)return u.replace(/#.*$/,'').replace(/\/?$/,'/');return location.origin+location.pathname.replace(/index\.html$/i,'')}
async function buildLink(){let a=users()[me]||{};if(!a.lc||codeLeft(a)<=0){const db=users();if(!db[me])throw new Error('nocode');db[me].lc=genCode();db[me].lcT=Date.now();saveUsers(db);a=db[me]}await codePush(true);return appBase()+'#c='+a.lc}

async function qrImport(code){
const id=String(code).trim();if(!id)throw new Error('noid');
const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(id),'PBKDF2',false,['deriveKey']);
const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:new TextEncoder().encode('arevchat-xfer-v2'),iterations:300000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);
const evs=await sbGet('impxfer_'+id,0,true);const ev=evs[0];
if(!ev||!ev.attachment)throw new Error('Пусто');
const f=await sbFileFetch(ev.attachment.url);if(!f.ok)throw new Error('file '+f.status);
const buf=new Uint8Array(await f.arrayBuffer());
const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12)},key,buf.slice(12));
const o=JSON.parse(new TextDecoder().decode(pt));
impApply(o,'login');
}


async function parseLink(s){const m=String(s).match(/#imp=([rz])([A-Za-z0-9_-]+)/);if(!m)throw new Error('bad');let b=m[2].replace(/-/g,'+').replace(/_/g,'/');while(b.length%4)b+='=';const arr=Uint8Array.from(atob(b),c=>c.charCodeAt(0));let txt;
if(m[1]==='z'){txt=await new Response(new Blob([arr]).stream().pipeThrough(new DecompressionStream('gzip'))).text()}else txt=new TextDecoder().decode(arr);return JSON.parse(txt)}
function impApply(o,mode){const keys=Object.keys(o).filter(k=>k.startsWith('ps')&&(mode==='login'||k!=='psMe'));if(!keys.length)throw new Error('empty');keys.forEach(k=>localStorage[k]=o[k]);if(mode==='login'){try{localStorage.gLoginPend='1'}catch(e){}}if(mode==='login')toast('Аккаунт восстановлен. Входим…');try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}setTimeout(()=>location.reload(),600)}
function impSheet(mode){window.impMode=mode;window.__impOkT=Date.now();openSheet(`<div class="bar" style="justify-content:space-between"><b>${mode==='login'?'Войти по ссылке':'Импорт ссылки'}</b><button class="ibtn" data-act="close">${ic('close')}</button></div><div class="sub">Вставьте ссылку для входа.</div><textarea id="impTxt" placeholder="Ссылка" style="min-height:90px"></textarea><div class="err" id="impErr"></div><button class="btn" data-act="impTxtGo">Войти</button>`)}
async function impTxtGo(){const s=(($('#impTxt')||{}).value||'').trim(),er=$('#impErr');if(!s){er.textContent='Вставьте ссылку';return}try{{const mc=s.match(/#c=([A-Za-z0-9]{12})/)||(s.indexOf('{')<0&&normCode(s).length===12?[0,normCode(s)]:null);if(mc){closeSheet();login(mc[1].toUpperCase());return}}if(/#xfer=/.test(s)){const m=s.match(/#xfer=([A-Za-z0-9_-]+)/);if(m){await qrImport(m[1]);return}}if(!s.includes('#imp='))throw new Error('неверная ссылка');const o=await parseLink(s);impApply(o,window.impMode||'login')}catch(e){er.textContent='Не удалось прочитать ссылку: '+(e&&e.message?e.message:e)}}
async function exportLink(){const ok=await deviceGate('Подтвердите, что это вы, чтобы создать ссылку переноса.');if(!ok)return;try{const link=await buildLink();
openSheet(`<div class="bar" style="justify-content:space-between"><b>Ссылка для переноса</b><button class="ibtn" data-act="close">${ic('close')}</button></div><textarea id="linkOut" readonly style="min-height:90px">${esc(link)}</textarea><div class="sub">Ссылка со входом по коду. Одноразовая, действует 20 минут. Не показывайте никому: по ней можно войти в аккаунт.${location.protocol==='file:'?' Приложение открыто как файл — на другом устройстве ссылка не откроется, вставляйте её в поле «Добавить аккаунт».':''}</div><button class="btn" data-act="copyLink">📋 Копировать ссылку</button>`)}catch(e){toast('Не удалось создать ссылку: '+(e&&e.message?e.message:e))}}
function copyLink(){const x=$('#linkOut');if(!x)return;x.select();const v=x.value;(navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(v):Promise.reject()).then(()=>toast('Ссылка скопирована')).catch(()=>{try{document.execCommand('copy');toast('Ссылка скопирована')}catch(e){toast('Выделите и скопируйте вручную')}})}
/* login transfer */
function loginSheet(){try{openSheet(`<div class="bar" style="justify-content:space-between"><b>Вход в аккаунт</b><button class="ibtn" data-act="close">${ic('close')}</button></div>
<div class="grp">
<div class="r2" data-act="liPass"><div class="ico" style="background:#34c759">${ic('lock')}</div><div class="grow"><b>Код входа</b><small>Ввести случайный код</small></div></div>
<div class="r2" data-act="liLink"><div class="ico" style="background:#2f9bff">${ic('copy')}</div><div class="grow"><b>Ссылка</b><small>Вставить ссылку переноса</small></div></div>
</div>`)}catch(e){console.error(e);toast('Не удалось открыть вход: '+e.message)}}
function liPass(){closeSheet();const b=$('#passBox');if(b)b.style.display='block';const u=$('#lCode');if(u)u.focus()}
function liLink(){impSheet('login')}
async function liJSON(){const ok=await deviceGate('Подтвердите, что это вы, чтобы импортировать JSON.');if(!ok)return;impSheet('login')}


let __qrLink='';


/* chat features */
let replyTo=null;