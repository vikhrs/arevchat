// Audio and video calls — extracted without changing runtime logic.
function audioCtx(){if(!ac){const C=window.AudioContext||window.webkitAudioContext;ac=new C()}if(ac.state==='suspended')ac.resume();return ac}
function beep(freq,dur,vol){try{const c=audioCtx(),o=c.createOscillator(),g=c.createGain(),n=c.currentTime;o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(vol,n+.03);g.gain.setValueAtTime(vol,n+dur-.05);g.gain.linearRampToValueAtTime(0,n+dur);o.connect(g);g.connect(c.destination);o.start(n);o.stop(n+dur)}catch(e){}}
function ringStart(kind){ringStop();const play=()=>{if(kind==='in'){beep(660,.32,.4);setTimeout(()=>beep(880,.32,.4),380);setTimeout(()=>beep(660,.32,.4),900);setTimeout(()=>beep(880,.32,.4),1280);if(navigator.vibrate)navigator.vibrate([400,200,400])}else beep(425,1.1,.3)};play();ringTimer=setInterval(play,kind==='in'?3000:4000)}
function ringStop(){clearInterval(ringTimer);ringTimer=null;try{if(navigator.vibrate)navigator.vibrate(0)}catch(e){}}
addEventListener('pointerdown',()=>{try{audioCtx()}catch(e){}},{once:true});

/* calls */
function mirrorStream(raw){const v=document.createElement('video');v.muted=true;v.playsInline=true;v.srcObject=new MediaStream(raw.getVideoTracks());v.play().catch(()=>{});const cv=document.createElement('canvas'),cx=cv.getContext('2d');let alive=true;const draw=()=>{if(!alive)return;const w=v.videoWidth,h=v.videoHeight;if(w&&h){if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}cx.setTransform(-1,0,0,1,w,0);cx.drawImage(v,0,0,w,h)}setTimeout(draw,33)};draw();const out=new MediaStream([...cv.captureStream(30).getVideoTracks(),...raw.getAudioTracks()]);const vt=out.getVideoTracks()[0];const st=vt.stop.bind(vt);vt.stop=()=>{alive=false;try{raw.getTracks().forEach(x=>x.stop())}catch(e){}st()};return out}
async function getMedia(video){localStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:video?{width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30},facingMode:'user'}:false});if(video){try{localStream=mirrorStream(localStream)}catch(e){}}$('#lv').srcObject=localStream;$('#lv').style.display=video?'block':'none'}
let isMuted=false,camOff=false;
function showCall(u,dir){isMuted=false;camOff=false;$('#call').style.display='block';$('#muteB').innerHTML=ic('mic');$('#muteB').style.background='#333';$('#camB').innerHTML=ic('cam');$('#camB').style.background='#333';$('#camB').style.display=localStream&&localStream.getVideoTracks().length?'grid':'none';$('#hangB').innerHTML=ic('hang');
$('#callAv').innerHTML=`${av(u,128)}<div class="cn">${esc(nickOf(u))}${vb(u)}</div><div class="cst" id="cSt">${dir==='out'?t('calling'):t('connecting')}</div>`;showRemote(false)}
function showRemote(v){$('#rv').style.display=v?'block':'none';$('#callAv').style.display=v?'none':'flex'}
function limitBitrate(c){try{const pc=c.pc;pc.getSenders().forEach(sn=>{if(!sn.track)return;const p=sn.getParameters();if(!p.encodings||!p.encodings.length)p.encodings=[{}];p.encodings[0].maxBitrate=sn.track.kind==='video'?2500000:48000;sn.setParameters(p).catch(()=>{})})}catch(e){}}
let cs=null;const earlyIce={};
const ICEBASE=[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}];
function iceCfg(){let x=[];try{x=JSON.parse(localStorage['psTurn_'+me]||'[]')}catch(e){}return {iceServers:ICEBASE.concat(x),iceCandidatePoolSize:2}}
function sendSig(u,cid,k,d,x){if(!fam)return;const mk=()=>Object.assign({t:'csig',from:me,to:u,cid,k,d,ts:Date.now()},x||{});pub(mk()).catch(()=>{setTimeout(()=>pub(mk()).catch(()=>{}),1500)});if(k==='end'||k==='decline'||k==='busy')setTimeout(()=>pub(mk()).catch(()=>{}),1200)}
async function zipS(str){try{if(typeof CompressionStream==='undefined')throw 0;const c=new CompressionStream('deflate-raw'),w=c.writable.getWriter();w.write(new TextEncoder().encode(str));w.close();return 'z'+b64u(await new Response(c.readable).arrayBuffer())}catch(e){return 'r'+str}}
async function unzipS(x){if(x[0]==='r')return x.slice(1);const d=new DecompressionStream('deflate-raw'),w=d.writable.getWriter();w.write(unb64u(x.slice(1)));w.close();return new TextDecoder().decode(await new Response(d.readable).arrayBuffer())}
function flushOut(c){if(!c.ready||!c.out||!c.out.length)return;while(c.out.length)sendSig(c.u,c.cid,'ice',c.out.splice(0,5))}
async function addIce(c,arr){for(const x of arr){if(!c.remoteSet){c.q.push(x);continue}try{await c.pc.addIceCandidate(x)}catch(e){}}}
function callObj(cid,u,video){const c={cid,u,video:!!video,q:[],out:[],ready:false,remoteSet:false,up:false,close(){clearTimeout(c.ot);try{if(c.pc)c.pc.close()}catch(e){}if(!c.remoteEnded)sendSig(u,cid,'end')}};return c}
function newPC(c){const pc=new RTCPeerConnection(iceCfg());c.pc=pc;
pc.onicecandidate=e=>{if(!e.candidate)return;c.out.push(e.candidate.toJSON());clearTimeout(c.ot);c.ot=setTimeout(()=>flushOut(c),300)};
pc.ontrack=e=>{const st=e.streams[0]||new MediaStream([e.track]);$('#rv').srcObject=st;$('#rv').play&&$('#rv').play().catch(()=>{});
if(e.track.kind==='video'){const chk=()=>{if(c.video&&!e.track.muted&&c.remoteCam!==false)showRemote(true)};e.track.onunmute=chk;e.track.onmute=()=>showRemote(false);chk()}};
pc.onconnectionstatechange=()=>{const x=pc.connectionState;if(x==='connected')onCallUp(c);else if(x==='failed'){toast(t('callFail'));endCall()}};
pc.oniceconnectionstatechange=()=>{if(pc.iceConnectionState==='disconnected'){clearTimeout(c.dt);c.dt=setTimeout(()=>{if(call===c&&pc.iceConnectionState!=='connected'&&pc.iceConnectionState!=='completed')endCall()},8000)}};
localStream.getTracks().forEach(tr=>pc.addTrack(tr,localStream));return pc}
function onCallUp(c){if(c.up)return;c.up=true;clearTimeout(callTimer);ringStop();if(cs&&!cs.answered){cs.answered=true;cs.t1=Date.now()}const st=$('#cSt');if(st)st.textContent=t('connected');setTimeout(()=>limitBitrate(c),1200)}
async function startCall(video){const u=peerOf(chat);if(call)return;if(u===SYSU){toast('Боту ArevChat нельзя звонить');return}if(!canMessage(u)){toast('Вы не можете звонить этому пользователю');return}if(!fam){toast(t('netNoLib'));return}if(users()[u]?.bot){toast(t('botNoCall'));return}
try{await getMedia(video)}catch(e){toast(t('noMedia'));return}
const c=callObj(uid(),u,video);call=c;pushRemote(u,'ArevChat · '+t('callFrom')+' '+nickOf(me),t('openApp'),5);showCall(u,'out');ringStart('out');
try{const pc=newPC(c),off=await pc.createOffer();await pc.setLocalDescription(off);await pub({t:'csig',from:me,to:u,cid:c.cid,k:'offer',d:await zipS(off.sdp),video:!!video,nick:nickOf(me),ts:Date.now()});c.ready=true;flushOut(c)}catch(e){toast(t('netNoLib'));endCall();return}
cs={id:c.cid,u,video:!!video,answered:false,t0:Date.now()};callTimer=setTimeout(()=>{toast(t('noAnswer'));endCall()},45000)}
async function onSig(o){if(Date.now()-(o.ts||0)>60000)return;
if(o.k==='offer'){if(call||pendingCall){sendSig(o.from,o.cid,'busy');return}
const u=o.from,db=users();if(!db[u]){db[u]={nick:o.nick||u,salt:'',hash:'peer:',peer:true,t:Date.now()};saveUsers(db)}
let sdp;try{sdp=await unzipS(o.d)}catch(e){return}
const c={cid:o.cid,u,video:!!o.video,nick:o.nick,sdp,cq:earlyIce[o.cid]||[],close(){sendSig(u,o.cid,'decline')}};delete earlyIce[o.cid];pendingCall=c;incomingCall(c)}
else if(o.k==='answer'){if(call&&call.cid===o.cid&&!call.remoteSet){try{await call.pc.setRemoteDescription({type:'answer',sdp:await unzipS(o.d)});call.remoteSet=true;ringStop();const st=$('#cSt');if(st)st.textContent=t('connecting');await addIce(call,call.q.splice(0))}catch(e){}}}
else if(o.k==='ice'){const arr=Array.isArray(o.d)?o.d:[];if(call&&call.cid===o.cid)addIce(call,arr);else if(pendingCall&&pendingCall.cid===o.cid)pendingCall.cq=pendingCall.cq.concat(arr);else earlyIce[o.cid]=(earlyIce[o.cid]||[]).concat(arr)}
else if(o.k==='cam'){if(call&&call.cid===o.cid){call.remoteCam=!!o.d;showRemote(call.video&&!!o.d)}}
else if(o.k==='end'||o.k==='decline'||o.k==='busy'){if(pendingCall&&pendingCall.cid===o.cid){pendingCall=null;ringStop();closeSheet();return}if(call&&call.cid===o.cid){call.remoteEnded=true;if(o.k==='busy')toast(t('busyT'));endCall()}}}
function incomingCall(c){const u=c.u;notifyLocal(t('callFrom')+' '+(c.nick||u),c.video?t('callVid'):t('callAud'),'call',true);ringStart('in');
openSheet(`<div style="text-align:center;padding:10px">${av(u,72)}<h3>${esc(c.nick||nickOf(u))}</h3><div class="sub">${c.video?t('callVid'):t('callAud')}</div><button class="btn" data-act="callYes">${t('nbAccept')}</button><button class="btn ghost" data-act="callNo">${t('nbDecline')}</button></div>`)}
async function acceptCall(){ringStop();const p=pendingCall;pendingCall=null;closeSheet();if(!p)return;
try{await getMedia(p.video)}catch(e){toast(t('noMedia'));p.close();return}
const c=callObj(p.cid,p.u,p.video);call=c;showCall(p.u,'in');
try{const pc=newPC(c);await pc.setRemoteDescription({type:'offer',sdp:p.sdp});c.remoteSet=true;await addIce(c,p.cq);const ans=await pc.createAnswer();await pc.setLocalDescription(ans);await pub({t:'csig',from:me,to:p.u,cid:p.cid,k:'answer',d:await zipS(ans.sdp),ts:Date.now()});c.ready=true;flushOut(c)}catch(e){toast(t('netNoLib'));endCall();return}
callTimer=setTimeout(()=>{if(!c.up){toast(t('callFail'));endCall()}},30000)}
function declineCall(){ringStop();const c=pendingCall;pendingCall=null;closeSheet();if(c)c.close()}
function endCall(){ringStop();clearTimeout(callTimer);
if(cs){const x=cs;cs=null;const dur=x.answered?Math.max(1,Math.round((Date.now()-x.t1)/1000)):0,st=x.answered?'done':'missed',k=ckey(me,x.u);
addMsg(k,{id:'c'+x.id,from:me,kind:'call',dir:'out',st,dur,video:x.video,t:x.t0,s:true,ok:true});const i=chatIdx();if(!i.includes(k)){i.push(k);saveIdx(i)}
sendEvt({t:'callrec',id:x.id,from:me,to:x.u,video:x.video,st,dur,ts:x.t0,nick:nickOf(me)});if(view==='chat'&&chat===k)drawMsgs();else if(view==='chats')drawChatList()}
if(localStream){localStream.getTracks().forEach(x=>x.stop());localStream=null}
const c=call;call=null;if(c){try{c.close()}catch{}}$('#call').style.display='none';$('#callAv').style.display='none';$('#rv').srcObject=null;$('#lv').srcObject=null}
function toggleMute(){if(!localStream)return;isMuted=!isMuted;localStream.getAudioTracks().forEach(x=>x.enabled=!isMuted);$('#muteB').innerHTML=ic(isMuted?'micoff':'mic');$('#muteB').style.background=isMuted?'#e5384f':'#333';toast(isMuted?t('micOff'):t('micOn'))}
function toggleCam(){if(!localStream)return;camOff=!camOff;localStream.getVideoTracks().forEach(x=>x.enabled=!camOff);$('#camB').style.background=camOff?'#e5384f':'#333';$('#lv').style.opacity=camOff?.25:1;if(call&&call.cid)sendSig(call.u,call.cid,'cam',!camOff)}
async function findOnline(u){toast(t('searching'));if(!peer||!peerReady){toast(t('netNoLib'));return}
const c=peer.connect(PID(u),{reliable:true});let done=false;wire(c);
c.on('open',()=>{done=true;setTimeout(()=>{const k=ckey(me,u);if(users()[u]){resetChatUI();openChat(k)}},700)});
setTimeout(()=>{if(!done){toast(t('notOnline'));try{c.close()}catch{}}},8000)}

/* ---- scheduled messages ---- */
const schedKey=()=>'psSched_'+me;
const schedList=()=>J(schedKey(),[]);
const saveSchedList=a=>localStorage[schedKey()]=JSON.stringify(a);
const pad2=n=>String(n).padStart(2,'0');
const voiceAC=()=>({echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1,sampleRate:48000});
async function camGet(facing,sq,audio){return navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facing},width:{ideal:sq?1080:1920},height:{ideal:1080},frameRate:{ideal:30}},audio:audio||false})}
async function camGetExact(facing,sq,audio){return navigator.mediaDevices.getUserMedia({video:{facingMode:{exact:facing},width:{ideal:sq?1080:1920},height:{ideal:1080},frameRate:{ideal:30}},audio:audio||false})}
async function circleStart(prevEl){let mic=null,cam=null;
try{mic=await navigator.mediaDevices.getUserMedia({audio:voiceAC()});cam=await camGet('user',true)}catch(e){if(mic)mic.getTracks().forEach(x=>x.stop());if(cam)cam.getTracks().forEach(x=>x.stop());throw e}
let facing='user',alive=true;const vid=document.createElement('video');vid.muted=true;vid.playsInline=true;vid.style.cssText='position:fixed;width:2px;height:2px;opacity:0;pointer-events:none;left:0;top:0';document.body.appendChild(vid);vid.srcObject=cam;try{await vid.play()}catch(e){}
const S=720,cv=document.createElement('canvas');cv.width=cv.height=S;const cx=cv.getContext('2d');
const draw=()=>{if(!alive)return;const w=vid.videoWidth,h=vid.videoHeight;if(w&&h){const m=Math.min(w,h);if(facing==='user'){cx.setTransform(-1,0,0,1,S,0)}else{cx.setTransform(1,0,0,1,0,0)}cx.drawImage(vid,(w-m)/2,(h-m)/2,m,m,0,0,S,S)}setTimeout(draw,33)};draw();
const out=new MediaStream([...cv.captureStream(30).getVideoTracks(),...mic.getAudioTracks()]);
const show=()=>{if(prevEl){prevEl.srcObject=cam;prevEl.classList.toggle('mir',facing==='user');try{const p=prevEl.play();if(p&&p.catch)p.catch(()=>{})}catch(e){}}};show();
return {out,attach(el){prevEl=el;show()},async flip(){const nf=facing==='user'?'environment':'user';cam.getTracks().forEach(x=>x.stop());let nc=null;try{nc=await camGetExact(nf,true)}catch(e){try{nc=await camGet(nf,true)}catch(e2){}}if(nc){facing=nf}else{try{nc=await camGet(facing,true)}catch(e3){}toast('Не удалось переключить камеру');if(!nc)return}cam=nc;vid.srcObject=nc;try{await vid.play()}catch(e){}show()},stop(){alive=false;try{cam.getTracks().forEach(x=>x.stop());mic.getTracks().forEach(x=>x.stop())}catch(e){}vid.remove()}}}
let schedTab=null,schedAtt={},schedRec=null,schedChunks=[],schedStream=null,schedPipe=null,schedTick=null,schedT0=0,schedCamOn=false,schedFacing='environment';
const schedCur=()=>schedTab?schedAtt[schedTab]:null;