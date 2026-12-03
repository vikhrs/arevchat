// Navigation, chat rendering and profiles — extracted without changing runtime logic.
function go(v){try{localStorage.gView=v;localStorage.removeItem('gChat')}catch(e){}view=v;chat=null;resetChatUI();$$('.nb').forEach(b=>b.classList.toggle('on',b.dataset.view===v));render()}
const grads=['#ff6b6b,#7c5cff','#ff7a1a,#2b5cff','#ffb347,#ff5d7a','#7cf29a,#0ea5a5','#b06bff,#ff5da2','#37c8ff,#1c2b7a'];
const gr=id=>grads[[...String(id)].reduce((a,c)=>a+c.charCodeAt(0),0)%grads.length];
const avg=p=>{const v=Object.values(p.ratings||{});return v.length?(v.reduce((a,b)=>a+b,0)/v.length):0};




function render(){try{renderInner()}catch(e){console.error(e);$('#screen').innerHTML='<div class="card"><b>Error</b><div class="sub">'+esc(e.message)+'</div></div>'}}
function renderInner(){const nv=document.querySelector('nav');if(nv)nv.style.display=view==='chat'?'none':'';const hd=document.querySelector('#app>header');if(hd)hd.style.display=view==='chat'?'none':'';const s=$('#screen');s.className='';s.innerHTML='';$('#composer').style.display='none';
if(view==='chats')return renderChats();
if(view==='chat')return renderChat();
if(view==='profile')return renderProfile();
if(view==='settings')return renderSettings()}

function openSheet(h){$('#sheetBox').innerHTML=h;$('#sheet').style.display='flex'}
function closeSheet(){try{schedCleanup()}catch(e){}$('#sheet').style.display='none';$('#sheetBox').innerHTML=''}
let pq='';
function renderChats(){const s=$('#screen');
s.innerHTML=`<div class="stbar" id="stbar"></div><div class="sbar">${ic('search')}<input id="pIn" placeholder="${t('searchUser')}" value="${esc(pq)}" autocapitalize="none" autocomplete="off" spellcheck="false"></div><div id="clist"></div>`;
drawStories();const draw=()=>{pq.trim()?drawPeople():drawChatList()};draw();const i=$('#pIn');i.oninput=()=>{pq=i.value;draw()}}
function resetChatUI(){searchOpen=false;newOpen=false;q='';pq=''}
function drawChatList(){if(window.__M)return __drawChatListRaw();return __memo(__drawChatListRaw)}
function __drawChatListRaw(){if(pq&&pq.trim()&&view==='chats'){drawPeople();return}const L=$('#clist');if(!L)return;const ql=q.trim().toLowerCase();L.innerHTML='';const items=[];
chatIdx().filter(k=>k.split('::').includes(me)&&(msgs(k).some(x=>!x.del)||sysC(k))).forEach(k=>{const peer=k.split('::').find(x=>x!==me)||me,m=msgs(k),last=m.slice().reverse().find(x=>!x.del);
let snip=last?preview(last):'';if(ql){const hit=m.slice().reverse().find(x=>(x.text||'').toLowerCase().includes(ql));const nameHit=peer.includes(ql)||nickOf(peer).toLowerCase().includes(ql);if(!hit&&!nameHit)return;if(hit)snip=hit.text}
items.push({k,peer,snip,t:last?last.t:0,n:unreadOf(k)})});
items.sort((a,b)=>(sysC(b.k)-sysC(a.k))||(pinnedC(b.k)-pinnedC(a.k))||(b.t-a.t));
items.forEach(it=>{const d=document.createElement('div');d.className='chat'+(it.n?' unr':'');d.dataset.chat=it.k;
d.innerHTML=`${av(it.peer,46)}<div><b>${pinnedC(it.k)&&!sysC(it.k)?'📌 ':''}${esc(nickOf(it.peer))}${vb(it.peer)}</b> <span class="sub">@${esc(it.peer)}</span><small>${esc(it.snip)}</small></div>${it.n?`<span class="bdg">${it.n>99?'99+':it.n}</span>`:''}`;L.appendChild(d)});updateNavBadge()}
function drawPeople(){const L=$('#clist');if(!L)return;const ql=pq.trim().toLowerCase().replace(/^@/,'');L.innerHTML='';const db=users();
const hits=Object.keys(db).filter(u=>u!==me&&ql&&u.startsWith(ql)&&!regBad(u));hits.forEach(u=>{
const d=document.createElement('div');d.className='chat';d.dataset.person=u;
d.innerHTML=`${av(u,46)}<div><b>${esc(db[u].nick)}${vb(u)}</b> <span class="sub">@${esc(u)}</span></div>`;L.appendChild(d)});
}
function restrictSheet(u){const d=users()[u]||{},byBlock=(d.bk||[]).includes(me);openSheet(`<div style="text-align:center;padding:10px 6px">${av(u,72)}<div style="font-size:34px;margin:10px 0 4px">${byBlock?'🚫':'🔒'}</div><div style="font-weight:800;font-size:17px;margin-bottom:6px">${byBlock?'Вас заблокировал пользователь':'Пользователь ограничил получение сообщений'}</div><div class="sub">${byBlock?'Вы не можете ему писать и звонить.':(d.pm==='contacts'?'Он принимает сообщения только от тех, кому написал первым.':'Сейчас ему нельзя написать.')}</div><button class="btn" data-act="close" style="margin-top:12px">Понятно</button></div>`)}
function openPerson(u){if(u===SYSU){resetChatUI();openChat(ckey(me,SYSU));return}const db=users();if(!db[u]){toast(t('notFound'));return}if(!isBlocked(u)&&!canMessage(u)){restrictSheet(u);return}resetChatUI();openChat(ckey(me,u))}
function openChat(k){try{setReply(null)}catch(e){}try{localStorage.gChat=k}catch(e){}chat=k;view='chat';render()}
function peerOf(k){return k.split('::').find(x=>x!==me)||me}
function isOnline(u){return !!(conns[u]&&conns[u].open)}
function fmtDur(n){const m=Math.floor(n/60),x=n%60;return m+':'+String(x).padStart(2,'0')}
function hhmm(ts){return new Date(ts).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}
function preview(m){if(m.kind==='call'){const o=m.dir==='out';return '📞 '+(o?(m.video?t('outVid'):t('outCall')):(m.st==='missed'?t('missedCall'):(m.video?t('inVid'):t('inCall'))))}
if(m.mid)return {voice:t('lblVoice'),circle:t('lblCircle'),video:t('lblVideo')}[m.kind]||t('lblPhoto');return m.text||''}
function renderChat(){window.__cq='';const s=$('#screen'),peer=peerOf(chat);s.className='chatv';
s.innerHTML=`<div class="chead"><div class="bar"><button class="ibtn" data-act="backChats">${ic('back')}</button><div${peer===SYSU?'':' data-act="contact" data-id="'+peer+'"'} style="display:flex;align-items:center;gap:10px;flex:1;${peer===SYSU?'':'cursor:pointer;'}min-width:0">${av(peer,40)}<div style="min-width:0"><b>${esc(nickOf(peer))}${vb(peer)}</b><div class="sub" style="margin:0;font-size:12px" id="onl">${seenText(peer)}</div></div></div><button class="ibtn" data-act="callA">${ic('phone')}</button><button class="ibtn" data-act="callV">${ic('cam')}</button><button class="ibtn" data-act="chatMenu" data-id="${chat}" style="font-size:20px">⋮</button></div><div id="pinbar"></div></div><div id="ml"></div><div id="restr" class="restr"></div>`;
drawMsgs();markRead(chat);chatState();try{if(peer!==SYSU){pubX({t:'lsreq',from:me,to:peer},peer);pull()}}catch(e){}setTimeout(()=>{const m=$('#ml');if(m&&view==='chat')m.scrollTop=m.scrollHeight},200)}
function msgHTML(m){
if(m.sys){const x=m.sys,h=s=>esc(String(s||''));return `<div class="bubble sysm" data-id="${m.id||''}"><div style="font-weight:800;font-size:15px;margin-bottom:8px">${x.dev?'🔐 ':'👋 '}${h(x.title)}</div>${x.dev?`<div style="line-height:1.6">📱 <b>Устройство:</b> ${h(x.dev)}<br>🌍 <b>Откуда:</b> ${h(x.place)}<br>🕒 <b>Время:</b> ${h(x.when)}</div><div class="sub" style="margin-top:8px">Если это были не вы — откройте Настройки → Устройства и нажмите «Выйти» на незнакомом устройстве.</div>`:`<div style="line-height:1.5">${h(x.text)}</div>`}<div class="mtimes">${hhmm(m.t)}</div></div>`}
if(m.kind==='call'){const o=m.dir==='out',miss=!o&&m.st==='missed';const label=o?(m.video?t('outVid'):t('outCall')):(miss?t('missedCall'):(m.video?t('inVid'):t('inCall')));
const sub=hhmm(m.t)+(m.dur?' · '+fmtDur(m.dur):'')+(o&&m.st==='missed'?' · '+t('noAnswer'):'');
return `<div class="callmsg ${miss?'miss':''}"><span class="cic">${ic(m.video?'cam':'phone')}</span><div><b>${label}</b><small>${sub}</small></div></div>`}
const rx=m.rx||{},g={};Object.values(rx).forEach(e=>{g[e]=(g[e]||0)+1});
const chips=Object.keys(g).map(e=>`<span class="rxc ${rx[me]===e?'on':''}" data-rx="${e}" data-mid2="${m.id}">${e}${g[e]>1?' '+g[e]:''}</span>`).join('');
const own=m.from===me;const st=`<div class="mtimes">${t('sentAt')} ${hhmm(m.t)}${m.ed?' · изменено':''}${own?(m.rt?` · ${t('readAt')} ${hhmm(m.rt)}`:(m.rd?` · ${t('readAt')}`:'')):''}</div>`;
return `<div class="bubble ${own?'me':''} ${m.pin?'pinned':''}" data-id="${m.id||''}" ${m.mid?`data-mid="${m.mid}" data-kind="${m.kind}"`:''}>${m.pin?'📌 ':''}${fwQ(m)}${m.mid?'<div class="mph"></div>':''}${m.text?esc(m.text):''}${own?`<span class="tick ${m.rd?'rd':''}">${m.rd||m.dl?'✓✓':(m.ok&&!m.err?'✓':'•••')}</span>`:''}${st}${chips?`<div class="rxs">${chips}</div>`:''}</div>`}
function drawMsgs(){const ml=$('#ml');if(!ml)return;let list=msgs(chat).filter(m=>!m.del);if(window.__cq){const q=window.__cq.toLowerCase();list=list.filter(m=>(m.text||'').toLowerCase().includes(q))}
const first=!ml.dataset.init,near=first||window.__fb||ml.scrollHeight-ml.scrollTop-ml.clientHeight<160;ml.dataset.init='1';
const pend=schedList().filter(s=>s.chat===chat&&!s.sent).sort((a,b)=>a.when-b.when).map(s=>`<div class="bubble me sched" data-act="schedView" data-sid="${s.id}" style="opacity:.85;border:1px dashed var(--a);cursor:pointer"><div>${s.kind==='text'?esc(s.text):((SK[s.kind]||SK.text)[0]+' '+(SK[s.kind]||SK.text)[1])}</div><div style="font-size:11px;opacity:.85;text-align:right">🕒 через <span class="cd" data-when="${s.when}">${fmtCd(s.when-Date.now())}</span></div></div>`).join('');
const __h=list.map(msgHTML).join('')+pend+(window.__cq&&!list.length?'<div class="sub" style="text-align:center;padding:20px">Ничего не найдено</div>':'');if(ml.__h===__h)return;ml.__h=__h;ml.innerHTML=__h;
const pins=list.filter(m=>m.pin),pb=$('#pinbar');if(pb){const pm=pins[pins.length-1];pb.innerHTML=pm?`<div class="pinbar" data-act="gotoPin" data-id="${pm.id}">${ic('pin')}<b>${t('pinned')}${pins.length>1?' · '+pins.length:''}</b> ${esc((pm.text||preview(pm)).slice(0,80))}</div>`:''}
const down=()=>{if(near)ml.scrollTop=ml.scrollHeight};
ml.querySelectorAll('[data-mid]').forEach(async b=>{try{window.__mu=window.__mu||{};let __u=window.__mu[b.dataset.mid];if(!__u){const blob=await idbGet(b.dataset.mid);if(!blob)return;__u=window.__mu[b.dataset.mid]=URL.createObjectURL(blob)}const kd=b.dataset.kind;const el=document.createElement(kd==='voice'?'audio':(kd==='video'||kd==='circle')?'video':'img');el.src=__u;
if(kd==='voice'){el.controls=true;el.preload='metadata';el.className='mvoice'}
else if(kd==='circle'){el.playsInline=true;el.loop=true;el.className='mcircle';el.onclick=()=>{el.paused?el.play():el.pause()}}
else{if(kd==='video'){el.controls=true;el.playsInline=true}el.className='mmedia'}
el.onload=el.onloadedmetadata=down;b.querySelector('.mph').replaceWith(el);down()}catch(e){}});
down();requestAnimationFrame(down);setTimeout(down,150)}
/* message actions */
const RX=['👍','❤️','😂','😮','😢','🙏','🔥','👎'];
function findMsg(id){const a=msgs(chat);return {a,m:a.find(x=>x.id===id)}}
function msgMenu(id){const {m}=findMsg(id);if(!m)return;
openSheet(`<div class="bar" style="justify-content:space-between"><b>${esc((m.text||preview(m)).slice(0,40))}</b><button class="ibtn" data-act="close">${ic('close')}</button></div>
<div class="rxrow">${RX.map(e=>`<button data-act="rx" data-id="${id}" data-v="${e}">${e}</button>`).join('')}</div>
<div class="grp"><div class="r2" data-act="replyMsg" data-id="${id}"><div class="ico" style="background:#34c759">${ic('back')}</div><div class="grow"><b>Ответить</b></div></div>
<div class="r2" data-act="fwdMsg" data-id="${id}"><div class="ico" style="background:#5e5ce6">${ic('send')}</div><div class="grow"><b>Переслать</b></div></div>
<div class="r2" data-act="pinMsg" data-id="${id}"><div class="ico" style="background:#ff9f0a">${ic('pin')}</div><div class="grow"><b>${m.pin?t('unpin'):t('pin')}</b></div></div>
${m.from===me&&m.text&&!m.kind&&!m.mid?`<div class="r2" data-act="editMsg" data-id="${id}"><div class="ico" style="background:#2f9bff">${ic('pen')}</div><div class="grow"><b>Изменить</b></div></div>`:''}${m.text?`<div class="r2" data-act="copyMsg" data-id="${id}"><div class="ico" style="background:#2f9bff">${ic('copy')}</div><div class="grow"><b>${t('copy')}</b></div></div>`:''}
<div class="r2" data-act="delMine" data-id="${id}"><div class="ico" style="background:#ff9f0a">${ic('trash')}</div><div class="grow"><b>Удалить у меня</b></div></div>
${m.from===me?`<div class="r2" data-act="delMsg" data-id="${id}"><div class="ico" style="background:#ff3b30">${ic('trash')}</div><div class="grow"><b>${t('delete')}</b><small>${t('delBoth')}</small></div></div>`:''}</div>`)}
function peerFor(){return peerOf(chat)}
function toggleRx(id,e){const {a,m}=findMsg(id);if(!m)return;m.rx=m.rx||{};if(m.rx[me]===e)delete m.rx[me];else m.rx[me]=e;saveMsgs(chat,a);drawMsgs();closeSheet();sendEvt({t:'rx',from:me,to:peerFor(),id,e:m.rx[me]||''})}
function togglePin(id){const {a,m}=findMsg(id);if(!m)return;m.pin=!m.pin;saveMsgs(chat,a);drawMsgs();closeSheet();sendEvt({t:'pin',from:me,to:peerFor(),id,on:!!m.pin})}
function deleteMsg(id){const {a,m}=findMsg(id);if(!m||m.from!==me)return;m.del=Date.now();delete m.pin;delete m.rx;saveMsgs(chat,a);drawMsgs();closeSheet();sendEvt({t:'del',from:me,to:peerFor(),id})}
function copyMsg(id){const {m}=findMsg(id);if(m&&navigator.clipboard)navigator.clipboard.writeText(m.text||'').then(()=>toast(t('copied')));closeSheet()}
async function sendEvt(o){try{if(!fam)throw 0;await pub(o)}catch(e){const q=J('psOut_'+me,[]);q.push(o);localStorage['psOut_'+me]=JSON.stringify(q.slice(-300));setTimeout(flushRelay,3000)}}
/* contact profile */
function contactSheet(u){if(u===SYSU)return;const d=users()[u]||{},al=aliasMap()[u]||'';
openSheet(`<div class="bar" style="justify-content:flex-end"><button class="ibtn" data-act="close">${ic('close')}</button></div>
<div style="text-align:center;display:flex;flex-direction:column;align-items:center">${av(u,96)}<h2 style="margin:10px 0 2px">${esc(nickOf(u))}${vb(u)}</h2><div class="sub">@${esc(u)}</div>${al&&d.nick?`<div class="sub">${t('theirName')}: ${esc(d.nick)}</div>`:''}${d.bio?`<p style="margin:8px 0">${esc(d.bio)}</p>`:''}</div>
<div class="row" style="justify-content:center;margin:12px 0"><button class="pill" data-act="callA">${ic('phone')}</button><button class="pill" data-act="callV">${ic('cam')}</button></div>
<div class="sub">${t('aliasHint')}</div><input id="aliasIn" maxlength="40" placeholder="${esc(d.nick||u)}" value="${esc(al)}"><button class="btn" data-act="saveAlias" data-id="${u}">${t('save')}</button>`)}
function saveAlias(u){const v=($('#aliasIn').value||'').trim().slice(0,40),m=aliasMap();if(v)m[u]=v;else delete m[u];localStorage['psAl_'+me]=JSON.stringify(m);closeSheet();render()}
function addMsg(k,m){if(m.from===me&&replyTo&&k===chat&&!m.rp&&!m.fw&&!m.sch&&m.kind!=='call'&&m.id){m.rp=replyTo;setReply(null)}const i0=chatIdx();if(!i0.includes(k)){i0.push(k);saveIdx(i0)}const a=msgs(k);if(m.id&&a.some(x=>x.id===m.id))return false;a.push(m);saveMsgs(k,a);try{adBump()}catch(e){}if(m.from===me){window.__fb=1;setTimeout(()=>{window.__fb=0},1500)}return true}
function sendMsg(){const v=$('#cIn').value.trim().slice(0,800);if(!v||!chat)return;if(!canMessage(peerOf(chat))){toast(t('restricted'));return}
addMsg(chat,{id:uid(),from:me,to:peerOf(chat),text:v,t:Date.now(),ok:false});$('#cIn').value='';drawMsgs();flushRelay()}
async function sendFile(f){if(!f||!chat)return;if(!canMessage(peerOf(chat))){toast(t('restricted'));return}const pe=peerOf(chat);if(f.size>MEDIA_MAX*(f.type.startsWith('video/')?1:6)){toast(t('tooBig'));return}
const isV=f.type.startsWith('video/');let blob=f;if(!isV)blob=await shrinkImg(f,1280);
const id=uid(),mid='m'+id;await idbPut(mid,blob);addMsg(chat,{id,from:me,text:'',kind:isV?'video':'image',mid,t:Date.now(),ok:false});drawMsgs();flushRelay()}
function shrinkImg(file,max){return new Promise(res=>{const im=new Image(),u=URL.createObjectURL(file);im.onload=()=>{const r=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*r);c.height=Math.round(im.height*r);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>res(b||file),'image/jpeg',.82)};im.onerror=()=>res(file);im.src=u})}
window.addEventListener('storage',()=>{if(view==='chat')drawMsgs();else if(view==='chats')drawChatList()});

function famShow(){const f=(users()[me]||{}).fam||'';return (localStorage.psFamHide==='1'&&f)?'••••••':esc(f)}
function famHideRow(col){const f=(users()[me]||{}).fam;if(!f)return '';return row('at',col,localStorage.psFamHide==='1'?'Показать код':'Скрыть код','','famHide')}
function famCopy(){const f=(users()[me]||{}).fam||'';if(!f)return;const ok=()=>toast('Семейный код скопирован');try{navigator.clipboard.writeText(f).then(ok,()=>{const i=$('#famIn');if(i){i.select();document.execCommand('copy');ok()}})}catch(e){const i=$('#famIn');if(i){i.select();try{document.execCommand('copy');ok()}catch(x){}}}}
function row(ic_,col,title,sub,act,v){return `<div class="r2" data-act="${act}" ${v?`data-v="${v}"`:''}><div class="ico" style="background:${col}">${ic(ic_)}</div><div class="grow"><b>${title}</b>${sub?`<small>${sub}</small>`:''}</div></div>`}
function renderProfile(){const u=users()[me]||{},mine=posts().filter(x=>x.user===me).length;
$('#screen').innerHTML=`<div class="hero">${av(me,104)}<div style="font-size:22px;font-weight:800">${esc(nickOf(me))}${vb(me)}</div><div class="sub" style="margin:2px 0">@${esc(me)}</div>${u.bio?`<div>${esc(u.bio)}</div>`:''}</div>
<div class="grp">${row('camera','#ff7a1a',t('addStory'),'','storyAdd')}${row('pen','#34c759',t('editP'),'','editProfile')}${row('at','#5e5ce6',t('famCode'),famShow(),'editFam')}${famHideRow('#5e5ce6')}</div>
<div class="sub" style="margin:16px 6px 6px">${t('privT')}</div><div class="grp">${row('chat','#34c759',t('privMsg'),PLN(privOf().msg),'privMsg')}${row('radar','#2f9bff',t('privSeen'),PLN(privOf().seen),'privSeen')}</div>`}
function renderSettings(){const L={en:'English',hy:'Հայերեն',el:'Ελληνικά',ar:'العربية',ru:'Русский'};
$('#screen').innerHTML=`<div class="grp"><div class="r2" style="cursor:default">${av(me,56)}<div class="grow"><b style="font-size:17px">${esc(nickOf(me))}${vb(me)}</b><small>@${esc(me)}</small></div></div></div>
<div class="grp">${row('chat','#ff9f0a',t('notifOn'),notifState()==='granted'?t('notifDone'):t('notifSub'),'notifOn')}${row('phone','#ff7a1a',t('turnT'),localStorage['psTurn_'+me]?t('on'):t('turnSub'),'turnSet')}${row('home','#34c759',t('installApp'),t('installSub'),'install')}</div>
<div class="grp">${row('globe','#ff9f0a',t('chooseLang'),LNAME(lang),'langOpen')}</div>
<div class="grp">${row('palette','#5ac8fa',t('lgT'),t('lgSub'),'lgOpen')}</div>
<div class="grp">${row('palette','#ff2d92','Настройки дизайна','Снег, пальмы, гирлянда, звёзды','design')}${row('user','#34c759','Конфиденциальность','Аккаунты, устройства, копия','privacy')}</div>
<div class="grp">${row('logout','#ff3b30',t('logout'),'','logout')}</div>`}

let pendAv=null;
function resizeImg(file,sz){return new Promise((res,rej)=>{const im=new Image(),u=URL.createObjectURL(file);im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=sz;const x=c.getContext('2d'),m=Math.min(im.width,im.height);x.drawImage(im,(im.width-m)/2,(im.height-m)/2,m,m,0,0,sz,sz);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.85))};im.onerror=rej;im.src=u})}
function editSheet(){const u=users()[me]||{};const pv=pendAv?`<div class="av" style="width:96px;height:96px;background-image:url(${pendAv});background-size:cover;background-position:center;margin:0 auto"></div>`:av(me,96).replace('class="av"','class="av" style="margin:0 auto;"').replace('style="margin:0 auto;" style="','style="margin:0 auto;');
openSheet(`<div class="bar" style="justify-content:space-between"><button class="ibtn" data-act="close">${ic('close')}</button><b>${t('editP')}</b><button class="ibtn accent" data-act="saveProfile">${ic('send')}</button></div>
<div style="text-align:center;margin:8px 0"><div id="avPrev" style="display:flex;justify-content:center">${pv}</div><label class="pill" style="display:inline-block;margin-top:10px;cursor:pointer">${t('changePhoto')}<input type="file" id="avIn" accept="image/*" style="display:none"></label></div>
<div class="sub">${t('name')}</div><input id="eName" value="${esc(u.nick||me)}"><div class="sub">${t('uname')}</div><input id="eUser" value="${esc(me)}" autocapitalize="none"><div class="err" id="eErr"></div>`)}
function renameUser(a,b){const db=users();db[b]=db[a];delete db[a];saveUsers(db);
const ps=posts();ps.forEach(p=>{if(p.user===a)p.user=b;p.likes=p.likes.map(x=>x===a?b:x);p.dislikes=p.dislikes.map(x=>x===a?b:x);p.comments.forEach(c=>{if(c.user===a)c.user=b})});savePosts(ps);
const idx=chatIdx().map(k=>{if(!k.split('::').includes(a))return k;const o=k.split('::').map(x=>x===a?b:x),nk=ckey(o[0],o[1]),m=msgs(k).map(x=>({...x,from:x.from===a?b:x.from}));localStorage.removeItem('psM2_'+k);saveMsgs(nk,m);return nk});saveIdx(idx);
me=b;localStorage.psMe=b}
function saveProfile(){if(me===SYSU){toast('Имя бота ArevChat нельзя менять');return}const nm=$('#eName').value.trim(),nu=$('#eUser').value.trim().toLowerCase();
if(!nm){$('#eErr').textContent=t('e1r');return}
if(nu!==me){if(!/^[a-z0-9_]{3,20}$/.test(nu)){$('#eErr').textContent=t('e5');return}if(users()[nu]){$('#eErr').textContent=t('usernameTaken');return}}
const db=users();db[me].nick=nm;if(pendAv)db[me].avatar=pendAv;saveUsers(db);pendAv=null;
if(nu!==me)renameUser(me,nu);updateMeAv();closeSheet();toast(t('saved'));render();
codePush(true).catch(e=>{console.warn('profile sync failed',e)})}



/* ---- Family relay (store-and-forward, end-to-end encrypted with the family code) ---- */