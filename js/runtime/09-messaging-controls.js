// Message actions, blocking and reports — extracted without changing runtime logic.
function fwQ(m){let h='';if(m.fw)h+=`<div class="fwd">↪ Переслано от ${esc(m.fw)}</div>`;if(m.rp&&m.rp.id)h+=`<div class="quote" data-rid="${esc(m.rp.id)}"><b>${esc(m.rp.n||'')}</b><span>${esc(m.rp.x||'')}</span></div>`;return h}
function setReply(id){const b=$('#rpBar');if(!id){replyTo=null;if(b)b.style.display='none';return}const {m}=findMsg(id);if(!m)return;replyTo={id:m.id,n:nickOf(m.from),x:String(m.text||preview(m)||'').slice(0,80)};if(b){$('#rpN').textContent='Ответ: '+replyTo.n;$('#rpX').textContent=replyTo.x;b.style.display='flex'}closeSheet();try{$('#cIn').focus()}catch(e){}}
function gotoMsg(id){const el=document.querySelector('#ml .bubble[data-id="'+String(id).replace(/"/g,'')+'"]');if(!el){toast('Сообщение удалено');return}el.scrollIntoView({block:'center',behavior:'smooth'});el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')}
setInterval(()=>{const b=$('#rpBar');if(b&&b.style.display!=='none'&&view!=='chat'){replyTo=null;b.style.display='none'}},500);
function delMine(id){const {a,m}=findMsg(id);if(!m)return;saveMsgs(chat,a.filter(x=>x.id!==id));closeSheet();drawMsgs();toast('Удалено у вас')}
function fwdSheet(id){const {m}=findMsg(id);if(!m)return;window.__fwd=m;const L=chatIdx().filter(k=>k.split('::').includes(me)&&msgs(k).length);
openSheet(`<div class="bar" style="justify-content:space-between"><b>Переслать в…</b><button class="ibtn" data-act="close">${ic('close')}</button></div><div class="grp">${L.length?L.map(k=>{const p=peerOf(k);return `<div class="r2" data-act="fwdDo" data-v="${esc(k)}">${av(p,40)}<div class="grow"><b>${esc(nickOf(p))}${vb(p)}</b><small>@${esc(p)}</small></div></div>`}).join(''):'<div class="sub" style="text-align:center">Нет чатов</div>'}</div>`)}
async function fwdDo(k){const m=window.__fwd;if(!m||m.kind==='call')return;const pe=peerOf(k);if(!canMessage(pe)){toast(t('restricted'));return}const id=uid();const o={id,from:me,to:pe,text:m.text||'',t:Date.now(),ok:false,fw:nickOf(m.from)};
if(m.mid){const b=await idbGet(m.mid);if(!b){toast('Файл не найден');return}const nm='m'+id;await idbPut(nm,b);o.kind=m.kind;o.mid=nm;o.dur=m.dur||0}
addMsg(k,o);closeSheet();toast('Переслано');if(view==='chat'&&chat===k)drawMsgs();flushRelay()}
(function(){let sx=0,sy=0,el=null,dx=0,act=false;
document.addEventListener('touchstart',e=>{if(view!=='chat'){el=null;return}const b=e.target.closest&&e.target.closest('#ml .bubble[data-id]');if(!b){el=null;return}const p=e.touches[0];sx=p.clientX;sy=p.clientY;el=b;dx=0;act=false},{passive:true});
document.addEventListener('touchmove',e=>{if(!el)return;const p=e.touches[0];dx=p.clientX-sx;const dy=p.clientY-sy;if(!act){if(dx<-12&&Math.abs(dx)>Math.abs(dy)*1.5)act=true;else if(Math.abs(dy)>12){el=null;return}}if(act){el.style.transition='none';el.style.transform='translateX('+Math.max(dx,-90)+'px)'}},{passive:true});
document.addEventListener('touchend',()=>{if(!el)return;const b=el;el=null;b.style.transition='transform .2s';b.style.transform='';if(act&&dx<-60){window.__lp=Date.now();setReply(b.dataset.id)}act=false},{passive:true})})();
const pcKey=()=>'psPinC_'+me;const pinnedC=k=>J(pcKey(),[]).includes(k)?1:0;
function togglePinC(k){const a=J(pcKey(),[]);if(peerOf(k)===SYSU){closeSheet();toast('Бота ArevChat нельзя открепить');return}const i=a.indexOf(k);if(i>=0)a.splice(i,1);else a.push(k);localStorage[pcKey()]=JSON.stringify(a);closeSheet();if(view==='chats')drawChatList();else if(view==='chat')toast(i>=0?'Чат откреплён':'Чат закреплён')}
const blkList=()=>J('psBlk_'+me,[]);const isBlocked=u=>blkList().includes(u);
function blockUser(u){if(u===SYSU){closeSheet();toast('Бота ArevChat нельзя заблокировать');return}const a=blkList();if(!a.includes(u)){a.push(u);localStorage['psBlk_'+me]=JSON.stringify(a)}try{pub(helloObj()).catch(()=>{})}catch(e){}closeSheet();toast('Заблокирован. Сообщения от него не доставляются');if(view==='chat')chatState();else if(view==='chats')drawChatList()}
function unblockUser(u){localStorage['psBlk_'+me]=JSON.stringify(blkList().filter(x=>x!==u));try{pub(helloObj()).catch(()=>{})}catch(e){}closeSheet();toast('Разблокирован');if(view==='chat')chatState()}
function wipeChat(k){try{localStorage.removeItem('psM2_'+k)}catch(e){}saveIdx(chatIdx().filter(x=>x!==k));const p=J(pcKey(),[]);if(p.includes(k))localStorage[pcKey()]=JSON.stringify(p.filter(x=>x!==k))}
async function chatDelMe(k){if(peerOf(k)===SYSU){closeSheet();toast('Бота ArevChat нельзя удалить');return}if(!await uiAsk('Удалить чат у вас? У собеседника он останется.'))return;wipeChat(k);closeSheet();if(view==='chat'&&chat===k)go('chats');else if(view==='chats')drawChatList();toast('Чат удалён у вас')}
async function chatDelBoth(k){if(peerOf(k)===SYSU){closeSheet();toast('Бота ArevChat нельзя удалить');return}if(!await uiAsk('Удалить чат у обоих? Все сообщения исчезнут у вас и у собеседника.'))return;const p=peerOf(k);sendEvt({t:'chatdel',from:me,to:p});wipeChat(k);closeSheet();if(view==='chat'&&chat===k)go('chats');else if(view==='chats')drawChatList();toast('Чат удалён у обоих')}
function chatMenu(k){if(!k)return;const u=peerOf(k);const bot=u===SYSU;const lock=(ico,col,title)=>`<div class="r2" data-act="chatBotLocked"><div class="ico" style="background:${col}">${ico}</div><div class="grow"><b>${title}</b><small>Недоступно для бота ArevChat</small></div></div>`;
const items=[];
if(view==='chat')items.push(row('search','#2f9bff','Поиск','Искать сообщения в чате','chatSearch',k));
items.push(bot?lock('📌','#8e8e93',pinnedC(k)?'Открепить чат':'Закрепить чат'):row('pin','#ff9f0a',pinnedC(k)?'Открепить чат':'Закрепить чат','','chatPin',k));
items.push(bot?lock('🚫','#8e8e93','Заблокировать'):row('micoff','#8e8e93',isBlocked(u)?'Разблокировать':'Заблокировать','Сообщения больше не будут доставляться','chatBlock',u));
items.push(bot?lock('🗑','#8e8e93','Удалить чат у меня'):row('trash','#ff9f0a','Удалить чат у меня','Чат исчезнет только у вас','chatDelMe',k));
items.push(bot?lock('🗑','#8e8e93','Удалить чат у обоих'):row('trash','#ff3b30','Удалить чат у обоих','Все сообщения удалятся у обоих','chatDelBoth',k));
items.push(bot?lock('🚩','#8e8e93','Пожаловаться'):`<div class="r2" data-act="chatReport" data-v="${esc(u)}"><div class="ico" style="background:#ff3b30">🚩</div><div class="grow"><b>Пожаловаться</b><small>Выбрать причину и объяснить</small></div></div>`);
openSheet(`<div class="bar" style="justify-content:space-between"><b>${esc(nickOf(u))}${vb(u)}</b><button class="ibtn" data-act="close">${ic('close')}</button></div><div class="grp">${items.join('')}</div>`)}
let CRREASON='',CRUSER='';
function complaintSheet(u){CRUSER=u;const reasons=['Спам','Оскорбления','Мошенничество','Запрещённый контент','Насилие','Сексуальный контент','Фейковый аккаунт','Другое'];
const chips=reasons.map(r=>`<div style="display:inline-block;width:calc(50% - 6px);margin:3px 3px;padding:10px;border:none;outline:none;box-shadow:none;border-radius:12px;background:${CRREASON===r?'rgba(255,255,255,.12)':'var(--bg)'};color:var(--text);text-align:center;cursor:pointer;font-weight:${CRREASON===r?'800':'400'}" data-act="crPick" data-v="${esc(r)}">${esc(r)}</div>`).join('');
openSheet(`<div class="bar" style="justify-content:space-between"><b>Жалоба на @${esc(u)}</b><button class="ibtn" data-act="close">${ic('close')}</button></div>
<div class="grp" style="border:none;box-shadow:none"><div class="sub">Причина жалобы</div><div style="display:flex;flex-wrap:wrap">${chips}</div>
<div class="sub" style="margin-top:10px">Объяснение</div><textarea id="crT" class="inp" rows="4" placeholder="Опишите, что произошло" style="border:none;outline:none;box-shadow:none;background:var(--bg)"></textarea>
<button class="btn" data-act="crSend" data-v="${esc(u)}" style="margin-top:12px;box-shadow:none">Отправить жалобу</button></div>`)}
async function complaintSend(u){const r=CRREASON||'',t=($('#crT')||{}).value||'';if(!r){toast('Выберите причину жалобы');return}if(!t.trim()){toast('Опишите причину подробнее');return}try{await sbPost('arevchat_report_v1',JSON.stringify({from:me,to:u,reason:r,text:t.trim(),ts:Date.now()}));closeSheet();toast('Жалоба отправлена')}catch(e){closeSheet();toast('Жалоба сохранена локально и будет отправлена позже')}}
function blockedSheet(){const l=blkList();openSheet(`<div class="bar" style="justify-content:space-between"><b>Заблокированные</b><button class="ibtn" data-act="close">${ic('close')}</button></div><div class="grp">${l.length?l.map(u=>`<div class="r2">${av(u,40)}<div class="grow"><b>${esc(nickOf(u))}${vb(u)}</b><small>@${esc(u)}</small></div><button class="pill" data-act="unblock" data-id="${esc(u)}">Разблокировать</button></div>`).join(''):'<div class="sub" style="text-align:center">Никого нет</div>'}</div>`)}
(function(){let tm=null;const clr=()=>{clearTimeout(tm);tm=null};
document.addEventListener('touchstart',e=>{if(view!=='chats')return;const c=e.target.closest&&e.target.closest('.chat[data-chat]');if(!c)return;clr();tm=setTimeout(()=>{window.__lp=Date.now();chatMenu(c.dataset.chat)},550)},{passive:true});
['touchend','touchmove','touchcancel'].forEach(ev=>document.addEventListener(ev,clr,{passive:true}));
document.addEventListener('contextmenu',e=>{const c=e.target.closest&&e.target.closest('.chat[data-chat]');if(c&&view==='chats'){e.preventDefault();chatMenu(c.dataset.chat)}})})();
/* decor */
const DK={snow:'psSnow',palm:'psPalm',garl:'psGarl',spark:'psSpark'};
const decSet=k=>k==='snow'?localStorage.psSnow!=='0':localStorage[DK[k]]==='1';
const decOn=k=>localStorage.psDecorOff!=='1'&&decSet(k);
const decZ={snow:1,palm:1,garl:1,spark:1};const decSz=k=>{const v=parseFloat(localStorage['psSz_'+k]);return v>=.4&&v<=2.6?v:1};const decSzLoad=()=>{Object.keys(decZ).forEach(k=>decZ[k]=decSz(k))};decSzLoad();
let decC=null,decRAF=0,decFl=[],decSp=[],decSpr=[],decF={snow:false,spark:false};
function mkFlake(sz,seed){const c=document.createElement('canvas');c.width=c.height=sz;const x=c.getContext('2d');let s=seed;const rnd=()=>{s=(s*9301+49297)%233280;return s/233280};
x.translate(sz/2,sz/2);x.strokeStyle='rgba(255,255,255,.96)';x.fillStyle='rgba(255,255,255,.96)';x.lineCap='round';x.shadowColor='rgba(170,215,255,.95)';x.shadowBlur=sz/14;
const R=sz/2-4,nb=2+Math.floor(rnd()*3),br=[];for(let i=0;i<nb;i++)br.push({p:.28+.55*(i+rnd()*.6)/nb,l:.16+rnd()*.2});const ring=rnd()>.5,tip=rnd()>.4;
for(let a=0;a<6;a++){x.save();x.rotate(a*Math.PI/3);x.lineWidth=Math.max(1.2,sz/20);x.beginPath();x.moveTo(0,0);x.lineTo(0,-R);x.stroke();x.lineWidth=Math.max(.9,sz/32);
br.forEach(b=>{const y=-R*b.p,L=R*b.l;x.beginPath();x.moveTo(-L*.85,y-L*.85);x.lineTo(0,y);x.lineTo(L*.85,y-L*.85);x.stroke()});
x.beginPath();x.moveTo(-R*.11,-R*.86);x.lineTo(0,-R);x.lineTo(R*.11,-R*.86);x.stroke();if(tip){x.beginPath();x.arc(0,-R*.72,sz/46,0,6.3);x.fill()}x.restore()}
if(ring){x.lineWidth=Math.max(.9,sz/36);x.beginPath();for(let a=0;a<6;a++){const an=a*Math.PI/3,r=R*.3;a?x.lineTo(Math.sin(an)*r,-Math.cos(an)*r):x.moveTo(Math.sin(an)*r,-Math.cos(an)*r)}x.closePath();x.stroke()}
x.beginPath();x.arc(0,0,R*.09,0,6.3);x.fill();return c}