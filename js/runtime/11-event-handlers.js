// Event handlers and application startup — extracted without changing runtime logic.
function extraAct(a,id,v,b){switch(a){
case 'editMsg':editMsgSheet(id);return true;
case 'editSave':editSave(id);return true;
case 'chatSearch':closeSheet();chatSearchOpen();return true;
case 'schedTab':schedTabSet(v);return true;
case 'schedQuick':schedQuick(v);return true;
case 'schedAgain':schedAgain();return true;
case 'schedRec':case 'schedShot':schedShot();return true;
case 'schedFlip':schedFlip();return true;
case 'schedCamOn':schedCamOpen();return true;
case 'schedCamOff':schedLiveStop();drawSchedBody();return true;
case 'schedView':schedView((b&&b.dataset.sid)||id);return true;
case 'schedNow':{const l=schedList(),s=l.find(x=>x.id===id);if(s){s.when=Date.now()-1;saveSchedList(l);closeSheet();checkSched()}return true}
case 'schedCancel':saveSchedList(schedList().filter(x=>x.id!==id));closeSheet();if(view==='chat')drawMsgs();toast('Отменено');return true;
case 'recFlip':if(rec&&rec.pipe)rec.pipe.flip();return true;
case 'decor':{if(v==='all')localStorage.psDecorOff=localStorage.psDecorOff==='1'?'0':'1';else localStorage[DK[v]]=decSet(v)?'0':'1';decorApply();designSheet();return true}
case 'design':designSheet();return true;
case 'shOpen':shOpen(v);return true;
case 'setFont':appFont=v;localStorage.psFont=v;applyAll();themeSheet();toast('Шрифт: '+v);return true;
case 'privacy':privacySheet();return true;
case 'attach':attachSheet();return true;
case 'attCam':camOvOpen();return true;
case 'camClose':camOvClose();return true;
case 'camFlip':camOvFlip();return true;
case 'camShot':camOvShot();return true;
case 'camMode':camOvModeSet(v);return true;
case 'accounts':accountsSheet();return true;
case 'accPick':accPick(id);return true;
case 'accGo':accGo(id);return true;
case 'replyMsg':setReply(id);return true;
case 'loginMenu':loginSheet();return true;
case 'liPass':liPass();return true;
case 'liLink':liLink();return true;

case 'liJSON':liJSON();return true;


case 'fwdMsg':fwdSheet(id);return true;
case 'fwdDo':fwdDo(v);return true;
case 'delMine':delMine(id);return true;
case 'rpCancel':setReply(null);return true;
case 'chatMenu':chatMenu(id);return true;
case 'chatPin':togglePinC(v);return true;
case 'chatBlock':if(isBlocked(v))unblockUser(v);else blockUser(v);return true;
case 'chatDelMe':chatDelMe(v);return true;
case 'chatDelBoth':chatDelBoth(v);return true;
case 'chatBotLocked':toast('Это действие недоступно для бота ArevChat');return true;
case 'chatReport':complaintSheet(v);return true;
case 'crPick':CRREASON=v;complaintSheet(CRUSER);return true;
case 'crSend':complaintSend(v);return true;
case 'unblock':unblockUser(id);return true;
case 'blockedList':blockedSheet();return true;
case 'accEnter':accPick(id);return true;
case 'accDel':accDel(id);return true;
case 'exportLink':exportLink();return true;
case 'copyLink':copyLink();return true;
case 'impMenu':deviceGate('Подтвердите, что это вы, чтобы импортировать копию.').then(ok=>{if(ok)impSheet('settings')});return true;
case 'impTxtGo':impTxtGo();return true;
case 'accAdd':try{localStorage.gAddFrom=me;sessionStorage.setItem('gAddFlow','1')}catch(e){}logout(true);return true;
case 'famHide':localStorage.psFamHide=localStorage.psFamHide==='1'?'0':'1';render();return true;
case 'famCopy':famCopy();return true;
case 'codeSheet':deviceGate('Подтвердите, что это вы, чтобы получить код входа.').then(ok=>{if(ok)codeSheet(false)});return true;
case 'codeCopy':codeCopy();return true;
case 'codeNew':codeReissue();return true;
case 'accOut':uiAsk('Выйти из аккаунта @'+me+' на этом устройстве? Чаты и данные не удаляются.','Выйти').then(ok=>{if(ok)logout()});return true;
case 'devices':devicesSheet();return true;
case 'devKick':devKick(id);return true;
case 'devMain':devSetMain(id);return true;
case 'bioToggle':if(bioOn()){localStorage['psBio_'+me]='0';privacySheet();toast('Отпечаток выключен')}else bioEnroll();return true;
}return false}
document.addEventListener('click',e=>{
if(window.__lp&&Date.now()-window.__lp<700){window.__lp=0;e.preventDefault();return}
const mm=e.target.closest&&e.target.closest('img.mmedia');if(mm){openViewer(mm.src);return}
if(e.target.id==='viewer'){closeViewer();return}
const nb=e.target.closest&&e.target.closest('#nbn');if(nb){nb.classList.remove('show');if(nb.dataset.k)openChat(nb.dataset.k);return}
const navB=e.target.closest('.nb');if(navB){go(navB.dataset.view);return}
const rxc=e.target.closest('.rxc');if(rxc){toggleRx(rxc.dataset.mid2,rxc.dataset.rx);return}
const qq=e.target.closest('.quote[data-rid]');if(qq){gotoMsg(qq.dataset.rid);return}
const bub=e.target.closest('.bubble[data-id]');if(bub&&bub.dataset.id&&view==='chat'&&!e.target.closest('video,audio')){msgMenu(bub.dataset.id);return}
const fd=e.target.closest('[data-find]');if(fd){findOnline(fd.dataset.find);return}
const pr=e.target.closest('[data-person]');if(pr){openPerson(pr.dataset.person);return}
const c=e.target.closest('[data-chat]');if(c){resetChatUI();openChat(c.dataset.chat);return}
if(e.target.id==='sheet'){closeSheet();return}
const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,id=b.dataset.id,v=b.dataset.v;
if(a==='loginMenu')loginSheet();else if(a==='login')login();else if(a==='register')register();
else if(a==='close')closeSheet();
else if(a==='toggleSearch'){const o=!searchOpen;resetChatUI();searchOpen=o;renderChats();if(o)$('#qIn').focus()}
else if(a==='toggleNew'){const o=!newOpen;resetChatUI();newOpen=o;renderChats();if(o)$('#pIn').focus()}
else if(a==='toReg')authPage('reg');else if(a==='toLogin')authPage('login');
else if(a==='addDevice'){deviceGate('Подтвердите, что это вы, чтобы добавить аккаунт.').then(ok=>{if(ok)impSheet('login')})}

else if(a==='backChats'){recStop(false);go('chats')}
else if(a==='send')sendMsg();
else if(a==='sched')scheduleSheet();
else if(a==='saveSched')saveSched();
else if(extraAct(a,id,v,b)){}
else if(a==='schedRec'){schedRec?schedRecStop():schedRecStart()}
else if(a==='schedCancel'){saveSchedList(schedList().filter(x=>x.id!==id));schedSheet()}
else if(a==='saveNick'){const db=users();db[me].nick=$('#nickIn').value.trim()||me;saveUsers(db);$('#meAv').textContent=nickOf(me)[0].toUpperCase();renderProfile()}
else if(a==='editProfile'){pendAv=null;editSheet()}
else if(a==='saveProfile')saveProfile();



else if(a==='exportData'){deviceGate().then(ok=>{if(!ok)return;const o={};Object.keys(localStorage).filter(k=>k.startsWith('ps')).forEach(k=>o[k]=localStorage[k]);const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'}));l.download='arevchat-backup.json';l.click()})}
else if(a==='logout')logout();
else if(a==='callA'){closeSheet();startCall(false)}else if(a==='callV'){closeSheet();startCall(true)}else if(a==='rx')toggleRx(id,v);else if(a==='pinMsg')togglePin(id);else if(a==='delMsg')deleteMsg(id);else if(a==='copyMsg')copyMsg(id);else if(a==='contact')contactSheet(id);else if(a==='saveAlias')saveAlias(id);else if(a==='gotoPin'){const el=document.querySelector('.bubble[data-id="'+id+'"]');if(el&&el.scrollIntoView)el.scrollIntoView({block:'center'})}else if(a==='copyTopic'){const tp=$('#tpIn').value;if(navigator.clipboard)navigator.clipboard.writeText(tp).then(()=>toast(t('copied')));}else if(a==='callYes')acceptCall();else if(a==='callNo')declineCall();else if(a==='hang')endCall();else if(a==='mute')toggleMute();else if(a==='camOff')toggleCam();else if(a==='recVoice')recStart('voice');else if(a==='recCircle')recStart('circle');else if(a==='recCancel')recStop(false);else if(a==='recSend')recStop(true);else if(a==='chPass2')passStart();else if(a==='privMsg')privSheet('msg');else if(a==='privSeen')privSheet('seen');else if(a==='privSet')privSet(id,v);else if(a==='langOpen')langSheet();else if(a==='langSet')setLang(v);else if(a==='storyAdd'){stTab='photo';storySheet()}else if(a==='storyView')storyOpen(id);else if(a==='stTab'){stTab=v;storySheet()}else if(a==='stBg'){const tx=($('#stText')||{}).value||'';stBg=+v;storySheet();$('#stText').value=tx}else if(a==='stPublish')stPublish();else if(a==='stClose')storyClose();else if(a==='stDel')storyDel();else if(a==='famGo')applyFam(v);else if(a==='vClose')closeViewer();else if(a==='chPass')passStart();else if(a==='savePass')savePass();else if(a==='pushText'){localStorage.psPushText=localStorage.psPushText==='0'?'1':'0';toast(localStorage.psPushText==='0'?t('pushTextOff'):t('pushTextOn'));renderSettings()}else if(a==='saveFam')saveFam();else if(a==='notifOn')enableNotif();else if(a==='notifAllow')notifAllow();else if(a==='pushInfo')pushSheet();else if(a==='install')installApp();else if(a==='editFam')editFamSheet();
else if(a==='theme'){if(v==='custom'&&!localStorage.psCustom){themeSheet();return}theme=v;localStorage.psTheme=v;applyAll();render()}else if(a==='themeEdit')themeSheet();else if(a==='themeSave')themeSave();else if(a==='themeReset'){delete localStorage.psCustom;themeSheet()}else if(a==='turnSet')turnSheet();else if(a==='turnSave')turnSave()
else if(a==='lang'){lang=v;localStorage.psLang2=v;applyAll();render()}});
document.addEventListener('input',e=>{if(e.target.id==='schedWhen'||e.target.id==='schedText')updateSchedGo()});
document.addEventListener('change',async e=>{if(e.target.id==='attIn'){const f=e.target.files[0];e.target.value='';sendFile(f);return}if(e.target.id==='addDevFile'&&e.target.files[0]){try{const o=JSON.parse(await e.target.files[0].text());Object.keys(o).filter(k=>k.startsWith('ps')).forEach(k=>localStorage[k]=o[k]);toast('Аккаунт восстановлен. Входим…');setTimeout(()=>location.reload(),800)}catch(x){uiAlert(t('badFile'))}return}
if(e.target.id==='impF'&&e.target.files[0]){try{const o=JSON.parse(await e.target.files[0].text());Object.keys(o).filter(k=>k.startsWith('ps')&&k!=='psMe').forEach(k=>localStorage[k]=o[k]);location.reload()}catch(x){uiAlert(t('badFile'))}return}if(e.target.id==='avIn'&&e.target.files[0]){pendAv=await resizeImg(e.target.files[0],256);$('#avPrev').innerHTML=`<div class="av" style="width:96px;height:96px;background-image:url(${pendAv});background-size:cover;background-position:center"></div>`}});
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();

document.addEventListener('keydown',e=>{if(e.key!=='Enter')return;if(e.target.id==='cIn')sendMsg();else if(e.target.id==='lPass')login();else if(e.target.id==='rPass')register();else if(e.target.id==='cmIn')document.querySelector('[data-act=addComment]').click();});
window.addEventListener('error',e=>{try{toast('Error: '+e.message)}catch{}});
applyAll();try{if(!me&&localStorage.gAddFrom&&users()[localStorage.gAddFrom]&&!sessionStorage.getItem('gAddFlow')){me=localStorage.psMe=localStorage.gAddFrom;localStorage.removeItem('gAddFrom');document.documentElement.classList.add('hasme')}}catch(e){}if(me&&users()[me])start(me);else document.documentElement.classList.remove('hasme');
try{if(!me&&localStorage.gAddFrom&&users()[localStorage.gAddFrom]){const bk=document.createElement('button');bk.id='addBack';bk.textContent='✕';bk.setAttribute('aria-label','Назад');bk.style.cssText='position:fixed;left:14px;top:14px;z-index:50;width:42px;height:42px;border-radius:50%;border:1px solid var(--line);background:var(--card);color:var(--text);font-size:20px;cursor:pointer';bk.onclick=()=>{try{localStorage.psMe=localStorage.gAddFrom;localStorage.removeItem('gAddFrom');sessionStorage.setItem('gOpenPriv','1');localStorage.gView='settings';localStorage.removeItem('gChat')}catch(e){}location.reload()};document.body.appendChild(bk)}else if(me&&sessionStorage.getItem('gOpenPriv')){sessionStorage.removeItem('gOpenPriv');try{go('settings');privacySheet()}catch(e){}}}catch(e){}


function deviceGate(msg){return new Promise(res=>{let done=false;const fin=v=>{if(!done){done=true;res(v)}};const fb=()=>fin(true);try{if(!window.PublicKeyCredential||!navigator.credentials||!window.isSecureContext){fb();return}const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u)));const un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));const ch=crypto.getRandomValues(new Uint8Array(32));const id=localStorage.arevchatBioId;const p=id?navigator.credentials.get({publicKey:{challenge:ch,allowCredentials:[{type:'public-key',id:un(id),transports:['internal']}],userVerification:'required',timeout:60000}}):navigator.credentials.create({publicKey:{challenge:ch,rp:{name:'ArevChat'},user:{id:crypto.getRandomValues(new Uint8Array(16)),name:'arevchat',displayName:'ArevChat'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'},timeout:60000}});p.then(x=>{if(x&&!id){try{localStorage.arevchatBioId=b64(x.rawId)}catch(e){}}fin(!!x)}).catch(e=>{if(e&&e.name==='NotAllowedError'&&id){fin(false)}else fb()})}catch(e){fb()}})}
document.addEventListener('click',e=>{const f=e.target;if(f&&f.id==='impF'){if(window.__impOkT&&Date.now()-window.__impOkT<120000){window.__impOkT=0;return}e.preventDefault();e.stopPropagation();deviceGate('Подтвердите, что это вы, чтобы импортировать JSON.').then(ok=>{if(ok){window.__impOkT=Date.now();try{f.click()}catch(x){}}})}},true);

if(/#c=[A-Za-z0-9]{12}/.test(location.hash)){setTimeout(()=>{const m=location.hash.match(/#c=([A-Za-z0-9]{12})/);try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}if(m&&!localStorage.psMe)login(m[1].toUpperCase());else if(m)toast('Сначала выйдите из текущего аккаунта, чтобы войти по ссылке')},800)}
if(/#imp=/.test(location.hash)){setTimeout(()=>{deviceGate('Подтвердите, что это вы, чтобы импортировать аккаунт из ссылки.').then(async ok=>{if(!ok)return;try{impApply(await parseLink(location.href),'login')}catch(e){uiAlert('Ссылка повреждена')}})},800)}
try{if(sessionStorage.getItem('psForcedOut')){sessionStorage.removeItem('psForcedOut');}}catch(e){}
try{renderAuthTiles()}catch(e){}
if(window.__memStorage)setTimeout(()=>{try{toast('Браузер блокирует хранилище: данные не сохранятся. Откройте сайт по своему адресу.')}catch(e){}},1200);
decorApply();try{localStorage.removeItem('gKicked')}catch(e){}
