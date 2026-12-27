/* Dockline • vehicle market and workshop */
(() => {
  'use strict';
  const E=window.DocklineOwnership,Q=window.DocklineQA,G=window.DocklineExportNetwork,F=window.DocklineFreight;
  const money=n=>'€'+Math.round(n).toLocaleString('en-US');
  const number=n=>n.toLocaleString('en-US');
  const labels={Road:'Truck',Sea:'Ship',Air:'Plane'};
  const names={buy:'Buy',fuel:'Refuel',repair:'Service',sell:'Sell'};
  const bar=(label,n)=>`<div class="og-level"><span>${label}</span><meter min="0" max="100" low="35" optimum="90" value="${n}"></meter><b>${n}%</b></div>`;
  const row=(l,r)=>`<div class="gf-pair"><span>${l}</span><b>${r}</b></div>`;
  const button=(act,id,text,disable=false,price=0)=>`<button data-act="${act}" data-key="${id}" data-price="${price}" ${disable?'disabled':''}>${text}</button>`;
  const art=m=>{
    const large=m.price>50000||m.key==='titan',gold=large?'#54dcc9':'#ffb441';
    const wheel=x=>`<circle cx="${x}" cy="68" r="9" fill="#0b1725"/><circle cx="${x}" cy="68" r="5" fill="#b9ccd4"/><circle cx="${x}" cy="68" r="3" fill="#405369"/>`;
    const containers=Array.from({length:large?16:10},(_,i)=>`<g transform="translate(${59+i%6*28} ${42-Math.floor(i/6)*13})"><path d="M0 0h26v11H0z" fill="${[gold,'#e07846','#6c93a2','#f6d292'][i%4]}"/><path stroke="#112740" opacity=".3" stroke-width="2" d="M4 1v9m4 0V1m4 0v9m4 0V1m4 0v9"/></g>`).join('');
    const vehicle={
      Road:`<path fill="#142435" d="M29 56h188v12H29z"/><path fill="#dbe8ed" d="M29 15h133v43H29z"/><path fill="${gold}" d="M29 52h133v6H29zm137 10V17h24q12 0 15 11l10 17v18h-24l-8-4h-13z"/><path fill="#294556" d="M174 25h23l11 18h-34z"/><path stroke="#7899ae" stroke-width="4" d="M207 49h10m-9 5h9"/><path stroke="#f8efca" stroke-width="4" d="M210 59h6"/><path fill="#9db0ba" d="M92 60h31v10H92z"/><text x="54" y="41" font-weight="950" font-style="italic" font-size="16" fill="#17344f">DOCKLINE</text>${[46,65,136,188,...(large?[84,155]:[])].map(wheel).join('')}`,
      Sea:`<path stroke="#a3ccd7" opacity=".5" stroke-width="2" d="M0 72h250M24 78h102m70 1h45M111 83h58"/><path fill="#ecf1e7" d="M24 57V28h30v29zM20 20h36v10H20z"/><path stroke="#acced4" stroke-width="2" d="M39 22V6m-7 6h15"/><path stroke="#294355" stroke-width="5" stroke-dasharray="6 2" d="M23 25h31"/>${containers}<path fill="#152538" d="M13 55h200l9-7h17l-15 25H24z"/><path fill="#d4563a" d="M21 68h206l-3 6H24z"/><text x="94" y="65" font-weight="900" font-size="10" fill="#d7e3ed">DOCKLINE</text>`,
      Air:`<path fill="#8fb2c7" d="M145 42 95 5l-20 1 36 36Z"/><path fill="#edf6fc" d="M15 38h169q19 0 29 8l15 5q14 9-27 11H93Q40 56 15 38Z"/><path fill="${gold}" d="m25 42-14-33h14l32 32zm16 9 170 6-14 5H93z"/><path fill="#2b4a63" d="M192 42h13l10 6h-15z"/><path fill="#adbfcc" d="M105 53h42L84 81H66z"/><path fill="#f3f5e8" d="M108 60h24v10h-24z"/><path stroke="#233f54" stroke-width="4" d="M132 60v10"/><text fill="#11314d" x="85" y="50" font-size="12" font-style="italic" font-weight="950">DOCKLINE</text>${large?'<path fill="#dde7ef" d="M82 69h21v8H82z"/>':''}`
    }[m.mode];
    return `<svg viewBox="0 0 250 88" aria-hidden="true"><circle cx="195" cy="27" r="20" fill="#ffe6aa" opacity=".64"/><path stroke="#c8edff" opacity=".35" d="M0 76h250M22 18h51m96 6h80m-203 7h65"/><g>${vehicle}</g></svg>`;
  };
  let modal,context,shop,pending;
  function mount(){
    modal=document.createElement('dialog');modal.id='ogGarage';modal.setAttribute('aria-label','Fleet management');
    modal.innerHTML=`<div class="og-head"><h2>My fleet</h2><strong id="ogCash"></strong><button data-act="close" aria-label="Close fleet">✕</button></div>
      <div class="og-nav"><button data-act="fleet">My vehicles</button><button data-act="shop">Buy vehicles</button></div>
      <div id="ogNotice" role="status"></div><div id="ogList"></div>`;
    document.body.append(modal);
    modal.addEventListener('click',click);
    modal.addEventListener('close',()=>{pending=null;context.refresh()});
    setInterval(()=>{if(modal.open&&!pending&&!document.hidden)render()},900);
  }
  const el=id=>document.getElementById(id);
  const title=v=>E.model(v.model).name+' #'+v.id;
  function card(s,m,v){
    let h=`<article>${art(m)}<div class="og-specs"><small>${labels[m.mode]} · ${v?E.stateOf(s,v):m.capacity+' units'}</small><h3>${v?title(v):m.name}</h3>`;
    if(v){
      const available=E.idle(s,v),t=G.now(s);
      h+=bar('Tank',v.fuel)+bar('Condition',v.condition)+row('Mileage',number(v.km)+' km')+
        row(v.trips+' trips · operating net',money(v.profit-v.spent));
      if(!available){
        const left=Math.max(v.end,v.service)-t;
        h+=row(v.service>t?'Workshop':v.end>t?F.route(v.code).city:'Loading',left>0?'Ready in '+Math.ceil(left/5)+' min':'Reserved');
        if(left>0)h+=button('wait',v.id,'Advance until ready',Q.operationBusy());
      }else{
        const q=G.quote(s,context.code,false,{mode:m.mode}),error=!q?'No '+labels[m.mode].toLowerCase()+' on this route':E.plan(s,v,q).error;
        const reason=error||context.lock;
        h+=button('assign',v.id,reason||'Use on '+context.code+' route',!!reason);
        h+='<div class="og-controls">';
        for(const kind of ['fuel','repair','sell']){
          const cost=E.price(s,v,kind);
          h+=button(kind,v.id,names[kind]+(cost?' '+money(cost):''),!cost||kind!=='sell'&&s.cash<cost,cost);
        }
        h+='</div>';
      }
    }else{
      h+=row('Cruising speed',m.speed+' km/h')+row('Full tank range',number(m.range)+' km')+
        row('Crew base',money(m.crew))+row('Full tank today',money(Math.ceil(m.tank*G.fuel(s))))+
        button('buy',m.key,'Buy · '+money(m.price),s.cash<m.price||E.vehicles(s).length>=50||window.DocklineFinance?.canInvest?.()===false,m.price);
    }
    return h+'</div></article>';
  }
  function notice(msg){el('ogNotice').textContent=msg}
  function render(){
    const s=Q.state(),vs=E.vehicles(s);
    el('ogCash').textContent=money(s.cash);
    for(const b of modal.querySelectorAll('.og-nav button'))b.setAttribute('aria-pressed',String((b.dataset.act==='shop')===shop));
    const list=el('ogList');
    let html=shop?E.models.map(m=>card(s,m)).join(''):vs.map(v=>card(s,E.model(v.model),v)).join('');
    if(!html)html='<p>Your first vehicle comes with a full tank. Select Buy vehicles to compare all six models.</p>';
    if(list._html!==html){
      const focused=document.activeElement,act=focused?.dataset.act,key=focused?.dataset.key;
      list.innerHTML=html;list._html=html;
      if(act&&key)Array.from(list.querySelectorAll('button')).find(b=>b.dataset.act===act&&b.dataset.key===key)?.focus({preventScroll:true});
    }
  }
  function view(showShop,msg){
    shop=showShop;pending=null;
    notice(msg||(shop?'Vehicles start in Hamburg with a full tank. Choose a compatible route to dispatch them.':'Operating net includes delivery income, crew, refills and service. Vehicles return to Hamburg after each trip.'));
    el('ogList').inert=false;render();el('ogList').scrollTop=0;
  }
  function click(e){
    const b=e.target.closest('button');if(!b)return;
    const {act,key,price}=b.dataset,s=Q.state();
    const id=act==='buy'?key:Number(key),v=E.byId(s,id);
    if(act==='close'){modal.close();return}
    if(act==='fleet'||act==='shop'){view(act==='shop');return}
    if(act==='cancel'){view(shop);return}
    if(act==='confirm'&&pending){
      const p=pending;
      if(!E.transact(s,p.act,p.id,p.price))view(shop,'This offer changed or you have insufficient funds. Check the current price and status.');
      else view(false,p.title+' · '+money(p.price)+' confirmed.'+(p.act==='repair'?' Service takes 12 game minutes.':''));
      return;
    }
    if(Q.operationBusy())return;
    if(act==='assign'&&v){modal.close();context.assign(v);return}
    if(act==='wait'&&v){
      const sec=Math.max(v.service,v.end)-G.now(s);
      if(sec>0)Q.advanceSeconds(Math.min(1800,sec+.2)).then(()=>{notice('Company clock advanced. All active sites and wages moved forward.');render()});
      return;
    }
    if(!names[act])return;
    const label=names[act]+' '+(v?title(v):E.model(key).name);
    pending={act,id,price:Number(price),title:label};
    el('ogList').inert=true;
    el('ogNotice').innerHTML=label+' for '+money(price)+'? '+(act==='repair'?'12 game minutes. ':'')+
      'Balance after transaction '+money(s.cash+(act==='sell'?1:-1)*price)+'.<div>'+button('cancel',0,'Cancel')+button('confirm',0,'Confirm '+names[act].toLowerCase())+'</div>';
    modal.querySelector('[data-act=cancel]').focus();
  }
  window.DocklineGarage={
    open(options){
      if(!modal)mount();
      context=options;
      view(!E.vehicles(Q.state()).length);
      modal.showModal();
    }
  };
})();
