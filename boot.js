(function(){
  var VALID={fan:1,shuffle:1,minimal:1,flip3d:1,domino:1,plus:1,slam:1,adaptive:1,off:1};
  var DOM_TH={gaple_indonesia:1,classic_ivory_color:1,royal_dark_neon:1,warm_wood_luxury:1};
  function getPref(k,def){try{var v=localStorage.getItem(k);return v!=null?v:def}catch(e){return def}}
  function getSplashCtx(gameOverride,modeOverride){
    var g=gameOverride||getPref('cardplus_last_played','')||getPref('cardplus_game','uno');
    if(g!=='domino'&&g!=='uno'&&g!=='poker')g='uno';
    var m=modeOverride||getPref('cardplus_last_mode','')||(g==='domino'?'gaple':g==='poker'?'capsa':'classic');
    var dt=getPref('cardplus_domino_theme','gaple_indonesia');
    if(!DOM_TH[dt])dt='gaple_indonesia';
    var pb=getPref('cardplus_poker_back','back_red');
    if(pb!=='back_blue')pb='back_red';
    return {game:g,mode:m,domTheme:dt,pokerBack:pb};
  }
  function getDeck(game,mode,domTheme,pokerBack){
    var dt=DOM_TH[domTheme]?domTheme:'gaple_indonesia';
    if(game==='domino'){
      var d='card_plus_domino_assets/tiles/'+dt+'/svg/';
      var lbl=mode==='team2v2'?'Domino Gaple · 2v2':mode==='quick'?'Domino Gaple · Cepat':'Domino Gaple';
      return {isDom:true,label:lbl,themeCls:'sp-dom-theme',back:d+'domino_back.svg',cards:[d+'domino_0_6.svg',d+'domino_2_5.svg',d+'domino_6_6.svg',d+'domino_4_4.svg',d+'domino_5_6.svg']};
    }
    if(game==='poker'){
      var pk='poker_cards_assets/svg/';
      var pBack=(pokerBack==='back_blue'?'back_blue':'back_red')+'.svg';
      return {isDom:false,label:'Capsa Banting',themeCls:'sp-poker-theme',back:pk+pBack,cards:[pk+'diamonds_3.svg',pk+'clubs_Q.svg',pk+'spades_A.svg',pk+'hearts_K.svg',pk+'spades_2.svg']};
    }
    if(mode==='mercy'){
      var m='uno_no_mercy_assets/svg/';
      return {isDom:false,label:'Card+ No Mercy',themeCls:'sp-mercy-theme',back:m+'back.svg',cards:[m+'red_draw4.svg',m+'yellow_7.svg',m+'wild_draw10.svg',m+'green_discard_all.svg',m+'blue_reverse.svg']};
    }
    if(mode==='flip'){
      var fl='uno_flip_assets/svg/';
      return {isDom:false,label:'Card+ Flip!',themeCls:'sp-flip-theme',back:fl+'dark/dark_purple_skip_everyone.svg',cards:[fl+'light/light_red_flip.svg',fl+'light/light_yellow_draw1.svg',fl+'dark/dark_wild_draw_color.svg',fl+'dark/dark_teal_flip.svg',fl+'dark/dark_pink_draw5.svg']};
    }
    if(mode==='express'){
      var ex='uno_express_assets/svg/';
      return {isDom:false,label:'Card+ Express',themeCls:'sp-uno-theme',back:ex+'back.svg',cards:[ex+'red_draw1.svg',ex+'yellow_5.svg',ex+'wild.svg',ex+'green_reverse.svg',ex+'blue_skip.svg']};
    }
    if(mode==='allwild'){
      var aw='uno_all_wild_assets/svg/';
      return {isDom:false,label:'Card+ All Wild',themeCls:'sp-flip-theme',back:aw+'back.svg',cards:[aw+'wild_skip_two.svg',aw+'wild_forced_swap.svg',aw+'wild_draw4.svg',aw+'wild_targeted_draw2.svg',aw+'wild_reverse.svg']};
    }
    var cl='uno_classic_assets/svg/';
    return {isDom:false,label:'Card+ UNO',themeCls:'sp-uno-theme',back:cl+'back.svg',cards:[cl+'red_draw2.svg',cl+'yellow_7.svg',cl+'wild_draw4.svg',cl+'green_reverse.svg',cl+'blue_skip.svg']};
  }
  function cardEl(src,cls,isDom){
    return '<span class="sc sc-img'+(isDom?' sc-dom':'')+(cls?' '+cls:'')+'"><img src="'+src+'" alt="" draggable="false"></span>';
  }
  function buildStage(id,game,mode,domTheme){
    var ctx=getSplashCtx(game,mode);
    var dk=getDeck(ctx.game,ctx.mode,domTheme||ctx.domTheme,ctx.pokerBack);
    var c=dk.cards,d=dk.isDom;
    if(id==='shuffle')return cardEl(c[0],'sL',d)+cardEl(dk.back,'sC',d)+cardEl(c[4],'sR',d);
    if(id==='minimal')return '<span class="sp-halo"></span><span class="sp-orb-ring"><i class="orb-c'+(d?' sc-dom':'')+'"><img src="'+c[0]+'" alt="" draggable="false"></i><i class="orb-c'+(d?' sc-dom':'')+'"><img src="'+c[2]+'" alt="" draggable="false"></i><i class="orb-c'+(d?' sc-dom':'')+'"><img src="'+c[4]+'" alt="" draggable="false"></i></span><span class="sp-mcore">+</span>';
    if(id==='flip3d')return '<div class="sp-fcard'+(d?' is-dom':'')+'"><div class="sp-face sp-back sp-fimg"><img src="'+dk.back+'" alt="" draggable="false"></div><div class="sp-face sp-front sp-fimg"><img src="'+c[2]+'" alt="" draggable="false"></div></div>';
    if(id==='domino')return '<div class="sp-drow">'+[0,1,2,3,4].map(function(k){return '<span class="sp-dt sp-dt-img'+(d?' sc-dom':'')+' c'+(k+1)+'"><img src="'+c[k]+'" alt="" draggable="false"></span>'}).join('')+'<span class="sp-spark"></span></div>';
    if(id==='plus')return '<span class="sp-pring"></span><span class="sp-pring r2"></span>'+cardEl(c[0],'pL',d)+cardEl(c[4],'pR',d)+'<span class="sp-picon">+</span>';
    if(id==='slam')return cardEl(c[0],'',d)+cardEl(c[1],'',d)+cardEl(c[2],'',d)+cardEl(c[4],'',d);
    if(id==='adaptive')return cardEl(c[0],'',d)+cardEl(c[2],'',d)+cardEl(c[4],'',d)+'<span class="sp-abadge">'+dk.label+'</span>';
    return cardEl(c[0],'',d)+cardEl(c[1],'',d)+cardEl(c[2],'',d)+cardEl(c[3],'',d)+cardEl(c[4],'',d);
  }
  function mountSplash(id,game,msg,mode,domTheme){
    var sp=document.getElementById('splash');
    if(!sp)return false;
    if(!VALID[id])id='fan';
    if(id==='off'){sp.hidden=true;sp.innerHTML='';return false}
    var ctx=getSplashCtx(game,mode);
    var dk=getDeck(ctx.game,ctx.mode,domTheme||ctx.domTheme,ctx.pokerBack);
    var themeCls=id==='adaptive'?(' '+dk.themeCls):(dk.isDom?' sp-dom-soft':ctx.game==='poker'?' sp-poker-soft':'');
    var sub=dk.label+' · Card+ Online';
    sp.className='sp-'+id+themeCls;
    sp.hidden=false;
    sp.setAttribute('aria-hidden','false');
    sp.innerHTML='<div class="sp-wrap">'
      +'<div class="sp-stage sp-'+id+'">'+buildStage(id,ctx.game,ctx.mode,domTheme||ctx.domTheme)+'</div>'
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
  window.__getSplashCtx=getSplashCtx;
  window.__getSplashDeck=getDeck;
  window.__buildSplashStage=buildStage;
  window.__mountSplash=mountSplash;
  window.__splashStart=Date.now();
  var intro=getPref('cardplus_intro','fan');
  if(!VALID[intro])intro='fan';
  var bootCtx=getSplashCtx();
  var animOff=false;
  try{var gRaw=localStorage.getItem('uno_gfx');if(gRaw){var gObj=JSON.parse(gRaw);if(gObj&&gObj.anim===false)animOff=true}}catch(e){}
  if(intro!=='off'&&!animOff){
    mountSplash(intro,bootCtx.game,'Menyiapkan Card+…',bootCtx.mode,bootCtx.domTheme);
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
