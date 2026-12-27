/* Dockline 5 • terrain and dispatch chart. Render terrain only when the camera or network changes. */
(() => {
  'use strict';
  const G=window.DocklineExportNetwork,F=window.DocklineFreight;
  const coast=new Path2D(window.DocklineCoast),borders=new Path2D(window.DocklineBorders);
  const highways=new Path2D(window.DocklineHighways),rivers=new Path2D(window.DocklineRivers);
  const relief=new Image();
  const colors={Road:'#ffd06f',Sea:'#56e0f1',Air:'#f3f8ff'};
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const cities=[
    ['London',-.13,51.51],['Paris',2.35,48.86],['Berlin',13.4,52.52],['Madrid',-3.7,40.4],
    ['Rome',12.49,41.9],['Athens',23.73,37.98],['Stockholm',18.07,59.33],['Vienna',16.38,48.2],
    ['Munich',11.58,48.14],['Prague',14.42,50.08],['Brussels',4.35,50.85],['Hannover',9.73,52.37],
    ['Bremen',8.8,53.08],['Dortmund',7.46,51.51],['Cologne',6.96,50.94],['Amsterdam',4.89,52.37],
    ['Poznań',16.93,52.41],['Dresden',13.73,51.05],['Sofia',23.32,42.7],['Belgrade',20.46,44.82],
    ['Budapest',19.04,47.5],['Ankara',32.86,39.93],['Tbilisi',44.79,41.71],['Dubai',55.27,25.2],
    ['Delhi',77.2,28.6],['Bangkok',100.5,13.8],['Beijing',116.4,39.9],['Seoul',126.98,37.57],
    ['Lagos',3.4,6.52],['Cape Town',18.42,-33.92],['Perth',115.86,-31.95],['Toronto',-79.38,43.65],
    ['Miami',-80.2,25.76],['Chicago',-87.63,41.88],['Mexico City',-99.13,19.43],['Buenos Aires',-58.38,-34.6],
    ['Lisbon',-9.14,38.72],['Shanghai',121.47,31.23],['Copenhagen',12.57,55.68]
  ];
  const seas=[['N O R T H   A T L A N T I C',-40,25],['P A C I F I C',-139,-13],['I N D I A N   O C E A N',76,-26],
    ['S O U T H   A T L A N T I C',-14,-33],['N O R T H   S E A',3.6,55.2]];
  const regions=[['NORTH AMERICA',-106,57],['SOUTH AMERICA',-60,-13],['AFRICA',18,12],['ASIA',91,49],['AUSTRALIA',133,-24],['EUROPE',24,63]];
  const plane=new Path2D('M16 0 Q15 -2 9 -2 L4 -2 -5 -13 -8 -13 -4 -2 -11 -1.5 -14 -5 -16 -5 -14 0 -16 5 -14 5 -11 1.5 -4 2 -8 13 -5 13 4 2 9 2 Q15 2 16 0Z');
  const hull=new Path2D('M16 0Q12 -6 5 -6H-13L-15 -4V4L-13 6H5Q12 6 16 0Z');
  function vehicle(c,mode,x,y,angle,mine,scale){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
    c.lineJoin='round';c.lineCap='round';
    const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
    const outline=(p,col)=>{c.fillStyle=col;c.strokeStyle='#071d2b';c.lineWidth=2.1;c.stroke(p);c.fill(p)};
    const stroke=(pts,col,w=1)=>{c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);c.strokeStyle=col;c.lineWidth=w;c.stroke()};
    c.shadowColor='#021523aa';c.shadowBlur=4;c.shadowOffsetY=3;
    if(mode==='Air'){
      stroke([[-8,-7],[-46,-7]],'#d9f4ff72');stroke([[-8,7],[-46,7]],'#d9f4ff72');
      outline(plane,mine?'#ffd35f':'#fafcff');
      c.shadowBlur=c.shadowOffsetY=0;
      box(-12,-1,6,2,'#3570a3');box(9,-1,2,2,'#21445e');box(-7,-12,2,2,'#fb735a');box(-7,10,2,2,'#62dfb5');
    }else if(mode==='Sea'){
      stroke([[4,-6],[-29,-10]],'#b3eeffa6');stroke([[4,6],[-29,10]],'#b3eeffa6');
      stroke([[-15,0],[-36,0]],'#ccf6ff70',3);
      outline(hull,'#bbe4ee');c.shadowBlur=c.shadowOffsetY=0;
      box(-12,-5,19,10,'#132f46');
      for(let i=0;i<4;i++)for(let j=0;j<2;j++)box(-8+i*4,-4.5+j*5,3.4,4,['#fd9243','#3488ac','#df5345','#f8c963'][(i+j*2)%4]);
      box(-12,-5,3,10,'white');box(9,-2,2,4,'#296386');
    }else{
      box(-14,-6,28,12,'#0e2332');c.shadowBlur=c.shadowOffsetY=0;
      box(-13,-4.5,18,9,'#f1ede0');box(-13,2,18,2,'#f8b138');box(6,-5,7,10,'#ffb733');
      box(10,-4,2,8,'#24394a');box(13,-4,1,2,'#fff');box(13,2,1,2,'#fff');
      for(let i=-11;i<5;i+=3)box(i,-4,1,6,'#bbc7ce');
    }
    c.restore();
  }
  function chart(base,overlay,pick,inspect){
    const c=base.getContext('2d'),f=overlay.getContext('2d');
    let w=0,h=0,dpr=1,z=1,cx=9,cy=16,unit=1,open=false,dirty=true;
    let selected='RTM',mode='Road',focus=0,signature='',traffic=[],pins=[],drag=null,ghostTime=0;
    const pointers=new Map();
    const screen=([x,y])=>[(x-cx)*unit+w/2,(cy-y)*unit+h/2];
    const inverse=(x,y)=>[(x-w/2)/unit+cx,(h/2-y)/unit+cy];
    const constrain=()=>{
      z=clamp(z,1,58);unit=z*Math.min(w/348,h/151);
      cx=clamp(cx,-180+Math.min(180,w*.42/unit),180-Math.min(180,w*.42/unit));
      cy=clamp(cy,-90+Math.min(95,h*.35/unit),90-Math.min(75,h*.32/unit));
      dirty=true;
    };
    function size(){
      const W=base.clientWidth,H=base.clientHeight,D=Math.min(2,window.devicePixelRatio||1);
      if(!W||!H)return false;
      if(W!==w||H!==h||D!==dpr){
        w=W;h=H;dpr=D;
        for(const el of [base,overlay]){el.width=Math.round(w*dpr);el.height=Math.round(h*dpr)}
        c.setTransform(dpr,0,0,dpr,0,0);f.setTransform(dpr,0,0,dpr,0,0);constrain();
      }
      return true;
    }
    function route(ctx,lane,col,width,dash=[]){
      ctx.beginPath();lane.points.forEach((p,i)=>{const [x,y]=screen(p);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});
      ctx.lineWidth=width;ctx.strokeStyle=col;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);
    }
    function dot(ctx,x,y,r,color){
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    }
    function ground(s,progress){
      const water=c.createLinearGradient(0,0,w,h);
      water.addColorStop(0,'#132f48');water.addColorStop(.52,'#0d3852');water.addColorStop(1,'#0c2940');
      c.fillStyle=water;c.fillRect(0,0,w,h);
      const [x0,y0]=screen([-180,90]),u=unit/10;
      c.save();c.translate(x0,y0);c.scale(u,u);c.lineJoin='round';c.lineCap='round';
      c.strokeStyle='#47b8cd24';c.lineWidth=11/u;c.stroke(coast);
      c.strokeStyle='#53b0c443';c.lineWidth=4/u;c.stroke(coast);
      c.fillStyle='#386259';c.fill(coast);
      c.save();c.clip(coast);
      if(relief.naturalWidth){
        c.globalAlpha=.78;c.drawImage(relief,0,0,3600,1800);
        c.globalAlpha=.34;c.fillStyle='#14364b';c.fillRect(0,0,3600,1800);c.globalAlpha=1;
      }
      if(z>=2.2){
        c.lineWidth=(z>9?1.6:.8)/u;c.strokeStyle='#266886ae';c.stroke(rivers);
      }
      if(z>=4){
        c.lineWidth=(z>13?1.15:.7)/u;c.strokeStyle='#ffde9d63';c.stroke(highways);
      }
      c.lineWidth=.85/u;c.strokeStyle='#17384f80';c.stroke(borders);
      c.restore();c.lineWidth=.8/u;c.strokeStyle='#b9e8dd75';c.stroke(coast);c.restore();
      const grid=unit>90?1:unit>25?5:unit>7?10:20;
      c.strokeStyle='#d2f7ff10';c.lineWidth=1;c.beginPath();
      for(let a=-180;a<180;a+=grid){
        const [x,y]=screen([a,a]);if(x>0&&x<w){c.moveTo(x,0);c.lineTo(x,h)}
        if(y>0&&y<h){c.moveTo(0,y);c.lineTo(w,y)}
      }
      c.stroke(); c.textAlign='center';
      for(const [name,x,y] of [...seas,...(z<2.8&&w>630?regions:[])]){
        if(name==='N O R T H   S E A'&&z<9)continue;
        c.font='600 '+(w<580?8:11)+'px system-ui';c.fillStyle='#d7edfa76';c.fillText(name,...screen([x,y]));
      }
      const n=G.read(s);
      for(const v of G.fleet)route(c,v.path,colors[v.mode]+'68',1.25,[3,4]);
      for(const j of n.jobs)route(c,G.lane(j.q.code,j.q.mode),'#6bffce',2.1);
      const path=G.lane(selected,mode);
      route(c,path,'#082136aa',4.6);route(c,path,'#ffbf45',2.6,[8,4]);
      const used=[],compact=w<580;
      pins=[];
      function label(city,x,y,kind,side=1){
        const major=kind==='home'||kind==='selected';
        c.font=(major?'700 ':kind==='city'?'500 ':'600 ')+(major?compact?12:14:compact?10:12)+'px system-ui';
        const len=c.measureText(city).width+10;
        const choices=major?[side*24,-side*24,side*43]:[side*17,-side*17];
        for(const dy of choices){
          const X=clamp(x,len/2+3,w-len/2-3),Y=y+dy;
          if(Y<7||Y>h-6||used.some(([a,b,l])=>Math.abs(X-a)<(len+l)/2&&Math.abs(Y-b)<17))continue;
          used.push([X,Y,len]);
          if(major){c.fillStyle=kind==='selected'?'#ffbf45':'#112939';c.beginPath();c.roundRect(X-len/2,Y-10,len,20,5);c.fill()}
          else{c.strokeStyle='#0f2639ce';c.lineWidth=3.5;c.lineJoin='round';c.strokeText(city,X,Y+4)}
          c.fillStyle=kind==='selected'?'#142231':kind==='city'?'#dce7eb':'#fbfcff';c.fillText(city,X,Y+4);
          return;
        }
      }
      for(const a of [F.hub,F.route(selected),...F.routes.filter(a=>a.code!==selected)]){
        const [x,y]=screen([a.lon,a.lat]),home=a===F.hub,on=a.code===selected;
        if(x<0||x>w||y<0||y>h)continue;
        const base=n.depots[a.code],good=progress.visited.has(a.code),locked=a.unlock>progress.visited.size;
        const col=home?'white':on?'#ffc03d':base?.level||good?'#65ecc9':locked?'#afc7d7':'#ffd781';
        if(!home)pins.push({code:a.code,x,y});
        if(on||home)dot(c,x,y,12,on?'#ffc03d50':'#ffffff39');
        dot(c,x,y,on||home?7:4.7,'#10293e');dot(c,x,y,on||home?5:3.1,col);
        if(base){
          c.fillStyle=base.until?'#faca6e':'#8af5d5';c.fillRect(x+6,y-9,10,8);
          c.fillStyle='#103548';c.fillRect(x+9,y-6,4,5);
        }
        if(!compact||z>=1.8||home||on||good||['SYD','HND','JFK','GRU','LAX','NBO'].includes(a.code))
          label(a.city,x,y,home?'home':on?'selected':'hub',home?-1:1);
      }
      if(z>2.9)for(const [name,lon,lat] of cities){
        const [x,y]=screen([lon,lat]);if(x<12||x>w-12||y<14||y>h-15)continue;
        dot(c,x,y,2,'#f7f4df');label(name,x,y,'city');
      }
      dirty=false;
    }
    function paint(){
      if(!open||!size())return;
      const s=window.DocklineQA.state(),n=G.read(s),time=G.now(s);
      if(dirty)ground(s,F.progress(s));
      f.clearRect(0,0,w,h);traffic=[];
      function draw(path,p,mode,id,back,mine){
        const [a,b,angle]=path.locate(p),[x,y]=screen([a,b]);
        if(x< -22||y< -22||x>w+22||y>h+22)return;
        const chosen=focus===id;
        const scale=(w<550?.64:.88)*(mine?1.22:1);
        traffic.push({id,x,y,mine});
        if(mine||chosen){
          dot(f,x,y,18,'#0f2835bb');f.lineWidth=2;f.strokeStyle=chosen?'#ffcd55':'#62f9bd';f.stroke();
        }
        vehicle(f,mode,x,y,angle+(back?Math.PI:0),mine,scale);
      }
      // A clearly labelled traffic preview before the very first shift. Pausing an active run freezes the fleet.
      const clock=time===0&&!s.running?ghostTime:time;
      for(const v of G.fleet){
        const pos=G.rivalPos(v,clock);draw(v.path,pos.p,v.mode,-v.i-1,pos.reverse,false);
      }
      for(const j of n.jobs){
        const q=j.q,path=G.lane(q.code,q.mode),p=G.ratio(j,time);
        if(q.vehicle&&time>=j.arrive)continue;
        if(q.reverse&&q.vehicle&&time<j.sail)draw(path,Math.max(0,1-(j.sail-time)/q.duration),q.mode,j.id,false,true);
        else draw(path,q.reverse?1-p:p,q.mode,j.id,q.reverse,true);
      }
      for(const v of window.DocklineOwnership.vehicles(s)){
        if(v.reverse||time<v.arrive||time>=v.end)continue;
        const mode=window.DocklineOwnership.model(v.model).mode;
        draw(G.lane(v.code,mode),Math.min(1,(v.end-time)/(v.end-v.turn)),mode,1e9+v.id,true,true);
      }
    }
    let last=0,request=0;
    function frame(stamp){
      if(!open)return;
      if(!document.hidden&&stamp-last>42){
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)ghostTime+=Math.min(.2,(stamp-last)/1000);
        last=stamp;paint();
      }
      request=requestAnimationFrame(frame);
    }
    function fit(path){
      if(!size())return;
      if(path){
        const x=path.points.map(p=>p[0]),y=path.points.map(p=>p[1]);
        const dx=Math.max(...x)-Math.min(...x),dy=Math.max(...y)-Math.min(...y);
        cx=(Math.min(...x)+Math.max(...x))/2;cy=(Math.min(...y)+Math.max(...y))/2;
        z=Math.min(w*.72/(dx+.45),h*.58/(dy+.45))/Math.min(w/348,h/151);
      }else{cx=5;cy=6;z=1}
      constrain();paint();
    }
    function zoom(factor,x=w/2,y=h/2){
      const [a,b]=inverse(x,y);
      z*=factor;constrain();
      const [A,B]=inverse(x,y);cx+=a-A;cy+=b-B;constrain();paint();
    }
    function pair(){
      const [a,b]=Array.from(pointers.values());
      return b?Math.hypot(a.x-b.x,a.y-b.y):0;
    }
    overlay.onpointerdown=e=>{
      if(e.button!==0)return;
      overlay.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      drag=pointers.size===1?{x:e.clientX,y:e.clientY,cx,cy}:null;
    };
    overlay.onpointermove=e=>{
      if(!pointers.has(e.pointerId))return;
      const prev=pair();pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(prev>4&&pointers.size===2){
        const [a,b]=Array.from(pointers.values()),r=overlay.getBoundingClientRect();
        zoom(pair()/prev,(a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top);return;
      }
      if(!drag)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(Math.hypot(dx,dy)>6||drag.moved){
        drag.moved=true;cx=drag.cx-dx/unit;cy=drag.cy+dy/unit;constrain();
      }
    };
    overlay.onpointerup=e=>{
      pointers.delete(e.pointerId);
      if(drag&&!drag.moved){
        const b=overlay.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
        const distance=p=>Math.hypot(x-p.x,y-p.y);
        const hit=traffic.filter(p=>distance(p)<15).sort((a,b)=>Number(b.mine)-Number(a.mine)||distance(a)-distance(b))[0];
        const pin=pins.filter(p=>distance(p)<14).sort((a,b)=>distance(a)-distance(b))[0];
        if(hit&&(hit.mine||!pin||distance(hit)<distance(pin)))inspect(hit.id);
        else if(pin)pick(pin.code);
      }
      drag=null;
    };
    overlay.onpointercancel=e=>{pointers.delete(e.pointerId);drag=null};
    overlay.addEventListener('wheel',e=>{
      e.preventDefault();const r=overlay.getBoundingClientRect();
      zoom(e.deltaY>0?.8:1.25,e.clientX-r.left,e.clientY-r.top);
    },{passive:false});
    relief.onload=()=>{dirty=true};
    relief.src=window.DocklineRelief;
    return {fit,zoom,show(on){
      if(on===open)return;
      open=on;cancelAnimationFrame(request);if(on){fit();request=requestAnimationFrame(frame)}
    },update(code,type,tracked){
      selected=code;mode=type;focus=tracked;
      const s=window.DocklineQA.state(),n=G.read(s);
      const key=[code,type,F.progress(s).visited.size,n.next,n.delivered,...Object.entries(n.depots).map(([k,v])=>k+v.level)].join('-');
      if(signature!==key){dirty=true;signature=key}
    }};
  }
  window.DocklineChart=chart;
})();
