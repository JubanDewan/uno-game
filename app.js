import { SoundManager } from './card_plus_sfx_assets/SoundManager.js?v=84';
import { BGMManager } from './card_plus_bgm_assets/BGMManager.js?v=84';
import {
  GAMES, GAME_ORDER, normalizeGameId, getGameMeta, gameOfState, maxPlayersForGame, gameModeLabel,
  loadGameModule, getLoadedGameModule, getModuleProgress, onModuleLoad,
  loadPanelsCss, loadThemesMod, loadSplashMod, loadSettingsMod, loadLeaderboardMod,
  loadSocialMod, loadVoiceMod, loadPosterMod
} from './games/registry.js?v=102';

let CFG=null;
let initializeApp,getFirestore,doc,setDoc,onSnapshot,runTransaction,deleteDoc,getDoc,getDocs,collection,query,orderBy,limit,increment,addDoc,getAuth,GoogleAuthProvider,signInWithPopup,signInWithRedirect,getRedirectResult,signInAnonymously,onAuthStateChanged,signOut,linkWithPopup,db,auth;

const APP_VER='102';
const PUBLIC_URL='https://jubandewan.github.io/uno-game/';
const TURN_LIMIT_MS=30000,TURN_WARN_SEC=5;
const $=s=>document.querySelector(s);
const st={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}}};
const C={get:k=>{try{return JSON.parse(localStorage.getItem('uno_'+k))}catch{return null}},set:(k,v)=>{try{v==null?localStorage.removeItem('uno_'+k):localStorage.setItem('uno_'+k,JSON.stringify(v))}catch{}}};

/* ===== Lazy Module Handles & State ===== */
let unoMod=null,domMod=null,pokerMod=null;
let themesMod=null,splashMod=null,settingsMod=null,lbMod=null,socialMod=null,voiceCtrl=null,voiceMod=null,posterMod=null;
let spMod=null,guideMod=null,spRunner=null,domBotRunner=null,pokerBotRunner=null;
let domSelIdx=null,pokerSel=[],pokerHintIdx=0,cangkulDrawLock=false,lbGameFilter='all';
let activeGame=normalizeGameId(st.get('cardplus_game'));
let domSortMode=st.get('cardplus_domino_sort')==='balak'?'balak':'pips';
let pokerSortMode=st.get('cardplus_poker_sort')==='suit'?'suit':'rank';

const isDomino=s=>gameOfState(s)==='domino';
const isPoker=s=>gameOfState(s)==='poker';
const isCangkulan=s=>isPoker(s)&&s.mode==='cangkulan';
const isSolo=()=>!!(S&&S.solo);

async function ensureGameMod(gameId){
  const g=normalizeGameId(gameId);
  const mod=await loadGameModule(g,APP_VER);
  if(g==='uno')unoMod=mod;
  else if(g==='domino'){
    domMod=mod;
    mod.ui.preloadDominoAssets(mod.ui.getDomTileTheme(st));
  }else if(g==='poker'){
    pokerMod=mod;
  }
  return mod
}
let unoDragBound=false;
async function ensureUnoUi(){
  const um=await ensureGameMod('uno');
  await um.loadUi(APP_VER);
  if(!unoDragBound&&um.ui&&um.ui.bindUnoCardDrag){
    unoDragBound=true;
    um.ui.bindUnoCardDrag(()=>({
      isSwapLocked,
      hasModalOpen:()=>!!($('#dlg').firstChild||PN().firstChild),
      canStartDrag:()=>!!(room&&S&&!isDomino(S)&&!isPoker(S)&&S.status==='playing'&&!S.needCol&&!S.roul&&pick===null&&swapPick===null),
      getSelCards:()=>selCards,
      sfx,
      isAnimOn:()=>GFX.anim,
      onDragPlay:(idx,dragRect)=>A.tap(idx,{dragRect,fromDrag:true})
    }))
  }
  return um
}
async function ensureUnoPlay(){
  const um=await ensureUnoUi();
  await um.loadFx(APP_VER);
  return um
}
async function ensureDominoPlay(){
  const dm=await ensureGameMod('domino');
  const fxm=await dm.loadFx(APP_VER);
  if(fxm&&fxm.preloadDominoSfx)fxm.preloadDominoSfx(dm.ui.getDomTileTheme(st));
  return dm
}
async function ensurePokerReady(mode='capsa',{solo=false,play=false}={}){
  const pm=await ensureGameMod('poker');
  await pm.ensureMode(mode,{solo,play,ver:APP_VER});
  if(pm.sfx&&pm.sfx.capsaAudio){
    pm.sfx.capsaAudio.sync(mute,SM?SM.masterVolume:.85);
    pm.sfx.capsaAudio.preloadAll()
  }
  return pm
}
async function loadSingleplayer(){
  const um=await ensureGameMod('uno');
  spMod=await um.loadBot(APP_VER);
  return spMod
}
async function loadGuide(){
  const um=await ensureGameMod('uno');
  guideMod=await um.loadGuide(APP_VER);
  return guideMod
}
const loadPoster=()=>loadPosterMod(APP_VER).then(m=>{posterMod=m;return m});
const ensureThemes=()=>themesMod?Promise.resolve(themesMod):loadThemesMod(APP_VER).then(m=>{themesMod=m;return m});
const ensureSplash=()=>splashMod?Promise.resolve(splashMod):loadSplashMod(APP_VER).then(m=>{splashMod=m;return m});
const ensureSettings=()=>settingsMod?Promise.resolve(settingsMod):loadSettingsMod(APP_VER).then(m=>{settingsMod=m;return m});
const ensureLB=()=>lbMod?Promise.resolve(lbMod):loadLeaderboardMod(APP_VER).then(m=>{lbMod=m;return m});
const ensureSocial=()=>socialMod?Promise.resolve(socialMod):loadSocialMod(APP_VER).then(m=>{socialMod=m;return m});
async function ensureVoice(){
  if(voiceCtrl)return voiceCtrl;
  voiceMod=await loadVoiceMod(APP_VER);
  voiceCtrl=voiceMod.createVoiceController({
    getRoom:()=>room,getState:()=>S,getPid:()=>pid,getAuth:()=>auth,
    BGM,ic,toast,render
  });
  return voiceCtrl
}

const EMPTY_SET=new Set();
const getSpeakers=()=>voiceCtrl?voiceCtrl.getSpeakers():EMPTY_SET;
const getVPeers=()=>voiceCtrl?voiceCtrl.getVPeers():EMPTY_SET;
const voiceBtns=()=>voiceCtrl?voiceCtrl.voiceBtns():`<button class="ib" onclick="A.voice()" aria-label="Gabung voice" title="Gabung voice">${ic('microphone')}</button>`;
const voiceLeave=()=>{if(voiceCtrl)voiceCtrl.voiceLeave()};

const isSwapLocked=()=>!!(unoMod&&unoMod.fx&&unoMod.fx.isSwapLocked(SWAP_CFG));
const hasSwapHoldRing=()=>!!(unoMod&&unoMod.fx&&unoMod.fx.hasSwapHoldRing());
const hasActiveSwap=()=>!!(unoMod&&unoMod.fx&&unoMod.fx.hasActiveSwap());
const isFinHold=()=>!!(unoMod&&unoMod.fx&&unoMod.fx.isFinHold());
const clearSwapAnim=(keep=false)=>{if(unoMod&&unoMod.fx)unoMod.fx.clearSwapAnim(keep)};
const clearDrawTimers=()=>{if(unoMod&&unoMod.fx)unoMod.fx.clearDrawTimers()};
const cancelCardDrag=()=>{if(unoMod&&unoMod.ui)unoMod.ui.cancelCardDrag()};
const isTapSuppressed=()=>!!(unoMod&&unoMod.ui&&unoMod.ui.isTapSuppressed());
const flushDeferredRing=()=>{if(unoMod&&unoMod.fx)unoMod.fx.flushDeferredRing({room,S,pid,followOn:follow(),GFX,tableBgSrc})};

const soloHelpers=()=>({activeActor,isAlive,ok,face,cardValOf,isStackableFace,canStackOn,isHouseRules,isMercy,isFlip,isAllWild,isExpress,playMulti,drawCard,resolveRoulette,advWithExtra,touchTurn,LCOLS,DCOLS,COL});
function ensureBotRunner(){
  if(isDomino(S)){
    if(domBotRunner||!domMod||!domMod.bot)return domBotRunner;
    domBotRunner=domMod.bot.createDominoBotRunner({
      getState:()=>S,
      isBlocked:()=>dealState>0||!!zt,
      runBotStep:()=>{if(isSolo()&&isDomino(S)&&domMod&&domMod.bot)actOpt(s=>domMod.bot.executeDominoBotMove(s))}
    });
    return domBotRunner
  }
  if(isPoker(S)){
    if(pokerBotRunner||!pokerMod||!pokerMod.bot)return pokerBotRunner;
    pokerBotRunner=pokerMod.bot.createPokerBotRunner({
      getState:()=>S,
      isBlocked:()=>dealState>0||!!zt,
      runBotStep:()=>{if(isSolo()&&isPoker(S)&&pokerMod&&pokerMod.bot)actOpt(s=>pokerMod.bot.executePokerBotMove(s,{engineMod:pokerMod.engine,cangkulanMod:pokerMod.cangkulan}))}
    });
    return pokerBotRunner
  }
  if(spRunner||!spMod)return spRunner;
  spRunner=spMod.createBotRunner({
    getState:()=>S,
    activeActor,
    isBlocked:()=>dealState>0||!!zt||isSwapLocked()||hasSwapHoldRing(),
    runBotStep:()=>{if(isSolo()&&!isDomino(S)&&!isPoker(S)&&spMod)actOpt(s=>spMod.executeBotMove(s,soloHelpers()))}
  });
  return spRunner
}

/* ===== Room Code, SHA-256 & Invite Link Helpers ===== */
function sha256Hex(str){
  const b=unescape(encodeURIComponent(String(str||''))),l=b.length,w=[];
  for(let i=0;i<l;i++)w[i>>2]|=(b.charCodeAt(i)&255)<<(24-(i&3)*8);
  w[l>>2]|=0x80<<(24-(l&3)*8);w[(((l+8)>>6)+1)*16-1]=l*8;
  const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  let H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const rotr=(x,n)=>(x>>>n)|(x<<(32-n));
  for(let i=0;i<w.length;i+=16){
    const W=new Array(64);
    for(let t=0;t<16;t++)W[t]=w[i+t]|0;
    for(let t=16;t<64;t++){const s0=rotr(W[t-15],7)^rotr(W[t-15],18)^(W[t-15]>>>3),s1=rotr(W[t-2],17)^rotr(W[t-2],19)^(W[t-2]>>>10);W[t]=(W[t-16]+s0+W[t-7]+s1)|0}
    let[a,b0,c,d,e,f,g,h]=H;
    for(let t=0;t<64;t++){
      const S1=rotr(e,6)^rotr(e,11)^rotr(e,25),ch=(e&f)^((~e)&g),t1=(h+S1+ch+K[t]+W[t])|0;
      const S0=rotr(a,2)^rotr(a,13)^rotr(a,22),maj=(a&b0)^(a&c)^(b0&c),t2=(S0+maj)|0;
      h=g;g=f;f=e;e=(d+t1)|0;d=c;c=b0;b0=a;a=(t1+t2)|0
    }
    H=[H[0]+a,H[1]+b0,H[2]+c,H[3]+d,H[4]+e,H[5]+f,H[6]+g,H[7]+h].map(x=>x>>>0)
  }
  return H.map(x=>x.toString(16).padStart(8,'0')).join('')
}
const hashRoomPw=(code,pw)=>sha256Hex('cardplus:'+String(code||'').trim().toUpperCase()+':'+String(pw||''));
function mkInvToken(){
  const ch='abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789',a=new Uint8Array(10);
  if(globalThis.crypto&&crypto.getRandomValues)crypto.getRandomValues(a);
  else for(let i=0;i<a.length;i++)a[i]=Math.random()*256|0;
  return Array.from(a,x=>ch[x%ch.length]).join('')
}
function roomInviteUrl(code=room,inv=(S&&S.inv)||''){
  if(!code)return '';
  const usePub=!/^https?:$/.test(location.protocol)||!!(window.Capacitor&&/^localhost$/i.test(location.hostname));
  const u=new URL(usePub?PUBLIC_URL:(location.origin+location.pathname));
  u.searchParams.set('room',String(code).toUpperCase());
  if(inv)u.searchParams.set('inv',inv);
  return u.toString()
}
function parseRoomInput(raw){
  const t=(raw||'').trim();if(!t)return null;
  const um=t.match(/https?:\/\/[^\s]+/i);
  if(um){
    try{
      const u=new URL(um[0]),c=(u.searchParams.get('room')||u.searchParams.get('join')||'').trim().toUpperCase();
      if(/^[A-Z]{4}$/.test(c))return{code:c,inv:(u.searchParams.get('inv')||'').trim()}
    }catch{}
  }
  if(/[?&](room|join)=/i.test(t)){
    const sp=new URLSearchParams(t.includes('?')?t.slice(t.indexOf('?')):t);
    const c=(sp.get('room')||sp.get('join')||'').trim().toUpperCase();
    if(/^[A-Z]{4}$/.test(c))return{code:c,inv:(sp.get('inv')||'').trim()}
  }
  if(/^[A-Za-z]{4}$/.test(t))return{code:t.toUpperCase(),inv:''};
  const m=t.match(/\b([A-Z]{4})\b/);
  return m?{code:m[1],inv:''}:null
}
const PJ_KEY='cardplus_pending_join';
let pendingJoin=null,pastedInv=null;
function loadPendingJoin(){
  try{
    const sp=new URLSearchParams(location.search);
    const r=(sp.get('room')||sp.get('join')||'').trim().toUpperCase();
    const inv=(sp.get('inv')||'').trim();
    if(/^[A-Z]{4}$/.test(r)){
      pendingJoin={code:r,inv};
      try{sessionStorage.setItem(PJ_KEY,JSON.stringify(pendingJoin))}catch{}
      sp.delete('room');sp.delete('join');sp.delete('inv');
      const qs=sp.toString();
      try{history.replaceState(null,'',location.pathname+(qs?'?'+qs:''))}catch{}
      return
    }
    const saved=sessionStorage.getItem(PJ_KEY);
    if(saved){const p=JSON.parse(saved);if(p&&/^[A-Z]{4}$/.test(p.code))pendingJoin={code:p.code,inv:p.inv||''}}
  }catch{}
}
function clearPendingJoin(){pendingJoin=null;try{sessionStorage.removeItem(PJ_KEY)}catch{}}
function consumePendingJoin(){const p=pendingJoin;clearPendingJoin();return p}
loadPendingJoin();

let pid=null,authErr=null,sdkMsg='Memuat Firebase…',sdkErr='';
let room=null,S=null,unsub=null,pick=null,swapPick=null,selCards=[],lastRect=null,tt,leaving=false;
const COL={R:'Merah',Y:'Kuning',G:'Hijau',B:'Biru',P:'Pink',T:'Teal',U:'Ungu',O:'Oranye'};
const LCOLS=['R','Y','G','B'],DCOLS=['P','T','U','O'];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const toast=(m,k='')=>{const t=$('#toast');const kind=k||(/gagal|ditolak|tidak|penuh|bukan/i.test(m)?'err':/tersimpan|disalin|tersalin|terkirim|berteman|ditempel|terhubung|\+\d+/i.test(m)?'ok':'');t.textContent=m;t.className='s'+(kind?' '+kind:'');clearTimeout(tt);tt=setTimeout(()=>t.className='',2800)};
const isGuest=()=>!!(AU&&AU.isAnonymous);
const modeName=(m,g='uno')=>g==='domino'?(m==='team2v2'?'Pasangan 2v2':m==='quick'?'1 Ronde Cepat':'Gaple Individu'):g==='poker'?((pokerMod&&pokerMod.shared.POKER_MODES[m]&&pokerMod.shared.POKER_MODES[m].name)||(m==='cangkulan'?'Cangkulan':'Capsa Banting')):(m==='express'?'Card+ Express':m==='flip'?'Card+ Flip!':m==='mercy'?'Card+ No Mercy':m==='allwild'?'Card+ All Wild':'Card+ Klasik');
const modeRuleLabel=(m,r,g='uno',dr=null)=>gameModeLabel(g,m,r,dr);
const maxPlayersOf=(m,g='uno')=>maxPlayersForGame(g,m);

/* ===== Delegasi Aturan Permainan ke ES Module Lazy ===== */
const ue=()=>unoMod&&unoMod.engine;
const de=()=>domMod&&domMod.engine;
const pe=()=>pokerMod&&pokerMod.engine;
const ck=()=>pokerMod&&pokerMod.cangkulan;
const isExpress=s=>!!(s&&!isDomino(s)&&!isPoker(s)&&s.mode==='express');
const isFlip=s=>!!(s&&!isDomino(s)&&!isPoker(s)&&s.mode==='flip');
const isMercy=s=>!!(s&&!isDomino(s)&&!isPoker(s)&&s.mode==='mercy');
const isAllWild=s=>!!(s&&!isDomino(s)&&!isPoker(s)&&s.mode==='allwild');
const isHouseRules=s=>!!(s&&!isDomino(s)&&!isPoker(s)&&s.rules==='house'&&!isAllWild(s));
const face=(c,side='L')=>{if(!c)return'';const i=c.indexOf('|');return i<0?c:(side==='D'?c.slice(i+1):c.slice(0,i))};
const isStackableFace=fc=>!!fc&&fc[0]!=='W';
const cardValOf=fc=>fc?fc.slice(1):'';
const canStackOn=(s,a,b)=>ue()?ue().canStackOn(s,a,b):false;
const hasStackMate=(s,h,i)=>ue()?ue().hasStackMate(s,h,i):false;
const valLabel=fc=>ue()?ue().valLabel(fc):'';
const stackedEffectSummary=(s,idxs,h)=>ue()?ue().stackedEffectSummary(s,idxs,h):{nextCol:'',eff:''};
const AW_ORD={WW:0,WS:1,W2:2,WV:3,WT:4,WG:5,WF:6,WX:7};
const lab=c=>ue()?ue().lab(c):'';
const nm=(fc,col)=>ue()?ue().nm(fc,col):'';
const top=s=>s&&s.discard?s.discard[s.discard.length-1]:undefined;
const isAlive=p=>!p.w&&!p.elim&&!p.rank;
const ok=(s,c,hand=null)=>ue()?ue().ok(s,c,hand):false;
const advWithExtra=s=>ue()?ue().advWithExtra(s):false;
const touchTurn=s=>isDomino(s)?(de()&&de().touchTurn(s)):isCangkulan(s)?(ck()&&ck().touchTurn(s)):isPoker(s)?(pe()&&pe().touchTurn(s)):(ue()&&ue().touchTurn(s));
const activeActor=s=>isDomino(s)?(de()?de().activeActor(s):null):isCangkulan(s)?(ck()?ck().activeActor(s):null):isPoker(s)?(pe()?pe().activeActor(s):null):(ue()?ue().activeActor(s):null);
const deal=(s,keepScores=false,seed=null)=>isDomino(s)?de().deal(s,keepScores,seed,pid):isCangkulan(s)?ck().dealCangkulan(s,keepScores,seed,pid):isPoker(s)?pe().deal(s,keepScores,seed,pid):ue().deal(s,keepScores,seed,pid);
const play=(s,i,col,swapId,actorId=pid)=>ue().play(s,i,col,swapId,actorId);
const playMulti=(s,idxs,col,swapId,actorId=pid)=>ue().playMulti(s,idxs,col,swapId,actorId);
const drawCard=(s,actorId=pid)=>ue().drawCard(s,actorId);
const resolveRoulette=(s,col,actorId=pid)=>ue().resolveRoulette(s,col,actorId);
const removeP=(s,id)=>isDomino(s)?(de()?de().removeP(s,id):false):isCangkulan(s)?(ck()?ck().removeCangkulanPlayer(s,id):false):isPoker(s)?(pe()?pe().removeP(s,id):false):(ue()?ue().removeP(s,id):false);
const autoTimeoutMove=(s,expectedSeq)=>isDomino(s)?(de()?de().autoTimeoutMove(s,expectedSeq):false):isCangkulan(s)?(ck()?ck().autoTimeoutCangkulan(s,expectedSeq):false):isPoker(s)?(pe()?pe().autoTimeoutMove(s,expectedSeq):false):(ue()?ue().autoTimeoutMove(s,expectedSeq):false);
const computeMatchBadges=(s,viewerId='')=>isDomino(s)?(de()?de().computeDominoBadges(s,viewerId):{badges:[],highlight:'',stats:[]}):isCangkulan(s)?(ck()?ck().computeCangkulanBadges(s,viewerId):{badges:[],highlight:'',stats:[]}):isPoker(s)?(pe()?pe().computePokerBadges(s,viewerId):{badges:[],highlight:'',stats:[]}):(ue()?ue().computeMatchBadges(s,viewerId):{badges:[],highlight:'',stats:[]});

/* ===== GFX, Load Modes, Intro, Swap & Domino Throw Settings ===== */
const COL_EN={R:'red',Y:'yellow',G:'green',B:'blue',P:'pink',T:'teal',U:'purple',O:'orange'};
const VAL_EN={S:'skip',R:'reverse',D:'draw2',A:'draw1',E:'draw5',F:'draw4',K:'skip_everyone',X:'flip',M:'discard_all'};
const WILD_EN={WW:'wild',WF:'wild_draw4',WT:'wild_draw2',WC:'wild_draw_color',WR:'wild_reverse_draw4',W6:'wild_draw6',W0:'wild_draw10',WQ:'wild_color_roulette',WS:'wild_skip',W2:'wild_skip_two',WV:'wild_reverse',WG:'wild_targeted_draw2',WX:'wild_forced_swap'};
const MODE_DIR={classic:'uno_classic_assets/svg',express:'uno_express_assets/svg',flip:'uno_flip_assets/svg',mercy:'uno_no_mercy_assets/svg',allwild:'uno_all_wild_assets/svg'};
const GFX_TIERS={
  superlow:{n:'Super Low',d:'Resolusi aset 25% (64x96) · Meja solid, tanpa animasi & bayangan',cw:64,ch:96,av:0,q:.55,tbl:'flat',th:'flat',amb:0,anim:0,act:0,shad:0,avOn:0},
  low:{n:'Low',d:'Resolusi aset 40% (96x144) · Meja tile ringan, tanpa efek berat',cw:96,ch:144,av:48,q:.7,tbl:'tile',th:'flat',amb:0,anim:0,act:0,shad:0,avOn:1},
  med:{n:'Medium',d:'Resolusi aset 65% (144x216) · Seimbang, hemat memori GPU',cw:144,ch:216,av:96,q:.82,tbl:'tile',th:'webp',amb:1,anim:1,act:1,shad:0,avOn:1},
  high:{n:'High',d:'Resolusi penuh (SVG tajam) · Semua animasi & efek menyala',cw:0,ch:0,av:0,q:1,tbl:'full',th:'webp',amb:1,anim:1,act:1,shad:1,avOn:1}
};
function loadGfx(){
  let g=null;try{g=JSON.parse(st.get('uno_gfx')||'null')}catch{}
  const q=g&&GFX_TIERS[g.q]?g.q:'high',base=GFX_TIERS[q];
  let oldZ=null;try{oldZ=JSON.parse(st.get('uno_zoom')||'null')}catch{}
  const animDef=g&&g.anim!=null?!!g.anim:(oldZ===0?false:!!base.anim);
  return{q,amb:g&&g.amb!=null?!!g.amb:!!base.amb,anim:animDef,act:g&&g.act!=null?!!g.act:!!base.act,shad:g&&g.shad!=null?!!g.shad:!!base.shad,av:g&&g.av!=null?!!g.av:!!base.avOn}
}
let GFX=loadGfx();

const LOAD_MODES={
  all:{n:'Load All',d:'Default. Mengunduh seluruh 26 modul (UNO, Domino, Capsa, Cangkulan, Bot, FX, Panduan & UI) otomatis saat dibuka agar selalu instan.'},
  lazy:{n:'Lazy + Preload',d:'Buka awal super ringan & hemat kuota. 26 modul terpisah hanya diunduh saat fitur atau game dibuka, sambil preload ringan game aktif.'}
};
const LOAD_MODE_ORDER=['all','lazy'];
let loadMode=(()=>{const v=st.get('cardplus_load_mode');return LOAD_MODES[v]?v:'all'})();
let loadAllBusy=false,lazyPreloadId=null,lazyPreloadKind='';
function loadModeStatusText(){
  const {done,total}=getModuleProgress();
  if(done>=total)return `Status: Semua modul siap (${done}/${total}) · perpindahan instan.`;
  if(loadMode==='all')return loadAllBusy?`Status: Mengunduh semua modul (${done}/${total})…`:`Status: ${done}/${total} modul termuat.`;
  return `Status: ${done}/${total} modul termuat · mode hemat kuota aktif untuk ${getGameMeta(activeGame).name}.`
}
function syncLoadModeUI(loadedId=''){
  document.querySelectorAll('.lbtn').forEach(b=>{const on=b.dataset.lm===loadMode;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',String(on))});
  const d=$('#loadd');if(d)d.textContent=LOAD_MODES[loadMode].d;
  const s=$('#loadst');if(s)s.textContent=loadModeStatusText();
  const {done,total}=getModuleProgress();
  const mc=$('#modCnt');if(mc)mc.textContent=`${done}/${total}`;
  if(loadedId){
    const ch=document.querySelector(`.mod-chip[data-mod="${loadedId}"]`);
    if(ch)ch.classList.add('loaded')
  }
}
onModuleLoad(id=>syncLoadModeUI(id));

function cancelLazyPreload(){
  if(lazyPreloadId==null)return;
  if(lazyPreloadKind==='ric'&&typeof cancelIdleCallback==='function')cancelIdleCallback(lazyPreloadId);
  else clearTimeout(lazyPreloadId);
  lazyPreloadId=null;lazyPreloadKind=''
}
function runIdle(fn,timeout=2600,fallbackMs=1400){
  if(typeof requestIdleCallback==='function'){
    lazyPreloadKind='ric';
    lazyPreloadId=requestIdleCallback(()=>{lazyPreloadId=null;lazyPreloadKind='';fn()},{timeout})
  }else{
    lazyPreloadKind='to';
    lazyPreloadId=setTimeout(()=>{lazyPreloadId=null;lazyPreloadKind='';fn()},fallbackMs)
  }
}
function loadAllModules(){
  cancelLazyPreload();
  loadAllBusy=true;syncLoadModeUI();
  return Promise.allSettled([
    ensureGameMod('uno').then(u=>Promise.allSettled([ensureUnoPlay(),u.loadBot(APP_VER).then(m=>{spMod=m}),u.loadGuide(APP_VER).then(m=>{guideMod=m})])),
    ensureGameMod('domino').then(d=>Promise.allSettled([d.loadFx(APP_VER),d.loadBot(APP_VER),d.loadGuide(APP_VER)])),
    ensureGameMod('poker').then(p=>Promise.allSettled([p.loadCapsaEngine(APP_VER),p.loadCapsaUi(APP_VER),p.loadCangkulanEngine(APP_VER),p.loadCangkulanUi(APP_VER),p.loadFx(APP_VER),p.loadBot(APP_VER),p.loadGuide(APP_VER)])),
    loadPanelsCss(APP_VER),
    ensureThemes(),
    ensureSplash(),
    ensureSettings(),
    ensureLB(),
    ensureSocial(),
    loadVoiceMod(APP_VER).then(m=>{voiceMod=m}),
    loadPoster()
  ]).finally(()=>{loadAllBusy=false;syncLoadModeUI()})
}
function scheduleLazyPreload(gameId=activeGame){
  cancelLazyPreload();
  if(loadMode!=='lazy')return;
  const gid=normalizeGameId(gameId);
  runIdle(()=>{
    if(loadMode!=='lazy')return;
    ensureGameMod(gid).catch(()=>{})
  },3600,2600)
}
function startModuleLoading(){
  setSplashProgress(24,loadMode==='all'?'Mengunduh semua modul…':'Menyiapkan Card+…');
  if(loadMode==='all')loadAllModules();
  else scheduleLazyPreload(activeGame)
}

const INTRO_META={
  fan:{n:'Kipas Kartu',s:'Default · Kipas kartu game terakhir'},
  shuffle:{n:'Kocok Cepat',s:'Tumpukan kartu saling mengocok'},
  minimal:{n:'Minimalis',s:'Tenang dengan ikon mengorbit'},
  flip3d:{n:'Balik Kartu 3D',s:'Putar kartu 3D 180° ke logo'},
  domino:{n:'Efek Domino',s:'5 kartu jatuh berantai cepat'},
  plus:{n:'Portal Plus +',s:'Ikon + berputar & cincin cahaya'},
  slam:{n:'Lempar ke Meja',s:'4 kartu meluncur dari 4 sudut'},
  adaptive:{n:'Adaptif Game',s:'Otomatis ikut tema UNO / Domino / Poker'},
  off:{n:'Mati (Polos)',s:'Tanpa animasi pembuka (sebelumnya)'}
};
let introStyle=(()=>{const v=st.get('cardplus_intro');return INTRO_META[v]?v:'fan'})();
let splashDone=false,splashPct=14;
function setSplashProgress(pct,msg){
  if(!window.__splashActive||splashDone)return;
  splashPct=Math.max(splashPct,Math.min(100,pct));
  const f=$('#spFill'),m=$('#spMsg');
  if(f)f.style.transform=`scaleX(${(splashPct/100).toFixed(3)})`;
  if(m&&msg)m.textContent=msg
}
function finishSplash(immediate=false){
  if(splashDone)return;
  splashDone=true;
  if(!window.__splashActive)return;
  const sp=$('#splash');
  if(!sp||sp.hidden){window.__splashActive=false;return}
  const f=$('#spFill'),m=$('#spMsg');
  if(f)f.style.transform='scaleX(1)';
  if(m&&!immediate)m.textContent='Siap dimainkan!';
  const elapsed=Date.now()-(window.__splashStart||Date.now());
  const hold=immediate?0:Math.max(0,1080-elapsed);
  setTimeout(()=>{
    sp.classList.add('sp-out');
    setTimeout(()=>{
      window.__splashActive=false;
      sp.hidden=true;
      sp.classList.remove('sp-out');
      sp.setAttribute('aria-hidden','true')
    },immediate?160:420)
  },hold)
}
function syncIntroSettingsUI(){
  const m=INTRO_META[introStyle]||INTRO_META.fan;
  const n=$('#introCurNm'),ds=$('#introCurDs');
  if(n)n.textContent=m.n;
  if(ds)ds.textContent=m.s
}

const DESC_MODES={
  normal:{n:'Normal',d:'Tampilkan info giliran dan riwayat aksi lengkap seperti saat ini.'},
  short:{n:'Ringkas',d:'Persingkat status bawah menjadi 1 baris tanpa riwayat panjang.'},
  off:{n:'Nonaktif',d:'Sembunyikan kotak deskripsi bawah agar meja dan kartu lebih lega.'}
};
const DESC_ORDER=['normal','short','off'];
let descMode=(()=>{const v=st.get('uno_desc');return DESC_MODES[v]?v:'normal'})();
const SWAP_STYLES={
  arc:{n:'Silang Melengkung',d:'Dua kurva Bézier berlawanan arah + kilatan panah tukar ⇄ di titik silang.'},
  vortex:{n:'Pusaran Tengah',d:'Kedua tumpukan ditarik ke tengah meja, berputar dramatis (1.15x), lalu melesat keluar.'},
  ghost:{n:'Tukar Bayangan',d:'Avatar menyala senada dengan garis cahaya penghubung + luncuran cepat berekor cahaya.'}
};
const SWAP_STYLE_ORDER=['arc','vortex','ghost'];
const PASS_STYLES={
  orbit:{n:'Orbit Searah',d:'Semua tumpukan meluncur serentak mengikuti lintasan melingkar arah giliran.'},
  wave:{n:'Gelombang Cepat',d:'Tiap kursi meluncur bergelombang (jeda 35–45 ms), rapi & lega untuk 6–10 pemain.'}
};
const PASS_STYLE_ORDER=['orbit','wave'];
const SWAP_SPEEDS={
  fast:{n:'Cepat',d:'Total ~0,8 detik · super ringkas & menjaga tempo giliran cepat.',mul:.82},
  normal:{n:'Normal',d:'Total ~1,0 detik · seimbang, jelas, dan padat (rekomendasi).',mul:1},
  slow:{n:'Dramatis',d:'Total ~1,3 detik · lebih sinematik dan terasa berat.',mul:1.28}
};
const SWAP_SPEED_ORDER=['fast','normal','slow'];
function loadSwapCfg(){
  let c=null;try{c=JSON.parse(st.get('uno_swap_cfg')||'null')}catch{}
  return{
    on:c&&c.on!=null?!!c.on:true,
    swapStyle:c&&SWAP_STYLES[c.swapStyle]?c.swapStyle:'arc',
    passStyle:c&&PASS_STYLES[c.passStyle]?c.passStyle:'orbit',
    speed:c&&SWAP_SPEEDS[c.speed]?c.speed:'normal',
    badge:c&&c.badge!=null?!!c.badge:true,
    sfx:c&&c.sfx!=null?!!c.sfx:true,
    reveal:c&&c.reveal!=null?!!c.reveal:true,
    lock:c&&c.lock!=null?!!c.lock:true
  }
}
let SWAP_CFG=loadSwapCfg();
const saveSwapCfg=()=>st.set('uno_swap_cfg',JSON.stringify(SWAP_CFG));
const DOM_THROW_STYLES={
  glide:{n:'Luncur Cepat & Presisi',d:'Batu bergerak lurus dari tangan ke ujung rantai dengan percepatan tinggi di awal lalu melambat halus sebelum menempel. Menjaga tempo giliran tetap cepat.'},
  slam:{n:'Banting Meja Klasik',d:'Batu terangkat dan membesar sejenak lalu jatuh menghantam target dengan getaran mikro pada papan, gelombang riak tipis, dan bayangan yang merapat ke meja.'},
  arc:{n:'Melengkung & Putar',d:'Batu melesat mengikuti lintasan melengkung sambil berputar setengah atau satu putaran penuh di udara sebelum mendarat sejajar dengan angka pasangannya.'},
  finisher:{n:'Hantaman Pamungkas',d:'Jeda singkat dengan pendar cahaya pada batu, diikuti jejak garis kecepatan saat meluncur, lalu kilatan cahaya dan percikan partikel saat mendarat.'}
};
const DOM_THROW_ORDER=['glide','slam','arc','finisher'];
function loadDomThrowCfg(){
  let c=null;try{c=JSON.parse(st.get('cardplus_dom_throw_cfg')||'null')}catch{}
  return{
    on:c&&c.on!=null?!!c.on:true,
    style:c&&DOM_THROW_STYLES[c.style]?c.style:'glide',
    autoFinisher:c&&c.autoFinisher!=null?!!c.autoFinisher:true
  }
}
let DOM_THROW_CFG=loadDomThrowCfg();
const saveDomThrowCfg=()=>st.set('cardplus_dom_throw_cfg',JSON.stringify(DOM_THROW_CFG));
function applyGfx(){
  const cl=document.documentElement.classList;
  ['gfx-superlow','gfx-low','gfx-med','gfx-high'].forEach(c=>cl.remove(c));
  cl.add('gfx-'+GFX.q);
  cl.toggle('no-amb',!GFX.amb);
  cl.toggle('nomotion',!GFX.anim);
  cl.toggle('no-afx',!GFX.act);
  cl.toggle('no-shad',!GFX.shad);
  cl.toggle('no-av',!GFX.av)
}
applyGfx();

/* ===== Lightweight Boot Theme Painting (Zero-FOUC without eagerly importing modules/themes.js) ===== */
let THEME=C.get('theme')||'auto';
function applyTheme(id){
  if(themesMod){themesMod.applyTheme(id,{GFX,GFX_TIERS,st});return}
  const r=document.documentElement.style;
  const thMode=(GFX_TIERS[GFX.q]?GFX_TIERS[GFX.q].th:'webp');
  const port=innerHeight>innerWidth;
  if(!id||id==='auto'||id==='otomatis'){
    const sysDark=typeof matchMedia==='function'&&matchMedia('(prefers-color-scheme: dark)').matches;
    const vs=sysDark?'malam':'otomatis',fc=sysDark?'#141B29':'#F6F2EA';
    const url=`card_plus_theme_assets/backgrounds/${port?`portrait/webp/${vs}_portrait`:`landscape/webp/${vs}`}.webp`;
    ['--bgi','--bg','--fg','--pn','--pn2','--mut','--ln','--ol','--yic','--ta1','--ta2','--ta3','--tb-orb','--tb-ray','--tb-pat','--tb-card','--tb-sheen'].forEach(k=>r.removeProperty(k));
    r.colorScheme='';
    r.setProperty('--bgi',thMode==='flat'?'none':`url("${url}")`);
    r.setProperty('--bg',fc);
    if(document.body){document.body.dataset.theme=vs;document.body.dataset.themeSelected='otomatis'}
    const m=document.querySelector('meta[name=theme-color]');if(m)m.content=sysDark?'#131826':'#faf6ee';
    return
  }
  let snap=null;try{snap=JSON.parse(st.get('cardplus_theme_snap')||'null')}catch{}
  if(snap&&(snap.id===id||snap.s===id)){
    const url=`card_plus_theme_assets/backgrounds/${port?`portrait/webp/${snap.vs}_portrait`:`landscape/webp/${snap.vs}`}.webp`;
    r.setProperty('--bgi',thMode==='flat'?'none':`url("${url}")`);
    r.colorScheme=snap.d?'dark':'light';
    const P=snap.d?{'--bg':snap.fc,'--fg':'#f4f6fb','--pn':'#1e2538','--pn2':'#26304a','--mut':'#a9b4ca','--ln':'#343f5b','--ol':'#070a12','--yic':'#ffd447','--tb-orb':'.32','--tb-ray':'.15','--tb-pat':'.065','--tb-card':'.35','--tb-sheen':'.09'}:{'--bg':snap.fc,'--fg':'#182038','--pn':'#ffffff','--pn2':'#fff8ec','--mut':'#4b556b','--ln':'#e2dacb','--ol':'#232a4a','--yic':'#8a5e00','--tb-orb':'.38','--tb-ray':'.18','--tb-pat':'.055','--tb-card':'.32','--tb-sheen':'.18'};
    for(const k in P)r.setProperty(k,P[k]);
    if(snap.a){r.setProperty('--ta1',snap.a[0]);r.setProperty('--ta2',snap.a[1]);r.setProperty('--ta3',snap.a[2])}
    if(document.body){document.body.dataset.theme=snap.vs;document.body.dataset.themeSelected=snap.s}
    const m=document.querySelector('meta[name=theme-color]');if(m)m.content=snap.vd?'#131826':'#faf6ee';
    return
  }
  ensureThemes().then(m=>m.applyTheme(id,{GFX,GFX_TIERS,st})).catch(()=>{})
}
applyTheme(THEME);
if(typeof matchMedia==='function'){const dm=matchMedia('(prefers-color-scheme: dark)');if(dm.addEventListener)dm.addEventListener('change',()=>{if(THEME==='auto')applyTheme('auto')})}

/* ===== Rasterizer, Card & Avatar Helpers ===== */
const rasterCache=new Map(),rasterPending=new Set();
function rasterizeUrl(url,w,h,q,key){
  if(!url||rasterCache.has(key)||rasterPending.has(key))return;
  rasterPending.add(key);
  const im=new Image();im.decoding='async';
  im.onload=()=>{
    try{
      const cv=document.createElement('canvas');cv.width=w;cv.height=h;
      const ctx=cv.getContext('2d');
      if(ctx){
        ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality=w<=96?'low':'medium';ctx.drawImage(im,0,0,w,h);
        const done=out=>{
          if(out){rasterCache.set(key,out);document.querySelectorAll(`img[data-rk="${key}"]`).forEach(el=>{if(el.getAttribute('src')!==out)el.setAttribute('src',out)})}
          rasterPending.delete(key)
        };
        if(cv.toBlob)cv.toBlob(b=>done(b&&b.size>0?URL.createObjectURL(b):cv.toDataURL('image/webp',q)),'image/webp',q);
        else done(cv.toDataURL('image/webp',q));
        return
      }
    }catch{}
    rasterPending.delete(key)
  };
  im.onerror=()=>rasterPending.delete(key);
  im.src=url
}
function resAttr(url,kind='card'){
  if(!url)return{src:'',rk:'',w:kind==='av'?64:240,h:kind==='av'?64:360};
  const tier=GFX_TIERS[GFX.q]||GFX_TIERS.high;
  const w=kind==='av'?tier.av:tier.cw,h=kind==='av'?tier.av:tier.ch;
  if(!w||!h)return{src:url,rk:'',w:kind==='av'?64:240,h:kind==='av'?64:360};
  const key=`${GFX.q}:${kind}:${url}`;
  const hit=rasterCache.get(key);
  if(hit)return{src:hit,rk:key,w,h};
  rasterizeUrl(url,w,h,tier.q,key);
  return{src:url,rk:key,w,h}
}
function cardSrc(raw,side='L',mode=null){
  const m=mode||(S&&S.mode)||'classic',c=face(raw,side),dir=MODE_DIR[m]||MODE_DIR.classic;
  if(!c)return '';
  const name=c[0]==='W'?(WILD_EN[c]||'wild'):((COL_EN[c[0]]||'red')+'_'+(VAL_EN[c.slice(1)]||c.slice(1)));
  if(m==='flip'){const p=side==='D'?'dark':'light';return `${dir}/${p}/${p}_${name}.svg`}
  return `${dir}/${name}.svg`
}
const FLIP_RAND_L=['RX','YX','GX','BX','R7','Y5','G9','B3','RA','YS','GR','WT','WW'];
const FLIP_RAND_D=['PX','TX','UX','OX','P7','T5','U9','O3','PE','TK','UR','WC','WW'];
function randFlipSrc(s,anySide=false){
  const opp=anySide?(Math.random()<.5?'L':'D'):((s&&s.side)==='D'?'L':'D');
  const pool=opp==='D'?FLIP_RAND_D:FLIP_RAND_L;
  return cardSrc(pool[Math.random()*pool.length|0],opp,'flip')
}
function backSrc(s,forPile=false,anyFlip=false){
  if(s&&isDomino(s)){
    const th=domMod?domMod.ui.getDomTileTheme(st):(st.get('cardplus_domino_theme')||'gaple_indonesia');
    return `card_plus_domino_assets/tiles/${th}/svg/domino_back.svg`
  }
  if(s&&isPoker(s)){
    return pokerMod?pokerMod.shared.getPokerBackUrl(st):`poker_cards_assets/svg/${st.get('cardplus_poker_back')==='back_blue'?'back_blue':'back_red'}.svg`
  }
  const m=(s&&s.mode)||'classic';
  if(m==='flip'){
    if(forPile&&s&&s.draw&&s.draw.length){
      const opp=(s.side||'L')==='D'?'L':'D';
      return cardSrc(s.draw[s.draw.length-1],opp,'flip')
    }
    return randFlipSrc(s,anyFlip)
  }
  return (MODE_DIR[m]||MODE_DIR.classic)+'/back.svg'
}
function backCard(s,cls='',at='',forPile=false,anyFlip=false){
  const src=backSrc(s,forPile,anyFlip);
  if(src){
    const dom=!!(s&&isDomino(s));
    const r=dom?{src,rk:'',w:120,h:240}:resAttr(src,'card');
    return `<div class="c img${dom?' dom-back':''} ${cls}" ${at}><img class="ci" src="${r.src}"${r.rk?` data-rk="${r.rk}"`:''} alt="" width="${r.w}" height="${r.h}" draggable="false"></div>`
  }
  return `<div class="c back ${cls}" ${at}></div>`
}
const card=(raw,col,cls='',at='',side='L',mode=null,extra='')=>{
  const c=face(raw,side),w=c[0]==='W',r=resAttr(cardSrc(raw,side,mode),'card');
  const wCol=w&&col&&COL[col]?col:'';
  const wcCls=wCol?`wc-${wCol}`:'';
  const badge=wCol?`<span class="wcol ${wCol}">${COL[wCol]}</span>`:'';
  const prio=cls&&cls.includes('hero-c')?' fetchpriority="high"':'';
  return `<div class="c img ${wcCls} ${cls}" ${at}><img class="ci" src="${r.src}"${r.rk?` data-rk="${r.rk}"`:''} alt="" width="${r.w}" height="${r.h}" draggable="false"${prio}>${badge}${extra}</div>`
};

const IG='card_plus_ingame_assets/svg';
const TBG='card_plus_table_backgrounds/svg';
const CA='card_plus_complete_assets/svg';
const AVATARS=[
  ['avatar_cat_lavender','Kucing'],['avatar_fox_teal','Rubah'],['avatar_panda_mint','Panda'],['avatar_shiba_sunny','Shiba'],
  ['avatar_bunny_berry','Kelinci'],['avatar_frog_lime','Katak'],['avatar_bear_choco','Beruang'],['avatar_penguin_ice','Penguin'],
  ['avatar_owl_indigo','Burung Hantu'],['avatar_chick_peach','Anak Ayam'],['avatar_spade_crimson','Sekop'],['avatar_heart_rose','Hati'],
  ['avatar_diamond_cyan','Wajik'],['avatar_clover_emerald','Semanggi'],['avatar_crown_royal','Mahkota'],['avatar_star_cobalt','Bintang'],
  ['avatar_robot_sky','Robot'],['avatar_ghost_violet','Hantu'],['avatar_alien_neon','Alien'],['avatar_joker_party','Jester']
];
const caIc=(p,cls='caic')=>`<img class="${cls}" src="${CA}/${p}.svg" alt="" draggable="false">`;
const rankBadge=r=>r>=1&&r<=3?`<img class="rkmed" src="${CA}/stats_badges/rank_${r}_${r===1?'gold':r===2?'silver':'bronze'}.svg" alt="#${r}" draggable="false">`:`<b>${r}</b>`;
function hashStr(s){let h=0;const t=String(s||'');for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return Math.abs(h)}
function avatarIdOf(p){
  if(!GFX.av)return '';
  const id=(p&&(p.uid||p.id))||'';
  if(id&&id===pid){
    const pref=st.get('avatar');
    if(pref==='initial')return '';
    if(pref&&AVATARS.some(a=>a[0]===pref))return pref;
  }
  const key=id||(p&&p.name)||'?';
  return AVATARS[hashStr(key)%AVATARS.length][0]
}
const EMOTES=[['laugh','Haha'],['shock','Kaget'],['cool','Keren'],['angry_cute','Kesal'],['sweat','Gawat'],['gg','GG!'],['fire','Panas!'],['heart','Mantap']];
const tableBgId=(mode,side='L')=>mode==='express'?'table_express_cobalt':mode==='mercy'?'table_no_mercy_arena':mode==='flip'?(side==='D'?'table_flip_dark':'table_cardplus_royal'):mode==='allwild'?'table_cardplus_royal':'table_classic_emerald';
const tableBgSrc=(id,port=innerHeight>innerWidth)=>`${TBG}/${port?`portrait/${id}_portrait`:`landscape/${id}`}.svg`;
const tableBgHTML=(mode,side='L')=>{
  const id=tableBgId(mode,side),tm=(GFX_TIERS[GFX.q]||GFX_TIERS.high).tbl;
  if(tm==='flat')return '';
  if(tm==='tile')return `<div class="felt-tile" data-id="${id}" style="background-image:url(${TBG}/seamless_tile/${id}_tile.svg)"></div>`;
  return `<img class="felt-img" data-id="${id}" src="${tableBgSrc(id)}" alt="" draggable="false">`
};
const orbitSvgSrc=s=>{const th=isFlip(s)&&(s.side||'L')==='D'?'neon':isMercy(s)?'fire':'gold';return `${IG}/arrows/arrow_orbit_${(s&&s.dir===-1)?'ccw':'cw'}_${th}.svg`};
function showSeatEmote(uid,id){
  if(!GFX.act||!EMOTES.some(x=>x[0]===id))return;
  const now=Date.now();
  if(uid!==pid&&lastEmoBy[uid]&&now-lastEmoBy[uid]<900)return;
  lastEmoBy[uid]=now;
  const host=document.querySelector(`.sx[data-u="${uid}"] .sav`)||document.querySelector(`.pcd[data-u="${uid}"]`);
  if(!host)return;
  host.querySelectorAll('.emofly').forEach(x=>x.remove());
  const im=document.createElement('img');
  im.className='emofly';im.src=`${IG}/emotes/emote_${id}.svg`;im.alt='';im.draggable=false;
  host.appendChild(im);setTimeout(()=>im.remove(),2350)
}
const preloadedModes=new Set();
function preloadDeck(mode){
  const m=MODE_DIR[mode]?mode:'classic',tier=GFX_TIERS[GFX.q]||GFX_TIERS.high,pk=m+':'+GFX.q;
  if(preloadedModes.has(pk))return;
  if(!unoMod||!unoMod.engine)return;
  preloadedModes.add(pk);
  const cardUrls=new Set(),extraUrls=new Set(),eng=unoMod.engine;
  if(m!=='flip')cardUrls.add(MODE_DIR[m]+'/back.svg');
  const deck=m==='express'?eng.mkExpressDeck():m==='flip'?eng.mkFlipDeck():m==='mercy'?eng.mkMercyDeck():m==='allwild'?eng.mkAllWildDeck():eng.mkDeck();
  for(const raw of deck){cardUrls.add(cardSrc(raw,'L',m));if(m==='flip')cardUrls.add(cardSrc(raw,'D',m))}
  const addTbl=id=>{
    if(tier.tbl==='full'){extraUrls.add(`${TBG}/landscape/${id}.svg`);extraUrls.add(`${TBG}/portrait/${id}_portrait.svg`)}
    else if(tier.tbl==='tile'){extraUrls.add(`${TBG}/seamless_tile/${id}_tile.svg`)}
  };
  addTbl(tableBgId(m,'L'));if(m==='flip')addTbl(tableBgId(m,'D'));
  ['hud_overlays/banner_victory.svg','hud_overlays/banner_defeat.svg','hud_overlays/banner_mercy_out.svg','color_indicators/wild_wheel_light.svg','color_indicators/wild_wheel_dark.svg','color_indicators/color_roulette_wheel.svg'].forEach(p=>extraUrls.add(`${IG}/${p}`));
  if(GFX.act){
    ['table_zones/slot_draw_pile.svg','table_zones/slot_discard_pile.svg','table_zones/turn_timer_ring.svg','table_zones/turn_pointer_arrow.svg','table_zones/mercy_danger_badge.svg','action_fx/fx_skip.svg','action_fx/fx_skip_everyone.svg','action_fx/fx_reverse.svg','action_fx/fx_draw_burst.svg','action_fx/fx_flip.svg','action_fx/fx_discard_all.svg','arrows/arrow_reverse_burst.svg','arrows/arrow_pass_circle.svg','arrows/arrow_swap_hands.svg'].forEach(p=>extraUrls.add(`${IG}/${p}`));
    EMOTES.forEach(([id])=>extraUrls.add(`${IG}/emotes/emote_${id}.svg`))
  }
  const cList=[...cardUrls],eList=[...extraUrls];
  let ci=0,ei=0;
  const sched=fn=>typeof requestIdleCallback==='function'?requestIdleCallback(fn,{timeout:900}):setTimeout(fn,48);
  const step=()=>{
    let budget=8;
    while(budget>0&&ci<cList.length){
      const u=cList[ci++];
      if(tier.cw>0)rasterizeUrl(u,tier.cw,tier.ch,tier.q,`${GFX.q}:card:${u}`);
      else{const im=new Image();im.decoding='async';im.src=u}
      budget--
    }
    while(budget>0&&ei<eList.length){const im=new Image();im.decoding='async';im.src=eList[ei++];budget--}
    if(ci<cList.length||ei<eList.length)sched(step)
  };
  sched(step)
}

/* ===== Turn Timer ===== */
let turnInt=0;
let turnState={key:'',seq:-1,deadline:0,pausedMs:0,lastSec:-1,warned:false,autoFired:false,busy:false};
function stopTurnTimer(){if(turnInt){clearInterval(turnInt);turnInt=0}turnState={key:'',seq:-1,deadline:0,pausedMs:0,lastSec:-1,warned:false,autoFired:false,busy:false}}
function turnKeyOf(s){if(!s||s.status!=='playing')return '';const a=activeActor(s);return `${room}|${s.tSeq||0}|${s.turn}|${a?a.id:''}|${s.drew?1:0}|${s.needCol?1:0}|${s.roul?1:0}`}
function turnRemainingMs(){if(!turnState.key)return TURN_LIMIT_MS;if(turnState.pausedMs>0&&(dealState>0||zt))return turnState.pausedMs;return Math.max(0,turnState.deadline-Date.now())}
function resumeTurnTimerIfReady(){if(turnState.key&&turnState.pausedMs>0&&dealState===0&&!zt){turnState.deadline=Date.now()+turnState.pausedMs;turnState.pausedMs=0;updateTurnTimerUI()}}
function syncTurnTimer(prev,cur){
  if(!room||!cur||cur.status!=='playing'){stopTurnTimer();return}
  const k=turnKeyOf(cur);
  if(k!==turnState.key){
    let rem=TURN_LIMIT_MS;
    const isFreshLive=prev&&prev.status==='playing',isRoundStart=prev&&prev.status!=='playing';
    if(!isFreshLive&&!isRoundStart&&cur.tAt>0){const el=Date.now()-cur.tAt;if(el>=0&&el<TURN_LIMIT_MS+10000)rem=Math.max(0,TURN_LIMIT_MS-el)}
    const pauseNow=(dealState>0||!!zt)&&rem>0;
    turnState={key:k,seq:cur.tSeq||0,deadline:Date.now()+rem,pausedMs:pauseNow?rem:0,lastSec:-1,warned:false,autoFired:false,busy:false}
  }
  if(!turnInt)turnInt=setInterval(tickTurnTimer,200)
}
async function runAutoTimeout(code,expectedSeq){
  if(isSolo()){actOpt(s=>autoTimeoutMove(s,expectedSeq));if(turnState.seq===expectedSeq)turnState.busy=false;return}
  if(!code||!db)return;
  try{
    await runTransaction(db,async t=>{
      const ref=doc(db,'rooms',code),sn=await t.get(ref);
      if(!sn.exists())return;
      const s=sn.data();
      if(autoTimeoutMove(s,expectedSeq))t.set(ref,s)
    })
  }catch{setTimeout(()=>{if(turnState.seq===expectedSeq){turnState.autoFired=false;turnState.busy=false}},1500)}
  finally{if(turnState.seq===expectedSeq)turnState.busy=false}
}
let timerUiSig='';
function updateTurnTimerUI(force=false){
  if(!room||!S||S.status!=='playing'){timerUiSig='';return}
  const remMs=turnRemainingMs(),sec=Math.ceil(remMs/1000),pct=Math.max(0,Math.min(100,remMs/TURN_LIMIT_MS*100));
  const actor=activeActor(S),isMe=!!(actor&&actor.id===pid),warn=sec<=TURN_WARN_SEC;
  const bar=$('#tbarf');if(bar){bar.style.width=pct.toFixed(1)+'%';bar.classList.toggle('warn',warn)}
  const sig=`${sec}|${warn?1:0}|${isMe?1:0}|${descMode}`;
  if(!force&&sig===timerUiSig)return;
  timerUiSig=sig;
  const pill=$('#ttimer');
  if(pill){const txt=sec+'d',sp=pill.querySelector('span');if(sp)sp.textContent=txt;else pill.textContent=txt;pill.classList.toggle('warn',warn);pill.classList.toggle('mine',isMe)}
  const seatCd=$('#tseat');if(seatCd){seatCd.textContent=sec+'s';seatCd.classList.toggle('warn',warn)}
  document.querySelectorAll('[data-tcd]').forEach(el=>{el.textContent=sec+'d';el.classList.toggle('warn',warn)});
  const activeSeat=$('.sx.t');if(activeSeat)activeSeat.classList.toggle('twarn',warn);
  const meBox=$('.me');if(meBox)meBox.classList.toggle('twarn',isMe&&warn);
  const warnEl=$('#twarn');
  if(warnEl){
    if(isMe&&warn&&sec>0){warnEl.hidden=false;warnEl.textContent=descMode==='short'?`Sisa ${sec} detik!`:`Peringatan! Sisa ${sec} detik, segera keluarkan kartu!`}
    else{warnEl.hidden=true;warnEl.textContent=''}
  }
}
function tickTurnTimer(){
  if(!room||!S||S.status!=='playing'){stopTurnTimer();return}
  if(dealState>0||zt){
    if(!turnState.pausedMs)turnState.pausedMs=Math.max(1000,turnState.deadline-Date.now());
    turnState.deadline=Date.now()+turnState.pausedMs;updateTurnTimerUI();return
  }
  if(turnState.pausedMs>0){turnState.deadline=Date.now()+turnState.pausedMs;turnState.pausedMs=0}
  const overMs=Date.now()-turnState.deadline,remMs=Math.max(0,-overMs),sec=Math.ceil(remMs/1000);
  updateTurnTimerUI();
  const actor=activeActor(S),isMe=!!(actor&&actor.id===pid);
  if(sec!==turnState.lastSec){
    turnState.lastSec=sec;
    if(sec<=TURN_WARN_SEC&&sec>0){
      if(isMe){
        if(!turnState.warned){turnState.warned=true;toast(`Peringatan! Sisa ${sec} detik, segera keluarkan kartu!`,'err');try{if(navigator.vibrate)navigator.vibrate([90,45,90])}catch{}}
        sfx('urgent')
      }else sfx('tick',{volume:.35})
    }
  }
  if(overMs>=0&&actor&&!turnState.autoFired&&!turnState.busy){
    const meP=S.players.find(p=>p.id===pid);
    const delay=isMe?0:(S.host===pid?2000:(meP&&isAlive(meP)?3800:Infinity));
    if(overMs>=delay){
      turnState.autoFired=true;turnState.busy=true;
      if(isMe&&(pick!==null||swapPick!==null||selCards.length)){pick=null;swapPick=null;selCards=[]}
      runAutoTimeout(room,turnState.seq)
    }
  }
}

/* ===== Firebase Room Engine & Optimistic Sync ===== */
let lastServerS=null,optChain=Promise.resolve(),optInFlight=0,optPending=false,optExpectedSeq=0,optExpectedStatus='',optEpoch=0,roomCreateP=null,roomCreateCode=null;
const bgLeaveMap=new Map();
async function waitRoomReady(code=room){if(roomCreateP&&code&&roomCreateCode===code)return await roomCreateP;return true}
function trackBgLeave(code,p){if(!code||!p)return p;bgLeaveMap.set(code,p);p.finally(()=>{if(bgLeaveMap.get(code)===p)bgLeaveMap.delete(code)});return p}
function bgCloseRoom(code){return trackBgLeave(code,(async()=>{const created=await waitRoomReady(code);if(!created)return true;const ok=await delRoom(code);if(!ok)toast('Gagal menutup room di server, periksa rules Firestore','err');return ok})())}
function bgLeaveRoom(code,uid=pid){
  return trackBgLeave(code,(async()=>{
    try{
      if(!(await waitRoomReady(code)))return true;
      await runTransaction(db,async t=>{
        const ref=doc(db,'rooms',code),sn=await t.get(ref);if(!sn.exists())return;
        const s=sn.data();if(removeP(s,uid)!==false)t.set(ref,s)
      });return true
    }catch{return false}
  })())
}
const cloneState=s=>!s?null:(typeof structuredClone==='function'?structuredClone(s):JSON.parse(JSON.stringify(s)));
function didContinueTurn(a,b){
  if(!a||!b||a.status!=='playing'||b.status!=='playing')return false;
  if(a.players.length!==b.players.length||a.turn!==b.turn)return false;
  if((a.needCol&&!b.needCol)||(a.roul&&!b.roul)||(!a.drew&&b.drew))return false;
  const ap=a.players[a.turn],bp=b.players[b.turn];
  const played=b.discard.length!==a.discard.length||top(b)!==top(a)||(ap&&bp&&bp.hand.length<ap.hand.length);
  return played||(a.drew&&!b.drew)
}
function sameGameView(a,b){
  if(!a||!b)return false;
  if(gameOfState(a)!==gameOfState(b))return false;
  if(isDomino(a)){
    if(a.status!==b.status||(a.tSeq||0)!==(b.tSeq||0)||a.turn!==b.turn||a.mode!==b.mode||!!a.locked!==!!b.locked||a.leftEnd!==b.leftEnd||a.rightEnd!==b.rightEnd||(a.round||1)!==(b.round||1)||!!a.matchOver!==!!b.matchOver||(a.passStreak||0)!==(b.passStreak||0))return false;
    if((a.board&&a.board.length)!==(b.board&&b.board.length)||(a.boneyard&&a.boneyard.length)!==(b.boneyard&&b.boneyard.length))return false;
    if(!a.players||!b.players||a.players.length!==b.players.length)return false;
    for(let i=0;i<a.players.length;i++){
      const pa=a.players[i],pb=b.players[i];
      if(pa.id!==pb.id||pa.hand.length!==pb.hand.length||pa.rank!==pb.rank||!!pa.w!==!!pb.w)return false;
      if(pa.id===pid){for(let j=0;j<pa.hand.length;j++)if(pa.hand[j]!==pb.hand[j])return false}
    }
    return true
  }
  if(isPoker(a)){
    if(a.mode!==b.mode||a.status!==b.status||(a.tSeq||0)!==(b.tSeq||0)||a.turn!==b.turn||!!a.locked!==!!b.locked||(a.round||1)!==(b.round||1))return false;
    if(a.mode==='cangkulan'){
      if(a.phase!==b.phase||a.activeSuit!==b.activeSuit||a.currentTurnPlayerId!==b.currentTurnPlayerId||(a.drawsThisTurn||0)!==(b.drawsThisTurn||0)||(a.lastDrawnCard||'')!==(b.lastDrawnCard||''))return false;
      if(((a.stockPile&&a.stockPile.length)||0)!==((b.stockPile&&b.stockPile.length)||0)||((a.discardPile&&a.discardPile.length)||0)!==((b.discardPile&&b.discardPile.length)||0)||((a.tableTrick&&a.tableTrick.length)||0)!==((b.tableTrick&&b.tableTrick.length)||0))return false;
      if(JSON.stringify(a.config||a.cangkulanConfig||{})!==JSON.stringify(b.config||b.cangkulanConfig||{}))return false;
      if(!a.players||!b.players||a.players.length!==b.players.length)return false;
      for(let i=0;i<a.players.length;i++){
        const pa=a.players[i],pb=b.players[i];
        if(pa.id!==pb.id||pa.hand.length!==pb.hand.length||pa.rank!==pb.rank||!!pa.w!==!!pb.w||pa.status!==pb.status||pa.finishOrder!==pb.finishOrder)return false;
        if(pa.id===pid){for(let j=0;j<pa.hand.length;j++)if(pa.hand[j]!==pb.hand[j])return false}
      }
      return true
    }
    if(a.dir!==b.dir||(a.passCount||0)!==(b.passCount||0)||!!a.must3D!==!!b.must3D||(a.mustCard||'3D')!==(b.mustCard||'3D')||((a.reserve&&a.reserve.length)||0)!==((b.reserve&&b.reserve.length)||0))return false;
    if(JSON.stringify(a.pokerRules||{})!==JSON.stringify(b.pokerRules||{}))return false;
    const atc=a.table&&a.table.cards?a.table.cards.join(','):'',btc=b.table&&b.table.cards?b.table.cards.join(','):'';
    if(atc!==btc)return false;
    if(!a.players||!b.players||a.players.length!==b.players.length)return false;
    for(let i=0;i<a.players.length;i++){
      const pa=a.players[i],pb=b.players[i];
      if(pa.id!==pb.id||pa.hand.length!==pb.hand.length||pa.rank!==pb.rank||!!pa.w!==!!pb.w)return false;
      if(pa.id===pid){for(let j=0;j<pa.hand.length;j++)if(pa.hand[j]!==pb.hand[j])return false}
    }
    return true
  }
  if(a.status!==b.status||(a.tSeq||0)!==(b.tSeq||0)||a.turn!==b.turn||a.dir!==b.dir||a.color!==b.color||(a.side||'L')!==(b.side||'L')||!!a.drew!==!!b.drew||(a.stk||0)!==(b.stk||0)||(a.extra||0)!==(b.extra||0)||!!a.roul!==!!b.roul||!!a.needCol!==!!b.needCol||a.mode!==b.mode||(a.rules||'standard')!==(b.rules||'standard')||!!a.locked!==!!b.locked)return false;
  if((a.discard&&a.discard.length)!==(b.discard&&b.discard.length)||top(a)!==top(b))return false;
  if(!a.players||!b.players||a.players.length!==b.players.length)return false;
  for(let i=0;i<a.players.length;i++){
    const pa=a.players[i],pb=b.players[i];
    if(pa.id!==pb.id||pa.hand.length!==pb.hand.length||pa.rank!==pb.rank||!!pa.elim!==!!pb.elim||!!pa.w!==!!pb.w)return false;
    if(pa.id===pid){for(let j=0;j<pa.hand.length;j++)if(pa.hand[j]!==pb.hand[j])return false}
  }
  return true
}
function isRoomStateReady(srv){
  const g=gameOfState(srv),playing=srv.status!=='lobby';
  if(g==='domino')return !!(domMod&&(!playing||domMod.fx));
  if(g==='poker'){
    if(!pokerMod)return false;
    if(srv.mode==='cangkulan')return !!(pokerMod.cangkulan&&(!playing||(pokerMod.cangkulanUi&&pokerMod.fx)));
    return !!(pokerMod.engine&&(!playing||(pokerMod.capsaUi&&pokerMod.fx)))
  }
  return !!(unoMod&&unoMod.ui&&(!playing||unoMod.fx))
}
async function ensureRoomStateReady(srv){
  const g=gameOfState(srv),playing=srv.status!=='lobby',solo=!!srv.solo;
  if(g==='domino'){await ensureGameMod('domino');if(playing)await ensureDominoPlay();if(solo)await domMod.loadBot(APP_VER);return}
  if(g==='poker'){await ensurePokerReady(srv.mode||'capsa',{solo,play:playing});return}
  if(playing)await ensureUnoPlay();else await ensureUnoUi();
  if(solo)await loadSingleplayer()
}

let turnAnim=null;
function applyRoomState(prev,next,{optimistic=false,skipFx=false}={}){
  S=next;
  if(S.status!=='playing'){dealState=0;clearSwapAnim()}
  else{
    const lg=gameOfState(S),lm=S.mode||(lg==='domino'?'gaple':lg==='poker'?'capsa':'classic');
    st.set('cardplus_last_played',lg);st.set('cardplus_last_mode',lm)
  }
  if(isDomino(S)){
    if(domMod)domMod.ui.preloadDominoAssets(domMod.ui.getDomTileTheme(st));
    if(S.status!=='playing'||(prev&&((prev.tSeq||0)!==(S.tSeq||0)||prev.turn!==S.turn)))domSelIdx=null
  }else if(isPoker(S)){
    if(S.status!=='playing'||(prev&&((prev.tSeq||0)!==(S.tSeq||0)||prev.turn!==S.turn))){pokerSel=[];pokerHintIdx=0}
  }else{
    preloadDeck(S.mode||'classic');
    if(S.status!=='playing'||S.needCol||S.roul||(prev&&((prev.tSeq||0)!==(S.tSeq||0)||prev.turn!==S.turn))){pick=null;swapPick=null;selCards=[];cancelCardDrag()}
  }
  turnAnim=!skipFx&&!isDomino(S)&&!isPoker(S)&&prev&&S&&prev.status==='playing'&&S.status==='playing'
    ?(prev.turn!==S.turn?{mode:'change',fromId:prev.players[prev.turn]&&prev.players[prev.turn].id,toId:S.players[S.turn]&&S.players[S.turn].id}
      :didContinueTurn(prev,S)?{mode:'spin',fromId:null,toId:S.players[S.turn]&&S.players[S.turn].id}:null)
    :null;
  const willSwap=!skipFx&&!isDomino(S)&&!isPoker(S)&&prev&&S&&prev.status==='playing'&&S.status==='playing'&&!!(S.lastSwap&&Array.isArray(S.lastSwap.moves)&&S.lastSwap.moves.length&&SWAP_CFG.on);
  if(willSwap&&unoMod&&unoMod.fx){
    unoMod.fx.setSwapHold(turnAnim)
  }else if(hasSwapHoldRing()&&prev&&S&&prev.turn!==S.turn){
    clearSwapAnim()
  }
  if(!optimistic){try{recordGame(S)}catch(e){console.error(e)}}
  try{
    render();
    if(!skipFx)fx(prev,S);
    if(hasSwapHoldRing()&&!hasActiveSwap())flushDeferredRing()
  }catch(e){
    if(hasSwapHoldRing()&&!hasActiveSwap())flushDeferredRing();
    console.error(e)
  }
  syncTurnTimer(prev,S);
  updateTurnTimerUI(true);
  turnAnim=null;
  if(S&&S.solo&&S.status==='playing'){
    const r=ensureBotRunner();if(r)r.schedule()
  }else{
    if(spRunner)spRunner.stop();
    if(domBotRunner)domBotRunner.stop();
    if(pokerBotRunner)pokerBotRunner.stop()
  }
}
function soloAct(fn){
  if(!S||!S.solo)return Promise.resolve(false);
  const prev=S,opt=cloneState(S);
  let res;
  try{res=fn(opt)}catch(e){toast(typeof e==='string'?e:'Gagal: '+(e.code||e.message));sfx('err');return Promise.resolve(false)}
  if(res===false)return Promise.resolve(false);
  applyRoomState(prev,opt,{optimistic:false,skipFx:false});
  return Promise.resolve(true)
}
async function act(fn,code=room){
  if(isSolo())return soloAct(fn);
  if(!(await waitRoomReady(code)))return false;
  try{
    await runTransaction(db,async t=>{
      const ref=doc(db,'rooms',code),sn=await t.get(ref);
      if(!sn.exists())throw'Room tidak ditemukan';
      const s=sn.data();if(fn(s)!==false)t.set(ref,s)
    });return true
  }catch(e){toast(typeof e==='string'?e:'Gagal: '+(e.code||e.message));sfx('err');return false}
}
function actOpt(fn,code=room){
  if(isSolo())return soloAct(fn);
  if(!S||!code||code!==room)return act(fn,code);
  const prev=S,opt=cloneState(S);
  let res;
  try{res=fn(opt)}catch(e){toast(typeof e==='string'?e:'Gagal: '+(e.code||e.message));sfx('err');return Promise.resolve(false)}
  if(res===false)return Promise.resolve(false);
  const myEpoch=optEpoch;
  optInFlight++;optPending=true;optExpectedSeq=opt.tSeq||0;optExpectedStatus=opt.status||'';
  applyRoomState(prev,opt,{optimistic:true,skipFx:false});
  const run=()=>new Promise(resolve=>{
    if(myEpoch!==optEpoch||room!==code){optInFlight=Math.max(0,optInFlight-1);resolve(false);return}
    act(fn,code).then(ok=>{
      optInFlight=Math.max(0,optInFlight-1);
      if(!ok&&room===code){
        optEpoch++;optPending=false;optExpectedSeq=0;optExpectedStatus='';
        if(lastServerS&&S!==lastServerS){const bad=S;applyRoomState(bad,cloneState(lastServerS),{optimistic:false,skipFx:true})}
      }else if(ok&&optInFlight===0&&room===code){
        if(!optPending){optExpectedSeq=0;optExpectedStatus=''}
        else if(lastServerS&&sameGameView(S,lastServerS)){
          S=cloneState(lastServerS);optPending=false;optExpectedSeq=0;optExpectedStatus='';
          try{recordGame(S)}catch(e){console.error(e)}
        }
      }
      resolve(ok)
    })
  });
  optChain=optChain.then(run,run);
  return optChain
}
const delRoom=async c=>{
  try{const q=await getDocs(collection(db,'rooms',c,'chat'));await Promise.all(q.docs.map(d=>deleteDoc(doc(db,'rooms',c,'chat',d.id))))}catch{}
  try{await deleteDoc(doc(db,'rooms',c));return true}catch{return false}
};
function attachRoomSub(code){
  unsub&&unsub();
  unsub=onSnapshot(doc(db,'rooms',code),sn=>{
    const prev=S;
    if(!sn.exists()){const l=leaving;detach();if(!l)toast('Room ditutup oleh host');return}
    const srv=sn.data();
    lastServerS=cloneState(srv);
    if(!isRoomStateReady(srv)){
      ensureRoomStateReady(srv).then(()=>{if(room===code&&lastServerS)applyRoomState(S,cloneState(lastServerS),{optimistic:false,skipFx:true})}).catch(e=>{toast('Gagal memuat modul game: '+(e&&e.message||e),'err')});
      return
    }
    if(!srv.players.some(p=>p.id===pid)){const l=leaving;detach();if(!l)toast('Kamu tidak lagi berada di room');return}
    if(!rcUn)listenRoomChat(code);
    if(optInFlight>0&&S&&srv.players.length===S.players.length&&((srv.status==='playing'&&((S.status==='playing'&&(srv.tSeq||0)<optExpectedSeq)||(S.status==='finished'&&(srv.tSeq||0)<=optExpectedSeq)))||(srv.status==='lobby'&&((S.status==='lobby'&&optExpectedStatus==='lobby'&&!sameGameView(S,srv))||(S.status==='playing'&&optExpectedStatus==='playing')))||(srv.status==='finished'&&S.status==='lobby'&&optExpectedStatus==='lobby'))){
      try{recordGame(srv)}catch(e){console.error(e)}
      return
    }
    if(optPending&&S&&sameGameView(S,srv)){
      S=srv;optPending=false;if(optInFlight===0){optExpectedSeq=0;optExpectedStatus=''}
      try{recordGame(S)}catch(e){console.error(e)}
      return
    }
    const sameSeqReconcile=!!(optPending&&S&&(srv.tSeq||0)===optExpectedSeq&&srv.status===optExpectedStatus);
    optPending=false;
    if(optInFlight===0||!S||(srv.tSeq||0)>optExpectedSeq||srv.status!==optExpectedStatus){optExpectedSeq=0;optExpectedStatus=''}
    applyRoomState(prev,srv,{optimistic:false,skipFx:sameSeqReconcile})
  },e=>{detach();toast('Firestore error: '+e.code)})
}
function enter(code,initialState=null,{deferSub=false}={}){
  room=code;if(!deferSub)st.set('room',code);
  unsub&&unsub();unsub=null;
  lastServerS=null;optInFlight=0;optPending=false;optExpectedSeq=0;optExpectedStatus='';optEpoch++;optChain=Promise.resolve();
  if(initialState){
    const init=cloneState(initialState);
    optPending=true;optExpectedSeq=init.tSeq||0;optExpectedStatus=init.status||'';
    applyRoomState(null,init,{optimistic:true,skipFx:true})
  }
  if(!deferSub)attachRoomSub(code)
}
function detach(){
  if(spRunner)spRunner.stop();if(domBotRunner)domBotRunner.stop();if(pokerBotRunner)pokerBotRunner.stop();
  if(domMod&&domMod.fx&&domMod.fx.cancelDominoDealAnim)domMod.fx.cancelDominoDealAnim();
  if(domMod&&domMod.ui&&domMod.ui.resetDominoViewState)domMod.ui.resetDominoViewState();
  if(pokerMod&&pokerMod.shared){
    pokerMod.shared.cancelPokerDealAnim();
    pokerMod.shared.resetPokerViewState(pokerMod.fx&&pokerMod.fx.cleanupCapsaFX)
  }
  if(unoMod&&unoMod.ui)unoMod.ui.resetUnoViewState();
  domSelIdx=null;pokerSel=[];pokerHintIdx=0;cangkulDrawLock=false;
  clearSwapAnim();syncClimax(null);stopTurnTimer();clearDrawTimers();dealState=0;voiceLeave();
  unsub&&unsub();unsub=null;rcUn&&rcUn();rcUn=null;rcMsgs=[];rcUnread=0;
  if(PN().firstChild){stopSubPnl();PN().innerHTML='';rcOpen=false;curTab='main'}
  leaving=false;room=null;S=null;lastServerS=null;optInFlight=0;optPending=false;optExpectedSeq=0;optExpectedStatus='';optEpoch++;optChain=Promise.resolve();
  document.querySelectorAll('.throw-fly').forEach(x=>x.remove());
  pick=null;swapPick=null;selCards=[];lastRect=null;turnAnim=null;st.set('room',null);render()
}
const myName=()=>{if(!pid){toast('Menghubungkan ke server…');return null}if(!ME){toast('Lengkapi profil dulu');return null}return ME.name};

/* ===== Mode & Rules Pickers (Delegated to Lazy Game UI Modules) ===== */
async function openModePicker(forLobby=false,savedPw='',savedOpener=null,forSolo=false){
  if(!forLobby&&!forSolo&&!myName())return;
  if(forSolo&&!ME){toast('Lengkapi profil dulu');return}
  if(forLobby&&(!S||S.host!==pid||S.status!=='lobby'))return;
  const gId=forLobby?gameOfState(S):activeGame;
  if(gId==='domino'){
    try{
      const dm=await ensureGameMod('domino');
      dm.ui.openDominoModePicker({
        forLobby,forSolo:forSolo||(forLobby&&isSolo()),savedPw,opener:savedOpener||document.activeElement,S,ic,esc,
        onConfirm:({mode,domRules,pw})=>{
          if(forLobby)A.setDominoMode(mode,domRules);
          else if(forSolo)A.createDominoSolo(mode,domRules);
          else A.createDominoMulti(mode,pw,domRules)
        }
      })
    }catch(e){toast('Gagal memuat Domino: '+(e&&e.message||e),'err');sfx('err')}
    return
  }
  if(gId==='poker'){
    try{
      const pm=await ensureGameMod('poker');
      pm.shared.openPokerModePicker({
        forLobby,forSolo:forSolo||(forLobby&&isSolo()),savedPw,opener:savedOpener||document.activeElement,S,ic,esc,
        onConfirm:({mode,pokerRules,cangkulanConfig,pw})=>{
          if(forLobby)A.setPokerMode(mode,pokerRules,cangkulanConfig);
          else if(forSolo)A.createPokerSolo(mode,pokerRules,cangkulanConfig);
          else A.createPokerMulti(mode,pw,pokerRules,cangkulanConfig)
        }
      })
    }catch(e){toast('Gagal memuat Kartu Poker: '+(e&&e.message||e),'err');sfx('err')}
    return
  }
  try{
    const um=await ensureUnoUi();
    um.ui.openUnoModePicker({
      forLobby,savedPw,savedOpener,forSolo,S,isSolo:isSolo(),getGameMeta,IG,ic,esc,
      onPickMode:(m,opts)=>openRulesPicker(m,opts)
    })
  }catch(e){toast('Gagal memuat Card+ UNO: '+(e&&e.message||e),'err');sfx('err')}
}
async function openRulesPicker(mode='classic',{forLobby=false,forSolo=false,pw='',opener=null,fromBadge=false}={}){
  if(!forLobby&&!forSolo&&!myName())return;
  if(forSolo&&!ME){toast('Lengkapi profil dulu');return}
  if(forLobby&&(!S||S.host!==pid||S.status!=='lobby'))return;
  try{
    const um=await ensureUnoUi();
    um.ui.openUnoRulesPicker({
      mode,forLobby,forSolo,pw,opener,fromBadge,S,modeName,ic,esc,
      onBack:(fl,p,op,fs)=>openModePicker(fl,p,op,fs),
      onChoose:({mode:m,safeRules,curMode,curRules})=>{
        if(forLobby){if(m!==curMode||safeRules!==curRules)A.setMode(m,safeRules)}
        else if(forSolo)A.createSolo(m,safeRules);
        else A.createMode(m,pw,safeRules)
      }
    })
  }catch(e){toast('Gagal memuat aturan UNO: '+(e&&e.message||e),'err');sfx('err')}
}
function askRoomPassword(code,expectedHash){
  return new Promise(res=>{
    const d=$('#dlg');if(d.firstChild){res(false);return}
    const opener=document.activeElement;
    const kd=e=>{if(e.key==='Escape')done(false)};
    const done=v=>{document.removeEventListener('keydown',kd);d.innerHTML='';if(opener&&opener.isConnected&&opener.focus)opener.focus();res(v)};
    d.innerHTML=`<div class="dov" role="dialog" aria-modal="true" aria-labelledby="pwt"><div class="dbox" id="pwboxd">
      <div class="dic">${ic('lock')}</div>
      <h3 id="pwt">Room ${esc(code)} Terkunci</h3>
      <p>Masukkan password untuk bergabung ke room ini.</p>
      <div class="pwrow" style="margin-top:12px"><input id="jpw" type="password" maxlength="20" placeholder="Password room" autocomplete="off"><button type="button" class="ib pwvis" id="jpwv" aria-label="Tampilkan password" title="Tampilkan password">${ic('eye')}</button></div>
      <div id="pwerr" style="color:var(--R);font-size:13px;font-weight:700;margin-top:8px;min-height:18px"></div>
      <div class="drow"><button id="pwno">Batal</button><button id="pwok" class="p">Masuk</button></div>
    </div></div>`;
    const inp=d.querySelector('#jpw'),vis=d.querySelector('#jpwv'),err=d.querySelector('#pwerr'),box=d.querySelector('#pwboxd');
    vis.onclick=()=>{const show=inp.type==='password';inp.type=show?'text':'password';vis.innerHTML=ic(show?'eye-off':'eye')};
    const submit=()=>{
      const val=(inp.value||'').trim();
      if(!val){err.textContent='Password wajib diisi';sfx('err');inp.focus();return}
      if(hashRoomPw(code,val)!==expectedHash){err.textContent='Password room salah, coba lagi';sfx('err');box.classList.remove('dg');void box.offsetWidth;box.classList.add('dg');inp.select();inp.focus();return}
      done(true)
    };
    d.querySelector('#pwno').onclick=()=>done(false);d.querySelector('#pwok').onclick=submit;
    inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submit()}};
    d.querySelector('.dov').onclick=e=>{if(e.target.classList.contains('dov'))done(false)};
    document.addEventListener('keydown',kd);inp.focus()
  })
}
async function joinCode(code,opts={}){
  const name=myName();if(!name)return false;
  code=(code||'').trim().toUpperCase();
  if(code.length!==4){toast('Kode room terdiri dari 4 huruf');return false}
  if(room===code){toast('Kamu sudah berada di room ini');return true}
  if(room&&S&&!S.solo&&S.host===pid){toast('Tutup room saat ini dulu sebelum pindah ke room lain');return false}
  const pendingBg=bgLeaveMap.get(code);if(pendingBg)await pendingBg;
  let snap;
  try{snap=await getDoc(doc(db,'rooms',code))}
  catch(e){toast('Gagal memeriksa room: '+(e.code||e.message));sfx('err');return false}
  if(!snap.exists()){toast('Room tidak ditemukan');sfx('err');return false}
  const rData=snap.data(),roomGame=gameOfState(rData);
  try{await ensureRoomStateReady(rData)}catch(e){toast('Gagal memuat modul game '+roomGame+': '+(e&&e.message||e),'err');sfx('err');return false}
  const alreadyIn=Array.isArray(rData.pids)&&rData.pids.includes(pid);
  const maxP=maxPlayersOf(rData.mode,roomGame);
  if(!alreadyIn&&rData.players&&rData.players.length>=maxP){toast(`Room penuh (maks. ${maxP} pemain)`);sfx('err');return false}
  const invToken=(opts&&opts.inv)||'',linkBypass=!!(invToken&&rData.inv&&invToken===rData.inv);
  let pwVerified=alreadyIn||!rData.locked||linkBypass;
  if(!pwVerified){pwVerified=await askRoomPassword(code,rData.pwHash||'');if(!pwVerified)return false}
  if(room){if(S&&S.solo)detach();else{leaving=true;await act(s=>removeP(s,pid));detach()}}
  let joinedState=null;
  const done=await act(s=>{
    if(s.pids.includes(pid)){joinedState=cloneState(s);return false}
    if(s.locked&&!(invToken&&s.inv&&invToken===s.inv)&&!pwVerified)throw'Room memerlukan password';
    const mp=maxPlayersOf(s.mode,gameOfState(s));
    if(s.players.length>=mp)throw`Room penuh (maks. ${mp} pemain)`;
    const np={id:pid,name,hand:[],c:ME.color,w:s.status==='lobby'?0:1};
    if(isDomino(s))np.team=s.players.length%2;
    s.players.push(np);s.pids.push(pid);joinedState=cloneState(s)
  },code);
  if(done){
    pastedInv=null;enter(code,joinedState);
    if(opts&&opts.fromLink&&rData.locked&&linkBypass)toast('Berhasil gabung lewat link (tanpa password)','ok');
    return true
  }
  return false
}

/* ===== Lazy Context Builders for Feature Modules ===== */
const fbBag=()=>({db,doc,setDoc,onSnapshot,runTransaction,deleteDoc,getDoc,getDocs,collection,query,orderBy,limit,increment,addDoc});
const lbCtx=()=>({
  getPid:()=>pid,getME:()=>ME,setME:v=>{ME=v},getAU:()=>AU,getRoom:()=>room,
  getPcol:()=>pcol,setPcol:v=>{pcol=v},getLbGameFilter:()=>lbGameFilter,setLbGameFilter:v=>{lbGameFilter=v},
  isGuest,panel,getLB,getFriends,urow,rankBadge,emptyBox,loadBox,errMsg,
  titleOfLv,avatar,avatarIdOf,caIc,ic,esc,C,st,UNRE,AVATARS,COLORS,CA,bump,render,fb:fbBag
});
const socialCtx=()=>({
  getPid:()=>pid,getME:()=>ME,getRoom:()=>room,getState:()=>S,getInbox:()=>inbox,getNB:()=>NB,
  getSocialTab:()=>socialTab,setSocialTab:v=>{socialTab=v},
  getChatWith:()=>chatWith,setChatWith:v=>{chatWith=v},
  setChatUn:fn=>{chatUn=fn},stopChatUn:()=>{if(chatUn){chatUn();chatUn=null}},
  setStUn:fn=>{stUn=fn},stopSubPnl,
  getRcMsgs:()=>rcMsgs,setRcOpen:v=>{rcOpen=v},resetRcUnread:()=>{rcUnread=0;updRc()},
  getInviteQueue:()=>inviteQueue,isInviteShowing:()=>inviteShowing,setInviteShowing:v=>{inviteShowing=v},
  isGuest,isHouseRules,modeName,modeRuleLabel,panel,closePanel:()=>A.close(),PN,
  getFriends,findUser,delInbox,syncInboxCount:()=>{NB=Object.keys(inbox).length;updBadge()},
  syncChatCdUI,checkDmCd,startDmCd,waitRoomReady,joinCode,openUserProfile,
  urow,avatar,caIc,ic,esc,emptyBox,loadBox,errMsg,toast,sfx,C,EMOTES,IG,fb:fbBag
});
const settingsCtx=()=>({
  THEMES:themesMod?themesMod.THEMES:[],THEME,GFX,GFX_TIERS,
  LOAD_MODES,LOAD_MODE_ORDER,loadMode,loadModeStatusText,
  INTRO_META,introStyle,follow,DESC_MODES,DESC_ORDER,descMode,
  SWAP_CFG,SWAP_STYLES,SWAP_STYLE_ORDER,PASS_STYLES,PASS_STYLE_ORDER,SWAP_SPEEDS,SWAP_SPEED_ORDER,
  DOM_THROW_CFG,DOM_THROW_STYLES,DOM_THROW_ORDER,
  mute,SM,BGM,BGM_TRACKS,bgmPref,osOn,APP_VER,st,ic,esc,panel,toast
});
const swapFxDeps=()=>({pid,GFX,SWAP_CFG,SWAP_SPEEDS,mute,SM,BGM,isMercy,followOn:follow(),backSrc,tableBgSrc,toast,onFlushRing:flushDeferredRing});

async function openLB(tab='all',gf=lbGameFilter){try{const m=await ensureLB();return m.openLB(lbCtx(),tab,gf)}catch(e){toast('Gagal memuat Peringkat: '+(e&&e.message||e),'err')}}
async function openUserProfile(uid){try{const m=await ensureLB();return m.openUserProfile(lbCtx(),uid)}catch(e){toast('Gagal memuat profil: '+(e&&e.message||e),'err')}}
async function openProfile(){try{const m=await ensureLB();return m.openProfile(lbCtx())}catch(e){toast('Gagal memuat Profil: '+(e&&e.message||e),'err')}}
async function openSocial(sub=socialTab||'fr'){try{const m=await ensureSocial();return m.openSocial(socialCtx(),sub)}catch(e){toast('Gagal memuat Sosial: '+(e&&e.message||e),'err')}}
const openFriends=()=>openSocial('fr');
async function openChat(uid){try{const m=await ensureSocial();return m.openChat(socialCtx(),uid)}catch(e){toast('Gagal memuat Chat: '+(e&&e.message||e),'err')}}
async function openRoomChat(){try{const m=await ensureSocial();return m.openRoomChat(socialCtx())}catch(e){toast('Gagal memuat Chat Room: '+(e&&e.message||e),'err')}}
async function openInviteModal(){try{const m=await ensureSocial();return m.openInviteModal(socialCtx())}catch(e){toast('Gagal memuat Undangan: '+(e&&e.message||e),'err')}}
async function openSettings(){
  try{
    const [sm,tm]=await Promise.all([ensureSettings(),ensureThemes()]);
    tm.warmThemes();
    sm.openSettings(settingsCtx())
  }catch(e){toast('Gagal memuat Pengaturan: '+(e&&e.message||e),'err')}
}
async function openGameCatalog(){
  try{
    const sm=await ensureSettings();
    sm.openGameCatalog({activeGame,setGame:g=>A.setGame(g),ic,esc,bindScrollFades})
  }catch(e){toast('Gagal memuat Katalog: '+(e&&e.message||e),'err')}
}
async function openGameMenu(){
  if(!room||!S||S.status==='lobby')return;
  try{
    const sm=await ensureSettings();
    sm.openGameMenu({room,S,pid,domMod,pokerMod,DOM_THROW_CFG,DESC_MODES,DESC_ORDER,descMode,isDomino,isPoker,isCangkulan,isHouseRules,isExpress,isFlip,isMercy,isAllWild,modeName,st,ic,esc,panel})
  }catch(e){toast('Gagal memuat Menu: '+(e&&e.message||e),'err')}
}
async function openIntroPicker(){
  try{
    const sm=await ensureSplash();
    sm.openIntroPicker({activeGame,getIntroStyle:()=>introStyle,setIntro:id=>A.setIntro(id),ic,esc,toast,bindScrollFades})
  }catch(e){toast('Gagal memuat Intro Picker: '+(e&&e.message||e),'err')}
}
async function previewIntroFullscreen(id){
  try{
    const sm=await ensureSplash();
    sm.previewIntroFullscreen(id,{activeGame,introStyle,toast})
  }catch(e){toast('Gagal memuat pratinjau: '+(e&&e.message||e),'err')}
}
async function runSwapPreview(kind='swap'){
  try{
    const um=await ensureUnoPlay();
    um.fx.runSwapPreview(kind,swapFxDeps())
  }catch(e){toast('Gagal memuat pratinjau tukar kartu: '+(e&&e.message||e),'err')}
}
async function runDomThrowPreview(styleOverride=null){
  try{
    const sm=await ensureSettings();
    sm.runDomThrowPreview({DOM_THROW_CFG,DOM_THROW_STYLES,st,toast},styleOverride)
  }catch(e){toast('Gagal memuat pratinjau domino: '+(e&&e.message||e),'err')}
}

/* ===== Global Action Surface (window.A) ===== */
const A=window.A={
  setGame(g){
    const ng=normalizeGameId(g);
    if(ng===activeGame)return;
    activeGame=ng;st.set('cardplus_game',ng);
    if(loadMode==='lazy')scheduleLazyPreload(ng);
    sfx('select');renderNow()
  },
  openCatalog:openGameCatalog,
  singleplayer(){openModePicker(false,'',null,true)},
  create(){openModePicker(false)},
  pickMode(){openModePicker(true,'',null,isSolo())},
  pickRules(){if(S&&S.host===pid&&S.status==='lobby'){if(isDomino(S)||isPoker(S))openModePicker(true,'',null,isSolo());else openRulesPicker(S.mode||'classic',{forLobby:true,forSolo:isSolo(),fromBadge:true})}},
  async createSolo(mode='classic',rules='standard'){
    if(!ME){toast('Lengkapi profil dulu');return false}
    try{
      const [um,SP]=await Promise.all([ensureUnoUi(),loadSingleplayer()]);
      unoMod=um;
      if(!pid)pid='solo_me';
      const diff=SP.loadSoloDiff(st);
      const init=SP.createSingleplayerRoom({hostId:pid,hostName:ME.name,hostColor:ME.color||'#2f6fdb',mode,rules,botCount:3,diff,maxPlayersOf});
      init.game='uno';
      ensureBotRunner();
      enter('SOLO',init,{deferSub:true});
      toast('Mode Singleplayer siap · atur jumlah bot lalu mulai!','ok');
      return true
    }catch(e){toast('Gagal memuat Singleplayer: '+(e&&e.message||e),'err');sfx('err');return false}
  },
  async createDominoSolo(mode='gaple',domRules=null){
    if(!ME){toast('Lengkapi profil dulu');return false}
    try{
      const dm=await ensureGameMod('domino');
      await dm.loadBot(APP_VER);
      if(!pid)pid='solo_me';
      const diff=dm.bot.loadSoloDiff(st);
      const init=dm.bot.createDominoSoloRoom({hostId:pid,hostName:ME.name,hostColor:ME.color||'#2f6fdb',mode,domRules,botCount:3,diff});
      ensureBotRunner();
      enter('SOLO',init,{deferSub:true});
      toast('Domino Singleplayer siap · atur bot lalu mulai!','ok');
      return true
    }catch(e){toast('Gagal memuat Domino Singleplayer: '+(e&&e.message||e),'err');sfx('err');return false}
  },
  async createDominoMulti(mode='gaple',pw='',domRules=null){
    const name=myName();if(!name)return false;
    try{
      const dm=await ensureGameMod('domino');
      const code=Array.from({length:4},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.random()*24|0]).join('');
      const cleanPw=String(pw||'').trim().slice(0,20),locked=cleanPw.length>0,inv=mkInvToken();
      const base=dm.engine.createDominoRoom({hostId:pid,hostName:name,hostColor:ME.color,mode,domRules,locked,pwHash:locked?hashRoomPw(code,cleanPw):'',inv,solo:false});
      enter(code,base,{deferSub:true});
      const myEpoch=optEpoch;
      toast(locked?'Room Domino berpassword dibuat · bagikan link agar teman langsung masuk':'Room Domino Gaple dibuat!','ok');
      roomCreateCode=code;
      const p=setDoc(doc(db,'rooms',code),base).then(()=>{
        if(roomCreateP===p){roomCreateP=null;roomCreateCode=null}
        if(room!==code||myEpoch!==optEpoch||leaving)return true;
        st.set('room',code);attachRoomSub(code);return true
      }).catch(e=>{
        if(roomCreateP===p){roomCreateP=null;roomCreateCode=null}
        if(room===code&&myEpoch===optEpoch){detach();toast('Gagal membuat room: '+(e.code||e.message));sfx('err')}
        return false
      });
      roomCreateP=p;return await p
    }catch(e){toast('Gagal membuat room Domino: '+(e&&e.message||e),'err');sfx('err');return false}
  },
  async setDominoMode(mode,domRules){
    if(!domMod)return;
    if(S&&S.solo&&!domMod.bot)await domMod.loadBot(APP_VER);
    const ok=await actOpt(s=>{
      if(s.host!==pid||s.status!=='lobby'||!isDomino(s))throw'Hanya host di lobi yang bisa mengganti mode';
      s.mode=mode;s.domRules=domMod.engine.normalizeDomRules(domRules);
      if(s.solo&&domMod.bot)domMod.bot.syncBotsForMode(s,mode);
      domMod.engine.assignTeams(s);
      s.scores={};s.teamScores=[0,0];s.round=1;s.prevWinnerId=null;s.matchOver=false
    });
    if(ok)toast('Diubah ke '+modeRuleLabel(mode,'standard','domino',domRules),'ok')
  },
  async createPokerSolo(mode='capsa',pokerRules=null,cangkulanConfig=null){
    if(!ME){toast('Lengkapi profil dulu');return false}
    try{
      const pm=await ensurePokerReady(mode,{solo:true,play:false});
      if(!pid)pid='solo_me';
      const diff=pm.bot.loadSoloDiff(st);
      const init=pm.bot.createPokerSoloRoom({hostId:pid,hostName:ME.name,hostColor:ME.color||'#2f6fdb',mode,pokerRules,cangkulanConfig,diff,engineMod:pm.engine,cangkulanMod:pm.cangkulan});
      ensureBotRunner();
      enter('SOLO',init,{deferSub:true});
      toast(mode==='cangkulan'?'Cangkulan Singleplayer siap · atur 2–6 pemain lalu mulai!':'Capsa Banting Singleplayer siap · atur 2–4 pemain lalu mulai!','ok');
      return true
    }catch(e){toast('Gagal memuat Poker Singleplayer: '+(e&&e.message||e),'err');sfx('err');return false}
  },
  async createPokerMulti(mode='capsa',pw='',pokerRules=null,cangkulanConfig=null){
    const name=myName();if(!name)return false;
    try{
      const pm=await ensurePokerReady(mode,{solo:false,play:false});
      const code=Array.from({length:4},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.random()*24|0]).join('');
      const cleanPw=String(pw||'').trim().slice(0,20),locked=cleanPw.length>0,inv=mkInvToken();
      const base=mode==='cangkulan'
        ?pm.cangkulan.createCangkulanRoom({hostId:pid,hostName:name,hostColor:ME.color,cangkulanConfig,locked,pwHash:locked?hashRoomPw(code,cleanPw):'',inv,solo:false})
        :pm.engine.createPokerRoom({hostId:pid,hostName:name,hostColor:ME.color,mode,pokerRules,locked,pwHash:locked?hashRoomPw(code,cleanPw):'',inv,solo:false});
      enter(code,base,{deferSub:true});
      const myEpoch=optEpoch;
      toast(locked?'Room Poker berpassword dibuat · bagikan link agar teman langsung masuk':(mode==='cangkulan'?'Room Cangkulan dibuat!':'Room Capsa Banting dibuat!'),'ok');
      roomCreateCode=code;
      const p=setDoc(doc(db,'rooms',code),base).then(()=>{
        if(roomCreateP===p){roomCreateP=null;roomCreateCode=null}
        if(room!==code||myEpoch!==optEpoch||leaving)return true;
        st.set('room',code);attachRoomSub(code);return true
      }).catch(e=>{
        if(roomCreateP===p){roomCreateP=null;roomCreateCode=null}
        if(room===code&&myEpoch===optEpoch){detach();toast('Gagal membuat room: '+(e.code||e.message));sfx('err')}
        return false
      });
      roomCreateP=p;return await p
    }catch(e){toast('Gagal membuat room Poker: '+(e&&e.message||e),'err');sfx('err');return false}
  },
  async setPokerMode(mode,pokerRules,cangkulanConfig=null){
    if(!S||!isPoker(S))return;
    await ensurePokerReady(mode,{solo:!!S.solo,play:false});
    if(!pokerMod)return;
    let trimmed=0;
    const ok=await actOpt(s=>{
      if(s.host!==pid||s.status!=='lobby'||!isPoker(s))throw'Hanya host di lobi yang bisa mengganti mode';
      const maxP=maxPlayersOf(mode,'poker');
      if(s.solo&&pokerMod.bot&&pokerMod.bot.trimBotsForPokerMode)trimmed=pokerMod.bot.trimBotsForPokerMode(s,mode);
      else if(s.players.length>maxP)throw`${modeName(mode,'poker')} maksimal ${maxP} pemain`;
      const pr=pokerMod.shared.normalizePokerRules(pokerRules||s.pokerRules);
      const ckCfg=pokerMod.shared.normalizeCangkulanConfig(cangkulanConfig||s.config||s.cangkulanConfig,Math.max(2,s.players.length));
      s.mode=mode;s.pokerRules=pr;s.dir=mode==='cangkulan'?1:pr.dir;
      s.config=ckCfg;s.cangkulanConfig=ckCfg;
      s.scores={};s.round=1;s.roundPts=0;s.penalties={};s.table=null;s.history=[];s.reserve=[];s.passCount=0;s.passedIds=[];s.must3D=false;s.mustCard='3D';
      s.phase='WAITING';s.stockPile=[];s.discardPile=[];s.tableTrick=[];s.activeSuit=null;s.trickLeaderId=null;s.currentTurnPlayerId=null;s.actedPlayerIdsInTrick=[];s.drawsThisTurn=0;s.lastDrawnCard=null;s.stagnantTakeStreak=0;s.prevWinnerId=null;s.lastTrickSummary=null;s.lastAction=null;s.lastMove=null;s.lastFx=null;s.winner=null;
      s.turnOrder=s.players.map(p=>p.id);
      s.players.forEach(p=>{p.hand=[];p.status='ACTIVE';p.finishOrder=null;p.rank=0;p.w=0;p.l=0})
    });
    if(ok)toast(trimmed>0?`Diubah ke ${modeRuleLabel(mode,'standard','poker')} (${trimmed} bot dikurangi agar pas maks. ${maxPlayersOf(mode,'poker')} pemain)`:'Diubah ke '+modeRuleLabel(mode,'standard','poker'),'ok')
  },
  addBot(){
    if(!isSolo()||!S||S.status!=='lobby')return;
    let err='';
    if(isDomino(S)){if(!domMod||!domMod.bot)return;actOpt(s=>{const r=domMod.bot.addBotToState(s);if(!r.ok){err=r.reason;return false}});if(err){toast(err);sfx('err')}return}
    if(isPoker(S)){if(!pokerMod||!pokerMod.bot)return;actOpt(s=>{const r=pokerMod.bot.addBotToState(s);if(!r.ok){err=r.reason;return false}});if(err){toast(err);sfx('err')}return}
    if(!spMod)return;
    actOpt(s=>{const r=spMod.addBotToState(s,maxPlayersOf);if(!r.ok){err=r.reason;return false}});
    if(err){toast(err);sfx('err')}
  },
  removeBot(botId=null){
    if(!isSolo()||!S||S.status!=='lobby')return;
    let err='';
    if(isDomino(S)){if(!domMod||!domMod.bot)return;actOpt(s=>{const r=domMod.bot.removeBotFromState(s,botId);if(!r.ok){err=r.reason;return false}});if(err){toast(err);sfx('err')}return}
    if(isPoker(S)){if(!pokerMod||!pokerMod.bot)return;actOpt(s=>{const r=pokerMod.bot.removeBotFromState(s,botId);if(!r.ok){err=r.reason;return false}});if(err){toast(err);sfx('err')}return}
    if(!spMod)return;
    actOpt(s=>{const r=spMod.removeBotFromState(s,botId);if(!r.ok){err=r.reason;return false}});
    if(err){toast(err);sfx('err')}
  },
  fillBots(){
    if(!isSolo()||!spMod||!S||S.status!=='lobby'||isDomino(S)||isPoker(S))return;
    let added=0;
    actOpt(s=>{added=spMod.fillBotsToMax(s,maxPlayersOf);if(!added)return false});
    if(added>0)toast(`Ditambahkan ${added} bot · siap main ${S.players.length}/${maxPlayersOf(S.mode)} pemain!`,'ok');
    else toast('Jumlah bot sudah maksimal')
  },
  setSoloDiff(diff){
    if(!isSolo()||!S)return;
    if(isDomino(S)){if(!domMod||!domMod.bot||!domMod.bot.BOT_DIFFS[diff])return;domMod.bot.saveSoloDiff(diff,st);actOpt(s=>{s.diff=diff});return}
    if(isPoker(S)){if(!pokerMod||!pokerMod.bot||!pokerMod.bot.BOT_DIFFS[diff])return;pokerMod.bot.saveSoloDiff(diff,st);actOpt(s=>{s.diff=diff});return}
    if(!spMod||!spMod.BOT_DIFFS[diff])return;
    spMod.saveSoloDiff(diff,st);actOpt(s=>{s.diff=diff})
  },
  async createMode(mode='classic',pw='',rules='standard'){
    const name=myName();if(!name)return false;
    try{await ensureUnoUi()}catch(e){toast('Gagal memuat modul UNO: '+(e&&e.message||e),'err');sfx('err');return false}
    const code=Array.from({length:4},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.random()*24|0]).join('');
    const cleanPw=String(pw||'').trim().slice(0,20),locked=cleanPw.length>0,inv=mkInvToken();
    const safeRules=mode==='allwild'?'standard':(rules==='house'?'house':'standard');
    const base={game:'uno',host:pid,status:'lobby',mode,rules:safeRules,side:'L',pids:[pid],players:[{id:pid,name,hand:[],c:ME.color}],draw:[],discard:[],turn:0,dir:1,color:'R',drew:false,pend:null,needCol:false,stk:0,stkMin:0,roul:null,elimSeq:0,extra:0,lastMulti:null,scores:{},round:1,roundPts:0,log:'',winner:null,locked,pwHash:locked?hashRoomPw(code,cleanPw):'',inv,tSeq:0,tAt:0};
    enter(code,base,{deferSub:true});
    const myEpoch=optEpoch;
    if(locked)toast('Room berpassword dibuat · bagikan link agar teman langsung masuk','ok');
    else if(safeRules==='house')toast('Room dibuat dengan aturan House Rules','ok');
    roomCreateCode=code;
    const p=setDoc(doc(db,'rooms',code),base).then(()=>{
      if(roomCreateP===p){roomCreateP=null;roomCreateCode=null}
      if(room!==code||myEpoch!==optEpoch||leaving)return true;
      st.set('room',code);attachRoomSub(code);return true
    }).catch(e=>{
      if(roomCreateP===p){roomCreateP=null;roomCreateCode=null}
      if(room===code&&myEpoch===optEpoch){detach();toast('Gagal membuat room: '+(e.code||e.message));sfx('err')}
      return false
    });
    roomCreateP=p;return p
  },
  roomPassModal(){
    if(!room||!S||S.host!==pid||S.status!=='lobby')return;
    const d=$('#dlg');if(d.firstChild)return;
    const opener=document.activeElement,hasLock=!!S.locked;
    const kd=e=>{if(e.key==='Escape')close()};
    const close=()=>{document.removeEventListener('keydown',kd);d.innerHTML='';if(opener&&opener.isConnected&&opener.focus)opener.focus()};
    d.innerHTML=`<div class="dov" role="dialog" aria-modal="true" aria-labelledby="rpwt"><div class="dbox">
      <div class="dic">${ic(hasLock?'lock':'lock-plus-outline')}</div>
      <h3 id="rpwt">${hasLock?'Atur Password Room':'Pasang Password Room'}</h3>
      <p>${hasLock?'Ubah atau hapus password untuk room ini. Link undangan tetap bisa masuk tanpa password.':'Pemain yang masuk manual lewat kode harus mengisi password. Link undangan tetap langsung masuk.'}</p>
      <div class="pwrow" style="margin-top:12px"><input id="epw" type="password" maxlength="20" placeholder="${hasLock?'Password baru':'Masukkan password room'}" autocomplete="new-password"><button type="button" class="ib pwvis" id="epwv" aria-label="Tampilkan password" title="Tampilkan password">${ic('eye')}</button></div>
      <div id="epwerr" style="color:var(--R);font-size:13px;font-weight:700;margin-top:6px;min-height:18px"></div>
      <div class="drow">${hasLock?'<button id="epwrm" class="r">Hapus</button>':'<button id="epwno">Batal</button>'}<button id="epwok" class="p">Simpan</button></div>
      ${hasLock?'<button id="epwno" style="margin-top:8px">Batal</button>':''}
    </div></div>`;
    const inp=d.querySelector('#epw'),vis=d.querySelector('#epwv'),err=d.querySelector('#epwerr');
    vis.onclick=()=>{const show=inp.type==='password';inp.type=show?'text':'password';vis.innerHTML=ic(show?'eye-off':'eye')};
    const save=async()=>{
      const val=(inp.value||'').trim().slice(0,20);
      if(!val){err.textContent='Masukkan password terlebih dahulu';sfx('err');inp.focus();return}
      const codeNow=room;close();
      const ok=await act(s=>{if(s.host!==pid||s.status!=='lobby')throw'Hanya host di lobi yang bisa mengatur password';s.locked=true;s.pwHash=hashRoomPw(codeNow,val);if(!s.inv)s.inv=mkInvToken()});
      if(ok)toast('Password room disimpan','ok')
    };
    const rm=d.querySelector('#epwrm');
    if(rm)rm.onclick=async()=>{close();const ok=await act(s=>{if(s.host!==pid||s.status!=='lobby')throw'Hanya host di lobi';s.locked=false;s.pwHash=''});if(ok)toast('Password room dihapus','ok')};
    d.querySelector('#epwno').onclick=close;d.querySelector('#epwok').onclick=save;
    inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();save()}};
    d.querySelector('.dov').onclick=e=>{if(e.target.classList.contains('dov'))close()};
    document.addEventListener('keydown',kd);inp.focus()
  },
  async setMode(mode,rules='standard'){
    const safeRules=mode==='allwild'?'standard':(rules==='house'?'house':'standard');
    let trimmed=0;
    const ok=await actOpt(s=>{
      if(s.host!==pid||s.status!=='lobby')throw'Hanya host di lobi yang bisa mengganti mode';
      if(s.solo&&spMod)trimmed=spMod.trimBotsForMode(s,mode,maxPlayersOf);
      else if(mode==='express'&&s.players.length>4)throw'Mode Express maksimal 4 pemain';
      s.mode=mode;s.rules=safeRules;s.side='L';s.stk=0;s.stkMin=0;s.roul=null;s.extra=0;s.lastMulti=null;s.lastSwap=null;s.scores={};s.round=1
    });
    if(ok)toast(trimmed>0?`Diubah ke ${modeRuleLabel(mode,safeRules)} (${trimmed} bot dikurangi agar pas maks. ${maxPlayersOf(mode)} pemain)`:'Diubah ke '+modeRuleLabel(mode,safeRules),'ok')
  },
  async join(b){
    const btn=b||$('#jbtn');if(btn&&btn.disabled)return false;
    const el=$('#code'),raw=el?el.value:'';
    const parsed=parseRoomInput(raw),old=btn?btn.innerHTML:'';
    if(btn){btn.disabled=true;btn.innerHTML=ic('loading mdi-spin')+' Masuk…'}
    try{
      if(!parsed)return await joinCode(raw);
      const inv=parsed.inv||(pastedInv&&pastedInv.code===parsed.code?pastedInv.inv:'');
      return await joinCode(parsed.code,{inv,fromLink:!!inv})
    }finally{if(btn&&btn.isConnected){btn.disabled=false;btn.innerHTML=old}}
  },
  codeInput(el){
    if(!el)return;
    const raw=el.value||'';
    if(/https?:\/\/|[?&](room|join)=/i.test(raw)){
      const p=parseRoomInput(raw);
      if(p){el.value=p.code;pastedInv=p.inv?{code:p.code,inv:p.inv}:null;toast(p.inv?'Link room '+p.code+' terdeteksi (tanpa password)':'Kode '+p.code+' terdeteksi','ok');return}
    }
    const clean=raw.replace(/[^A-Za-z]/g,'').toUpperCase().slice(0,4);
    if(el.value!==clean)el.value=clean;
    if(pastedInv&&pastedInv.code!==clean)pastedInv=null
  },
  async start(b){
    if(b&&b.disabled)return false;
    if(!S||S.host!==pid||S.players.length<2)return false;
    if(isPoker(S)&&(S.players.length<2||S.players.length>maxPlayersOf(S.mode,'poker'))){const mp=maxPlayersOf(S.mode,'poker');toast(`${modeName(S.mode,'poker')} membutuhkan 2 sampai ${mp} pemain`,'err');sfx('err');return false}
    if(b)b.disabled=true;
    try{
      if(isDomino(S))await ensureDominoPlay();
      else if(isPoker(S))await ensurePokerReady(S.mode||'capsa',{solo:!!S.solo,play:true});
      else await ensureUnoPlay();
    }catch(e){
      if(b&&b.isConnected)b.disabled=false;
      toast('Gagal memuat meja permainan: '+(e&&e.message||e),'err');sfx('err');return false
    }
    const seed=(Math.random()*0xFFFFFFFF)>>>0;
    if(!isDomino(S)&&!isPoker(S))sfx('shuffle');
    const ok=await actOpt(s=>deal(s,false,seed));
    if(!ok&&b&&b.isConnected)b.disabled=false;
    return ok
  },
  async nextRound(b){
    if(b&&b.disabled)return false;
    if(!S||S.host!==pid)return false;
    if(b)b.disabled=true;
    try{
      if(isDomino(S))await ensureDominoPlay();
      else if(isPoker(S))await ensurePokerReady(S.mode||'capsa',{solo:!!S.solo,play:true});
      else await ensureUnoPlay();
    }catch(e){
      if(b&&b.isConnected)b.disabled=false;
      toast('Gagal memuat ronde berikutnya: '+(e&&e.message||e),'err');return false
    }
    const seed=(Math.random()*0xFFFFFFFF)>>>0;
    if(!isDomino(S)&&!isPoker(S))sfx('shuffle');
    const ok=await actOpt(s=>deal(s,true,seed));
    if(!ok&&b&&b.isConnected)b.disabled=false;
    return ok
  },
  async leave(){
    const code=room,stNow=S;
    if(!code||!stNow)return detach();
    const isHost=stNow.host===pid,inGame=stNow.status==='playing';
    if(stNow.solo){
      if(inGame&&!(await askConfirm({title:'Keluar dari Singleplayer?',text:'Permainan melawan Bot saat ini akan dihentikan dan kamu kembali ke Beranda.',ok:'Ya, keluar',icon:'logout',danger:true})))return;
      if(room!==code)return;detach();return
    }
    if(isHost){
      if(!(await askConfirm({title:'Yakin ingin menutup room?',text:'Semua pemain akan otomatis keluar dan riwayat chat room ini dihapus. Permainan yang sedang berjalan akan berakhir.',ok:'Ya, tutup',icon:'alert',danger:true})))return;
      if(room!==code)return;leaving=true;detach();bgCloseRoom(code);return
    }
    if(!(await askConfirm({title:'Yakin ingin keluar?',text:inGame?'Permainan sedang berlangsung. Jika keluar sekarang, kamu akan langsung meninggalkan room ini.':'Kamu akan keluar dari room '+code+' dan kembali ke Beranda.',ok:'Ya, keluar',icon:'logout',danger:inGame})))return;
    if(room!==code)return;leaving=true;detach();bgLeaveRoom(code,pid)
  },
  tap(i,ev){
    if(isSwapLocked())return;
    if(ev&&ev.type==='click'&&isTapSuppressed())return;
    if(!S||S.needCol||S.roul)return;
    lastRect=ev?(ev.dragRect||(ev.currentTarget&&ev.currentTarget.getBoundingClientRect())):null;
    const p=S.players[S.turn],raw=p&&p.hand[i],fc=raw?face(raw,S.side||'L'):'';
    if(!p||p.id!==pid||!raw){sfx('err');return}
    if(isHouseRules(S)){
      if(ev&&ev.fromDrag&&selCards.length>0&&selCards.includes(i)){A.playStack(ev.dragRect);return}
      if(!ev||!ev.fromDrag){
        if(selCards.length>0){
          if(selCards.includes(i)){
            const next=selCards.filter(x=>x!==i);
            if(!next.length){selCards=[];sfx('tick');render();return}
            if(ok(S,p.hand[next[0]],p.hand)){selCards=next;sfx('tick');render();return}
            selCards=[];sfx('tick');toast('Pilihan direset: kartu paling bawah harus cocok dengan meja');render();return
          }
          if(canStackOn(S,p.hand[selCards[0]],raw)){selCards.push(i);sfx('select');render();return}
          sfx('err');toast('Pilih kartu dengan angka atau jenis aksi yang sama (bukan Wild)');return
        }
        if(!ok(S,raw,p.hand)){sfx('err');return}
        if(isStackableFace(fc)&&hasStackMate(S,p.hand,i)){selCards=[i];sfx('select');render();return}
      }else if(!ok(S,raw,p.hand)){sfx('err');return}
    }else if(!ok(S,raw,p.hand)){sfx('err');return}
    if(isAllWild(S)){
      const others=S.players.filter(q=>isAlive(q)&&q.id!==pid);
      if(fc==='WG'){if(others.length>1){sfx('select');swapPick={idx:i,type:fc};render();return}actOpt(s=>play(s,i,'W',others[0]&&others[0].id));return}
      if(fc==='WX'&&p.hand.length>1){if(others.length>1){sfx('select');swapPick={idx:i,type:fc};render();return}actOpt(s=>play(s,i,'W',others[0]&&others[0].id));return}
      actOpt(s=>play(s,i,'W'));return
    }
    if(fc==='WQ'){actOpt(s=>play(s,i,'W'));return}
    if(fc[0]==='W'){sfx('wild');pick=i;render();return}
    if(isMercy(S)&&fc.slice(1)==='7'&&p.hand.length>1){
      const others=S.players.filter(q=>isAlive(q)&&q.id!==pid);
      if(others.length>1){sfx('select');swapPick={idx:i,type:'M7'};render();return}
      actOpt(s=>play(s,i,null,others[0]&&others[0].id));return
    }
    actOpt(s=>play(s,i))
  },
  playStack(dragRect=null){
    if(isSwapLocked())return;
    if(!S||S.status!=='playing'||S.needCol||S.roul||!selCards.length)return;
    const p=S.players[S.turn];if(!p||p.id!==pid)return;
    const idxs=[...selCards],topRaw=p.hand[idxs[idxs.length-1]],topFc=topRaw?face(topRaw,S.side||'L'):'';
    if(!topFc)return;
    lastRect=dragRect||rect(`.hand [data-i="${idxs[idxs.length-1]}"]`);
    if(isMercy(S)&&topFc[0]!=='W'&&cardValOf(topFc)==='7'&&p.hand.length>idxs.length){
      const others=S.players.filter(q=>isAlive(q)&&q.id!==pid);
      if(others.length>1){sfx('select');swapPick={idxs,type:'M7'};render();return}
      selCards=[];actOpt(s=>playMulti(s,idxs,null,others[0]&&others[0].id));return
    }
    selCards=[];actOpt(s=>playMulti(s,idxs))
  },
  clearStack(){if(!selCards.length)return;selCards=[];sfx('tick');render()},
  swapWith(uid){
    if(isSwapLocked())return;
    const sp=swapPick;swapPick=null;selCards=[];if(!sp){render();return}
    const idxs=sp.idxs?sp.idxs:[sp.idx];
    lastRect=lastRect||rect(`.hand [data-i="${idxs[idxs.length-1]}"]`);
    actOpt(s=>playMulti(s,idxs,isAllWild(s)?'W':null,uid))
  },
  col(c){
    sfx('wild_col');
    if(S&&S.roul&&S.roul.to===pid){const fn=s=>resolveRoulette(s,c);if(S.draw&&S.draw.length>=6)actOpt(fn);else act(fn);return}
    if(S&&S.needCol&&S.players[S.turn].id===pid){actOpt(s=>{if(!s.needCol||s.players[s.turn].id!==pid)throw'Tidak perlu pilih warna';s.color=c;s.needCol=false;s.log=s.players[s.turn].name+' memilih warna '+COL[c];touchTurn(s)});return}
    const i=pick;pick=null;lastRect=lastRect||rect(`.hand [data-i="${i}"]`);actOpt(s=>play(s,i,c))
  },
  cancel(){pick=null;swapPick=null;selCards=[];lastRect=null;render()},
  draw(){
    if(isSwapLocked())return;
    selCards=[];
    const need=S&&isMercy(S)&&(S.stk||0)>0?S.stk:1;
    if(S&&S.draw&&S.draw.length>=need)return actOpt(drawCard);
    return act(drawCard)
  },
  pass(){if(isSwapLocked())return;sfx('tick');return actOpt(s=>{const p=s.players[s.turn];if(!s.drew||!p||p.id!==pid)throw'Tidak bisa melewati';s.lastMulti=null;s.lastSwap=null;const kept=advWithExtra(s);s.log=kept?p.name+' melewati (masih ada giliran ekstra!)':p.name+' melewati giliran';touchTurn(s)})},
  again:()=>actOpt(s=>{
    if(s.host!==pid)throw'Hanya host';
    s.status='lobby';s.ms=null;s.scores={};s.round=1;s.tSeq=0;s.tAt=0;
    if(isDomino(s)){
      s.board=[];s.boneyard=[];s.leftEnd=null;s.rightEnd=null;s.anchorIdx=0;s.mustTile=null;s.passStreak=0;s.teamScores=[0,0];s.roundPts=0;s.roundBonus='';s.endReason='';s.balakMati=[];s.prevWinnerId=null;s.matchOver=false;s.lastMove=null;s.lastFx=null;
      s.players.forEach(p=>{p.hand=[];p.w=0;p.rank=0;p.l=0});
      if(domMod)domMod.engine.assignTeams(s);
      return
    }
    if(isPoker(s)){
      s.table=null;s.history=[];s.reserve=[];s.passCount=0;s.passedIds=[];s.must3D=false;s.mustCard='3D';s.roundPts=0;s.penalties={};s.lastMove=null;s.lastFx=null;s.winner=null;
      s.phase='WAITING';s.stockPile=[];s.discardPile=[];s.tableTrick=[];s.activeSuit=null;s.trickLeaderId=null;s.currentTurnPlayerId=null;s.actedPlayerIdsInTrick=[];s.drawsThisTurn=0;s.lastDrawnCard=null;s.stagnantTakeStreak=0;s.prevWinnerId=null;s.lastTrickSummary=null;s.lastAction=null;
      s.turnOrder=s.players.map(p=>p.id);
      s.players.forEach(p=>{p.hand=[];p.w=0;p.rank=0;p.l=0;p.status='ACTIVE';p.finishOrder=null});
      return
    }
    s.pend=null;s.needCol=false;s.roul=null;s.stk=0;s.stkMin=0;s.extra=0;s.lastMulti=null;s.lastSwap=null;
    s.players.forEach(p=>{p.hand=[];p.w=0;p.rank=0;p.l=0;p.elim=false;p.elimOrd=0;delete p.ec})
  }),
  domTap(idx,btnEl){
    if(!S||!isDomino(S)||S.status!=='playing'||!domMod)return;
    const p=S.players[S.turn];if(!p||p.id!==pid){sfx('err');return}
    const tile=p.hand[idx],sides=domMod.engine.legalSides(S,tile);
    if(!sides.length){
      sfx('err');
      if(btnEl){btnEl.classList.remove('shake');void btnEl.offsetWidth;btnEl.classList.add('shake')}
      if(S.mustTile&&(!S.board||!S.board.length))toast(`Wajib buka ronde dengan kartu ${domMod.engine.tileLabel(S.mustTile)}!`,'err');
      else toast(`Kartu ${domMod.engine.tileLabel(tile)} tidak cocok dengan ujung ${S.leftEnd} atau ${S.rightEnd}`,'err');
      return
    }
    if(sides.length===1){
      if(domMod.fx&&domMod.fx.captureLocalDomThrowRect)domMod.fx.captureLocalDomThrowRect(idx);
      domSelIdx=null;actOpt(s=>domMod.engine.playTile(s,idx,sides[0],pid));return
    }
    if(domMod.fx)domMod.fx.playDomSfx('sfx_domino_select',{muted:mute,volume:SM?SM.masterVolume:.85});
    domSelIdx=(domSelIdx===idx)?null:idx;renderNow()
  },
  domPlace(idx,side){
    if(!S||!isDomino(S)||S.status!=='playing'||!domMod)return;
    if(domMod.fx&&domMod.fx.captureLocalDomThrowRect)domMod.fx.captureLocalDomThrowRect(idx);
    domSelIdx=null;actOpt(s=>domMod.engine.playTile(s,idx,side,pid))
  },
  domCancel(){domSelIdx=null;renderNow()},
  domDraw(){if(!S||!isDomino(S)||S.status!=='playing'||!domMod)return;domSelIdx=null;actOpt(s=>domMod.engine.drawTile(s,pid))},
  domPass(){if(!S||!isDomino(S)||S.status!=='playing'||!domMod)return;domSelIdx=null;actOpt(s=>domMod.engine.passTurn(s,pid))},
  domSort(){domSortMode=domSortMode==='balak'?'pips':'balak';st.set('cardplus_domino_sort',domSortMode);if(domMod&&domMod.fx)domMod.fx.playDomSfx('sfx_domino_select',{muted:mute,volume:SM?SM.masterVolume:.85});renderNow()},
  domTileTheme(th,inMenu=false){if(!domMod)return;domMod.ui.setDomTileTheme(th,st);if(domMod.fx)domMod.fx.playDomSfx('sfx_domino_select',{muted:mute,volume:SM?SM.masterVolume:.85});renderNow();if(inMenu)openGameMenu()},
  domTableTheme(tb,inMenu=false){if(!domMod)return;domMod.ui.setDomTableTheme(tb,st);if(domMod.fx)domMod.fx.playDomSfx('sfx_domino_select',{muted:mute,volume:SM?SM.masterVolume:.85});renderNow();if(inMenu)openGameMenu()},
  pokerToggle(card){
    if(dealState>0||!S||!isPoker(S)||S.status!=='playing'||!pokerMod)return;
    const me=S.players.find(p=>p.id===pid);if(!me||!me.hand||!me.hand.includes(card))return;
    const idx=pokerSel.indexOf(card);
    if(idx>=0){pokerSel.splice(idx,1);pkSfx('deselect')}
    else{if(pokerSel.length>=5){toast('Maksimal pilih 5 kartu sekaligus','err');pkSfx('invalidMove');return}pokerSel.push(card);pkSfx('select')}
    pokerHintIdx=0;renderNow()
  },
  pokerClear(){if(dealState>0||!pokerSel.length)return;pokerSel=[];pokerHintIdx=0;pkSfx('deselect');renderNow()},
  pokerSort(){if(dealState>0)return;pokerSortMode=pokerSortMode==='suit'?'rank':'suit';st.set('cardplus_poker_sort',pokerSortMode);pkSfx('select');renderNow()},
  pokerHint(){
    if(dealState>0||!S||!isPoker(S)||isCangkulan(S)||S.status!=='playing'||!pokerMod||!pokerMod.engine)return;
    const pr=pokerMod.shared.normalizePokerRules(S.pokerRules);if(!pr.showHint)return;
    const cur=S.players[S.turn];if(!cur||cur.id!==pid)return;
    const moves=pokerMod.engine.generateLegalMoves(S,cur.hand);
    if(!moves.length){pokerSel=[];pkSfx('invalidMove');toast('Tidak ada kombinasi lebih kuat, tekan Pass!','err');renderNow();return}
    const mv=moves[pokerHintIdx%moves.length];pokerHintIdx=(pokerHintIdx+1)%moves.length;
    pokerSel=mv.cards.slice();pkSfx('select');renderNow();
    if(pokerSel.length&&pokerMod.shared.scrollPokerCardIntoView)pokerMod.shared.scrollPokerCardIntoView(pokerSel[0])
  },
  pokerToggleHint(){
    if(!S||!isPoker(S)||isCangkulan(S)||S.status!=='lobby'||S.host!==pid||!pokerMod)return;
    let nextVal=false;
    actOpt(s=>{const pr=pokerMod.shared.normalizePokerRules(s.pokerRules);pr.showHint=!pr.showHint;nextVal=pr.showHint;s.pokerRules=pr}).then(ok=>{
      if(ok){pkSfx('select');toast('Tombol Petunjuk Kombinasi: '+(nextVal?'Aktif':'Mati'),'ok')}
    })
  },
  cangkulPlay(card){
    if(dealState>0||!S||!isCangkulan(S)||S.status!=='playing'||!pokerMod||!pokerMod.cangkulan)return;
    const check=pokerMod.cangkulan.validateAction(S,pid,{type:'PLAY_CARD',card});
    if(!check.ok){toast(check.reason||'Kartu tidak sah','err');pkSfx('invalidMove');return}
    if(pokerMod.shared.captureLocalPokerThrowRects)pokerMod.shared.captureLocalPokerThrowRects([card]);
    actOpt(s=>pokerMod.cangkulan.applyCangkulanAction(s,pid,{type:'PLAY_CARD',card}))
  },
  cangkulDraw(){
    if(dealState>0||!S||!isCangkulan(S)||S.status!=='playing'||!pokerMod||!pokerMod.cangkulan||cangkulDrawLock)return;
    const check=pokerMod.cangkulan.validateAction(S,pid,{type:'DRAW_FROM_STOCK'});
    if(!check.ok){toast(check.reason||'Tidak bisa mencangkul saat ini','err');pkSfx('invalidMove');return}
    cangkulDrawLock=true;
    actOpt(s=>pokerMod.cangkulan.applyCangkulanAction(s,pid,{type:'DRAW_FROM_STOCK'})).finally(()=>{cangkulDrawLock=false})
  },
  cangkulEmpty(){
    if(dealState>0||!S||!isCangkulan(S)||S.status!=='playing'||!pokerMod||!pokerMod.cangkulan)return;
    const check=pokerMod.cangkulan.validateAction(S,pid,{type:'HANDLE_EMPTY_STOCK'});
    if(!check.ok){toast(check.reason||'Aksi tidak sah','err');pkSfx('invalidMove');return}
    actOpt(s=>pokerMod.cangkulan.applyCangkulanAction(s,pid,{type:'HANDLE_EMPTY_STOCK'}))
  },
  pokerPlay(){
    if(dealState>0||!S||!isPoker(S)||S.status!=='playing'||!pokerMod||!pokerMod.engine)return;
    const cur=S.players[S.turn];if(!cur||cur.id!==pid){pkSfx('invalidMove');return}
    const check=pokerMod.engine.validatePlay(S,cur.hand,pokerSel);
    if(!check.ok){toast(check.reason||'Kombinasi tidak sah','err');pkSfx('invalidMove');return}
    const chosen=pokerSel.slice();
    if(pokerMod.shared.captureLocalPokerThrowRects)pokerMod.shared.captureLocalPokerThrowRects(chosen);
    pokerSel=[];pokerHintIdx=0;actOpt(s=>pokerMod.engine.playCards(s,chosen,pid))
  },
  pokerPass(){
    if(dealState>0||!S||!isPoker(S)||S.status!=='playing'||!pokerMod||!pokerMod.engine)return;
    const cur=S.players[S.turn];if(!cur||cur.id!==pid){pkSfx('invalidMove');return}
    pokerSel=[];pokerHintIdx=0;actOpt(s=>pokerMod.engine.passTurn(s,pid))
  },
  pokerBack(id,inMenu=false){if(!pokerMod)return;pokerMod.shared.setPokerBack(id,st);pkSfx('select');renderNow();if(inMenu)openGameMenu()},
  pokerTable(id,inMenu=false){if(!pokerMod)return;pokerMod.shared.setPokerTable(id,st);pkSfx('select');renderNow();if(inMenu)openGameMenu()},
  pokerPeek(){if(dealState>0||!S||!isPoker(S)||S.status!=='playing'||!pokerMod||!pokerMod.capsaUi)return;if(pokerMod.capsaUi.togglePokerReservePeek(S,st))pkSfx('select')}
};

document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#dlg').firstChild){const ep=$('#emopop');if(ep&&!ep.hidden)ep.hidden=true;else if(PN().firstChild)A.close();else if(pokerSel.length)A.pokerClear();else if(pick!==null||swapPick!==null||selCards.length)A.cancel()}});
document.addEventListener('click',e=>{const ep=$('#emopop');if(ep&&!ep.hidden&&!e.target.closest('#emopop,.emobtn'))ep.hidden=true});

/* ===== Audio & BGM (100% lokal) ===== */
const SM=new SoundManager('./card_plus_sfx_assets');
const BGM=new BGMManager('./card_plus_bgm_assets');
let mute=st.get('mute')==='1',bgmPref=st.get('bgm_pref')||'auto';
SM.setMuted(mute);
function pkSfx(key,opts){
  if(pokerMod&&pokerMod.sfx&&pokerMod.sfx.capsaAudio){
    pokerMod.sfx.capsaAudio.sync(mute,SM?SM.masterVolume:.85);
    pokerMod.sfx.capsaAudio.play(key,opts);return
  }
  const fb={select:'select',deselect:'tick',invalidMove:'err',pass:'tick',tableClear:'turn',shuffle:'shuffle',deal:'deal',oneCardWarning:'urgent',roundWin:'win',roundLose:'lose',turnNotify:'turn'};
  sfx(fb[key]||'click')
}
const BGM_TRACKS=[
  ['auto','Otomatis (sesuai layar & mode)'],
  ['bgm_lobby_chill','Lobby & Beranda (Lo-Fi Fun)'],
  ['bgm_table_classic','Meja Klasik & Express (Bossa-Pop)'],
  ['bgm_flip_dark','Flip Dark Side (Neon Synth-Funk)'],
  ['bgm_no_mercy_hype','No Mercy & All Wild (Arcade-Funk)'],
  ['bgm_poker_lounge','Lounge Jazz Santai (Smooth Jazz)'],
  ['bgm_final_tension','Final Card / Hurry Up! (UNO Alert)']
];
let climaxPrev={on:false,heavyStk:false};
function climaxState(s){
  if(!room||!s||s.status!=='playing')return{on:false,oneCard:false,heavyStk:false,stk:0};
  const oneCard=s.players.some(p=>isAlive(p)&&p.hand.length===1);
  const stk=isMercy(s)?(s.stk||0):0,heavyStk=stk>=10;
  return{on:oneCard||heavyStk,oneCard,heavyStk,stk}
}
function playClimaxSting(heavy=false){
  if(mute)return;
  try{
    const ctx=(SM&&SM.ctx)||(BGM&&BGM.ctx);if(!ctx||ctx.state!=='running')return;
    const now=ctx.currentTime,osc=ctx.createOscillator(),sub=ctx.createOscillator(),flt=ctx.createBiquadFilter(),g=ctx.createGain();
    osc.type='sawtooth';sub.type='sine';
    osc.frequency.setValueAtTime(heavy?92:110,now);osc.frequency.exponentialRampToValueAtTime(heavy?185:165,now+.38);
    sub.frequency.setValueAtTime(heavy?58:68,now);sub.frequency.exponentialRampToValueAtTime(42,now+.42);
    flt.type='lowpass';flt.frequency.setValueAtTime(240,now);flt.frequency.exponentialRampToValueAtTime(heavy?1100:780,now+.34);
    g.gain.setValueAtTime(0.0001,now);g.gain.linearRampToValueAtTime((SM?SM.masterVolume:.85)*(heavy?.17:.13),now+.06);g.gain.exponentialRampToValueAtTime(0.0001,now+.46);
    osc.connect(flt);sub.connect(g);flt.connect(g);g.connect(ctx.destination);
    osc.start(now);sub.start(now);osc.stop(now+.48);sub.stop(now+.48)
  }catch{}
}
function syncClimax(s){
  const cur=climaxState(s),r=document.documentElement.classList;
  r.toggle('climax-on',cur.on);r.toggle('climax-mercy',cur.heavyStk);r.toggle('climax-uno',cur.oneCard&&!cur.heavyStk);r.toggle('climax-max',cur.oneCard&&cur.heavyStk);
  const entered=!climaxPrev.on&&cur.on,escalated=!climaxPrev.heavyStk&&cur.heavyStk,exited=climaxPrev.on&&!cur.on;
  climaxPrev={on:cur.on,heavyStk:cur.heavyStk};
  const customBgm=!!(bgmPref&&bgmPref!=='auto');
  const rate=!cur.on?1.0:(cur.oneCard&&cur.heavyStk?1.08:(cur.heavyStk||customBgm?1.06:1.03));
  try{BGM.setPlaybackRate(rate,cur.on?.45:.9)}catch{}
  if(entered||escalated){syncBgm(.42);playClimaxSting(cur.heavyStk);try{if(navigator.vibrate)navigator.vibrate(cur.heavyStk?[55,35,80]:[40,30,55])}catch{}}
  else if(exited)syncBgm(1.1)
}
function bgmModeKey(){
  if(!room||!S||S.status!=='playing')return 'lobby';
  if(climaxState(S).on)return 'final_card_alert';
  if(isDomino(S)||isPoker(S))return 'poker_lounge';
  if(isFlip(S))return (S.side||'L')==='D'?'uno_flip_dark':'uno_flip_light';
  if(isMercy(S))return 'uno_no_mercy';
  if(isAllWild(S))return 'uno_all_wild';
  if(isExpress(S))return 'uno_express';
  return 'uno_classic'
}
function syncBgm(fade=.9){
  try{
    if(bgmPref&&bgmPref!=='auto')BGM.crossfadeTo(bgmPref,fade).catch(()=>{});
    else if(room&&S&&S.status==='playing'&&(isDomino(S)||isPoker(S))&&!climaxState(S).on)BGM.crossfadeTo('bgm_poker_lounge',fade).catch(()=>{});
    else BGM.playForMode(bgmModeKey(),fade).catch(()=>{})
  }catch{}
}
const SFX_ALIAS={
  play:'card_play',draw:'card_draw',hover:'card_hover',select:'card_select',deal:'card_deal_multi',shuffle:'card_shuffle',err:'card_invalid',
  skip:'action_skip',skip_all:'action_skip_everyone',rev:'action_reverse',plus2:'action_draw_plus2',plus_heavy:'action_draw_heavy',
  wild:'action_wild_open',wild_col:'action_wild_color_pick',flip_dark:'action_flip_dark',flip_light:'action_flip_light',
  swap:'action_swap_hands',discard_all:'action_discard_all',roulette:'action_roulette_spin',
  uno:'uno_shout_call',catch:'uno_catch_penalty',turn:'turn_notify',tick:'timer_tick',urgent:'timer_urgent',
  start:'game_start',win:'victory_win',lose:'defeat_lose',
  click:'ui_click',join:'ui_player_join',leave:'ui_player_leave',chat:'ui_chat_pop',levelup:'ui_xp_levelup'
};
const cardActionId=(fc,mercy)=>{if(!fc)return '';if(fc[0]==='W')return WILD_EN[fc]||'wild';const v=fc.slice(1);if(VAL_EN[v])return VAL_EN[v];if(mercy&&v==='7')return 'swap';if(mercy&&v==='0')return 'pass_all';return ''};
const sfx=(k,opts)=>{
  if(mute||!k)return;
  try{
    const id=SFX_ALIAS[k]||k;
    if(id==='victory_win'||id==='defeat_lose')BGM.duck(.25,1.8,.7);
    else if(id==='uno_shout_call'||id==='game_start'||id==='ui_xp_levelup')BGM.duck(.32,1.2,.6);
    if(id==='card_play'){SM.playCardThrow();return}
    SM.play(id,opts)
  }catch{}
};
window.sfx=sfx;
const sfxCardAction=(val,opts)=>{if(!mute&&val){try{if(val==='flip'||val==='wild_color_roulette'||['draw4','draw5','wild_draw4','wild_reverse_draw4','wild_draw6','wild_draw10','wild_draw_color'].includes(val))BGM.duck(.42,.9,.5);SM.playCardAction(val,opts)}catch{}}};
const unlockAudio=()=>{try{SM.unlock();BGM.unlock();syncBgm(.9);syncBgmMuffle()}catch{}};
addEventListener('pointerdown',unlockAudio,{passive:true});
addEventListener('keydown',unlockAudio,{passive:true});
BGM.init({preloadAll:false}).then(()=>syncBgm(1.0)).catch(()=>{});

const hasUiOverlay=()=>!!(($('#pnl')&&$('#pnl').childElementCount>0)||($('#dlg')&&$('#dlg').childElementCount>0));
function syncBgmMuffle(){try{const open=hasUiOverlay();BGM.setUiMuffle(open,{freq:800,duration:open?.26:.32})}catch{}}

const FADE_X_SEL='.gd-tabs,.emobar,.stkchips,.game-strip,.lb-gf,.dom-hand',FADE_Y_SEL='.pnb,.mopts,.ropts,.tlist,.rk,.cm,.gcat-list,.dom-fin-list,.pk-fin-list';
function updateFadeEl(el,axis){
  if(!el||!el.isConnected)return;
  if(axis==='x'){
    const max=el.scrollWidth-el.clientWidth;
    el.style.setProperty('--fl',(max<=2?1:Math.max(0,1-el.scrollLeft/22)).toFixed(3));
    el.style.setProperty('--fr',(max<=2?1:Math.max(0,1-(max-el.scrollLeft)/22)).toFixed(3))
  }else{
    const max=el.scrollHeight-el.clientHeight;
    el.style.setProperty('--ft',(max<=2?1:Math.max(0,1-el.scrollTop/18)).toFixed(3));
    el.style.setProperty('--fb',(max<=2?1:Math.max(0,1-(max-el.scrollTop)/26)).toFixed(3))
  }
}
function bindScrollFades(root=document){
  const bind=(sel,axis,cls)=>root.querySelectorAll(sel).forEach(el=>{
    el.classList.add(cls);
    if(!el.dataset.sfBound){el.dataset.sfBound=axis;el.addEventListener('scroll',()=>updateFadeEl(el,axis),{passive:true})}
    updateFadeEl(el,axis)
  });
  bind(FADE_X_SEL,'x','fade-x');bind(FADE_Y_SEL,'y','fade-y');
  requestAnimationFrame(()=>{root.querySelectorAll(FADE_X_SEL).forEach(el=>updateFadeEl(el,'x'));root.querySelectorAll(FADE_Y_SEL).forEach(el=>updateFadeEl(el,'y'))})
}
if(typeof MutationObserver==='function'){
  const uiMo=new MutationObserver(()=>{syncBgmMuffle();bindScrollFades()});
  ['#pnl','#dlg'].forEach(sel=>{const n=$(sel);if(n)uiMo.observe(n,{childList:true,subtree:true})})
}
let lastDomPort=innerHeight>innerWidth;
addEventListener('resize',()=>{bindScrollFades();if(S&&(isDomino(S)||isPoker(S))&&S.status!=='lobby'){const nowPort=innerHeight>innerWidth;if(nowPort!==lastDomPort){lastDomPort=nowPort;renderNow()}if(isDomino(S)&&domMod)domMod.ui.fitDominoBoard({force:true})}},{passive:true});
if(typeof requestIdleCallback==='function')requestIdleCallback(()=>SM.preload().catch(()=>{}),{timeout:1500});
else setTimeout(()=>SM.preload().catch(()=>{}),200);

let lastHoverCard=null,lastHoverAt=0;
document.addEventListener('pointerover',e=>{
  if(e.pointerType!=='mouse')return;
  const c=e.target&&e.target.closest&&e.target.closest('.hand .c.on,.hand .c.sel,.dom-hand .dom-htile.on,.dom-hand .dom-htile.sel,.pk-hand .pk-hcard');
  if(!c){lastHoverCard=null;return}
  if(c===lastHoverCard)return;
  lastHoverCard=c;
  const now=performance.now();
  if(now-lastHoverAt>=65){lastHoverAt=now;sfx('hover',{jitter:.03})}
},{passive:true});
document.addEventListener('click',e=>{
  const offCard=e.target&&e.target.closest&&e.target.closest('.hand .c.off');
  if(offCard){sfx('err');return}
  const btn=e.target&&e.target.closest&&e.target.closest('button:not(:disabled)');
  if(!btn||btn.id==='sb'||btn.dataset.sfx==='none'||btn.closest('.cp'))return;
  sfx('click',{jitter:.03})
},{passive:true});

const rect=q=>{const e=document.querySelector(q);return e&&e.getBoundingClientRect()};

/* ===== State-Diff FX Dispatcher (Delegated to Lazy Per-Game FX Modules) ===== */
function fx(a,b){
  clearDrawTimers();
  if(!a||!b)return;
  if(a.status==='lobby'&&b.status==='lobby'){
    if(b.players.length>a.players.length)sfx('join');
    else if(b.players.length<a.players.length)sfx('leave');
    return
  }
  if(isDomino(b)){
    if(!domMod)return;
    if(!domMod.fx){domMod.loadFx(APP_VER).catch(()=>{});return}
    const vo={muted:mute,volume:SM?SM.masterVolume:.85};
    if(a.status!=='playing'&&b.status==='playing'){
      domMod.fx.playDomSfx('sfx_domino_shuffle',vo);
      if(zoomOn()&&!(b.board&&b.board.length)&&b.players.some(p=>p.id===pid&&!p.w)){
        dealState=1;if(!zt&&screenKind()==='game'){$('#app').classList.add('dealing');maybeDeal()}
      }
      return
    }
    const mv=b.lastMove,newMove=mv&&(!a.lastMove||a.lastMove.seq!==mv.seq);
    if(newMove){
      if(mv.type==='play'){
        domMod.fx.playDominoThrowAnim({move:mv,pid,st,cfg:DOM_THROW_CFG,animOn:GFX.anim});
        domMod.fx.playDomSfx(mv.dbl?'sfx_domino_place_balak':'sfx_domino_place_normal',vo);
        if(mv.dbl&&b.status==='playing')domMod.fx.showDomFx('fx_balak',GFX.act)
      }else if(mv.type==='draw'){domMod.fx.playDomSfx('sfx_domino_draw',vo)}
      else if(mv.type==='pass'){domMod.fx.playDomSfx('sfx_domino_pass_lewat',vo);if(b.status==='playing')domMod.fx.showDomFx('fx_lewat',GFX.act)}
    }
    if(a.status==='playing'&&b.status==='finished'){
      const me=b.players.find(p=>p.id===pid);
      if(b.endReason==='gaple'){domMod.fx.playDomSfx('sfx_domino_gaple_lock',vo);domMod.fx.showDomFx('fx_gaple',GFX.act)}
      else if(me&&me.rank===1){setTimeout(()=>domMod.fx.playDomSfx('sfx_domino_win_fanfare',vo),180);domMod.fx.showDomFx('fx_domino_win',GFX.act)}
      else{setTimeout(()=>domMod.fx.playDomSfx('sfx_domino_lose_soft',vo),180);if(b.balakMati&&b.balakMati.length)domMod.fx.showDomFx('fx_balak_mati',GFX.act)}
    }
    return
  }
  if(isPoker(b)){
    if(!pokerMod)return;
    const pkAudioVol=SM?SM.masterVolume:.85;
    if(pokerMod.sfx&&pokerMod.sfx.capsaAudio){pokerMod.sfx.capsaAudio.sync(mute,pkAudioVol);pokerMod.sfx.capsaAudio.preloadAll()}
    if(a.status!=='playing'&&b.status==='playing'){
      const noMovesYet=isCangkulan(b)?!b.lastMove:!b.table;
      if(zoomOn()&&noMovesYet&&b.players.some(p=>p.id===pid&&!p.w)){
        dealState=1;if(!zt&&screenKind()==='game'){$('#app').classList.add('dealing');maybeDeal()}
      }else pkSfx('shuffle');
      return
    }
    const pfx=pokerMod.fx;
    const mv=b.lastMove,newMove=mv&&(!a.lastMove||a.lastMove.seq!==mv.seq);
    const isNowMyTurn=b.status==='playing'&&b.players[b.turn]&&b.players[b.turn].id===pid;
    if(newMove){
      if(isCangkulan(b)){
        if(mv.type==='play'){
          const isWinPlay=Boolean(mv.isWin||b.status==='finished'),finRank=Number(mv.finishedRank)||0;
          if(pfx)pfx.playCangkulanThrow({byId:mv.by,card:(mv.cards&&mv.cards[0])||'',pid,isWin:isWinPlay,finishedRank:finRank,animOn:GFX.anim,fxAct:GFX.act,audioMuted:mute,audioVolume:pkAudioVol});
          if(mv.trickResolved&&b.status==='playing'){pkSfx('tableClear',{delay:.22});if(b.lastFx&&pfx)pfx.showPokerFx(b.lastFx,GFX.act)}
          else if(b.lastFx&&b.status==='playing'&&pfx)pfx.showPokerFx(b.lastFx,GFX.act);
          if(finRank>0&&b.status==='playing'&&mv.by===pid)pkSfx('roundWin',{delay:.42});
          if(isNowMyTurn&&mv.by!==pid)pkSfx('turnNotify',{delay:.42})
        }else if(mv.type==='cangkul_draw'){
          pkSfx('deal');if(pfx)pfx.playCangkulanDraw({byId:mv.by,pid,st,animOn:GFX.anim})
        }else if(mv.type==='cangkul_take'){
          pkSfx('tableClear');if(b.lastFx&&b.status==='playing'&&pfx)pfx.showPokerFx(b.lastFx,GFX.act);if(isNowMyTurn)pkSfx('turnNotify',{delay:.34})
        }else if(mv.type==='cangkul_pass'){
          pkSfx('pass');if(b.lastFx&&b.status==='playing'&&pfx)pfx.showPokerFx(b.lastFx,GFX.act);if(isNowMyTurn&&mv.by!==pid)pkSfx('turnNotify',{delay:.32})
        }
      }else if(mv.type==='play'){
        const isWinPlay=Boolean(mv.isWin||b.status==='finished'),finRank=Number(mv.finishedRank)||0;
        if(pfx)pfx.playPokerThrowAnim({byId:mv.by,byName:mv.byName||'',cards:mv.cards||[],comboType:mv.comboType||'',cat:mv.cat||0,isWin:isWinPlay,finishedRank:finRank,pid,animOn:GFX.anim,fxAct:GFX.act,audioMuted:mute,audioVolume:pkAudioVol});
        if(finRank>0&&b.status==='playing'&&mv.by===pid)pkSfx('roundWin',{delay:.42});
        if(isNowMyTurn&&mv.by!==pid)pkSfx('turnNotify',{delay:.42})
      }else if(mv.type==='clear'){
        pkSfx('tableClear');
        const prevHist=(a.history&&a.history.length)?a.history:(a.table?[a.table]:[]);
        if(pfx)pfx.playPokerSweepAnim(prevHist,GFX.anim);
        if(b.lastFx&&b.status==='playing'&&pfx)pfx.showPokerFx(b.lastFx,GFX.act);
        if(isNowMyTurn)pkSfx('turnNotify',{delay:.34})
      }else if(mv.type==='pass'){
        pkSfx('pass');if(b.lastFx&&b.status==='playing'&&pfx)pfx.showPokerFx(b.lastFx,GFX.act);if(isNowMyTurn&&mv.by!==pid)pkSfx('turnNotify',{delay:.32})
      }
    }
    if(a.status==='playing'&&b.status==='finished'){
      const me=b.players.find(p=>p.id===pid),meWonOrSafe=Boolean(me&&!me.l);
      pkSfx(meWonOrSafe?'roundWin':'roundLose',{delay:.44});
      const finOv=$('#finov');
      if(finOv&&GFX.anim){
        finOv.style.opacity='0';finOv.style.pointerEvents='none';finOv.style.transition='opacity .28s ease';
        setTimeout(()=>{document.querySelectorAll('.cfx-banner').forEach(n=>n.remove());if(finOv.isConnected){finOv.style.opacity='';finOv.style.pointerEvents=''}},640)
      }
    }
    return
  }
  if(a.status!=='playing'){
    if(b.status==='playing'){
      sfx('start');
      if(b.needCol)setTimeout(sfx,420,'wild');
      if(zoomOn()&&b.players.some(p=>p.id===pid&&!p.w)){dealState=1;if(!zt&&screenKind()==='game'){$('#app').classList.add('dealing');maybeDeal()}}
    }
    return
  }
  if(unoMod&&unoMod.fx){
    unoMod.fx.runUnoFx(a,b,{
      pid,GFX,SWAP_CFG,SWAP_SPEEDS,mute,SM,BGM,IG,ic,esc,
      isFlip,isMercy,isAllWild,face,card,backCard,backSrc,cardActionId,
      sfx,sfxCardAction,followOn:follow(),tableBgSrc,
      getLastRect:()=>lastRect,clearLastRect:()=>{lastRect=null},onFlushRing:flushDeferredRing
    })
  }
}

let rzT=0,lastPort=innerHeight>innerWidth;
const syncViewport=()=>{
  clearTimeout(rzT);
  rzT=setTimeout(()=>{
    const p=innerHeight>innerWidth;
    if(p!==lastPort){lastPort=p;applyTheme(THEME)}
    if($('#tbl')&&unoMod&&unoMod.ui){
      unoMod.ui.placeSeats(unoMod.ui.getRingState().ringRot,tableBgSrc);
      const h=$('.hand');if(h)unoMod.ui.bindHS(GFX.anim)
    }else if(room&&S)render()
  },60)
};
addEventListener('resize',syncViewport,{passive:true});
addEventListener('orientationchange',()=>{syncViewport();setTimeout(syncViewport,260)},{passive:true});
if(window.visualViewport)window.visualViewport.addEventListener('resize',syncViewport,{passive:true});

/* ===== Auth, Profile Cache, Data & Panel Shell ===== */
const COLORS=['#e5383b','#f5b700','#27a05b','#2f6fdb','#8e44ad','#e67e22','#16a085','#34495e'],UNRE=/^@[a-z0-9_]{3,16}$/;
let ME=null,AU=null,ready=false,pcol=null,authStarted=false,inviteQueue=[],inviteShowing=false;
const errMsg=e=>typeof e==='string'?e:e&&e.code==='permission-denied'?'Ditolak Firestore rules — pastikan rules terbaru sudah dipublish':'Gagal: '+((e&&(e.code||e.message))||e);
const avatar=(p,z=30)=>{
  const aid=avatarIdOf(p),col=(p&&p.color)||'#2560cc';
  if(aid){const r=resAttr(`${CA}/avatars/${aid}.svg`,'av');return `<i class="av av-img" style="background:${col};width:${z}px;height:${z}px"><img src="${r.src}"${r.rk?` data-rk="${r.rk}"`:''} alt="" draggable="false"></i>`}
  return `<i class="av" style="background:${col};width:${z}px;height:${z}px;font-size:${z*.45}px">${esc(((p&&p.name)||'?')[0].toUpperCase())}</i>`
};
const ver=async()=>{const d=await getDoc(doc(db,'meta','app'));return d.exists()?d.data().v:0};
const bump=()=>setDoc(doc(db,'meta','app'),{v:increment(1)},{merge:true}).catch(()=>{});
async function loadMe(){const d=await getDoc(doc(db,'players',pid));ME=d.exists()?{uid:pid,...d.data()}:null;C.set('me',ME)}
const gp=()=>{const p=new GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});return p};
function authMsg(e){
  const c=(e&&e.code)||'';
  return c==='auth/unauthorized-domain'?'Domain '+location.hostname+' belum diizinkan. Tambahkan di Firebase Console → Authentication → Settings → Authorized domains.'
   :c==='auth/operation-not-allowed'?'Aktifkan Google di Firebase Console → Authentication → Sign-in method.'
   :c==='auth/admin-restricted-operation'?'Login Guest (Anonim) belum diaktifkan di Firebase Console → Authentication → Sign-in method.'
   :c==='auth/network-request-failed'?'Tidak bisa menjangkau Firebase. Cek koneksi internet.'
   :c==='auth/credential-already-in-use'?'Akun Google ini sudah terdaftar di akun lain.'
   :c==='auth/account-exists-with-different-credential'?'Email ini sudah dipakai metode login lain.'
   :'Gagal masuk: '+(c||(e&&e.message)||e)
}
function resetSession(){
  cancelCardDrag();syncClimax(null);stopTurnTimer();
  unsubIn&&unsubIn();unsubIn=null;inbox={};NB=0;updBadge();ME=null;pid=null;inviteQueue=[];inviteShowing=false;
  ['me','fr','lb','rg','last'].forEach(k=>C.set(k,null));if(room)detach()
}
function startAuth(){
  if(authStarted)return;authStarted=true;
  getRedirectResult(auth).catch(e=>toast(authMsg(e)));
  onAuthStateChanged(auth,async u=>{
    try{AU=u||null;if(u){pid=u.uid;await loadMe()}else resetSession()}
    catch(e){toast(errMsg(e))}
    ready=true;stat();render();finishSplash();
    if(ME){
      listenInbox();
      const pj=consumePendingJoin();
      if(pj){joinCode(pj.code,{inv:pj.inv,fromLink:true})}
      else{
        const r=st.get('room');if(r)enter(r);
        const g=new URLSearchParams(location.search).get('go');if(g){history.replaceState(null,'',location.pathname);setTimeout(()=>goTo(g),600)}
      }
    }
  });
  document.addEventListener('visibilitychange',async()=>{
    if(document.hidden||!ME||!pid)return;const o=JSON.stringify(ME);
    try{await loadMe();if(JSON.stringify(ME)!==o&&!room)render()}catch{}
  })
}
Object.assign(A,{
  async google(){
    const el=$('#lerr');if(el)el.textContent='';
    try{await signInWithPopup(auth,gp())}
    catch(e){
      const c=e&&e.code;if(c==='auth/popup-closed-by-user'||c==='auth/cancelled-popup-request')return;
      if(c==='auth/popup-blocked'||c==='auth/operation-not-supported-in-this-environment'){try{await signInWithRedirect(auth,gp());return}catch(x){e=x}}
      const m=authMsg(e);if($('#lerr'))$('#lerr').textContent=m;else toast(m)
    }
  },
  async guest(){
    const el=$('#lerr');if(el)el.textContent='';
    try{await signInAnonymously(auth)}
    catch(e){const m=authMsg(e);if($('#lerr'))$('#lerr').textContent=m;else toast(m)}
  },
  async linkGoogle(){
    try{
      await linkWithPopup(auth.currentUser,gp());AU=auth.currentUser;
      toast('Akun Google terhubung — sekarang kamu bisa mengatur username @ dan masuk leaderboard!');
      if(!room)render();if($('#pnl .pn'))openProfile()
    }catch(e){const c=e&&e.code;if(c!=='auth/popup-closed-by-user'&&c!=='auth/cancelled-popup-request')toast(authMsg(e))}
  },
  async logout(){
    const anon=isGuest();
    if(!(await askConfirm({title:'Keluar akun?',text:anon?'Akun Guest belum terhubung ke Google. Jika keluar, progresmu TIDAK bisa dipulihkan. Hubungkan Google dulu jika ingin menyimpan progres.':'Kamu bisa masuk lagi dengan akun Google yang sama di perangkat mana pun.',ok:'Keluar',icon:'logout',danger:anon})))return;
    A.close();await signOut(auth)
  },
  async setup(){
    const guest=isGuest(),nm=$('#nm').value.trim(),puEl=$('#un');
    const un=!guest&&puEl?puEl.value.trim().toLowerCase().replace(/^(?!@)(?=.)/,'@'):'';
    const err=m=>{$('#serr').textContent=m};
    if(!nm||nm.length>14)return err('Nickname wajib diisi (maks. 14 karakter)');
    if(un&&!UNRE.test(un))return err('Username diawali @, lalu 3–16 huruf kecil, angka, atau _');
    err('Memproses…');
    try{
      ME=await runTransaction(db,async t=>{
        const pr={name:nm,color:COLORS[Math.random()*COLORS.length|0],games:0,wins:0,points:0};
        if(un){const ur=doc(db,'usernames',un),u=await t.get(ur);if(u.exists()&&u.data().uid!==pid)throw'Username sudah dimiliki pemain lain';if(!u.exists())t.set(ur,{uid:pid});pr.username=un}
        t.set(doc(db,'players',pid),pr);return{uid:pid,...pr}
      });
      C.set('me',ME);bump();render();listenInbox();
      const pj=consumePendingJoin();if(pj)joinCode(pj.code,{inv:pj.inv,fromLink:true})
    }catch(e){err(errMsg(e))}
  }
});
async function recordGame(S){
  if(!S||S.solo)return;
  if(isDomino(S)&&!S.matchOver)return;
  const mp=S.players.find(p=>p.id===pid);
  if(!ME||!mp||!mp.g||!(mp.rank>0)||S.status==='playing'||C.get('rg')===mp.g)return;
  C.set('rg',mp.g);
  const gid=gameOfState(S),r=mp.rank,n=mp.n||S.players.length,pts=Math.max(0,n-r)*10+(r===1?10:0),w=r===1?1:0;
  const oldLv=Math.floor((ME.points||0)/100),newLv=Math.floor(((ME.points||0)+pts)/100);
  try{
    await setDoc(doc(db,'players',pid),{games:increment(1),wins:increment(w),points:increment(pts),byGame:{[gid]:{g:increment(1),w:increment(w),p:increment(pts)}}},{merge:true});
    const prevBg=ME.byGame&&typeof ME.byGame==='object'?ME.byGame:{},prevG=prevBg[gid]||{g:0,w:0,p:0};
    const nextBg={...prevBg,[gid]:{g:(prevG.g||0)+1,w:(prevG.w||0)+w,p:(prevG.p||0)+pts}};
    ME={...ME,games:(ME.games||0)+1,wins:(ME.wins||0)+w,points:(ME.points||0)+pts,byGame:nextBg};
    C.set('me',ME);C.set('lb',null);bump();
    if(newLv>oldLv)setTimeout(sfx,900,'levelup');
    toast(isGuest()?`+${pts} poin (Login Google untuk masuk leaderboard)`:`+${pts} poin`)
  }catch(e){C.set('rg',null);toast('Gagal mencatat skor: '+errMsg(e))}
}
async function getLB(){
  const v=await ver(),c=C.get('lb');if(c&&c.v===v)return{rows:c.rows,src:'cache'};
  const q=await getDocs(query(collection(db,'players'),orderBy('points','desc'),limit(20)));
  const rows=q.docs.map(d=>({uid:d.id,...d.data()}));C.set('lb',{v,rows});return{rows,src:'server'}
}
async function getFriends(){
  const v=await ver(),c=C.get('fr');if(c&&c.v===v)return{rows:c.rows,src:'cache'};
  const f=await getDocs(collection(db,'players',pid,'friends'));
  const ps=await Promise.all(f.docs.map(d=>getDoc(doc(db,'players',d.id))));
  const rows=ps.filter(d=>d.exists()).map(d=>({uid:d.id,...d.data()}));C.set('fr',{v,rows});return{rows,src:'server'}
}
async function findUser(q){
  q=q.trim().toLowerCase();
  if(!q.startsWith('@'))throw'Pencarian hanya bisa dengan username yang diawali @';
  if(!UNRE.test(q))throw'Format username tidak valid';
  if(q===ME.username)throw'Itu username kamu sendiri';
  const u=await getDoc(doc(db,'usernames',q));if(!u.exists())throw'Username tidak ditemukan';
  const d=await getDoc(doc(db,'players',u.data().uid));if(!d.exists())throw'Username tidak ditemukan';
  return{uid:d.id,...d.data()}
}

let pnlOpener=null,stUn=null,socialTab='fr';
const PN=()=>$('#pnl');
const emptyBox=(i,t)=>`<div class="empty"><span class="eic">${ic(i)}</span><span>${t}</span></div>`;
const loadBox=(t='Memuat…')=>`<div class="ld"><div class="ld-row">${ic('loading mdi-spin')}<span>${t}</span></div><div class="ld-bar" aria-hidden="true"><i></i></div></div>`;
const stopSubPnl=()=>{if(stUn){stUn();stUn=null}};
const panel=(t,b)=>{
  if(unoMod&&unoMod.fx&&unoMod.fx.clearSwapPreview)unoMod.fx.clearSwapPreview();
  if(settingsMod&&settingsMod.clearDomThrowPreview)settingsMod.clearDomThrowPreview();
  rcOpen=false;stopSubPnl();
  const root=PN(),cur=root&&root.querySelector('.pn'),pt=cur&&cur.querySelector('#pnt'),pb=cur&&cur.querySelector('.pnb');
  if(cur&&pt&&pb){
    pt.innerHTML=t;pb.innerHTML=b;pb.scrollTop=0;
    pb.classList.remove('swp');void pb.offsetWidth;pb.classList.add('swp');
    bindScrollFades(root);return
  }
  if(!root.firstChild)pnlOpener=document.activeElement;
  root.innerHTML=`<div class="ov" role="dialog" aria-modal="true" aria-labelledby="pnt" onclick="if(event.target===this)A.close()"><div class="pn"><div class="bar"><b id="pnt">${t}</b><button id="pnx" onclick="A.close()">${ic('close')} Tutup</button></div><div class="pnb">${b}</div></div></div>`;
  const x=$('#pnx');if(x)x.focus()
};
const titleOfLv=lv=>lv>=12?'Legenda':lv>=8?'Master':lv>=5?'Jagoan':lv>=3?'Pemain':'Pemula';
const urow=(x,extra='',rank='')=>`<li class="${x.uid===pid?'you':''}">${rank}<button type="button" class="urow-btn" onclick="A.viewProf('${x.uid}')" aria-label="Lihat profil ${esc(x.name)}">${avatar(x)}<span><b>${esc(x.name)}</b><small class="mut">${x.username?`${caIc('stats_badges/badge_verified_at','vbadge')}${esc(x.username)}`:'belum ada username'}</small></span></button>${extra}</li>`;

/* ===== Nav, Hero, Notifications, Inbox & Room Chat Listeners ===== */
let NB=0,inbox={},firstSnap=true,unsubIn=null,chatUn=null,chatWith=null,dip=null;
const inApp=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
let curTab='main';
const ic=n=>`<i class="mdi mdi-${n}" aria-hidden="true"></i>`;
const colOf=p=>p.c||p.color||COLORS[[...(p.name||'?')].reduce((a,c)=>a+c.charCodeAt(0),0)%COLORS.length];
const follow=()=>C.get('follow')!==0;
const setTab=()=>document.querySelectorAll('.ni').forEach(b=>{
  const on=b.dataset.t===curTab;b.classList.toggle('on',on);
  if(b.dataset.t==='main'){const im=b.querySelector('.nic img');if(im)im.src=`${CA}/nav_icons/${on?'nav_beranda_active':'nav_beranda'}.svg`}
});
const navHTML=home=>`<nav class="bnav">${[['main',curTab==='main'?'nav_beranda_active':'nav_beranda',home?'Beranda':'Room'],['lb','nav_peringkat','Peringkat'],['fr','nav_teman','Sosial'],['pf','nav_profil','Profil'],...(home?[['st','nav_setelan','Setelan']]:[])].map(([t,i,l])=>`<button class="ni ${curTab===t?'on':''}" data-t="${t}" onclick="A.tab('${t}')" aria-label="${l}"><span class="nic"><img src="${CA}/nav_icons/${i}.svg" alt="" draggable="false"></span><span>${l}</span>${t==='fr'?`<span class="dot nb" ${NB?'':'hidden'}>${NB}</span>`:''}</button>`).join('')}</nav>`;
let navMode='';
const renderNav=mode=>{const box=$('#bnav');if(!box)return;if(mode===navMode){setTab();updBadge();return}navMode=mode;box.innerHTML=mode?navHTML(mode==='home'):'';setTab();updBadge()};
const updBadge=()=>document.querySelectorAll('.nb').forEach(e=>{e.textContent=NB;e.hidden=!NB});
const hero=()=>{
  if(activeGame==='domino'){
    const th=st.get('cardplus_domino_theme')||'gaple_indonesia';
    const dTiles=[['6_6',-20,14,0],['5_6',-10,4,.25],['4_4',0,-2,.5],['2_5',10,4,.75],['0_6',20,14,1]];
    return `<div class="hero hero-dom">${dTiles.map(([k,r,y,d])=>`<span class="hc" style="--d:${d}s"><img class="dom-hc" src="card_plus_domino_assets/tiles/${th}/svg/domino_${k}.svg" alt="" style="--r:${r}deg;--y:${y}px" draggable="false"></span>`).join('')}</div>`
  }
  if(activeGame==='poker'){
    const pkCards=[['diamonds_3',-20,14,0],['clubs_Q',-10,4,.25],['spades_A',0,-2,.5],['hearts_K',10,4,.75],['spades_2',20,14,1]];
    return `<div class="hero hero-pk">${pkCards.map(([k,r,y,d])=>`<span class="hc" style="--d:${d}s"><img class="pk-hc" src="poker_cards_assets/svg/${k}.svg" alt="" style="--r:${r}deg;--y:${y}px" draggable="false"></span>`).join('')}</div>`
  }
  return `<div class="hero">${[['WW',-22,16,0],['GS',-13,6,.25],['RS',-5,0,.5],['R3',4,0,.75],['B2',12,6,1],['Y3',21,16,1.25]].map(([c,r,y,d])=>`<span class="hc" style="--d:${d}s">${card(c,'','hero-c',`style="--r:${r}deg;--y:${y}px"`,'L','classic')}</span>`).join('')}</div>`
};
const delInbox=k=>deleteDoc(doc(db,'players',pid,'inbox',k)).catch(()=>{});
const osOn=()=>C.get('os')===1&&'Notification' in window&&Notification.permission==='granted';
async function osNotify(t,b,act){
  if(!document.hidden||!osOn())return;
  try{
    const o={body:b,icon:'card_plus_swjs_icons/icons/icon-192x192.png',badge:'card_plus_swjs_icons/icons/badge-monochrome-72x72.png',data:{act:act||''}};
    const reg=navigator.serviceWorker?await navigator.serviceWorker.getRegistration().catch(()=>null):null;
    if(reg)await reg.showNotification(t,o);
    else{const x=new Notification(t,o);x.onclick=()=>{window.focus();goTo(act)}}
  }catch{}
}
const CHAT_CD_MS=1000;
let rcUn=null,rcMsgs=[],rcUnread=0,rcOpen=false,rcFirst=true,ntT;
let roomCdUntil=0,dmCdUntil=0,roomCdT=0,dmCdT=0,lastEmoBy={};
function syncChatCdUI(){
  const now=Date.now(),rOn=roomCdUntil>now,dOn=dmCdUntil>now;
  const rb=$('#rcsend');if(rb){rb.disabled=rOn;rb.textContent='Kirim'}
  const eb=$('.emobtn');if(eb)eb.classList.toggle('cd',rOn);
  document.querySelectorAll('#emopop button,.emobar button').forEach(b=>{b.disabled=rOn;b.classList.toggle('cd',rOn)});
  const dbBtn=$('#csend');if(dbBtn){dbBtn.disabled=dOn;dbBtn.textContent=dOn?'1d…':'Kirim'}
}
function startRoomCd(){roomCdUntil=Date.now()+CHAT_CD_MS;clearTimeout(roomCdT);syncChatCdUI();roomCdT=setTimeout(syncChatCdUI,CHAT_CD_MS+20)}
function startDmCd(){dmCdUntil=Date.now()+CHAT_CD_MS;clearTimeout(dmCdT);syncChatCdUI();dmCdT=setTimeout(syncChatCdUI,CHAT_CD_MS+20)}
function checkRoomCd(){if(Date.now()<roomCdUntil){sfx('err');toast('Tunggu 1 detik sebelum mengirim lagi','err');return false}return true}
function checkDmCd(){if(Date.now()<dmCdUntil){sfx('err');toast('Tunggu 1 detik sebelum mengirim lagi','err');return false}return true}
const goTo=a=>{
  if(!a)return;
  if(a==='friends'){curTab='fr';setTab();openFriends()}
  else if(a.startsWith('chat:')){curTab='fr';setTab();openChat(a.slice(5))}
  else if(a==='rchat'&&room)openRoomChat();
  else if(a==='reload')location.reload()
};
function notify(msg,act,title){
  const n=$('#ntf');n.textContent=msg;n.onclick=()=>{n.className='';goTo(act)};n.className='s';
  const isChat=act==='rchat'||String(act||'').startsWith('chat:');
  clearTimeout(ntT);ntT=setTimeout(()=>n.className='',6000);sfx(isChat?'chat':'turn');osNotify(title||'Card+',msg,act)
}
const updRc=()=>document.querySelectorAll('.rc').forEach(e=>{e.textContent=rcUnread>9?'9+':rcUnread;e.hidden=!rcUnread});
function listenRoomChat(code){
  rcUn&&rcUn();rcMsgs=[];rcUnread=0;rcFirst=true;
  rcUn=onSnapshot(query(collection(db,'rooms',code,'chat'),orderBy('ts','desc'),limit(50)),sn=>{
    rcMsgs=sn.docs.map(d=>d.data()).reverse();
    if(rcFirst){rcFirst=false;updRc();if(rcOpen&&socialMod)socialMod.renderRC(socialCtx());return}
    const fresh=sn.docChanges().filter(c=>c.type==='added'&&c.doc.data().from!==pid).map(c=>c.doc.data());
    fresh.forEach(x=>{if(x.emote)showSeatEmote(x.from,x.emote)});
    if(rcOpen){if(socialMod)socialMod.renderRC(socialCtx());if(fresh.length)sfx('chat')}
    else if(fresh.length){
      const textOnly=fresh.filter(x=>!x.emote);
      if(textOnly.length){rcUnread+=textOnly.length;updRc();const x=textOnly[textOnly.length-1];notify(x.name+': '+x.text,'rchat','Chat room')}
      else sfx('chat',{pitch:1.12})
    }
  },()=>{})
}
function listenInbox(){
  unsubIn&&unsubIn();firstSnap=true;
  unsubIn=onSnapshot(collection(db,'players',pid,'inbox'),sn=>{
    inbox={};sn.docs.forEach(d=>inbox[d.id]={...d.data(),key:d.id});NB=sn.docs.length;updBadge();
    if(firstSnap){
      firstSnap=false;
      const invs=Object.values(inbox).filter(x=>x.type==='invite');
      if(invs.length){inviteQueue.push(...invs);ensureSocial().then(m=>m.showNextInvite(socialCtx())).catch(()=>{})}
      else if(NB)notify('Kamu punya '+NB+' notifikasi baru — ketuk untuk membuka','friends','Card+');
      return
    }
    sn.docChanges().forEach(c=>{
      if(c.type==='removed')return;
      const x={...c.doc.data(),key:c.doc.id};
      if(x.type==='invite'){
        osNotify('Undangan Bermain',`Anda diundang oleh ${x.name} untuk bermain ${x.modeLabel||modeName(x.mode)}`,'friends');
        if(!inviteQueue.some(q=>q.key===x.key))inviteQueue.push(x);
        ensureSocial().then(m=>{m.showNextInvite(socialCtx());if($('#fl'))m.listFriends(socialCtx())}).catch(()=>{});
        return
      }
      if(x.type==='chat'&&chatWith===x.from){delInbox('c_'+x.from);return}
      const m=x.type==='chat'?x.name+': '+x.text:x.name+' ('+x.username+') '+x.text;
      notify(m,x.type==='chat'?'chat:'+x.from:'friends',x.type==='chat'?'Pesan baru':'Teman baru')
    });
    if($('#fl')&&socialMod)socialMod.listFriends(socialCtx())
  },()=>{})
}

/* ===== Panduan (Lazy per Game + Panel CSS) ===== */
let guideCtx={roomMode:'classic',roomHouse:false,fromMenu:false};
const guideBackHtml=()=>guideCtx.fromMenu?`<button type="button" class="gd-back" onclick="A.gameMenu()">${ic('arrow-left')} Kembali ke Menu</button>`:'';
function syncGuideScroll(){
  const sel=$('#gdb .gd-tab.sel');
  if(sel&&sel.scrollIntoView)sel.scrollIntoView({behavior:'instant',inline:'nearest',block:'nearest'});
  bindScrollFades($('#pnl')||document)
}
async function openGuide(mode=null,fromMenu=false){
  await loadPanelsCss(APP_VER);
  if((S&&isDomino(S))||(!S&&activeGame==='domino')){
    guideCtx={roomMode:(S&&S.mode)||'gaple',roomHouse:false,fromMenu:!!fromMenu};
    panel('Panduan Domino Gaple',`<div id="gdb">${guideBackHtml()}${loadBox('Memuat panduan Domino…')}</div>`);
    try{
      const dm=await ensureGameMod('domino');
      const g=await dm.loadGuide(APP_VER);
      const body=g.renderDominoGuide({mode:(S&&S.mode)||'gaple',domRules:S&&S.domRules,tileTheme:dm.ui.getDomTileTheme(st)});
      const el=$('#gdb');if(el){el.innerHTML=guideBackHtml()+body;bindScrollFades($('#pnl')||document)}
    }catch(e){
      const el=$('#gdb');if(el)el.innerHTML=guideBackHtml()+emptyBox('alert-circle-outline','Gagal memuat panduan: '+esc((e&&e.message)||e))
    }
    return
  }
  if((S&&isPoker(S))||(!S&&activeGame==='poker')){
    guideCtx={roomMode:(S&&S.mode)||'capsa',roomHouse:false,fromMenu:!!fromMenu};
    panel('Panduan Kartu Poker',`<div id="gdb">${guideBackHtml()}${loadBox('Memuat panduan Poker…')}</div>`);
    try{
      const pm=await ensureGameMod('poker');
      const g=await pm.loadGuide(APP_VER);
      const body=g.renderPokerGuide({viewMode:mode||(S&&S.mode)||'capsa',mode:(S&&S.mode)||'capsa',pokerRules:S&&S.pokerRules,cangkulanConfig:S&&(S.config||S.cangkulanConfig)});
      const el=$('#gdb');if(el){el.innerHTML=guideBackHtml()+body;syncGuideScroll()}
    }catch(e){
      const el=$('#gdb');if(el)el.innerHTML=guideBackHtml()+emptyBox('alert-circle-outline','Gagal memuat panduan: '+esc((e&&e.message)||e))
    }
    return
  }
  const roomMode=(S&&S.mode)||'classic',roomHouse=isHouseRules(S),viewMode=mode||roomMode;
  guideCtx={roomMode,roomHouse,fromMenu:!!fromMenu};
  if(guideMod){
    panel('Panduan Bermain',`<div id="gdb">${guideBackHtml()}${guideMod.renderGuideBody({viewMode,roomMode,roomHouse})}</div>`);
    syncGuideScroll();return
  }
  panel('Panduan Bermain',`<div id="gdb">${guideBackHtml()}${loadBox('Memuat panduan & kartu…')}</div>`);
  try{
    const mod=await loadGuide();
    const el=$('#gdb');
    if(el){el.innerHTML=guideBackHtml()+mod.renderGuideBody({viewMode,roomMode,roomHouse});syncGuideScroll()}
  }catch(e){
    const el=$('#gdb');if(el)el.innerHTML=guideBackHtml()+emptyBox('alert-circle-outline','Gagal memuat panduan: '+esc((e&&e.message)||e))
  }
}

/* ===== Panel, Settings, Social, Leaderboard, Voice & Splash Actions ===== */
Object.assign(A,{
  lb:openLB,social:openSocial,viewProf:openUserProfile,inviteModal:openInviteModal,
  chat:openChat,rchat:openRoomChat,gameMenu:openGameMenu,guide:openGuide,
  gameLeave(){A.close();A.leave()},
  stCnt(){const i=$('#stinp'),c=$('#stcnt');if(i&&c)c.textContent=`${i.value.length}/200 · hilang 24 jam`},
  async postStatus(){(await ensureSocial()).postStatus(socialCtx())},
  async delStatus(id){(await ensureSocial()).delStatus(socialCtx(),id)},
  async find(){(await ensureSocial()).findAndShowUser(socialCtx())},
  async sendInvite(uid){(await ensureSocial()).sendInvite(socialCtx(),uid)},
  async acceptInvite(k,r='',inv=''){(await ensureSocial()).acceptInvite(socialCtx(),k,r,inv)},
  async declineInvite(k,silent=false){(await ensureSocial()).declineInvite(socialCtx(),k,silent)},
  async unfriend(uid){(await ensureSocial()).unfriend(socialCtx(),uid)},
  async send(uid){(await ensureSocial()).sendDm(socialCtx(),uid)},
  async dismiss(k){(await ensureSocial()).dismissInbox(socialCtx(),k)},
  async befriend(uid){(await ensureSocial()).befriend(socialCtx(),uid)},
  async pick(c,b){(await ensureLB()).pickColor(lbCtx(),c,b)},
  async pickAv(id,b){(await ensureLB()).pickAvatar(lbCtx(),id,b)},
  async saveP(){(await ensureLB()).saveProfile(lbCtx())},
  async voice(){try{(await ensureVoice()).toggle()}catch(e){toast('Gagal memuat Voice: '+(e&&e.message||e),'err')}},
  vleave(){voiceLeave()},
  guideTab(mode){
    if(!guideMod)return openGuide(mode,guideCtx.fromMenu);
    const el=$('#gdb');if(!el)return openGuide(mode,guideCtx.fromMenu);
    el.innerHTML=guideBackHtml()+guideMod.renderGuideBody({viewMode:mode,roomMode:guideCtx.roomMode,roomHouse:guideCtx.roomHouse});
    const b=el.closest('.pnb');if(b)b.scrollTop=0;syncGuideScroll()
  },
  pokerGuideTab(mode){
    if(!pokerMod||!pokerMod.guide)return openGuide(mode,guideCtx.fromMenu);
    const el=$('#gdb');if(!el)return openGuide(mode,guideCtx.fromMenu);
    el.innerHTML=guideBackHtml()+pokerMod.guide.renderPokerGuide({viewMode:mode,mode:(S&&S.mode)||'capsa',pokerRules:S&&S.pokerRules,cangkulanConfig:S&&(S.config||S.cangkulanConfig)});
    const b=el.closest('.pnb');if(b)b.scrollTop=0;syncGuideScroll()
  },
  panel(n){
    if(n==='st'&&room)return;
    chatUn&&chatUn();chatUn=null;chatWith=null;
    curTab=n;setTab();
    n==='lb'?openLB('all'):n==='fr'?openSocial():n==='st'?openSettings():openProfile()
  },
  toggleEmotes(){const p=$('#emopop');if(p){p.hidden=!p.hidden;if(!p.hidden)syncChatCdUI()}},
  async emote(id){
    const hit=EMOTES.find(x=>x[0]===id);if(!hit||!room)return;
    if(!checkRoomCd())return;startRoomCd();
    const code=room,p=$('#emopop');if(p)p.hidden=true;
    showSeatEmote(pid,id);sfx('chat',{pitch:1.16});
    if(isSolo())return;
    if(!(await waitRoomReady(code)))return;
    try{await addDoc(collection(db,'rooms',code,'chat'),{from:pid,name:ME.name,emote:id,text:hit[1],ts:Date.now()})}catch(e){toast(errMsg(e))}
  },
  async rsend(){
    const el=$('#rci'),t=el?el.value.trim():'';if(!t||!room)return;
    if(!checkRoomCd())return;startRoomCd();el.value='';const code=room;sfx('chat',{pitch:1.06});
    if(!(await waitRoomReady(code)))return;
    try{await addDoc(collection(db,'rooms',code,'chat'),{from:pid,name:ME.name,text:t,ts:Date.now()})}catch(e){toast(errMsg(e))}
  },
  close(){
    if(unoMod&&unoMod.fx&&unoMod.fx.clearSwapPreview)unoMod.fx.clearSwapPreview();
    if(settingsMod&&settingsMod.clearDomThrowPreview)settingsMod.clearDomThrowPreview();
    chatUn&&chatUn();chatUn=null;chatWith=null;stopSubPnl();rcOpen=false;curTab='main';setTab();PN().innerHTML='';
    if(pnlOpener&&pnlOpener.isConnected&&pnlOpener.focus)pnlOpener.focus();pnlOpener=null
  },
  tab(t){t==='main'?A.close():A.panel(t)},
  follow(){C.set('follow',follow()?0:1);openSettings()},
  descMode(m){
    if(!DESC_MODES[m])return;descMode=m;st.set('uno_desc',m);
    document.querySelectorAll('.dbtn').forEach(b=>{const on=b.dataset.dm===m;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',String(on))});
    const d=$('#descd');if(d)d.textContent=DESC_MODES[m].d;
    if(room&&S&&S.status==='playing')renderNow()
  },
  loadMode(m){
    if(!LOAD_MODES[m])return;
    const changed=loadMode!==m;loadMode=m;st.set('cardplus_load_mode',m);syncLoadModeUI();
    if(m==='all'){loadAllModules();if(changed)toast('Mode Load All aktif · mengunduh semua 26 modul permainan','ok')}
    else{scheduleLazyPreload(activeGame);if(changed)toast('Mode Lazy + Preload aktif · berlaku penuh saat muat ulang','ok')}
  },
  openIntroPicker,
  setIntro(id){if(!INTRO_META[id])return;introStyle=id;st.set('cardplus_intro',id);syncIntroSettingsUI();sfx('select')},
  previewIntro:previewIntroFullscreen,
  async exitApp(){
    try{
      const sm=await ensureSplash();
      sm.exitAppFlow({ic,closePanel:()=>A.close(),voiceLeave,BGM,getRoom:()=>room,getState:()=>S,getPid:()=>pid,detach,bgCloseRoom,bgLeaveRoom,setLeaving:v=>{leaving=v}})
    }catch(e){toast('Gagal membuka dialog keluar: '+(e&&e.message||e),'err')}
  },
  async reenterApp(){
    const sm=splashMod||await ensureSplash().catch(()=>null);
    if(sm)sm.reenterAppFlow({BGM,syncBgm,renderNow});
    else{const ex=$('#exitOv');if(ex)ex.remove();renderNow()}
  },
  swapSet(k,v){
    if(k==='swapStyle'&&!SWAP_STYLES[v])return;
    if(k==='passStyle'&&!PASS_STYLES[v])return;
    if(k==='speed'&&!SWAP_SPEEDS[v])return;
    SWAP_CFG[k]=v;saveSwapCfg();
    if(settingsMod)settingsMod.syncSwapUi({SWAP_CFG,SWAP_STYLES,PASS_STYLES,SWAP_SPEEDS});
    if(k==='swapStyle')runSwapPreview('swap');else if(k==='passStyle')runSwapPreview('pass')
  },
  swapTog(k){if(!(k in SWAP_CFG))return;SWAP_CFG[k]=!SWAP_CFG[k];saveSwapCfg();if(settingsMod)settingsMod.syncSwapUi({SWAP_CFG,SWAP_STYLES,PASS_STYLES,SWAP_SPEEDS})},
  swapTest(kind='swap'){runSwapPreview(kind==='pass'?'pass':'swap')},
  domThrowStyle(style,inMenu=false){
    if(!DOM_THROW_STYLES[style])return;
    DOM_THROW_CFG.style=style;if(inMenu&&!DOM_THROW_CFG.on)DOM_THROW_CFG.on=true;
    saveDomThrowCfg();
    if(settingsMod)settingsMod.syncDomThrowUi({DOM_THROW_CFG,DOM_THROW_STYLES});
    if(inMenu){openGameMenu();toast('Gaya lempar: '+DOM_THROW_STYLES[style].n,'ok')}
    else if($('#dom-throw-prev'))runDomThrowPreview(style)
  },
  domThrowTog(k){
    if(!(k in DOM_THROW_CFG)||k==='style')return;
    DOM_THROW_CFG[k]=!DOM_THROW_CFG[k];saveDomThrowCfg();
    if(settingsMod)settingsMod.syncDomThrowUi({DOM_THROW_CFG,DOM_THROW_STYLES});
    if(k==='on'&&DOM_THROW_CFG.on&&$('#dom-throw-prev'))runDomThrowPreview()
  },
  domThrowTest(){runDomThrowPreview()},
  gfx(q){const b=GFX_TIERS[q];if(!b)return;GFX={q,amb:!!b.amb,anim:!!b.anim,act:!!b.act,shad:!!b.shad,av:!!b.avOn};C.set('gfx',GFX);C.set('zoom',GFX.anim?1:0);if(unoMod&&unoMod.ui)unoMod.ui.clearUnoDomCache();applyGfx();applyTheme(THEME);renderNow();if(settingsMod)settingsMod.syncGfxUi({GFX,GFX_TIERS})},
  gfxTog(k){if(!(k in GFX)||k==='q')return;GFX[k]=!GFX[k];C.set('gfx',GFX);if(k==='anim')C.set('zoom',GFX.anim?1:0);if(unoMod&&unoMod.ui)unoMod.ui.clearUnoDomCache();applyGfx();applyTheme(THEME);renderNow();if(settingsMod)settingsMod.syncGfxUi({GFX,GFX_TIERS})},
  async theme(id){
    THEME=id;C.set('theme',id);
    const tm=await ensureThemes();tm.applyTheme(id,{GFX,GFX_TIERS,st});
    document.querySelectorAll('.ths .th').forEach(b=>{const on=b.dataset.id===id;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',String(on))})
  },
  snd2(){mute=!mute;st.set('mute',mute?'1':'0');SM.setMuted(mute);if(pokerMod&&pokerMod.sfx&&pokerMod.sfx.capsaAudio)pokerMod.sfx.capsaAudio.setMuted(mute);const b=$('#sb');if(b)b.innerHTML=`${ic(mute?'volume-off':'volume-high')} ${mute?'Efek suara: mati':'Efek suara: menyala'}`;const sl=$('#svol');if(sl)sl.disabled=mute;if(!mute)sfx('turn')},
  vol(v){const p=Math.max(0,Math.min(100,Number(v)||0));SM.setVolume(p/100);if(pokerMod&&pokerMod.sfx&&pokerMod.sfx.capsaAudio)pokerMod.sfx.capsaAudio.setVolume(p/100);const l=$('#svolv');if(l)l.textContent=p+'%'},
  bgmMute(){
    BGM.unlock();BGM.setMuted(!BGM.muted);
    const b=$('#bgmb');if(b)b.innerHTML=`${ic(BGM.muted?'volume-off':'volume-high')} ${BGM.muted?'Musik latar: mati':'Musik latar: menyala'}`;
    const sl=$('#bgmvol');if(sl)sl.disabled=BGM.muted;
    const ib=$('#bgmi');if(ib){ib.innerHTML=ic(BGM.muted?'volume-off':'volume-high');const lbl=BGM.muted?'Nyalakan musik latar':'Matikan musik latar';ib.setAttribute('aria-label',lbl);ib.setAttribute('title',lbl)}
    if(!BGM.muted)syncBgm(.6)
  },
  bgmVol(v){const p=Math.max(0,Math.min(100,Number(v)||0));BGM.setVolume(p/100);const l=$('#bgmvolv');if(l)l.textContent=p+'%'},
  bgmTrack(id){bgmPref=BGM_TRACKS.some(x=>x[0]===id)?id:'auto';st.set('bgm_pref',bgmPref);BGM.unlock();syncBgm(.6)},
  bgmMuffle(){BGM.unlock();BGM.setMuffleEnabled(!BGM.muffleEnabled);const b=$('#bgmmuf');if(b){b.classList.toggle('on',BGM.muffleEnabled);b.setAttribute('aria-pressed',String(BGM.muffleEnabled));const em=b.querySelector('em');if(em)em.textContent=BGM.muffleEnabled?'Nyala':'Mati'}},
  async notif(){
    if(!('Notification' in window)){toast('Browser tidak mendukung notifikasi');return}
    if(osOn())C.set('os',0);else{const p=await Notification.requestPermission();C.set('os',p==='granted'?1:0);if(p!=='granted')toast('Izin notifikasi ditolak')}
    openSettings()
  },
  async install(){if(!dip)return;dip.prompt();await dip.userChoice.catch(()=>{});dip=null;const b=$('#inst');if(b)b.hidden=true}
});

addEventListener('beforeinstallprompt',e=>{e.preventDefault();dip=e;const b=$('#inst');if(b&&!inApp())b.hidden=false});
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.type==='go')goTo(e.data.act)});
const inField=t=>{const e=t&&t.nodeType===3?t.parentElement:t;return !!(e&&e.closest&&e.closest('input,textarea,select'))};
['selectstart','contextmenu','copy','dragstart'].forEach(ev=>addEventListener(ev,e=>{if(!inField(e.target))e.preventDefault()}));

let updShown=false;
async function checkUpdate(){
  try{
    const t=await (await fetch('./app.js?t='+Date.now(),{cache:'no-store'})).text();
    const m=t.match(/const APP_VER='([^']+)'/);
    if(!m||m[1]===APP_VER)return;
    if(!room){location.reload();return}
    if(!updShown){updShown=true;notify('Versi baru tersedia — ketuk untuk memperbarui (kamu tetap masuk ke room ini)','reload','Card+')}
  }catch{}
}
document.addEventListener('visibilitychange',()=>{BGM.setPaused(document.hidden);if(!document.hidden)checkUpdate()});
setInterval(checkUpdate,3*60*1000);setTimeout(checkUpdate,4000);
if('serviceWorker' in navigator){const had=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!room)location.reload()})}
addEventListener('appinstalled',()=>{dip=null;const b=$('#inst');if(b)b.hidden=true});
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));

/* ===== Clipboard, Confirm Dialog & Poster Modal ===== */
async function copyText(t){
  try{await navigator.clipboard.writeText(t);return true}catch{}
  try{const a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.cssText='position:fixed;left:-9999px;top:0;opacity:0';document.body.appendChild(a);a.select();a.setSelectionRange(0,t.length);const ok=document.execCommand('copy');a.remove();return ok}catch{return false}
}
function askConfirm({title,text,ok='Ya',cancel='Batal',icon='alert-circle',danger=false}){
  return new Promise(res=>{
    const d=$('#dlg');if(d.firstChild){res(false);return}
    const opener=document.activeElement;
    const kd=e=>{if(e.key==='Escape')done(false)};
    const done=v=>{document.removeEventListener('keydown',kd);d.innerHTML='';if(opener&&opener.isConnected&&opener.focus)opener.focus();res(v)};
    d.innerHTML=`<div class="dov" role="alertdialog" aria-modal="true" aria-labelledby="dlt"><div class="dbox ${danger?'dg':''}"><div class="dic">${ic(icon)}</div><h3 id="dlt">${esc(title)}</h3><p>${esc(text)}</p><div class="drow"><button id="dno">${esc(cancel)}</button><button id="dyes" class="${danger?'r':'p'}">${esc(ok)}</button></div></div></div>`;
    d.querySelector('#dno').onclick=()=>done(false);d.querySelector('#dyes').onclick=()=>done(true);
    d.querySelector('.dov').onclick=e=>{if(e.target.classList.contains('dov'))done(false)};
    document.addEventListener('keydown',kd);d.querySelector('#dno').focus()
  })
}
async function openPosterModal(kind='victory'){
  if(kind==='victory'&&(!S||S.status!=='finished'))return;
  if(kind==='profile'&&!ME)return;
  const d=$('#dlg');if(d.firstChild)return;
  await loadPanelsCss(APP_VER);
  const opener=document.activeElement,isVic=kind==='victory';
  const snapState=isVic?cloneState(S):null,snapInfo=isVic?computeMatchBadges(snapState,pid):null;
  const snapProf=!isVic?{...ME,uid:pid}:null;
  const roomCode=room||'CARD',canCopy=typeof navigator!=='undefined'&&!!navigator.clipboard&&typeof ClipboardItem!=='undefined';
  let curBlob=null,curUrl='',modRef=null,closed=false;
  const close=()=>{closed=true;if(curUrl)URL.revokeObjectURL(curUrl);document.removeEventListener('keydown',kd);d.innerHTML='';if(opener&&opener.isConnected&&opener.focus)opener.focus()};
  const kd=e=>{if(e.key==='Escape')close()};
  d.innerHTML=`<div class="dov" role="dialog" aria-modal="true" aria-labelledby="pstt"><div class="dbox poster-box">
    <div class="poster-top"><h3 id="pstt">${isVic?'Poster Kemenangan':'Kartu Profil Card+'}</h3><button type="button" class="ib poster-x" id="pclose" aria-label="Tutup">${ic('close')}</button></div>
    <div class="poster-stage story" id="pstage"><div class="poster-ld" id="pld">${ic('loading mdi-spin')}<span>Menyiapkan poster…</span></div><img id="pimg" class="poster-img" alt="${isVic?'Pratinjau poster hasil pertandingan':'Pratinjau kartu profil Card+'}" hidden></div>
    <div class="poster-acts"><button type="button" class="p" id="pshare" disabled>${ic('share-variant')} Bagikan</button><button type="button" class="g" id="pdl" disabled>${ic('download')} Unduh PNG</button>${canCopy?`<button type="button" id="pcopy" disabled>${ic('content-copy')} Salin</button>`:''}</div>
    <p class="mut poster-hint">Ukuran 9:16 mengikuti tema aktif · siap dibagikan atau disimpan sebagai PNG.</p>
  </div></div>`;
  const imgEl=d.querySelector('#pimg'),ldEl=d.querySelector('#pld'),shBtn=d.querySelector('#pshare'),dlBtn=d.querySelector('#pdl'),cpBtn=d.querySelector('#pcopy');
  const setBusy=on=>{if(ldEl)ldEl.hidden=!on;if(imgEl)imgEl.hidden=on;[shBtn,dlBtn,cpBtn].forEach(b=>{if(b)b.disabled=on})};
  const fname=()=>isVic?`cardplus-hasil-${roomCode.toLowerCase()}.png`:'cardplus-profil.png';
  const caption=()=>{
    if(!isVic)return `Kartu Profil ${snapProf.name} (Lv ${Math.floor((snapProf.points||0)/100)+1}) · Card+ Online`;
    const wName=(snapInfo&&snapInfo.winner&&snapInfo.winner.name)||'Juara',bTxt=snapInfo?snapInfo.badges.map(b=>b.label).join(' · '):'';
    return `${wName} juara ${modeRuleLabel(snapState.mode,snapState.rules,gameOfState(snapState),snapState.domRules)} di Card+ Online!${bTxt?' ['+bTxt+']':''}`
  };
  const build=async()=>{
    setBusy(true);
    try{
      const [P,tm]=await Promise.all([modRef?Promise.resolve(modRef):loadPoster(),ensureThemes()]);
      modRef=P;
      const snapTheme=tm.activePosterTheme(THEME,{GFX,GFX_TIERS});
      const avUrlOf=p=>{const aid=avatarIdOf(p);return aid?`${CA}/avatars/${aid}.svg`:''};
      const gId=snapState?gameOfState(snapState):'uno';
      const cardUrlFn=(raw,side,mode)=>gId==='domino'?(domMod?domMod.ui.tileSvgUrl(raw,domMod.ui.getDomTileTheme(st)):''):gId==='poker'?(pokerMod?pokerMod.shared.cardSvgUrl(raw):''):cardSrc(raw,side,mode);
      const res=isVic
        ?await P.renderVictoryPoster({state:snapState,viewerId:pid,modeLabel:modeRuleLabel(snapState.mode,snapState.rules,gId,snapState.domRules),info:snapInfo,theme:snapTheme,avatarUrlOf:avUrlOf,cardUrlOf:cardUrlFn,colOf})
        :await P.renderProfilePoster({profile:snapProf,avatarUrl:avUrlOf(snapProf),theme:snapTheme,titleOfLv});
      const blob=await P.canvasToBlob(res.canvas);
      if(closed)return;
      curBlob=blob;curUrl=URL.createObjectURL(blob);imgEl.src=curUrl;setBusy(false)
    }catch(e){if(closed)return;toast('Gagal membuat poster: '+(e&&e.message||e),'err');close()}
  };
  shBtn.onclick=async()=>{
    if(!curBlob||!modRef)return;const old=shBtn.innerHTML;shBtn.disabled=true;
    try{const r=await modRef.sharePosterBlob(curBlob,{filename:fname(),title:isVic?'Hasil Pertandingan Card+':'Kartu Profil Card+',text:caption()});if(r==='shared')toast('Poster siap dibagikan!','ok');else if(r==='downloaded')toast('Poster PNG diunduh dan siap dibagikan!','ok')}
    finally{if(!closed&&shBtn.isConnected){shBtn.disabled=false;shBtn.innerHTML=old}}
  };
  dlBtn.onclick=()=>{if(!curBlob||!modRef)return;modRef.downloadPosterBlob(curBlob,fname());toast('Poster PNG disimpan!','ok')};
  if(cpBtn)cpBtn.onclick=async()=>{if(!curBlob||!modRef)return;const ok=await modRef.copyPosterBlob(curBlob);toast(ok?'Gambar poster disalin, siap tempel!':'Browser tidak mendukung salin gambar, gunakan Unduh PNG',ok?'ok':'err')};
  d.querySelector('#pclose').onclick=close;
  d.querySelector('.dov').onclick=e=>{if(e.target.classList.contains('dov'))close()};
  document.addEventListener('keydown',kd);build()
}
Object.assign(A,{
  shareResult(){openPosterModal('victory')},
  shareProfile(){openPosterModal('profile')},
  async copy(b){
    if(!room)return;const ok=await copyText(room);
    if(!ok){toast('Gagal menyalin — catat kodenya: '+room);return}
    toast('Kode room '+room+' disalin');
    if(b&&!b.dataset.t){b.dataset.t='1';const h=b.innerHTML;b.innerHTML=ic('check')+' Tersalin';setTimeout(()=>{b.innerHTML=h;delete b.dataset.t},1600)}
  },
  async copyLink(b){
    if(!room)return;const url=roomInviteUrl(room,(S&&S.inv)||'');const ok=await copyText(url);
    if(!ok){toast('Gagal menyalin link undangan');return}
    toast('Link undangan room '+room+' disalin!','ok');
    if(b&&!b.dataset.t){b.dataset.t='1';const h=b.innerHTML;b.innerHTML=ic('check')+' Link disalin';setTimeout(()=>{b.innerHTML=h;delete b.dataset.t},1600)}
  },
  async shareLink(b){
    if(!room)return;const url=roomInviteUrl(room,(S&&S.inv)||'');
    const modeLbl=S?modeRuleLabel(S.mode,S.rules,gameOfState(S),S.domRules):'Card+ Online';
    const text=`Ayo main ${modeLbl} di Card+ Online! Gabung ke Room ${room}${S&&S.locked?' lewat link ini (tanpa password)':''}:`;
    if(typeof navigator.share==='function'){try{await navigator.share({title:'Card+ Online · Room '+room,text,url});return}catch(e){if(e&&e.name==='AbortError')return}}
    const ok=await copyText(url);if(!ok){toast('Gagal menyalin link undangan');return}
    toast('Link undangan disalin — siap dibagikan!','ok');
    if(b&&!b.dataset.t){b.dataset.t='1';const h=b.innerHTML;b.innerHTML=ic('check')+' Siap dibagikan';setTimeout(()=>{b.innerHTML=h;delete b.dataset.t},1600)}
  },
  async paste(){
    const inp=$('#code');if(!inp)return;let t='';
    try{t=await navigator.clipboard.readText()}catch{toast('Izin tempel ditolak — tekan lama pada kolom lalu pilih Tempel');inp.focus();return}
    const parsed=parseRoomInput(t);if(!parsed){toast('Tidak ada kode atau link room di clipboard');return}
    inp.value=parsed.code;pastedInv=parsed.inv?{code:parsed.code,inv:parsed.inv}:null;
    toast(parsed.inv?'Link room '+parsed.code+' ditempel (tanpa password)':'Kode '+parsed.code+' ditempel','ok')
  }
});

/* ===== Transisi Zoom-to-Reveal & Animasi Membagi Kartu ===== */
const zoomOn=()=>GFX.anim;
let ambT=0,ambT2=0,ambRaf=0,stageT=0;
const clearAmbT=()=>{clearTimeout(ambT);clearTimeout(ambT2);cancelAnimationFrame(ambRaf);ambT=ambT2=ambRaf=0};
const prepAmb=()=>{clearAmbT();const r=document.documentElement.classList;r.remove('amb-on');r.add('amb-prep')};
const bloomAmb=(delay=0)=>{
  clearAmbT();
  const go=()=>{
    const r=document.documentElement.classList;if(r.contains('ing'))return;
    r.remove('amb-prep');const a=$('#amb');if(a)void a.offsetWidth;
    const on=()=>{if(!r.contains('amb-prep')&&!r.contains('ing'))r.add('amb-on')};
    ambRaf=requestAnimationFrame(on);ambT2=setTimeout(on,40)
  };
  if(delay>0)ambT=setTimeout(go,delay);else go()
};
const pulseStageIn=()=>{
  const el=$('#app');if(!el||!zoomOn()||document.documentElement.classList.contains('ing'))return;
  clearTimeout(stageT);el.classList.remove('stage-in');void el.offsetWidth;el.classList.add('stage-in');
  stageT=setTimeout(()=>el.classList.remove('stage-in'),980)
};
prepAmb();bloomAmb(60);

let zt=null,lastKind=null,dealState=0,prevStage='',lastGame='uno',lastMode='classic',lastSide='L';
const screenKind=()=>!room||!S?(!ready?'load':!AU?'login':!ME?'setup':'home'):S.status==='lobby'?'lobby':'game';
function render(){
  const k=screenKind();
  if(S&&S.mode){lastGame=gameOfState(S);lastMode=S.mode;lastSide=S.side||'L'}
  if(zt){zt.dirty=true;return}
  if(lastKind===null||k===lastKind||!zoomOn()||window.__splashActive){renderNow();lastKind=k;maybeDeal();return}
  zoomTo()
}
function zoomTo(){
  window.scrollTo(0,0);
  const el=$('#shell'),appEl=$('#app'),ov=$('#zt'),f=ov.firstElementChild,rg=$('#zr'),zpf=$('#ztpf');zt={dirty:false};
  const nextK=screenKind(),tm=S&&S.mode?S:{game:lastGame,mode:lastMode,side:lastSide};
  if(S&&S.mode){lastGame=gameOfState(S);lastMode=S.mode;lastSide=S.side||'L'}
  const zc=f&&f.firstElementChild;if(zc)zc.outerHTML=backCard(tm,'','',false,true);
  const zLbl=f&&f.querySelector('span');
  if(zLbl)zLbl.textContent=nextK==='game'?'Memasuki permainan…':nextK==='lobby'?'Menyiapkan lobi…':nextK==='home'?'Kembali ke Beranda…':'Memuat…';
  const R=Math.hypot(innerWidth,innerHeight)/2+24;
  ov.style.display='grid';rg.style.display='block';
  el.style.height='100dvh';el.style.overflow='hidden';el.style.backgroundImage='var(--bgi,var(--bgi-def))';el.style.backgroundSize='cover';el.style.backgroundPosition='center';el.style.backgroundRepeat='no-repeat';el.style.backgroundColor='var(--bg)';el.style.willChange='clip-path';
  if(appEl)appEl.style.willChange='transform,opacity';
  const b=el.getBoundingClientRect(),cx=innerWidth/2-b.left,cy=innerHeight/2-b.top;
  const circ=r=>`circle(${r.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`;
  let wd,bt=0,ht=0;
  const fin=()=>{clearTimeout(wd);clearTimeout(bt);clearTimeout(ht);[el,appEl,f,rg,zpf].forEach(n=>n&&n.getAnimations().forEach(a=>a.cancel()));
    el.style.height='';el.style.overflow='';el.style.backgroundImage='';el.style.backgroundSize='';el.style.backgroundPosition='';el.style.backgroundRepeat='';el.style.backgroundColor='';el.style.willChange='';
    if(appEl)appEl.style.willChange='';
    ov.style.display='none';rg.style.display='none';
    if(document.documentElement.classList.contains('amb-prep'))bloomAmb(0);
    if(!S){lastGame=activeGame||'uno';lastMode='classic';lastSide='L'}
    const d=zt&&zt.dirty;zt=null;if(d){renderNow();lastKind=screenKind()}maybeDeal();resumeTurnTimerIfReady()};
  wd=setTimeout(()=>{try{renderNow();lastKind=screenKind()}catch{}fin()},4500);
  const eClose='cubic-bezier(.42,0,.2,1)',eOpen='cubic-bezier(.22,1,.36,1)',sc=r=>`scale(${(2*r/100).toFixed(4)})`;
  f.animate([{transform:'translate3d(0,14px,0) scale(.76)',opacity:0},{transform:'translate3d(0,0,0) scale(1)',opacity:1}],{duration:460,easing:eOpen,fill:'forwards'});
  if(zpf)zpf.animate([{transform:'scaleX(.08)'},{transform:'scaleX(.66)'}],{duration:520,easing:eClose,fill:'forwards'});
  if(appEl)appEl.animate([{transform:'scale(1)',opacity:1},{transform:'scale(.96)',opacity:.6}],{duration:520,easing:eClose,fill:'forwards'});
  rg.animate([{transform:sc(R),opacity:.75},{transform:sc(R*.65),opacity:1,offset:.28},{transform:'scale(0)',opacity:1}],{duration:520,easing:eClose,fill:'forwards'});
  el.animate([{clipPath:circ(R)},{clipPath:circ(0)}],{duration:520,easing:eClose,fill:'forwards'}).finished.then(()=>{
    if(appEl)appEl.getAnimations().forEach(a=>a.cancel());
    prepAmb();renderNow();lastKind=screenKind();zt.dirty=false;
    if(zpf)zpf.animate([{transform:'scaleX(.66)'},{transform:'scaleX(1)'}],{duration:240,easing:eOpen,fill:'forwards'});
    f.animate([{transform:'translate3d(0,0,0) scale(1)',opacity:1},{transform:'translate3d(0,-3px,0) scale(1.045)',opacity:1,offset:.5},{transform:'translate3d(0,0,0) scale(1)',opacity:1}],{duration:240,easing:'ease-in-out'});
    ht=setTimeout(()=>{
      if(zt.dirty){renderNow();lastKind=screenKind();zt.dirty=false}
      [el,appEl,f,rg].forEach(n=>n&&n.getAnimations().forEach(a=>a.cancel()));
      f.animate([{transform:'translate3d(0,0,0) scale(1)',opacity:1},{transform:'translate3d(0,-10px,0) scale(1.28)',opacity:0}],{duration:380,easing:'cubic-bezier(.32,0,.2,1)',fill:'forwards'});
      rg.animate([{transform:'scale(0)',opacity:1},{transform:sc(R*.85),opacity:.95,offset:.78},{transform:sc(R),opacity:0}],{duration:680,easing:eOpen});
      if(appEl)appEl.animate([{transform:'scale(1.03)',opacity:.72},{transform:'scale(1)',opacity:1}],{duration:620,easing:eOpen});
      if(!document.documentElement.classList.contains('ing')){bloomAmb(180);bt=setTimeout(pulseStageIn,150)}
      el.animate([{clipPath:circ(0)},{clipPath:circ(R)}],{duration:680,easing:eOpen}).finished.then(fin).catch(fin)
    },240)
  }).catch(fin)
}
function maybeDeal(){
  if(dealState!==1||zt||screenKind()!=='game'||!S)return;
  const finish=()=>{
    dealState=0;
    const el=$('#app');if(el)el.classList.remove('dealing','dealrun');
    resumeTurnTimerIfReady();
    if(S&&S.solo&&S.status==='playing'){const r=ensureBotRunner();if(r)r.schedule()}
  };
  if(isDomino(S)){
    if(!domMod||!domMod.fx){dealState=0;renderNow();return}
    dealState=2;$('#app').classList.add('dealing','dealrun');
    domMod.fx.playDominoDealAnim({S,pid,st,muted:mute,volume:SM?SM.masterVolume:.85,onDone:finish});
    return
  }
  if(isPoker(S)){
    if(!pokerMod||!pokerMod.shared){dealState=0;renderNow();return}
    dealState=2;$('#app').classList.add('dealing','dealrun');
    pokerMod.shared.playPokerDealAnim({S,pid,st,playSfx:k=>pkSfx(k==='deal'?'deal':'shuffle'),onDone:finish});
    return
  }
  if(!unoMod||!unoMod.fx){dealState=0;renderNow();return}
  dealState=2;$('#app').classList.add('dealing','dealrun');
  unoMod.fx.runUnoDealAnim({S,pid,GFX,isExpress,backCard,card,sfx,onDone:finish})
}

/* ===== Main Shell Renderer (Home + Lazy Game Routers) ===== */
function renderNow(){
  const el=$('#app'),game=!!(room&&S&&S.status!=='lobby');
  const stageKey=game?'game':(!room||!S?(!ready?'load':!AU?'login':!ME?'setup':'home'):'lobby');
  const entering=!game&&stageKey!==prevStage;
  prevStage=stageKey;
  if(!game&&unoMod&&unoMod.ui)unoMod.ui.clearUnoDomCache();
  el.classList.toggle('g',game);el.classList.toggle('dealing',game&&dealState>0);el.classList.toggle('dealrun',game&&dealState===2);
  document.documentElement.classList.toggle('ing',game);document.documentElement.classList.toggle('inroom',!!(room&&S));document.documentElement.classList.toggle('inlobby',stageKey==='lobby');
  if(stageKey==='lobby'&&curTab==='st'&&PN().firstChild)A.close();
  renderNav(stageKey==='home'?'home':stageKey==='lobby'?'room':'');
  if(entering&&!zt)pulseStageIn();
  else if(game)el.classList.remove('stage-in');
  syncClimax(S);syncBgm();

  if(!room||!S){
    if(unoMod&&unoMod.ui)unoMod.ui.setRingSeenFalse();
    const h='<h1 class="logo"><span>C</span><span>a</span><span>r</span><span>d</span><span class="plus">+</span></h1>'+hero();
    if(!ready){el.innerHTML=h+'<div id="stat" class="mut" style="text-align:center"></div>';stat();return}
    const invBanner=pendingJoin?`<div class="invban">${ic('link-variant')}<span>Kamu diundang masuk ke Room <b>${esc(pendingJoin.code)}</b>! Masuk sekarang untuk langsung bergabung${pendingJoin.inv?' tanpa password':''}.</span></div>`:'';
    if(!AU){
      el.innerHTML=h+`${invBanner}<section class="card"><b style="font-size:18px">Masuk untuk bermain</b><p class="mut" style="margin:4px 0 14px;font-size:14px">Pilih masuk dengan Google untuk menyimpan progres &amp; leaderboard, atau langsung main sebagai Guest.</p>
      <div class="col"><button class="p big sheen" onclick="A.google()">${ic('google')} Masuk dengan Google</button>
      <button class="big" onclick="A.guest()">${ic('account-outline')} Masuk sebagai Guest</button>
      <p class="mut" style="font-size:12px;margin:2px 0 0">Mode Guest langsung masuk tanpa login, tetapi tidak bisa membuat username <code>@</code> dan tidak masuk leaderboard.</p>
      <div id="lerr" style="color:var(--R);font-size:14px;font-weight:600"></div><div id="stat" class="mut"></div></div></section>`;
      stat();return
    }
    if(!ME){
      const guest=isGuest();
      el.innerHTML=h+`${invBanner}<section class="card"><b style="font-size:18px">${guest?'Main sebagai Guest':'Selamat datang'+(AU.displayName?', '+esc(AU.displayName.split(' ')[0]):'')+'!'}</b><p class="mut" style="margin:4px 0 12px;font-size:14px">${guest?'Masukkan nama panggilanmu untuk langsung mulai bermain.':'Lengkapi profilmu untuk mulai bermain.'}</p>
      <div class="col"><label class="mut" style="font-size:13px">Nickname</label><input id="nm" placeholder="Nickname" maxlength="14" value="${esc((AU.displayName||'').slice(0,14))}" autocomplete="off">
      ${guest?'<p class="mut" style="font-size:12px;margin:0">Akun Guest tidak memiliki username <code>@</code> dan tidak tercatat di leaderboard. Kamu bisa menghubungkan Google kapan saja lewat menu Profil.</p>'
        :`<label class="mut" style="font-size:13px">Username (opsional)</label><input id="un" placeholder="@username" maxlength="17" autocapitalize="none" autocomplete="off"><p class="mut" style="font-size:12px;margin:0">Username dibutuhkan untuk mencari dan menambah teman. Boleh diisi nanti, dan bisa diganti kapan saja di Profil.</p>`}
      <button class="p big sheen" onclick="A.setup()">${ic('check-bold')} Mulai bermain</button><div id="serr" style="color:var(--R);font-size:14px;font-weight:600"></div>
      <button onclick="A.logout()">${ic('logout')} ${guest?'Kembali ke pilihan masuk':'Ganti akun Google'}</button><div id="stat" class="mut"></div></div></section>`;
      stat();return
    }
    const lv=Math.floor(ME.points/100)+1,xp=ME.points%100,ttl=titleOfLv(lv),wr=ME.games?Math.round(ME.wins*100/ME.games):0,guest=isGuest(),curG=getGameMeta(activeGame);
    const gameStripHtml=`<div class="game-pick-wrap">
      <div class="game-strip" role="tablist" aria-label="Pilih permainan kartu">${GAME_ORDER.map(id=>{const g=GAMES[id],on=activeGame===id;return `<button type="button" class="gchip ${g.accent} ${on?'sel':''}" role="tab" aria-selected="${on}" onclick="A.setGame('${id}')"><img src="${g.thumb}" alt="" draggable="false"><span class="gchip-txt"><b>${esc(g.name)}</b><small>${esc(g.badge)}</small></span></button>`}).join('')}</div>
      <button type="button" class="game-cur" onclick="A.openCatalog()" aria-label="Game aktif ${esc(curG.name)}, ketuk untuk ganti permainan">
        <span class="game-cur-th ${curG.accent}"><img src="${curG.thumb}" alt="" draggable="false"></span>
        <span class="game-cur-mid"><span class="game-cur-lbl">Game aktif</span><b>${esc(curG.name)}</b><small>${esc(curG.tagline)}</small></span>
        <span class="game-cur-act">Ganti ${ic('chevron-right')}</span>
      </button>
    </div>`;
    el.innerHTML=h+`<div class="hgrid"><div class="hleft"><section class="card prof"><div class="avb">${avatar(ME,64)}<span class="lv">${caIc('stats_badges/badge_level_shield','lv-ic')}Lv ${lv}</span></div>
      <div style="flex:1;min-width:0"><div class="nmx">${esc(ME.name)}</div><div class="mut" style="font-size:13px">${guest?'Mode Guest':(ME.username?`${caIc('stats_badges/badge_verified_at','vbadge')}${esc(ME.username)}`:'belum ada username')} · ${ttl}</div>
      <div class="xp"><i style="width:${xp}%"></i></div><div class="mut" style="font-size:11px">${xp}/100 XP menuju Lv ${lv+1}</div></div></section>
    <section class="stats">${[['stat_main',ME.games,'Main'],['stat_menang',ME.wins,'Menang'],['stat_rasio',wr+'%','Rasio'],['stat_poin',ME.points,'Poin']].map(([i,v,l])=>`<div class="chip"><img class="stic" src="${CA}/stats_badges/${i}.svg" alt="" draggable="false"><b>${v}</b><small>${l}</small></div>`).join('')}</section>
    ${guest?`<section class="card"><b>Akun Guest</b><p class="mut" style="margin:4px 0 10px;font-size:13px">Hubungkan Google untuk membuka leaderboard, membuat username <code>@</code>, dan mengamankan progresmu.</p><button class="g" onclick="A.linkGoogle()">${ic('google')} Hubungkan Google</button></section>`:''}</div>
    <div class="hright col">
    ${gameStripHtml}
    <button class="b big sheen" onclick="A.singleplayer()">${ic('robot-happy')} ${esc(curG.soloLabel)}</button>
    <button class="p big sheen need" onclick="A.create()">${ic('account-group')} ${esc(curG.multiLabel)}</button>
    <div class="row"><input id="code" placeholder="KODE / LINK" maxlength="240" autocapitalize="characters" autocomplete="off" oninput="A.codeInput(this)" onkeydown="if(event.key==='Enter')A.join()" style="text-align:center;letter-spacing:3px"><button class="ib" onclick="A.paste()" aria-label="Tempel kode atau link room" title="Tempel kode atau link room">${ic('content-paste')}</button><button id="jbtn" class="g need" onclick="A.join(this)">${ic('login')} Gabung</button></div>
    <button id="inst" ${dip&&!inApp()?'':'hidden'} onclick="A.install()">${ic('download')} Pasang aplikasi</button>
    <div id="stat" class="mut" style="text-align:center"></div><div class="mut" style="font-size:12px;text-align:center">Card+ v${APP_VER}</div></div></div>`;
    bindScrollFades(el);
    const selChip=el.querySelector('.game-strip .gchip.sel');
    if(selChip&&selChip.scrollIntoView)selChip.scrollIntoView({behavior:'instant',inline:'nearest',block:'nearest'});
    stat();return
  }

  const speakers=getSpeakers(),vPeers=getVPeers(),solo=!!S.solo;
  const menuBtn=`<button class="ib" id="gmenub" onclick="A.gameMenu()" aria-label="Menu permainan" title="Menu permainan">${ic('menu')}</button>`;
  const bgmBtn=`<button class="ib" id="bgmi" onclick="A.bgmMute()" aria-label="${BGM.muted?'Nyalakan musik latar':'Matikan musik latar'}" title="${BGM.muted?'Nyalakan musik latar':'Matikan musik latar'}">${ic(BGM.muted?'volume-off':'volume-high')}</button>`;
  const mkLobbyBar=(topBadge='')=>solo
    ?`<div class="bar"><span class="row"><span class="sideb SOLO">${ic('robot-happy')} Singleplayer</span></span><span class="row">${topBadge}</span><span class="row">${bgmBtn}<button class="ib" onclick="A.leave()" aria-label="Keluar Singleplayer" title="Keluar Singleplayer">${ic('logout')}</button></span></div>`
    :`<div class="bar"><span class="row"><button class="ib" onclick="A.rchat()" aria-label="Chat room">${ic('chat')}<span class="dot rc" ${rcUnread?'':'hidden'}>${rcUnread>9?'9+':rcUnread}</span></button><span id="vgrp" class="row">${voiceBtns()}</span></span><span class="row">${topBadge}<button class="chipr" onclick="A.copy()" aria-label="Salin kode room" title="Salin kode room">${room}${ic('content-copy')}</button></span><span class="row">${bgmBtn}<button class="ib" onclick="A.leave()" aria-label="${S.host===pid?'Tutup room':'Keluar'}" title="${S.host===pid?'Tutup room':'Keluar'}">${ic(S.host===pid?'close-circle':'logout')}</button></span></div>`;
  const mkGameBar=(pill='')=>solo
    ?`<span class="row"><span class="sideb SOLO">${ic('robot-happy')} Solo</span></span><span class="row">${pill}</span><span class="row">${bgmBtn}${menuBtn}</span>`
    :`<span class="row"><button class="ib" onclick="A.rchat()" aria-label="Chat room">${ic('chat')}<span class="dot rc" ${rcUnread?'':'hidden'}>${rcUnread>9?'9+':rcUnread}</span></button><span id="vgrp" class="row">${voiceBtns()}</span></span><span class="row">${pill}<button class="chipr" onclick="A.copy()" aria-label="Salin kode room" title="Salin kode room">${room}${ic('content-copy')}</button></span><span class="row">${bgmBtn}${menuBtn}</span>`;

  /* ---- Domino Gaple ---- */
  if(isDomino(S)){
    if(!domMod){
      el.innerHTML=`<div style="padding:36px 16px">${loadBox('Memuat modul Domino Gaple…')}</div>`;
      ensureGameMod('domino').then(()=>renderNow()).catch(e=>toast('Gagal memuat Domino: '+(e&&e.message||e),'err'));
      return
    }
    const domMeta=domMod.engine.DOMINO_MODES[S.mode]||domMod.engine.DOMINO_MODES.gaple;
    const domPill=S.status!=='lobby'?`<span class="sideb EX">${ic('cards-variant')} ${esc(domMeta.short)}${domMeta.target>0?' · R'+(S.round||1):''}</span>`:'';
    if(S.status==='lobby'){
      el.innerHTML=domMod.ui.renderDominoLobby({S,room,pid,bar:mkLobbyBar(),guest:isGuest(),speakers,vPeers,avatar,colOf,ic,esc,st});
      bindScrollFades(el);return
    }
    if(!domMod.fx)ensureDominoPlay().catch(()=>{});
    domMod.ui.renderDominoGame({el,S,room,pid,barInner:mkGameBar(domPill),descMode,selIdx:domSelIdx,sortMode:domSortMode,avatarIdOf,colOf,speakers,vPeers,rankBadge,ic,esc,st,IG,CA});
    bindScrollFades(el);
    if(S.status==='playing')updateTurnTimerUI(true);
    return
  }

  /* ---- Kartu Poker (Capsa Banting & Cangkulan — isolated sub-modules!) ---- */
  if(isPoker(S)){
    if(!pokerMod){
      el.innerHTML=`<div style="padding:36px 16px">${loadBox('Memuat modul Kartu Poker…')}</div>`;
      ensureGameMod('poker').then(()=>renderNow()).catch(e=>toast('Gagal memuat Kartu Poker: '+(e&&e.message||e),'err'));
      return
    }
    const pkMeta=pokerMod.shared.POKER_MODES[S.mode]||pokerMod.shared.POKER_MODES.capsa;
    const pkPill=S.status!=='lobby'?`<span class="sideb ${isCangkulan(S)?'CK':'PK'}">${ic(isCangkulan(S)?'cards-playing-spade-multiple':'cards-spade')} ${esc(pkMeta.short)} · R${S.round||1}</span>`:'';
    if(S.status==='lobby'){
      el.innerHTML=pokerMod.shared.renderPokerLobby({S,room,pid,bar:mkLobbyBar(),guest:isGuest(),speakers,vPeers,avatar,colOf,ic,esc,st});
      bindScrollFades(el);return
    }
    if(isCangkulan(S)){
      if(!pokerMod.cangkulan||!pokerMod.cangkulanUi||!pokerMod.fx){
        el.innerHTML=`<div style="padding:36px 16px">${loadBox('Memuat meja Cangkulan…')}</div>`;
        ensurePokerReady('cangkulan',{solo,play:true}).then(()=>renderNow()).catch(e=>toast('Gagal memuat Cangkulan: '+(e&&e.message||e),'err'));
        return
      }
      pokerMod.cangkulanUi.renderCangkulanGame({el,S,room,pid,barInner:mkGameBar(pkPill),descMode,sortMode:pokerSortMode,avatarIdOf,colOf,speakers,rankBadge,ic,esc,st,IG,CA});
    }else{
      if(!pokerMod.engine||!pokerMod.capsaUi||!pokerMod.fx){
        el.innerHTML=`<div style="padding:36px 16px">${loadBox('Memuat meja Capsa Banting…')}</div>`;
        ensurePokerReady('capsa',{solo,play:true}).then(()=>renderNow()).catch(e=>toast('Gagal memuat Capsa: '+(e&&e.message||e),'err'));
        return
      }
      pokerMod.capsaUi.renderCapsaGame({el,S,room,pid,barInner:mkGameBar(pkPill),descMode,selCards:pokerSel,sortMode:pokerSortMode,avatarIdOf,colOf,speakers,rankBadge,ic,esc,st,IG,CA});
    }
    bindScrollFades(el);
    if(S.status==='playing')updateTurnTimerUI(true);
    return
  }

  /* ---- Card+ UNO (Lazy UI + Style + FX) ---- */
  if(!unoMod||!unoMod.ui){
    el.innerHTML=`<div style="padding:36px 16px">${loadBox('Memuat modul Card+ UNO…')}</div>`;
    ensureUnoUi().then(()=>renderNow()).catch(e=>toast('Gagal memuat UNO: '+(e&&e.message||e),'err'));
    return
  }
  const express=isExpress(S),flip=isFlip(S),mercy=isMercy(S),allwild=isAllWild(S),hrOn=isHouseRules(S),sd=S.side||'L',maxP=maxPlayersOf(S.mode);
  const modePill=S.status!=='lobby'
    ?(mercy&&(S.stk||0)>0?`<span class="sideb STK ${(S.stk||0)>=10?'clx':''}">${ic('fire')} +${S.stk}</span>`
      :(S.extra||0)>0?`<span class="sideb AWX">${ic('fast-forward')} +${S.extra} giliran</span>`
      :flip?`<span class="sideb ${sd}">${ic(sd==='D'?'moon-waning-crescent':'white-balance-sunny')} ${sd==='D'?'Dark':'Light'}</span>`
      :express?`<span class="sideb EX">${ic('flash')} R${S.round||1}</span>`
      :allwild?`<span class="sideb AW">${ic('cards-playing')} All Wild</span>`:'')
    :'';
  const hrPill=S.status!=='lobby'&&hrOn?`<span class="sideb HR" title="House Rules aktif: tumpuk kartu angka atau aksi yang sama">${ic('layers-triple')}<span class="hr-full"> House Rules</span><span class="hr-short" aria-hidden="true"> HR</span></span>`:'';
  const topBadge=modePill+hrPill;
  if(S.status==='lobby'){
    unoMod.ui.renderUnoLobby({el,S,room,pid,bar:mkLobbyBar(topBadge),guest:isGuest(),maxP,modeName,isExpress,isFlip,isMercy,isAllWild,isHouseRules,spMod,speakers,vPeers,avatar,colOf,ic,esc});
    return
  }
  if(!unoMod.fx)unoMod.loadFx(APP_VER).catch(()=>{});
  unoMod.ui.renderUnoGame({
    el,S,room,pid,barInner:mkGameBar(topBadge),descMode,selCards,setSelCards:v=>{selCards=v},pick,swapPick,
    finHold:isFinHold(),turnAnim,clearTurnAnim:()=>{turnAnim=null},swapHoldRing:hasSwapHoldRing(),
    GFX,followOn:follow(),isExpress,isFlip,isMercy,isAllWild,isHouseRules,isAlive,ok,canStackOn,
    face,isStackableFace,cardValOf,valLabel,stackedEffectSummary,lab,nm,card,backCard,
    tableBgHTML,tableBgSrc,orbitSvgSrc,computeMatchBadges,AW_ORD,COL,LCOLS,DCOLS,EMOTES,IG,CA,
    avatar,avatarIdOf,resAttr,colOf,speakers,vPeers,rankBadge,ic,esc,
    bindScrollFades,updateTurnTimerUI,syncChatCdUI
  })
}

render();window.__ok=1;

/* ===== Firebase SDK & Config Loader ===== */
const HINT={'cfg':'File firebase-config.js belum tersedia atau belum diisi. Untuk lokal salin dari firebase-config.example.js; untuk GitHub Pages / Vercel pastikan secret atau env FIREBASE_CONFIG_JSON sudah disetel.','sdk':'Library Firebase tidak bisa diunduh. Coba ganti jaringan (Wi-Fi ⇄ data seluler), matikan VPN atau pemblokir iklan, lalu coba lagi.','auth/admin-restricted-operation':'Login anonim belum diizinkan. Aktifkan Anonymous di Authentication → Sign-in method, lalu cek Settings → User actions → Enable create (sign-up).','auth/operation-not-allowed':'Aktifkan Anonymous di Firebase Console → Authentication → Sign-in method.','auth/network-request-failed':'Tidak bisa menjangkau Firebase. Cek internet, dan buka file lewat server atau hosting, bukan pratinjau chat.','timeout':'Firebase tidak merespons. Cek internet, dan buka file lewat server atau hosting, bukan pratinjau chat.'};
function stat(){
  const e=$('#stat');if(!e)return;
  e.innerHTML=ready?'':authErr?`<span style="color:var(--R)">${authErr==='cfg'?'Konfigurasi Firebase tidak ditemukan.':authErr==='sdk'?'Firebase gagal dimuat.':'Gagal login ('+esc(authErr)+').'}</span> ${esc(HINT[authErr]||'Periksa konfigurasi Firebase.')}${authErr==='sdk'||authErr==='cfg'?'<br><small>'+esc(sdkErr)+'</small><br>':''} <button onclick="A.retry()">Coba lagi</button>`:(sdkMsg?`${esc(sdkMsg)}<div class="ld-bar" aria-hidden="true"><i></i></div>`:'');
  document.querySelectorAll('.need').forEach(b=>b.disabled=!pid)
}
async function loadFirebaseConfig(){
  if(CFG)return CFG;
  try{
    const mod=await import('./firebase-config.js?v='+APP_VER);
    const c=mod&&(mod.FIREBASE_CONFIG||mod.default);
    if(!c||!c.apiKey||!c.projectId||String(c.apiKey).startsWith('YOUR_'))throw new Error('firebase-config.js belum diisi dengan konfigurasi Firebase yang valid.');
    CFG=c;return CFG
  }catch(e){const err=e instanceof Error?e:new Error(String(e));err._isCfg=true;throw err}
}
const SRC=[n=>`https://www.gstatic.com/firebasejs/10.12.2/firebase-${n}.js`,n=>`https://cdn.jsdelivr.net/npm/firebase@10.12.2/${n}/+esm`,n=>`https://esm.sh/firebase@10.12.2/${n}`];
async function loadSDK(cfgPromise){
  const errs=[],T=u=>Promise.race([import(u),new Promise((_,r)=>setTimeout(()=>r(new Error('timeout 8 dtk')),8000))]);
  for(const f of SRC){
    const host=new URL(f('app')).host;sdkMsg='Memuat Firebase dari '+host+'…';stat();setSplashProgress(52,'Menghubungkan server…');
    try{
      const[A1,F1,U1,cfg]=await Promise.all([T(f('app')),T(f('firestore')),T(f('auth')),cfgPromise]);
      ({initializeApp}=A1);({getFirestore,doc,setDoc,onSnapshot,runTransaction,deleteDoc,getDoc,getDocs,collection,query,orderBy,limit,increment,addDoc}=F1);({getAuth,GoogleAuthProvider,signInWithPopup,signInWithRedirect,getRedirectResult,signInAnonymously,onAuthStateChanged,signOut,linkWithPopup}=U1);
      const app=initializeApp(cfg);db=getFirestore(app);auth=getAuth(app);return
    }catch(e){if(e&&e._isCfg)throw e;errs.push(host+': '+(e&&e.message||e))}
  }
  throw new Error(errs.join(' | '))
}
async function connect(){
  authErr=null;stat();
  const cfgP=loadFirebaseConfig();
  if(!db){
    try{await loadSDK(cfgP)}catch(e){authErr=e&&e._isCfg?'cfg':'sdk';sdkErr=e&&e.message||String(e);stat();finishSplash(true);return}
  }else{
    try{await cfgP}catch(e){authErr='cfg';sdkErr=e&&e.message||String(e);stat();finishSplash(true);return}
  }
  sdkMsg='Memeriksa login…';stat();setSplashProgress(78,'Memeriksa akun…');startAuth()
}
A.retry=connect;startModuleLoading();connect();
