(function(){
  var VALID={fan:1,shuffle:1,minimal:1,flip3d:1,domino:1,plus:1,slam:1,adaptive:1,off:1};
  function getPref(k,def){try{var v=localStorage.getItem(k);return v!=null?v:def}catch(e){return def}}
  function buildStage(id,game){
    var isDom=game==='domino';
    if(id==='shuffle')return '<i class="sc r sL">+2</i><i class="sc dom sC"></i><i class="sc b sR">7</i>';
    if(id==='minimal')return '<span class="sp-halo"></span><span class="sp-orb-ring"><i></i><i></i><i></i></span><span class="sp-mcore">+</span>';
    if(id==='flip3d')return '<div class="sp-fcard"><div class="sp-face sp-back">'+(isDom?'6|6':'C+')+'</div><div class="sp-face sp-front"><b>C+</b></div></div>';
    if(id==='domino')return '<div class="sp-drow"><i class="sp-dt c1"></i><i class="sp-dt c2"></i><i class="sp-dt c3"></i><i class="sp-dt c4"></i><i class="sp-dt c5"></i><span class="sp-spark"></span></div>';
    if(id==='plus')return '<span class="sp-pring"></span><span class="sp-pring r2"></span><span class="sp-picon">+</span>';
    if(id==='slam')return '<i class="sc w">W</i><i class="sc r">+4</i><i class="sc dom"></i><i class="sc y">⊘</i>';
    if(id==='adaptive')return isDom
      ?'<i class="sc dom"></i><i class="sc dom"></i><i class="sc dom"></i><span class="sp-abadge">Domino Gaple</span>'
      :'<i class="sc r">+2</i><i class="sc w">W</i><i class="sc b">7</i><span class="sp-abadge">Card+ UNO</span>';
    return '<i class="sc r">+2</i><i class="sc y">7</i><i class="sc dom"></i><i class="sc g">⇄</i><i class="sc b">+4</i>';
  }
  function mountSplash(id,game,msg){
    var sp=document.getElementById('splash');
    if(!sp)return false;
    if(!VALID[id])id='fan';
    if(id==='off'){sp.hidden=true;sp.innerHTML='';return false}
    var isDom=game==='domino';
    var themeCls=id==='adaptive'?(isDom?' sp-dom-theme':' sp-uno-theme'):'';
    var sub=id==='adaptive'?(isDom?'Domino Gaple · 28 Kartu Balak':'Card+ UNO · 5 Mode Seru'):'Card+ Online · UNO & Domino';
    sp.className='sp-'+id+themeCls;
    sp.hidden=false;
    sp.setAttribute('aria-hidden','false');
    sp.innerHTML='<div class="sp-wrap">'
      +'<div class="sp-stage sp-'+id+'">'+buildStage(id,game)+'</div>'
      +'<div class="sp-brand" aria-hidden="true"><span>C</span><span>a</span><span>r</span><span>d</span><span class="pl">+</span></div>'
      +'<div class="sp-sub">'+sub+'</div>'
      +'<div class="sp-msg" id="spMsg">'+(msg||'Menyiapkan Card+…')+'</div>'
      +'<div class="sp-prog" aria-hidden="true"><div class="sp-fill" id="spFill"></div></div>'
      +'</div>';
    return true;
  }
  function hideSplashNow(){
    var sp=document.getElementById('splash');
    if(sp){sp.hidden=true;sp.classList.remove('sp-out');sp.setAttribute('aria-hidden','true')}
  }
  window.__buildSplashStage=buildStage;
  window.__mountSplash=mountSplash;
  window.__splashStart=Date.now();
  var intro=getPref('cardplus_intro','fan');
  if(!VALID[intro])intro='fan';
  var game=getPref('cardplus_game','uno');
  var animOff=false;
  try{var gRaw=localStorage.getItem('uno_gfx');if(gRaw){var gObj=JSON.parse(gRaw);if(gObj&&gObj.anim===false)animOff=true}}catch(e){}
  if(intro!=='off'&&!animOff){
    mountSplash(intro,game,'Menyiapkan Card+…');
    window.__splashActive=true;
    setTimeout(function(){if(window.__splashActive){window.__splashActive=false;hideSplashNow()}},4800);
  }
  var show=function(m){
    hideSplashNow();
    var a=document.getElementById('app');
    if(a&&!window.__ok)a.innerHTML='<p style="padding:20px;color:#c0392b;font:15px system-ui">'+m+'</p>';
  };
  addEventListener('error',function(e){show('Game gagal dimuat: '+(e.message||'skrip tidak bisa diunduh (Firebase SDK terblokir atau tidak ada internet).'))},true);
  setTimeout(function(){show('Game belum termuat. Cek internet, buka file lewat hosting atau server (bukan pratinjau chat), lalu muat ulang tanpa cache (Ctrl+Shift+R).')},22000);
  var noZoom=function(e){e.preventDefault()};
  ['gesturestart','gesturechange','gestureend'].forEach(function(ev){document.addEventListener(ev,noZoom,{passive:false})});
  document.addEventListener('touchstart',function(e){if(e.touches&&e.touches.length>1)e.preventDefault()},{passive:false});
  document.addEventListener('touchmove',function(e){if(e.touches&&e.touches.length>1)e.preventDefault()},{passive:false});
  window.addEventListener('wheel',function(e){if(e.ctrlKey||e.metaKey)e.preventDefault()},{passive:false});
  window.addEventListener('keydown',function(e){if((e.ctrlKey||e.metaKey)&&(e.key==='+'||e.key==='-'||e.key==='='||e.key==='_'||e.key==='0'))e.preventDefault()});
})();
