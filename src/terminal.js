/* Dockline 6.0 • responsive game controls, route selection and shift guidance */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const F=window.DocklineFreight,Q=window.DocklineQA;
  const euro=n=>(n<0?'−':'')+'€'+Math.round(Math.abs(n)).toLocaleString('en-US');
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
  const E=window.DocklineOwnership;
  let vehicle=0,chart,tracking=0,mode='Road',tab='route',express=false,delivered=0,tm=0;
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
      <button data-ft="garage" title="My fleet" aria-label="My fleet">${icon('truck')}<span>My fleet</span></button>
      <div id="ftClock" class="ft-stat">${icon('time')}<div><small id="ftDay"></small><b id="ftNow"></b></div></div>
      ${action('run','','ft-play')}${action('speed','','ft-speed')}
      ${small('audio','mute','Toggle sound')}${small('settings','manage','Game settings')}`,header);
    header.prepend(controls);
    buttons();
    node('div','ftTools',`<button data-ft="locations" class="ft-site" title="Manage warehouses">${icon('floor')}<b id="ftLocation"></b>${icon('chevron')}</button>
      ${small('layers','manage','Floor and traffic tools')}${small('view','map','Switch top and isometric view')}`,scene);
    node('div','ftLens',action('minus','−')+action('plus','+')+small('fit','fit','Fit warehouse')+small('follow','route','Follow moving crew or truck'),scene);
    const panel=node('aside','ftPanel',`
      <div class="ft-heading"><strong>${icon('flag')}<span id="ftTitle">First shipment</span></strong>
       ${small('minimize','chevron','Collapse mission panel')}</div>
      <div id="gfTabs" hidden>${action('gf-route','Route')}<button id="gfFleetTab" data-ft="gf-fleet">Fleet</button>${action('gf-depots','Warehouses')}</div>
      <div id="gfBody" hidden></div>
      <div id="ftScroll">
       <div id="ftCard">
        ${fleetArt()}
        <div class="ft-inner"><div class="ft-between"><small id="ftMode"></small><span id="ftBadge"></span></div>
        <div class="ft-destination"><h2 id="ftCity"></h2>${small('choose','globe','Select destination')}</div>
        <div id="ftServices">${action('standard','Standard')}${action('priority','Priority')}</div>
        <div id="ftRate"></div>
        </div>
       </div>
       <div id="gfOptions" hidden><div id="gfModes"></div>
        <div id="ogLine"><select id="ogCarrier" aria-label="Vehicle for this shipment"></select>${action('garage','My fleet')}</div><div id="gfTime"></div><button id="gfFast" data-ft="gf-file" hidden></button>
        <details id="gfDetails"><summary>Price breakdown</summary><div id="gfBreakdown"></div></details>
       </div>
       <div id="ftSteps"></div>
       <h3 id="ftTask"></h3><p id="ftHint"></p>
       <div id="ftActions"></div>
       <div id="ftCounts"></div>
       <div id="ftHistory"></div>
      </div>`,document.querySelector('.layout'));
    panel.setAttribute('aria-label','Freight missions');
    node('button','ftShow',icon('flag')+' Missions',document.querySelector('.mapcol')).dataset.ft='restore';
    node('div','ftAtlas',`<canvas id="gfTerrain" aria-hidden="true"></canvas>
      <canvas id="ftOcean" aria-label="World fleet. Drag to move, pinch or scroll to zoom, select a city or vehicle."></canvas>
      <div id="ftMapTitle"><small>International freight</small><h2>World fleet</h2><p id="ftTotal"></p></div>
      <div id="gfLegend"><span>Road</span><span>Sea</span><span>Air</span><b id="gfFuel"></b></div>
      <div id="ftZoom">${action('out','−')}${action('in','+')}${small('resetZoom','fit','Fit world')}${small('zoomRoute','route','Focus route')}</div>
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
        <p>The warehouse earns its fee at loading. Track the next leg in World map → Fleet. Delivery settles the remaining income after fuel, terminal and customs costs. Transport uses estimated distances and runs at 24× warehouse time. Choose Warehouses to build a distribution hub and earn premiums on new orders.</p>
        <p>Buy a truck, ship or plane in My fleet. Choose it on a compatible route before accepting the order. Refill and service it between round trips. Tap the warehouse name to enter your other sites. Remote crews can ship stock back to Hamburg.</p>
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
    $('ogCarrier').onchange=e=>{vehicle=Number(e.target.value);refresh()};
    $('ftDest').onchange=e=>choose(e.target.value);
    body.addEventListener('click',click);
    document.addEventListener('keydown',e=>{
      if($('ogGarage')?.open)return;
      if(e.key==='Escape'&&mapOpen&&!config.open){atlas(false);return}
      if(e.code!=='Space'||e.repeat||e.defaultPrevented||e.target!==body||config.open||!$('dl348Scrim').hidden)return;
      if(document.querySelector('[aria-modal=true]:not([hidden])')?.getClientRects().length)return;
      e.preventDefault();$('run').click();refresh();
    });
    window.addEventListener('dockline:languagechanged',()=>setTimeout(buttons,50));
    scene.addEventListener('click',e=>{if(e.target===$('floor'))body.classList.remove('ft-layers')});
    chart=window.DocklineChart($('gfTerrain'),$('ftOcean'),choose,inspect);
    window.addEventListener('resize',()=>{if(mapOpen)drawMap(F.progress(Q.state()))});
    refresh();setInterval(()=>{if(!document.hidden)refresh()},550);
    requestAnimationFrame(()=>{window.dispatchEvent(new Event('resize'));requestAnimationFrame(fit)});
  }
  const G=window.DocklineExportNetwork;
  const labels={Road:'Truck',Sea:'Ship',Air:'Plane'};
  const clock=t=>{const m=Math.ceil(Math.max(0,t)/5);return m<60?m+' min':Math.floor(m/60)+'h '+m%60+'m'};
  const pair=(key,val)=>'<div class="gf-pair"><span>'+key+'</span><b>'+val+'</b></div>';
  const bar=percent=>'<div class="gf-bar"><i style="width:'+clamp(percent,0,100)+'%"></i></div>';
  const mainButton=(key,title)=>'<button data-ft="'+key+'" class="ft-main">'+title+icon('chevron')+'</button>';
  function market(s,o){
    if(o?.line500)return o.line500;
    if(!G.modes(selected).includes(mode))mode=F.route(selected).mode;
    const q=G.quote(s,selected,priority,{mode,express,vehicle});
    if(q)return q;
    vehicle=0;status('That vehicle is unavailable. Showing the contract rate.');
    return G.quote(s,selected,priority,{mode,express});
  }
  function showTab(next){
    tab=next;
    if(!mapOpen)atlas(true);
    restore();refresh();
    $('gfBody').scrollTop=0;$('ftScroll').scrollTop=0;
  }
  function garage(){
    const s=Q.state(),p=F.progress(s);
    window.DocklineGarage.open({code:selected,refresh,
      lock:p.active?'Order already booked':F.quote(s,selected).locked?'Route locked':'',
      assign(v){
        mode=E.model(v.model).mode;vehicle=v.id;recap=null;
        showTab('route');chart.fit(G.lane(selected,mode));
        status(E.model(v.model).name+' #'+v.id+' selected. Accept the order to reserve it.');
      }
    });
  }
  function enter(id){
    if(Q.operationBusy())return;
    if(!Q.switchSite(id)){status('Finish your current action before changing warehouses.');return}
    tab='route';atlas(false);restore();refresh();resize();$('ftScroll').scrollTop=0;
    status('Managing '+(Q.state().overseas600?F.route(Q.state().overseas600).city:'Hamburg')+' warehouse');
  }
  function inspect(id){
    if(id>=1e9){garage();return}
    tracking=id;showTab('fleet');
  }
  function target(){
    if(tab==='fleet'&&tracking<0)return G.fleet[-tracking-1]?.path;
    const j=tab==='fleet'&&G.read(Q.state()).jobs.find(j=>j.id===tracking);
    return j?G.lane(j.q.code,j.q.mode):G.lane(selected,mode);
  }
  function drawMap(progress){
    const s=Q.state(),n=G.read(s),preview=!s.running&&G.now(s)===0;
    chart.update(selected,mode,tab==='fleet'?tracking:0);
    text('ftTotal',(preview?'Traffic preview':Q.operationBusy()?'Advancing':s.running?'In motion':'Paused')+'  ·  '+n.jobs.length+' in transit');
    text('gfFuel','€'+G.fuel(s).toFixed(2)+'/L');
    text('ftMapMode',s.overseas600?'Return route':progress.visited.size+' / '+F.routes.length+' cities');
    set('ftDest',s.overseas600?'<option value="'+s.overseas600+'">'+F.route(s.overseas600).city+' → Hamburg</option>':F.routes.map(a=>'<option value="'+a.code+'">'+a.city+(progress.visited.has(a.code)?' ✓':a.unlock>progress.visited.size?' · '+a.unlock+(a.unlock===1?' city required':' cities required'):' · '+a.qty+(a.qty===1?' unit':' units'))+'</option>').join(''));
    $('ftDest').value=selected;$('ftDest').disabled=!!progress.active||!!s.overseas600;
    text('gfFleetTab','Fleet'+(n.jobs.length?' ('+n.jobs.length+')':''));
    for(const b of $('gfTabs').children)b.setAttribute('aria-pressed',String(b.dataset.ft==='gf-'+tab));
    $('gfTabs').hidden=false;
    $('ftScroll').hidden=tab!=='route';$('gfBody').hidden=tab==='route';
    if(tab==='fleet'){
      text('ftTitle','Live fleet');
      const t=G.now(s),op=G.board(s);
      let h='<div class="gf-totals"><div><small>Delivered</small><b>'+fmt(n.delivered)+'</b></div><div><small>Transport net</small><b>'+euro(n.margin)+'</b></div></div>';
      h+=pair('Rival times beaten',n.won+' / '+n.delivered);
      h+=mainButton('garage','My fleet · '+E.vehicles(s).length+' owned');
      if(tracking<0){
        const v=G.fleet[-tracking-1],who=op[v.rival],pos=G.rivalPos(v,t);
        h+='<div class="gf-box"><small>Competitor · '+labels[v.mode]+'</small><h3>'+who.name+'</h3>'+
          (pos.reverse?F.route(v.code).city+' → Hamburg':'Hamburg → '+F.route(v.code).city)+
          pair('Distance',fmt(v.path.km)+' km')+pair('Rate index',who.index+'%')+action('zoomRoute','Focus on route')+'</div>';
      }
      h+='<h3>Your consignments</h3>';
      if(!n.jobs.length)h+='<p>Loaded export orders appear here. Tap a vehicle to inspect it or choose a route to dispatch your own cargo.</p>'+action('gf-route','Plan a shipment');
      for(const j of [...n.jobs].sort((a,b)=>Number(b.id===tracking)-Number(a.id===tracking))){
        const q=j.q,percent=G.ratio(j,t)*100;
        h+='<div class="gf-box '+(tracking===j.id?'gf-selected':'')+'"><small>DL '+pad(j.id)+' · '+labels[q.mode]+' · '+q.qty+' units</small><h3>'+(q.reverse?F.route(q.code).city+' → Hamburg':F.route(q.code).city)+'</h3>'+
          (q.vehicle?pair('Vehicle',E.model(q.model).name+' #'+q.vehicle):'')+
          pair(G.stage(j,t),Math.round(percent)+'%')+bar(percent)+(j.blocked?action('gf-enter-'+E.destination(j),'Open receiving floor'):pair('Time left',clock((j.finish??j.clear)-t)))+
          pair('Net on delivery',euro(q.payout))+
          pair('Beat '+op[q.competitor].name,t<=j.deadline?clock(j.deadline-t):'Expired')+
          (t<=j.deadline?pair('Time bonus','+'+euro(q.prize)):'')+
          (q.queue?pair(G.ports[q.code]||'Terminal',q.queue+' ahead at booking'):'')+
          (q.customs?pair('Customs',q.express?'Pre-filed':'Standard'):'')+
          action('gf-track-'+j.id,'Focus vehicle')+'</div>';
      }
      if(n.jobs.length||Object.values(n.depots).some(d=>d.until))h+=advanceButton();
      h+='<h3>Competing carriers</h3><p>Rates influence export offers. Rival arrivals also add pressure at ports.</p>';
      for(const [i,r] of op.entries())h+='<button class="gf-rival" data-ft="gf-rival-'+i+'"><span>'+r.name+'<small>'+fmt(r.trips)+' legs · '+r.wins+' regional wins</small></span><b>'+r.index+'%</b></button>';
      if(n.recent.length){
        h+='<h3>Recent deliveries</h3>';
        for(const v of n.recent)h+=pair(F.route(v.code).city+(v.reverse?' → HAM':'')+' · '+v.mode+(v.award?' ★':''),euro(v.payout));
      }
      set('gfBody',h);
    }else if(tab==='depots'){
      text('ftTitle','Destination warehouses');
      const r=F.route(selected),d=n.depots[selected],cost=G.buildCost(d),lock=!d?.level&&r.unlock>progress.visited.size;
      let h='<small>International network</small><h2>'+r.city+'</h2>';
      h+='<div class="gf-building">'+depotArt(d?.level||0,d?.until)+'</div>';
      if(d?.level)h+=pair('Warehouse level',d.level+' / 2')+pair('Inbound buffer',d.units+' / '+G.capacity(d)+' units')+bar(100*d.units/G.capacity(d))+pair('Units distributed',d.handled);
      if(d?.level){
        const id=E.codeId(selected),floor=Q.siteState(id);
        if(floor)h+=pair('On hand',F.stock(floor).reduce((sum,l)=>sum+l[1],0)+' units')+
          pair('Staff & equipment',floor.agents.length+' active')+mainButton('gf-enter-'+id,'Enter '+r.city+' warehouse');
      }
      if(lock)h+='<p>Serve '+r.unlock+' cities to open construction here.</p>'+action('other','Select an open city');
      else if(d?.until)h+='<h3>'+(d.level?'Expansion':'Construction')+' underway</h3>'+bar(100*(G.now(s)-d.since)/(d.until-d.since))+pair('Time to opening',clock(d.until-G.now(s)))+advanceButton();
      else if(d?.level!==2){
        const more=d?.level===1;
        h+='<h3>'+(more?'Expand to 100 inbound units':'Open a staffed warehouse')+'</h3><p>Earn '+(more?'€184':'€92')+' extra per unit on new bookings. Cut port waits by up to '+(more?'5':'3')+' game minutes. '+(more?'Unlock a larger building footprint and a third floor.':'Includes two handlers, a picker and a packer on hourly pay. Receive up to 35 units at once and ship stock back to Hamburg.')+'</p>'+
        pair('Building time',clock(more?180:90))+
        (s.cash<cost?'<p>You need '+euro(cost-s.cash)+' more to build here.</p>':window.DocklineFinance?.canInvest?.()===false?'<p>New construction is suspended during receivership.</p>':mainButton('gf-build-'+cost,(more?'Expand':'Build')+' · '+euro(cost)));
      }else h+='<p>Fully expanded. Each new booking earns €184 extra per unit and benefits from reduced port queues.</p>';
      h+='<h3>Network locations</h3>';
      if(!Object.keys(n.depots).length)h+='<p>Choose an unlocked city on the map. A warehouse stores arrivals before local delivery.</p>';
      h+=action('gf-enter-1','Hamburg · Headquarters','gf-rival');
      for(const [code,lot] of Object.entries(n.depots)){
        if(lot.level&&code!==selected)h+=action('gf-enter-'+E.codeId(code),F.route(code).city+' · Enter level '+lot.level,'gf-rival');
        else if(!lot.level&&!s.overseas600)h+=action('gf-lot-'+code,F.route(code).city+' · Building','gf-rival');
      }
      h+='<h3>Regional construction</h3><p>Buy land and build a warehouse with a playable floor in your home region.</p>'+action('gf-region','Open regional map');
      set('gfBody',h);
    }
  }
  function advanceButton(){
    return '<div class="ft-row">'+action('gf-skip',Q.operationBusy()?'Advancing…':'Advance to event')+action('run',Q.state().running?'Pause':'Play')+'</div>';
  }
  function depotArt(level,building){
    const fill=building?'#b9944a':level?'#55b7a3':'#86a2b9';
    return '<svg viewBox="0 0 300 94" aria-hidden="true"><rect width="300" height="94" fill="#213749"/><path fill="#354d5e" d="M0 64H300V94H0Z"/><path fill="'+fill+'" d="M32 29 94 9l69 20v47H32z"/><path fill="#487184" d="M163 29h105v47H163z"/><path fill="#b9c9ce" d="M94 9h113l61 20H163Z"/><path stroke="#ecfbff" fill="none" stroke-width="2" d="M28 30 94 9l69 20h109"/><path fill="#142535" d="M45 42h46v34H45zm58 0h46v34h-46z"/><path fill="#b8dbec" d="M177 38h74v8h-74Z"/><path stroke="#fab749" stroke-dasharray="17 6" d="M0 85h300"/><path fill="#e1a74e" d="M201 62h21v15h-21zm24 0h21v15h-21zm-12-17h21v15h-21z"/><text x="96" y="33" font-family="Arial" text-anchor="middle" fill="#10212a" font-size="12" font-weight="800">DOCKLINE</text></svg>';
  }
  function routePanel(q,fixed,locked){
    $('gfOptions').hidden=locked;
    if(locked)return;
    const h=G.modes(q.code).map(k=>'<button data-ft="gf-mode-'+k+'" aria-pressed="'+(k===q.mode)+'" '+(fixed?'disabled':'')+'>'+labels[k]+'</button>').join('');
    set('gfModes',h);
    const s=Q.state(),select=$('ogCarrier');
    let options='<option value="0">Contract carrier</option>';
    for(const v of E.vehicles(s)){
      const m=E.model(v.model);
      if(m.mode!==q.mode)continue;
      const error=fixed?'':E.plan(s,v,q).error;
      options+='<option value="'+v.id+'" '+(error?'disabled':'')+'>'+m.name+' #'+v.id+(error?' · '+error:'')+'</option>';
    }
    if(fixed&&q.vehicle&&!E.byId(s,q.vehicle))options+='<option value="'+q.vehicle+'">'+E.model(q.model).name+' #'+q.vehicle+'</option>';
    set('ogCarrier',options);select.disabled=fixed;
    select.value=String(q.vehicle||0);
    const type=q.mode==='Sea'?'Sea via '+G.ports[q.code]:q.mode==='Road'?'Road transport':'Air freight';
    set('gfTime',pair(type,clock(q.delay+q.duration+q.inspection))+
      (q.queue?pair('Port queue · '+q.queue+' ahead',clock(q.delay-(q.reverse&&q.vehicle?q.duration:0))):'')+
      (q.vehicle?pair('Round trip · '+fmt(2*q.km)+' km',q.fuelAfter+'% fuel left')+
        pair('Refueling stops',q.stops)+(q.reverse?pair('Empty positioning',clock(q.duration)):''):'')+
      (q.inspection?pair('Customs · '+(q.express?'Pre-filed':'Standard'),clock(q.inspection)):'')+
      (!fixed?'<div class="gf-race">Beat '+G.board(Q.state())[q.competitor].name+' · +'+euro(q.prize)+'<br>Deliver within '+clock(q.race)+' of booking</div>':''));
    $('gfFast').hidden=fixed||!q.customs;
    $('gfFast').setAttribute('aria-pressed',String(q.express));
    text('gfFast',q.express?'✓ Pre-filed · remove €95':'Pre-file customs · €95');
    set('gfBreakdown','<small>Price at '+(fixed?'booking':'current rates')+'</small>'+
      pair('Local demand',q.demand+'%')+pair(G.board(Q.state())[q.competitor].name,q.index+'%')+
      (q.vehicle?pair('Round-trip crew','−'+euro(q.crew))+'<p>Uses fuel from your tank. Only fuel bought en route is charged here.</p>':'')+
      pair('Fuel · €'+q.litre.toFixed(2)+'/L','−'+euro(q.energy))+pair('Terminal fee','−'+euro(q.dock))+
      (q.customs?pair('Customs fees','−'+euro(q.customs)):'')+
      pair('Freight revenue',euro(q.gross))+(q.bonus?pair('Warehouse premium','+'+euro(q.bonus)):'')+
      pair('At loading',euro(q.handling))+pair('Net at delivery',euro(q.payout))+
      '<p>Transport runs at 24× warehouse time. The estimate excludes picking, packing and local distribution. Quotes lock on acceptance.</p>');
  }
  function globalClick(a,s){
    if(a.startsWith('gf-mode-')){
      if(G.modes(selected).includes(a.slice(8))){mode=a.slice(8);vehicle=0;refresh();chart.fit(G.lane(selected,mode))}
    }else if(a==='gf-file')express=!express;
    else if(a.startsWith('gf-track-')){tracking=Number(a.slice(9));chart.fit(target())}
    else if(a.startsWith('gf-rival-')){tracking=-Number(a.slice(9))-1;chart.fit(target());$('gfBody').scrollTop=0}
    else if(a.startsWith('gf-enter-'))enter(Number(a.slice(9)));
    else if(a.startsWith('gf-lot-')){choose(a.slice(7));$('gfBody').scrollTop=0}
    else if(a==='gf-region'){$('dl348World').click()}
    else if(a==='gf-skip'){
      if(Q.operationBusy())return;
      const n=G.read(s),t=G.now(s);
      const events=[...Object.values(n.depots).map(d=>d.until),...n.jobs.flatMap(j=>[j.blocked?t+60:0,j.sail,j.arrive,j.clear,j.finish])].filter(v=>v>t);
      if(events.length)Q.advanceSeconds(Math.min(1800,Math.ceil(Math.min(...events)-t)+.2)).then(refresh).catch(()=>status('Could not advance this shift.'));
    }else if(a.startsWith('gf-build-')){
      if(!Q.operationBusy()&&G.build(s,selected,Number(a.slice(9)))){
        Q.persist();status('Construction started in '+F.route(selected).city+'.');
        if(!s.running)$('run').click();
      }else status('Check your funds and building status.');
    }else if(a==='gf-follow'){
      tracking=recap?.departed500||0;showTab('fleet');chart.fit(target());
    }else if(['gf-route','gf-fleet','gf-depots'].includes(a))showTab(a.slice(3));
  }
  function choose(code){
    if(!F.route(code))return;
    if(Q.state().overseas600&&code!==Q.state().overseas600){
      if(Q.siteState(E.codeId(code))){enter(E.codeId(code));return}
      status('Return to Hamburg HQ to open another route.');return;
    }
    if(F.progress(Q.state()).active){status('Finish the current shipment before changing routes.');return}
    vehicle=0;selected=code;mode=F.route(code).mode;express=false;recap=null;tracking=0;
    if(tab==='fleet')tab='route';
    restore();refresh();$('ftScroll').scrollTop=0;
    if(mapOpen)chart.fit(G.lane(selected,mode));
  }
  function atlas(on){
    mapOpen=on;document.body.classList.toggle('ft-atlas',on);
    $('ftAtlas').hidden=!on;
    $('ftMap').setAttribute('aria-pressed',String(on));
    $('ftFloor').setAttribute('aria-pressed',String(!on));
    if(on){restore();drawMap(F.progress(Q.state()))}
    else{$('gfTabs').hidden=true;$('gfBody').hidden=true;$('ftScroll').hidden=false;$('gfOptions').hidden=true}
    chart.show(on);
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
    if(a.startsWith('gf-')){globalClick(a,s);refresh();return}
    switch(a){
      case "locations":showTab("depots");break;
      case "garage":garage();break;
      case 'ftMap': case 'choose':showTab('route');break;
      case 'ftFloor':case 'warehouse':atlas(false);break;
      case 'in':chart.zoom(1.48);break;
      case 'out':chart.zoom(1/1.48);break;
      case 'resetZoom':chart.fit();break;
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
        if(Q.bookFreight400(selected,priority,{mode,express,vehicle,expected:Number(btn.dataset.price)})){
          vehicle=0;
          if(!s.running)$('run').click();
          atlas(false);status('Order accepted. Your crew is picking the shipment.');
        }else status('Rates or stock changed. Review the updated quote.');
        break;
      case 'advance':
        Q.advanceSeconds(60).then(refresh).catch(()=>status('Could not advance the shift. Check operations.'));
        break;
      case 'next':priority=false;showTab('route');choose(s.overseas600||p.next.code);break;
      case 'other':priority=false;choose(s.overseas600||p.next.code);break;
      case 'zoomRoute':chart.fit(target());break;
    }
    refresh();
  }
  const capAction=(name,label,disabled=false)=>'<button class="ft-main" data-ft="'+name+'" '+(disabled?'disabled':'')+'>'+label+icon('chevron')+'</button>';
  function refresh(){
    const s=Q.state(),p=F.progress(s),o=p.active,busy=Q.operationBusy();
    if(site!==s){
      vehicle=0;site=s;selected=s.overseas600||o?.freight400.route||p.next.code;priority=!!o?.freight400.priority;seen=p.completed.length;recap=null;
      mode=o?.line500?.mode||F.route(selected).mode;express=!!o?.line500?.express;delivered=G.read(s).delivered;tracking=0;
    }
    const network=G.read(s);
    if(network.delivered>delivered){
      const last=network.recent[0];
      if(last)status('Delivered to '+(last.reverse?'Hamburg':F.route(last.code).city)+' · '+euro(last.payout)+(last.award?' including time bonus':' net'));
      delivered=network.delivered;
    }
    if(p.completed.length>seen){
      recap=p.latest;seen=p.completed.length;restore();status('Shipment loaded · '+(s.overseas600?'Hamburg':F.route(recap.freight400.route).city));
    }
    if(o){selected=o.freight400.route;priority=o.freight400.priority===true;recap=null}
    if(recap)selected=recap.freight400.route;
    const r=F.route(selected),quote=F.quote(s,selected,priority);
    const current=recap||o,deal=market(s,current);
    mode=deal.mode;
    if(mapOpen){drawMap(p);routePanel(deal,!!current,quote.locked)}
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
    if(!mapOpen||tab==='route')text('ftTitle',mapOpen?'Route planner':recap?'Shipment complete':first?'First shipment':'Freight dispatch');
    const dest=s.overseas600?'Hamburg':r.city;
    text('ftMode',s.overseas600?r.code+'  →  HAM':'Hamburg  →  '+r.code);
    text('ftBadge',(deal.vehicle?'#'+deal.vehicle+' ':'')+deal.mode+' · '+fmt(deal.km)+' km');
    text('ftCity',dest);
    $('ftServices').hidden=!!o||!!recap||quote.locked;
    for(const el of $('ftServices').children)el.setAttribute('aria-pressed',String((el.dataset.ft==='priority')===priority));
    const fee=current&&!current.line500?current.fee:deal.total;
    set('ftRate',icon('box')+r.qty+' unit'+(r.qty===1?'':'s')+'<span>·</span>'+(Number((recap||o)?.packHours)||quote.packHours)+'h to pack<b>'+euro(fee)+'</b>');
    const labels=['Receive','Store','Pick','Pack','Load'];
    $('ftSteps').hidden=quote.locked;
    set('ftSteps',labels.map((v,i)=>'<div class="'+(step===i?'current':step>i?'done':'')+'"><i>'+(step>i?icon('check'):i+1)+'</i><span>'+v+'</span></div>').join(''));
    let title='',hint='',main='',extra='';
    if(recap){
      const medals=1+Number(p.perfect(recap))+Number(p.perfect(recap)&&recap.freight400.priority===true);
      title='Loaded for '+dest;
      const live=network.jobs.find(j=>j.id===recap.departed500);
      hint=medals+' / 3 medals · '+euro(recap.fee)+' handling. '+(live?euro(deal.payout)+' at delivery.':recap.line500?'Delivery complete.':'Next route · '+p.next.city+'.');
      main=capAction('next',s.overseas600?'Plan return freight':'Choose next route');
      if(live)extra=action('gf-follow',icon('route')+' Track shipment');
    }else if(o){
      title=['','','Picking the order','Packing the order','Loading the truck'][step];
      const remain=Math.ceil(((step===2?o.pickDeadlineAt:o.packDeadlineAt)-Q.gameTimeAbsolute())/5);
      const done=step===2?o.pickDoneJobs:step===3?o.packDoneJobs:o.shipped;
      hint=(done||0)+' / '+(step===4?o.qty+' units loaded':o.pickTotalJobs+' cartons processed')+' · '+(step===4?'Handling fee on loading.':remain>0?Math.floor(remain/60)+'h '+remain%60+'m to the deadline.':'Deadline passed. Finish the order to collect the fee.');
      if(!quote.crew||!quote.stations){
        hint='Restore the missing crew or stations before this order can finish.';
        main=capAction(quote.stations?'manage':'build',quote.stations?'Review crew':'Build stations');
      }
    }else if(quote.locked){
      title='Unlock '+r.city;
      hint='Serve '+r.unlock+(r.unlock===1?' city':' different cities')+' to access this route. You have served '+p.visited.size+'.';
      main=capAction('other','Select '+p.next.city);
    }else if(!quote.stations||!quote.crew){
      title=quote.stations?'Staff your warehouse':'Check your stations';
      hint=quote.stations?'Assign a handler and operators at picking and packing stations.':'Add receiving, weighing, picking, packing and shipping stations.';
      main=capAction(quote.stations?'manage':'build',quote.stations?'Review crew':'Build stations');
    }else if(!quote.missing){
      title='Ready for dispatch';
      hint=quote.lines.map(l=>l.qty+' × '+F.products[l.sku]).join(', ')+'. Pick in '+quote.pickHours+'h, pack in '+quote.packHours+'h. '+(priority?'Priority handling. Late fees apply.':'Net quote includes delivery.');
      if(deal.payout<0)hint='Delivery costs exceed the freight payment by '+euro(-deal.payout)+'. Compare carriers before booking.';
      main=capAction('book','Accept order · '+euro(fee)).replace('<button','<button data-price="'+fee+'"');
    }else if(incoming.length){
      const truck=incoming.filter(b=>b.status==='truck').length;
      title=truck?'Unloading the truck':'Stocking the racks';
      hint=truck+' aboard · '+(incoming.length-truck)+' in receiving. You need '+quote.missing+' more stored unit'+(quote.missing===1?'':'s')+' for '+dest+'.';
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
    set('ftCounts','<div>'+icon('box')+'<b>'+fmt(ground)+'</b>In stock</div><div>'+icon('team')+'<b>'+crew+'</b>Handlers</div><div>'+icon('route')+'<b>'+E.lots(s).length+'/12</b>Hubs</div>');
    set('ftHistory',mapOpen?action('zoomRoute',icon('route')+' Focus route'):
      (s.overseas600?action('gf-enter-1',icon('floor')+' Hamburg HQ'):action('choose',icon('globe')+' Plan route'))+action('gf-fleet',icon('truck')+' Fleet · '+network.jobs.length));
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
