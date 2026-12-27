/* Dockline 4.0 • responsive game controls, route selection and shift guidance */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const F=window.DocklineFreight,Q=window.DocklineQA;
  const euro=n=>'€'+Math.round(n).toLocaleString('en-US');
  const pad=n=>String(n).padStart(2,'0');
  const fmt=n=>n.toLocaleString('en-US');
  const paths={
    floor:'M3 21V8l9-5 9 5v13H3Zm4 0V10h10v11M7 14h10M7 18h10',
    globe:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3q-8 9 0 18 8-9 0-18',
    box:'M3 7l9-5 9 5v10l-9 5-9-5V7Zm0 0 9 5 9-5M12 12v10M8 4.5l9 5',
    truck:'M2 5h12v12H7m-4 0H2V5m12 4h4l4 5v3h-1m-4 0h-3M7 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm14 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
    build:'m14 4 6 6M3 18l10-10 3 3L6 21H3v-3ZM8 6l4-4h5l5 5-3 3',
    manage:'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM18 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
    map:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3V6Zm7-3v15m6-12v15',
    fit:'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
    more:'M4 6h16M4 12h16M4 18h16', chevron:'m9 6 6 6-6 6',
    play:'M6 4v16l13-8Z',pause:'M7 5v14m10-14v14',
    speed:'m3 5 8 7-8 7m10-14 8 7-8 7',
    sound:'M3 9h4l5-4v14l-5-4H3V9Zm13 0q3 3 0 6m3-9q6 6 0 12',
    mute:'M3 9h4l5-4v14l-5-4H3V9Zm13 0 6 6m-6 0 6-6',
    coin:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M16 8a5 5 0 1 0 0 8M6 11h7M6 14h7',
    medal:'M19 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM8 15l-2 7 6-3 6 3-2-7',
    time:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
    route:'M5 8a3 3 0 1 1 0-6 3 3 0 1 1 0 6ZM19 22a3 3 0 1 1 0-6 3 3 0 1 1 0 6ZM5 8v7a4 4 0 0 0 4 4h5M19 16V9a4 4 0 0 0-4-4h-5',
    team:'M15 20v-2a6 6 0 1 0-12 0v2h12ZM13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm4-3a4 4 0 0 1 0 7m1 3q4 1 4 6',
    close:'m6 6 12 12M6 18 18 6',check:'m4 12 5 5L20 6',
    lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
    flag:'M5 21V4q4-3 8 0t7 0v10q-3 3-7 0t-8 0'
  };
  function icon(name){
    return '<svg class="ft-icon" aria-hidden="true" viewBox="0 0 24 24" fill="'+(name==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(name==='pause'?4:1.9)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
  }
  // An illustrated line-haul truck and terminal skyline, drawn in the game's palette.
  function fleetArt(){
    return `<svg class="ft-art" viewBox="0 0 320 118" aria-hidden="true">
     <defs>
      <linearGradient id="ftSky" x2="0" y2="1"><stop stop-color="#203853"/><stop offset="1" stop-color="#668794"/></linearGradient>
      <linearGradient id="ftCab" x2="0" y2="1"><stop stop-color="#ffd36f"/><stop offset="1" stop-color="#ea8023"/></linearGradient>
      <linearGradient id="ftBox"><stop stop-color="#f6f7ed"/><stop offset="1" stop-color="#9fb4be"/></linearGradient>
      <pattern id="ftRib" width="5" height="1" patternUnits="userSpaceOnUse"><path d="M1 0v1" stroke="#30455b" opacity=".14"/></pattern>
     </defs>
     <path fill="url(#ftSky)" d="M0 0H320V118H0Z"/>
     <circle cx="266" cy="36" r="22" fill="#ffdb8d"/>
     <g fill="#365568"><path d="M0 64h12V43h13v17h14V22h9v38h9V40h22v18h39v-7h35v15h51V46h22v15h16V45h13v-7h7v15h15V25h10v29h10V43h23v50H0Z"/></g>
     <g stroke="#203e52" fill="none" stroke-width="2.6"><path d="M6 77 9 26h31l6 51M0 26h74L25 14 0 26M25 14v12m35 0v14M270 79l10-43h15l14 43m-60-43h71l-28-14-43 14m43-14v14m-33 0v12"/></g>
     <path fill="#213844" d="M0 67h49v-7h29v11h190V61h52v57H0Z"/>
     <path fill="#415568" d="M0 85h320v33H0Z"/>
     <path stroke="#b1bab9" stroke-width="2" d="M0 108h25m12 0h31m144 0h45m14 0h49" opacity=".55"/>
     <ellipse cx="153" cy="98" rx="120" ry="7" fill="#101c29" opacity=".64"/>
     <g transform="translate(40 8)">
       <path fill="#121e2b" d="M9 65h211v18H9Z"/>
       <path fill="#668297" d="M11 18 32 9h133l-17 9v51H11Z"/>
       <path fill="url(#ftBox)" d="M11 18h137v51H11z"/>
       <path fill="#fcfcf7" d="M11 18 30 9h136l-18 9Z"/>
       <path fill="url(#ftRib)" d="M11 18h137v51H11Z"/>
       <path fill="#ffab31" d="M11 62h137v5H11Z"/>
       <path fill="#172c40" d="M11 70h139v4H11Z"/>
       <path stroke="#fdf2d1" stroke-dasharray="9 12" stroke-width="2" d="M16 69h130"/>
       <g transform="translate(32 37) skewX(-11)" fill="#22364c">
       <path d="M0 0h12v4H0zm3 6h9v4H3zm3 6h6v4H6Z" fill="#ee902d"/>
       <text x="16" y="14" font-size="16" font-family="Arial,sans-serif" letter-spacing=".5" font-weight="1000">DOCKLINE</text></g>
       <path fill="url(#ftCab)" d="M155 72V25q1-12 13-13h16l10 20 8 27v18h-47Z"/>
       <path fill="#ba5c1e" d="m184 12 19 5 11 15 8 25v20h-27V50l-5-17Z"/>
       <path fill="#ffc154" d="m164 32 12-10h30l9 10Z"/>
       <path fill="#152c42" d="M167 35h17l6 17h-23ZM190 35h24l6 17h-24Z"/>
       <path fill="#55718b" d="M169 36h12l-12 11Zm25 0h16l-12 11Z"/>
       <path fill="#213443" d="M196 58h26v12h-26zM154 72h68v8h-68Z"/>
       <path stroke="#8292a1" d="M198 61h22m-22 4h22m-22 3h22"/>
       <path stroke="#513d32" d="M164 34v34h25M168 56h5"/>
       <path stroke="#fff4c4" stroke-width="4" d="M196 73h7m14 0h6"/>
       <path stroke="#111e2c" stroke-width="5" d="M189 37v11"/>
       ${[28,48,68,124,145,179,210].map(x=>'<circle cx="'+x+'" cy="81" r="10.5" fill="#101926"/><circle cx="'+x+'" cy="81" r="6.5" fill="#95a7ae"/><circle cx="'+x+'" cy="81" r="4" fill="#33485c"/><circle cx="'+x+'" cy="81" r="2" fill="#d0d6d5"/>').join('')}
     </g></svg>`;
  }
  function node(tag,id,html,parent){
    const el=document.createElement(tag);el.id=id;el.innerHTML=html;parent.append(el);return el;
  }
  function set(id,html){const e=$(id);if(e._html!==html){e.innerHTML=html;e._html=html}}
  function text(id,value){const e=$(id);if(e.textContent!==String(value))e.textContent=value}
  const action=(id,label,cls='')=>'<button type="button" class="'+cls+'" data-ft="'+id+'">'+label+'</button>';
  const small=(id,name,label)=>'<button type="button" data-ft="'+id+'" aria-label="'+label+'" title="'+label+'">'+icon(name)+'</button>';
  let selected,priority=false,site=null,mapOpen=false,recap=null,seen=0;
  let pan={x:1800,y:802,zoom:1},drag=null,tm=0;
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  function status(msg){
    text('ftNotify',msg);$('ftNotify').hidden=false;clearTimeout(tm);
    tm=setTimeout(()=>$('ftNotify').hidden=true,4200);
  }
  function fit(){
    $('fit').click();
    const c=Q.cameraState(),s=Q.state();
    if(c.mode==='iso'){
      const scale=clamp(Math.min(c.W/((s.w+s.h)*34),c.H/((s.w+s.h)*19)),.23,1.3);
      if(c.scale>scale+.025)$('minus').click();
      Q.focusAt(s.w/2,s.h/2,scale);
    }
  }
  function stageOf(o){
    if(!o)return 0;
    if(o.shipped>=o.qty)return 5;
    if(o.packedAt!=null||o.packDoneJobs>=o.pickTotalJobs)return 4;
    if(o.pickedAt!=null||o.pickDoneJobs>=o.pickTotalJobs)return 3;
    return 2;
  }
  function buttons(){
    const nav=$('dl348Toolbar');
    const order=[
      ['ftFloor','floor','Warehouse'],['ftMap','globe','World map'],
      ['dl348World','map','Region'],['dl348Receive','truck','Receive'],
      ['dl348Orders','box','Orders'],['dl348Build','build','Build'],
      ['dl348Ops','manage','Manage'],['dl348InsightsButton','more','More']
    ];
    for(const [id,name,label] of order){
      const b=$(id)||node('button',id,'',nav);
      b.type='button';b.title=label;b.classList.add('ft-nav');b.setAttribute('aria-label',label);
      if(id.startsWith('ft'))b.dataset.ft=id;
      b.innerHTML=icon(name)+'<span>'+label+'</span>';nav.append(b);
    }
    $('dl348Guide').title='Guide';
    $('dl348Focus').title='Focus mode';
    nav.append($('dl348Guide'),$('dl348Focus'));
    $('ftMap').setAttribute('aria-pressed',String(mapOpen));
    $('ftFloor').setAttribute('aria-pressed',String(!mapOpen));
  }
  function mount(){
    if(!Q||!F||!$('dl348Toolbar')||$('ftPanel'))return;
    const body=document.body,scene=$('scene'),header=document.querySelector('body>.header');
    body.classList.add('ft-on');
    const controls=node('div','ftTop',`
      <div class="ft-brand"><svg viewBox="0 0 40 40" aria-hidden="true"><path fill="#ffb138" d="m20 1 17 9-17 9L3 10zm-17 13 15 8v17L3 31zm34 0-15 8v17l15-8Z"/><path stroke="#111d2b" stroke-width="3" d="m2 20 9 5m-9 1 9 5M13 5l16 9v8"/></svg>DOCKLINE</div>
      <div id="ftBalance" class="ft-stat">${icon('coin')}<div><small>Balance</small><b id="ftCash"></b></div></div>
      <div id="ftRank" class="ft-stat">${icon('medal')}<div><small>Route medals</small><b id="ftMedals">0</b></div></div>
      <div id="ftClock" class="ft-stat">${icon('time')}<div><small id="ftDay"></small><b id="ftNow"></b></div></div>
      ${action('run','','ft-play')}${action('speed','','ft-speed')}
      ${small('audio','mute','Toggle sound')}${small('settings','manage','Game settings')}`,header);
    header.prepend(controls);
    buttons();
    node('div','ftTools',`<div class="ft-site">${icon('floor')}<b id="ftLocation"></b></div>
      ${small('layers','manage','Floor and traffic tools')}${small('view','map','Switch top and isometric view')}`,scene);
    node('div','ftLens',action('minus','−')+action('plus','+')+small('fit','fit','Fit warehouse')+small('follow','route','Follow moving crew or truck'),scene);
    const panel=node('aside','ftPanel',`
      <div class="ft-heading"><strong>${icon('flag')}<span id="ftTitle">First shipment</span></strong>
       ${small('minimize','chevron','Collapse mission panel')}</div>
      <div id="ftScroll">
       <div id="ftCard">
        ${fleetArt()}
        <div class="ft-inner"><div class="ft-between"><small id="ftMode"></small><span id="ftBadge"></span></div>
        <div class="ft-destination"><h2 id="ftCity"></h2>${small('choose','globe','Select destination')}</div>
        <div id="ftServices">${action('standard','Standard')}${action('priority','Priority')}</div>
        <div id="ftRate"></div>
        </div>
       </div>
       <div id="ftSteps"></div>
       <h3 id="ftTask"></h3><p id="ftHint"></p>
       <div id="ftActions"></div>
       <div id="ftCounts"></div>
       <div id="ftHistory"></div>
      </div>`,document.querySelector('.layout'));
    panel.setAttribute('aria-label','Freight missions');
    node('button','ftShow',icon('flag')+' Missions',document.querySelector('.mapcol')).dataset.ft='restore';
    node('div','ftAtlas',`<div id="ftMapTitle"><small>International freight</small><h2>Route network</h2><p id="ftTotal"></p></div>
      <svg id="ftOcean" aria-label="World freight routes, drag to move" viewBox="0 0 3600 1800">
        <defs><pattern id="ftGraticule" width="150" height="150" patternUnits="userSpaceOnUse"><path d="M150 0H0V150" fill="none" stroke="#58788b" stroke-width="2" opacity=".28"/></pattern></defs>
        <path d="${window.DocklineCoast}" fill="#355461" stroke="#60858d" stroke-width="3" stroke-linejoin="round"/>
        <path d="M0 0H3600V1800H0Z" fill="url(#ftGraticule)"/>
        <g id="ftLines"></g><g id="ftPins"></g>
      </svg>
      <div id="ftZoom">${action('out','−')}${action('in','+')}${small('resetZoom','fit','Fit world')}</div>
      <div id="ftChoose"><div id="ftMapMode"></div><select id="ftDest" aria-label="Freight destination"></select>${action('warehouse','Back to warehouse')}</div>`,scene).hidden=true;
    const config=node('dialog','ftSettings',`
      <div class="ft-heading"><strong>Game settings</strong>${small('dismiss','close','Close settings')}</div>
      <main>
        <h3>Warehouse</h3><div id="ftSite"></div>
        <div class="ft-row">${action('weather','Weather')}${action('effects','Effects')}${action('cinema','Intro')}</div>
        <h3>Company save</h3><p>Automatic saves stay in this browser. Export a copy to move your company to another device.</p>
        <div class="ft-row">${action('export','Export save')}${action('import','Import save')}${action('reset','New game')}</div>
        <h3>How to play</h3><p>Receive a truck, store its cartons and book an order. Your team picks, packs and loads it. Each new destination unlocks another route. Complete priority jobs on time to earn all three medals.</p>
        <p>Space pauses the clock. Drag to pan, scroll or pinch to zoom. Select a worker or carton to follow it. Use Manage to hire staff and Build to expand.</p>
        <p>Distances are estimates. Handling fees are paid at loading. The map shows planned carrier routes. International transit is outside the warehouse simulation.</p>
        ${action('guide','Open warehouse guide')}
      </main>`,body);
    config.setAttribute('aria-label','Game settings');
    config.querySelector('[data-ft=weather]').id='ftWeather';
    config.querySelector('[data-ft=effects]').id='ftFx';
    $('ftSite').append($('siteSelect'));
    $('ftSite').append(document.querySelector('#ftTop [data-ft=audio]').cloneNode(true));
    $('ftSite').lastElementChild.textContent='Audio off';
    $('ftSite').lastElementChild.id='ftSound';
    const langs=$('languageSelect');
    if(langs){
      const choice=langs.cloneNode(true);
      choice.id='ftLang';choice.hidden=false;choice.removeAttribute('style');
      choice.setAttribute('aria-label','Warehouse language');
      choice.onchange=()=>{langs.value=choice.value;langs.dispatchEvent(new Event('change',{bubbles:true}))};
      $('ftSite').append(choice);
    }
    node('div','ftNotify','',body).setAttribute('role','status');$('ftNotify').hidden=true;
    $('ftDest').onchange=e=>choose(e.target.value);
    body.addEventListener('click',click);
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&mapOpen&&!config.open){atlas(false);return}
      if(e.code!=='Space'||e.repeat||e.defaultPrevented||e.target!==body||config.open||!$('dl348Scrim').hidden)return;
      if(document.querySelector('[aria-modal=true]:not([hidden])')?.getClientRects().length)return;
      e.preventDefault();$('run').click();refresh();
    });
    window.addEventListener('dockline:languagechanged',()=>setTimeout(buttons,50));
    scene.addEventListener('click',e=>{if(e.target===$('floor'))body.classList.remove('ft-layers')});
    $('ftAtlas').addEventListener('wheel',zoomMap,{passive:false});
    mapDrag();
    window.addEventListener('resize',()=>{if(mapOpen)drawMap(F.progress(Q.state()))});
    refresh();setInterval(()=>{if(!document.hidden)refresh()},550);
    requestAnimationFrame(()=>{window.dispatchEvent(new Event('resize'));requestAnimationFrame(fit)});
  }
  // Map projection uses the same units as the embedded Natural Earth coastline.
  const point=r=>[(180+r.lon)*10,(90-r.lat)*10];
  function pathTo(r){
    const vector=({lon,lat})=>{
      const a=lon*Math.PI/180,b=lat*Math.PI/180;
      return [Math.cos(b)*Math.cos(a),Math.cos(b)*Math.sin(a),Math.sin(b)];
    };
    const a=vector(F.hub),b=vector(r);
    const pts=[];
    for(let i=0;i<=60;i++){
      const [x,y,z]=a.map((v,j)=>v*(1-i/60)+b[j]*i/60);
      pts.push([1800+1800*Math.atan2(y,x)/Math.PI,900-1800*Math.atan2(z,Math.hypot(x,y))/Math.PI]);
    }
    return 'M'+pts.map(([x,y])=>x.toFixed(1)+' '+y.toFixed(1)).join('L');
  }
  function drawMap(progress){
    const ocean=$('ftOcean'),r=F.route(selected);
    const w=3600/pan.zoom,h=1740/pan.zoom;
    pan.x=clamp(pan.x,w/2,3600-w/2);pan.y=clamp(pan.y,h/2,1800-h/2);
    ocean.setAttribute('viewBox',[pan.x-w/2,pan.y-h/2,w,h].join(' '));
    const k=clamp(Math.max(w/Math.max(1,ocean.clientWidth),h/Math.max(1,ocean.clientHeight)),.28,8);
    const active=progress.active,visited=progress.visited;
    let lines='',pins='',label='';
    for(const a of F.routes){
      const on=a.code===r.code;
      if(on||visited.has(a.code)){
        const d=pathTo(a);
        lines+='<path d="'+d+'" stroke="'+(on?'#ffbb48':'#57cda9')+'" stroke-width="'+(on?2.8:1.6)*k+'" fill="none" '+(on?'class="ft-dash" stroke-dasharray="'+7*k+' '+4*k+'"':'opacity=".7"')+'/>';
      }
    }
    for(const a of [...F.routes.filter(a=>a!==r),F.hub,r]){
      const [x,y]=point(a),on=a===r,home=a===F.hub,locked=a.unlock>visited.size;
      const col=home?'#fff':on?'#ffb638':locked?'#8a9fac':visited.has(a.code)?'#64dfb0':'#f9d79c';
      const attr=home?'':'data-route="'+a.code+'"';
      pins+=`<g transform="translate(${x} ${y}) scale(${k})" ${attr}><title>${a.city}</title>
       <circle r="13" fill="transparent"/><circle r="${on?10:5}" fill="${col}" opacity=".28"/>
       <circle r="${on?5.8:home?4.8:3.7}" stroke="#0d273a" stroke-width="1.5" fill="${col}"/></g>`;
      if(on||home){
        const left=on&&x>3000,above=home;
        label+=`<g pointer-events="none" transform="translate(${x} ${y}) scale(${k})"><text x="${left?-6:6}" y="${above?-13:21}" text-anchor="${left?'end':'start'}" style="fill:${col};paint-order:stroke;stroke:#0b2232;stroke-width:4px;font:700 13px system-ui">${a.city}</text></g>`;
      }
    }
    set('ftPins',pins+label);set('ftLines',lines);
    text('ftTotal',visited.size+' / '+F.routes.length+' destinations served');
    set('ftMapMode',r.mode+' freight &nbsp; · &nbsp; ≈ '+fmt(r.km)+' km');
    set('ftDest',F.routes.map(a=>'<option value="'+a.code+'">'+a.city+(visited.has(a.code)?' ✓':a.unlock>visited.size?' · '+a.unlock+' cities required':' · '+a.qty+' units')+'</option>').join(''));
    $('ftDest').value=selected;$('ftDest').disabled=!!active;
  }
  function frameRoute(){
    const a=point(F.hub),b=point(F.route(selected));
    pan={x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,zoom:Math.min(10,1600/(Math.abs(a[0]-b[0])+10),740/(Math.abs(a[1]-b[1])+10))};
    pan.zoom=Math.max(1,pan.zoom);drawMap(F.progress(Q.state()));
  }
  function scaleMap(f){
    pan.zoom=clamp(pan.zoom*f,1,18);drawMap(F.progress(Q.state()));
  }
  function zoomMap(e){
    if(e.target.closest('#ftChoose'))return;
    e.preventDefault();scaleMap(e.deltaY>0?.83:1.2);
  }
  function mapDrag(){
    const el=$('ftOcean');
    el.onpointerdown=e=>{
      if(!e.isPrimary)return;
      drag={x:e.clientX,y:e.clientY,ox:pan.x,oy:pan.y,code:e.target.closest('[data-route]')?.dataset.route};
      el.setPointerCapture(e.pointerId);
    };
    el.onpointermove=e=>{
      if(!drag||!e.isPrimary)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(Math.hypot(dx,dy)<6&&!drag.moved)return;
      drag.moved=true;
      const k=Math.max(3600/el.clientWidth,1740/el.clientHeight)/pan.zoom;
      pan.x=drag.ox-dx*k;pan.y=drag.oy-dy*k;drawMap(F.progress(Q.state()));
    };
    el.onpointerup=e=>{
      if(drag&&!drag.moved&&drag.code)choose(drag.code);
      drag=null;
    };
    el.onpointercancel=()=>drag=null;
  }
  function choose(code){
    if(!F.route(code))return;
    if(F.progress(Q.state()).active){status('Finish the current shipment before changing routes.');return}
    selected=code;recap=null;restore();refresh();
    if(mapOpen)frameRoute();
  }
  function atlas(on){
    mapOpen=on;document.body.classList.toggle('ft-atlas',on);
    $('ftAtlas').hidden=!on;
    $('ftMap').setAttribute('aria-pressed',String(on));
    $('ftFloor').setAttribute('aria-pressed',String(!on));
    if(on){restore();pan={x:1800,y:900,zoom:1};drawMap(F.progress(Q.state()))}
    refresh();
  }
  function restore(){
    if(!document.body.classList.contains('ft-mini'))return;
    document.body.classList.remove('ft-mini');resize();
  }
  function resize(){
    requestAnimationFrame(()=>{
      window.dispatchEvent(new Event('resize'));fit();
      if(mapOpen)drawMap(F.progress(Q.state()));
    });
  }
  function click(e){
    const btn=e.target.closest('button');
    if(!btn)return;
    const a=btn.dataset.ft;
    if(!a){
      if(['dl348Build','dl348Receive','dl348Orders','dl348Ops','dl348World'].includes(btn.id)&&mapOpen)atlas(false);
      if(btn.id==='dl348Focus')resize();
      return;
    }
    const s=Q.state(),p=F.progress(s);
    if(Q.operationBusy()&&['run','speed','hire','receive','book','advance','auto','reset','import'].includes(a))return;
    switch(a){
      case 'ftMap': case 'choose':atlas(true);break;
      case 'ftFloor':case 'warehouse':atlas(false);break;
      case 'in':scaleMap(1.48);break;
      case 'out':scaleMap(1/1.48);break;
      case 'resetZoom':pan={x:1800,y:900,zoom:1};drawMap(p);break;
      case 'minimize':document.body.classList.add('ft-mini');resize();break;
      case 'restore':restore();break;
      case 'priority':case 'standard':if(!p.active&&!recap)priority=a==='priority';break;
      case 'settings':$('ftSettings').showModal();break;
      case 'dismiss':$('ftSettings').close();break;
      case 'layers':document.body.classList.toggle('ft-layers');break;
      case 'weather':$('cinWeather').click();break;
      case 'effects':$('cinQuality').click();break;
      case 'cinema':$('ftSettings').close();$('cinReplay').click();break;
      case 'guide':$('ftSettings').close();$('dl348Guide').click();break;
      case 'export':case 'import':case 'reset':$('ftSettings').close();$(a).click();break;
      case 'run':case 'speed':case 'minus':case 'plus':case 'view':$(a).click();break;
      case 'audio':window.DocklineGraphics.setAudio(!window.DocklineGraphics.prefs().audio);break;
      case 'fit':fit();break;
      case 'follow':$('cinFollow').click();break;
      case 'auto':if(!s.autoReceiving)Q.toggleAutoReceiving();break;
      case 'manage':$('dl348Ops').click();document.querySelector('.tabs [data-tab="fleet"]').click();break;
      case 'build':$('dl348Build').click();break;
      case 'inbound':$('dl348Receive').click();break;
      case 'hire':if(s.cash>=950){Q.hire('worker');status('Handler hired for €950. Hourly wages apply.')}break;
      case 'receive':{
        const t=s.trucks.find(t=>!t.extra&&t.day===s.day&&Q.dockFree(t.dock)>=25);
        if(t&&s.cash>=1100){
          Q.acceptTruck(t.id);
          if(s.deliveries.some(d=>d.id===t.id)){
            if(!s.running)$('run').click();
            atlas(false);status('Truck booked. Follow the cartons from receiving to storage.');
          }
        }else status('Check cash and available space at the receiving dock.');
        break;
      }
      case 'book':
        if(Q.bookFreight400(selected,priority)){
          if(!s.running)$('run').click();
          atlas(false);status('Order accepted. Your crew is picking the shipment.');
        }else status('Stock or staffing changed. Review the route requirements.');
        break;
      case 'advance':
        Q.advanceSeconds(60).then(refresh).catch(()=>status('Could not advance the shift. Check operations.'));
        break;
      case 'next':recap=null;priority=false;selected=p.next.code;atlas(true);break;
      case 'other':recap=null;selected=p.next.code;priority=false;break;
      case 'zoomRoute':frameRoute();break;
    }
    refresh();
  }
  const capAction=(name,label,disabled=false)=>'<button class="ft-main" data-ft="'+name+'" '+(disabled?'disabled':'')+'>'+label+icon('chevron')+'</button>';
  function refresh(){
    const s=Q.state(),p=F.progress(s),o=p.active,busy=Q.operationBusy();
    if(site!==s){
      site=s;selected=o?.freight400.route||p.next.code;priority=!!o?.freight400.priority;seen=p.completed.length;recap=null;
      if(mapOpen)drawMap(p);
    }
    if(p.completed.length>seen){
      recap=p.latest;seen=p.completed.length;restore();status('Shipment loaded · '+F.route(recap.freight400.route).city);
      if(mapOpen)drawMap(p);
    }
    if(o){selected=o.freight400.route;priority=o.freight400.priority===true;recap=null}
    if(recap)selected=recap.freight400.route;
    const r=F.route(selected),quote=F.quote(s,selected,priority);
    const incoming=s.boxes.filter(b=>['truck','dock','forkdrop','toScale','atScale','overweight','sorted','assigned','moving'].includes(b.status)&&!b.isPickPackage);
    const scheduled=s.trucks.find(t=>!t.extra&&t.day===s.day&&Q.dockFree(t.dock)>=25);
    const ground=F.stock(s).reduce((n,a)=>n+a[1],0);
    const crew=s.agents.filter(a=>a.kind==='worker').length;
    const first=!p.completed.length,step=recap?5:o?stageOf(o):quote.missing?(incoming.length?1:0):2;
    const running=s.running;
    text('ftCash',euro(s.cash));text('ftMedals',p.medals);
    text('ftNow',pad(Math.floor(s.time/300))+':'+pad(Math.floor(s.time/5)%60));text('ftDay','Day '+pad(s.day));
    const run=document.querySelector('#ftTop [data-ft=run]');
    const play=running?'Pause':'Play';
    if(run.title!==play){run.innerHTML=icon(running?'pause':'play')+'<span>'+play+'</span>';run.title=play;run.setAttribute('aria-label',play)}
    run.disabled=busy;
    const speed=document.querySelector('#ftTop [data-ft=speed]');
    if(speed.textContent!==s.speed+'×')speed.textContent=s.speed+'×';
    speed.title='Change simulation speed';speed.disabled=busy;
    const snd=document.querySelector('#ftTop [data-ft=audio]'),prefs=window.DocklineGraphics.prefs();
    if(snd.getAttribute('aria-pressed')!==String(prefs.audio)){
      snd.innerHTML=icon(prefs.audio?'sound':'mute');snd.setAttribute('aria-pressed',String(prefs.audio));
    }
    document.querySelector('#ftLens [data-ft=follow]').setAttribute('aria-pressed',String(prefs.follow));
    text('ftSound',prefs.audio?'Audio on':'Audio off');
    if($('ftLang'))$('ftLang').value=$('languageSelect').value;
    text('ftWeather','Weather · '+prefs.weather);
    text('ftFx','Effects · '+(prefs.effects?'on':'off'));
    text('ftLocation',($('siteSelect').selectedOptions[0]?.textContent||'HQ')+'  /  L0'+(window.DocklineArchitecture?.activeFloor?.()||1));
    text('ftTitle',recap?'Shipment complete':first?'First shipment':'Freight dispatch');
    text('ftMode','Hamburg  →  '+r.code);
    text('ftBadge',r.mode+' · '+fmt(r.km)+' km');
    text('ftCity',r.city);
    $('ftServices').hidden=!!o||!!recap||quote.locked;
    for(const el of $('ftServices').children)el.setAttribute('aria-pressed',String((el.dataset.ft==='priority')===priority));
    const fee=(recap||o)?.fee??quote.fee;
    set('ftRate',icon('box')+r.qty+' unit'+(r.qty===1?'':'s')+'<span>·</span>'+(Number((recap||o)?.packHours)||quote.packHours)+'h to pack<b>'+euro(fee)+'</b>');
    const labels=['Receive','Store','Pick','Pack','Load'];
    $('ftSteps').hidden=quote.locked;
    set('ftSteps',labels.map((v,i)=>'<div class="'+(step===i?'current':step>i?'done':'')+'"><i>'+(step>i?icon('check'):i+1)+'</i><span>'+v+'</span></div>').join(''));
    let title='',hint='',main='',extra='';
    if(recap){
      const medals=1+Number(p.perfect(recap))+Number(p.perfect(recap)&&recap.freight400.priority===true);
      title='Loaded for '+r.city;
      hint=euro(fee)+' fee before penalties · '+medals+' / 3 medals. '+(p.visited.size===F.routes.length?'All cities served. Try a priority run.':'Next route · '+p.next.city+'.');
      main=capAction('next','Choose next route');
    }else if(o){
      title=['','','Picking the order','Packing the order','Loading the truck'][step];
      const remain=Math.ceil(((step===2?o.pickDeadlineAt:o.packDeadlineAt)-Q.gameTimeAbsolute())/5);
      const done=step===2?o.pickDoneJobs:step===3?o.packDoneJobs:o.shipped;
      hint=(done||0)+' / '+(step===4?o.qty+' units loaded':o.pickTotalJobs+' cartons processed')+' · '+(step===4?'Payment follows loading.':remain>0?Math.floor(remain/60)+'h '+remain%60+'m to the deadline.':'Deadline passed. Finish the order to collect the fee.');
      if(!quote.crew||!quote.stations){
        hint='Restore the missing crew or stations before this order can finish.';
        main=capAction(quote.stations?'manage':'build',quote.stations?'Review crew':'Build stations');
      }
    }else if(quote.locked){
      title='Unlock '+r.city;
      hint='Serve '+r.unlock+' different cities to access this route. You have served '+p.visited.size+'.';
      main=capAction('other','Select '+p.next.city);
    }else if(!quote.stations||!quote.crew){
      title=quote.stations?'Staff your warehouse':'Check your stations';
      hint=quote.stations?'Assign a handler and operators at picking and packing stations.':'Add receiving, weighing, picking, packing and shipping stations.';
      main=capAction(quote.stations?'manage':'build',quote.stations?'Review crew':'Build stations');
    }else if(!quote.missing){
      title='Ready for dispatch';
      hint=quote.lines.map(l=>l.qty+' × '+F.products[l.sku]).join(', ')+'. Pick in '+quote.pickHours+'h, pack in '+quote.packHours+'h. '+(priority?'32% gross premium. Late fees apply.':'The fee includes carrier costs.');
      main=capAction('book','Accept order · '+euro(fee));
    }else if(incoming.length){
      const truck=incoming.filter(b=>b.status==='truck').length;
      title=truck?'Unloading the truck':'Stocking the racks';
      hint=truck+' aboard · '+(incoming.length-truck)+' in receiving. You need '+quote.missing+' more stored unit'+(quote.missing===1?'':'s')+' for '+r.city+'.';
      if(!s.autoReceiving){hint='Enable automatic weighing and storage, or manage incoming cartons manually.';main=capAction('auto','Enable auto receiving')}
    }else{
      title=first?'Book your first truck':'Restock the warehouse';
      hint='Bring in 25 cartons. Your crew will unload, weigh and store them. You need '+quote.missing+' more unit'+(quote.missing===1?'':'s')+'.';
      if(scheduled&&s.cash>=1100)main=capAction('receive','Book truck · €1,100');
      else{
        hint=s.cash<1100?'Booking needs €1,100. Review cash or choose a smaller shipment.':'No regular truck can dock now. Check capacity or request an express truck.';
        main=capAction('inbound','Check receiving');
      }
    }
    if(!main){
      main=running?capAction('advance','Skip 12 game minutes'):capAction('run','Resume shift');
      extra=action('manage','Manage crew')+action('inbound','Receiving');
    }
    if(busy)main=capAction('advance','Advancing shift…',true);
    if(!busy&&!recap&&crew<6&&s.cash>=950&&incoming.length)extra=action('hire',icon('team')+' Hire handler · €950')+action('manage','Crew');
    $('ftScroll').classList.toggle('ft-locked',quote.locked);
    text('ftTask',title);text('ftHint',hint);
    set('ftActions',main+(extra?'<div class="ft-row">'+extra+'</div>':''));
    set('ftCounts','<div>'+icon('box')+'<b>'+fmt(ground)+'</b>In stock</div><div>'+icon('team')+'<b>'+crew+'</b>Handlers</div><div>'+icon('route')+'<b>'+p.visited.size+'/12</b>Cities</div>');
    set('ftHistory',mapOpen?action('zoomRoute',icon('route')+' Focus route'):action('choose',icon('globe')+' Explore routes'));
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
