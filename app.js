import { SoundManager } from './card_plus_sfx_assets/SoundManager.js?v=84';
import { BGMManager } from './card_plus_bgm_assets/BGMManager.js?v=84';
import { GAMES, GAME_ORDER, normalizeGameId, getGameMeta, gameOfState, maxPlayersForGame, gameModeLabel, loadGameModule, getLoadedGameModule } from './games/registry.js?v=101';
let CFG=null;
let initializeApp,getFirestore,doc,setDoc,onSnapshot,runTransaction,deleteDoc,getDoc,getDocs,collection,query,orderBy,limit,increment,addDoc,getAuth,GoogleAuthProvider,signInWithPopup,signInWithRedirect,getRedirectResult,signInAnonymously,onAuthStateChanged,signOut,linkWithPopup,db,auth;

const APP_VER='101';
let posterModP=null,posterLoaded=false;
const loadPoster=()=>posterModP||(posterModP=import('./poster.js?v='+APP_VER).then(m=>{posterLoaded=true;syncLoadModeUI();return m}).catch(e=>{posterModP=null;throw e}));
let guideModP=null,guideMod=null;
const loadGuide=()=>guideModP||(guideModP=import('./guide.js?v='+APP_VER).then(m=>{guideMod=m;syncLoadModeUI();return m}).catch(e=>{guideModP=null;throw e}));
let spModP=null,spMod=null,spRunner=null;
const loadSingleplayer=()=>spModP||(spModP=import('./singleplayer.js?v='+APP_VER).then(m=>{spMod=m;syncLoadModeUI();return m}).catch(e=>{spModP=null;throw e}));
let unoMod=null,domMod=null,pokerMod=null,domBotRunner=null,pokerBotRunner=null,domSelIdx=null,pokerSel=[],pokerHintIdx=0,cangkulDrawLock=false,lbGameFilter='all';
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
    if(mod.sfx&&mod.sfx.capsaAudio){
      mod.sfx.capsaAudio.sync(mute,SM?SM.masterVolume:.85);
      mod.sfx.capsaAudio.preloadAll()
    }
  }
  syncLoadModeUI();
  return mod
}
const soloHelpers=()=>({activeActor,isAlive,ok,face,cardValOf,isStackableFace,canStackOn,isHouseRules,isMercy,isFlip,isAllWild,isExpress,playMulti,drawCard,resolveRoulette,advWithExtra,touchTurn,LCOLS,DCOLS,COL});
function ensureBotRunner(){
  if(isDomino(S)){
    if(domBotRunner||!domMod)return domBotRunner;
    domBotRunner=domMod.bot.createDominoBotRunner({
      getState:()=>S,
      isBlocked:()=>dealState>0||!!zt,
      runBotStep:()=>{if(isSolo()&&isDomino(S)&&domMod)actOpt(s=>domMod.bot.executeDominoBotMove(s))}
    });
    return domBotRunner
  }
  if(isPoker(S)){
    if(pokerBotRunner||!pokerMod)return pokerBotRunner;
    pokerBotRunner=pokerMod.bot.createPokerBotRunner({
      getState:()=>S,
      isBlocked:()=>dealState>0||!!zt,
      runBotStep:()=>{if(isSolo()&&isPoker(S)&&pokerMod)actOpt(s=>pokerMod.bot.executePokerBotMove(s))}
    });
    return pokerBotRunner
  }
  if(spRunner||!spMod)return spRunner;
  spRunner=spMod.createBotRunner({
    getState:()=>S,
    activeActor,
    isBlocked:()=>dealState>0||!!zt||isSwapLocked()||swapHoldRing,
    runBotStep:()=>{if(isSolo()&&!isDomino(S)&&!isPoker(S)&&spMod)actOpt(s=>spMod.executeBotMove(s,soloHelpers()))}
  });
  return spRunner
}
const PUBLIC_URL='https://jubandewan.github.io/uno-game/';
const TURN_LIMIT_MS=30000,TURN_WARN_SEC=5;
const VOICE_API='https://uno-game-voice.jubandewan.workers.dev';
const $=s=>document.querySelector(s);
const st={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}}};
let activeGame=normalizeGameId(st.get('cardplus_game'));
let domSortMode=st.get('cardplus_domino_sort')==='balak'?'balak':'pips';
let pokerSortMode=st.get('cardplus_poker_sort')==='suit'?'suit':'rank';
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
let pid=null,authErr=null,ct,sdkMsg='Memuat Firebase…',sdkErr='';
let room=null,S=null,unsub=null,pick=null,swapPick=null,selCards=[],lastRect=null,tt,leaving=false;
const COL={R:'Merah',Y:'Kuning',G:'Hijau',B:'Biru',P:'Pink',T:'Teal',U:'Ungu',O:'Oranye'};
const LCOLS=['R','Y','G','B'],DCOLS=['P','T','U','O'];
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const toast=(m,k='')=>{const t=$('#toast');const kind=k||(/gagal|ditolak|tidak|penuh|bukan/i.test(m)?'err':/tersimpan|disalin|tersalin|terkirim|berteman|ditempel|terhubung|\+\d+/i.test(m)?'ok':'');t.textContent=m;t.className='s'+(kind?' '+kind:'');clearTimeout(tt);tt=setTimeout(()=>t.className='',2800)};
const isGuest=()=>!!(AU&&AU.isAnonymous);
const modeName=(m,g='uno')=>g==='domino'?(m==='team2v2'?'Pasangan 2v2':m==='quick'?'1 Ronde Cepat':'Gaple Individu'):g==='poker'?((pokerMod&&pokerMod.engine.POKER_MODES[m]&&pokerMod.engine.POKER_MODES[m].name)||'Capsa Banting'):(m==='express'?'Card+ Express':m==='flip'?'Card+ Flip!':m==='mercy'?'Card+ No Mercy':m==='allwild'?'Card+ All Wild':'Card+ Klasik');
const ruleName=r=>r==='house'?'House Rules':'Aturan Biasa';
const modeRuleLabel=(m,r,g='uno',dr=null)=>gameModeLabel(g,m,r,dr);
const maxPlayersOf=(m,g='uno')=>maxPlayersForGame(g,m);

/* Delegasi aturan permainan ke ES Module lazy-loaded (games/uno, games/domino, games/poker) */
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
const drawVal=fc=>ue()?ue().drawVal(fc):0;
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
  all:{n:'Load All',d:'Default. Mengunduh semua modul (UNO, Domino, Poker, Bot, Panduan & Poster) otomatis saat pertama kali dibuka agar selalu instan.'},
  lazy:{n:'Lazy + Preload',d:'Buka awal lebih ringan & hemat kuota. Modul dimuat saat dibutuhkan sambil dipreload diam-diam di latar belakang sesuai game aktif.'}
};
const LOAD_MODE_ORDER=['all','lazy'];
let loadMode=(()=>{const v=st.get('cardplus_load_mode');return LOAD_MODES[v]?v:'all'})();
let loadAllBusy=false,lazyPreloadId=null,lazyPreloadKind='';
function countLoadedMods(){
  let n=0;
  if(unoMod)n++;
  if(domMod)n++;
  if(pokerMod)n++;
  if(spMod)n++;
  if(guideMod)n++;
  if(posterLoaded)n++;
  return{done:n,total:6};
}
function loadModeStatusText(){
  const {done,total}=countLoadedMods();
  if(done>=total)return `Status: Semua modul siap (${done}/${total}) · perpindahan instan.`;
  if(loadMode==='all')return loadAllBusy?`Status: Mengunduh semua modul (${done}/${total})…`:`Status: ${done}/${total} modul termuat.`;
  return `Status: ${done}/${total} modul termuat · background preload aktif untuk ${getGameMeta(activeGame).name}.`
}
function syncLoadModeUI(){
  document.querySelectorAll('.lbtn').forEach(b=>{const on=b.dataset.lm===loadMode;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',String(on))});
  const d=$('#loadd');if(d)d.textContent=LOAD_MODES[loadMode].d;
  const s=$('#loadst');if(s)s.textContent=loadModeStatusText()
}
function cancelLazyPreload(){
  if(lazyPreloadId==null)return;
  if(lazyPreloadKind==='ric'&&typeof cancelIdleCallback==='function')cancelIdleCallback(lazyPreloadId);
  else clearTimeout(lazyPreloadId);
  lazyPreloadId=null;lazyPreloadKind=''
}
function runIdle(fn,timeout=2200,fallbackMs=900){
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
    ...GAME_ORDER.map(g=>ensureGameMod(g)),
    loadSingleplayer(),
    loadGuide(),
    loadPoster()
  ]).finally(()=>{loadAllBusy=false;syncLoadModeUI()})
}
function scheduleLazyPreload(gameId=activeGame){
  cancelLazyPreload();
  if(loadMode!=='lazy')return;
  const gid=normalizeGameId(gameId);
  runIdle(()=>{
    if(loadMode!=='lazy')return;
    ensureGameMod(gid).then(()=>{
      if(loadMode==='lazy'&&gid==='uno'&&!spMod){
        runIdle(()=>{if(loadMode==='lazy')loadSingleplayer().catch(()=>{})},2600,1200)
      }
    }).catch(()=>{})
  },2200,900)
}
function startModuleLoading(){
  setSplashProgress(24,loadMode==='all'?'Mengunduh semua modul…':'Menyiapkan Card+…');
  if(loadMode==='all')loadAllModules();
  else scheduleLazyPreload(activeGame)
}
const INTRO_STYLES={
  fan:{n:'Kipas Kartu',s:'Default · Kipas kartu game terakhir',d:'Kartu asli game terakhir (UNO, Domino, atau Poker) mekar membentuk kipas bersama logo Card+.'},
  shuffle:{n:'Kocok Cepat',s:'Tumpukan kartu saling mengocok',d:'Tumpukan kartu game terakhir meluncur saling mengocok cepat di tengah layar.'},
  minimal:{n:'Minimalis',s:'Tenang dengan ikon mengorbit',d:'Logo Card+ tampil bersih bersama 3 kartu mini mengorbit halus.'},
  flip3d:{n:'Balik Kartu 3D',s:'Putar kartu 3D 180° ke logo',d:'Kartu besar berputar 3D 180° membuka lambang Card+ di tengah layar.'},
  domino:{n:'Efek Domino',s:'5 kartu jatuh berantai cepat',d:'Deretan 5 kartu berdiri jatuh berantai memicu percikan bintang.'},
  plus:{n:'Portal Plus +',s:'Ikon + berputar & cincin cahaya',d:'Simbol + warna-warni berputar cepat dengan cincin cahaya lalu membuka ke Beranda.'},
  slam:{n:'Lempar ke Meja',s:'4 kartu meluncur dari 4 sudut',d:'4 kartu ikonik dilempar cepat dari 4 sudut ke tengah dengan pantulan empuk.'},
  adaptive:{n:'Adaptif Game',s:'Otomatis ikut tema UNO / Domino / Poker',d:'Warna latar & kartu intro menyesuaikan game terakhir yang aktif (UNO, Domino, atau Poker).'},
  off:{n:'Mati (Polos)',s:'Tanpa animasi pembuka (sebelumnya)',d:'Langsung membuka halaman tanpa layar animasi intro seperti versi sebelumnya.'}
};
const INTRO_ORDER=['fan','shuffle','minimal','flip3d','domino','plus','slam','adaptive','off'];
let introStyle=(()=>{const v=st.get('cardplus_intro');return INTRO_STYLES[v]?v:'fan'})();
let splashDone=false,splashPct=14,splashPrevTimers=[];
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
function previewIntroFullscreen(id){
  const key=INTRO_STYLES[id]?id:introStyle;
  if(key==='off'){toast('Mode Mati tidak menampilkan animasi pembuka');return}
  if(!window.__mountSplash)return;
  splashPrevTimers.forEach(t=>clearTimeout(t));splashPrevTimers=[];
  const sp=$('#splash');if(!sp)return;
  const ctx=window.__getSplashCtx?window.__getSplashCtx():{game:activeGame,mode:'',domTheme:''};
  window.__mountSplash(key,ctx.game,'Pratinjau: '+INTRO_STYLES[key].n+'…',ctx.mode,ctx.domTheme);
  const setP=(p,txt)=>{const f=$('#spFill'),m=$('#spMsg');if(f)f.style.transform=`scaleX(${p})`;if(m&&txt)m.textContent=txt};
  requestAnimationFrame(()=>setP(0.28));
  splashPrevTimers.push(setTimeout(()=>setP(0.72,'Memuat modul…'),360));
  splashPrevTimers.push(setTimeout(()=>setP(1,'Siap dimainkan!'),880));
  splashPrevTimers.push(setTimeout(()=>{sp.classList.add('sp-out')},1280));
  splashPrevTimers.push(setTimeout(()=>{sp.hidden=true;sp.classList.remove('sp-out');sp.setAttribute('aria-hidden','true')},1700))
}
function syncIntroSettingsUI(){
  const m=INTRO_STYLES[introStyle]||INTRO_STYLES.fan;
  const nm=$('#introCurNm'),ds=$('#introCurDs');
  if(nm)nm.textContent=m.n;
  if(ds)ds.textContent=m.s
}
function openIntroPicker(){
  const d=$('#dlg');if(!d||d.firstChild)return;
  const opener=document.activeElement;
  const close=()=>{document.removeEventListener('keydown',kd);d.innerHTML='';if(opener&&opener.isConnected&&opener.focus)opener.focus()};
  const kd=e=>{if(e.key==='Escape')close()};
  const buildStage=window.__buildSplashStage||(()=>'');
  const ctx=window.__getSplashCtx?window.__getSplashCtx():{game:activeGame,mode:'',domTheme:''};
  const dk=window.__getSplashDeck?window.__getSplashDeck(ctx.game,ctx.mode,ctx.domTheme):{label:'Card+ UNO',themeCls:'sp-uno-theme'};
  const renderPick=()=>{
    const cards=INTRO_ORDER.map(id=>{
      const m=INTRO_STYLES[id],on=introStyle===id;
      const stageInner=id==='off'
        ?`<span class="ip-off-ic">${ic('motion-pause-outline')}<span>Tanpa Intro</span></span>`
        :`${buildStage(id,ctx.game,ctx.mode,ctx.domTheme)}<span class="ip-prog-mini" aria-hidden="true"><i></i></span>`;
      const extraCls=id==='adaptive'?' '+dk.themeCls:'';
      return `<button type="button" class="ip-card ${on?'sel':''}" data-iid="${id}" aria-pressed="${on}">
        <span class="ip-stage sp-${id} is-${id}${extraCls}" aria-hidden="true">${stageInner}</span>
        <span class="ip-meta"><span class="ip-head"><b>${esc(m.n)}</b>${on?'<span class="ip-tag">Aktif</span>':id==='fan'?'<span class="ip-tag" style="background:var(--pn);color:var(--mut)">Default</span>':''}</span><small>${esc(m.s)}</small></span>
      </button>`
    }).join('');
    d.innerHTML=`<div class="dov" role="dialog" aria-modal="true" aria-labelledby="ipt"><div class="dbox ipick">
      <div class="dic" aria-hidden="true">${ic('movie-open-star-outline')}</div>
      <h3 id="ipt">Animasi Pembuka Aplikasi</h3>
      <p>Pilih gaya intro (Opsi A–H atau Mati) · Kartu mengikuti game terakhir: <b>${esc(dk.label)}</b>.</p>
      <div class="ip-grid">${cards}</div>
      <div class="drow">
        <button type="button" class="p" id="ipPrev" ${introStyle==='off'?'disabled':''}>${ic('play')} Pratinjau Penuh</button>
        <button type="button" id="ipClose">Tutup</button>
      </div>
    </div></div>`;
    d.querySelectorAll('.ip-card').forEach(b=>{b.onclick=()=>{A.setIntro(b.dataset.iid);renderPick()}});
    d.querySelector('#ipPrev').onclick=()=>previewIntroFullscreen(introStyle);
    d.querySelector('#ipClose').onclick=close;
    d.querySelector('.dov').onclick=e=>{if(e.target.classList.contains('dov'))close()};
    bindScrollFades(d)
  };
  renderPick();
  document.addEventListener('keydown',kd);
  const f=d.querySelector(`.ip-card[data-iid="${introStyle}"]`)||d.querySelector('#ipClose');if(f)f.focus()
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
const rasterCache=new Map(),rasterPending=new Set();
function rasterizeUrl(url,w,h,q,key){
  if(!url||rasterCache.has(key)||rasterPending.has(key))return;
  rasterPending.add(key);
  const im=new Image();
  im.decoding='async';
  im.onload=()=>{
    try{
      const cv=document.createElement('canvas');
      cv.width=w;cv.height=h;
      const ctx=cv.getContext('2d');
      if(ctx){
        ctx.imageSmoothingEnabled=true;
        ctx.imageSmoothingQuality=w<=96?'low':'medium';
        ctx.drawImage(im,0,0,w,h);
        const done=out=>{
          if(out){
            rasterCache.set(key,out);
            document.querySelectorAll(`img[data-rk="${key}"]`).forEach(el=>{if(el.getAttribute('src')!==out)el.setAttribute('src',out)})
          }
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
    return pokerMod?pokerMod.ui.getPokerBackUrl(st):`poker_cards_assets/svg/${st.get('cardplus_poker_back')==='back_blue'?'back_blue':'back_red'}.svg`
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
  return `<div class="c back ${deckBackCls(s)} ${cls}" ${at}></div>`
}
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
function showTableFx(rel,txt='',sq=false){
  if(!GFX.act)return;
  const t=$('#tbl');if(!t||!rel)return;
  const old=t.querySelector('.afx-pop');if(old)old.remove();
  const d=document.createElement('div');
  d.className='afx-pop'+(sq?' sq':'');d.setAttribute('aria-hidden','true');
  d.innerHTML=`<img src="${IG}/${rel}" alt="" draggable="false">${txt?`<span class="afx-txt">${esc(txt)}</span>`:''}`;
  t.appendChild(d);setTimeout(()=>d.remove(),1180)
}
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
function triggerCardFx(fc,mercy,lm=null){
  if(!fc)return;
  if(fc[0]==='W'){
    const wm={WR:['arrows/arrow_reverse_burst.svg','',1],W0:['action_fx/fx_draw_burst.svg','+10'],W6:['action_fx/fx_draw_burst.svg','+6'],WF:['action_fx/fx_draw_burst.svg','+4'],WT:['action_fx/fx_draw_burst.svg','+2'],WG:['action_fx/fx_draw_burst.svg','+2'],WC:['action_fx/fx_draw_burst.svg','+C'],WS:['action_fx/fx_skip.svg',''],W2:['action_fx/fx_skip.svg',''],WV:['action_fx/fx_reverse.svg',''],WX:['arrows/arrow_swap_hands.svg','',1]}[fc];
    if(wm)showTableFx(wm[0],wm[1],!!wm[2]);
    return
  }
  const v=fc.slice(1),n=lm&&lm.n>1?lm.n:1;
  if(lm&&lm.draw>0){showTableFx('action_fx/fx_draw_burst.svg','+'+lm.draw);return}
  const vm={S:['action_fx/fx_skip.svg',n>1?n+'x':''],K:['action_fx/fx_skip_everyone.svg',n>1?n+'x':''],R:['action_fx/fx_reverse.svg',n>1?n+'x':''],M:['action_fx/fx_discard_all.svg',n>1?n+'x':''],A:['action_fx/fx_draw_burst.svg','+'+n],D:['action_fx/fx_draw_burst.svg','+'+(2*n)],F:['action_fx/fx_draw_burst.svg','+'+(4*n)],E:['action_fx/fx_draw_burst.svg','+'+(5*n)]}[v];
  if(vm)showTableFx(vm[0],vm[1]);
  else if(mercy&&v==='0')showTableFx('arrows/arrow_pass_circle.svg',n>1?n+'x':'',true);
  else if(mercy&&v==='7')showTableFx('arrows/arrow_swap_hands.svg','',true)
}
const preloadedModes=new Set();
function preloadDeck(mode){
  const m=MODE_DIR[mode]?mode:'classic',tier=GFX_TIERS[GFX.q]||GFX_TIERS.high,pk=m+':'+GFX.q;
  if(preloadedModes.has(pk))return;
  preloadedModes.add(pk);
  const cardUrls=new Set(),extraUrls=new Set();
  if(m!=='flip')cardUrls.add(MODE_DIR[m]+'/back.svg');
  if(!unoMod||!unoMod.engine)return;
  const eng=unoMod.engine;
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
    while(budget>0&&ei<eList.length){
      const im=new Image();im.decoding='async';im.src=eList[ei++];budget--
    }
    if(ci<cList.length||ei<eList.length)sched(step)
  };
  sched(step)
}
let turnInt=0;
let turnState={key:'',seq:-1,deadline:0,pausedMs:0,lastSec:-1,warned:false,autoFired:false,busy:false};
function stopTurnTimer(){
  if(turnInt){clearInterval(turnInt);turnInt=0}
  turnState={key:'',seq:-1,deadline:0,pausedMs:0,lastSec:-1,warned:false,autoFired:false,busy:false}
}
function turnKeyOf(s){
  if(!s||s.status!=='playing')return '';
  const a=activeActor(s);
  return `${room}|${s.tSeq||0}|${s.turn}|${a?a.id:''}|${s.drew?1:0}|${s.needCol?1:0}|${s.roul?1:0}`
}
function turnRemainingMs(){
  if(!turnState.key)return TURN_LIMIT_MS;
  if(turnState.pausedMs>0&&(dealState>0||zt))return turnState.pausedMs;
  return Math.max(0,turnState.deadline-Date.now())
}
function resumeTurnTimerIfReady(){
  if(turnState.key&&turnState.pausedMs>0&&dealState===0&&!zt){
    turnState.deadline=Date.now()+turnState.pausedMs;
    turnState.pausedMs=0;
    updateTurnTimerUI()
  }
}
function syncTurnTimer(prev,cur){
  if(!room||!cur||cur.status!=='playing'){stopTurnTimer();return}
  const k=turnKeyOf(cur);
  if(k!==turnState.key){
    let rem=TURN_LIMIT_MS;
    const isFreshLive=prev&&prev.status==='playing';
    const isRoundStart=prev&&prev.status!=='playing';
    if(!isFreshLive&&!isRoundStart&&cur.tAt>0){
      const el=Date.now()-cur.tAt;
      if(el>=0&&el<TURN_LIMIT_MS+10000)rem=Math.max(0,TURN_LIMIT_MS-el)
    }
    const pauseNow=(dealState>0||!!zt)&&rem>0;
    turnState={key:k,seq:cur.tSeq||0,deadline:Date.now()+rem,pausedMs:pauseNow?rem:0,lastSec:-1,warned:false,autoFired:false,busy:false}
  }
  if(!turnInt)turnInt=setInterval(tickTurnTimer,200)
}
async function runAutoTimeout(code,expectedSeq){
  if(isSolo()){
    actOpt(s=>autoTimeoutMove(s,expectedSeq));
    if(turnState.seq===expectedSeq)turnState.busy=false;
    return
  }
  if(!code||!db)return;
  try{
    await runTransaction(db,async t=>{
      const ref=doc(db,'rooms',code),sn=await t.get(ref);
      if(!sn.exists())return;
      const s=sn.data();
      if(autoTimeoutMove(s,expectedSeq))t.set(ref,s)
    })
  }catch{
    setTimeout(()=>{if(turnState.seq===expectedSeq){turnState.autoFired=false;turnState.busy=false}},1500)
  }finally{
    if(turnState.seq===expectedSeq)turnState.busy=false
  }
}
let timerUiSig='';
function updateTurnTimerUI(force=false){
  if(!room||!S||S.status!=='playing'){timerUiSig='';return}
  const remMs=turnRemainingMs(),sec=Math.ceil(remMs/1000),pct=Math.max(0,Math.min(100,remMs/TURN_LIMIT_MS*100));
  const actor=activeActor(S),isMe=!!(actor&&actor.id===pid),warn=sec<=TURN_WARN_SEC;
  const bar=$('#tbarf');
  if(bar){
    bar.style.width=pct.toFixed(1)+'%';
    bar.classList.toggle('warn',warn)
  }
  const sig=`${sec}|${warn?1:0}|${isMe?1:0}|${descMode}`;
  if(!force&&sig===timerUiSig)return;
  timerUiSig=sig;
  const pill=$('#ttimer');
  if(pill){
    const txt=sec+'d';
    const sp=pill.querySelector('span');
    if(sp)sp.textContent=txt;else pill.textContent=txt;
    pill.classList.toggle('warn',warn);
    pill.classList.toggle('mine',isMe)
  }
  const seatCd=$('#tseat');
  if(seatCd){
    seatCd.textContent=sec+'s';
    seatCd.classList.toggle('warn',warn)
  }
  document.querySelectorAll('[data-tcd]').forEach(el=>{
    el.textContent=sec+'d';
    el.classList.toggle('warn',warn)
  });
  const activeSeat=$('.sx.t');
  if(activeSeat)activeSeat.classList.toggle('twarn',warn);
  const meBox=$('.me');
  if(meBox)meBox.classList.toggle('twarn',isMe&&warn);
  const warnEl=$('#twarn');
  if(warnEl){
    if(isMe&&warn&&sec>0){
      warnEl.hidden=false;
      warnEl.textContent=descMode==='short'?`Sisa ${sec} detik!`:`Peringatan! Sisa ${sec} detik, segera keluarkan kartu!`
    }else{
      warnEl.hidden=true;
      warnEl.textContent=''
    }
  }
}
function tickTurnTimer(){
  if(!room||!S||S.status!=='playing'){stopTurnTimer();return}
  if(dealState>0||zt){
    if(!turnState.pausedMs)turnState.pausedMs=Math.max(1000,turnState.deadline-Date.now());
    turnState.deadline=Date.now()+turnState.pausedMs;
    updateTurnTimerUI();
    return
  }
  if(turnState.pausedMs>0){
    turnState.deadline=Date.now()+turnState.pausedMs;
    turnState.pausedMs=0
  }
  const overMs=Date.now()-turnState.deadline;
  const remMs=Math.max(0,-overMs),sec=Math.ceil(remMs/1000);
  updateTurnTimerUI();
  const actor=activeActor(S),isMe=!!(actor&&actor.id===pid);
  if(sec!==turnState.lastSec){
    turnState.lastSec=sec;
    if(sec<=TURN_WARN_SEC&&sec>0){
      if(isMe){
        if(!turnState.warned){
          turnState.warned=true;
          toast(`Peringatan! Sisa ${sec} detik, segera keluarkan kartu!`,'err');
          try{if(navigator.vibrate)navigator.vibrate([90,45,90])}catch{}
        }
        sfx('urgent')
      }else{
        sfx('tick',{volume:.35})
      }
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

/* ===== Firebase ===== */
let lastServerS=null,optChain=Promise.resolve(),optInFlight=0,optPending=false,optExpectedSeq=0,optExpectedStatus='',optEpoch=0,roomCreateP=null,roomCreateCode=null;
const bgLeaveMap=new Map();
async function waitRoomReady(code=room){
  if(roomCreateP&&code&&roomCreateCode===code)return await roomCreateP;
  return true
}
function trackBgLeave(code,p){
  if(!code||!p)return p;
  bgLeaveMap.set(code,p);
  p.finally(()=>{if(bgLeaveMap.get(code)===p)bgLeaveMap.delete(code)});
  return p
}
function bgCloseRoom(code){
  return trackBgLeave(code,(async()=>{
    const created=await waitRoomReady(code);
    if(!created)return true;
    const ok=await delRoom(code);
    if(!ok)toast('Gagal menutup room di server, periksa rules Firestore','err');
    return ok
  })())
}
function bgLeaveRoom(code,uid=pid){
  return trackBgLeave(code,(async()=>{
    try{
      if(!(await waitRoomReady(code)))return true;
      await runTransaction(db,async t=>{
        const ref=doc(db,'rooms',code),sn=await t.get(ref);
        if(!sn.exists())return;
        const s=sn.data();
        if(removeP(s,uid)!==false)t.set(ref,s)
      });
      return true
    }catch(e){return false}
  })())
}
const cloneState=s=>!s?null:(typeof structuredClone==='function'?structuredClone(s):JSON.parse(JSON.stringify(s)));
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
    if(pa.id===pid){
      for(let j=0;j<pa.hand.length;j++)if(pa.hand[j]!==pb.hand[j])return false
    }
  }
  return true
}
function applyRoomState(prev,next,{optimistic=false,skipFx=false}={}){
  S=next;
  if(S.status!=='playing'){dealState=0;clearSwapAnim()}
  else{
    const lg=gameOfState(S),lm=S.mode||(lg==='domino'?'gaple':lg==='poker'?'capsa':'classic');
    st.set('cardplus_last_played',lg);
    st.set('cardplus_last_mode',lm);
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
  if(willSwap){
    swapHoldRing=true;
    deferredRingTa=turnAnim
  }else if(swapHoldRing&&prev&&S&&prev.turn!==S.turn){
    clearSwapAnim()
  }
  if(!optimistic){try{recordGame(S)}catch(e){console.error(e)}}
  try{
    render();
    if(!skipFx)fx(prev,S);
    if(swapHoldRing&&!activeSwapClean)flushDeferredRing()
  }catch(e){
    if(swapHoldRing&&!activeSwapClean)flushDeferredRing();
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
  optInFlight++;
  optPending=true;
  optExpectedSeq=opt.tSeq||0;
  optExpectedStatus=opt.status||'';
  applyRoomState(prev,opt,{optimistic:true,skipFx:false});
  const run=()=>new Promise(resolve=>{
    if(myEpoch!==optEpoch||room!==code){
      optInFlight=Math.max(0,optInFlight-1);
      resolve(false);return
    }
    act(fn,code).then(ok=>{
      optInFlight=Math.max(0,optInFlight-1);
      if(!ok&&room===code){
        optEpoch++;optPending=false;optExpectedSeq=0;optExpectedStatus='';
        if(lastServerS&&S!==lastServerS){
          const bad=S;
          applyRoomState(bad,cloneState(lastServerS),{optimistic:false,skipFx:true})
        }
      }else if(ok&&optInFlight===0&&room===code){
        if(!optPending){
          optExpectedSeq=0;optExpectedStatus=''
        }else if(lastServerS&&sameGameView(S,lastServerS)){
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
  try{const q=await getDocs(collection(db,'rooms',c,'chat'));await Promise.all(q.docs.map(d=>deleteDoc(doc(db,'rooms',c,'chat',d.id))))}catch(e){}
  try{await deleteDoc(doc(db,'rooms',c));return true}catch(e){return false}
};
function attachRoomSub(code){
  unsub&&unsub();
  unsub=onSnapshot(doc(db,'rooms',code),sn=>{
    const prev=S;
    if(!sn.exists()){const l=leaving;detach();if(!l)toast('Room ditutup oleh host');return}
    const srv=sn.data();
    lastServerS=cloneState(srv);
    const gId=gameOfState(srv);
    if(!getLoadedGameModule(gId)){
      ensureGameMod(gId).then(()=>{if(room===code&&lastServerS)applyRoomState(S,cloneState(lastServerS),{optimistic:false,skipFx:true})}).catch(e=>{toast('Gagal memuat modul game: '+(e&&e.message||e),'err')});
      return
    }
    if(!srv.players.some(p=>p.id===pid)){const l=leaving;detach();if(!l)toast('Kamu tidak lagi berada di room');return}
    if(!rcUn)listenRoomChat(code);
    if(optInFlight>0&&S&&srv.players.length===S.players.length&&((srv.status==='playing'&&((S.status==='playing'&&(srv.tSeq||0)<optExpectedSeq)||(S.status==='finished'&&(srv.tSeq||0)<=optExpectedSeq)))||(srv.status==='lobby'&&((S.status==='lobby'&&optExpectedStatus==='lobby'&&!sameGameView(S,srv))||(S.status==='playing'&&optExpectedStatus==='playing')))||(srv.status==='finished'&&S.status==='lobby'&&optExpectedStatus==='lobby'))){
      try{recordGame(srv)}catch(e){console.error(e)}
      return
    }
    if(optPending&&S&&sameGameView(S,srv)){
      S=srv;optPending=false;
      if(optInFlight===0){optExpectedSeq=0;optExpectedStatus=''}
      try{recordGame(S)}catch(e){console.error(e)}
      return
    }
    const sameSeqReconcile=!!(optPending&&S&&(srv.tSeq||0)===optExpectedSeq&&srv.status===optExpectedStatus);
    optPending=false;
    if(optInFlight===0||!S||(srv.tSeq||0)>optExpectedSeq||srv.status!==optExpectedStatus){
      optExpectedSeq=0;optExpectedStatus=''
    }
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
function detach(){if(spRunner)spRunner.stop();if(domBotRunner)domBotRunner.stop();if(pokerBotRunner)pokerBotRunner.stop();if(domMod&&domMod.ui.cancelDominoDealAnim)domMod.ui.cancelDominoDealAnim();if(domMod&&domMod.ui.resetDominoViewState)domMod.ui.resetDominoViewState();if(pokerMod&&pokerMod.ui.cancelPokerDealAnim)pokerMod.ui.cancelPokerDealAnim();if(pokerMod&&pokerMod.ui.resetPokerViewState)pokerMod.ui.resetPokerViewState();domSelIdx=null;pokerSel=[];pokerHintIdx=0;cangkulDrawLock=false;cancelCardDrag();clearSwapAnim();if(hsRO){hsRO.disconnect();hsROEl=null}syncClimax(null);stopTurnTimer();clearDrawTimers();cancelAnimationFrame(ringRaf);ringSpinning=false;dealState=0;voiceLeave();unsub&&unsub();unsub=null;rcUn&&rcUn();rcUn=null;rcMsgs=[];rcUnread=0;if(PN().firstChild){stopSubPnl();PN().innerHTML='';rcOpen=false;curTab='main'}leaving=false;room=null;S=null;lastServerS=null;optInFlight=0;optPending=false;optExpectedSeq=0;optExpectedStatus='';optEpoch++;optChain=Promise.resolve();gameDomCache={};document.querySelectorAll('.throw-fly').forEach(x=>x.remove());pick=null;swapPick=null;selCards=[];lastRect=null;turnAnim=null;st.set('room',null);render()}
const myName=()=>{if(!pid){toast('Menghubungkan ke server…');return null}if(!ME){toast('Lengkapi profil dulu');return null}return ME.name};

function openGameCatalog(){
  const d=$('#dlg');if(!d||d.firstChild)return;
  const opener=document.activeElement;
  const close=()=>{document.removeEventListener('keydown',kd);d.innerHTML='';if(opener&&opener.isConnected&&opener.focus)opener.focus()};
  const kd=e=>{if(e.key==='Escape')close()};
  const cards=GAME_ORDER.map(id=>{
    const g=GAMES[id],cur=activeGame===id;
    return `<button type="button" class="gcat-card ${cur?'cur':''}" data-gid="${id}">
      <span class="game-cur-th ${g.accent}"><img src="${g.thumb}" alt="" draggable="false"></span>
      <span class="gcat-card-body">
        <span class="gcat-head"><b>${esc(g.name)}</b>${cur?'<span class="mact">Aktif</span>':''}</span>
        <p>${esc(g.desc)}</p>
        <span class="gcat-tags">${g.highlights.map(h=>`<span class="gcat-tag">${esc(h)}</span>`).join('')}</span>
      </span>
    </button>`
  }).join('');
  d.innerHTML=`<div class="dov" role="dialog" aria-modal="true" aria-labelledby="gcatT"><div class="dbox gcat">
    <div class="dic" aria-hidden="true">${ic('gamepad-variant-outline')}</div>
    <h3 id="gcatT">Katalog Permainan Card+</h3>
    <p>Pilih permainan kartu yang ingin kamu mainkan. Modul game dimuat ringan sesuai pilihanmu.</p>
    <div class="gcat-list">${cards}</div>
    <div class="drow"><button type="button" id="gcatNo">Tutup</button></div>
  </div></div>`;
  d.querySelectorAll('[data-gid]').forEach(b=>{b.onclick=()=>{close();A.setGame(b.dataset.gid)}});
  d.querySelector('#gcatNo').onclick=close;
  d.querySelector('.dov').onclick=e=>{if(e.target.classList.contains('dov'))close()};
  document.addEventListener('keydown',kd);
  bindScrollFades(d);
  const f=d.querySelector(`[data-gid="${activeGame}"]`)||d.querySelector('#gcatNo');if(f)f.focus()
}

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
      pm.ui.openPokerModePicker({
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
  const d=$('#dlg');if(d.firstChild)return;
  const soloPick=forSolo||(forLobby&&isSolo());
  const cur=forLobby?(S.mode||'classic'):null;
  const tooManyForEx=forLobby&&!soloPick&&S.players.length>4;
  const opener=savedOpener||document.activeElement;
  const close=()=>{document.removeEventListener('keydown',kd);d.innerHTML='';if(opener&&opener.isConnected&&opener.focus)opener.focus()};
  const kd=e=>{if(e.key==='Escape')close()};
  const tag=m=>cur===m?'<span class="mact">Aktif</span>':'';
  const pwField=(forLobby||soloPick)?'':`<div class="pwbox"><label class="mut" for="rpw">${ic('lock-outline')} Password room <small>(opsional)</small></label><div class="pwrow"><input id="rpw" type="password" maxlength="20" placeholder="Kosongkan jika tanpa password" autocomplete="new-password" value="${esc(savedPw)}"><button type="button" class="ib pwvis" id="rpwv" aria-label="Tampilkan password" title="Tampilkan password">${ic('eye')}</button></div><small class="mut">Pemain yang masuk lewat link undangan langsung masuk tanpa password.</small></div>`;
  const gmMeta=getGameMeta('uno');
  d.innerHTML=`<div class="dov" role="dialog" aria-modal="true" aria-labelledby="mdt"><div class="dbox mpick">
    <div class="dic" aria-hidden="true">${ic(soloPick&&!forLobby?'robot-happy':'cards-playing')}</div>
    <h3 id="mdt">${forLobby?'Ganti Mode &amp; Aturan':(soloPick?gmMeta.pickerTitleSolo:gmMeta.pickerTitleMulti)}</h3>
    <p>${forLobby?'Pilih mode permainan, lalu tentukan peraturannya untuk room ini.':(soloPick?'Pilih mode permainan untuk melawan Bot AI (bisa tambah bot hingga batas maksimal mode).':'Pilih jenis permainan Card+, lalu pilih peraturan room Multiplayer barumu.')}</p>
    ${pwField}
    <div class="mopts">
      <button type="button" class="mopt cl ${cur==='classic'?'cur':''}" id="mcl" ${cur==='classic'?'aria-current="true"':''}><span class="mic" aria-hidden="true">${ic('cards')}</span><span><b>Card+ Klasik</b><small>Aturan klasik 108 kartu · maks. 10 pemain (9 bot): +2, +4, Skip, Reverse, Wild.</small></span>${tag('classic')}</button>
      <button type="button" class="mopt ex ${cur==='express'?'cur':''}" id="mex" ${tooManyForEx?'disabled':''} ${cur==='express'?'aria-current="true"':''}><span class="mic" aria-hidden="true">${ic('flash')}</span><span><b>Card+ Express</b><small>${tooManyForEx?'Maksimal 4 pemain (saat ini '+S.players.length+' pemain).':'Cepat! 56 kartu, maks. 4 pemain (3 bot), 5 kartu awal, +1, Wild +2 &amp; target 250 poin.'}</small></span>${tag('express')}</button>
      <button type="button" class="mopt fl ${cur==='flip'?'cur':''}" id="mfl" ${cur==='flip'?'aria-current="true"':''}><span class="mic" aria-hidden="true">${ic('sync')}</span><span><b>Card+ Flip!</b><small>112 kartu 2 sisi Light &amp; Dark · maks. 10 pemain (9 bot), Flip, +1/+5 &amp; Skip Semua.</small></span>${tag('flip')}</button>
      <button type="button" class="mopt nm ${cur==='mercy'?'cur':''}" id="mnm" ${cur==='mercy'?'aria-current="true"':''}><span class="mic" aria-hidden="true">${ic('fire')}</span><span><b>Card+ No Mercy</b><small>168 kartu brutal · maks. 10 pemain (9 bot)! Tumpuk +, Swap 7, Pass 0, Roulette &amp; 25+ gugur.</small></span>${tag('mercy')}</button>
      <button type="button" class="mopt aw ${cur==='allwild'?'cur':''}" id="maw" ${cur==='allwild'?'aria-current="true"':''}><span class="mic" aria-hidden="true"><img src="${IG}/color_indicators/wild_wheel_light.svg" alt="" width="28" height="28" style="width:28px;height:28px;display:block"></span><span><b>Card+ All Wild</b><small>112 kartu Wild bebas warna · maks. 10 pemain (9 bot): Skip Two, Targeted +2, Forced Swap.</small></span>${tag('allwild')}</button>
    </div>
    <div class="drow"><button type="button" id="mno">Batal</button></div>
  </div></div>`;
  const rpw=d.querySelector('#rpw'),rpwv=d.querySelector('#rpwv');
  if(rpw&&rpwv){rpwv.onclick=()=>{const show=rpw.type==='password';rpw.type=show?'text':'password';rpwv.innerHTML=ic(show?'eye-off':'eye');rpwv.setAttribute('aria-label',show?'Sembunyikan password':'Tampilkan password')}}
  const choose=m=>{
    const pw=rpw?rpw.value.trim().slice(0,20):'';
    document.removeEventListener('keydown',kd);
    d.innerHTML='';
    openRulesPicker(m,{forLobby,forSolo:soloPick,pw,opener})
  };
  d.querySelector('#mno').onclick=close;
  d.querySelector('#mcl').onclick=()=>choose('classic');
  d.querySelector('#mex').onclick=()=>choose('express');
  d.querySelector('#mfl').onclick=()=>choose('flip');
  d.querySelector('#mnm').onclick=()=>choose('mercy');
  d.querySelector('#maw').onclick=()=>choose('allwild');
  d.querySelector('.dov').onclick=e=>{if(e.target.classList.contains('dov'))close()};
  document.addEventListener('keydown',kd);
  d.querySelector('#mcl').focus()
}

function openRulesPicker(mode='classic',{forLobby=false,forSolo=false,pw='',opener=null,fromBadge=false}={}){
  if(!forLobby&&!forSolo&&!myName())return;
  if(forSolo&&!ME){toast('Lengkapi profil dulu');return}
  if(forLobby&&(!S||S.host!==pid||S.status!=='lobby'))return;
  const d=$('#dlg');if(d.firstChild)return;
  const curMode=forLobby?(S.mode||'classic'):null;
  const curRules=forLobby?(S.rules==='house'&&curMode!=='allwild'?'house':'standard'):null;
  const noHouse=mode==='allwild';
  const modeCls=mode==='express'?'ex':mode==='flip'?'fl':mode==='mercy'?'nm':mode==='allwild'?'aw':'';
  const modeIc=mode==='express'?'flash':mode==='flip'?'sync':mode==='mercy'?'fire':mode==='allwild'?'cards-playing':'cards';
  const backOpener=opener||document.activeElement;
  const close=()=>{document.removeEventListener('keydown',kd);d.innerHTML='';if(backOpener&&backOpener.isConnected&&backOpener.focus)backOpener.focus()};
  const kd=e=>{if(e.key==='Escape')close()};
  const tag=r=>(forLobby&&curMode===mode&&curRules===r)?'<span class="mact">Aktif</span>':'';
  d.innerHTML=`<div class="dov" role="dialog" aria-modal="true" aria-labelledby="rdt"><div class="dbox mpick rpick">
    <div class="dic" aria-hidden="true">${ic('layers-triple')}</div>
    <h3 id="rdt">Pilih Peraturan Permainan</h3>
    <div class="rctx"><span class="mbadge ${modeCls}">${ic(modeIc)} ${esc(modeName(mode))}</span></div>
    <p>Tentukan gaya bermain yang dipakai untuk mode ini.</p>
    <div class="ropts">
      <button type="button" class="ropt std ${forLobby&&curMode===mode&&curRules==='standard'?'cur':''}" id="rstd" ${forLobby&&curMode===mode&&curRules==='standard'?'aria-current="true"':''}>
        <span class="ric" aria-hidden="true">${ic('cards-outline')}</span>
        <span class="rbody">
          <span class="rhead"><b>Aturan Biasa</b>${tag('standard')}</span>
          <small>Mainkan 1 kartu per giliran sesuai aturan standar ${esc(modeName(mode))}.</small>
        </span>
      </button>
      <button type="button" class="ropt hr ${forLobby&&curMode===mode&&curRules==='house'?'cur':''}" id="rhouse" ${noHouse?'disabled':''} ${forLobby&&curMode===mode&&curRules==='house'?'aria-current="true"':''}>
        <span class="ric" aria-hidden="true">${ic('layers-triple')}</span>
        <span class="rbody">
          <span class="rhead"><b>House Rules</b>${tag('house')}</span>
          ${noHouse
            ?'<small>Tidak tersedia untuk Card+ All Wild karena seluruh kartu di mode ini adalah kartu Wild.</small>'
            :`<small>Keluarkan beberapa kartu sekaligus dalam 1 giliran jika angka atau aksinya sama, meski beda warna.</small>
              <ul class="rlist">
                <li>Berlaku untuk kartu angka dan kartu aksi berwarna (kecuali kartu hitam atau Wild).</li>
                <li>Efek kartu aksi ditumpuk sesuai jumlah kartu (mis. 2x +2 menjadi +4, 2x Skip melewati 2 pemain).</li>
                <li>Kartu paling bawah harus cocok dengan kartu di meja; warna kartu paling atas menentukan warna berikutnya.</li>
              </ul>`}
        </span>
      </button>
    </div>
    <div class="drow">${fromBadge?'':`<button type="button" id="rback">${ic('arrow-left')} Kembali</button>`}<button type="button" id="rno">Batal</button></div>
  </div></div>`;
  const chooseRules=rules=>{
    const safeRules=noHouse?'standard':rules;
    close();
    if(forLobby){
      if(mode!==curMode||safeRules!==curRules)A.setMode(mode,safeRules)
    }else if(forSolo){
      A.createSolo(mode,safeRules)
    }else{
      A.createMode(mode,pw,safeRules)
    }
  };
  const backBtn=d.querySelector('#rback');
  if(backBtn)backBtn.onclick=()=>{document.removeEventListener('keydown',kd);d.innerHTML='';openModePicker(forLobby,pw,backOpener,forSolo)};
  d.querySelector('#rno').onclick=close;
  d.querySelector('#rstd').onclick=()=>chooseRules('standard');
  d.querySelector('#rhouse').onclick=()=>chooseRules('house');
  d.querySelector('.dov').onclick=e=>{if(e.target.classList.contains('dov'))close()};
  document.addEventListener('keydown',kd);
  d.querySelector('#rstd').focus()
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
      if(hashRoomPw(code,val)!==expectedHash){
        err.textContent='Password room salah, coba lagi';sfx('err');
        box.classList.remove('dg');void box.offsetWidth;box.classList.add('dg');
        inp.select();inp.focus();return
      }
      done(true)
    };
    d.querySelector('#pwno').onclick=()=>done(false);
    d.querySelector('#pwok').onclick=submit;
    inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submit()}};
    d.querySelector('.dov').onclick=e=>{if(e.target.classList.contains('dov'))done(false)};
    document.addEventListener('keydown',kd);
    inp.focus()
  })
}

async function joinCode(code,opts={}){
  const name=myName();if(!name)return false;
  code=(code||'').trim().toUpperCase();
  if(code.length!==4){toast('Kode room terdiri dari 4 huruf');return false}
  if(room===code){toast('Kamu sudah berada di room ini');return true}
  if(room&&S&&!S.solo&&S.host===pid){toast('Tutup room saat ini dulu sebelum pindah ke room lain');return false}
  const pendingBg=bgLeaveMap.get(code);
  if(pendingBg)await pendingBg;
  let snap;
  try{snap=await getDoc(doc(db,'rooms',code))}
  catch(e){toast('Gagal memeriksa room: '+(e.code||e.message));sfx('err');return false}
  if(!snap.exists()){toast('Room tidak ditemukan');sfx('err');return false}
  const rData=snap.data();
  const roomGame=gameOfState(rData);
  try{await ensureGameMod(roomGame)}catch(e){toast('Gagal memuat modul game '+roomGame+': '+(e&&e.message||e),'err');sfx('err');return false}
  const alreadyIn=Array.isArray(rData.pids)&&rData.pids.includes(pid);
  const maxP=maxPlayersOf(rData.mode,roomGame);
  if(!alreadyIn&&rData.players&&rData.players.length>=maxP){toast(`Room penuh (maks. ${maxP} pemain)`);sfx('err');return false}
  const invToken=(opts&&opts.inv)||'';
  const linkBypass=!!(invToken&&rData.inv&&invToken===rData.inv);
  let pwVerified=alreadyIn||!rData.locked||linkBypass;
  if(!pwVerified){
    pwVerified=await askRoomPassword(code,rData.pwHash||'');
    if(!pwVerified)return false
  }
  if(room){if(S&&S.solo)detach();else{leaving=true;await act(s=>removeP(s,pid));detach()}}
  let joinedState=null;
  const done=await act(s=>{
    if(s.pids.includes(pid)){joinedState=cloneState(s);return false}
    if(s.locked&&!(invToken&&s.inv&&invToken===s.inv)&&!pwVerified)throw'Room memerlukan password';
    const mp=maxPlayersOf(s.mode,gameOfState(s));
    if(s.players.length>=mp)throw`Room penuh (maks. ${mp} pemain)`;
    const np={id:pid,name,hand:[],c:ME.color,w:s.status==='lobby'?0:1};
    if(isDomino(s))np.team=s.players.length%2;
    s.players.push(np);s.pids.push(pid);
    joinedState=cloneState(s)
  },code);
  if(done){
    pastedInv=null;
    enter(code,joinedState);
    if(opts&&opts.fromLink&&rData.locked&&linkBypass)toast('Berhasil gabung lewat link (tanpa password)','ok');
    return true
  }
  return false
}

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
      const [um,SP]=await Promise.all([ensureGameMod('uno'),loadSingleplayer()]);
      unoMod=um;
      const myId=pid||'solo_me';
      if(!pid)pid=myId;
      const diff=SP.loadSoloDiff(st);
      const init=SP.createSingleplayerRoom({hostId:pid,hostName:ME.name,hostColor:ME.color||'#2f6fdb',mode,rules,botCount:3,diff,maxPlayersOf});
      init.game='uno';
      ensureBotRunner();
      enter('SOLO',init,{deferSub:true});
      toast('Mode Singleplayer siap · atur jumlah bot lalu mulai!','ok');
      return true
    }catch(e){
      toast('Gagal memuat Singleplayer: '+(e&&e.message||e),'err');
      sfx('err');return false
    }
  },
  async createDominoSolo(mode='gaple',domRules=null){
    if(!ME){toast('Lengkapi profil dulu');return false}
    try{
      const dm=await ensureGameMod('domino');
      const myId=pid||'solo_me';
      if(!pid)pid=myId;
      const diff=dm.bot.loadSoloDiff(st);
      const init=dm.bot.createDominoSoloRoom({hostId:pid,hostName:ME.name,hostColor:ME.color||'#2f6fdb',mode,domRules,botCount:3,diff});
      ensureBotRunner();
      enter('SOLO',init,{deferSub:true});
      toast('Domino Singleplayer siap · atur bot lalu mulai!','ok');
      return true
    }catch(e){
      toast('Gagal memuat Domino Singleplayer: '+(e&&e.message||e),'err');
      sfx('err');return false
    }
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
      if(locked)toast('Room Domino berpassword dibuat · bagikan link agar teman langsung masuk','ok');
      else toast('Room Domino Gaple dibuat!','ok');
      roomCreateCode=code;
      const p=setDoc(doc(db,'rooms',code),base).then(()=>{
        if(roomCreateP===p){roomCreateP=null;roomCreateCode=null}
        if(room!==code||myEpoch!==optEpoch||leaving)return true;
        st.set('room',code);
        attachRoomSub(code);
        return true
      }).catch(e=>{
        if(roomCreateP===p){roomCreateP=null;roomCreateCode=null}
        if(room===code&&myEpoch===optEpoch){detach();toast('Gagal membuat room: '+(e.code||e.message));sfx('err')}
        return false
      });
      roomCreateP=p;
      return await p
    }catch(e){toast('Gagal membuat room Domino: '+(e&&e.message||e),'err');sfx('err');return false}
  },
  async setDominoMode(mode,domRules){
    if(!domMod)return;
    const ok=await actOpt(s=>{
      if(s.host!==pid||s.status!=='lobby'||!isDomino(s))throw'Hanya host di lobi yang bisa mengganti mode';
      s.mode=mode;s.domRules=domMod.engine.normalizeDomRules(domRules);
      if(s.solo)domMod.bot.syncBotsForMode(s,mode);
      domMod.engine.assignTeams(s);
      s.scores={};s.teamScores=[0,0];s.round=1;s.prevWinnerId=null;s.matchOver=false
    });
    if(ok)toast('Diubah ke '+modeRuleLabel(mode,'standard','domino',domRules),'ok')
  },
  async createPokerSolo(mode='capsa',pokerRules=null,cangkulanConfig=null){
    if(!ME){toast('Lengkapi profil dulu');return false}
    try{
      const pm=await ensureGameMod('poker');
      const myId=pid||'solo_me';
      if(!pid)pid=myId;
      const diff=pm.bot.loadSoloDiff(st);
      const init=pm.bot.createPokerSoloRoom({hostId:pid,hostName:ME.name,hostColor:ME.color||'#2f6fdb',mode,pokerRules,cangkulanConfig,diff});
      ensureBotRunner();
      enter('SOLO',init,{deferSub:true});
      toast(mode==='cangkulan'?'Cangkulan Singleplayer siap · atur 2–6 pemain lalu mulai!':'Capsa Banting Singleplayer siap · atur 2–4 pemain lalu mulai!','ok');
      return true
    }catch(e){
      toast('Gagal memuat Poker Singleplayer: '+(e&&e.message||e),'err');
      sfx('err');return false
    }
  },
  async createPokerMulti(mode='capsa',pw='',pokerRules=null,cangkulanConfig=null){
    const name=myName();if(!name)return false;
    try{
      const pm=await ensureGameMod('poker');
      const code=Array.from({length:4},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.random()*24|0]).join('');
      const cleanPw=String(pw||'').trim().slice(0,20),locked=cleanPw.length>0,inv=mkInvToken();
      const base=mode==='cangkulan'
        ?pm.cangkulan.createCangkulanRoom({hostId:pid,hostName:name,hostColor:ME.color,cangkulanConfig,locked,pwHash:locked?hashRoomPw(code,cleanPw):'',inv,solo:false})
        :pm.engine.createPokerRoom({hostId:pid,hostName:name,hostColor:ME.color,mode,pokerRules,locked,pwHash:locked?hashRoomPw(code,cleanPw):'',inv,solo:false});
      enter(code,base,{deferSub:true});
      const myEpoch=optEpoch;
      if(locked)toast('Room Poker berpassword dibuat · bagikan link agar teman langsung masuk','ok');
      else toast(mode==='cangkulan'?'Room Cangkulan dibuat!':'Room Capsa Banting dibuat!','ok');
      roomCreateCode=code;
      const p=setDoc(doc(db,'rooms',code),base).then(()=>{
        if(roomCreateP===p){roomCreateP=null;roomCreateCode=null}
        if(room!==code||myEpoch!==optEpoch||leaving)return true;
        st.set('room',code);
        attachRoomSub(code);
        return true
      }).catch(e=>{
        if(roomCreateP===p){roomCreateP=null;roomCreateCode=null}
        if(room===code&&myEpoch===optEpoch){detach();toast('Gagal membuat room: '+(e.code||e.message));sfx('err')}
        return false
      });
      roomCreateP=p;
      return await p
    }catch(e){toast('Gagal membuat room Poker: '+(e&&e.message||e),'err');sfx('err');return false}
  },
  async setPokerMode(mode,pokerRules,cangkulanConfig=null){
    if(!pokerMod)return;
    let trimmed=0;
    const ok=await actOpt(s=>{
      if(s.host!==pid||s.status!=='lobby'||!isPoker(s))throw'Hanya host di lobi yang bisa mengganti mode';
      const maxP=maxPlayersOf(mode,'poker');
      if(s.solo&&pokerMod.bot&&pokerMod.bot.trimBotsForPokerMode){
        trimmed=pokerMod.bot.trimBotsForPokerMode(s,mode)
      }else if(s.players.length>maxP){
        throw`${modeName(mode,'poker')} maksimal ${maxP} pemain`
      }
      const pr=pokerMod.engine.normalizePokerRules(pokerRules||s.pokerRules);
      const ckCfg=pokerMod.cangkulan.normalizeCangkulanConfig(cangkulanConfig||s.config||s.cangkulanConfig,Math.max(2,s.players.length));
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
    if(isDomino(S)){
      if(!domMod)return;
      actOpt(s=>{const r=domMod.bot.addBotToState(s);if(!r.ok){err=r.reason;return false}});
      if(err){toast(err);sfx('err')}
      return
    }
    if(isPoker(S)){
      if(!pokerMod)return;
      actOpt(s=>{const r=pokerMod.bot.addBotToState(s);if(!r.ok){err=r.reason;return false}});
      if(err){toast(err);sfx('err')}
      return
    }
    if(!spMod)return;
    actOpt(s=>{
      const r=spMod.addBotToState(s,maxPlayersOf);
      if(!r.ok){err=r.reason;return false}
    });
    if(err){toast(err);sfx('err')}
  },
  removeBot(botId=null){
    if(!isSolo()||!S||S.status!=='lobby')return;
    let err='';
    if(isDomino(S)){
      if(!domMod)return;
      actOpt(s=>{const r=domMod.bot.removeBotFromState(s,botId);if(!r.ok){err=r.reason;return false}});
      if(err){toast(err);sfx('err')}
      return
    }
    if(isPoker(S)){
      if(!pokerMod)return;
      actOpt(s=>{const r=pokerMod.bot.removeBotFromState(s,botId);if(!r.ok){err=r.reason;return false}});
      if(err){toast(err);sfx('err')}
      return
    }
    if(!spMod)return;
    actOpt(s=>{
      const r=spMod.removeBotFromState(s,botId);
      if(!r.ok){err=r.reason;return false}
    });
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
    if(isDomino(S)){
      if(!domMod||!domMod.bot.BOT_DIFFS[diff])return;
      domMod.bot.saveSoloDiff(diff,st);
      actOpt(s=>{s.diff=diff});
      return
    }
    if(isPoker(S)){
      if(!pokerMod||!pokerMod.bot.BOT_DIFFS[diff])return;
      pokerMod.bot.saveSoloDiff(diff,st);
      actOpt(s=>{s.diff=diff});
      return
    }
    if(!spMod||!spMod.BOT_DIFFS[diff])return;
    spMod.saveSoloDiff(diff,st);
    actOpt(s=>{s.diff=diff})
  },
  async createMode(mode='classic',pw='',rules='standard'){
    const name=myName();if(!name)return false;
    try{await ensureGameMod('uno')}catch(e){toast('Gagal memuat modul UNO: '+(e&&e.message||e),'err');sfx('err');return false}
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
      st.set('room',code);
      attachRoomSub(code);
      return true
    }).catch(e=>{
      if(roomCreateP===p){roomCreateP=null;roomCreateCode=null}
      if(room===code&&myEpoch===optEpoch){
        detach();
        toast('Gagal membuat room: '+(e.code||e.message));
        sfx('err')
      }
      return false
    });
    roomCreateP=p;
    return p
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
    d.querySelector('#epwno').onclick=close;
    d.querySelector('#epwok').onclick=save;
    inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();save()}};
    d.querySelector('.dov').onclick=e=>{if(e.target.classList.contains('dov'))close()};
    document.addEventListener('keydown',kd);
    inp.focus()
  },
  async setMode(mode,rules='standard'){
    const safeRules=mode==='allwild'?'standard':(rules==='house'?'house':'standard');
    let trimmed=0;
    const ok=await actOpt(s=>{
      if(s.host!==pid||s.status!=='lobby')throw'Hanya host di lobi yang bisa mengganti mode';
      if(s.solo&&spMod){
        trimmed=spMod.trimBotsForMode(s,mode,maxPlayersOf)
      }else if(mode==='express'&&s.players.length>4){
        throw'Mode Express maksimal 4 pemain'
      }
      s.mode=mode;s.rules=safeRules;s.side='L';s.stk=0;s.stkMin=0;s.roul=null;s.extra=0;s.lastMulti=null;s.lastSwap=null;s.scores={};s.round=1
    });
    if(ok)toast(trimmed>0?`Diubah ke ${modeRuleLabel(mode,safeRules)} (${trimmed} bot dikurangi agar pas maks. ${maxPlayersOf(mode)} pemain)`:'Diubah ke '+modeRuleLabel(mode,safeRules),'ok')
  },
  async join(b){
    const btn=b||$('#jbtn');
    if(btn&&btn.disabled)return false;
    const el=$('#code'),raw=el?el.value:'';
    const parsed=parseRoomInput(raw);
    const old=btn?btn.innerHTML:'';
    if(btn){btn.disabled=true;btn.innerHTML=ic('loading mdi-spin')+' Masuk…'}
    try{
      if(!parsed)return await joinCode(raw);
      const inv=parsed.inv||(pastedInv&&pastedInv.code===parsed.code?pastedInv.inv:'');
      return await joinCode(parsed.code,{inv,fromLink:!!inv})
    }finally{
      if(btn&&btn.isConnected){btn.disabled=false;btn.innerHTML=old}
    }
  },
  codeInput(el){
    if(!el)return;
    const raw=el.value||'';
    if(/https?:\/\/|[?&](room|join)=/i.test(raw)){
      const p=parseRoomInput(raw);
      if(p){
        el.value=p.code;
        pastedInv=p.inv?{code:p.code,inv:p.inv}:null;
        toast(p.inv?'Link room '+p.code+' terdeteksi (tanpa password)':'Kode '+p.code+' terdeteksi','ok');
        return
      }
    }
    const clean=raw.replace(/[^A-Za-z]/g,'').toUpperCase().slice(0,4);
    if(el.value!==clean)el.value=clean;
    if(pastedInv&&pastedInv.code!==clean)pastedInv=null
  },
  start(b){
    if(b&&b.disabled)return Promise.resolve(false);
    if(!S||S.host!==pid||S.players.length<2)return Promise.resolve(false);
    if(isPoker(S)&&(S.players.length<2||S.players.length>maxPlayersOf(S.mode,'poker'))){const mp=maxPlayersOf(S.mode,'poker');toast(`${modeName(S.mode,'poker')} membutuhkan 2 sampai ${mp} pemain`,'err');sfx('err');return Promise.resolve(false)}
    const seed=(Math.random()*0xFFFFFFFF)>>>0;
    if(b)b.disabled=true;
    if(!isDomino(S)&&!isPoker(S))sfx('shuffle');
    return actOpt(s=>deal(s,false,seed)).then(ok=>{if(!ok&&b&&b.isConnected)b.disabled=false;return ok})
  },
  nextRound(b){
    if(b&&b.disabled)return Promise.resolve(false);
    if(!S||S.host!==pid)return Promise.resolve(false);
    const seed=(Math.random()*0xFFFFFFFF)>>>0;
    if(b)b.disabled=true;
    if(!isDomino(S)&&!isPoker(S))sfx('shuffle');
    return actOpt(s=>deal(s,true,seed)).then(ok=>{if(!ok&&b&&b.isConnected)b.disabled=false;return ok})
  },
  async leave(){
    const code=room,stNow=S;
    if(!code||!stNow)return detach();
    const isHost=stNow.host===pid,inGame=stNow.status==='playing';
    if(stNow.solo){
      if(inGame&&!(await askConfirm({title:'Keluar dari Singleplayer?',text:'Permainan melawan Bot saat ini akan dihentikan dan kamu kembali ke Beranda.',ok:'Ya, keluar',icon:'logout',danger:true})))return;
      if(room!==code)return;
      detach();
      return
    }
    if(isHost){
      if(!(await askConfirm({title:'Yakin ingin menutup room?',text:'Semua pemain akan otomatis keluar dan riwayat chat room ini dihapus. Permainan yang sedang berjalan akan berakhir.',ok:'Ya, tutup',icon:'alert',danger:true})))return;
      if(room!==code)return;
      leaving=true;
      detach();
      bgCloseRoom(code);
      return
    }
    if(!(await askConfirm({title:'Yakin ingin keluar?',text:inGame?'Permainan sedang berlangsung. Jika keluar sekarang, kamu akan langsung meninggalkan room ini.':'Kamu akan keluar dari room '+code+' dan kembali ke Beranda.',ok:'Ya, keluar',icon:'logout',danger:inGame})))return;
    if(room!==code)return;
    leaving=true;
    detach();
    bgLeaveRoom(code,pid)
  },
  tap(i,ev){
    if(isSwapLocked())return;
    if(ev&&ev.type==='click'&&performance.now()<suppressTapUntil)return;
    if(!S||S.needCol||S.roul)return;
    lastRect=ev?(ev.dragRect||(ev.currentTarget&&ev.currentTarget.getBoundingClientRect())):null;
    const p=S.players[S.turn],raw=p&&p.hand[i],fc=raw?face(raw,S.side||'L'):'';
    if(!p||p.id!==pid||!raw){sfx('err');return}
    if(isHouseRules(S)){
      if(ev&&ev.fromDrag&&selCards.length>0&&selCards.includes(i)){
        A.playStack(ev.dragRect);return
      }
      if(!ev||!ev.fromDrag){
        if(selCards.length>0){
          if(selCards.includes(i)){
            const next=selCards.filter(x=>x!==i);
            if(!next.length){selCards=[];sfx('tick');render();return}
            if(ok(S,p.hand[next[0]],p.hand)){selCards=next;sfx('tick');render();return}
            selCards=[];sfx('tick');toast('Pilihan direset: kartu paling bawah harus cocok dengan meja');render();return
          }
          if(canStackOn(S,p.hand[selCards[0]],raw)){
            selCards.push(i);sfx('select');render();return
          }
          sfx('err');toast('Pilih kartu dengan angka atau jenis aksi yang sama (bukan Wild)');return
        }
        if(!ok(S,raw,p.hand)){sfx('err');return}
        if(isStackableFace(fc)&&hasStackMate(S,p.hand,i)){
          selCards=[i];sfx('select');render();return
        }
      }else if(!ok(S,raw,p.hand)){sfx('err');return}
    }else if(!ok(S,raw,p.hand)){sfx('err');return}
    if(isAllWild(S)){
      const others=S.players.filter(q=>isAlive(q)&&q.id!==pid);
      if(fc==='WG'){
        if(others.length>1){sfx('select');swapPick={idx:i,type:fc};render();return}
        actOpt(s=>play(s,i,'W',others[0]&&others[0].id));return
      }
      if(fc==='WX'&&p.hand.length>1){
        if(others.length>1){sfx('select');swapPick={idx:i,type:fc};render();return}
        actOpt(s=>play(s,i,'W',others[0]&&others[0].id));return
      }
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
    const p=S.players[S.turn];
    if(!p||p.id!==pid)return;
    const idxs=[...selCards];
    const topRaw=p.hand[idxs[idxs.length-1]],topFc=topRaw?face(topRaw,S.side||'L'):'';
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
    const sp=swapPick;swapPick=null;selCards=[];
    if(!sp){render();return}
    const idxs=sp.idxs?sp.idxs:[sp.idx];
    lastRect=lastRect||rect(`.hand [data-i="${idxs[idxs.length-1]}"]`);
    actOpt(s=>playMulti(s,idxs,isAllWild(s)?'W':null,uid))
  },
  col(c){
    sfx('wild_col');
    if(S&&S.roul&&S.roul.to===pid){
      const fn=s=>resolveRoulette(s,c);
      if(S.draw&&S.draw.length>=6)actOpt(fn);else act(fn);
      return
    }
    if(S&&S.needCol&&S.players[S.turn].id===pid){
      actOpt(s=>{if(!s.needCol||s.players[s.turn].id!==pid)throw'Tidak perlu pilih warna';s.color=c;s.needCol=false;s.log=s.players[s.turn].name+' memilih warna '+COL[c];touchTurn(s)});
      return
    }
    const i=pick;pick=null;
    lastRect=lastRect||rect(`.hand [data-i="${i}"]`);
    actOpt(s=>play(s,i,c))
  },
  cancel(){pick=null;swapPick=null;selCards=[];lastRect=null;render()},
  draw(){
    if(isSwapLocked())return;
    selCards=[];
    const need=S&&isMercy(S)&&(S.stk||0)>0?S.stk:1;
    if(S&&S.draw&&S.draw.length>=need)return actOpt(drawCard);
    return act(drawCard)
  },
  snd(){mute=!mute;st.set('mute',mute?'1':'0');SM.setMuted(mute);render();if(!mute)sfx('turn')},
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
    const p=S.players[S.turn];
    if(!p||p.id!==pid){sfx('err');return}
    const tile=p.hand[idx];
    const sides=domMod.engine.legalSides(S,tile);
    if(!sides.length){
      sfx('err');
      if(btnEl){btnEl.classList.remove('shake');void btnEl.offsetWidth;btnEl.classList.add('shake')}
      if(S.mustTile&&(!S.board||!S.board.length))toast(`Wajib buka ronde dengan kartu ${domMod.engine.tileLabel(S.mustTile)}!`,'err');
      else toast(`Kartu ${domMod.engine.tileLabel(tile)} tidak cocok dengan ujung ${S.leftEnd} atau ${S.rightEnd}`,'err');
      return
    }
    if(sides.length===1){
      if(domMod.ui.captureLocalDomThrowRect)domMod.ui.captureLocalDomThrowRect(idx);
      domSelIdx=null;
      actOpt(s=>domMod.engine.playTile(s,idx,sides[0],pid));
      return
    }
    // Fits BOTH left & right ends -> highlight & show glowing dual drop slots!
    domMod.ui.playDomSfx('sfx_domino_select',{muted:mute,volume:SM?SM.masterVolume:.85});
    domSelIdx=(domSelIdx===idx)?null:idx;
    renderNow()
  },
  domPlace(idx,side){
    if(!S||!isDomino(S)||S.status!=='playing'||!domMod)return;
    if(domMod.ui.captureLocalDomThrowRect)domMod.ui.captureLocalDomThrowRect(idx);
    domSelIdx=null;
    actOpt(s=>domMod.engine.playTile(s,idx,side,pid))
  },
  domCancel(){domSelIdx=null;renderNow()},
  domDraw(){
    if(!S||!isDomino(S)||S.status!=='playing'||!domMod)return;
    domSelIdx=null;
    actOpt(s=>domMod.engine.drawTile(s,pid))
  },
  domPass(){
    if(!S||!isDomino(S)||S.status!=='playing'||!domMod)return;
    domSelIdx=null;
    actOpt(s=>domMod.engine.passTurn(s,pid))
  },
  domSort(){
    domSortMode=domSortMode==='balak'?'pips':'balak';
    st.set('cardplus_domino_sort',domSortMode);
    if(domMod)domMod.ui.playDomSfx('sfx_domino_select',{muted:mute,volume:SM?SM.masterVolume:.85});
    renderNow()
  },
  domTileTheme(th,inMenu=false){
    if(!domMod)return;
    domMod.ui.setDomTileTheme(th,st);
    domMod.ui.playDomSfx('sfx_domino_select',{muted:mute,volume:SM?SM.masterVolume:.85});
    renderNow();
    if(inMenu)openGameMenu()
  },
  domTableTheme(tb,inMenu=false){
    if(!domMod)return;
    domMod.ui.setDomTableTheme(tb,st);
    domMod.ui.playDomSfx('sfx_domino_select',{muted:mute,volume:SM?SM.masterVolume:.85});
    renderNow();
    if(inMenu)openGameMenu()
  },
  pokerToggle(card){
    if(dealState>0||!S||!isPoker(S)||S.status!=='playing'||!pokerMod)return;
    const me=S.players.find(p=>p.id===pid);
    if(!me||!me.hand||!me.hand.includes(card))return;
    const idx=pokerSel.indexOf(card);
    if(idx>=0){pokerSel.splice(idx,1);pkSfx('deselect')}
    else{
      if(pokerSel.length>=5){toast('Maksimal pilih 5 kartu sekaligus','err');pkSfx('invalidMove');return}
      pokerSel.push(card);pkSfx('select')
    }
    pokerHintIdx=0;
    renderNow()
  },
  pokerClear(){
    if(dealState>0||!pokerSel.length)return;
    pokerSel=[];pokerHintIdx=0;pkSfx('deselect');renderNow()
  },
  pokerSort(){
    if(dealState>0)return;
    pokerSortMode=pokerSortMode==='suit'?'rank':'suit';
    st.set('cardplus_poker_sort',pokerSortMode);
    pkSfx('select');renderNow()
  },
  pokerHint(){
    if(dealState>0||!S||!isPoker(S)||isCangkulan(S)||S.status!=='playing'||!pokerMod)return;
    const pr=pokerMod.engine.normalizePokerRules(S.pokerRules);
    if(!pr.showHint)return;
    const cur=S.players[S.turn];
    if(!cur||cur.id!==pid)return;
    const moves=pokerMod.engine.generateLegalMoves(S,cur.hand);
    if(!moves.length){
      pokerSel=[];pkSfx('invalidMove');
      toast('Tidak ada kombinasi lebih kuat, tekan Pass!','err');
      renderNow();return
    }
    const mv=moves[pokerHintIdx%moves.length];
    pokerHintIdx=(pokerHintIdx+1)%moves.length;
    pokerSel=mv.cards.slice();
    pkSfx('select');
    renderNow();
    if(pokerSel.length&&pokerMod.ui.scrollPokerCardIntoView)pokerMod.ui.scrollPokerCardIntoView(pokerSel[0])
  },
  pokerToggleHint(){
    if(!S||!isPoker(S)||isCangkulan(S)||S.status!=='lobby'||S.host!==pid||!pokerMod)return;
    let nextVal=false;
    actOpt(s=>{
      const pr=pokerMod.engine.normalizePokerRules(s.pokerRules);
      pr.showHint=!pr.showHint;
      nextVal=pr.showHint;
      s.pokerRules=pr
    }).then(ok=>{
      if(ok){pkSfx('select');toast('Tombol Petunjuk Kombinasi: '+(nextVal?'Aktif':'Mati'),'ok')}
    })
  },
  cangkulPlay(card){
    if(dealState>0||!S||!isCangkulan(S)||S.status!=='playing'||!pokerMod)return;
    const check=pokerMod.cangkulan.validateAction(S,pid,{type:'PLAY_CARD',card});
    if(!check.ok){toast(check.reason||'Kartu tidak sah','err');pkSfx('invalidMove');return}
    if(pokerMod.ui.captureLocalPokerThrowRects)pokerMod.ui.captureLocalPokerThrowRects([card]);
    actOpt(s=>pokerMod.cangkulan.applyCangkulanAction(s,pid,{type:'PLAY_CARD',card}))
  },
  cangkulDraw(){
    if(dealState>0||!S||!isCangkulan(S)||S.status!=='playing'||!pokerMod||cangkulDrawLock)return;
    const check=pokerMod.cangkulan.validateAction(S,pid,{type:'DRAW_FROM_STOCK'});
    if(!check.ok){toast(check.reason||'Tidak bisa mencangkul saat ini','err');pkSfx('invalidMove');return}
    cangkulDrawLock=true;
    actOpt(s=>pokerMod.cangkulan.applyCangkulanAction(s,pid,{type:'DRAW_FROM_STOCK'})).finally(()=>{cangkulDrawLock=false})
  },
  cangkulEmpty(){
    if(dealState>0||!S||!isCangkulan(S)||S.status!=='playing'||!pokerMod)return;
    const check=pokerMod.cangkulan.validateAction(S,pid,{type:'HANDLE_EMPTY_STOCK'});
    if(!check.ok){toast(check.reason||'Aksi tidak sah','err');pkSfx('invalidMove');return}
    actOpt(s=>pokerMod.cangkulan.applyCangkulanAction(s,pid,{type:'HANDLE_EMPTY_STOCK'}))
  },
  pokerPlay(){
    if(dealState>0||!S||!isPoker(S)||S.status!=='playing'||!pokerMod)return;
    const cur=S.players[S.turn];
    if(!cur||cur.id!==pid){pkSfx('invalidMove');return}
    const check=pokerMod.engine.validatePlay(S,cur.hand,pokerSel);
    if(!check.ok){toast(check.reason||'Kombinasi tidak sah','err');pkSfx('invalidMove');return}
    const chosen=pokerSel.slice();
    if(pokerMod.ui.captureLocalPokerThrowRects)pokerMod.ui.captureLocalPokerThrowRects(chosen);
    pokerSel=[];pokerHintIdx=0;
    actOpt(s=>pokerMod.engine.playCards(s,chosen,pid))
  },
  pokerPass(){
    if(dealState>0||!S||!isPoker(S)||S.status!=='playing'||!pokerMod)return;
    const cur=S.players[S.turn];
    if(!cur||cur.id!==pid){pkSfx('invalidMove');return}
    pokerSel=[];pokerHintIdx=0;
    actOpt(s=>pokerMod.engine.passTurn(s,pid))
  },
  pokerBack(id,inMenu=false){
    if(!pokerMod)return;
    pokerMod.ui.setPokerBack(id,st);
    pkSfx('select');renderNow();
    if(inMenu)openGameMenu()
  },
  pokerTable(id,inMenu=false){
    if(!pokerMod)return;
    pokerMod.ui.setPokerTable(id,st);
    pkSfx('select');renderNow();
    if(inMenu)openGameMenu()
  },
  pokerPeek(){
    if(dealState>0||!S||!isPoker(S)||S.status!=='playing'||!pokerMod)return;
    if(pokerMod.ui.togglePokerReservePeek&&pokerMod.ui.togglePokerReservePeek(S,st))pkSfx('select')
  }
};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#dlg').firstChild){const ep=$('#emopop');if(ep&&!ep.hidden)ep.hidden=true;else if(PN().firstChild)A.close();else if(pokerSel.length)A.pokerClear();else if(pick!==null||swapPick!==null||selCards.length)A.cancel()}});
document.addEventListener('click',e=>{const ep=$('#emopop');if(ep&&!ep.hidden&&!e.target.closest('#emopop,.emobtn'))ep.hidden=true});

/* ===== Suara & Musik Latar (100% aset card_plus_sfx_assets & card_plus_bgm_assets) ===== */
const SM=new SoundManager('./card_plus_sfx_assets');
const BGM=new BGMManager('./card_plus_bgm_assets');
let mute=st.get('mute')==='1',bgmPref=st.get('bgm_pref')||'auto';
SM.setMuted(mute);
function pkSfx(key,opts){
  if(pokerMod&&pokerMod.sfx&&pokerMod.sfx.capsaAudio){
    pokerMod.sfx.capsaAudio.sync(mute,SM?SM.masterVolume:.85);
    pokerMod.sfx.capsaAudio.play(key,opts);
    return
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
  const stk=isMercy(s)?(s.stk||0):0;
  const heavyStk=stk>=10;
  return{on:oneCard||heavyStk,oneCard,heavyStk,stk}
}
function playClimaxSting(heavy=false){
  if(mute)return;
  try{
    const ctx=(SM&&SM.ctx)||(BGM&&BGM.ctx);
    if(!ctx||ctx.state!=='running')return;
    const now=ctx.currentTime;
    const osc=ctx.createOscillator(),sub=ctx.createOscillator(),flt=ctx.createBiquadFilter(),g=ctx.createGain();
    osc.type='sawtooth';sub.type='sine';
    osc.frequency.setValueAtTime(heavy?92:110,now);
    osc.frequency.exponentialRampToValueAtTime(heavy?185:165,now+.38);
    sub.frequency.setValueAtTime(heavy?58:68,now);
    sub.frequency.exponentialRampToValueAtTime(42,now+.42);
    flt.type='lowpass';flt.frequency.setValueAtTime(240,now);
    flt.frequency.exponentialRampToValueAtTime(heavy?1100:780,now+.34);
    g.gain.setValueAtTime(0.0001,now);
    g.gain.linearRampToValueAtTime((SM?SM.masterVolume:.85)*(heavy?.17:.13),now+.06);
    g.gain.exponentialRampToValueAtTime(0.0001,now+.46);
    osc.connect(flt);sub.connect(g);flt.connect(g);g.connect(ctx.destination);
    osc.start(now);sub.start(now);osc.stop(now+.48);sub.stop(now+.48)
  }catch{}
}
function syncClimax(s){
  const cur=climaxState(s),r=document.documentElement.classList;
  r.toggle('climax-on',cur.on);
  r.toggle('climax-mercy',cur.heavyStk);
  r.toggle('climax-uno',cur.oneCard&&!cur.heavyStk);
  r.toggle('climax-max',cur.oneCard&&cur.heavyStk);
  const entered=!climaxPrev.on&&cur.on;
  const escalated=!climaxPrev.heavyStk&&cur.heavyStk;
  const exited=climaxPrev.on&&!cur.on;
  climaxPrev={on:cur.on,heavyStk:cur.heavyStk};
  const customBgm=!!(bgmPref&&bgmPref!=='auto');
  const rate=!cur.on?1.0:(cur.oneCard&&cur.heavyStk?1.08:(cur.heavyStk||customBgm?1.06:1.03));
  try{BGM.setPlaybackRate(rate,cur.on?.45:.9)}catch{}
  if(entered||escalated){
    syncBgm(.42);
    playClimaxSting(cur.heavyStk);
    try{if(navigator.vibrate)navigator.vibrate(cur.heavyStk?[55,35,80]:[40,30,55])}catch{}
  }else if(exited){
    syncBgm(1.1)
  }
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
const cardActionId=(fc,mercy)=>{
  if(!fc)return '';
  if(fc[0]==='W')return WILD_EN[fc]||'wild';
  const v=fc.slice(1);
  if(VAL_EN[v])return VAL_EN[v];
  if(mercy&&v==='7')return 'swap';
  if(mercy&&v==='0')return 'pass_all';
  return ''
};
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
const sfxCardAction=(val,opts)=>{
  if(!mute&&val){
    try{
      if(val==='flip'||val==='wild_color_roulette'||['draw4','draw5','wild_draw4','wild_reverse_draw4','wild_draw6','wild_draw10','wild_draw_color'].includes(val))BGM.duck(.42,.9,.5);
      SM.playCardAction(val,opts)
    }catch{}
  }
};
const unlockAudio=()=>{try{SM.unlock();BGM.unlock();syncBgm(.9);syncBgmMuffle()}catch{}};
addEventListener('pointerdown',unlockAudio,{passive:true});
addEventListener('keydown',unlockAudio,{passive:true});
BGM.init({preloadAll:false}).then(()=>syncBgm(1.0)).catch(()=>{});
const hasUiOverlay=()=>!!(($('#pnl')&&$('#pnl').childElementCount>0)||($('#dlg')&&$('#dlg').childElementCount>0));
function syncBgmMuffle(){
  try{
    const open=hasUiOverlay();
    BGM.setUiMuffle(open,{freq:800,duration:open?.26:.32})
  }catch{}
}
const FADE_X_SEL='.gd-tabs,.emobar,.stkchips,.game-strip,.lb-gf,.dom-hand',FADE_Y_SEL='.pnb,.mopts,.ropts,.tlist,.rk,.cm,.gcat-list,.dom-fin-list,.pk-fin-list';
function updateFadeEl(el,axis){
  if(!el||!el.isConnected)return;
  if(axis==='x'){
    const max=el.scrollWidth-el.clientWidth;
    const fl=max<=2?1:Math.max(0,1-el.scrollLeft/22);
    const fr=max<=2?1:Math.max(0,1-(max-el.scrollLeft)/22);
    el.style.setProperty('--fl',fl.toFixed(3));
    el.style.setProperty('--fr',fr.toFixed(3))
  }else{
    const max=el.scrollHeight-el.clientHeight;
    const ft=max<=2?1:Math.max(0,1-el.scrollTop/18);
    const fb=max<=2?1:Math.max(0,1-(max-el.scrollTop)/26);
    el.style.setProperty('--ft',ft.toFixed(3));
    el.style.setProperty('--fb',fb.toFixed(3))
  }
}
function bindScrollFades(root=document){
  const bind=(sel,axis,cls)=>root.querySelectorAll(sel).forEach(el=>{
    el.classList.add(cls);
    if(!el.dataset.sfBound){
      el.dataset.sfBound=axis;
      el.addEventListener('scroll',()=>updateFadeEl(el,axis),{passive:true})
    }
    updateFadeEl(el,axis)
  });
  bind(FADE_X_SEL,'x','fade-x');
  bind(FADE_Y_SEL,'y','fade-y');
  requestAnimationFrame(()=>{
    root.querySelectorAll(FADE_X_SEL).forEach(el=>updateFadeEl(el,'x'));
    root.querySelectorAll(FADE_Y_SEL).forEach(el=>updateFadeEl(el,'y'))
  })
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

/* ===== Geser Kartu ke Atas (Drag-to-Play) ===== */
let dragSt=null,suppressTapUntil=0;
function clearDragClasses(st){
  const d=$('#disc');if(d)d.classList.remove('drag-active','drop-ready');
  const h=$('.hand');if(h)h.classList.remove('dragging-hand');
  if(st&&st.el&&st.el.isConnected)st.el.classList.remove('dragging')
}
function cancelCardDrag(){
  if(!dragSt)return;
  const st=dragSt;dragSt=null;
  if(st.ghost)st.ghost.remove();
  clearDragClasses(st)
}
document.addEventListener('pointerdown',e=>{
  if(e.button&&e.button!==0)return;
  if(isSwapLocked())return;
  if($('#dlg').firstChild||PN().firstChild)return;
  if(!room||!S||S.status!=='playing'||S.needCol||S.roul||pick!==null||swapPick!==null)return;
  const el=e.target&&e.target.closest&&e.target.closest('.hand .c.on,.hand .c.sel');
  if(!el)return;
  const idx=Number(el.dataset.i);
  if(!Number.isInteger(idx))return;
  cancelCardDrag();
  dragSt={el,idx,pid:e.pointerId,x0:e.clientX,y0:e.clientY,lastY:e.clientY,lastT:performance.now(),vy:0,mode:'pending',ghost:null,r:el.getBoundingClientRect(),ready:false}
},{passive:true});
document.addEventListener('pointermove',e=>{
  if(!dragSt||e.pointerId!==dragSt.pid)return;
  const st=dragSt,dx=e.clientX-st.x0,dy=e.clientY-st.y0,now=performance.now(),dt=Math.max(8,now-st.lastT);
  st.vy=(e.clientY-st.lastY)/dt;st.lastY=e.clientY;st.lastT=now;
  if(st.mode==='pending'){
    if(Math.hypot(dx,dy)<16)return;
    if(dy<-14&&Math.abs(dy)>=Math.abs(dx)*1.15){
      st.mode='drag';
      st.r=st.el.getBoundingClientRect();
      const g=st.el.cloneNode(true);
      g.classList.remove('on','off','sel','stk-cand');
      g.classList.add('drag-card');
      g.removeAttribute('onclick');g.removeAttribute('onkeydown');g.removeAttribute('role');g.removeAttribute('tabindex');
      if(selCards.length>1&&selCards.includes(st.idx)){
        g.querySelectorAll('.sord').forEach(x=>x.remove());
        const b=document.createElement('span');b.className='sord top';b.textContent=selCards.length+'x';g.appendChild(b)
      }
      g.style.cssText=`position:fixed;left:${st.r.left}px;top:${st.r.top}px;width:${st.r.width}px;height:${st.r.height}px;margin:0;z-index:65;pointer-events:none;font-size:${getComputedStyle(st.el).fontSize}`;
      document.body.appendChild(g);
      st.ghost=g;
      st.el.classList.add('dragging');
      const d=$('#disc');if(d)d.classList.add('drag-active');
      const h=$('.hand');if(h)h.classList.add('dragging-hand');
      try{st.el.setPointerCapture(e.pointerId)}catch{}
      sfx('hover',{pitch:1.1,volume:.7})
    }else{
      dragSt=null;return
    }
  }
  if(st.mode!=='drag'||!st.ghost)return;
  const rot=Math.max(-16,Math.min(16,dx*0.085));
  const prog=Math.max(0,Math.min(1,-dy/130));
  const sc=1.08+prog*0.14;
  st.ghost.style.transform=`translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(${sc.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;
  const d=$('#disc'),dr=d&&d.getBoundingClientRect();
  let nearDisc=false;
  if(dr&&dr.width){
    const cx=dr.left+dr.width/2,cy=dr.top+dr.height/2;
    const rad=Math.max(dr.width,dr.height)*.95+42;
    nearDisc=Math.hypot(e.clientX-cx,e.clientY-cy)<=rad
  }
  const thresh=-Math.min(92,innerHeight*.135);
  const isReady=nearDisc||dy<=thresh||(st.vy<-0.55&&dy<-34);
  if(isReady!==st.ready){
    st.ready=isReady;
    st.ghost.classList.toggle('ready',isReady);
    if(d)d.classList.toggle('drop-ready',isReady);
    if(isReady){
      sfx('select',{volume:.35,pitch:1.18});
      try{if(navigator.vibrate)navigator.vibrate(14)}catch{}
    }
  }
},{passive:true});
document.addEventListener('touchmove',e=>{if(dragSt&&dragSt.mode==='drag')e.preventDefault()},{passive:false});
function endCardDrag(e){
  if(!dragSt||e.pointerId!==dragSt.pid)return;
  const st=dragSt;dragSt=null;
  if(st.mode!=='drag')return;
  suppressTapUntil=performance.now()+360;
  const dy=e.clientY-st.y0;
  const willPlay=e.type==='pointerup'&&(st.ready||(st.vy<-0.5&&dy<-30));
  const d=$('#disc');if(d)d.classList.remove('drag-active','drop-ready');
  const h=$('.hand');if(h)h.classList.remove('dragging-hand');
  if(willPlay){
    const dropRect=st.ghost?st.ghost.getBoundingClientRect():st.r;
    if(st.ghost)st.ghost.remove();
    if(st.el&&st.el.isConnected)st.el.classList.remove('dragging');
    A.tap(st.idx,{dragRect:dropRect,fromDrag:true});
    return
  }
  const g=st.ghost;
  if(g&&GFX.anim&&g.animate){
    const from=g.style.transform||'none';
    g.animate([{transform:from},{transform:'translate3d(0,0,0) scale(1) rotate(0deg)'}],{duration:180,easing:'cubic-bezier(.2,.9,.3,1.25)',fill:'forwards'}).onfinish=()=>{
      g.remove();if(st.el&&st.el.isConnected)st.el.classList.remove('dragging')
    }
  }else{
    if(g)g.remove();if(st.el&&st.el.isConnected)st.el.classList.remove('dragging')
  }
}
document.addEventListener('pointerup',endCardDrag,{passive:true});
document.addEventListener('pointercancel',endCardDrag,{passive:true});

/* ===== Animasi kartu ===== */
const rect=q=>{const e=document.querySelector(q);return e&&e.getBoundingClientRect()};
const cwv=()=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cw'))||58;
function fly(from,to,html,delay,after,dur=280){
  if(!GFX.anim||!from||!to||!from.width||!to.width){after&&after();return}
  const w=document.createElement('div');w.innerHTML=html;const c=w.firstChild;
  c.classList.add('throw-fly');
  c.style.cssText+=`;position:fixed;left:${to.left}px;top:${to.top}px;width:${to.width}px;height:${to.height}px;margin:0;z-index:50;pointer-events:none;font-size:${to.width*.42}px;will-change:transform`;
  document.body.appendChild(c);
  const dx=from.left+from.width/2-to.left-to.width/2,dy=from.top+from.height/2-to.top-to.height/2;
  c.animate([{transform:`translate3d(${dx}px,${dy}px,0) scale(${from.width/to.width}) rotate(-10deg)`},{transform:'translate3d(0,0,0)'}],{duration:dur,delay,easing:'cubic-bezier(.18,.86,.24,1)',fill:'backwards'}).onfinish=()=>{c.remove();after&&after()}
}
let hsRO=null,hsROEl=null;
function bindHS(){
  const h=$('.hand'),t=$('.hs'),i=t&&t.firstChild;if(!h||!i)return;
  const hw=h.parentElement&&h.parentElement.classList.contains('handw')?h.parentElement:null;
  const indL=hw&&hw.querySelector('.hand-ind.left'),indR=hw&&hw.querySelector('.hand-ind.right');
  let hoverCard=null;
  const updateMateEdges=()=>{
    if(!indL||!indR)return;
    const isSel=!!h.querySelector('.c.sel');
    const targets=isSel?h.querySelectorAll('.c.stk-cand'):h.querySelectorAll('.c.cmb-mate');
    if(!targets.length||h.scrollWidth-h.clientWidth<=2){
      indL.hidden=true;indR.hidden=true;
      if(hw){hw.classList.remove('edge-l','edge-r','edge-sel','edge-hov')}
      return
    }
    const hr=h.getBoundingClientRect();
    let lc=0,rc=0;
    targets.forEach(el=>{
      const r=el.getBoundingClientRect();
      if(r.right<hr.left+16)lc++;
      else if(r.left>hr.right-16)rc++
    });
    const modeCls=isSel?'sel':'hov';
    indL.dataset.mode=modeCls;indR.dataset.mode=modeCls;
    indL.hidden=!lc;indR.hidden=!rc;
    if(lc){indL.innerHTML=`<span class="hi-ar" aria-hidden="true">←</span>+${lc} lagi`;indL.setAttribute('aria-label',`Geser ke kiri, ada ${lc} kartu pasangan lagi`)}
    if(rc){indR.innerHTML=`+${rc} lagi<span class="hi-ar" aria-hidden="true">→</span>`;indR.setAttribute('aria-label',`Geser ke kanan, ada ${rc} kartu pasangan lagi`)}
    if(hw){
      hw.classList.toggle('edge-l',lc>0);
      hw.classList.toggle('edge-r',rc>0);
      hw.classList.toggle('edge-sel',isSel&&(lc>0||rc>0));
      hw.classList.toggle('edge-hov',!isSel&&(lc>0||rc>0))
    }
  };
  const clearHoverMates=()=>{
    if(!hoverCard&&!h.querySelector('.c.cmb-mate'))return;
    hoverCard=null;
    h.querySelectorAll('.c.cmb-mate').forEach(el=>el.classList.remove('cmb-mate'));
    updateMateEdges()
  };
  const setHoverMates=cardEl=>{
    if(cardEl===hoverCard)return;
    h.querySelectorAll('.c.cmb-mate').forEach(el=>el.classList.remove('cmb-mate'));
    hoverCard=cardEl||null;
    if(hoverCard&&!h.querySelector('.c.sel')){
      const sv=hoverCard.dataset.sv;
      if(sv){
        h.querySelectorAll('.c[data-sv]').forEach(el=>{
          if(el!==hoverCard&&el.dataset.sv===sv)el.classList.add('cmb-mate')
        })
      }
    }
    updateMateEdges()
  };
  const metrics=()=>{
    const maxScroll=Math.max(0,h.scrollWidth-h.clientWidth);
    const trackW=t.clientWidth||1;
    const rawW=h.scrollWidth>0?trackW*(h.clientWidth/h.scrollWidth):trackW;
    const thumbW=Math.max(Math.min(34,trackW*.5),Math.min(trackW,rawW));
    const maxThumb=Math.max(0,trackW-thumbW);
    return{maxScroll,trackW,thumbW,maxThumb}
  };
  const u=()=>{
    const{maxScroll,thumbW,maxThumb}=metrics();
    const show=maxScroll>2;
    t.style.visibility=show?'visible':'hidden';
    t.classList.toggle('active',show);
    const ratio=show?Math.max(0,Math.min(1,h.scrollLeft/maxScroll)):0;
    i.style.width=thumbW.toFixed(1)+'px';
    i.style.transform=`translate3d(${(ratio*maxThumb).toFixed(1)}px,0,0)`;
    t.setAttribute('aria-valuenow',String(Math.round(ratio*100)));
    updateMateEdges()
  };
  if(!h.dataset.hsBound){
    h.dataset.hsBound='1';
    h.addEventListener('scroll',u,{passive:true});
    h.addEventListener('pointerover',e=>{
      if(e.pointerType==='touch')return;
      const c=e.target&&e.target.closest?e.target.closest('.c.has-cmb'):null;
      if(c&&h.contains(c))setHoverMates(c);
      else if(hoverCard)clearHoverMates()
    });
    h.addEventListener('pointerout',e=>{
      if(e.pointerType==='touch'||!hoverCard)return;
      const rel=e.relatedTarget&&e.relatedTarget.closest?e.relatedTarget.closest('.c.has-cmb'):null;
      if(!rel||!h.contains(rel))clearHoverMates()
    });
    h.addEventListener('pointerleave',clearHoverMates);
    h.addEventListener('pointerdown',clearHoverMates,{passive:true});
    const jumpMate=dir=>{
      const hr=h.getBoundingClientRect();
      const cands=[...h.querySelectorAll('.c.stk-cand')];
      if(!cands.length)return;
      let pick=null;
      if(dir<0){
        for(let k=cands.length-1;k>=0;k--){if(cands[k].getBoundingClientRect().right<hr.left+16){pick=cands[k];break}}
      }else{
        for(let k=0;k<cands.length;k++){if(cands[k].getBoundingClientRect().left>hr.right-16){pick=cands[k];break}}
      }
      if(pick)pick.scrollIntoView({behavior:GFX.anim?'smooth':'auto',inline:'center',block:'nearest'});
      else h.scrollBy({left:dir*Math.max(120,h.clientWidth*.55),behavior:GFX.anim?'smooth':'auto'})
    };
    if(indL)indL.addEventListener('click',()=>jumpMate(-1));
    if(indR)indR.addEventListener('click',()=>jumpMate(1));
    const onWheel=e=>{
      const maxScroll=h.scrollWidth-h.clientWidth;
      if(maxScroll<=2)return;
      const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
      if(!d)return;
      e.preventDefault();
      h.scrollLeft+=d
    };
    h.addEventListener('wheel',onWheel,{passive:false});
    t.addEventListener('wheel',onWheel,{passive:false});
    let drag=null;
    const applyClientX=(clientX,grabOff)=>{
      const{maxScroll,maxThumb}=metrics();
      if(maxScroll<=2||maxThumb<=0)return;
      const tr=t.getBoundingClientRect();
      const x=Math.max(0,Math.min(maxThumb,clientX-(tr.left+t.clientLeft)-grabOff));
      h.scrollLeft=(x/maxThumb)*maxScroll;
      u()
    };
    t.addEventListener('pointerdown',e=>{
      if(e.button&&e.button!==0)return;
      const{maxScroll,thumbW}=metrics();
      if(maxScroll<=2)return;
      e.preventDefault();e.stopPropagation();
      const ir=i.getBoundingClientRect();
      const onThumb=e.clientX>=ir.left-6&&e.clientX<=ir.right+6;
      const grabOff=onThumb?(e.clientX-ir.left):(thumbW/2);
      drag={pid:e.pointerId,grabOff};
      t.classList.add('drag');
      try{t.setPointerCapture(e.pointerId)}catch{}
      if(!onThumb)applyClientX(e.clientX,grabOff)
    });
    t.addEventListener('pointermove',e=>{
      if(!drag||e.pointerId!==drag.pid)return;
      e.preventDefault();
      applyClientX(e.clientX,drag.grabOff)
    });
    const endDrag=e=>{
      if(!drag||e.pointerId!==drag.pid)return;
      drag=null;t.classList.remove('drag');
      try{if(t.hasPointerCapture(e.pointerId))t.releasePointerCapture(e.pointerId)}catch{}
    };
    t.addEventListener('pointerup',endDrag);
    t.addEventListener('pointercancel',endDrag);
    t.addEventListener('keydown',e=>{
      const maxScroll=h.scrollWidth-h.clientWidth;
      if(maxScroll<=2)return;
      const step=Math.max(80,h.clientWidth*.35);
      if(e.key==='ArrowRight'){e.preventDefault();h.scrollLeft+=step}
      else if(e.key==='ArrowLeft'){e.preventDefault();h.scrollLeft-=step}
      else if(e.key==='Home'){e.preventDefault();h.scrollLeft=0}
      else if(e.key==='End'){e.preventDefault();h.scrollLeft=maxScroll}
    })
  }
  if(typeof ResizeObserver==='function'){
    if(!hsRO)hsRO=new ResizeObserver(()=>{const hh=$('.hand'),tt=$('.hs');if(hh&&tt&&tt._syncHS)tt._syncHS()});
    if(hsROEl!==h){hsRO.disconnect();hsRO.observe(h);hsROEl=h}
  }
  t._syncHS=u;
  u();
  requestAnimationFrame(u)
}
function throwCard(from,t,c,col,side='L',mode=null){
  if(!GFX.anim)return;
  const d=$('#disc');if(!from||!t||!d||!from.width)return;
  const dr=d.getBoundingClientRect();if(!dr.width)return;
  const w=document.createElement('div');
  w.className='throw-fly';
  w.style.cssText=`position:fixed;left:${dr.left}px;top:${dr.top}px;width:${dr.width}px;height:${dr.height}px;perspective:520px;pointer-events:none;z-index:50`;
  w.innerHTML=card(c,col,'dtop','',side,mode);const k=w.firstChild;k.style.cssText=`position:absolute;left:0;top:0;width:100%;height:100%;font-size:${getComputedStyle(t).fontSize};will-change:transform`;
  document.body.appendChild(w);t.style.visibility='hidden';
  const dx=from.left+from.width/2-(dr.left+dr.width/2),dy=from.top+from.height/2-(dr.top+dr.height/2),sc=Math.max(.38,from.width/dr.width);
  k.animate([{transform:`translate3d(${dx}px,${dy}px,0) scale(${sc}) rotateZ(-22deg) rotateX(42deg)`},
    {transform:`translate3d(${dx*.28}px,${dy*.28-26}px,96px) scale(${(1+sc)/2+.1}) rotateZ(-6deg) rotateX(22deg)`,offset:.52},
    {transform:t.dataset.rest||'none'}],{duration:320,easing:'cubic-bezier(.18,.88,.26,1)',fill:'backwards'}).onfinish=()=>{w.remove();if(t.isConnected)t.style.visibility=''}
}
const RX=40,RY=38;
let ellC={k:'',cum:null},tblM=null,tblRO=null,tblROEl=null,tblRaf=0;
function ellTable(a,b){const k=Math.round(a)+'x'+Math.round(b);if(ellC.k===k)return ellC.cum;const N=360,cum=[0];let x0=0,y0=b;for(let i=1;i<=N;i++){const f=Math.PI/2+i/N*2*Math.PI,x=a*Math.cos(f),y=b*Math.sin(f);cum.push(cum[i-1]+Math.hypot(x-x0,y-y0));x0=x;y0=y}ellC={k,cum};return cum}
function ellPt(u,a,b,cum){const L=cum[cum.length-1],s=(((u%1)+1)%1)*L;let lo=0,hi=cum.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(cum[m]<=s)lo=m;else hi=m}const t=(s-cum[lo])/((cum[hi]-cum[lo])||1),f=Math.PI/2+((lo+t)/(cum.length-1))*2*Math.PI;return[a*Math.cos(f),b*Math.sin(f)]}
function layoutTable(){
  const t=$('#tbl');if(!t){tblM=null;return null}
  const fi=$('.tbg .felt-img');if(fi&&fi.dataset.id){const u=tableBgSrc(fi.dataset.id,innerHeight>innerWidth);if(fi.getAttribute('src')!==u)fi.setAttribute('src',u)}
  const n=+t.dataset.n,W=t.clientWidth,H=t.clientHeight;if(!W||!H){tblM=null;return null}
  const cs=getComputedStyle(t),mx=parseFloat(cs.getPropertyValue('--mx'))||44,my=parseFloat(cs.getPropertyValue('--my'))||52;
  const a=Math.max(60,W/2-mx),b=Math.max(40,H/2-my),cum=ellTable(a,b);
  const ss=Math.max(.5,Math.min(1,cum[cum.length-1]/n/108));t.style.setProperty('--ss',ss.toFixed(3));
  const land=matchMedia('(orientation:landscape) and (max-height:520px)').matches,av=land?Math.min(36,Math.max(28,H*.15)):48;
  const ext=Math.max(av*.61+(land?11:27),av*.61+12)*ss,half=b-ext-4,cw=Math.max(20,Math.min(land?31:46,(2*half-(land?12:17))/1.92));
  const rs=Math.max(82,Math.min(land?112:208,Math.min(2*half+(land?8:24),cw*(land?3.45:4.2))));
  t.style.setProperty('--cw',cw.toFixed(1)+'px');t.style.setProperty('--ch',(cw*1.5).toFixed(1)+'px');t.style.setProperty('--rs',rs.toFixed(0)+'px');
  const fl=t.querySelector('.trk .flow');if(fl){fl.setAttribute('rx',a/W*100);fl.setAttribute('ry',b/H*100)}
  const seats=[...t.querySelectorAll('.sx')].map(el=>({el,r:+el.dataset.r,uid:el.dataset.u,sav:el.querySelector('.sav')}));
  tblM={t,n,W,H,a,b,cum,ss,seats};
  if(typeof ResizeObserver==='function'){
    if(!tblRO)tblRO=new ResizeObserver(()=>{cancelAnimationFrame(tblRaf);tblRaf=requestAnimationFrame(()=>{const x=$('#tbl');if(x&&(!tblM||tblM.t!==x||tblM.W!==x.clientWidth||tblM.H!==x.clientHeight)){layoutTable();if(!ringSpinning)setSeatsRot(ringRot)}})});
    if(tblROEl!==t){tblRO.disconnect();tblRO.observe(t);tblROEl=t}
  }
  return tblM
}
function setSeatsRot(rot){
  const m=tblM&&tblM.t.isConnected?tblM:layoutTable();if(!m)return;
  const{n,W,H,a,b,cum,ss,seats}=m,sc=ss.toFixed(3);
  for(const s of seats){
    const[x,y]=ellPt(s.r/n+rot/360,a,b,cum);
    s.el.style.transform=`translate3d(${(W/2+x).toFixed(2)}px,${(H/2+y).toFixed(2)}px,0) translate(-50%,-50%) scale(${sc})`
  }
}
function placeSeats(rot){layoutTable();setSeatsRot(rot)}
function didContinueTurn(a,b){
  if(!a||!b||a.status!=='playing'||b.status!=='playing')return false;
  if(a.players.length!==b.players.length||a.turn!==b.turn)return false;
  if((a.needCol&&!b.needCol)||(a.roul&&!b.roul)||(!a.drew&&b.drew))return false;
  const ap=a.players[a.turn],bp=b.players[b.turn];
  const played=b.discard.length!==a.discard.length||top(b)!==top(a)||(ap&&bp&&bp.hand.length<ap.hand.length);
  return played||(a.drew&&!b.drew)
}
function ringTarget(){
  if(!S||S.status!=='playing'||!follow())return 0;
  const n=S.players.length,mi=S.players.findIndex(p=>p.id===pid);return ((S.turn-mi+n)%n)*360/n
}
function pulseCenterRing(deg,dur){
  const rb=$('#tbl .ringb');if(!rb||!rb.animate)return;
  rb.animate([{transform:'rotate(0deg)'},{transform:`rotate(${deg}deg)`}],{duration:dur,easing:'cubic-bezier(.42,0,.2,1)'});
  rb.animate([{scale:'1'},{scale:'1.09',offset:.45},{scale:'1'}],{duration:dur,easing:'ease-in-out'})
}
function seatDestRect(i){
  const m=tblM&&tblM.t.isConnected?tblM:null,w=cwv()*.55;
  if(m){
    const s=m.seats.find(x=>+x.el.dataset.p===i);
    if(s){
      const tr=m.t.getBoundingClientRect(),[x,y]=ellPt(s.r/m.n+ringTarget()/360,m.a,m.b,m.cum);
      return{left:tr.left+m.W/2+x-w/2,top:tr.top+m.H/2+y-w*.75,width:w,height:w*1.5}
    }
  }
  const f=rect(`.sx[data-p="${i}"] .sav`);
  return f?{left:f.left+f.width/2-w/2,top:f.top,width:w,height:w*1.5}:null
}
function animRing(ta=null){
  const tgt=ringTarget(),fullSpin=!!(ta&&ta.mode==='spin')||(!ta&&ringSpinning);
  cancelAnimationFrame(ringRaf);
  if(!follow()||!GFX.anim){
    ringSpinning=false;ringRot=tgt;setSeatsRot(ringRot);
    if(ta&&GFX.anim&&GFX.act)pulseCenterRing(fullSpin?360:180,fullSpin?520:380);
    return
  }
  let d=((tgt-ringRot)%360+360)%360;
  if(fullSpin){
    if(S&&S.dir===-1)d-=360;
    if(Math.abs(d)<180)d+=(S&&S.dir===-1?-360:360);
  }else{
    if(d>359.5||d<.5){ringSpinning=false;ringRot=tgt;setSeatsRot(ringRot);return}
    if(S&&S.dir===-1)d-=360;
  }
  ringSpinning=fullSpin;
  const m=tblM&&tblM.t.isConnected?tblM:layoutTable();
  const fromSav=m&&ta&&ta.fromId&&ta.fromId!==ta.toId?(m.seats.find(s=>s.uid===ta.fromId)||{}).sav:null;
  const toSav=m&&ta&&ta.toId&&ta.fromId!==ta.toId?(m.seats.find(s=>s.uid===ta.toId)||{}).sav:null;
  const from=ringRot,to=ringRot+d,dur=Math.min(620,Math.round(320+Math.abs(d)*0.85));
  if(ta||fullSpin)pulseCenterRing(fullSpin?360:180,dur);
  if(fromSav){fromSav.style.transition='none';fromSav.style.transform='scale(1.22)'}
  if(toSav){toSav.style.transition='none';toSav.style.transform='scale(1)'}
  let t0=null;
  const step=t=>{
    if(t0===null)t0=t;
    const k=Math.min(1,Math.max(0,(t-t0)/dur)),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
    ringRot=from+(to-from)*e;
    setSeatsRot(ringRot);
    if(fromSav)fromSav.style.transform=`scale(${(1.22-.22*e).toFixed(3)})`;
    if(toSav)toSav.style.transform=`scale(${(1+.22*e).toFixed(3)})`;
    if(k<1)ringRaf=requestAnimationFrame(step);
    else{
      ringSpinning=false;
      ringRot=((to%360)+360)%360;
      setSeatsRot(ringRot);
      if(fromSav){fromSav.style.transform='';fromSav.style.transition=''}
      if(toSav){toSav.style.transform='';toSav.style.transition=''}
    }
  };
  ringRaf=requestAnimationFrame(step)
}
const deckBackCls=s=>isFlip(s)?((s.side||'L')==='D'?'fb-l':'fb-d'):isMercy(s)?'nm-b':isExpress(s)?'ex-b':isAllWild(s)?'aw-b':'';
let drawTimers=[],finHold=false;
const clearDrawTimers=()=>{drawTimers.forEach(clearTimeout);drawTimers=[];finHold=false};
const later=(fn,ms)=>{const id=setTimeout(fn,ms);drawTimers.push(id);return id};
function bumpSeatCnt(cntEl,val,mercy){
  if(!cntEl)return;
  cntEl.textContent=String(val);
  if(!cntEl.classList.contains('sw-pcnt'))cntEl.className='cnt'+(mercy&&val>=25?' out':mercy&&val>=20?' warn':'');
  if(cntEl.animate)cntEl.animate([{transform:'scale(1)'},{transform:'scale(1.32)'},{transform:'scale(1)'}],{duration:220,easing:'ease-out'})
}

/* ===== Animasi Tukar & Oper Kartu (4 Fase, 60 FPS GPU-Only) ===== */
let swapLockUntil=0,activeSwapClean=null,activePrevClean=null,swapHoldRing=false,deferredRingTa=null;
const isSwapLocked=()=>SWAP_CFG.lock&&performance.now()<swapLockUntil;
const prefersReduced=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function flushDeferredRing(){
  const hadHold=swapHoldRing,dta=deferredRingTa;
  swapHoldRing=false;deferredRingTa=null;
  if(hadHold&&room&&S&&S.status==='playing'&&ringSeen){
    animRing(dta)
  }
}
function clearSwapAnim(keepRingHold=false){
  swapLockUntil=0;
  if(!keepRingHold){swapHoldRing=false;deferredRingTa=null}
  if(activeSwapClean){const fn=activeSwapClean;activeSwapClean=null;try{fn()}catch{}}
}
function playSwapPhaseSfx(phase,arg=null){
  if(mute||!SWAP_CFG.sfx)return;
  try{
    if(phase==='gather'){try{SM.play('card_shuffle',{volume:.42,pitch:1.26})}catch{}}
    const ctx=(SM&&SM.ctx)||(BGM&&BGM.ctx);
    if(!ctx||ctx.state!=='running')return;
    const now=ctx.currentTime,vol=(SM?SM.masterVolume:.85);
    if(phase==='gather'){
      const len=Math.floor(ctx.sampleRate*.13),buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);
      for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);
      const src=ctx.createBufferSource();src.buffer=buf;
      const flt=ctx.createBiquadFilter();flt.type='bandpass';flt.Q.value=2.4;
      flt.frequency.setValueAtTime(1100,now);flt.frequency.exponentialRampToValueAtTime(3000,now+.12);
      const g=ctx.createGain();g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(vol*.16,now+.025);g.gain.exponentialRampToValueAtTime(.0001,now+.13);
      src.connect(flt);flt.connect(g);g.connect(ctx.destination);src.start(now);src.stop(now+.14)
    }else if(phase==='flight'){
      const dur=Math.max(.22,Math.min(.55,(arg&&arg.dur?arg.dur:400)/1000*.86));
      const len=Math.floor(ctx.sampleRate*dur),buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);
      for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
      const src=ctx.createBufferSource();src.buffer=buf;
      const flt=ctx.createBiquadFilter();flt.type='bandpass';flt.Q.value=arg&&arg.style==='ghost'?3.4:1.9;
      flt.frequency.setValueAtTime(280,now);
      flt.frequency.exponentialRampToValueAtTime(arg&&arg.style==='ghost'?1350:960,now+dur*.48);
      flt.frequency.exponentialRampToValueAtTime(290,now+dur);
      const g=ctx.createGain();g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(vol*.18,now+dur*.4);g.gain.exponentialRampToValueAtTime(.0001,now+dur);
      src.connect(flt);flt.connect(g);g.connect(ctx.destination);src.start(now);src.stop(now+dur+.02);
      if(arg&&arg.style==='vortex'){
        const osc=ctx.createOscillator(),og=ctx.createGain();osc.type='sine';
        osc.frequency.setValueAtTime(180,now);osc.frequency.exponentialRampToValueAtTime(420,now+dur*.5);osc.frequency.exponentialRampToValueAtTime(195,now+dur);
        og.gain.setValueAtTime(.0001,now);og.gain.linearRampToValueAtTime(vol*.08,now+dur*.42);og.gain.exponentialRampToValueAtTime(.0001,now+dur);
        osc.connect(og);og.connect(ctx.destination);osc.start(now);osc.stop(now+dur+.02)
      }
    }else if(phase==='impact'){
      const o1=ctx.createOscillator(),g1=ctx.createGain();o1.type='sine';
      o1.frequency.setValueAtTime(160,now);o1.frequency.exponentialRampToValueAtTime(56,now+.11);
      g1.gain.setValueAtTime(.0001,now);g1.gain.linearRampToValueAtTime(vol*.22,now+.01);g1.gain.exponentialRampToValueAtTime(.0001,now+.12);
      o1.connect(g1);g1.connect(ctx.destination);o1.start(now);o1.stop(now+.13);
      const o2=ctx.createOscillator(),g2=ctx.createGain();o2.type='triangle';
      o2.frequency.setValueAtTime(540,now+.01);o2.frequency.exponentialRampToValueAtTime(240,now+.065);
      g2.gain.setValueAtTime(.0001,now+.01);g2.gain.linearRampToValueAtTime(vol*.11,now+.018);g2.gain.exponentialRampToValueAtTime(.0001,now+.07);
      o2.connect(g2);g2.connect(ctx.destination);o2.start(now+.01);o2.stop(now+.08)
    }else if(phase==='reveal'){
      const delta=typeof arg==='number'?arg:0;
      for(let k=0;k<3;k++){
        setTimeout(()=>{try{SM.play('card_hover',{volume:.4,pitch:1.05+k*.09})}catch{}},k*30)
      }
      const notes=delta<0?[523.25,659.25,783.99]:delta>0?[311.13,261.63,220]:[440,587.33];
      notes.forEach((f,idx)=>{
        const t0=now+.04+idx*(delta>0?.065:.045),o=ctx.createOscillator(),g=ctx.createGain();
        o.type=delta>0?'triangle':'sine';
        o.frequency.setValueAtTime(f,t0);
        g.gain.setValueAtTime(.0001,t0);g.gain.linearRampToValueAtTime(vol*(delta>0?.11:.09),t0+.016);g.gain.exponentialRampToValueAtTime(.0001,t0+.22);
        o.connect(g);g.connect(ctx.destination);o.start(t0);o.stop(t0+.24)
      })
    }
  }catch{}
}
function mkProxyStack(cnt,backUrl,compact=false){
  const el=document.createElement('div');
  el.className='sw-stack'+(compact?' sm':'');
  const bCls=cnt<=3?' small':cnt>=8?' heavy':'';
  const imgTag=backUrl?`<img src="${backUrl}" alt="" draggable="false">`:'';
  el.innerHTML=`<span class="sw-lift" aria-hidden="true"></span><span class="sw-c sw-c1">${imgTag}</span><span class="sw-c sw-c2">${imgTag}</span><span class="sw-c sw-c3">${imgTag}</span>${SWAP_CFG.badge&&cnt>0?`<span class="sw-badge${bCls}">&times;${cnt}</span>`:''}`;
  return el
}
function sampleMoveKeyframes(m,opts){
  const{style,dir,centerPt,ellipse,w,h,compact}=opts;
  const hw=w/2,hh=h/2,p0=m.fromPt,p1=m.toPt,dx=p1.x-p0.x,dy=p1.y-p0.y,dist=Math.hypot(dx,dy)||1;
  const frames=[],N=18;
  const ptAt=t=>{
    if(style==='arc'){
      const nx=-dy/dist,ny=dx/dist,bend=Math.min(compact?56:128,Math.max(compact?34:50,dist*.38));
      const cx=(p0.x+p1.x)/2+nx*bend,cy=(p0.y+p1.y)/2+ny*bend;
      const it=1-t;
      return{x:it*it*p0.x+2*it*t*cx+t*t*p1.x,y:it*it*p0.y+2*it*t*cy+t*t*p1.y,sc:1+.13*Math.sin(Math.PI*t),rot:Math.sin(Math.PI*t)*12*(dx>=0?1:-1)}
    }
    if(style==='vortex'){
      const R=Math.min(compact?24:46,Math.max(compact?14:26,dist*.18));
      const a0=Math.atan2(p0.y-centerPt.y,p0.x-centerPt.x);
      const spin=Math.PI*(dir||1);
      const ex0=centerPt.x+Math.cos(a0)*R,ey0=centerPt.y+Math.sin(a0)*R;
      const ex1=centerPt.x+Math.cos(a0+spin)*R,ey1=centerPt.y+Math.sin(a0+spin)*R;
      if(t<.32){
        const k=t/.32,e=k*k;
        return{x:p0.x+(ex0-p0.x)*e,y:p0.y+(ey0-p0.y)*e,sc:1+.15*k,rot:14*k*(dir||1)}
      }
      if(t<=.68){
        const k=(t-.32)/.36,ang=a0+spin*k;
        return{x:centerPt.x+Math.cos(ang)*R,y:centerPt.y+Math.sin(ang)*R,sc:1.15,rot:(14+180*k)*(dir||1)}
      }
      const k=(t-.68)/.32,e=1-(1-k)*(1-k);
      return{x:ex1+(p1.x-ex1)*e,y:ey1+(p1.y-ey1)*e,sc:1.15-.15*k,rot:(194-14*k)*(dir||1)}
    }
    if(style==='ghost'){
      return{x:p0.x+dx*t,y:p0.y+dy*t,sc:1+.08*Math.sin(Math.PI*t),rot:9*Math.sin(Math.PI*t)*(dx>=0?1:-1)}
    }
    if(ellipse&&typeof m.fromU==='number'&&typeof m.toU==='number'){
      const sd=ellipse.screenDir||1;
      let du=sd>0?((m.toU-m.fromU)%1+1)%1:-(((m.fromU-m.toU)%1+1)%1);
      if(Math.abs(du)<.001)du=sd;
      const u=m.fromU+du*t;
      const[ox,oy]=ellPt(u,ellipse.a,ellipse.b,ellipse.cum);
      let x=ellipse.cx+ox,y=ellipse.cy+oy;
      if(t<.16){const b=t/.16;x=p0.x+(x-p0.x)*b;y=p0.y+(y-p0.y)*b}
      else if(t>.84){const b=(1-t)/.16;x=p1.x+(x-p1.x)*b;y=p1.y+(y-p1.y)*b}
      const[ox2,oy2]=ellPt(u+.015*sd,ellipse.a,ellipse.b,ellipse.cum);
      const lean=Math.max(-14,Math.min(14,(ox2-ox)*.55));
      return{x,y,sc:1+.12*Math.sin(Math.PI*t),rot:lean*Math.sin(Math.PI*t)}
    }
    const nx=-dy/dist,ny=dx/dist,bend=Math.min(compact?36:84,dist*.25)*(dir||1);
    const cx=(p0.x+p1.x)/2+nx*bend,cy=(p0.y+p1.y)/2+ny*bend,it=1-t;
    return{x:it*it*p0.x+2*it*t*cx+t*t*p1.x,y:it*it*p0.y+2*it*t*cy+t*t*p1.y,sc:1+.12*Math.sin(Math.PI*t),rot:11*Math.sin(Math.PI*t)*(dir||1)}
  };
  for(let i=0;i<=N;i++){
    const t=i/N,p=ptAt(t);
    frames.push({transform:`translate3d(${(p.x-hw).toFixed(1)}px,${(p.y-hh).toFixed(1)}px,0) scale(${p.sc.toFixed(3)}) rotate(${p.rot.toFixed(1)}deg)`})
  }
  return frames
}
function playSwapVisual(opts){
  const{
    layerHost,isFixed=true,kind='swap',dir=1,moves=[],centerPt,ellipse=null,backImg='',
    localHandEl=null,localOriginPt=null,localOldCnt=0,localNewCnt=0,
    seatMap=new Map(),ringEl=null,tblEl=null,compact=false,onDone=null,lockInput=false
  }=opts;
  if(!layerHost||!moves.length){onDone&&onDone();return()=>{}}
  const reduced=!GFX.anim;
  const mul=(SWAP_SPEEDS[SWAP_CFG.speed]||SWAP_SPEEDS.normal).mul;
  const style=kind==='swap'?SWAP_CFG.swapStyle:SWAP_CFG.passStyle;
  const timers=[],nodes=[],cleanEls=[];
  const wait=(fn,ms)=>{const id=setTimeout(fn,ms);timers.push(id);return id};
  let finished=false;
  const layer=document.createElement('div');
  layer.className='swap-fx-layer'+(isFixed?' fixed':'');
  layer.setAttribute('aria-hidden','true');
  layerHost.appendChild(layer);
  nodes.push(layer);
  const cleanup=(cancelled=false)=>{
    if(finished)return;
    finished=true;
    timers.forEach(clearTimeout);
    nodes.forEach(n=>{if(n&&n.isConnected)n.remove()});
    cleanEls.forEach(([el,cls])=>{if(el&&el.isConnected)el.classList.remove(cls)});
    if(localHandEl&&localHandEl.isConnected)localHandEl.classList.remove('sw-hidden');
    if(lockInput){
      swapLockUntil=0;
      const gme=$('#gme');if(gme)gme.classList.remove('swap-locked')
    }
    onDone&&onDone(cancelled)
  };
  const cancel=()=>cleanup(true);

  // Tiered reduced-motion path (accessible-animation skill: no large flight, keep clear orientation cues)
  if(reduced){
    seatMap.forEach(info=>{
      if(info.sav){info.sav.classList.add('sw-glow');cleanEls.push([info.sav,'sw-glow'])}
      if(info.cnt)bumpSeatCnt(info.cnt,info.newCnt,info.mercy)
    });
    if(localHandEl&&localHandEl.animate)localHandEl.animate([{opacity:.35},{opacity:1}],{duration:180,easing:'ease-out'});
    playSwapPhaseSfx('impact');
    wait(()=>cleanup(false),240);
    return cancel
  }

  const dGather=Math.round(200*mul);
  const dFlight=Math.round((style==='ghost'?340:style==='vortex'?450:410)*mul);
  const dImpact=Math.round(140*mul);
  const dReveal=Math.round(240*mul);
  const stagger=(kind==='pass'&&style==='wave')?Math.min(45,Math.max(26,Math.round(38*mul*Math.min(1,7/Math.max(1,moves.length))))):0;
  const maxDelay=stagger*Math.max(0,moves.length-1);
  const totalDur=dGather+maxDelay+dFlight+dImpact+(localHandEl&&SWAP_CFG.reveal?dReveal:40);

  if(lockInput&&SWAP_CFG.lock){
    swapLockUntil=performance.now()+totalDur+70;
    const gme=$('#gme');if(gme){gme.classList.add('swap-locked');cleanEls.push([gme,'swap-locked'])}
  }

  // Phase 1: Antisipasi (Gather)
  const glowCls=kind==='swap'&&style==='ghost'?'sw-ghost-glow':'sw-glow';
  seatMap.forEach(info=>{
    if(info.sav){info.sav.classList.add(glowCls);cleanEls.push([info.sav,glowCls])}
    if(info.cnt&&typeof info.oldCnt==='number')info.cnt.textContent=String(info.oldCnt)
  });
  if(localHandEl)localHandEl.classList.add('sw-hidden');
  playSwapPhaseSfx('gather');

  const swW=compact?30:46,swH=compact?45:69;
  const gatherNodes=[];
  if(localHandEl&&localOriginPt&&localOldCnt>0){
    const nG=Math.min(localOldCnt,compact?4:6),spread=compact?16:30;
    for(let g=0;g<nG;g++){
      const gc=document.createElement('div');
      gc.className='sw-gather-c'+(compact?' sm':'');
      if(backImg)gc.innerHTML=`<img src="${backImg}" alt="" draggable="false">`;
      layer.appendChild(gc);gatherNodes.push(gc);
      const off=(g-(nG-1)/2)*spread;
      const sx=localOriginPt.x-swW/2+off,sy=localOriginPt.y-swH/2+Math.abs(off)*.08;
      const ex=localOriginPt.x-swW/2,ey=localOriginPt.y-swH/2;
      gc.animate([
        {transform:`perspective(520px) translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0) rotate(${(off*.28).toFixed(1)}deg) rotateY(0deg) scale(1)`,opacity:1},
        {transform:`perspective(520px) translate3d(${ex.toFixed(1)}px,${ey.toFixed(1)}px,0) rotate(0deg) rotateY(180deg) scale(.86)`,opacity:.95}
      ],{duration:dGather,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'})
    }
  }

  // Phase 2: Terbang (Flight)
  wait(()=>{
    gatherNodes.forEach(n=>n.remove());
    playSwapPhaseSfx('flight',{dur:dFlight,style});

    if(kind==='pass'){
      if(tblEl){tblEl.classList.add('sw-pass-glow');cleanEls.push([tblEl,'sw-pass-glow'])}
      if(ringEl&&ringEl.animate){
        ringEl.animate([{transform:'rotate(0deg) scale(1)'},{transform:`rotate(${(dir||1)*110}deg) scale(1.16)`,offset:.5},{transform:`rotate(${(dir||1)*180}deg) scale(1)`}],{duration:dFlight+maxDelay,easing:'ease-in-out'})
      }
    }

    if(kind==='swap'&&style==='ghost'&&moves.length>=2){
      const a=moves[0].fromPt,b=moves[0].toPt,len=Math.hypot(b.x-a.x,b.y-a.y),ang=Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI;
      const beam=document.createElement('div');
      beam.className='sw-beam'+(compact?' sm':'');
      beam.style.width=len.toFixed(1)+'px';
      layer.appendChild(beam);
      beam.animate([
        {transform:`translate3d(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px,0) rotate(${ang.toFixed(2)}deg) scaleX(0)`,opacity:0},
        {transform:`translate3d(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px,0) rotate(${ang.toFixed(2)}deg) scaleX(1)`,opacity:.95,offset:.28},
        {transform:`translate3d(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px,0) rotate(${ang.toFixed(2)}deg) scaleX(1)`,opacity:.85,offset:.72},
        {transform:`translate3d(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px,0) rotate(${ang.toFixed(2)}deg) scaleX(0)`,opacity:0}
      ],{duration:dFlight+80,easing:'ease-in-out',fill:'forwards'}).onfinish=()=>beam.remove()
    }

    if(kind==='swap'&&style==='arc'&&moves.length>=2){
      const mx=(moves[0].fromPt.x+moves[0].toPt.x)/2,my=(moves[0].fromPt.y+moves[0].toPt.y)/2;
      wait(()=>{
        const cr=document.createElement('div');
        cr.className='sw-cross'+(compact?' sm':'');
        cr.innerHTML='<span>&#8644;</span>';
        layer.appendChild(cr);
        cr.animate([
          {transform:`translate3d(${mx.toFixed(1)}px,${my.toFixed(1)}px,0) translate(-50%,-50%) scale(.45)`,opacity:0},
          {transform:`translate3d(${mx.toFixed(1)}px,${my.toFixed(1)}px,0) translate(-50%,-50%) scale(1.18)`,opacity:1,offset:.38},
          {transform:`translate3d(${mx.toFixed(1)}px,${my.toFixed(1)}px,0) translate(-50%,-50%) scale(.88)`,opacity:0}
        ],{duration:Math.round(220*mul),easing:'cubic-bezier(.22,1,.36,1)',fill:'forwards'}).onfinish=()=>cr.remove()
      },Math.round(dFlight*.42))
    }

    if(kind==='swap'&&style==='vortex'){
      wait(()=>{
        const vr=document.createElement('div');
        vr.className='sw-vortex'+(compact?' sm':'');
        layer.appendChild(vr);
        vr.animate([
          {transform:`translate3d(${centerPt.x.toFixed(1)}px,${centerPt.y.toFixed(1)}px,0) translate(-50%,-50%) scale(.45) rotate(0deg)`,opacity:0},
          {transform:`translate3d(${centerPt.x.toFixed(1)}px,${centerPt.y.toFixed(1)}px,0) translate(-50%,-50%) scale(1.12) rotate(${180*(dir||1)}deg)`,opacity:.92,offset:.5},
          {transform:`translate3d(${centerPt.x.toFixed(1)}px,${centerPt.y.toFixed(1)}px,0) translate(-50%,-50%) scale(.6) rotate(${360*(dir||1)}deg)`,opacity:0}
        ],{duration:Math.round(dFlight*.68),easing:'ease-in-out',fill:'forwards'}).onfinish=()=>vr.remove()
      },Math.round(dFlight*.22))
    }

    let impactSoundPlayed=false;
    moves.forEach((m,mi)=>{
      const delay=mi*stagger;
      const frames=sampleMoveKeyframes(m,{style,dir,centerPt,ellipse,w:swW,h:swH,compact});
      const stack=mkProxyStack(m.cnt,backImg,compact);
      layer.appendChild(stack);
      const lift=stack.querySelector('.sw-lift');
      if(lift)lift.animate([{opacity:.22},{opacity:1,offset:.5},{opacity:.28}],{duration:dFlight,delay,easing:'ease-in-out',fill:'both'});

      if(kind==='swap'&&style==='ghost'){
        for(let tIdx=1;tIdx<=2;tIdx++){
          const tr=mkProxyStack(0,backImg,compact);
          tr.classList.add('sw-trail');
          layer.appendChild(tr);
          const trFrames=frames.map((f,idx)=>({...f,opacity:idx===0||idx===frames.length-1?0:(tIdx===1?.42:.2)}));
          tr.animate(trFrames,{duration:dFlight,delay:delay+tIdx*34,easing:'cubic-bezier(.25,.08,.2,1)',fill:'both'}).onfinish=()=>tr.remove()
        }
      }

      const anim=stack.animate(frames,{
        duration:dFlight,
        delay,
        easing:style==='vortex'?'linear':style==='ghost'?'cubic-bezier(.22,.08,.18,1)':'cubic-bezier(.34,.04,.22,1)',
        fill:'both'
      });

      // Phase 3: Mendarat (Impact)
      anim.onfinish=()=>{
        if(finished){stack.remove();return}
        if(!impactSoundPlayed){impactSoundPlayed=true;playSwapPhaseSfx('impact')}
        const dstInfo=seatMap.get(m.toId);
        if(dstInfo&&dstInfo.cnt)bumpSeatCnt(dstInfo.cnt,dstInfo.newCnt,dstInfo.mercy);
        const lx=(m.toPt.x-swW/2).toFixed(1),ly=(m.toPt.y-swH/2).toFixed(1);
        stack.animate([
          {transform:`translate3d(${lx}px,${ly}px,0) scale(1.06)`,opacity:1},
          {transform:`translate3d(${lx}px,${ly}px,0) scale(.91)`,opacity:1,offset:.48},
          {transform:`translate3d(${lx}px,${ly}px,0) scale(1.04)`,opacity:0}
        ],{duration:dImpact,easing:'cubic-bezier(.34,1.56,.64,1)',fill:'forwards'}).onfinish=()=>stack.remove()
      }
    })
  },dGather);

  // Phase 4: Terbuka (Reveal & Fan-Out) for local player
  const revealAt=dGather+maxDelay+dFlight+Math.round(dImpact*.65);
  wait(()=>{
    if(localHandEl&&localHandEl.isConnected){
      localHandEl.classList.remove('sw-hidden');
      if(SWAP_CFG.reveal){
        const cards=[...localHandEl.querySelectorAll('.c')].slice(0,14);
        if(cards.length){
          // Batch ALL DOM reads before writing animations (zero layout thrashing!)
          const hr=localHandEl.getBoundingClientRect();
          const hcx=hr.left+hr.width/2;
          const rects=cards.map(c=>c.getBoundingClientRect());
          const cardStag=Math.min(26,Math.max(16,Math.round(200*mul/Math.max(1,cards.length))));
          cards.forEach((c,idx)=>{
            const cr=rects[idx],dxC=hcx-(cr.left+cr.width/2);
            c.animate([
              {transform:`perspective(640px) translate3d(${dxC.toFixed(1)}px,16px,0) scale(.84) rotateY(-88deg)`,opacity:.15},
              {transform:'perspective(640px) translate3d(0,0,0) scale(1) rotateY(0deg)',opacity:1}
            ],{duration:dReveal,delay:idx*cardStag,easing:'cubic-bezier(.22,1.22,.36,1)',fill:'backwards'})
          })
        }
      }
      playSwapPhaseSfx('reveal',localNewCnt-localOldCnt)
    }
  },revealAt);

  wait(()=>cleanup(false),totalDur+40);
  return cancel
}
function runSwapAnim(prev,next,sw){
  clearSwapAnim(true);
  if(!sw||!Array.isArray(sw.moves)||!sw.moves.length||!SWAP_CFG.on)return false;
  const tbl=$('#tbl');if(!tbl)return false;
  const m=tblM&&tblM.t.isConnected?tblM:layoutTable();
  // Batch ALL DOM reads first!
  const tblR=tbl.getBoundingClientRect();
  const handEl=$('.hand');
  const handR=handEl&&handEl.offsetWidth?handEl.getBoundingClientRect():null;
  const seatPts=new Map(),seatMap=new Map(),seatU=new Map();
  const mercy=isMercy(next),flw=follow();
  const oldById=new Map(prev.players.map(p=>[p.id,p]));
  const newById=new Map(next.players.map(p=>[p.id,p]));
  const involved=new Set();
  sw.moves.forEach(mv=>{involved.add(mv.from);involved.add(mv.to)});
  involved.forEach(uid=>{
    const sxEl=tbl.querySelector(`.sx[data-u="${uid}"]`);
    const sav=sxEl&&sxEl.querySelector('.sav');
    const cnt=sxEl&&sxEl.querySelector('.cnt');
    if(sav){
      const r=sav.getBoundingClientRect();
      seatPts.set(uid,{x:r.left+r.width/2,y:r.top+r.height/2})
    }
    if(sxEl&&m&&m.n){
      seatU.set(uid,(((+sxEl.dataset.r/m.n+ringRot/360)%1)+1)%1)
    }
    const op=oldById.get(uid),np2=newById.get(uid);
    seatMap.set(uid,{sav,cnt,oldCnt:op?op.hand.length:0,newCnt:np2?np2.hand.length:0,mercy})
  });
  const localInvolved=involved.has(pid)&&!!handR;
  const localOrigin=handR?{x:handR.left+handR.width/2,y:handR.top+handR.height*.46}:null;
  const ptOf=uid=>(uid===pid&&localOrigin)?localOrigin:(seatPts.get(uid)||{x:tblR.left+tblR.width/2,y:tblR.top+tblR.height/2});
  let ordered=sw.moves.slice();
  if(sw.kind==='pass'&&SWAP_CFG.passStyle==='wave'){
    const np=next.players.length,startI=prev.turn||0,stepD=sw.dir===-1?-1:1;
    const rankOf=new Map();
    for(let k=0;k<np;k++){
      const pObj=next.players[((startI+k*stepD)%np+np)%np];
      if(pObj)rankOf.set(pObj.id,k)
    }
    ordered.sort((a,b)=>(rankOf.get(a.from)??99)-(rankOf.get(b.from)??99))
  }
  const moves=ordered.map(mv=>({
    fromId:mv.from,toId:mv.to,cnt:mv.cnt,
    fromPt:ptOf(mv.from),toPt:ptOf(mv.to),
    fromU:seatU.get(mv.from),toU:seatU.get(mv.to)
  }));
  const centerPt={x:tblR.left+tblR.width/2,y:tblR.top+tblR.height/2};
  const ellipse=sw.kind==='pass'&&m?{cx:tblR.left+m.W/2,cy:tblR.top+m.H/2,a:m.a,b:m.b,cum:m.cum,screenDir:(flw?-1:1)*(sw.dir||1)}:null;
  const oldMe=oldById.get(pid),newMe=newById.get(pid);
  const myOut=moves.find(x=>x.fromId===pid),myIn=moves.find(x=>x.toId===pid);
  let doneHandled=false;
  const myClean=playSwapVisual({
    layerHost:document.body,isFixed:true,kind:sw.kind,dir:sw.dir||1,moves,centerPt,ellipse,
    backImg:backSrc(next,false),
    localHandEl:localInvolved?handEl:null,
    localOriginPt:localInvolved?localOrigin:null,
    localOldCnt:myOut?myOut.cnt:(oldMe?oldMe.hand.length:0),
    localNewCnt:myIn?myIn.cnt:(newMe?newMe.hand.length:0),
    seatMap,ringEl:tbl.querySelector('.ringb'),tblEl:tbl,compact:false,lockInput:true,
    onDone:(cancelled)=>{
      if(doneHandled)return;
      doneHandled=true;
      if(activeSwapClean===myClean)activeSwapClean=null;
      if(!cancelled)flushDeferredRing()
    }
  });
  activeSwapClean=myClean;
  return true
}
function runSwapPreview(kind='swap'){
  if(activePrevClean){try{activePrevClean()}catch{}activePrevClean=null}
  const box=$('#sw-prev');if(!box)return;
  if(!SWAP_CFG.on){toast('Aktifkan animasi tukar kartu dulu untuk melihat pratinjau');return}
  const br=box.getBoundingClientRect();
  const seatNodes=[...box.querySelectorAll('.sw-pseat')];
  if(seatNodes.length<4)return;
  const pts={},seatMap=new Map();
  const baseCounts=kind==='swap'?{p0:2,p1:5,p2:11,p3:6}:{p0:3,p1:8,p2:2,p3:10};
  const nextCounts=kind==='swap'?{p0:11,p1:5,p2:2,p3:6}:{p0:10,p1:3,p2:8,p3:2};
  const involvedPrev=new Set(kind==='swap'?['p0','p2']:['p0','p1','p2','p3']);
  seatNodes.forEach(el=>{
    const id=el.dataset.sp,r=el.getBoundingClientRect();
    pts[id]={x:r.left-br.left+r.width/2,y:r.top-br.top+r.height/2};
    const cntEl=el.querySelector('.sw-pcnt');
    if(involvedPrev.has(id))seatMap.set(id,{sav:el,cnt:cntEl,oldCnt:baseCounts[id],newCnt:nextCounts[id],mercy:false})
  });
  const handEl=box.querySelector('.sw-phand');
  const hr=handEl?handEl.getBoundingClientRect():null;
  const localOrigin=hr?{x:hr.left-br.left+hr.width/2,y:hr.top-br.top+hr.height/2}:pts.p0;
  const cx=br.width/2,cy=br.height*.44,a=br.width*.37,b=br.height*.31,cum=ellTable(a,b);
  const moves=kind==='swap'
    ?[
      {fromId:'p0',toId:'p2',fromPt:localOrigin,toPt:pts.p2,cnt:baseCounts.p0},
      {fromId:'p2',toId:'p0',fromPt:pts.p2,toPt:localOrigin,cnt:baseCounts.p2}
    ]
    :[
      {fromId:'p0',toId:'p1',fromPt:localOrigin,toPt:pts.p1,cnt:baseCounts.p0,fromU:0,toU:.25},
      {fromId:'p1',toId:'p2',fromPt:pts.p1,toPt:pts.p2,cnt:baseCounts.p1,fromU:.25,toU:.5},
      {fromId:'p2',toId:'p3',fromPt:pts.p2,toPt:pts.p3,cnt:baseCounts.p2,fromU:.5,toU:.75},
      {fromId:'p3',toId:'p0',fromPt:pts.p3,toPt:localOrigin,cnt:baseCounts.p3,fromU:.75,toU:1}
    ];
  activePrevClean=playSwapVisual({
    layerHost:box,isFixed:false,kind,dir:1,moves,
    centerPt:{x:cx,y:cy},
    ellipse:kind==='pass'?{cx,cy,a,b,cum,screenDir:1}:null,
    backImg:'uno_no_mercy_assets/svg/back.svg',
    localHandEl:handEl,localOriginPt:localOrigin,
    localOldCnt:baseCounts.p0,localNewCnt:nextCounts.p0,
    seatMap,ringEl:box.querySelector('.sw-pring'),tblEl:box,compact:true,lockInput:false,
    onDone:()=>{activePrevClean=null}
  })
}
let activeDomPrevClean=null;
function runDomThrowPreview(styleOverride=null){
  if(activeDomPrevClean){try{activeDomPrevClean()}catch{}activeDomPrevClean=null}
  const box=$('#dom-throw-prev');if(!box)return;
  if(!styleOverride&&!DOM_THROW_CFG.on){toast('Aktifkan animasi lempar batu dulu untuk melihat pratinjau');return}
  const style=styleOverride&&DOM_THROW_STYLES[styleOverride]?styleOverride:DOM_THROW_CFG.style;
  const srcEl=box.querySelector('#domPrevSrc');
  const slotEl=box.querySelector('#domPrevSlot');
  if(!srcEl||!slotEl)return;
  const br=box.getBoundingClientRect(),sr=srcEl.getBoundingClientRect(),dr=slotEl.getBoundingClientRect();
  if(!dr.width||!dr.height)return;
  const thVal=st.get('cardplus_domino_theme');
  const tileTh=['gaple_indonesia','classic_ivory_color','royal_dark_neon','warm_wood_luxury'].includes(thVal)?thVal:'gaple_indonesia';
  const svgUrl=`card_plus_domino_assets/tiles/${tileTh}/svg/domino_6_6.svg`;
  const w=dr.width||24,h=dr.height||46;
  const endCx=dr.left-br.left+dr.width/2,endCy=dr.top-br.top+dr.height/2;
  const startCx=sr.left-br.left+sr.width/2,startCy=sr.top-br.top+sr.height/2;
  const dx=startCx-endCx,dy=startCy-endCy,dist=Math.hypot(dx,dy)||1;
  slotEl.classList.remove('landed');
  box.classList.remove('dom-shake');

  const timers=[],nodes=[];
  let cleaned=false;
  const trackNode=n=>{nodes.push(n);box.appendChild(n);return n};
  const cleanup=(land=false)=>{
    if(cleaned)return;
    cleaned=true;
    timers.forEach(t=>clearTimeout(t));
    nodes.forEach(n=>{if(n&&n.isConnected)n.remove()});
    if(box.isConnected)box.classList.remove('dom-shake');
    if(land&&slotEl.isConnected)slotEl.classList.add('landed');
    if(activeDomPrevClean===cancelFn)activeDomPrevClean=null
  };
  const cancelFn=()=>cleanup(true);
  activeDomPrevClean=cancelFn;

  const fly=trackNode(document.createElement('div'));
  fly.className='dom-throw-fly in-prev';
  fly.style.left=`${(endCx-w/2).toFixed(1)}px`;
  fly.style.top=`${(endCy-h/2).toFixed(1)}px`;
  fly.style.width=`${w.toFixed(1)}px`;
  fly.style.height=`${h.toFixed(1)}px`;
  fly.innerHTML=`<img src="${svgUrl}" alt="" draggable="false">`;

  const shakeBox=()=>{
    if(!box.isConnected||cleaned)return;
    box.classList.remove('dom-shake');void box.offsetWidth;box.classList.add('dom-shake');
    timers.push(setTimeout(()=>{if(box.isConnected)box.classList.remove('dom-shake')},220))
  };
  const spawnRipple=()=>{
    if(cleaned)return;
    const rp=trackNode(document.createElement('div'));
    rp.className='dom-ripple in-prev';
    rp.style.left=`${(endCx-18).toFixed(1)}px`;rp.style.top=`${(endCy-18).toFixed(1)}px`;
    rp.animate([{transform:'scale(.55)',opacity:.92},{transform:'scale(2.45)',opacity:0}],{duration:360,easing:'cubic-bezier(0.16,1,0.3,1)',fill:'forwards'}).onfinish=()=>rp.remove()
  };
  const spawnSpeedLines=()=>{
    if(cleaned)return;
    const ang=Math.atan2(endCy-startCy,endCx-startCx)*180/Math.PI;
    const len=Math.max(32,Math.min(92,dist*.68));
    const nx=-(endCy-startCy)/dist,ny=(endCx-startCx)/dist;
    [-9,0,9].forEach((off,i)=>{
      const ln=trackNode(document.createElement('div'));
      ln.className='dom-speed-line in-prev';
      ln.style.left=`${(startCx+nx*off).toFixed(1)}px`;ln.style.top=`${(startCy+ny*off).toFixed(1)}px`;
      ln.style.width=`${len.toFixed(1)}px`;
      ln.animate([
        {transform:`rotate(${ang.toFixed(1)}deg) scaleX(.15)`,opacity:0},
        {transform:`rotate(${ang.toFixed(1)}deg) translate3d(${(dist*.24).toFixed(1)}px,0,0) scaleX(1)`,opacity:.94,offset:.42},
        {transform:`rotate(${ang.toFixed(1)}deg) translate3d(${(dist*.62).toFixed(1)}px,0,0) scaleX(.22)`,opacity:0}
      ],{duration:200,delay:i*22,easing:'ease-out',fill:'forwards'}).onfinish=()=>ln.remove()
    })
  };
  const spawnFinisherFx=()=>{
    if(cleaned)return;
    shakeBox();spawnRipple();
    const fl=trackNode(document.createElement('div'));
    fl.className='dom-flash in-prev';
    fl.style.left=`${(endCx-34).toFixed(1)}px`;fl.style.top=`${(endCy-34).toFixed(1)}px`;
    fl.animate([
      {transform:'scale(.35)',opacity:1},
      {transform:'scale(1.45)',opacity:.84,offset:.38},
      {transform:'scale(2.05)',opacity:0}
    ],{duration:340,easing:'cubic-bezier(0.22,1,0.36,1)',fill:'forwards'}).onfinish=()=>fl.remove();
    for(let k=0;k<8;k++){
      const a=(k/8)*Math.PI*2+(k%2?.16:-.12),rad=24+(k%3)*12;
      const sp=trackNode(document.createElement('div'));
      sp.className='dom-spark-p in-prev';
      sp.style.left=`${(endCx-3).toFixed(1)}px`;sp.style.top=`${(endCy-3).toFixed(1)}px`;
      if(k%3===0)sp.style.background='#ffffff';
      sp.animate([
        {transform:'translate3d(0,0,0) scale(1.1)',opacity:1},
        {transform:`translate3d(${(Math.cos(a)*rad).toFixed(1)}px,${(Math.sin(a)*rad).toFixed(1)}px,0) scale(.2)`,opacity:0}
      ],{duration:320+(k%3)*40,easing:'cubic-bezier(0.16,1,0.3,1)',fill:'forwards'}).onfinish=()=>sp.remove()
    }
  };

  let anim;
  if(style==='slam'){
    const lx=dx*.32,ly=dy*.32-26;
    anim=fly.animate([
      {transform:`translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(.94) rotate(-10deg)`,filter:'drop-shadow(0 5px 6px rgba(0,0,0,.4))',opacity:.92},
      {transform:`translate3d(${lx.toFixed(1)}px,${ly.toFixed(1)}px,0) scale(1.46) rotate(4deg)`,filter:'drop-shadow(0 20px 14px rgba(0,0,0,.46))',opacity:1,offset:.56},
      {transform:'translate3d(0,0,0) scale(.95) rotate(0deg)',filter:'drop-shadow(0 2px 3px rgba(0,0,0,.42))',opacity:1,offset:.88},
      {transform:'translate3d(0,0,0) scale(1) rotate(0deg)',filter:'drop-shadow(0 3px 4px rgba(0,0,0,.42))',opacity:1}
    ],{duration:340,easing:'cubic-bezier(0.32,0.04,0.24,1)',fill:'forwards'});
    timers.push(setTimeout(()=>{shakeBox();spawnRipple()},280))
  }else if(style==='arc'){
    const nx=-dy/dist,ny=dx/dist,bend=Math.min(72,Math.max(40,dist*.48));
    const cx=dx/2+nx*bend,cy=dy/2+ny*bend-16,frames=[];
    for(let i=0;i<=16;i++){
      const t=i/16,u=1-t,x=u*u*dx+2*u*t*cx,y=u*u*dy+2*u*t*cy;
      const sc=1+Math.sin(t*Math.PI)*.24,rot=-360*(1-t);
      frames.push({transform:`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${sc.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`,filter:`drop-shadow(0 ${(4+Math.sin(t*Math.PI)*11).toFixed(1)}px ${(5+Math.sin(t*Math.PI)*8).toFixed(1)}px rgba(0,0,0,.42))`,opacity:i===0?.92:1})
    }
    anim=fly.animate(frames,{duration:430,easing:'cubic-bezier(0.22,0.85,0.34,1)',fill:'forwards'})
  }else if(style==='finisher'){
    anim=fly.animate([
      {transform:`translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(.96) rotate(-6deg)`,filter:'drop-shadow(0 0 0 rgba(255,212,71,0))',opacity:.96},
      {transform:`translate3d(${(dx*1.04).toFixed(1)}px,${(dy*1.04-5).toFixed(1)}px,0) scale(1.22) rotate(-10deg)`,filter:'drop-shadow(0 0 13px rgba(255,212,71,.98)) drop-shadow(0 0 22px rgba(255,140,0,.8))',opacity:1,offset:.28},
      {transform:`translate3d(${(dx*.34).toFixed(1)}px,${(dy*.34-4).toFixed(1)}px,0) scale(1.18) rotate(3deg)`,filter:'drop-shadow(0 0 15px rgba(255,232,128,.96))',opacity:1,offset:.68},
      {transform:'translate3d(0,0,0) scale(.94) rotate(0deg)',filter:'drop-shadow(0 0 10px rgba(255,212,71,.75))',opacity:1,offset:.88},
      {transform:'translate3d(0,0,0) scale(1) rotate(0deg)',filter:'drop-shadow(0 3px 4px rgba(0,0,0,.42))',opacity:1}
    ],{duration:420,easing:'cubic-bezier(0.22,0.9,0.3,1)',fill:'forwards'});
    timers.push(setTimeout(spawnSpeedLines,105));
    timers.push(setTimeout(spawnFinisherFx,345))
  }else{
    anim=fly.animate([
      {transform:`translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(.94) rotate(-6deg)`,filter:'drop-shadow(0 6px 8px rgba(0,0,0,.38))',opacity:.92},
      {transform:`translate3d(${(dx*.22).toFixed(1)}px,${(dy*.22-3).toFixed(1)}px,0) scale(1.06) rotate(-1deg)`,filter:'drop-shadow(0 8px 10px rgba(0,0,0,.4))',opacity:1,offset:.62},
      {transform:'translate3d(0,0,0) scale(1) rotate(0deg)',filter:'drop-shadow(0 3px 4px rgba(0,0,0,.42))',opacity:1}
    ],{duration:245,easing:'cubic-bezier(0.16,1,0.3,1)',fill:'forwards'})
  }
  const onDone=()=>{
    if(fly.isConnected)fly.remove();
    if(!cleaned&&slotEl.isConnected)slotEl.classList.add('landed');
    timers.push(setTimeout(()=>{if(activeDomPrevClean===cancelFn)cleanup(true)},420))
  };
  anim.onfinish=onDone;anim.oncancel=onDone
}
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
    const vo={muted:mute,volume:SM?SM.masterVolume:.85};
    if(a.status!=='playing'&&b.status==='playing'){
      domMod.ui.playDomSfx('sfx_domino_shuffle',vo);
      if(zoomOn()&&!(b.board&&b.board.length)&&b.players.some(p=>p.id===pid&&!p.w)){
        dealState=1;
        if(!zt&&screenKind()==='game'){$('#app').classList.add('dealing');maybeDeal()}
      }
      return
    }
    const mv=b.lastMove;
    const newMove=mv&&(!a.lastMove||a.lastMove.seq!==mv.seq);
    if(newMove){
      if(mv.type==='play'){
        if(domMod.ui.playDominoThrowAnim){
          domMod.ui.playDominoThrowAnim({move:mv,pid,st,cfg:DOM_THROW_CFG,animOn:GFX.anim})
        }
        domMod.ui.playDomSfx(mv.dbl?'sfx_domino_place_balak':'sfx_domino_place_normal',vo);
        if(mv.dbl&&b.status==='playing')domMod.ui.showDomFx('fx_balak',GFX.act)
      }else if(mv.type==='draw'){
        domMod.ui.playDomSfx('sfx_domino_draw',vo)
      }else if(mv.type==='pass'){
        domMod.ui.playDomSfx('sfx_domino_pass_lewat',vo);
        if(b.status==='playing')domMod.ui.showDomFx('fx_lewat',GFX.act)
      }
    }
    if(a.status==='playing'&&b.status==='finished'){
      const me=b.players.find(p=>p.id===pid);
      if(b.endReason==='gaple'){
        domMod.ui.playDomSfx('sfx_domino_gaple_lock',vo);
        domMod.ui.showDomFx('fx_gaple',GFX.act)
      }else if(me&&me.rank===1){
        setTimeout(()=>domMod.ui.playDomSfx('sfx_domino_win_fanfare',vo),180);
        domMod.ui.showDomFx('fx_domino_win',GFX.act)
      }else{
        setTimeout(()=>domMod.ui.playDomSfx('sfx_domino_lose_soft',vo),180);
        if(b.balakMati&&b.balakMati.length)domMod.ui.showDomFx('fx_balak_mati',GFX.act)
      }
    }
    return
  }
  if(isPoker(b)){
    if(!pokerMod)return;
    const pkAudioVol=SM?SM.masterVolume:.85;
    if(pokerMod.sfx&&pokerMod.sfx.capsaAudio){
      pokerMod.sfx.capsaAudio.sync(mute,pkAudioVol);
      pokerMod.sfx.capsaAudio.preloadAll()
    }
    if(a.status!=='playing'&&b.status==='playing'){
      const noMovesYet=isCangkulan(b)?!b.lastMove:!b.table;
      if(zoomOn()&&noMovesYet&&b.players.some(p=>p.id===pid&&!p.w)){
        dealState=1;
        if(!zt&&screenKind()==='game'){$('#app').classList.add('dealing');maybeDeal()}
      }else{
        pkSfx('shuffle')
      }
      return
    }
    const mv=b.lastMove;
    const newMove=mv&&(!a.lastMove||a.lastMove.seq!==mv.seq);
    const isNowMyTurn=b.status==='playing'&&b.players[b.turn]&&b.players[b.turn].id===pid;
    if(newMove){
      if(isCangkulan(b)){
        if(mv.type==='play'){
          const isWinPlay=Boolean(mv.isWin||b.status==='finished');
          const finRank=Number(mv.finishedRank)||0;
          if(pokerMod.ui.playCangkulanThrow){
            pokerMod.ui.playCangkulanThrow({
              byId:mv.by,
              card:(mv.cards&&mv.cards[0])||'',
              pid,
              isWin:isWinPlay,
              finishedRank:finRank,
              animOn:GFX.anim,
              fxAct:GFX.act,
              audioMuted:mute,
              audioVolume:pkAudioVol
            })
          }
          if(mv.trickResolved&&b.status==='playing'){
            pkSfx('tableClear',{delay:.22});
            if(b.lastFx)pokerMod.ui.showPokerFx(b.lastFx,GFX.act)
          }else if(b.lastFx&&b.status==='playing'){
            pokerMod.ui.showPokerFx(b.lastFx,GFX.act)
          }
          if(finRank>0&&b.status==='playing'&&mv.by===pid)pkSfx('roundWin',{delay:.42});
          if(isNowMyTurn&&mv.by!==pid)pkSfx('turnNotify',{delay:.42})
        }else if(mv.type==='cangkul_draw'){
          pkSfx('deal');
          if(pokerMod.ui.playCangkulanDraw)pokerMod.ui.playCangkulanDraw({byId:mv.by,pid,st,animOn:GFX.anim})
        }else if(mv.type==='cangkul_take'){
          pkSfx('tableClear');
          if(b.lastFx&&b.status==='playing')pokerMod.ui.showPokerFx(b.lastFx,GFX.act);
          if(isNowMyTurn)pkSfx('turnNotify',{delay:.34})
        }else if(mv.type==='cangkul_pass'){
          pkSfx('pass');
          if(b.lastFx&&b.status==='playing')pokerMod.ui.showPokerFx(b.lastFx,GFX.act);
          if(isNowMyTurn&&mv.by!==pid)pkSfx('turnNotify',{delay:.32})
        }
      }else if(mv.type==='play'){
        const isWinPlay=Boolean(mv.isWin||b.status==='finished');
        const finRank=Number(mv.finishedRank)||0;
        if(pokerMod.ui.playPokerThrowAnim){
          pokerMod.ui.playPokerThrowAnim({
            byId:mv.by,
            byName:mv.byName||'',
            cards:mv.cards||[],
            comboType:mv.comboType||'',
            cat:mv.cat||0,
            isWin:isWinPlay,
            finishedRank:finRank,
            pid,
            animOn:GFX.anim,
            fxAct:GFX.act,
            audioMuted:mute,
            audioVolume:pkAudioVol
          })
        }
        if(finRank>0&&b.status==='playing'&&mv.by===pid)pkSfx('roundWin',{delay:.42});
        if(isNowMyTurn&&mv.by!==pid)pkSfx('turnNotify',{delay:.42})
      }else if(mv.type==='clear'){
        pkSfx('tableClear');
        const prevHist=(a.history&&a.history.length)?a.history:(a.table?[a.table]:[]);
        if(pokerMod.ui.playPokerSweepAnim)pokerMod.ui.playPokerSweepAnim(prevHist,GFX.anim);
        if(b.lastFx&&b.status==='playing')pokerMod.ui.showPokerFx(b.lastFx,GFX.act);
        if(isNowMyTurn)pkSfx('turnNotify',{delay:.34})
      }else if(mv.type==='pass'){
        pkSfx('pass');
        if(b.lastFx&&b.status==='playing')pokerMod.ui.showPokerFx(b.lastFx,GFX.act);
        if(isNowMyTurn&&mv.by!==pid)pkSfx('turnNotify',{delay:.32})
      }
    }
    if(a.status==='playing'&&b.status==='finished'){
      const me=b.players.find(p=>p.id===pid);
      const meWonOrSafe=Boolean(me&&!me.l);
      pkSfx(meWonOrSafe?'roundWin':'roundLose',{delay:.44});
      const finOv=$('#finov');
      if(finOv&&GFX.anim){
        finOv.style.opacity='0';
        finOv.style.pointerEvents='none';
        finOv.style.transition='opacity .28s ease';
        setTimeout(()=>{
          document.querySelectorAll('.cfx-banner').forEach(n=>n.remove());
          if(finOv.isConnected){finOv.style.opacity='';finOv.style.pointerEvents=''}
        },640)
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
  const me=b.players.findIndex(p=>p.id===pid),ap=a.turn,sd=b.side||'L',mercy=isMercy(b),allwild=isAllWild(b);
  if(a.players.length!==b.players.length){
    sfx(b.players.length>a.players.length?'join':'leave');
    if(b.status==='finished'&&me>=0&&b.players[me].rank)setTimeout(sfx,300,b.players[me].l||b.players[me].elim?'lose':'win');
    return
  }
  const recycled=b.draw.length>a.draw.length&&a.discard.length>2&&b.discard.length<=2;
  if(recycled)sfx('shuffle');
  if(a.needCol&&!b.needCol&&ap!==me)sfx('wild_col');
  if(a.roul&&!b.roul){sfx('roulette');showTableFx('color_indicators/color_roulette_wheel.svg','',true)}
  if(!a.roul&&b.roul&&b.roul.to===pid)setTimeout(sfx,260,'urgent');
  const lm=b.lastMulti&&b.lastMulti.n>1?b.lastMulti:null;
  const flipped=isFlip(b)&&a.side&&b.side&&a.side!==b.side;
  const multiFlip=isFlip(b)&&!!(lm&&lm.flips>0);
  const cardPlayed=b.discard.length>a.discard.length||(b.discard.length===1&&a.discard.length>1&&!b.drew&&a.players[ap]&&b.players[ap]&&b.players[ap].hand.length!==a.players[ap].hand.length);
  const lastDisc=cardPlayed&&b.discard.length?face(b.discard[b.discard.length-1],sd):'';
  const isSwapPlay=lastDisc==='WX'||(mercy&&lastDisc&&lastDisc[0]!=='W'&&(lastDisc.slice(1)==='7'||lastDisc.slice(1)==='0'));
  const hasSwapAnim=!!(b.lastSwap&&SWAP_CFG.on&&b.status==='playing');
  if(b.status!=='playing')clearSwapAnim();
  if(flipped||multiFlip){
    sfx('play');
    setTimeout(()=>sfxCardAction('flip',{flipToSide:b.side==='D'?'dark':'light'}),70);
    setTimeout(()=>showTableFx('action_fx/fx_flip.svg',multiFlip&&lm.flips>1?lm.flips+'x':''),80);
    if(GFX.anim){const gm=$('.gm');if(gm){gm.classList.add('flipping');setTimeout(()=>gm.classList.remove('flipping'),460)}}
    lastRect=null
  }else if(cardPlayed&&b.discard.length){
    const raw=b.discard[b.discard.length-1],fc=lastDisc,t=$('#disc .c:last-child');
    const from=ap===me&&lastRect?lastRect:rect(`.sx[data-p="${ap}"] .sav`);lastRect=null;
    if(lm&&lm.n>1){
      const visN=Math.min(lm.n,4,b.discard.length),discRect=rect('#disc');
      for(let j=0;j<visN-1;j++){
        const cRaw=b.discard[b.discard.length-visN+j];
        later(()=>{
          sfx('play');
          if(from&&discRect)fly(from,discRect,card(cRaw,'','','',sd,b.mode),0,null,210)
        },j*50)
      }
      later(()=>{
        throwCard(from,t,raw,b.color==='W'?'':b.color,sd,b.mode);
        sfx('play')
      },(visN-1)*50)
    }else{
      throwCard(from,t,raw,b.color==='W'?'':b.color,sd,b.mode);
      sfx('play')
    }
    const actId=cardActionId(fc,mercy);
    const skipWildDup=actId==='wild'&&(allwild||ap===me);
    if(actId&&!skipWildDup&&!(hasSwapAnim&&(actId==='swap'||actId==='pass_all'||actId==='wild_forced_swap')))setTimeout(()=>sfxCardAction(actId),75);
    if(!hasSwapAnim||!isSwapPlay)setTimeout(()=>triggerCardFx(fc,mercy,lm),85)
  }
  if(hasSwapAnim)runSwapAnim(a,b,b.lastSwap);
  const drawTasks=[];
  b.players.forEach((p,i)=>{
    const o=a.players[i];if(!o)return;
    const justElim=p.elim&&!o.elim;
    if(justElim){
      const cards=Array.isArray(p.ec)&&p.ec.length?p.ec:Array(Math.max(1,25-o.hand.length)).fill('');
      drawTasks.push({i,p,o,cards,g:cards.length,elim:true})
    }else{
      const g=p.hand.length-o.hand.length;
      if(g>0&&!isSwapPlay)drawTasks.push({i,p,o,cards:p.hand.slice(o.hand.length),g,elim:false})
    }
    if(!justElim&&p.hand.length===1&&(o.hand.length>1||lastDisc==='WX'))setTimeout(sfx,180,'uno')
  });
  let maxEnd=0;
  const needHold=drawTasks.some(t=>t.elim)||(b.status==='finished'&&drawTasks.some(t=>t.g>=2));
  if(needHold&&b.status==='finished'){
    finHold=true;
    const fo=$('#finov');if(fo)fo.style.display='none'
  }
  drawTasks.forEach(({i,p,o,cards,g,elim})=>{
    const gap=g<=4?115:g<=10?85:Math.max(55,Math.round(950/g)),flyDur=230;
    const seatEl=document.querySelector(`.sx[data-p="${i}"]`),cntEl=seatEl&&seatEl.querySelector('.cnt');
    if(seatEl&&elim){
      seatEl.classList.remove('elim');
      if(cntEl){cntEl.className='cnt'+(mercy&&o.hand.length>=20?' warn':'');cntEl.textContent=String(o.hand.length)}
    }else if(cntEl){
      cntEl.textContent=String(o.hand.length)
    }
    if(i===me&&elim){
      const sp=$('.spec'),handEl=$('.hand');
      if(sp)sp.style.display='none';
      if(handEl){
        const prevHtml=o.hand.map((c,idx)=>card(c,'','',idx?'style="margin-left:8px"':'',sd,b.mode)).join('');
        const newHtml=cards.map((c,k)=>c?card(c,'','',`data-ed="${k}" style="margin-left:8px;visibility:hidden"`,sd,b.mode):backCard(b,'',`data-ed="${k}" style="margin-left:8px;visibility:hidden"`,false)).join('');
        handEl.innerHTML=prevHtml+newHtml;bindHS()
      }
    }else if(i===me&&!elim){
      for(let k=0;k<g;k++){
        const t=document.querySelector(`.hand [data-i="${p.hand.length-g+k}"]`);
        if(t)t.style.visibility='hidden'
      }
    }
    for(let k=0;k<g;k++){
      later(()=>{
        sfx('draw',{jitter:.04});
        const nextCnt=o.hand.length+k+1;
        if(mercy&&nextCnt>=20&&nextCnt<25)sfx(nextCnt>=23?'urgent':'tick');
        if(i===me){
          const t=elim?document.querySelector(`.hand [data-ed="${k}"]`):document.querySelector(`.hand [data-i="${p.hand.length-g+k}"]`);
          if(t){
            t.scrollIntoView({block:'nearest',inline:'center'});
            const cHtml=cards[k]?card(cards[k],'','','',sd,b.mode):backCard(b,'','',false);
            fly(rect('#dp'),t.getBoundingClientRect(),cHtml,0,()=>{
              t.style.visibility='';
              t.style.animation='cpop .24s ease-out';
              bumpSeatCnt(cntEl,nextCnt,mercy)
            },flyDur)
          }else bumpSeatCnt(cntEl,nextCnt,mercy)
        }else{
          const dst=seatDestRect(i);
          if(dst)fly(rect('#dp'),dst,backCard(b,'mini','',false),0,()=>bumpSeatCnt(cntEl,nextCnt,mercy),flyDur);
          else bumpSeatCnt(cntEl,nextCnt,mercy)
        }
      },k*gap)
    }
    const finishAt=(g-1)*gap+flyDur;
    if(elim){
      maxEnd=Math.max(maxEnd,finishAt+560);
      later(()=>{
        sfx(i===me?'lose':'catch');
        if(seatEl){
          seatEl.classList.add('elim');
          const sav=seatEl.querySelector('.sav');
          if(sav&&sav.animate)sav.animate([{transform:'translateX(0)'},{transform:'translateX(-7px)'},{transform:'translateX(7px)'},{transform:'translateX(-4px)'},{transform:'translateX(0)'}],{duration:360});
          if(cntEl){cntEl.className='cnt out';cntEl.innerHTML=ic('skull')}
        }
        if(i===me){
          const handEl=$('.hand'),sp=$('.spec');
          if(handEl&&handEl.animate){
            handEl.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(14px)'}],{duration:260,fill:'forwards'}).onfinish=()=>{
              handEl.getAnimations().forEach(x=>x.cancel());
              handEl.innerHTML='';bindHS();
              if(sp)sp.style.display=''
            }
          }else{if(handEl){handEl.innerHTML='';bindHS()}if(sp)sp.style.display=''}
        }
      },finishAt+420)
    }else{
      maxEnd=Math.max(maxEnd,finishAt+120);
      later(()=>{
        if(cntEl&&!p.elim&&!p.rank)cntEl.textContent=String(p.hand.length);
        if(i===me)for(let k=0;k<g;k++){const t=document.querySelector(`.hand [data-i="${p.hand.length-g+k}"]`);if(t)t.style.visibility=''}
      },finishAt+80)
    }
  });
  if(finHold){
    later(()=>{finHold=false;const fo=$('#finov');if(fo)fo.style.display=''},maxEnd+160)
  }
  const mp=b.players[me],mo=a.players[me];
  if(b.players.some((p,i)=>i!==me&&!p.hand.length&&!p.elim&&a.players[i]&&a.players[i].hand.length))setTimeout(sfx,180,'uno');
  if(b.status==='finished'){if(mp.rank)later(()=>sfx(mp.l||mp.elim?'lose':'win'),finHold?maxEnd+140:280)}
  else if(!mp.hand.length&&!mp.elim&&mo.hand.length)setTimeout(sfx,260,'win');
  else if(b.turn===me&&a.turn!==me)setTimeout(sfx,160,'turn')
}
let rzT=0,lastPort=innerHeight>innerWidth;
const syncViewport=()=>{
  clearTimeout(rzT);
  rzT=setTimeout(()=>{
    const p=innerHeight>innerWidth;
    if(p!==lastPort){lastPort=p;if(typeof THEME!=='undefined'&&typeof applyTheme==='function')applyTheme(THEME)}
    if($('#tbl')){placeSeats(ringRot);const h=$('.hand');if(h)bindHS()}
    else if(room&&S)render()
  },60)
};
addEventListener('resize',syncViewport,{passive:true});
addEventListener('orientationchange',()=>{syncViewport();setTimeout(syncViewport,260)},{passive:true});
if(window.visualViewport)window.visualViewport.addEventListener('resize',syncViewport,{passive:true});

/* ===== Profil, teman, undangan & papan peringkat ===== */
const COLORS=['#e5383b','#f5b700','#27a05b','#2f6fdb','#8e44ad','#e67e22','#16a085','#34495e'],UNRE=/^@[a-z0-9_]{3,16}$/;
let ME=null,AU=null,ready=false,pcol=null,authStarted=false,inviteQueue=[],inviteShowing=false;
const C={get:k=>{try{return JSON.parse(localStorage.getItem('uno_'+k))}catch{return null}},set:(k,v)=>{try{v==null?localStorage.removeItem('uno_'+k):localStorage.setItem('uno_'+k,JSON.stringify(v))}catch{}}};
const errMsg=e=>typeof e==='string'?e:e&&e.code==='permission-denied'?'Ditolak Firestore rules — pastikan rules terbaru sudah dipublish':'Gagal: '+((e&&(e.code||e.message))||e);
const avatar=(p,z=30)=>{
  const aid=avatarIdOf(p),col=(p&&p.color)||'#2560cc';
  if(aid){const r=resAttr(`${CA}/avatars/${aid}.svg`,'av');return `<i class="av av-img" style="background:${col};width:${z}px;height:${z}px"><img src="${r.src}"${r.rk?` data-rk="${r.rk}"`:''} alt="" draggable="false"></i>`}
  return `<i class="av" style="background:${col};width:${z}px;height:${z}px;font-size:${z*.45}px">${esc(((p&&p.name)||'?')[0].toUpperCase())}</i>`
};
const ver=async()=>{const d=await getDoc(doc(db,'meta','app'));return d.exists()?d.data().v:0};
const bump=()=>setDoc(doc(db,'meta','app'),{v:increment(1)},{merge:true}).catch(()=>{});
async function loadMe(){
  const d=await getDoc(doc(db,'players',pid));ME=d.exists()?{uid:pid,...d.data()}:null;C.set('me',ME)
}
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
    try{
      AU=u||null;
      if(u){pid=u.uid;await loadMe()}else resetSession()
    }catch(e){toast(errMsg(e))}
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
    try{await loadMe();if(JSON.stringify(ME)!==o&&!room)render()}catch(e){}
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
      await linkWithPopup(auth.currentUser,gp());
      AU=auth.currentUser;
      toast('Akun Google terhubung — sekarang kamu bisa mengatur username @ dan masuk leaderboard!');
      if(!room)render();
      if($('#pnl .pn'))openProfile()
    }catch(e){const c=e&&e.code;if(c!=='auth/popup-closed-by-user'&&c!=='auth/cancelled-popup-request')toast(authMsg(e))}
  },
  async logout(){
    const anon=isGuest();
    if(!(await askConfirm({title:'Keluar akun?',text:anon?'Akun Guest belum terhubung ke Google. Jika keluar, progresmu TIDAK bisa dipulihkan. Hubungkan Google dulu jika ingin menyimpan progres.':'Kamu bisa masuk lagi dengan akun Google yang sama di perangkat mana pun.',ok:'Keluar',icon:'logout',danger:anon})))return;
    A.close();await signOut(auth)
  },
  async setup(){
    const guest=isGuest();
    const nm=$('#nm').value.trim();
    const unEl=$('#un');
    const un=!guest&&unEl?unEl.value.trim().toLowerCase().replace(/^(?!@)(?=.)/,'@'):'';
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
      const pj=consumePendingJoin();
      if(pj)joinCode(pj.code,{inv:pj.inv,fromLink:true})
    }catch(e){err(errMsg(e))}
  }
});
async function recordGame(S){
  if(!S||S.solo)return;
  if(isDomino(S)&&!S.matchOver)return;
  const mp=S.players.find(p=>p.id===pid);
  if(!ME||!mp||!mp.g||!(mp.rank>0)||S.status==='playing'||C.get('rg')===mp.g)return;
  C.set('rg',mp.g);
  const gid=gameOfState(S);
  const r=mp.rank,n=mp.n||S.players.length,pts=Math.max(0,n-r)*10+(r===1?10:0),w=r===1?1:0;
  const oldLv=Math.floor((ME.points||0)/100),newLv=Math.floor(((ME.points||0)+pts)/100);
  try{
    await setDoc(doc(db,'players',pid),{
      games:increment(1),wins:increment(w),points:increment(pts),
      byGame:{[gid]:{g:increment(1),w:increment(w),p:increment(pts)}}
    },{merge:true});
    const prevBg=ME.byGame&&typeof ME.byGame==='object'?ME.byGame:{};
    const prevG=prevBg[gid]||{g:0,w:0,p:0};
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
const STATUS_TTL=24*60*60*1000;
const PN=()=>$('#pnl');
const emptyBox=(i,t)=>`<div class="empty"><span class="eic">${ic(i)}</span><span>${t}</span></div>`;
const loadBox=(t='Memuat…')=>`<div class="ld"><div class="ld-row">${ic('loading mdi-spin')}<span>${t}</span></div><div class="ld-bar" aria-hidden="true"><i></i></div></div>`;
const stopSubPnl=()=>{if(stUn){stUn();stUn=null}};
const panel=(t,b)=>{
  if(activePrevClean){try{activePrevClean()}catch{}activePrevClean=null}
  rcOpen=false;stopSubPnl();
  const root=PN(),cur=root&&root.querySelector('.pn'),pt=cur&&cur.querySelector('#pnt'),pb=cur&&cur.querySelector('.pnb');
  if(cur&&pt&&pb){
    pt.innerHTML=t;pb.innerHTML=b;pb.scrollTop=0;
    pb.classList.remove('swp');void pb.offsetWidth;pb.classList.add('swp');
    bindScrollFades(root);
    return;
  }
  if(!root.firstChild)pnlOpener=document.activeElement;
  root.innerHTML=`<div class="ov" role="dialog" aria-modal="true" aria-labelledby="pnt" onclick="if(event.target===this)A.close()"><div class="pn"><div class="bar"><b id="pnt">${t}</b><button id="pnx" onclick="A.close()">${ic('close')} Tutup</button></div><div class="pnb">${b}</div></div></div>`;
  const x=$('#pnx');if(x)x.focus()
};
const relTime=ts=>{const m=Math.max(0,Math.floor((Date.now()-ts)/60000));if(m<1)return'Baru saja';if(m<60)return m+' mnt lalu';const h=Math.floor(m/60);return h+' jam lalu'};
const remTime=exp=>{const ms=Math.max(0,exp-Date.now()),m=Math.ceil(ms/60000);if(m<60)return'sisa '+m+' mnt';return'sisa '+Math.ceil(m/60)+' jam'};
const titleOfLv=lv=>lv>=12?'Legenda':lv>=8?'Master':lv>=5?'Jagoan':lv>=3?'Pemain':'Pemula';
const urow=(x,extra='',rank='')=>`<li class="${x.uid===pid?'you':''}">${rank}<button type="button" class="urow-btn" onclick="A.viewProf('${x.uid}')" aria-label="Lihat profil ${esc(x.name)}">${avatar(x)}<span><b>${esc(x.name)}</b><small class="mut">${x.username?`${caIc('stats_badges/badge_verified_at','vbadge')}${esc(x.username)}`:'belum ada username'}</small></span></button>${extra}</li>`;
function lbStatsOf(x,gf){
  if(!gf||gf==='all')return{p:x.points||0,w:x.wins||0,g:x.games||0};
  const bg=x.byGame&&typeof x.byGame==='object'?x.byGame:null;
  if(bg&&bg[gf])return{p:bg[gf].p||0,w:bg[gf].w||0,g:bg[gf].g||0};
  if(gf==='uno'&&!bg)return{p:x.points||0,w:x.wins||0,g:x.games||0};
  return{p:0,w:0,g:0}
}
async function openLB(tab='all',gf=lbGameFilter){
  lbGameFilter=GAMES[gf]?gf:'all';
  if(isGuest()){
    panel('Papan peringkat',`<div class="lockbox">${ic('lock')}<h3>Anda perlu login untuk masuk leaderboard</h3><p class="mut" style="margin:6px 0 16px">Akun Guest tidak tercatat di papan peringkat global maupun teman. Hubungkan akun Google untuk membuka leaderboard dan menyimpan progresmu.</p><button class="p big" onclick="A.linkGoogle()">${ic('google')} Hubungkan Google</button></div>`);
    return
  }
  const gOpts=[['all','Semua Game'],...GAME_ORDER.map(id=>[id,GAMES[id].name])];
  const gfBar=`<div class="lb-gf" role="tablist" aria-label="Filter game peringkat">${gOpts.map(([id,lbl])=>`<button type="button" class="lb-gbtn ${lbGameFilter===id?'sel':''}" role="tab" aria-selected="${lbGameFilter===id}" onclick="A.lb('${tab}','${id}')">${esc(lbl)}</button>`).join('')}</div>`;
  panel('Papan peringkat',`<div class="tabs"><button class="${tab==='all'?'p':''}" onclick="A.lb('all','${lbGameFilter}')">Global</button><button class="${tab==='fr'?'p':''}" onclick="A.lb('fr','${lbGameFilter}')">Teman</button></div>${gfBar}<div id="pb">${loadBox('Memuat peringkat…')}</div>`);
  try{
    const r=tab==='all'?await getLB():await getFriends();
    const mapped=[...(tab==='all'?r.rows:[...r.rows,ME])].map(x=>x.uid===pid?{...x,...ME}:x).filter((x,i,a)=>a.findIndex(y=>y.uid===x.uid)===i).map(x=>({...x,_st:lbStatsOf(x,lbGameFilter)}));
    const filtered=lbGameFilter==='all'?mapped:mapped.filter(x=>x._st.g>0||x._st.p>0||x.uid===pid);
    const rows=filtered.sort((a,b)=>(b._st.p-a._st.p)||(b._st.w-a._st.w)).slice(0,20);
    const el=$('#pb');if(!el)return;el.className='';
    el.innerHTML=rows.length?`<ul class="lbl">${rows.map((x,i)=>urow(x,`<em>${x._st.p}<small class="mut"> poin</small><br><small class="mut">${x._st.w} menang · ${x._st.g} main</small></em>`,rankBadge(i+1))).join('')}</ul><p class="mut" style="font-size:12px">Ketuk pemain untuk melihat profilnya. Data dari ${r.src}. Level &amp; XP dihitung dari total semua game.</p>`:emptyBox('trophy-outline','Belum ada data peringkat untuk game ini. Mainkan satu pertandingan dulu!')
  }catch(e){const el=$('#pb');if(el)el.textContent=errMsg(e)}
}
async function listFriends(){
  const el=$('#fl');if(!el)return;
  try{
    const f=await getFriends(),ids=new Set(f.rows.map(r=>r.uid));
    const reqs=Object.values(inbox).filter(x=>x.type==='friend');
    const invs=Object.values(inbox).filter(x=>x.type==='invite');
    let h='';
    if(invs.length)h+=`<h4>Undangan bermain</h4><ul class="lbl">${invs.map(x=>`<li><button type="button" class="urow-btn" onclick="A.viewProf('${x.from}')"><span><b>${esc(x.name)}</b><small class="mut">Mengundangmu bermain ${esc(x.modeLabel||modeName(x.mode))} (${esc(x.room||'')})</small></span></button><button class="g" onclick="A.acceptInvite('${x.key}')">Terima</button><button onclick="A.declineInvite('${x.key}')">Tolak</button></li>`).join('')}</ul>`;
    if(reqs.length)h+=`<h4>Permintaan teman</h4><ul class="lbl">${reqs.map(x=>`<li><button type="button" class="urow-btn" onclick="A.viewProf('${x.from}')"><span><b>${esc(x.name)}</b><small class="mut">${esc(x.username)} ${esc(x.text)}</small></span></button>${ids.has(x.from)?'':`<button class="p" onclick="A.befriend('${x.from}')">Tambahkan balik</button>`}<button onclick="A.dismiss('${x.key}')">${ids.has(x.from)?'OK':'Abaikan'}</button></li>`).join('')}</ul>`;
    h+='<h4>Daftar teman</h4>'+(f.rows.length?`<ul class="lbl">${f.rows.map(x=>urow(x,`<button onclick="A.chat('${x.uid}')">${ic('chat-outline')} Chat${inbox['c_'+x.uid]?'<span class="dot">●</span>':''}</button><button onclick="A.unfriend('${x.uid}')" aria-label="Hapus ${esc(x.name)}">${ic('account-remove-outline')}</button>`)).join('')}</ul><p class="mut" style="font-size:12px">Ketuk nama/avatar untuk melihat profil. Data dari ${f.src}. Chat &amp; undangan aktif setelah saling menambahkan.</p>`:emptyBox('account-group-outline','Belum ada teman. Cari username @temanmu di atas untuk mulai bermain bareng!'));
    el.className='';el.innerHTML=h
  }catch(e){el.textContent=errMsg(e)}
}
function renderStatuses(docs){
  const el=$('#stlist');if(!el)return;
  const now=Date.now(),active=[];
  docs.forEach(d=>{
    const s={id:d.id,...d.data()};
    const exp=s.exp||((s.ts||0)+STATUS_TTL);
    if(exp>now)active.push({...s,exp});
    else if(s.uid===pid)deleteDoc(doc(db,'statuses',d.id)).catch(()=>{})
  });
  el.innerHTML=active.length?active.map(s=>`<article class="stcard"><div class="sthead"><button type="button" class="urow-btn" onclick="A.viewProf('${s.uid}')">${avatar({uid:s.uid,name:s.name,color:s.color},36)}<span><b>${esc(s.name)}${s.uid===pid?' (kamu)':''}</b><small class="mut">${s.username?`${caIc('stats_badges/badge_verified_at','vbadge')}${esc(s.username)} · `:''}${relTime(s.ts)} · ${remTime(s.exp)}</small></span></button>${s.uid===pid?`<button type="button" class="stdel" onclick="A.delStatus('${s.id}')" aria-label="Hapus status" title="Hapus status">${ic('trash-can-outline')}</button>`:''}</div><p class="sttxt">${esc(s.text)}</p></article>`).join('')
    :emptyBox('post-outline','Belum ada status aktif dalam 24 jam terakhir. Jadilah yang pertama menulis status!')
}
function listenStatuses(){
  stopSubPnl();
  stUn=onSnapshot(query(collection(db,'statuses'),orderBy('exp','desc'),limit(40)),sn=>{
    renderStatuses(sn.docs)
  },e=>{const el=$('#stlist');if(el)el.innerHTML=`<div class="mut" style="color:var(--R)">${esc(errMsg(e))}</div>`})
}
function openSocial(sub=socialTab||'fr'){
  socialTab=sub==='st'?'st':'fr';
  const guest=isGuest();
  const tabs=`<div class="tabs"><button type="button" class="${socialTab==='fr'?'p':''}" onclick="A.social('fr')">${ic('account-group')} Teman${NB?`<span class="dot">${NB}</span>`:''}</button><button type="button" class="${socialTab==='st'?'p':''}" onclick="A.social('st')">${ic('post-outline')} Sosial</button></div>`;
  if(socialTab==='fr'){
    panel('Sosial',`${tabs}${guest?`<div class="card" style="margin:0 0 8px"><b>Mode Guest</b><p class="mut" style="margin:4px 0 10px;font-size:14px">Akun Guest tidak bisa membuat username <code>@</code> untuk dicari pemain lain. Hubungkan Google untuk memakai fitur teman penuh.</p><button class="g" onclick="A.linkGoogle()">${ic('google')} Hubungkan Google</button></div>`:ME.username?`<div class="row"><input id="fq" placeholder="Cari username, mis. @budi" autocapitalize="none" autocomplete="off" onkeydown="if(event.key==='Enter')A.find()"><button class="p" onclick="A.find()">${ic('magnify')} Cari</button></div>`:`<div class="card" style="margin:0 0 8px"><b>Atur username dulu</b><p class="mut" style="margin:4px 0 10px;font-size:14px">Username (berawalan @) dibutuhkan untuk mencari dan menambah teman.</p><button class="p" onclick="A.panel('pf')">${ic('account-edit')} Atur username</button></div>`}<div id="fres" style="margin-top:8px"></div><div id="fl" style="margin-top:8px">${loadBox('Memuat daftar teman…')}</div>`);
    listFriends()
  }else{
    const composer=guest?`<div class="card" style="margin:0 0 10px"><b>Login untuk membuat status</b><p class="mut" style="margin:4px 0 10px;font-size:13px">Akun Guest hanya dapat melihat status pemain lain. Hubungkan Google untuk menulis status 24 jam.</p><button class="g" onclick="A.linkGoogle()">${ic('google')} Hubungkan Google</button></div>`
      :`<div class="stbox"><textarea id="stinp" maxlength="200" rows="2" placeholder="Tulis status atau ajakan main… (hilang otomatis dalam 24 jam)" oninput="A.stCnt()"></textarea><div class="stfoot"><small id="stcnt" class="mut">0/200 · hilang 24 jam</small><button type="button" class="p" onclick="A.postStatus()">${ic('send')} Bagikan</button></div></div>`;
    panel('Sosial',`${tabs}${composer}<div id="stlist" style="margin-top:10px">${loadBox('Memuat status terbaru…')}</div>`);
    listenStatuses()
  }
}
const openFriends=()=>openSocial('fr');
async function openUserProfile(uid){
  if(!uid||String(uid).startsWith('bot_'))return;
  panel('Profil pemain',`<div id="upb">${loadBox('Memuat profil pemain…')}</div>`);
  try{
    let x=null;
    if(uid===pid&&ME)x={uid:pid,...ME};
    else{
      const d=await getDoc(doc(db,'players',uid));
      if(!d.exists()){const el=$('#upb');if(el)el.innerHTML=emptyBox('account-alert-outline','Profil pemain tidak ditemukan.');return}
      x={uid:d.id,...d.data()}
    }
    const g=x.games||0,w=x.wins||0,pts=x.points||0,wr=g?Math.round(w*100/g):0,lv=Math.floor(pts/100)+1,ttl=titleOfLv(lv);
    const bio=(x.bio||'').trim();
    let isF=false;
    if(uid!==pid&&!isGuest()){
      const c=C.get('fr');
      if(c&&Array.isArray(c.rows))isF=c.rows.some(r=>r.uid===uid);
      else{try{const fd=await getDoc(doc(db,'players',pid,'friends',uid));isF=fd.exists()}catch{}}
    }
    const act=uid===pid?`<button type="button" class="p" onclick="A.panel('pf')">${ic('account-edit')} Edit profil</button><button type="button" class="g" onclick="A.shareProfile()">${ic('share-variant')} Bagikan Kartu</button>`
      :isGuest()?''
      :isF?`<button type="button" class="p" onclick="A.chat('${uid}')">${ic('chat-outline')} Kirim pesan</button>`
      :(ME&&ME.username?`<button type="button" class="g" onclick="A.befriend('${uid}')">${ic('account-plus')} Tambah teman</button>`:'');
    const el=$('#upb');if(!el)return;
    el.innerHTML=`<div class="uprof"><div class="avb">${avatar(x,76)}<span class="lv">${caIc('stats_badges/badge_level_shield','lv-ic')}Lv ${lv}</span></div>
      <h3 class="upnm">${esc(x.name||'Pemain')}${uid===pid?' (kamu)':''}</h3>
      <div class="mut" style="font-size:13px">${x.username?`${caIc('stats_badges/badge_verified_at','vbadge')}${esc(x.username)}`:'belum ada username'} · ${ttl}</div>
      <div class="ubio ${bio?'':'empty-bio'}">${bio?esc(bio):'Belum ada deskripsi profil.'}</div>
      <div class="stats">${[['stat_main',g,'Main'],['stat_menang',w,'Menang'],['stat_rasio',wr+'%','Rasio'],['stat_poin',pts,'Poin']].map(([i,v,l])=>`<div class="chip"><img class="stic" src="${CA}/stats_badges/${i}.svg" alt="" draggable="false"><b>${v}</b><small>${l}</small></div>`).join('')}</div>
      ${act?`<div class="row" style="justify-content:center;margin-top:14px">${act}</div>`:''}</div>`
  }catch(e){const el=$('#upb');if(el)el.textContent=errMsg(e)}
}
async function openInviteModal(){
  if(!room||!S)return;
  if(isGuest()){toast('Hubungkan akun Google dulu untuk mengundang teman');return}
  panel('Undang teman ke room '+esc(room),`<div class="invbox"><div class="mut" style="font-size:12.5px;margin-bottom:8px"><b>Link undangan instan</b> — teman yang klik link ini langsung bergabung${S.locked?' tanpa perlu memasukkan password':''}.</div><div class="row"><button type="button" class="p" style="flex:1" onclick="A.copyLink(this)">${ic('link-variant')} Salin link</button><button type="button" class="g" style="flex:1" onclick="A.shareLink(this)">${ic('share-variant')} Bagikan</button></div></div>
  <p class="mut" style="margin:12px 0 10px;font-size:13px">Atau kirim undangan ke teman dalam aplikasi (Mode: <b>${esc(modeRuleLabel(S.mode,S.rules,gameOfState(S),S.domRules))}</b>):</p><div id="invl">${loadBox('Memuat daftar teman…')}</div>`);
  try{
    const f=await getFriends(),el=$('#invl');if(!el)return;
    if(!f.rows.length){el.innerHTML=emptyBox('account-plus-outline','Belum ada teman di daftarmu. Tambahkan teman lewat tab <b>Sosial</b> dulu.');return}
    el.className='';
    el.innerHTML=`<ul class="lbl">${f.rows.map(x=>{
      const inRoom=S.pids&&S.pids.includes(x.uid);
      return urow(x,inRoom?'<span class="mut" style="flex:none">sudah di room</span>':`<button class="p" id="ib_${x.uid}" onclick="A.sendInvite('${x.uid}')">${ic('send')} Undang</button>`)
    }).join('')}</ul>`
  }catch(e){const el=$('#invl');if(el)el.textContent=errMsg(e)}
}
function showNextInvite(){
  if(inviteShowing||!inviteQueue.length)return;
  const x=inviteQueue.shift();
  if(!inbox[x.key]){showNextInvite();return}
  const d=$('#dlg');if(d.firstChild){inviteQueue.unshift(x);return}
  inviteShowing=true;
  const sender=esc(x.name||'Teman');
  const mLabel=esc(x.modeLabel||modeName(x.mode));
  const rCode=x.room||'',rInv=x.inv||'';
  const close=()=>{document.removeEventListener('keydown',kd);d.innerHTML='';inviteShowing=false;setTimeout(showNextInvite,200)};
  const kd=e=>{if(e.key==='Escape'){A.declineInvite(x.key,true);close()}};
  d.innerHTML=`<div class="dov" role="dialog" aria-modal="true" aria-labelledby="ivt"><div class="dbox">
    <div class="dic">${ic('email-open')}</div>
    <h3 id="ivt">Undangan Bermain</h3>
    <p>Anda diundang oleh <b>${sender}</b> untuk bermain <b>${mLabel}</b></p>
    <div class="drow"><button id="ivno">Tolak</button><button id="ivyes" class="g">Terima</button></div>
  </div></div>`;
  d.querySelector('#ivno').onclick=()=>{close();A.declineInvite(x.key)};
  d.querySelector('#ivyes').onclick=()=>{close();A.acceptInvite(x.key,rCode,rInv)};
  document.addEventListener('keydown',kd);
  sfx('turn')
}
function openProfile(){
  pcol=ME.color;
  const guest=isGuest(),curAv=avatarIdOf(ME),wr=ME.games?Math.round(ME.wins*100/ME.games):0,bio=ME.bio||'';
  panel('Profil',`<div style="text-align:center"><span id="pav">${avatar(ME,64)}</span><div class="mut" style="margin-top:6px;font-size:13px">${guest?'Akun Guest (Anonim)':esc((AU&&AU.email)||'')}</div></div>
  <div class="stats" style="margin-top:10px">${[['stat_main',ME.games,'Main'],['stat_menang',ME.wins,'Menang'],['stat_rasio',wr+'%','Rasio'],['stat_poin',ME.points,'Poin']].map(([i,v,l])=>`<div class="chip"><img class="stic" src="${CA}/stats_badges/${i}.svg" alt="" draggable="false"><b>${v}</b><small>${l}</small></div>`).join('')}</div>
  <button type="button" class="g" style="width:100%;margin-top:8px" onclick="A.shareProfile()">${ic('card-account-details-outline')} Bagikan Kartu Profil</button>
  <label class="mut">Nickname</label><input id="pn" maxlength="14" value="${esc(ME.name)}">
  ${guest?`<div class="card" style="margin:10px 0 6px;padding:12px"><b>Username &amp; Leaderboard terkunci</b><p class="mut" style="margin:4px 0 8px;font-size:13px">Akun Guest tidak dapat menambahkan username <code>@</code> dan tidak masuk ke papan peringkat. Hubungkan akun Google untuk membukanya.</p><button class="g" style="width:100%" onclick="A.linkGoogle()">${ic('google')} Hubungkan akun Google</button></div>`
    :`<label class="mut">Username (dibutuhkan untuk mencari &amp; menambah teman)</label><input id="pu" maxlength="17" autocapitalize="none" autocomplete="off" placeholder="@username" value="${esc(ME.username||'')}">`}
  <label class="mut" for="pbio">Deskripsi profil karakter (<span id="biocnt">${bio.length}</span>/160)</label><textarea id="pbio" maxlength="160" rows="3" placeholder="Ceritakan gaya main atau karakter favoritmu…" oninput="const c=document.getElementById('biocnt');if(c)c.textContent=this.value.length">${esc(bio)}</textarea>
  <label class="mut">Karakter avatar</label><div class="avs"><button type="button" class="avopt ${!curAv?'sel':''}" onclick="A.pickAv('initial',this)" title="Huruf inisial">${esc((ME.name||'?')[0].toUpperCase())}</button>${AVATARS.map(([id,l])=>`<button type="button" class="avopt ${curAv===id?'sel':''}" onclick="A.pickAv('${id}',this)" aria-label="${l}" title="${l}"><img src="${CA}/avatars/${id}.svg" alt="" draggable="false"></button>`).join('')}</div>
  <label class="mut">Warna avatar</label><div class="cols">${COLORS.map(c=>`<button class="sw ${c===pcol?'sel':''}" style="background:${c}" onclick="A.pick('${c}',this)" aria-label="${c}"></button>`).join('')}</div>
  <p class="mut">${ME.games} main · ${ME.wins} menang · ${wr}% rasio · ${ME.points} poin${guest?' (tidak masuk leaderboard)':''}</p><button class="p" onclick="A.saveP()">${ic('content-save')} Simpan</button><div id="perr" style="margin-top:8px;font-size:14px"></div>
  <button style="margin-top:10px;width:100%" onclick="A.logout()">${ic('logout')} Keluar akun</button>`)
}
Object.assign(A,{
  panel(n){n==='lb'?openLB('all'):n==='fr'?openSocial():openProfile()},
  lb:openLB,social:openSocial,viewProf:openUserProfile,close(){stopSubPnl();PN().innerHTML=''},
  inviteModal:openInviteModal,
  stCnt(){const i=$('#stinp'),c=$('#stcnt');if(i&&c)c.textContent=`${i.value.length}/200 · hilang 24 jam`},
  async postStatus(){
    if(isGuest()){toast('Hubungkan akun Google dulu untuk menulis status');return}
    const inp=$('#stinp');if(!inp)return;
    const text=inp.value.trim();
    if(!text)return toast('Tulis teks status terlebih dahulu');
    if(text.length>200)return toast('Status maksimal 200 karakter');
    const ts=Date.now(),exp=ts+STATUS_TTL;
    inp.value='';A.stCnt();
    try{
      await addDoc(collection(db,'statuses'),{uid:pid,name:ME.name,username:ME.username||'',color:ME.color||'#2560cc',text,ts,exp});
      sfx('chat',{pitch:1.08});toast('Status dibagikan (aktif 24 jam)')
    }catch(e){inp.value=text;A.stCnt();toast(errMsg(e))}
  },
  async delStatus(id){
    if(!id)return;
    try{await deleteDoc(doc(db,'statuses',id));toast('Status dihapus')}
    catch(e){toast(errMsg(e))}
  },
  pick(c,b){pcol=c;document.querySelectorAll('.sw').forEach(x=>x.classList.toggle('sel',x===b));const pv=$('#pav');if(pv)pv.innerHTML=avatar({...ME,color:c},64)},
  pickAv(id,b){st.set('avatar',id);document.querySelectorAll('.avopt').forEach(x=>x.classList.toggle('sel',x===b));const pv=$('#pav');if(pv)pv.innerHTML=avatar({...ME,color:pcol||ME.color},64);render()},
  async saveP(){
    const guest=isGuest();
    const nm=$('#pn').value.trim();
    const puEl=$('#pu');
    const un=!guest&&puEl?puEl.value.trim().toLowerCase().replace(/^(?!@)(?=.)/,'@'):'';
    const bio=($('#pbio')?$('#pbio').value:'').trim().slice(0,160);
    const e=$('#perr'),old=ME.username||'';
    const err=m=>{e.style.color='var(--R)';e.textContent=m};
    if(!nm||nm.length>14)return err('Nickname wajib diisi (maks. 14 karakter)');
    if(un&&!UNRE.test(un))return err('Username diawali @, lalu 3–16 huruf kecil, angka, atau _');
    if(!guest&&!un&&old)return err('Username tidak bisa dikosongkan, hanya bisa diganti');
    e.style.color='';e.textContent='Menyimpan…';
    try{
      if(!guest&&un&&un!==old){
        await runTransaction(db,async t=>{
          const nr=doc(db,'usernames',un),n=await t.get(nr);
          if(n.exists()&&n.data().uid!==pid)throw'Username sudah dimiliki pemain lain';
          if(!n.exists())t.set(nr,{uid:pid});
          t.set(doc(db,'players',pid),{name:nm,color:pcol,username:un,bio},{merge:true});
          if(old)t.delete(doc(db,'usernames',old))
        });
        ME={...ME,name:nm,color:pcol,username:un,bio}
      }else{await setDoc(doc(db,'players',pid),{name:nm,color:pcol,bio},{merge:true});ME={...ME,name:nm,color:pcol,bio}}
      C.set('me',ME);C.set('fr',null);C.set('lb',null);bump();e.style.color='var(--G)';e.textContent='Tersimpan';if(!room)render()
    }catch(x){err(errMsg(x))}
  },
  async find(){
    if(isGuest()){toast('Hubungkan akun Google dulu');return}
    const el=$('#fres');el.style.color='';el.textContent='Mencari…';
    try{const x=await findUser($('#fq').value),c=C.get('fr'),isF=c&&c.rows.some(r=>r.uid===x.uid);
      el.innerHTML=`<ul class="lbl">${urow(x,isF?'<span class="mut" style="flex:none">sudah berteman</span>':`<button class="p" onclick="A.befriend('${x.uid}')">Tambah</button>`)}</ul>`;PN().__f=x}
    catch(e){el.style.color='var(--R)';el.textContent=errMsg(e)}
  },
  async sendInvite(uid){
    if(!room||!S)return;
    const code=room,btn=$(`#ib_${uid}`);if(btn)btn.disabled=true;
    try{
      if(!(await waitRoomReady(code)))throw'Gagal menyiapkan room';
      if(room!==code||!S)return;
      const g=await getDoc(doc(db,'players',uid,'friends',pid));
      if(!g.exists())throw'Temanmu belum menambahkanmu balik sebagai teman';
      const ml=modeRuleLabel(S.mode,S.rules,gameOfState(S),S.domRules);
      await setDoc(doc(db,'players',uid,'inbox','i_'+pid),{
        type:'invite',
        from:pid,
        name:ME.name,
        username:ME.username||'',
        room:code,
        inv:(S&&S.inv)||'',
        game:gameOfState(S),
        mode:S.mode||'classic',
        rules:isHouseRules(S)?'house':'standard',
        modeLabel:ml,
        text:`mengundangmu bermain ${ml} (${code})`,
        ts:Date.now()
      });
      toast('Undangan terkirim!');
      if(btn)btn.innerHTML=ic('check')+' Terkirim'
    }catch(e){
      if(btn)btn.disabled=false;
      toast(errMsg(e))
    }
  },
  async acceptInvite(k,fallbackRoom='',fallbackInv=''){
    const x=inbox[k];
    const code=(x&&x.room)||fallbackRoom;
    const inv=(x&&x.inv)||fallbackInv||'';
    delInbox(k);delete inbox[k];NB=Object.keys(inbox).length;updBadge();
    if(PN().innerHTML)A.close();
    if(!code)return toast('Kode room undangan tidak valid');
    await joinCode(code,{inv,fromLink:!!inv})
  },
  declineInvite(k,silent=false){
    delInbox(k);delete inbox[k];NB=Object.keys(inbox).length;updBadge();
    if(!silent)toast('Undangan ditolak');
    if($('#fl'))listFriends()
  },
  async unfriend(uid){
    try{await deleteDoc(doc(db,'players',pid,'friends',uid));
      const c=C.get('fr');if(c){c.rows=c.rows.filter(r=>r.uid!==uid);C.set('fr',c)}listFriends()}
    catch(e){toast(errMsg(e))}
  }
});

/* ===== Tema, pengaturan, notifikasi, chat & PWA ===== */
const THEMES=[
 {id:'auto',s:'otomatis',n:'Otomatis',fc:'#F6F2EA',a:['#ff6b6b','#ffd166','#5e9eff']},
 {id:'sky',s:'langit',n:'Langit',fc:'#CFE2FF',a:['#4f9cf9','#38bdf8','#818cf8']},
 {id:'mint',s:'mint',n:'Mint',fc:'#CCF0DC',a:['#22c58b','#2dd4bf','#facc15']},
 {id:'sunset',s:'senja',n:'Senja',fc:'#FFDDCA',a:['#fb7185','#fb923c','#facc15']},
 {id:'lilac',s:'lilac',n:'Lilac',fc:'#E2D0FB',a:['#a855f7','#f472b6','#6366f1']},
 {id:'pastel',s:'pelangi',n:'Pelangi',fc:'#E3EBA8',a:['#ff6ea8','#ffd166','#45d4a0']},
 {id:'candy',s:'permen',n:'Permen',fc:'#D4BBFB',a:['#ff6bb5','#a78bfa','#38bdf8']},
 {id:'tropic',s:'tropis',n:'Tropis',fc:'#F6B89A',a:['#ff6f61','#ffb703','#2ec4b6']},
 {id:'berry',s:'beri',n:'Beri',fc:'#F7C4C2',a:['#f43f5e','#fb923c','#a855f7']},
 {id:'ocean',s:'laguna',n:'Laguna',fc:'#9EE4FA',a:['#14b8a6','#38bdf8','#6366f1']},
 {id:'citrus',s:'sitrus',n:'Sitrus',fc:'#C7EEA0',a:['#eab308','#22c55e','#fb923c']},
 {id:'sakura',s:'sakura',n:'Sakura',fc:'#F8D2D4',a:['#ec4899','#fb923c','#60a5fa']},
 {id:'night',s:'malam',n:'Malam',fc:'#141B29',d:1,a:['#3b82f6','#f5b700','#6366f1']},
 {id:'forest',s:'hutan',n:'Hutan',fc:'#112B20',d:1,a:['#10b981','#fbbf24','#14b8a6']},
 {id:'plum',s:'anggur',n:'Anggur',fc:'#29163E',d:1,a:['#a855f7','#ec4899','#f5b700']},
 {id:'aurora',s:'aurora',n:'Aurora',fc:'#154F5E',d:1,a:['#2dd4bf','#34d399','#a855f7']},
 {id:'galaxy',s:'galaksi',n:'Galaksi',fc:'#4B2062',d:1,a:['#38bdf8','#e879f9','#ffd166']},
 {id:'twilight',s:'fajar',n:'Fajar',fc:'#5F244A',d:1,a:['#fb7185','#f59e0b','#818cf8']},
 {id:'cyber',s:'neon',n:'Neon',fc:'#5C1B5F',d:1,a:['#f43f97','#22d3ee','#a855f7']},
 {id:'volcano',s:'lava',n:'Lava',fc:'#6E251C',d:1,a:['#f43f5e','#f59e0b','#fb923c']}];
const thDecoded=new Set();
function predecodeImg(src){if(!src||thDecoded.has(src))return;thDecoded.add(src);const im=new Image();im.decoding='async';im.src=src;if(im.decode)im.decode().catch(()=>{})}
let THEME=C.get('theme')||'auto',navOpen=false,NB=0,inbox={},firstSnap=true,unsubIn=null,chatUn=null,chatWith=null,dip=null;
function applyTheme(id){
  const t=THEMES.find(x=>x.id===id||x.s===id)||THEMES[0],r=document.documentElement.style;
  const sysDark=t.id==='auto'&&typeof matchMedia==='function'&&matchMedia('(prefers-color-scheme: dark)').matches;
  const vis=sysDark?(THEMES.find(x=>x.id==='night')||t):t;
  const port=innerHeight>innerWidth,thMode=(typeof GFX_TIERS!=='undefined'&&typeof GFX!=='undefined'&&GFX_TIERS[GFX.q]?GFX_TIERS[GFX.q].th:'webp');
  const url=`card_plus_theme_assets/backgrounds/${port?`portrait/webp/${vis.s}_portrait`:`landscape/webp/${vis.s}`}.webp`;
  if(thMode==='webp'&&typeof predecodeImg==='function')predecodeImg(url);
  ['--bgi','--bg','--fg','--pn','--pn2','--mut','--ln','--ol','--yic','--ta1','--ta2','--ta3','--tb-orb','--tb-ray','--tb-pat','--tb-card','--tb-sheen'].forEach(k=>r.removeProperty(k));
  r.colorScheme='';
  r.setProperty('--bgi',thMode==='flat'?'none':`url("${url}")`);
  if(t.id!=='auto'){
    r.colorScheme=t.d?'dark':'light';
    const P=t.d?{'--bg':vis.fc,'--fg':'#f4f6fb','--pn':'#1e2538','--pn2':'#26304a','--mut':'#a9b4ca','--ln':'#343f5b','--ol':'#070a12','--yic':'#ffd447','--tb-orb':'.32','--tb-ray':'.15','--tb-pat':'.065','--tb-card':'.35','--tb-sheen':'.09'}:{'--bg':vis.fc,'--fg':'#182038','--pn':'#ffffff','--pn2':'#fff8ec','--mut':'#4b556b','--ln':'#e2dacb','--ol':'#232a4a','--yic':'#8a5e00','--tb-orb':'.38','--tb-ray':'.18','--tb-pat':'.055','--tb-card':'.32','--tb-sheen':'.18'};
    for(const k in P)r.setProperty(k,P[k]);
    if(t.a){r.setProperty('--ta1',t.a[0]);r.setProperty('--ta2',t.a[1]);r.setProperty('--ta3',t.a[2])}
  }else{
    r.setProperty('--bg',vis.fc);
  }
  if(document.body){document.body.dataset.theme=vis.s;document.body.dataset.themeSelected=t.s}
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=vis.d?'#131826':'#faf6ee'
}
applyTheme(THEME);
const warmThemes=()=>{predecodeImg('card_plus_theme_assets/spritesheet/theme_swatches_clean.webp');predecodeImg('card_plus_theme_assets/ui/webp/theme_frame_selected.webp');predecodeImg('card_plus_theme_assets/ui/svg/theme_check_badge.svg')};
if(typeof requestIdleCallback==='function')requestIdleCallback(warmThemes,{timeout:1500});else setTimeout(warmThemes,250);
if(typeof matchMedia==='function'){const dm=matchMedia('(prefers-color-scheme: dark)');if(dm.addEventListener)dm.addEventListener('change',()=>{if(THEME==='auto')applyTheme('auto')})}
const inApp=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
let curTab='main',ringRot=0,ringRaf=0,ringSeen=false,turnAnim=null,ringSpinning=false;
const ic=n=>`<i class="mdi mdi-${n}" aria-hidden="true"></i>`;
const colOf=p=>p.c||p.color||COLORS[[...(p.name||'?')].reduce((a,c)=>a+c.charCodeAt(0),0)%COLORS.length];
const follow=()=>C.get('follow')!==0;
const setTab=()=>document.querySelectorAll('.ni').forEach(b=>{
  const on=b.dataset.t===curTab;
  b.classList.toggle('on',on);
  if(b.dataset.t==='main'){const im=b.querySelector('.nic img');if(im)im.src=`${CA}/nav_icons/${on?'nav_beranda_active':'nav_beranda'}.svg`}
});
const navHTML=home=>`<nav class="bnav">${[['main',curTab==='main'?'nav_beranda_active':'nav_beranda',home?'Beranda':'Room'],['lb','nav_peringkat','Peringkat'],['fr','nav_teman','Sosial'],['pf','nav_profil','Profil'],...(home?[['st','nav_setelan','Setelan']]:[])].map(([t,i,l])=>`<button class="ni ${curTab===t?'on':''}" data-t="${t}" onclick="A.tab('${t}')" aria-label="${l}"><span class="nic"><img src="${CA}/nav_icons/${i}.svg" alt="" draggable="false"></span><span>${l}</span>${t==='fr'?`<span class="dot nb" ${NB?'':'hidden'}>${NB}</span>`:''}</button>`).join('')}</nav>`;
let navMode='';
const renderNav=mode=>{
  const box=$('#bnav');if(!box)return;
  if(mode===navMode){setTab();updBadge();return}
  navMode=mode;
  box.innerHTML=mode?navHTML(mode==='home'):'';
  setTab();updBadge()
};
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
  const rb=$('#rcsend');if(rb){rb.disabled=rOn;rb.textContent=rOn?'Kirim':'Kirim'}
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
function renderRC(){
  const el=$('#rcm');if(!el)return;el.className='cm';
  el.innerHTML=rcMsgs.length?rcMsgs.map(m=>{const em=m.emote&&EMOTES.some(x=>x[0]===m.emote)?`<img class="emomsg" src="${IG}/emotes/emote_${m.emote}.svg" alt="${esc(m.text||m.emote)}">`:esc(m.text);return `<div class="msg ${m.from===pid?'out':''}">${m.from===pid?'':`<small class="mut">${esc(m.name)}</small>`}${em}</div>`}).join(''):emptyBox('chat-processing-outline','Belum ada pesan. Sapa pemain lain di room ini!');
  el.scrollTop=el.scrollHeight
}
function listenRoomChat(code){
  rcUn&&rcUn();rcMsgs=[];rcUnread=0;rcFirst=true;
  rcUn=onSnapshot(query(collection(db,'rooms',code,'chat'),orderBy('ts','desc'),limit(50)),sn=>{
    rcMsgs=sn.docs.map(d=>d.data()).reverse();
    if(rcFirst){rcFirst=false;updRc();if(rcOpen)renderRC();return}
    const fresh=sn.docChanges().filter(c=>c.type==='added'&&c.doc.data().from!==pid).map(c=>c.doc.data());
    fresh.forEach(x=>{if(x.emote)showSeatEmote(x.from,x.emote)});
    if(rcOpen){renderRC();if(fresh.length)sfx('chat')}
    else if(fresh.length){
      const textOnly=fresh.filter(x=>!x.emote);
      if(textOnly.length){rcUnread+=textOnly.length;updRc();const x=textOnly[textOnly.length-1];notify(x.name+': '+x.text,'rchat','Chat room')}
      else sfx('chat',{pitch:1.12})
    }
  },()=>{})
}
function openRoomChat(){
  chatUn&&chatUn();chatUn=null;chatWith=null;
  const emoStrip=`<div class="emobar" role="group" aria-label="Reaksi cepat">${EMOTES.map(([id,l])=>`<button type="button" onclick="A.emote('${id}')" aria-label="Kirim reaksi ${l}" title="${l}"><img src="${IG}/emotes/emote_${id}.svg" alt="" draggable="false"></button>`).join('')}</div>`;
  panel('Chat room '+esc(room),`<div id="rcm" class="cm mut">Memuat…</div>${emoStrip}<div class="row" style="margin-top:4px"><input id="rci" maxlength="200" placeholder="Tulis pesan…" autocomplete="off" onkeydown="if(event.key==='Enter')A.rsend()"><button id="rcsend" class="p" data-sfx="none" onclick="A.rsend()">Kirim</button></div><div class="mut" style="font-size:12px;margin-top:6px">Riwayat chat dihapus saat room ditutup · Cooldown kirim 1 detik.</div>`);
  rcOpen=true;rcUnread=0;updRc();renderRC();syncChatCdUI()
}
function listenInbox(){
  unsubIn&&unsubIn();firstSnap=true;
  unsubIn=onSnapshot(collection(db,'players',pid,'inbox'),sn=>{
    inbox={};sn.docs.forEach(d=>inbox[d.id]={...d.data(),key:d.id});NB=sn.docs.length;updBadge();
    if(firstSnap){
      firstSnap=false;
      const invs=Object.values(inbox).filter(x=>x.type==='invite');
      if(invs.length){inviteQueue.push(...invs);showNextInvite()}
      else if(NB)notify('Kamu punya '+NB+' notifikasi baru — ketuk untuk membuka','friends','Card+');
      return
    }
    sn.docChanges().forEach(c=>{
      if(c.type==='removed')return;
      const x={...c.doc.data(),key:c.doc.id};
      if(x.type==='invite'){
        osNotify('Undangan Bermain',`Anda diundang oleh ${x.name} untuk bermain ${x.modeLabel||modeName(x.mode)}`,'friends');
        if(!inviteQueue.some(q=>q.key===x.key))inviteQueue.push(x);
        showNextInvite();
        if($('#fl'))listFriends();
        return
      }
      if(x.type==='chat'&&chatWith===x.from){delInbox('c_'+x.from);return}
      const m=x.type==='chat'?x.name+': '+x.text:x.name+' ('+x.username+') '+x.text;
      notify(m,x.type==='chat'?'chat:'+x.from:'friends',x.type==='chat'?'Pesan baru':'Teman baru')
    });
    if($('#fl'))listFriends()
  },()=>{})
}
function syncGfxUi(){
  document.querySelectorAll('.gbtn[data-gq]').forEach(b=>{const on=b.dataset.gq===GFX.q;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',String(on))});
  const d=$('#gfxd');if(d&&GFX_TIERS[GFX.q])d.textContent=GFX_TIERS[GFX.q].d;
  document.querySelectorAll('.gtog[data-gt]').forEach(b=>{const on=!!GFX[b.dataset.gt];b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));const em=b.querySelector('em');if(em)em.textContent=on?'Nyala':'Mati'})
}
function syncSwapUi(){
  const card=$('#swap-card');if(card)card.classList.toggle('off',!SWAP_CFG.on);
  document.querySelectorAll('[data-sws]').forEach(b=>{const on=b.dataset.sws===SWAP_CFG.swapStyle;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',String(on));b.disabled=!SWAP_CFG.on});
  document.querySelectorAll('[data-swp]').forEach(b=>{const on=b.dataset.swp===SWAP_CFG.passStyle;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',String(on));b.disabled=!SWAP_CFG.on});
  document.querySelectorAll('[data-swv]').forEach(b=>{const on=b.dataset.swv===SWAP_CFG.speed;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',String(on));b.disabled=!SWAP_CFG.on});
  document.querySelectorAll('[data-swt]').forEach(b=>{
    const k=b.dataset.swt,on=!!SWAP_CFG[k];
    b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));
    if(k!=='on')b.disabled=!SWAP_CFG.on;
    const em=b.querySelector('em');if(em)em.textContent=on?'Nyala':'Mati'
  });
  document.querySelectorAll('.sw-tbtn').forEach(b=>b.disabled=!SWAP_CFG.on);
  const d1=$('#sw-sd');if(d1&&SWAP_STYLES[SWAP_CFG.swapStyle])d1.textContent=SWAP_STYLES[SWAP_CFG.swapStyle].d;
  const d2=$('#sw-pd');if(d2&&PASS_STYLES[SWAP_CFG.passStyle])d2.textContent=PASS_STYLES[SWAP_CFG.passStyle].d;
  const d3=$('#sw-spd');if(d3&&SWAP_SPEEDS[SWAP_CFG.speed])d3.textContent=SWAP_SPEEDS[SWAP_CFG.speed].d
}
function syncDomThrowUi(){
  const card=$('#dom-throw-card');if(card)card.classList.toggle('off',!DOM_THROW_CFG.on);
  document.querySelectorAll('[data-dts]').forEach(b=>{const on=b.dataset.dts===DOM_THROW_CFG.style;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',String(on));b.disabled=!DOM_THROW_CFG.on});
  document.querySelectorAll('[data-dtt]').forEach(b=>{
    const k=b.dataset.dtt,on=!!DOM_THROW_CFG[k];
    b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));
    if(k!=='on')b.disabled=!DOM_THROW_CFG.on;
    const em=b.querySelector('em');if(em)em.textContent=on?'Nyala':'Mati'
  });
  document.querySelectorAll('.dom-tbtn').forEach(b=>b.disabled=!DOM_THROW_CFG.on);
  const dd=$('#dt-desc');if(dd&&DOM_THROW_STYLES[DOM_THROW_CFG.style])dd.textContent=DOM_THROW_STYLES[DOM_THROW_CFG.style].d
}
function openSettings(){
  const td=(GFX_TIERS[GFX.q]||GFX_TIERS.high).d;
  const swDis=SWAP_CFG.on?'':'disabled';
  const dtDis=DOM_THROW_CFG.on?'':'disabled';
  const thVal=st.get('cardplus_domino_theme');
  const domTh=['gaple_indonesia','classic_ivory_color','royal_dark_neon','warm_wood_luxury'].includes(thVal)?thVal:'gaple_indonesia';
  const domSvg=k=>`card_plus_domino_assets/tiles/${domTh}/svg/domino_${k}.svg`;
  panel('Pengaturan',`<label class="mut">Tema latar belakang</label><div class="ths">${THEMES.map(t=>`<button type="button" class="th ${t.d?'d':''} ${t.id===THEME?'sel':''}" data-th="${t.s}" data-id="${t.id}" aria-pressed="${t.id===THEME}" onclick="A.theme('${t.id}')">${t.n}</button>`).join('')}</div>
  <label class="mut">Kualitas grafik &amp; resolusi aset</label>
  <div class="gseg" role="group" aria-label="Preset kualitas grafik">${[['superlow','Super Low'],['low','Low'],['med','Medium'],['high','High']].map(([k,l])=>`<button type="button" class="gbtn ${GFX.q===k?'sel':''}" data-gq="${k}" aria-pressed="${GFX.q===k}" onclick="A.gfx('${k}')">${l}</button>`).join('')}</div>
  <p id="gfxd" class="mut" style="font-size:12px;margin:4px 0 8px">${td}</p>
  <label class="mut">Animasi &amp; elemen visual (hemat performa)</label>
  <div class="gtogs">${[['amb','Latar animasi &amp; kartu terbang'],['anim','Animasi transisi &amp; kartu'],['act','Efek komik, panah &amp; emote'],['shad','Bayangan, blur &amp; kilau UI'],['av','Avatar karakter bergambar']].map(([k,l])=>`<button type="button" class="gtog ${GFX[k]?'on':''}" data-gt="${k}" aria-pressed="${!!GFX[k]}" onclick="A.gfxTog('${k}')"><span>${l}</span><em>${GFX[k]?'Nyala':'Mati'}</em></button>`).join('')}</div>
  <label class="mut">Mode pemuatan modul game</label>
  <div class="swseg2" role="group" aria-label="Mode pemuatan modul game">${LOAD_MODE_ORDER.map(k=>`<button type="button" class="gbtn lbtn ${loadMode===k?'sel':''}" data-lm="${k}" aria-pressed="${loadMode===k}" onclick="A.loadMode('${k}')">${LOAD_MODES[k].n}</button>`).join('')}</div>
  <p id="loadd" class="mut" style="font-size:12px;margin:4px 0 2px">${LOAD_MODES[loadMode].d}</p>
  <p id="loadst" class="mut" style="font-size:11.5px;margin:0 0 8px;font-weight:700">${loadModeStatusText()}</p>
  <label class="mut">Animasi pembuka saat aplikasi dibuka</label>
  <button type="button" class="intro-open-btn" id="introOpenBtn" onclick="A.openIntroPicker()">
    <span class="intro-ob-ic" aria-hidden="true">${ic('movie-open-star-outline')}</span>
    <span class="intro-ob-txt"><b id="introCurNm">${esc((INTRO_STYLES[introStyle]||INTRO_STYLES.fan).n)}</b><small id="introCurDs">${esc((INTRO_STYLES[introStyle]||INTRO_STYLES.fan).s)}</small></span>
    <span class="intro-ob-act">Pilih ${ic('chevron-right')}</span>
  </button>
  <label class="mut">Tampilan meja saat bermain</label><button onclick="A.follow()">${ic('rotate-right')} ${follow()?'Ikuti pemain (meja berputar)':'Tetap (meja diam)'}</button>
  <label class="mut">Deskripsi di bawah layar saat bermain</label>
  <div class="dseg" role="group" aria-label="Tampilan deskripsi bawah layar">${DESC_ORDER.map(k=>`<button type="button" class="gbtn dbtn ${descMode===k?'sel':''}" data-dm="${k}" aria-pressed="${descMode===k}" onclick="A.descMode('${k}')">${DESC_MODES[k].n}</button>`).join('')}</div>
  <p id="descd" class="mut" style="font-size:12px;margin:4px 0 8px">${DESC_MODES[descMode].d}</p>
  <section id="swap-card" class="swap-card ${SWAP_CFG.on?'':'off'}">
    <div class="swap-card-head"><b>${ic('swap-horizontal-bold')} Animasi Tukar &amp; Oper Kartu</b><button type="button" class="gtog sw-master ${SWAP_CFG.on?'on':''}" data-swt="on" aria-pressed="${!!SWAP_CFG.on}" onclick="A.swapTog('on')"><em>${SWAP_CFG.on?'Nyala':'Mati'}</em></button></div>
    <div class="sw-prev" id="sw-prev" aria-label="Pratinjau animasi tukar kartu">
      <div class="sw-pring" aria-hidden="true">${ic('sync')}</div>
      <div class="sw-pseat sp-b" data-sp="p0" style="--sc:#2f6fdb"><span>Kamu</span><i class="sw-pcnt">2</i></div>
      <div class="sw-pseat sp-l" data-sp="p1" style="--sc:#e5383b"><span>Dina</span><i class="sw-pcnt">5</i></div>
      <div class="sw-pseat sp-t" data-sp="p2" style="--sc:#27a05b"><span>Budi</span><i class="sw-pcnt">11</i></div>
      <div class="sw-pseat sp-r" data-sp="p3" style="--sc:#f5b700"><span>Sari</span><i class="sw-pcnt">6</i></div>
      <div class="sw-phand" aria-hidden="true"><span class="c sw-mc r">7</span><span class="c sw-mc b">5</span><span class="c sw-mc g">0</span><span class="c sw-mc y">9</span></div>
    </div>
    <div class="sw-test-row">
      <button type="button" class="p sw-tbtn" ${swDis} onclick="A.swapTest('swap')">${ic('swap-horizontal')} Uji Tukar 1-vs-1</button>
      <button type="button" class="g sw-tbtn" ${swDis} onclick="A.swapTest('pass')">${ic('orbit-variant')} Uji Oper Semua</button>
    </div>
    <label class="mut">Gaya Tukar 1-vs-1 (Swap Hands · Kartu 7 / Forced Swap)</label>
    <div class="swseg3" role="group" aria-label="Gaya animasi tukar 1 lawan 1">${SWAP_STYLE_ORDER.map(k=>`<button type="button" class="gbtn ${SWAP_CFG.swapStyle===k?'sel':''}" data-sws="${k}" aria-pressed="${SWAP_CFG.swapStyle===k}" ${swDis} onclick="A.swapSet('swapStyle','${k}')">${SWAP_STYLES[k].n}</button>`).join('')}</div>
    <p id="sw-sd" class="mut sw-desc">${SWAP_STYLES[SWAP_CFG.swapStyle].d}</p>
    <label class="mut">Gaya Oper Semua Keliling Meja (Pass All · Kartu 0)</label>
    <div class="swseg2" role="group" aria-label="Gaya animasi oper semua tangan">${PASS_STYLE_ORDER.map(k=>`<button type="button" class="gbtn ${SWAP_CFG.passStyle===k?'sel':''}" data-swp="${k}" aria-pressed="${SWAP_CFG.passStyle===k}" ${swDis} onclick="A.swapSet('passStyle','${k}')">${PASS_STYLES[k].n}</button>`).join('')}</div>
    <p id="sw-pd" class="mut sw-desc">${PASS_STYLES[SWAP_CFG.passStyle].d}</p>
    <label class="mut">Kecepatan animasi (4 fase: Gather · Flight · Impact · Reveal)</label>
    <div class="swseg3" role="group" aria-label="Kecepatan animasi tukar kartu">${SWAP_SPEED_ORDER.map(k=>`<button type="button" class="gbtn ${SWAP_CFG.speed===k?'sel':''}" data-swv="${k}" aria-pressed="${SWAP_CFG.speed===k}" ${swDis} onclick="A.swapSet('speed','${k}')">${SWAP_SPEEDS[k].n}</button>`).join('')}</div>
    <p id="sw-spd" class="mut sw-desc">${SWAP_SPEEDS[SWAP_CFG.speed].d}</p>
    <div class="gtogs" style="margin-top:8px">${[['badge','Badge jumlah kartu (×N) saat terbang'],['sfx','Efek suara 4 fase (zip, whoosh, pop, flick)'],['reveal','Animasi balik &amp; kipas kartu baru'],['lock','Kunci input tangan saat bertukar (~1d)']].map(([k,l])=>`<button type="button" class="gtog ${SWAP_CFG[k]?'on':''}" data-swt="${k}" aria-pressed="${!!SWAP_CFG[k]}" ${swDis} onclick="A.swapTog('${k}')"><span>${l}</span><em>${SWAP_CFG[k]?'Nyala':'Mati'}</em></button>`).join('')}</div>
  </section>
  <section id="dom-throw-card" class="swap-card ${DOM_THROW_CFG.on?'':'off'}">
    <div class="swap-card-head"><b>${ic('cards-variant')} Animasi Lempar Batu Domino</b><button type="button" class="gtog sw-master ${DOM_THROW_CFG.on?'on':''}" data-dtt="on" aria-pressed="${!!DOM_THROW_CFG.on}" onclick="A.domThrowTog('on')"><em>${DOM_THROW_CFG.on?'Nyala':'Mati'}</em></button></div>
    <div class="dom-tprev" id="dom-throw-prev" aria-label="Pratinjau animasi lempar batu domino">
      <div class="dom-pchain">
        <div class="dom-ptile balak"><img src="${domSvg('2_2')}" alt="" draggable="false"></div>
        <div class="dom-ptile"><img src="${domSvg('2_6')}" alt="" style="transform:rotate(270deg)" draggable="false"></div>
        <div class="dom-ptile slot landed" id="domPrevSlot"><img src="${domSvg('6_6')}" alt="" draggable="false"></div>
      </div>
      <div class="dom-phand-src" id="domPrevSrc" aria-hidden="true"><img src="${domSvg('6_6')}" alt="" draggable="false"></div>
    </div>
    <div class="sw-test-row" style="grid-template-columns:1fr">
      <button type="button" class="p dom-tbtn" ${dtDis} onclick="A.domThrowTest()">${ic('play-circle-outline')} Uji Lempar Batu</button>
    </div>
    <label class="mut">Gaya Lempar Batu ke Meja</label>
    <div class="dom-seg4" role="group" aria-label="Gaya animasi lempar batu domino">${DOM_THROW_ORDER.map(k=>`<button type="button" class="gbtn ${DOM_THROW_CFG.style===k?'sel':''}" data-dts="${k}" aria-pressed="${DOM_THROW_CFG.style===k}" ${dtDis} onclick="A.domThrowStyle('${k}')">${DOM_THROW_STYLES[k].n}</button>`).join('')}</div>
    <p id="dt-desc" class="mut sw-desc">${DOM_THROW_STYLES[DOM_THROW_CFG.style].d}</p>
    <div class="gtogs" style="margin-top:8px">
      <button type="button" class="gtog ${DOM_THROW_CFG.autoFinisher?'on':''}" data-dtt="autoFinisher" aria-pressed="${!!DOM_THROW_CFG.autoFinisher}" ${dtDis} onclick="A.domThrowTog('autoFinisher')"><span>Auto Pamungkas untuk balak besar (4|4–6|6), langkah kunci &amp; batu terakhir</span><em>${DOM_THROW_CFG.autoFinisher?'Nyala':'Mati'}</em></button>
    </div>
  </section>
  <label class="mut">Efek suara (SFX)</label><button id="sb" onclick="A.snd2()">${ic(mute?'volume-off':'volume-high')} ${mute?'Efek suara: mati':'Efek suara: menyala'}</button>
  <label class="mut" for="svol">Volume efek suara (<span id="svolv">${Math.round(SM.masterVolume*100)}%</span>)</label><input id="svol" type="range" min="0" max="100" step="5" value="${Math.round(SM.masterVolume*100)}" oninput="A.vol(this.value)" onchange="sfx('click')" ${mute?'disabled':''}>
  <label class="mut">Musik latar (BGM)</label><button id="bgmb" onclick="A.bgmMute()">${ic(BGM.muted?'volume-off':'volume-high')} ${BGM.muted?'Musik latar: mati':'Musik latar: menyala'}</button>
  <label class="mut" for="bgmvol">Volume musik latar (<span id="bgmvolv">${Math.round(BGM.volume*100)}%</span>)</label><input id="bgmvol" type="range" min="0" max="100" step="5" value="${Math.round(BGM.volume*100)}" oninput="A.bgmVol(this.value)" ${BGM.muted?'disabled':''}>
  <label class="mut" for="bgmsel">Pilihan lagu latar</label><select id="bgmsel" onchange="A.bgmTrack(this.value)">${BGM_TRACKS.map(([id,n])=>`<option value="${id}" ${bgmPref===id?'selected':''}>${n}</option>`).join('')}</select>
  <div class="gtogs" style="margin-top:8px"><button type="button" id="bgmmuf" class="gtog ${BGM.muffleEnabled?'on':''}" aria-pressed="${!!BGM.muffleEnabled}" onclick="A.bgmMuffle()"><span>Redam lembut musik saat buka panel (Low-Pass)</span><em>${BGM.muffleEnabled?'Nyala':'Mati'}</em></button></div>
  <label class="mut">Notifikasi sistem</label><button onclick="A.notif()">${osOn()?'Aktif':'Mati'}</button>
  <p class="mut" style="font-size:12px">Notifikasi sistem muncul saat aplikasi terbuka di latar belakang. Notifikasi di dalam aplikasi selalu aktif.</p>
  <section class="about-card">
    <div class="about-head">
      <img src="card_plus_swjs_icons/icons/icon-96x96.png" alt="Card+" width="48" height="48" draggable="false">
      <div><b>Tentang Card+ Online</b><small class="mut">Versi v${APP_VER} · Multiplayer Web &amp; PWA</small></div>
    </div>
    <p class="mut" style="margin:8px 0 0;font-size:13px">Card+ Online adalah platform game kartu multiplayer realtime dengan Card+ UNO (5 mode), Domino Gaple, dan Kartu Poker (Capsa Banting &amp; Cangkulan), dilengkapi voice chat, singleplayer Bot AI, 20 tema, serta pengaturan grafis 4 tingkat.</p>
  </section>
  <div class="exit-app-sec">
    <button type="button" class="r exit-app-btn" id="exitAppBtn" onclick="A.exitApp()">${ic('power')} Keluar Aplikasi</button>
    <p class="mut" style="font-size:11.5px;margin:6px 0 0;text-align:center">Menutup aplikasi tanpa mengeluarkan (logout) akunmu.</p>
  </div>`)
}
async function openChat(uid){
  let f=(C.get('fr')||{rows:[]}).rows.find(r=>r.uid===uid)||(inbox['c_'+uid]&&{name:inbox['c_'+uid].name});
  if(!f){try{const d=await getDoc(doc(db,'players',uid));f=d.exists()?d.data():{name:'Teman'}}catch{f={name:'Teman'}}}
  chatWith=uid;delInbox('c_'+uid);chatUn&&chatUn();
  panel('Chat · '+esc(f.name),`<div id="cm" class="cm mut">Memuat…</div><div class="row" style="margin-top:8px"><input id="ci" maxlength="300" placeholder="Tulis pesan…" autocomplete="off" onkeydown="if(event.key==='Enter')A.send('${uid}')"><button id="csend" class="p" data-sfx="none" onclick="A.send('${uid}')">Kirim</button></div><div id="ch" class="mut" style="font-size:12px;margin-top:6px"></div>`);
  syncChatCdUI();
  try{const g=await getDoc(doc(db,'players',uid,'friends',pid));if(!g.exists()&&$('#ch'))$('#ch').textContent='Chat aktif setelah '+f.name+' menambahkanmu kembali.'}catch{}
  let cf=true;
  chatUn=onSnapshot(query(collection(db,'chats',[pid,uid].sort().join('_'),'msgs'),orderBy('ts','desc'),limit(50)),sn=>{
    const el=$('#cm');if(!el||chatWith!==uid)return;const ms=sn.docs.map(d=>d.data()).reverse();
    if(!cf&&sn.docChanges().some(c=>c.type==='added'&&c.doc.data().from!==pid))sfx('chat');
    cf=false;
    el.className='cm';el.innerHTML=ms.length?ms.map(m=>`<div class="msg ${m.from===pid?'out':''}">${esc(m.text)}</div>`).join(''):emptyBox('chat-outline','Belum ada pesan. Kirim sapaan pertamamu!');el.scrollTop=el.scrollHeight
  },e=>{const el=$('#cm');if(el)el.textContent=errMsg(e)})
}
let guideCtx={roomMode:'classic',roomHouse:false,fromMenu:false};
const guideBackHtml=()=>guideCtx.fromMenu?`<button type="button" class="gd-back" onclick="A.gameMenu()">${ic('arrow-left')} Kembali ke Menu</button>`:'';
function syncGuideScroll(){
  const sel=$('#gdb .gd-tab.sel');
  if(sel&&sel.scrollIntoView)sel.scrollIntoView({behavior:'instant',inline:'nearest',block:'nearest'});
  bindScrollFades($('#pnl')||document)
}
function openGameMenu(){
  if(!room||!S||S.status==='lobby')return;
  const solo=!!S.solo,host=S.host===pid,dom=isDomino(S),pk=isPoker(S);
  const leaveLabel=solo?'Keluar Singleplayer':(host?'Tutup room':'Keluar dari room');
  const leaveIc=solo?'logout':(host?'close-circle':'logout');
  let metaHtml='',guideSub='',extraHtml='';
  if(dom){
    const dr=(domMod&&domMod.engine.normalizeDomRules(S.domRules))||{opening:'winner',balakBonus:true};
    const mName=modeName(S.mode,'domino');
    const mCls=S.mode==='team2v2'?'dom2v2':S.mode==='quick'?'domq':'dom';
    const mIc=S.mode==='team2v2'?'account-group':S.mode==='quick'?'flash':'cards-variant';
    metaHtml=`<span class="mbadge ${mCls}">${ic(mIc)} ${esc(mName)}</span>${dr.balakBonus?`<span class="mbadge hr">${ic('star-four-points')} Balak ×2</span>`:''}`;
    guideSub=`Aturan Domino Gaple, balak 6|6, buntu &amp; skor ${esc(mName)}`;
    extraHtml=domMod?domMod.ui.renderDominoMenuExtras(st,DOM_THROW_CFG):''
  }else if(pk){
    const mName=modeName(S.mode,'poker');
    if(isCangkulan(S)){
      const cfg=(pokerMod&&pokerMod.cangkulan.normalizeCangkulanConfig(S.config||S.cangkulanConfig,S.players?S.players.length:4))||{initialHandSize:5,emptyStockRule:'TAKE_TABLE_CARDS',endMode:'FIRST_OUT'};
      const emptyTag=cfg.emptyStockRule==='PASS'?'Stok Habis: Pass':cfg.emptyStockRule==='DISCARD_ANY_NO_WIN'?'Stok Habis: Buang Bebas':'Stok Habis: Ambil Meja';
      metaHtml=`<span class="mbadge ck">${ic('cards-playing-spade-multiple')} ${esc(mName)}</span><span class="mbadge std">${ic('cards-outline')} ${cfg.initialHandSize} Kartu</span><span class="mbadge hr">${ic('alert-circle-outline')} ${emptyTag}</span>`;
      guideSub=`Aturan Cangkulan 2–6 pemain, ikut simbol, cangkul stok &amp; tanpa truf`;
    }else{
      const pr=(pokerMod&&pokerMod.engine.normalizePokerRules(S.pokerRules))||{dir:1,dealMode:'std13',peekReserve:true,showHint:false};
      const dealBadge=pr.dealMode==='deal17'&&S.players&&S.players.length===3?`<span class="mbadge hr">${ic('cards-outline')} 17 Kartu (3P)</span>`:'';
      metaHtml=`<span class="mbadge pk">${ic('cards-spade')} ${esc(mName)}</span>${dealBadge}<span class="mbadge std">${ic(pr.dir===-1?'rotate-left':'rotate-right')} ${pr.dir===-1?'Berlawanan':'Searah'}</span>`;
      guideSub=`Aturan 2–4 pemain, 13/17 kartu, intip sisa, hierarki 3♦–2♠ &amp; penalti`;
    }
    extraHtml=pokerMod?pokerMod.ui.renderPokerMenuExtras(st):''
  }else{
    const mName=modeName(S.mode),hrOn=isHouseRules(S);
    const express=isExpress(S),flip=isFlip(S),mercy=isMercy(S),allwild=isAllWild(S);
    const mCls=express?'ex':flip?'fl':mercy?'nm':allwild?'aw':'';
    const mIc=express?'flash':flip?'sync':mercy?'fire':allwild?'cards-playing':'cards';
    metaHtml=`<span class="mbadge ${mCls}">${ic(mIc)} ${esc(mName)}</span><span class="mbadge ${hrOn?'hr':'std'}">${ic(hrOn?'layers-triple':'cards-outline')} ${hrOn?'House Rules':'Biasa'}</span>`;
    guideSub=`Aturan &amp; fungsi kartu ${esc(mName)}${hrOn?' + House Rules':''}`
  }
  panel('Menu Permainan',`<div class="gm-menu">
    <div class="gm-meta">${metaHtml}</div>
    <button type="button" class="gm-item" onclick="A.guide(null,true)">
      <span class="gm-iic gd">${ic('book-open-variant')}</span>
      <span class="gm-itxt"><b>Panduan Bermain</b><small>${guideSub}</small></span>
      <span class="gm-ichev" aria-hidden="true">${ic('chevron-right')}</span>
    </button>
    ${extraHtml}
    <section class="gm-card">
      <div class="gm-ch">
        <span class="gm-iic ds">${ic('card-text-outline')}</span>
        <span class="gm-itxt"><b>Deskripsi Bawah Layar</b><small>Atur tampilan info giliran saat bermain</small></span>
      </div>
      <div class="dseg" role="group" aria-label="Tampilan deskripsi bawah layar">${DESC_ORDER.map(k=>`<button type="button" class="gbtn dbtn ${descMode===k?'sel':''}" data-dm="${k}" aria-pressed="${descMode===k}" onclick="A.descMode('${k}')">${DESC_MODES[k].n}</button>`).join('')}</div>
      <p id="descd" class="mut gm-descd">${DESC_MODES[descMode].d}</p>
    </section>
    <div class="gm-sep" aria-hidden="true"></div>
    <button type="button" class="r gm-leave" onclick="A.gameLeave()">${ic(leaveIc)} ${leaveLabel}</button>
  </div>`)
}
async function openGuide(mode=null,fromMenu=false){
  if((S&&isDomino(S))||(!S&&activeGame==='domino')){
    guideCtx={roomMode:(S&&S.mode)||'gaple',roomHouse:false,fromMenu:!!fromMenu};
    try{
      const dm=await ensureGameMod('domino');
      const body=dm.guide.renderDominoGuide({mode:(S&&S.mode)||'gaple',domRules:S&&S.domRules,tileTheme:dm.ui.getDomTileTheme(st)});
      panel('Panduan Domino Gaple',`<div id="gdb">${guideBackHtml()}${body}</div>`);
      bindScrollFades($('#pnl')||document)
    }catch(e){
      panel('Panduan Domino Gaple',`<div id="gdb">${guideBackHtml()}${emptyBox('alert-circle-outline','Gagal memuat panduan: '+esc((e&&e.message)||e))}</div>`)
    }
    return
  }
  if((S&&isPoker(S))||(!S&&activeGame==='poker')){
    guideCtx={roomMode:(S&&S.mode)||'capsa',roomHouse:false,fromMenu:!!fromMenu};
    try{
      const pm=await ensureGameMod('poker');
      const body=pm.guide.renderPokerGuide({viewMode:mode||(S&&S.mode)||'capsa',mode:(S&&S.mode)||'capsa',pokerRules:S&&S.pokerRules,cangkulanConfig:S&&(S.config||S.cangkulanConfig)});
      panel('Panduan Kartu Poker',`<div id="gdb">${guideBackHtml()}${body}</div>`);
      syncGuideScroll()
    }catch(e){
      panel('Panduan Kartu Poker',`<div id="gdb">${guideBackHtml()}${emptyBox('alert-circle-outline','Gagal memuat panduan: '+esc((e&&e.message)||e))}</div>`)
    }
    return
  }
  const roomMode=(S&&S.mode)||'classic';
  const roomHouse=isHouseRules(S);
  const viewMode=mode||roomMode;
  guideCtx={roomMode,roomHouse,fromMenu:!!fromMenu};
  if(guideMod){
    panel('Panduan Bermain',`<div id="gdb">${guideBackHtml()}${guideMod.renderGuideBody({viewMode,roomMode,roomHouse})}</div>`);
    syncGuideScroll();
    return
  }
  panel('Panduan Bermain',`<div id="gdb">${guideBackHtml()}${loadBox('Memuat panduan & kartu…')}</div>`);
  try{
    const mod=await loadGuide();
    const el=$('#gdb');
    if(el){el.innerHTML=guideBackHtml()+mod.renderGuideBody({viewMode,roomMode,roomHouse});syncGuideScroll()}
  }catch(e){
    const el=$('#gdb');
    if(el)el.innerHTML=guideBackHtml()+emptyBox('alert-circle-outline','Gagal memuat panduan: '+esc((e&&e.message)||e))
  }
}
Object.assign(A,{
  gameMenu:openGameMenu,
  gameLeave(){A.close();A.leave()},
  guide:openGuide,
  guideTab(mode){
    if(!guideMod)return openGuide(mode,guideCtx.fromMenu);
    const el=$('#gdb');
    if(!el)return openGuide(mode,guideCtx.fromMenu);
    el.innerHTML=guideBackHtml()+guideMod.renderGuideBody({viewMode:mode,roomMode:guideCtx.roomMode,roomHouse:guideCtx.roomHouse});
    const b=el.closest('.pnb');if(b)b.scrollTop=0;
    syncGuideScroll()
  },
  pokerGuideTab(mode){
    if(!pokerMod)return openGuide(mode,guideCtx.fromMenu);
    const el=$('#gdb');
    if(!el)return openGuide(mode,guideCtx.fromMenu);
    el.innerHTML=guideBackHtml()+pokerMod.guide.renderPokerGuide({viewMode:mode,mode:(S&&S.mode)||'capsa',pokerRules:S&&S.pokerRules,cangkulanConfig:S&&(S.config||S.cangkulanConfig)});
    const b=el.closest('.pnb');if(b)b.scrollTop=0;
    syncGuideScroll()
  },
  panel(n){if(n==='st'&&room)return;
    chatUn&&chatUn();chatUn=null;chatWith=null;
    curTab=n;setTab();
    n==='lb'?openLB('all'):n==='fr'?openSocial():n==='st'?openSettings():openProfile()},
  rchat:openRoomChat,
  toggleEmotes(){const p=$('#emopop');if(p){p.hidden=!p.hidden;if(!p.hidden)syncChatCdUI()}},
  async emote(id){
    const hit=EMOTES.find(x=>x[0]===id);if(!hit||!room)return;
    if(!checkRoomCd())return;
    startRoomCd();
    const code=room,p=$('#emopop');if(p)p.hidden=true;
    showSeatEmote(pid,id);sfx('chat',{pitch:1.16});
    if(isSolo())return;
    if(!(await waitRoomReady(code)))return;
    try{await addDoc(collection(db,'rooms',code,'chat'),{from:pid,name:ME.name,emote:id,text:hit[1],ts:Date.now()})}catch(e){toast(errMsg(e))}
  },
  async rsend(){const el=$('#rci'),t=el?el.value.trim():'';if(!t||!room)return;if(!checkRoomCd())return;startRoomCd();el.value='';const code=room;sfx('chat',{pitch:1.06});
    if(!(await waitRoomReady(code)))return;
    try{await addDoc(collection(db,'rooms',code,'chat'),{from:pid,name:ME.name,text:t,ts:Date.now()})}catch(e){toast(errMsg(e))}},
  close(){if(activePrevClean){try{activePrevClean()}catch{}activePrevClean=null}if(activeDomPrevClean){try{activeDomPrevClean()}catch{}activeDomPrevClean=null}chatUn&&chatUn();chatUn=null;chatWith=null;stopSubPnl();rcOpen=false;curTab='main';setTab();PN().innerHTML='';if(pnlOpener&&pnlOpener.isConnected&&pnlOpener.focus)pnlOpener.focus();pnlOpener=null},
  tab(t){t==='main'?A.close():A.panel(t)},
  follow(){C.set('follow',follow()?0:1);openSettings()},
  descMode(m){
    if(!DESC_MODES[m])return;
    descMode=m;st.set('uno_desc',m);
    document.querySelectorAll('.dbtn').forEach(b=>{const on=b.dataset.dm===m;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',String(on))});
    const d=$('#descd');if(d)d.textContent=DESC_MODES[m].d;
    if(room&&S&&S.status==='playing')renderNow()
  },
  loadMode(m){
    if(!LOAD_MODES[m])return;
    const changed=loadMode!==m;
    loadMode=m;st.set('cardplus_load_mode',m);
    syncLoadModeUI();
    if(m==='all'){
      loadAllModules();
      if(changed)toast('Mode Load All aktif · mengunduh semua modul permainan','ok')
    }else{
      scheduleLazyPreload(activeGame);
      if(changed)toast('Mode Lazy + Preload aktif · berlaku penuh saat muat ulang','ok')
    }
  },
  openIntroPicker,
  setIntro(id){
    if(!INTRO_STYLES[id])return;
    introStyle=id;st.set('cardplus_intro',id);
    syncIntroSettingsUI();
    sfx('select')
  },
  previewIntro:previewIntroFullscreen,
  exitApp(){
    const d=$('#dlg');if(!d||d.firstChild)return;
    const opener=document.activeElement;
    const close=()=>{document.removeEventListener('keydown',kd);d.innerHTML='';if(opener&&opener.isConnected&&opener.focus)opener.focus()};
    const kd=e=>{if(e.key==='Escape')close()};
    d.innerHTML=`<div class="dov" role="dialog" aria-modal="true" aria-labelledby="exTitle"><div class="dbox dg">
      <div class="dic" aria-hidden="true">${ic('power')}</div>
      <h3 id="exTitle">Yakin ingin keluar dari Card+?</h3>
      <p>Aplikasi akan ditutup dengan rapi tanpa mengeluarkan (logout) akunmu. Kamu tetap login saat membuka Card+ kembali.</p>
      <div class="drow">
        <button type="button" id="exitNo">Batal</button>
        <button type="button" class="r" id="exitYes">${ic('power')} Keluar Aplikasi</button>
      </div>
    </div></div>`;
    d.querySelector('#exitNo').onclick=close;
    d.querySelector('.dov').onclick=e=>{if(e.target.classList.contains('dov'))close()};
    d.querySelector('#exitYes').onclick=()=>{
      document.removeEventListener('keydown',kd);
      d.innerHTML='';
      A.close();
      // Gracefully disconnect voice & fade out BGM without logging out account
      try{voiceLeave()}catch{}
      try{BGM.stop(0.42);setTimeout(()=>{if($('#exitOv'))BGM.setPaused(true)},450)}catch{}
      if(room&&S){
        const code=room,stNow=S;
        if(stNow.solo){detach()}
        else{
          leaving=true;
          if(stNow.host===pid)bgCloseRoom(code);
          else bgLeaveRoom(code,pid);
          detach()
        }
      }
      // Show sleek farewell screen immediately (visible if browser blocks window.close())
      let ex=$('#exitOv');
      if(!ex){
        ex=document.createElement('div');
        ex.id='exitOv';
        ex.setAttribute('role','dialog');
        ex.setAttribute('aria-modal','true');
        ex.setAttribute('aria-labelledby','exByeTitle');
        document.body.appendChild(ex)
      }
      ex.classList.remove('out');
      ex.innerHTML=`<div class="exit-card">
        <img class="exit-ico" src="card_plus_swjs_icons/icons/icon-96x96.png" alt="Card+" width="64" height="64" draggable="false">
        <div class="sp-brand" style="font-size:32px" aria-hidden="true"><span>C</span><span>a</span><span>r</span><span>d</span><span class="pl">+</span></div>
        <h2 id="exByeTitle">Sampai jumpa!</h2>
        <p>Kamu bisa menutup tab ini sekarang. Akunmu tetap tersimpan dengan aman.</p>
        <button type="button" class="p big sheen" id="reenterBtn" onclick="A.reenterApp()">${ic('login-variant')} Masuk Lagi</button>
      </div>`;
      const rb=ex.querySelector('#reenterBtn');if(rb)rb.focus();
      try{window.close()}catch{}
    };
    document.addEventListener('keydown',kd);
    const noBtn=d.querySelector('#exitNo');if(noBtn)noBtn.focus()
  },
  reenterApp(){
    const ex=$('#exitOv');
    if(ex){
      ex.classList.add('out');
      setTimeout(()=>{if(ex.isConnected)ex.remove()},320)
    }
    try{BGM.setPaused(false);BGM.unlock();syncBgm()}catch{}
    renderNow()
  },
  swapSet(k,v){
    if(k==='swapStyle'&&!SWAP_STYLES[v])return;
    if(k==='passStyle'&&!PASS_STYLES[v])return;
    if(k==='speed'&&!SWAP_SPEEDS[v])return;
    SWAP_CFG[k]=v;saveSwapCfg();syncSwapUi();
    if(k==='swapStyle')runSwapPreview('swap');
    else if(k==='passStyle')runSwapPreview('pass')
  },
  swapTog(k){
    if(!(k in SWAP_CFG))return;
    SWAP_CFG[k]=!SWAP_CFG[k];saveSwapCfg();syncSwapUi()
  },
  swapTest(kind='swap'){runSwapPreview(kind==='pass'?'pass':'swap')},
  domThrowStyle(style,inMenu=false){
    if(!DOM_THROW_STYLES[style])return;
    DOM_THROW_CFG.style=style;
    if(inMenu&&!DOM_THROW_CFG.on)DOM_THROW_CFG.on=true;
    saveDomThrowCfg();
    syncDomThrowUi();
    if(inMenu){openGameMenu();toast('Gaya lempar: '+DOM_THROW_STYLES[style].n,'ok')}
    else if($('#dom-throw-prev'))runDomThrowPreview(style)
  },
  domThrowTog(k){
    if(!(k in DOM_THROW_CFG)||k==='style')return;
    DOM_THROW_CFG[k]=!DOM_THROW_CFG[k];
    saveDomThrowCfg();
    syncDomThrowUi();
    if(k==='on'&&DOM_THROW_CFG.on&&$('#dom-throw-prev'))runDomThrowPreview()
  },
  domThrowTest(){runDomThrowPreview()},
  gfx(q){const b=GFX_TIERS[q];if(!b)return;GFX={q,amb:!!b.amb,anim:!!b.anim,act:!!b.act,shad:!!b.shad,av:!!b.avOn};C.set('gfx',GFX);C.set('zoom',GFX.anim?1:0);gameDomCache={};applyGfx();applyTheme(THEME);renderNow();syncGfxUi()},
  gfxTog(k){if(!(k in GFX)||k==='q')return;GFX[k]=!GFX[k];C.set('gfx',GFX);if(k==='anim')C.set('zoom',GFX.anim?1:0);gameDomCache={};applyGfx();applyTheme(THEME);renderNow();syncGfxUi()},
  zoom(){A.gfxTog('anim')},
  theme(id){THEME=id;C.set('theme',id);applyTheme(id);document.querySelectorAll('.ths .th').forEach(b=>{const on=b.dataset.id===id;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',String(on))})},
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
  bgmMuffle(){
    BGM.unlock();BGM.setMuffleEnabled(!BGM.muffleEnabled);
    const b=$('#bgmmuf');
    if(b){b.classList.toggle('on',BGM.muffleEnabled);b.setAttribute('aria-pressed',String(BGM.muffleEnabled));const em=b.querySelector('em');if(em)em.textContent=BGM.muffleEnabled?'Nyala':'Mati'}
  },
  async notif(){
    if(!('Notification' in window)){toast('Browser tidak mendukung notifikasi');return}
    if(osOn())C.set('os',0);else{const p=await Notification.requestPermission();C.set('os',p==='granted'?1:0);if(p!=='granted')toast('Izin notifikasi ditolak')}
    openSettings()
  },
  chat:openChat,
  async send(uid){
    const el=$('#ci'),t=el?el.value.trim():'';if(!t)return;if(!checkDmCd())return;startDmCd();el.value='';const ts=Date.now();sfx('chat',{pitch:1.06});
    try{await addDoc(collection(db,'chats',[pid,uid].sort().join('_'),'msgs'),{from:pid,text:t,ts});
      await setDoc(doc(db,'players',uid,'inbox','c_'+pid),{type:'chat',from:pid,name:ME.name,username:ME.username||'',text:t.slice(0,80),ts})}
    catch(e){toast(errMsg(e))}
  },
  dismiss(k){delInbox(k);delete inbox[k];NB=Object.keys(inbox).length;updBadge();listFriends()},
  async befriend(uid){
    if(isGuest()){toast('Hubungkan akun Google dulu untuk menambah teman');return}
    if(!ME.username){toast('Atur username dulu untuk menambah teman');return}
    let x=PN().__f&&PN().__f.uid===uid?PN().__f:null;
    try{
      if(!x){const d=await getDoc(doc(db,'players',uid));if(!d.exists())throw'Pengguna tidak ditemukan';x={uid,...d.data()}}
      await setDoc(doc(db,'players',pid,'friends',uid),{uid});
      const c=C.get('fr');if(c&&!c.rows.some(r=>r.uid===uid)){c.rows.push(x);C.set('fr',c)}
      await setDoc(doc(db,'players',uid,'inbox','f_'+pid),{type:'friend',from:pid,name:ME.name,username:ME.username||'',text:'menambahkanmu sebagai teman',ts:Date.now()}).catch(()=>{});
      delInbox('f_'+uid);toast('Berteman dengan '+x.name+', notifikasi terkirim');sfx('join');
      const f=$('#fres');if(f)f.textContent='';listFriends();if($('#upb'))openUserProfile(uid)
    }catch(e){toast(errMsg(e))}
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

/* ===== Voice (LiveKit): hanya aktif di dalam room ===== */
let vLK=null,vRoom=null,vOn=false,vMuted=false,vBusy=false,vSess=0,speakers=new Set(),vPeers=new Set();
async function loadLK(){
  if(vLK)return vLK;const bad=[];
  for(const u of['https://cdn.jsdelivr.net/npm/livekit-client@2/dist/livekit-client.esm.mjs','https://esm.sh/livekit-client@2']){
    try{vLK=await import(u);return vLK}catch(e){bad.push(new URL(u).host)}
  }
  throw new Error('Library voice gagal dimuat ('+bad.join(', ')+')')
}
const voiceBtns=()=>vBusy?`<button class="ib" disabled aria-label="Menghubungkan voice">${ic('loading mdi-spin')}</button>`
  :!vOn?`<button class="ib" onclick="A.voice()" aria-label="Gabung voice" title="Gabung voice">${ic('microphone')}</button>`
  :`<button class="ib ${vMuted?'vm':'von'}" onclick="A.voice()" aria-label="${vMuted?'Aktifkan mikrofon':'Matikan mikrofon'}" title="${vMuted?'Aktifkan mikrofon':'Matikan mikrofon'}">${ic(vMuted?'microphone-off':'microphone')}</button><button class="ib" onclick="A.vleave()" aria-label="Keluar voice" title="Keluar voice">${ic('phone-hangup')}</button>`;
const updVoice=()=>{const g=$('#vgrp');if(g)g.innerHTML=voiceBtns()};
const updSpeak=()=>document.querySelectorAll('[data-u]').forEach(e=>e.classList.toggle('spk',speakers.has(e.dataset.u)));
function updPeers(){vPeers=new Set(vRoom?[...vRoom.remoteParticipants.values()].map(p=>p.identity):[]);if(vOn)vPeers.add(pid);if(room&&S)render()}
function voiceCleanup(){vRoom=null;vOn=false;vMuted=false;vBusy=false;speakers=new Set();vPeers=new Set();BGM.setVoiceDuck(false);const c=$('#vc');if(c)c.innerHTML='';updVoice();updSpeak()}
function voiceLeave(){vSess++;const r=vRoom;vRoom=null;if(r){try{r.disconnect()}catch{}}voiceCleanup()}
async function voiceJoin(){
  if(vBusy||vOn||!room||!S)return;
  if(!VOICE_API){toast('Voice belum disiapkan: isi VOICE_API di app.js (lihat voice-worker.js)');return}
  const my=++vSess,code=room;vBusy=true;updVoice();
  try{
    const[lk,idt]=await Promise.all([loadLK(),auth.currentUser.getIdToken()]);
    const r=await fetch(VOICE_API,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+idt},body:JSON.stringify({room:code})});
    const j=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(j.error||'Token ditolak ('+r.status+')');
    const rm=new lk.Room({audioCaptureDefaults:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}}),E=lk.RoomEvent;
    rm.on(E.TrackSubscribed,t=>{if(t.kind==='audio')$('#vc').appendChild(t.attach())});
    rm.on(E.TrackUnsubscribed,t=>t.detach().forEach(e=>e.remove()));
    rm.on(E.ActiveSpeakersChanged,sp=>{speakers=new Set(sp.map(x=>x.identity));updSpeak()});
    rm.on(E.ParticipantConnected,updPeers);rm.on(E.ParticipantDisconnected,updPeers);
    rm.on(E.Disconnected,()=>{if(vRoom===rm){voiceCleanup();if(room&&S)render()}});
    await rm.connect(j.url,j.token);
    if(my!==vSess||room!==code){rm.disconnect();return}
    vRoom=rm;vOn=true;vMuted=false;BGM.setVoiceDuck(true);
    await rm.startAudio().catch(()=>{});
    try{await rm.localParticipant.setMicrophoneEnabled(true)}catch(e){vMuted=true;toast('Mikrofon tidak bisa dipakai — kamu hanya mendengarkan')}
    updPeers()
  }catch(e){toast('Voice gagal: '+(e.message||e))}
  finally{if(my===vSess){vBusy=false;updVoice()}}
}
async function voiceMute(){
  if(!vRoom)return;
  try{await vRoom.localParticipant.setMicrophoneEnabled(vMuted);vMuted=!vMuted}catch(e){toast('Mikrofon tidak bisa dipakai')}
  updVoice()
}
Object.assign(A,{voice(){vOn?voiceMute():voiceJoin()},vleave(){voiceLeave()}});

/* ===== Salin / tempel kode room & dialog konfirmasi ===== */
async function copyText(t){
  try{await navigator.clipboard.writeText(t);return true}catch(e){}
  try{const a=document.createElement('textarea');a.value=t;a.setAttribute('readonly','');a.style.cssText='position:fixed;left:-9999px;top:0;opacity:0';document.body.appendChild(a);a.select();a.setSelectionRange(0,t.length);const ok=document.execCommand('copy');a.remove();return ok}catch(e){return false}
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
function activePosterTheme(){
  const t=THEMES.find(x=>x.id===THEME||x.s===THEME)||THEMES[0];
  const sysDark=t.id==='auto'&&typeof matchMedia==='function'&&matchMedia('(prefers-color-scheme: dark)').matches;
  const vis=sysDark?(THEMES.find(x=>x.id==='night')||t):t;
  const thMode=(typeof GFX_TIERS!=='undefined'&&typeof GFX!=='undefined'&&GFX_TIERS[GFX.q]?GFX_TIERS[GFX.q].th:'webp');
  return{id:vis.id,slug:vis.s,name:vis.n,dark:!!vis.d,fc:vis.fc,accents:vis.a,bgUrl:thMode==='flat'?'':`card_plus_theme_assets/backgrounds/portrait/webp/${vis.s}_portrait.webp`}
}
function openPosterModal(kind='victory'){
  if(kind==='victory'&&(!S||S.status!=='finished'))return;
  if(kind==='profile'&&!ME)return;
  const d=$('#dlg');if(d.firstChild)return;
  const opener=document.activeElement,isVic=kind==='victory';
  const snapState=isVic?cloneState(S):null,snapInfo=isVic?computeMatchBadges(snapState,pid):null;
  const snapProf=!isVic?{...ME,uid:pid}:null;
  const snapTheme=activePosterTheme();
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
  const imgEl=d.querySelector('#pimg'),ldEl=d.querySelector('#pld');
  const shBtn=d.querySelector('#pshare'),dlBtn=d.querySelector('#pdl'),cpBtn=d.querySelector('#pcopy');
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
      const P=modRef||(modRef=await loadPoster());
      const avUrlOf=p=>{const aid=avatarIdOf(p);return aid?`${CA}/avatars/${aid}.svg`:''};
      const gId=snapState?gameOfState(snapState):'uno';
      const cardUrlFn=(raw,side,mode)=>gId==='domino'?(domMod?domMod.ui.tileSvgUrl(raw,domMod.ui.getDomTileTheme(st)):''):gId==='poker'?(pokerMod?pokerMod.engine.cardSvgUrl(raw):''):cardSrc(raw,side,mode);
      const res=isVic
        ?await P.renderVictoryPoster({state:snapState,viewerId:pid,modeLabel:modeRuleLabel(snapState.mode,snapState.rules,gId,snapState.domRules),info:snapInfo,theme:snapTheme,avatarUrlOf:avUrlOf,cardUrlOf:cardUrlFn,colOf})
        :await P.renderProfilePoster({profile:snapProf,avatarUrl:avUrlOf(snapProf),theme:snapTheme,titleOfLv});
      const blob=await P.canvasToBlob(res.canvas);
      if(closed)return;
      curBlob=blob;curUrl=URL.createObjectURL(blob);
      imgEl.src=curUrl;setBusy(false)
    }catch(e){
      if(closed)return;
      toast('Gagal membuat poster: '+(e&&e.message||e),'err');close()
    }
  };
  shBtn.onclick=async()=>{
    if(!curBlob||!modRef)return;
    const old=shBtn.innerHTML;shBtn.disabled=true;
    try{
      const r=await modRef.sharePosterBlob(curBlob,{filename:fname(),title:isVic?'Hasil Pertandingan Card+':'Kartu Profil Card+',text:caption()});
      if(r==='shared')toast('Poster siap dibagikan!','ok');
      else if(r==='downloaded')toast('Poster PNG diunduh dan siap dibagikan!','ok')
    }finally{if(!closed&&shBtn.isConnected){shBtn.disabled=false;shBtn.innerHTML=old}}
  };
  dlBtn.onclick=()=>{if(!curBlob||!modRef)return;modRef.downloadPosterBlob(curBlob,fname());toast('Poster PNG disimpan!','ok')};
  if(cpBtn)cpBtn.onclick=async()=>{if(!curBlob||!modRef)return;const ok=await modRef.copyPosterBlob(curBlob);toast(ok?'Gambar poster disalin, siap tempel!':'Browser tidak mendukung salin gambar, gunakan Unduh PNG',ok?'ok':'err')};
  d.querySelector('#pclose').onclick=close;
  d.querySelector('.dov').onclick=e=>{if(e.target.classList.contains('dov'))close()};
  document.addEventListener('keydown',kd);
  build()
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
    if(!room)return;
    const url=roomInviteUrl(room,(S&&S.inv)||'');
    const ok=await copyText(url);
    if(!ok){toast('Gagal menyalin link undangan');return}
    toast('Link undangan room '+room+' disalin!','ok');
    if(b&&!b.dataset.t){b.dataset.t='1';const h=b.innerHTML;b.innerHTML=ic('check')+' Link disalin';setTimeout(()=>{b.innerHTML=h;delete b.dataset.t},1600)}
  },
  async shareLink(b){
    if(!room)return;
    const url=roomInviteUrl(room,(S&&S.inv)||'');
    const modeLbl=S?modeRuleLabel(S.mode,S.rules,gameOfState(S),S.domRules):'Card+ Online';
    const text=`Ayo main ${modeLbl} di Card+ Online! Gabung ke Room ${room}${S&&S.locked?' lewat link ini (tanpa password)':''}:`;
    if(typeof navigator.share==='function'){
      try{await navigator.share({title:'Card+ Online · Room '+room,text,url});return}
      catch(e){if(e&&e.name==='AbortError')return}
    }
    const ok=await copyText(url);
    if(!ok){toast('Gagal menyalin link undangan');return}
    toast('Link undangan disalin — siap dibagikan!','ok');
    if(b&&!b.dataset.t){b.dataset.t='1';const h=b.innerHTML;b.innerHTML=ic('check')+' Siap dibagikan';setTimeout(()=>{b.innerHTML=h;delete b.dataset.t},1600)}
  },
  async paste(){
    const inp=$('#code');if(!inp)return;let t='';
    try{t=await navigator.clipboard.readText()}catch(e){toast('Izin tempel ditolak — tekan lama pada kolom lalu pilih Tempel');inp.focus();return}
    const parsed=parseRoomInput(t);
    if(!parsed){toast('Tidak ada kode atau link room di clipboard');return}
    inp.value=parsed.code;
    pastedInv=parsed.inv?{code:parsed.code,inv:parsed.inv}:null;
    toast(parsed.inv?'Link room '+parsed.code+' ditempel (tanpa password)':'Kode '+parsed.code+' ditempel','ok')
  }
});

/* ===== Transisi Zoom-to-Reveal & animasi membagi kartu ===== */
const zoomOn=()=>GFX.anim;
const syncMotion=()=>applyGfx();
syncMotion();
let ambT=0,ambT2=0,ambRaf=0,stageT=0;
const clearAmbT=()=>{clearTimeout(ambT);clearTimeout(ambT2);cancelAnimationFrame(ambRaf);ambT=ambT2=ambRaf=0};
const prepAmb=()=>{clearAmbT();const r=document.documentElement.classList;r.remove('amb-on');r.add('amb-prep')};
const bloomAmb=(delay=0)=>{
  clearAmbT();
  const go=()=>{
    const r=document.documentElement.classList;
    if(r.contains('ing'))return;
    r.remove('amb-prep');
    const a=$('#amb');if(a)void a.offsetWidth;
    const on=()=>{if(!r.contains('amb-prep')&&!r.contains('ing'))r.add('amb-on')};
    ambRaf=requestAnimationFrame(on);
    ambT2=setTimeout(on,40)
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
  const nextK=screenKind();
  const tm=S&&S.mode?S:{game:lastGame,mode:lastMode,side:lastSide};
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
  wd=setTimeout(()=>{try{renderNow();lastKind=screenKind()}catch(e){}fin()},4500);
  const eClose='cubic-bezier(.42,0,.2,1)',eOpen='cubic-bezier(.22,1,.36,1)',sc=r=>`scale(${(2*r/100).toFixed(4)})`;
  f.animate([{transform:'translate3d(0,14px,0) scale(.76)',opacity:0},{transform:'translate3d(0,0,0) scale(1)',opacity:1}],{duration:460,easing:eOpen,fill:'forwards'});
  if(zpf)zpf.animate([{transform:'scaleX(.08)'},{transform:'scaleX(.66)'}],{duration:520,easing:eClose,fill:'forwards'});
  if(appEl)appEl.animate([{transform:'scale(1)',opacity:1},{transform:'scale(.96)',opacity:.6}],{duration:520,easing:eClose,fill:'forwards'});
  rg.animate([{transform:sc(R),opacity:.75},{transform:sc(R*.65),opacity:1,offset:.28},{transform:'scale(0)',opacity:1}],{duration:520,easing:eClose,fill:'forwards'});
  el.animate([{clipPath:circ(R)},{clipPath:circ(0)}],{duration:520,easing:eClose,fill:'forwards'}).finished.then(()=>{
    if(appEl)appEl.getAnimations().forEach(a=>a.cancel());
    prepAmb();
    renderNow();lastKind=screenKind();zt.dirty=false;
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
  if(isDomino(S)){
    if(!domMod){dealState=0;renderNow();return}
    dealState=2;$('#app').classList.add('dealing','dealrun');
    domMod.ui.playDominoDealAnim({
      S,pid,st,muted:mute,volume:SM?SM.masterVolume:.85,
      onDone:()=>{
        dealState=0;
        const el=$('#app');if(el)el.classList.remove('dealing','dealrun');
        resumeTurnTimerIfReady();
        if(S&&S.solo&&S.status==='playing'){const r=ensureBotRunner();if(r)r.schedule()}
      }
    });
    return
  }
  if(isPoker(S)){
    if(!pokerMod){dealState=0;renderNow();return}
    dealState=2;$('#app').classList.add('dealing','dealrun');
    pokerMod.ui.playPokerDealAnim({
      S,pid,st,playSfx:k=>pkSfx(k==='deal'?'deal':'shuffle'),
      onDone:()=>{
        dealState=0;
        const el=$('#app');if(el)el.classList.remove('dealing','dealrun');
        resumeTurnTimerIfReady();
        if(S&&S.solo&&S.status==='playing'){const r=ensureBotRunner();if(r)r.schedule()}
      }
    });
    return
  }
  const pile=rect('#dp'),np=S.players.length,w=cwv()*.5;
  if(!pile){dealState=0;renderNow();return}
  dealState=2;$('#app').classList.add('dealing','dealrun');
  document.querySelectorAll('.sx .cnt').forEach(e=>{if(!e.querySelector('.mdi'))e.textContent='0'});
  const initCards=isExpress(S)?5:7;
  const per=initCards*np,gap=Math.max(20,Math.min(52,1200/per)),cnt=Array(np).fill(0);let landed=0,done=false;
  const end=()=>{if(done)return;done=true;finishDeal()};
  setTimeout(end,per*gap+900);
  sfx('deal');
  if(per*gap>750)setTimeout(()=>sfx('deal'),560);
  const target=i=>{const me=S.players[i].id===pid,r=me?rect('.hand'):rect(`.sx[data-p="${i}"] .sav`);if(!r)return null;
    const cx=r.left+r.width/2,cy=me?r.top+r.height*.72:r.top+r.height/2;return{left:cx-w/2,top:cy-w*.75,width:w,height:w*1.5}};
  for(let r=0;r<initCards;r++)for(let i=0;i<np;i++){
    const k=r*np+i;
    fly(pile,target(i),backCard(S,'mini','',false),k*gap,()=>{landed++;const c=$(`.sx[data-p="${i}"] .cnt`);if(c)c.textContent=++cnt[i];if(landed>=per)end()},230)
  }
}
function finishDeal(){
  dealState=0;const el=$('#app');if(!el||!S)return;
  el.classList.remove('dealing','dealrun');
  S.players.forEach((p,i)=>{const c=$(`.sx[data-p="${i}"] .cnt`);if(c&&!c.querySelector('.mdi')&&!p.rank&&!p.elim)c.textContent=p.hand.length});
  document.querySelectorAll('.hand .c').forEach((e,k)=>{e.style.animation=`cpop .35s ${k*45}ms cubic-bezier(.2,.9,.3,1.5) backwards`;setTimeout(()=>{e.style.animation=''},900+k*45)});
  const t=$('#disc .c:last-child');if(t&&S.discard.length)throwCard(rect('#dp'),t,S.discard[S.discard.length-1],S.color==='W'?'':S.color,S.side||'L',S.mode);
  sfx('play');
  resumeTurnTimerIfReady()
}

/* ===== Tampilan ===== */
const card=(raw,col,cls='',at='',side='L',mode=null,extra='')=>{
  const c=face(raw,side),w=c[0]==='W',r=resAttr(cardSrc(raw,side,mode),'card');
  const wCol=w&&col&&COL[col]?col:'';
  const wcCls=wCol?`wc-${wCol}`:'';
  const badge=wCol?`<span class="wcol ${wCol}">${COL[wCol]}</span>`:'';
  const prio=cls&&cls.includes('hero-c')?' fetchpriority="high"':'';
  return `<div class="c img ${wcCls} ${cls}" ${at}><img class="ci" src="${r.src}"${r.rk?` data-rk="${r.rk}"`:''} alt="" width="${r.w}" height="${r.h}" draggable="false"${prio}>${badge}${extra}</div>`
};
let gameDomCache={};
function renderNow(){
  const el=$('#app'),game=!!(room&&S&&S.status!=='lobby');
  const stageKey=game?'game':(!room||!S?(!ready?'load':!AU?'login':!ME?'setup':'home'):'lobby');
  const entering=!game&&stageKey!==prevStage;
  prevStage=stageKey;
  if(!game)gameDomCache={};
  el.classList.toggle('g',game);el.classList.toggle('dealing',game&&dealState>0);el.classList.toggle('dealrun',game&&dealState===2);document.documentElement.classList.toggle('ing',game);document.documentElement.classList.toggle('inroom',!!(room&&S));document.documentElement.classList.toggle('inlobby',stageKey==='lobby');
  if(stageKey==='lobby'&&curTab==='st'&&PN().firstChild)A.close();
  renderNav(stageKey==='home'?'home':stageKey==='lobby'?'room':'');
  if(entering&&!zt)pulseStageIn();
  else if(game)el.classList.remove('stage-in');
  syncClimax(S);
  syncBgm();
  if(!room||!S){
    ringSeen=false;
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
    const lv=Math.floor(ME.points/100)+1,xp=ME.points%100,ttl=lv>=12?'Legenda':lv>=8?'Master':lv>=5?'Jagoan':lv>=3?'Pemain':'Pemula',wr=ME.games?Math.round(ME.wins*100/ME.games):0;
    const guest=isGuest();
    const curG=getGameMeta(activeGame);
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
  if(isDomino(S)){
    if(!domMod){
      el.innerHTML=`<div style="padding:36px 16px">${loadBox('Memuat modul Domino Gaple…')}</div>`;
      ensureGameMod('domino').then(()=>renderNow()).catch(e=>{toast('Gagal memuat Domino: '+(e&&e.message||e),'err')});
      return
    }
    const solo=!!S.solo,domMeta=(domMod.engine.DOMINO_MODES[S.mode]||domMod.engine.DOMINO_MODES.gaple);
    const domPill=S.status!=='lobby'?`<span class="sideb EX">${ic('cards-variant')} ${esc(domMeta.short)}${domMeta.target>0?' · R'+(S.round||1):''}</span>`:'';
    const barLobby=solo
      ?`<div class="bar"><span class="row"><span class="sideb SOLO">${ic('robot-happy')} Singleplayer</span></span><span class="row"></span><span class="row"><button class="ib" id="bgmi" onclick="A.bgmMute()" aria-label="${BGM.muted?'Nyalakan musik latar':'Matikan musik latar'}">${ic(BGM.muted?'volume-off':'volume-high')}</button><button class="ib" onclick="A.leave()" aria-label="Keluar Singleplayer">${ic('logout')}</button></span></div>`
      :`<div class="bar"><span class="row"><button class="ib" onclick="A.rchat()" aria-label="Chat room">${ic('chat')}<span class="dot rc" ${rcUnread?'':'hidden'}>${rcUnread>9?'9+':rcUnread}</span></button><span id="vgrp" class="row">${voiceBtns()}</span></span><span class="row"><button class="chipr" onclick="A.copy()" aria-label="Salin kode room">${room}${ic('content-copy')}</button></span><span class="row"><button class="ib" id="bgmi" onclick="A.bgmMute()" aria-label="${BGM.muted?'Nyalakan musik latar':'Matikan musik latar'}">${ic(BGM.muted?'volume-off':'volume-high')}</button><button class="ib" onclick="A.leave()" aria-label="${S.host===pid?'Tutup room':'Keluar'}">${ic(S.host===pid?'close-circle':'logout')}</button></span></div>`;
    if(S.status==='lobby'){
      el.innerHTML=domMod.ui.renderDominoLobby({S,room,pid,bar:barLobby,guest:isGuest(),speakers,vPeers,avatar,colOf,ic,esc,st});
      bindScrollFades(el);
      return
    }
    const menuBtn=`<button class="ib" id="gmenub" onclick="A.gameMenu()" aria-label="Menu permainan" title="Menu permainan">${ic('menu')}</button>`;
    const domBarInner=solo
      ?`<span class="row"><span class="sideb SOLO">${ic('robot-happy')} Solo</span></span><span class="row">${domPill}</span><span class="row"><button class="ib" id="bgmi" onclick="A.bgmMute()" aria-label="${BGM.muted?'Nyalakan musik latar':'Matikan musik latar'}">${ic(BGM.muted?'volume-off':'volume-high')}</button>${menuBtn}</span>`
      :`<span class="row"><button class="ib" onclick="A.rchat()" aria-label="Chat room">${ic('chat')}<span class="dot rc" ${rcUnread?'':'hidden'}>${rcUnread>9?'9+':rcUnread}</span></button><span id="vgrp" class="row">${voiceBtns()}</span></span><span class="row">${domPill}<button class="chipr" onclick="A.copy()" aria-label="Salin kode room">${room}${ic('content-copy')}</button></span><span class="row"><button class="ib" id="bgmi" onclick="A.bgmMute()" aria-label="${BGM.muted?'Nyalakan musik latar':'Matikan musik latar'}">${ic(BGM.muted?'volume-off':'volume-high')}</button>${menuBtn}</span>`;
    domMod.ui.renderDominoGame({el,S,room,pid,barInner:domBarInner,descMode,selIdx:domSelIdx,sortMode:domSortMode,avatarIdOf,colOf,speakers,vPeers,rankBadge,ic,esc,st,IG,CA});
    bindScrollFades(el);
    if(S.status==='playing')updateTurnTimerUI(true);
    return
  }
  if(isPoker(S)){
    if(!pokerMod){
      el.innerHTML=`<div style="padding:36px 16px">${loadBox('Memuat modul Kartu Poker…')}</div>`;
      ensureGameMod('poker').then(()=>renderNow()).catch(e=>{toast('Gagal memuat Kartu Poker: '+(e&&e.message||e),'err')});
      return
    }
    const solo=!!S.solo,pkMeta=(pokerMod.engine.POKER_MODES[S.mode]||pokerMod.engine.POKER_MODES.capsa);
    const pkPill=S.status!=='lobby'?`<span class="sideb ${isCangkulan(S)?'CK':'PK'}">${ic(isCangkulan(S)?'cards-playing-spade-multiple':'cards-spade')} ${esc(pkMeta.short)} · R${S.round||1}</span>`:'';
    const barLobby=solo
      ?`<div class="bar"><span class="row"><span class="sideb SOLO">${ic('robot-happy')} Singleplayer</span></span><span class="row"></span><span class="row"><button class="ib" id="bgmi" onclick="A.bgmMute()" aria-label="${BGM.muted?'Nyalakan musik latar':'Matikan musik latar'}">${ic(BGM.muted?'volume-off':'volume-high')}</button><button class="ib" onclick="A.leave()" aria-label="Keluar Singleplayer">${ic('logout')}</button></span></div>`
      :`<div class="bar"><span class="row"><button class="ib" onclick="A.rchat()" aria-label="Chat room">${ic('chat')}<span class="dot rc" ${rcUnread?'':'hidden'}>${rcUnread>9?'9+':rcUnread}</span></button><span id="vgrp" class="row">${voiceBtns()}</span></span><span class="row"><button class="chipr" onclick="A.copy()" aria-label="Salin kode room">${room}${ic('content-copy')}</button></span><span class="row"><button class="ib" id="bgmi" onclick="A.bgmMute()" aria-label="${BGM.muted?'Nyalakan musik latar':'Matikan musik latar'}">${ic(BGM.muted?'volume-off':'volume-high')}</button><button class="ib" onclick="A.leave()" aria-label="${S.host===pid?'Tutup room':'Keluar'}">${ic(S.host===pid?'close-circle':'logout')}</button></span></div>`;
    if(S.status==='lobby'){
      el.innerHTML=pokerMod.ui.renderPokerLobby({S,room,pid,bar:barLobby,guest:isGuest(),speakers,vPeers,avatar,colOf,ic,esc,st});
      bindScrollFades(el);
      return
    }
    const menuBtn=`<button class="ib" id="gmenub" onclick="A.gameMenu()" aria-label="Menu permainan" title="Menu permainan">${ic('menu')}</button>`;
    const pkBarInner=solo
      ?`<span class="row"><span class="sideb SOLO">${ic('robot-happy')} Solo</span></span><span class="row">${pkPill}</span><span class="row"><button class="ib" id="bgmi" onclick="A.bgmMute()" aria-label="${BGM.muted?'Nyalakan musik latar':'Matikan musik latar'}">${ic(BGM.muted?'volume-off':'volume-high')}</button>${menuBtn}</span>`
      :`<span class="row"><button class="ib" onclick="A.rchat()" aria-label="Chat room">${ic('chat')}<span class="dot rc" ${rcUnread?'':'hidden'}>${rcUnread>9?'9+':rcUnread}</span></button><span id="vgrp" class="row">${voiceBtns()}</span></span><span class="row">${pkPill}<button class="chipr" onclick="A.copy()" aria-label="Salin kode room">${room}${ic('content-copy')}</button></span><span class="row"><button class="ib" id="bgmi" onclick="A.bgmMute()" aria-label="${BGM.muted?'Nyalakan musik latar':'Matikan musik latar'}">${ic(BGM.muted?'volume-off':'volume-high')}</button>${menuBtn}</span>`;
    pokerMod.ui.renderPokerGame({el,S,room,pid,barInner:pkBarInner,descMode,selCards:pokerSel,sortMode:pokerSortMode,avatarIdOf,colOf,speakers,rankBadge,ic,esc,st,IG,CA});
    bindScrollFades(el);
    if(S.status==='playing')updateTurnTimerUI(true);
    return
  }
  if(!unoMod){
    el.innerHTML=`<div style="padding:36px 16px">${loadBox('Memuat modul Card+ UNO…')}</div>`;
    ensureGameMod('uno').then(()=>renderNow()).catch(e=>{toast('Gagal memuat UNO: '+(e&&e.message||e),'err')});
    return
  }
  const express=isExpress(S),flip=isFlip(S),mercy=isMercy(S),allwild=isAllWild(S),hrOn=isHouseRules(S),scored=express||flip,sd=S.side||'L',maxP=maxPlayersOf(S.mode);
  const modePill=S.status!=='lobby'
    ?(mercy&&(S.stk||0)>0?`<span class="sideb STK ${(S.stk||0)>=10?'clx':''}">${ic('fire')} +${S.stk}</span>`
      :(S.extra||0)>0?`<span class="sideb AWX">${ic('fast-forward')} +${S.extra} giliran</span>`
      :flip?`<span class="sideb ${sd}">${ic(sd==='D'?'moon-waning-crescent':'white-balance-sunny')} ${sd==='D'?'Dark':'Light'}</span>`
      :express?`<span class="sideb EX">${ic('flash')} R${S.round||1}</span>`
      :allwild?`<span class="sideb AW">${ic('cards-playing')} All Wild</span>`:'')
    :'';
  const hrPill=S.status!=='lobby'&&hrOn?`<span class="sideb HR" title="House Rules aktif: tumpuk kartu angka atau aksi yang sama">${ic('layers-triple')}<span class="hr-full"> House Rules</span><span class="hr-short" aria-hidden="true"> HR</span></span>`:'';
  const topBadge=modePill+hrPill;
  const solo=!!S.solo;
  const bar=solo
    ?`<div class="bar"><span class="row"><span class="sideb SOLO">${ic('robot-happy')} Singleplayer</span></span><span class="row">${topBadge}</span><span class="row"><button class="ib" id="bgmi" onclick="A.bgmMute()" aria-label="${BGM.muted?'Nyalakan musik latar':'Matikan musik latar'}" title="${BGM.muted?'Nyalakan musik latar':'Matikan musik latar'}">${ic(BGM.muted?'volume-off':'volume-high')}</button><button class="ib" onclick="A.leave()" aria-label="Keluar Singleplayer" title="Keluar Singleplayer">${ic('logout')}</button></span></div>`
    :`<div class="bar"><span class="row"><button class="ib" onclick="A.rchat()" aria-label="Chat room">${ic('chat')}<span class="dot rc" ${rcUnread?'':'hidden'}>${rcUnread>9?'9+':rcUnread}</span></button><span id="vgrp" class="row">${voiceBtns()}</span></span><span class="row">${topBadge}<button class="chipr" onclick="A.copy()" aria-label="Salin kode room" title="Salin kode room">${room}${ic('content-copy')}</button></span><span class="row"><button class="ib" id="bgmi" onclick="A.bgmMute()" aria-label="${BGM.muted?'Nyalakan musik latar':'Matikan musik latar'}" title="${BGM.muted?'Nyalakan musik latar':'Matikan musik latar'}">${ic(BGM.muted?'volume-off':'volume-high')}</button><button class="ib" onclick="A.leave()" aria-label="${S.host===pid?'Tutup room':'Keluar'}" title="${S.host===pid?'Tutup room':'Keluar'}">${ic(S.host===pid?'close-circle':'logout')}</button></span></div>`;
  if(S.status==='lobby'){
    ringSeen=false;const host=S.host===pid,guest=isGuest(),waitAnim=`<div class="waitcards" aria-hidden="true"><span>C</span><span>+</span><span>7</span></div>`;
    const modeLabel=modeName(S.mode);
    const modeCls=express?'ex':flip?'fl':mercy?'nm':allwild?'aw':'';
    const modeIcon=express?'flash':flip?'sync':mercy?'fire':allwild?'cards-playing':'cards';
    const ruleLabel=hrOn?'House Rules':'Biasa';
    const ruleBadge=host&&!allwild
      ?`<button type="button" class="mbadge mbtn ${hrOn?'hr':'std'}" onclick="A.pickRules()" title="Ubah peraturan permainan" aria-label="Aturan: ${ruleLabel}. Ketuk untuk mengganti peraturan">${ic(hrOn?'layers-triple':'cards-outline')} Aturan: ${ruleLabel} ${ic('pencil-outline')}</button>`
      :`<span class="mbadge ${hrOn?'hr':'std'}">${ic(hrOn?'layers-triple':'cards-outline')} Aturan: ${ruleLabel}</span>`;
    if(solo){
      const botCnt=S.players.filter(p=>p.bot).length,maxBots=maxP-1,canAddBot=S.players.length<maxP,canRemBot=botCnt>1;
      const curDiff=S.diff||'normal';
      const diffMap=(spMod&&spMod.BOT_DIFFS)||{easy:{n:'Santai',d:''},normal:{n:'Normal',d:''},smart:{n:'Pintar',d:''}};
      const diffOrd=(spMod&&spMod.BOT_DIFF_ORDER)||['easy','normal','smart'];
      el.innerHTML=`${bar}<div class="lgrid"><div class="card codec solo-card">
        <div class="mut" style="font-size:13px">Lobi Singleplayer · Lawan Bot AI</div>
        <div class="solo-cnt"><b>${S.players.length}<span>/${maxP}</span></b><small>${botCnt} Bot aktif · maks. ${maxBots} bot</small></div>
        <div class="badges"><span class="mbadge ${modeCls}">${ic(modeIcon)} Mode: ${modeLabel}</span>${ruleBadge}</div>
        <div class="solo-diff">
          <div class="mut" style="font-size:12px;margin-bottom:4px">Tingkat kesulitan Bot</div>
          <div class="swseg3" role="group" aria-label="Tingkat kesulitan Bot">${diffOrd.map(k=>`<button type="button" class="gbtn ${curDiff===k?'sel':''}" aria-pressed="${curDiff===k}" onclick="A.setSoloDiff('${k}')">${diffMap[k].n}</button>`).join('')}</div>
          <div class="mut" style="font-size:11.5px;margin-top:4px">${esc((diffMap[curDiff]&&diffMap[curDiff].d)||'')}</div>
        </div>
        <div class="row" style="justify-content:center;margin-top:10px;flex-wrap:wrap">
          <button type="button" class="p" onclick="A.addBot()" ${canAddBot?'':'disabled'}>${ic('robot-happy-outline')} Tambah bot</button>
          <button type="button" class="g" onclick="A.fillBots()" ${canAddBot?'':'disabled'}>${ic('account-multiple-plus')} Isi penuh (${maxP})</button>
          <button type="button" onclick="A.pickMode()">${ic('swap-horizontal')} Mode &amp; aturan</button>
        </div>
      </div>
      <div class="lside"><div class="plg">${S.players.map((p,idx)=>`<div class="pcd ${p.bot?'bot-pcd':''}" data-u="${p.id}" style="--pd:${(idx*0.18).toFixed(2)}s">${avatar({id:p.id,name:p.name,color:colOf(p)},38)}<span class="pnm">${esc(p.name)}${p.id===pid?' (kamu)':''}</span>${p.bot?`<span class="bot-tag">BOT</span><button type="button" class="ib bot-rm" onclick="A.removeBot('${p.id}')" aria-label="Hapus ${esc(p.name)}" title="Hapus ${esc(p.name)}" ${canRemBot?'':'disabled'}>${ic('close')}</button>`:ic('crown')}</div>`).join('')}</div>
      <button class="p big sheen" style="width:100%" data-sfx="none" onclick="A.start(this)">${ic('play')} Mulai ${modeLabel}</button>
      <button type="button" class="guide-btn" onclick="A.guide()">${ic('book-open-variant')} Panduan</button></div></div>`;
      return
    }
    el.innerHTML=`${bar}<div class="lgrid"><div class="card codec"><div class="mut" style="font-size:13px">Kode room</div><div class="code">${room}</div>
    <div class="badges"><span class="mbadge ${modeCls}">${ic(modeIcon)} Mode: ${modeLabel}</span>${ruleBadge}${S.locked?`<span class="mbadge lk">${ic('lock')} Terkunci</span>`:''}</div>
    <div class="mut" style="font-size:13px;margin-top:6px">Bagikan link atau kode ke temanmu · ${S.players.length}/${maxP} pemain</div>
    ${S.locked?`<div class="mut" style="font-size:12px;margin-top:3px">${ic('shield-key-outline')} Masuk lewat link undangan tidak perlu password</div>`:''}
    <div class="row" style="justify-content:center;margin-top:10px;flex-wrap:wrap"><button class="p" onclick="A.copyLink(this)">${ic('link-variant')} Salin link</button><button class="g" onclick="A.shareLink(this)">${ic('share-variant')} Bagikan</button><button onclick="A.copy(this)">${ic('content-copy')} Salin kode</button>${!guest&&S.players.length<maxP?`<button onclick="A.inviteModal()">${ic('account-plus')} Undang teman</button>`:''}${host?`<button onclick="A.roomPassModal()">${ic(S.locked?'lock-reset':'lock-plus-outline')} ${S.locked?'Password':'Pasang password'}</button><button onclick="A.pickMode()">${ic('swap-horizontal')} Mode &amp; aturan</button>`:''}</div></div>
    <div class="lside"><div class="plg">${S.players.map((p,idx)=>`<div class="pcd ${speakers.has(p.id)?'spk':''}" data-u="${p.id}" style="--pd:${(idx*0.28).toFixed(2)}s;cursor:pointer" onclick="A.viewProf('${p.id}')" title="Lihat profil ${esc(p.name)}">${avatar({id:p.id,name:p.name,color:colOf(p)},38)}<span class="pnm">${esc(p.name)}${p.id===pid?' (kamu)':''}</span>${p.id===S.host?ic('crown'):''}${vPeers.has(p.id)?ic('microphone'):''}</div>`).join('')}</div>
    ${host?`${S.players.length<2?`<div class="waitbox">${waitAnim}</div>`:''}<button class="p big sheen" style="width:100%" data-sfx="none" onclick="A.start(this)" ${S.players.length<2?'disabled':''}>${S.players.length<2?'Tunggu minimal 2 pemain':ic('play')+' Mulai '+modeLabel}</button>`:`<div class="waitbox">${waitAnim}<p class="mut" style="margin:0;text-align:center">Menunggu host memulai…</p></div>`}
    <button type="button" class="guide-btn" onclick="A.guide()">${ic('book-open-variant')} Panduan</button></div></div>`;
    return
  }
  const meI=S.players.findIndex(p=>p.id===pid),me=S.players[meI],cur=S.players[S.turn],play=S.status==='playing',mine=play&&cur.id===pid&&!S.needCol&&!S.roul,n=me.hand.length,np=S.players.length;
  const stk=S.stk||0,ext=S.extra||0;
  if(!mine||!hrOn||selCards.some(idx=>!Number.isInteger(idx)||idx<0||idx>=n))selCards=[];
  if(selCards.length&&!ok(S,me.hand[selCards[0]],me.hand))selCards=[];
  const selActive=mine&&hrOn&&selCards.length>0;
  const canBase=i=>mine&&ok(S,me.hand[i],me.hand);
  const can=i=>selActive?(selCards.includes(i)||canStackOn(S,me.hand[selCards[0]],me.hand[i])):canBase(i);
  const any=me.hand.some((_,i)=>canBase(i)),canDraw=mine&&!S.drew;
  const stkSum=selActive?stackedEffectSummary(S,selCards,me.hand):null;
  const selBaseLabel=selActive?valLabel(face(me.hand[selCards[0]],sd)):'';
  const msg=!play?'':S.roul?(S.roul.to===pid?'Pilih satu warna Roulette!':esc(S.roul.toName)+' memilih warna Roulette'):S.needCol?(cur.id===pid?'Pilih warna pembuka!':esc(cur.name)+' memilih warna'):selActive?(selCards.length===1?`1 kartu (${esc(selBaseLabel)}) dipilih. Ketuk kartu ${esc(selBaseLabel)} lain untuk menumpuk, atau tekan Keluarkan.`:`${selCards.length}x ${esc(selBaseLabel)} siap ditumpuk! ${stkSum.eff?stkSum.eff:(stkSum.nextCol?'Warna berikut: '+stkSum.nextCol:'')}`):mine?(stk>0?(any?`Tumpuk kartu +${S.stkMin} atau lebih, atau ambil +${stk}!`:`Ambil +${stk} kartu dari tumpukan`):S.drew?(any?'Mainkan kartu yang cocok, atau tekan Lewati':'Tidak ada kartu cocok, tekan Lewati untuk mengakhiri giliran'):ext>0?`Giliranmu! Masih ada ${ext+1} giliran berturut-turut · mainkan kartu atau ambil 1`:any?(hrOn?'Giliranmu! Mainkan 1 kartu, atau tumpuk kartu angka/aksi yang sama':'Giliranmu! Mainkan kartu atau ketuk tumpukan untuk ambil 1'):'Tidak ada kartu cocok, ketuk tumpukan untuk ambil 1 kartu'):'Giliran '+esc(cur.name)+(ext>0?` (+${ext} giliran ekstra)`:'');
  const dm=descMode;
  const msgShort=!play?'':S.roul?(S.roul.to===pid?'Pilih warna Roulette':esc(S.roul.toName)+' · Roulette'):S.needCol?(cur.id===pid?'Pilih warna':esc(cur.name)+' pilih warna'):selActive?(selCards.length===1?`1 kartu (${esc(selBaseLabel)}) · tumpuk / keluarkan`:`${selCards.length}x ${esc(selBaseLabel)}${stkSum.nextCol?' · '+stkSum.nextCol:''}`):mine?(stk>0?(any?`Tumpuk +${S.stkMin}+ / ambil +${stk}`:`Ambil +${stk}`):S.drew?(any?'Mainkan / Lewati':'Tekan Lewati'):ext>0?`Giliranmu (+${ext} ekstra)`:any?'Giliranmu':'Ambil 1 kartu'):esc(cur.name)+(ext>0?` (+${ext})`:'');
  const bubHtml=dm==='off'?'':`<div class="bub ${dm==='short'?'short':''}">${play?'<div id="twarn" class="twarn-bar" hidden></div>':''}${(dm==='short'?msgShort:msg)?`<b>${dm==='short'?msgShort:msg}</b>`:''}${dm==='normal'?`<small>${esc(S.log)}</small>`:''}${play?'<div class="tbar" aria-hidden="true"><i id="tbarf"></i></div>':''}</div>`;
  const hasMeHead=!!(bubHtml||play||(mine&&S.drew));
  const stkBarHtml=selActive?`<div class="stkbar" role="region" aria-label="Tumpukan kartu House Rules">
    <div class="stkinfo">
      <div class="stkchips">${selCards.map((idx,pos)=>{const f=face(me.hand[idx],sd),col=f[0],isBot=pos===0&&selCards.length>1,isTop=pos===selCards.length-1&&selCards.length>1;return `<span class="stkchip ${col}"><span class="stkn">${pos+1}</span><span>${esc(COL[col]||'')} ${esc(lab(f))}</span>${isBot?'<em>Bawah</em>':isTop?'<em>Atas</em>':''}</span>`}).join('<span class="stksep" aria-hidden="true">&#8250;</span>')}</div>
      <div class="stkmeta">${stkSum.eff?`<span>${esc(stkSum.eff)}</span>`:''}${stkSum.nextCol?`<span class="stknxt">Warna berikut: <b class="stkc ${face(me.hand[selCards[selCards.length-1]],sd)[0]}">${esc(stkSum.nextCol)}</b></span>`:''}</div>
    </div>
    <div class="stkacts"><button type="button" class="stk-cancel" onclick="A.clearStack()">Batal</button><button type="button" class="p stk-go" onclick="A.playStack()">${ic('layers-triple')} Keluarkan ${selCards.length}</button></div>
  </div>`:'';
  const mg=8;
  const order=me.hand.map((c,i)=>[c,i,face(c,sd)]).sort((a,b)=>allwild?((AW_ORD[a[2]]??99)-(AW_ORD[b[2]]??99)):(a[2]<b[2]?-1:1));
  const svCntMap=Object.create(null);
  if(mine&&hrOn){for(const[,,fc]of order){if(isStackableFace(fc)){const v=cardValOf(fc);svCntMap[v]=(svCntMap[v]||0)+1}}}
  const tgt=ringTarget();let needAnim=false;if(!ringSeen){ringRot=tgt;ringSeen=true}else needAnim=true;
  const flw=follow();
  const seat=i=>{const p=S.players[i],r=flw?(meI-i+np)%np:(i-meI+np)%np,c=p.hand.length,isTurn=play&&i===S.turn;
    const badge=p.w?`<span class="cnt">${ic('eye')}</span>`:p.elim?`<span class="cnt out">${ic('skull')}</span>`:play&&!c?`<span class="cnt rk">${ic('medal')}${p.rank}</span>`:`<span class="cnt ${mercy&&c>=20?'warn':''}">${c}</span>`;
    const danger=mercy&&!p.w&&!p.elim&&c>=20&&GFX.act?`<img class="mdng" src="${IG}/table_zones/mercy_danger_badge.svg" alt="" draggable="false">`:'';
    const ptr=isTurn&&GFX.act?`<img class="tptr" src="${IG}/table_zones/turn_pointer_arrow.svg" alt="" draggable="false">`:'';
    const seatCd=isTurn?`<span class="tcd" id="tseat" aria-hidden="true"></span>`:'';
    const aid=avatarIdOf(p);
    const avR=aid?resAttr(`${CA}/avatars/${aid}.svg`,'av'):null;
    const avBody=avR?`<img class="sav-av" src="${avR.src}"${avR.rk?` data-rk="${avR.rk}"`:''} alt="" draggable="false">`:esc((p.name||'?')[0].toUpperCase());
    return `<div class="sx ${isTurn?'t':''} ${play&&!c&&!p.w&&!p.elim?'done':''} ${p.elim?'elim':''} ${speakers.has(p.id)?'spk':''} ${p.id===pid?'self':''}" data-p="${i}" data-r="${r}" data-u="${p.id}"><div class="sav" style="--c:${colOf(p)}">${ptr}${avBody}${badge}${danger}${seatCd}${c===1&&!p.elim?'<em class="uno">1!</em>':''}${vPeers.has(p.id)?`<span class="vi">${ic('microphone')}</span>`:''}</div><div class="nm">${esc(p.name)}${p.id===pid?' (kamu)':''}</div></div>`};
  const dl=S.discard.length,stack=S.discard.slice(-4).map((c,j,arr)=>{const ai=dl-arr.length+j,tp=j===arr.length-1,x=tp?0:(ai*31)%13-6,y=tp?0:(ai*17)%11-5,rz=tp?(ai*7)%9-4:(ai*53)%17-8,tl=tp?esc(nm(face(c,sd),S.color==='W'?'':S.color)):'';
    return card(c,tp?(S.color==='W'?'':S.color):'','',`style="--x:${x}px;--y:${y}px;--r:${rz}deg"${tp?` title="${tl}" data-rest="translate3d(${x}px,${y}px,0) rotateZ(${rz}deg) rotateX(14deg)"`:''}`,sd,S.mode)}).join('');
  const slotDraw=GFX.act?`<img class="slotbg" src="${IG}/table_zones/slot_draw_pile.svg" alt="" draggable="false">`:'';
  const slotDisc=GFX.act?`<img class="slotbg" src="${IG}/table_zones/slot_discard_pile.svg" alt="" draggable="false">`:'';
  const tblCls=`${flip?'flip':''} ${flip&&sd==='D'?'dark':''} ${express?'express':''} ${mercy?'mercy':''} ${allwild?'allwild':''}`;
  const emoUi=play&&GFX.act?`<button type="button" class="emobtn" onclick="A.toggleEmotes()" aria-label="Reaksi cepat" title="Reaksi cepat"><img src="${IG}/emotes/emote_laugh.svg" alt="" draggable="false"></button><div id="emopop" class="emopop" hidden role="group" aria-label="Pilih reaksi">${EMOTES.map(([id,l])=>`<button type="button" onclick="A.emote('${id}')" aria-label="Kirim reaksi ${l}" title="${l}"><img src="${IG}/emotes/emote_${id}.svg" alt="" draggable="false"></button>`).join('')}</div>`:'';
  const hsl=($('.hand')||{}).scrollLeft||0;
  const pickCols=sd==='D'?DCOLS:LCOLS;
  const isRoulPick=play&&S.roul&&S.roul.to===pid;
  const showColPick=(pick!==null)||(play&&S.needCol&&cur.id===pid)||isRoulPick;
  const finBan=!me.w?(me.rank===1?`<img class="finban" src="${IG}/hud_overlays/banner_victory.svg" alt="Menang!" draggable="false">`:me.elim?`<img class="finban" src="${IG}/hud_overlays/banner_mercy_out.svg" alt="Mercy Out!" draggable="false">`:`<img class="finban" src="${IG}/hud_overlays/banner_defeat.svg" alt="Coba Lagi!" draggable="false">`):'';
  const colWheel=isRoulPick?`<img class="mwic spin" src="${IG}/color_indicators/color_roulette_wheel.svg" alt="" draggable="false">`:`<img class="mwic" src="${IG}/color_indicators/wild_wheel_${sd==='D'?'dark':'light'}.svg" alt="" draggable="false">`;
  const swapIco=`<img class="mwic" src="${IG}/arrows/arrow_swap_hands.svg" alt="" draggable="false">`;
  const swapTargets=swapPick!==null?S.players.filter(q=>isAlive(q)&&q.id!==pid):[];
  const swapMeta=swapPick?(swapPick.type==='WG'?{t:'Wild Targeted Draw Two (+2)',d:'Pilih pemain untuk mengambil 2 kartu (giliran mereka tidak dilewati):'}:swapPick.type==='WX'?{t:'Wild Forced Swap · Tukar Kartu',d:'Pilih pemain untuk menukar seluruh kartu tanganmu:'}:{t:'Angka 7 · Tukar Kartu',d:'Pilih pemain untuk menukar seluruh isi tanganmu:'}):null;
  const goal=express?250:500;
  const roundChamp=scored&&S.status==='finished'&&S.scores&&Object.values(S.scores).some(v=>v>=goal);
  const finInfo=S.status==='finished'?computeMatchBadges(S,pid):null;
  const finBadgeIc={crown:'crown',flame:'fire',bolt:'flash',shield:'shield-check',layers:'layers-triple',moon:'moon-waning-crescent',star:'star'};
  const finBadgesHtml=finInfo&&finInfo.badges.length?`<div class="fbadges">${finInfo.badges.map(b=>`<span class="fbadge ${b.tone}">${ic(finBadgeIc[b.icon]||'star')} ${esc(b.label)}</span>`).join('')}</div>${finInfo.highlight?`<p class="fhi">${esc(finInfo.highlight)}</p>`:''}`:'';
  const specText=me.w?'Kamu menonton permainan ini.<br>Kamu ikut main saat host menekan Main lagi.'
    :me.elim?'Kamu tereliminasi karena memegang 25+ kartu (Aturan Mercy)!'
    :`Kamu selesai di peringkat #${me.rank}.<br>Kamu menonton sampai permainan berakhir.`;
  const menuBtn=`<button class="ib" id="gmenub" onclick="A.gameMenu()" aria-label="Menu permainan" title="Menu permainan">${ic('menu')}</button>`;
  const barInner=solo
    ?`<span class="row"><span class="sideb SOLO">${ic('robot-happy')} Solo</span></span><span class="row">${topBadge}</span><span class="row"><button class="ib" id="bgmi" onclick="A.bgmMute()" aria-label="${BGM.muted?'Nyalakan musik latar':'Matikan musik latar'}" title="${BGM.muted?'Nyalakan musik latar':'Matikan musik latar'}">${ic(BGM.muted?'volume-off':'volume-high')}</button>${menuBtn}</span>`
    :`<span class="row"><button class="ib" onclick="A.rchat()" aria-label="Chat room">${ic('chat')}<span class="dot rc" ${rcUnread?'':'hidden'}>${rcUnread>9?'9+':rcUnread}</span></button><span id="vgrp" class="row">${voiceBtns()}</span></span><span class="row">${topBadge}<button class="chipr" onclick="A.copy()" aria-label="Salin kode room" title="Salin kode room">${room}${ic('content-copy')}</button></span><span class="row"><button class="ib" id="bgmi" onclick="A.bgmMute()" aria-label="${BGM.muted?'Nyalakan musik latar':'Matikan musik latar'}" title="${BGM.muted?'Nyalakan musik latar':'Matikan musik latar'}">${ic(BGM.muted?'volume-off':'volume-high')}</button>${menuBtn}</span>`;
  const drawHtml=`${slotDraw}${backCard(S,`big ${canDraw?'dr':''} ${canDraw&&!any?'go':''}`,`id="dp" ${canDraw?`onclick="A.draw()" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();A.draw()}" role="button" tabindex="0" aria-label="Ambil kartu"`:''}`,true)}<small>${S.draw.length}${canDraw?(stk>0?` · ambil +${stk}`:' · ambil'):''}</small>`;
  const discHtml=`${slotDisc}${stack}`;
  const seatsHtml=S.players.map((_,i)=>seat(i)).join('');
  const meCls=`me ${mine?'t':''} ${selActive?'stacking':''} desc-${dm}${hasMeHead?'':' no-head'}`;
  const meHtml=`<div class="mehead">${bubHtml}${play?`<div id="ttimer" class="ttimer" aria-live="polite" title="Sisa waktu giliran">${ic('timer-outline')}<span></span></div>`:''}${mine&&S.drew?`<button class="p" data-sfx="none" onclick="A.pass()">${ic('skip-next')} Lewati</button>`:''}</div>${stkBarHtml}${play&&!n?`<div class="spec">${specText}</div>`:''}<div class="handw"><div class="hand">${order.map(([c,i,fc],k)=>{const lbl=esc(nm(fc)),sv=mine&&hrOn&&isStackableFace(fc)?cardValOf(fc):'',svCnt=sv?(svCntMap[sv]||0):0,hasCmb=!selActive&&canBase(i)&&svCnt>=2,selPos=selActive?selCards.indexOf(i):-1,isSel=selPos>=0,isCand=!isSel&&selActive&&can(i),cCls=!mine?'':isSel?'on sel':isCand?'on stk-cand':can(i)?(hasCmb?'on has-cmb':'on'):'off',badgeHtml=isSel?`<span class="sord ${selPos===selCards.length-1&&selCards.length>1?'top':''}" aria-hidden="true">${selPos+1}</span>`:hasCmb?`<span class="scmb" aria-hidden="true">×${svCnt}</span>`:'',svAttr=sv&&svCnt>=2?` data-sv="${esc(sv)}"`:'',ariaLbl=isSel?`Batalkan ${lbl} (urutan ${selPos+1}${selPos===0&&selCards.length>1?', bawah':selPos===selCards.length-1&&selCards.length>1?', atas':''})`:(selActive?`Tumpuk ${lbl} di atas`:hasCmb?`Mainkan ${lbl} (bisa tumpuk ${svCnt} kartu)`:`Mainkan ${lbl}`);return card(c,'',cCls,`data-i="${i}"${svAttr} title="${lbl}" ${k?`style="margin-left:${mg}px"`:''}${can(i)?` role="button" tabindex="0" aria-label="${ariaLbl}"${hrOn?` aria-pressed="${isSel}"`:''} onclick="A.tap(${i},event)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();A.tap(${i},event)}"`:''}`,sd,S.mode,badgeHtml)}).join('')}</div><button type="button" class="hand-ind left" hidden aria-label="Geser kiri ke kartu pasangan"></button><button type="button" class="hand-ind right" hidden aria-label="Geser kanan ke kartu pasangan"></button></div><div class="hs" role="scrollbar" aria-label="Geser kartu tangan" aria-orientation="horizontal" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0"><i></i></div>`;
  const ovHtml=`${showColPick?`<div class="ov" role="dialog" aria-modal="true"><div>${colWheel}<div class="ov-tcd" data-tcd></div><b>${isRoulPick?'Wild Color Roulette · Pilih warna':S.needCol?'Pilih warna pembuka':'Pilih warna'}${flip?` (${sd==='D'?'Dark Side':'Light Side'})`:''}</b>${isRoulPick?'<p class="mut" style="font-size:13px;margin:6px 0 0">Kamu akan terus mengambil kartu sampai mendapat warna pilihanmu (kartu Wild tidak dihitung).</p>':''}<div class="cp">${pickCols.map(c=>`<button data-c="${c}" style="background:var(--${c})" onclick="A.col('${c}')">${COL[c]}</button>`).join('')}</div>${S.needCol||isRoulPick?'':'<p><button onclick="A.cancel()">Batal</button></p>'}</div></div>`:''}${swapPick!==null?`<div class="ov" role="dialog" aria-modal="true"><div>${swapIco}<div class="ov-tcd" data-tcd></div><b>${swapMeta.t}</b><p class="mut" style="font-size:13px;margin:6px 0 0">${swapMeta.d}</p><div class="tlist">${swapTargets.map(q=>`<button class="tbtn" onclick="A.swapWith('${q.id}')"><span>${avatar({id:q.id,name:q.name,color:colOf(q)},30)}<b>${esc(q.name)}</b></span><small class="mut">${q.hand.length} kartu</small></button>`).join('')}</div><p><button onclick="A.cancel()">Batal</button></p></div></div>`:''}${S.status==='finished'?`<div class="ov" id="finov"${finHold?' style="display:none"':''}><div>${finBan}<h2 style="margin:0 0 6px">${me.w?'Permainan selesai':scored?(me.rank===1?(roundChamp?(express?'Juara Card+ Express!':'Juara Card+ Flip!'):'Menang Ronde '+S.round+'!'):'Ronde '+S.round+' selesai'):me.rank===1?'Kamu juara 1!':me.elim?'Kamu tereliminasi!':me.l?'Kamu kalah':'Kamu peringkat #'+me.rank}</h2><p class="mut" style="margin:0 0 8px">${esc(S.log||'')}</p>${finBadgesHtml}<ol class="rk">${S.players.filter(x=>!x.w&&x.rank).sort((x,y)=>x.rank-y.rank).map(x=>`<li>${rankBadge(x.rank)}<span>${esc(x.name)}${x.id===pid?' (kamu)':''}</span>${scored?`<em class="mut">${(S.scores&&S.scores[x.id])||0}/${goal}</em>`:x.elim?'<em class="mut">eliminasi</em>':(x.l?'<em class="mut">kalah</em>':'')}</li>`).join('')}</ol><div class="fin-acts">${S.host===pid?`<div class="row" style="justify-content:center;flex-wrap:wrap">${scored&&!roundChamp?`<button class="p" data-sfx="none" onclick="A.nextRound(this)">${ic('play')} Ronde berikutnya</button>`:''}<button class="${scored&&!roundChamp?'':'p'}" onclick="A.again()">${scored&&!roundChamp?(solo?'Atur bot':'Ke lobi'):'Main lagi'}</button><button type="button" class="g" onclick="A.shareResult()">${ic('share-variant')} Bagikan Hasil</button><button onclick="A.leave()">${solo?'Keluar':'Tutup room'}</button></div>`:`<p class="mut" style="font-size:13px;margin:0 0 8px">Menunggu host melanjutkan…</p><div class="row" style="justify-content:center;flex-wrap:wrap"><button type="button" class="g" onclick="A.shareResult()">${ic('share-variant')} Bagikan Hasil</button><button onclick="A.leave()">Keluar</button></div>`}</div></div></div>`:''}`;

  let gmEl=el.querySelector('.gm');
  if(!gmEl||!$('#gseats')||!$('#gme')){
    gameDomCache={};
    el.innerHTML=`<div class="gm"><div class="tbg" id="gtbg" aria-hidden="true"></div><div class="bar" id="gbar"></div><div class="tbl" id="tbl"><div class="felt"></div><div id="gtrk" class="glayer"></div><div class="piles"><div class="ringw" id="gring"></div><div class="pile" id="gdpw"></div><div id="disc" class="d3"></div></div><div id="gseats" class="glayer"></div><div id="gemo" class="glayer"></div></div><div class="me" id="gme"></div></div><div id="gmov"></div>`;
    gmEl=el.querySelector('.gm')
  }
  const gc=gameDomCache;
  const gtbg=$('#gtbg'),gbar=$('#gbar'),tblEl=$('#tbl'),gtrk=$('#gtrk'),gring=$('#gring'),gdpw=$('#gdpw'),discEl=$('#disc'),gseats=$('#gseats'),gemo=$('#gemo'),gme=$('#gme'),gmov=$('#gmov');
  const tbgKey=`${S.mode}|${sd}|${GFX.q}`;
  gtbg.className='tbg '+tblCls;
  if(gc.tbgKey!==tbgKey){gtbg.innerHTML=tableBgHTML(S.mode,sd);gc.tbgKey=tbgKey}
  if(gc.barInner!==barInner){gbar.innerHTML=barInner;gc.barInner=barInner}
  tblEl.className='tbl '+tblCls;
  const nChanged=tblEl.dataset.n!==String(np);
  if(nChanged)tblEl.dataset.n=String(np);
  const dirCss=S.dir===1?'normal':'reverse';
  const trkKey=GFX.act?'1':'0';
  if(gc.trkKey!==trkKey){
    gtrk.innerHTML=GFX.act?`<svg class="trk" viewBox="0 0 100 100" preserveAspectRatio="none"><ellipse class="flow" cx="50" cy="50" rx="${RX}" ry="${RY}" style="animation-direction:${dirCss}"/></svg>`:'';
    gc.trkKey=trkKey
  }else if(GFX.act){const fl=gtrk.querySelector('.flow');if(fl&&fl.style.animationDirection!==dirCss)fl.style.animationDirection=dirCss}
  const ringKey=GFX.act?orbitSvgSrc(S):'';
  gring.hidden=!GFX.act;
  if(gc.ringKey!==ringKey){
    gring.innerHTML=ringKey?`<div class="ringb"><img class="ring" src="${ringKey}" alt="" draggable="false" style="animation-direction:${dirCss};animation-delay:-${((Date.now()/1000)%11).toFixed(2)}s"></div>`:'';
    gc.ringKey=ringKey
  }else if(ringKey){const ri=gring.querySelector('.ring');if(ri&&ri.style.animationDirection!==dirCss)ri.style.animationDirection=dirCss}
  if(gc.drawHtml!==drawHtml){gdpw.innerHTML=drawHtml;gc.drawHtml=drawHtml}
  if(gc.discHtml!==discHtml){discEl.innerHTML=discHtml;gc.discHtml=discHtml}
  const seatsChanged=gc.seatsHtml!==seatsHtml;
  if(seatsChanged){gseats.innerHTML=seatsHtml;gc.seatsHtml=seatsHtml}
  const emoKey=play&&GFX.act?'1':'0';
  if(gc.emoKey!==emoKey){gemo.innerHTML=emoUi;gc.emoKey=emoKey}
  if(gc.meCls!==meCls){gme.className=meCls;gc.meCls=meCls}
  const meChanged=gc.meHtml!==meHtml;
  if(meChanged){gme.innerHTML=meHtml;gc.meHtml=meHtml}
  const ovChanged=gc.ovHtml!==ovHtml;
  if(ovChanged){gmov.innerHTML=ovHtml;gc.ovHtml=ovHtml}

  if(seatsChanged||nChanged||!tblM||tblM.t!==tblEl){
    cancelAnimationFrame(ringRaf);
    placeSeats(ringRot)
  }
  if(meChanged){const h2=$('.hand');if(h2){h2.scrollLeft=hsl;bindHS()}bindScrollFades(gme)}
  if(ovChanged)bindScrollFades(gmov);
  const ta=turnAnim;turnAnim=null;
  if(needAnim&&(ta||seatsChanged||nChanged)&&!swapHoldRing)animRing(ta);
  if(play){updateTurnTimerUI(true);syncChatCdUI()}
}
render();window.__ok=1;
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
    if(!c||!c.apiKey||!c.projectId||String(c.apiKey).startsWith('YOUR_')){
      throw new Error('firebase-config.js belum diisi dengan konfigurasi Firebase yang valid.')
    }
    CFG=c;return CFG
  }catch(e){
    const err=e instanceof Error?e:new Error(String(e));
    err._isCfg=true;
    throw err
  }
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
    }catch(e){
      if(e&&e._isCfg)throw e;
      errs.push(host+': '+(e&&e.message||e))
    }
  }
  throw new Error(errs.join(' | '))
}
async function connect(){
  authErr=null;stat();
  const cfgP=loadFirebaseConfig();
  if(!db){
    try{await loadSDK(cfgP)}catch(e){
      authErr=e&&e._isCfg?'cfg':'sdk';
      sdkErr=e&&e.message||String(e);
      stat();finishSplash(true);return
    }
  }else{
    try{await cfgP}catch(e){authErr='cfg';sdkErr=e&&e.message||String(e);stat();finishSplash(true);return}
  }
  sdkMsg='Memeriksa login…';stat();setSplashProgress(78,'Memeriksa akun…');startAuth()
}
A.retry=connect;startModuleLoading();connect();
