/* Dockline 4.0 • isometric surroundings. Coordinates use the native floor projection.
   Scenery is cached at viewport resolution. It never substitutes for stock or agents. */
(() => {
  'use strict';
  let key='',bitmap;
  const enabled=()=>window.DocklineDecor?.enabled()!==false && window.DocklineVisuals?.enabled?.()!==false;
  function paintDistrict(g,camera,s,p,night) {
    const {w,h}=s, z=camera.scale;
    let seed=984;
    function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
    function face(points,fill){
      g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
      g.closePath();g.fillStyle=fill;g.fill();
    }
    function plane(x,y,a,b,color,height=0){
      face([p(x,y,height),p(x+a,y,height),p(x+a,y+b,height),p(x,y+b,height)],color);
    }
    function line(u,v,color,width=1){
      g.strokeStyle=color;g.lineWidth=Math.max(.55,z*width);
      g.beginPath();g.moveTo(...u);g.lineTo(...v);g.stroke();
    }
    function box(x,y,a,b,l,t,roof,front,side){
      face([p(x,y+b,l),p(x+a,y+b,l),p(x+a,y+b,t),p(x,y+b,t)],front);
      face([p(x+a,y,l),p(x+a,y+b,l),p(x+a,y+b,t),p(x+a,y,t)],side);
      plane(x,y,a,b,roof,t);
    }
    function tree(x,y){
      const size=18+random()*16;
      const [cx,cy]=p(x,y);
      g.fillStyle='#132b3880';g.beginPath();g.ellipse(cx+size*z*.4,cy,size*z*.75,size*z*.34,0,0,7);g.fill();
      line(p(x,y),p(x,y,size*.9),'#53493e',4);
      const dark=random()>.5;
      for(let i=0;i<3;i++){
        const [u,v]=p(x+(i===1?.26:0),y+(i===2?.18:0),size*(.6+i*.24)),r=z*size*(.63-i*.1);
        const grad=g.createRadialGradient(u-r*.35,v-r*.5,.1,u,v,r);
        grad.addColorStop(0,dark?'#80a562':'#8aae86');grad.addColorStop(.58,dark?'#446f55':'#487769');
        grad.addColorStop(1,'#213f3b');g.fillStyle=grad;g.beginPath();g.arc(u,v,r,0,7);g.fill();
      }
    }
    function lamp(x,y){
      const a=p(x,y),b=p(x,y,48),c=p(x+.36,y,48);
      line(a,b,'#233846',3);line(b,c,'#415a66',4);
      line(p(x+.18,y,48),c,night?'#ffe9b2':'#cbd7d6',4);
      if(!night)return;
      const grad=g.createRadialGradient(...a,.1,...a,75*z);
      grad.addColorStop(0,'#ffd68062');grad.addColorStop(1,'#ffb35100');
      g.fillStyle=grad;g.fillRect(a[0]-75*z,a[1]-75*z,150*z,150*z);
      const glow=g.createRadialGradient(...c,0,...c,14*z);
      glow.addColorStop(0,'#fff5cd');glow.addColorStop(.2,'#ffde8c9c');glow.addColorStop(1,'#ffd35100');
      g.fillStyle=glow;g.fillRect(c[0]-14*z,c[1]-14*z,28*z,28*z);
    }
    function container(x,y,level){
      const colors=[['#ffa358','#d56835','#934326'],['#72b0bf','#41859c','#2e5e74'],
        ['#e9d8a4','#c9aa66','#927b4f'],['#a2bfba','#618f89','#466d69'],['#cc7056','#a74e3f','#833835']];
      const t=level*28,[top,front,side]=colors[Math.floor(random()*colors.length)];
      if(!level)plane(x+.25,y+.11,2.95,1.05,'#152c3980');
      box(x,y,2.9,1,t,t+27,top,front,side);
      for(let k=.14;k<2.87;k+=.2){
        line(p(x+k,y+1,t+2),p(x+k,y+1,t+25),'#1a283b55',2);
        line(p(x+k,y,t+27),p(x+k,y+1,t+27),'#263a492c',1.8);
      }
      for(const k of [.1,.45,.55,.9])line(p(x+2.9,y+k,t+2),p(x+2.9,y+k,t+25),'#d0dbd9a8',1.6);
      line(p(x+.1,y+1,t+21),p(x+.59,y+1,t+21),'#f8ebd3',4);
    }
    function building(x,y,a,b,t){
      plane(x+.6,y+.23,a,b,'#10273788');
      box(x,y,a,b,0,t,'#93a6a6','#718489','#455c69');
      plane(x+.12,y+.12,a-.24,b-.24,'#748792',t+.5);
      for(let k=.3;k<a-.2;k+=.22)line(p(x+k,y+.14,t+1),p(x+k,y+b-.16,t+1),'#bccbc94a',1.25);
      for(let k=.2;k<a-.8;k+=1){
        const glass=night&&random()>.46?'#ffda88':'#234358';
        line(p(x+k,y+b,t-14),p(x+k+.84,y+b,t-14),glass,10);
        line(p(x+k,y+b,t-19),p(x+k+.84,y+b,t-19),'#b2c2bf',1.8);
        if(k%3<1)box(x+k,y+b,.9,.09,0,22,'#acb8b7','#344c59','#23303c');
      }
      for(let k=1;k<a-1;k+=2){
        box(x+k,y+.7,.96,.8,t+1,t+10,'#c2cac7','#839499','#5c757f');
        plane(x+k+.12,y+.82,.72,.56,'#405560',t+10.1);
        for(let i=.17;i<.88;i+=.12)line(p(x+k+i,y+.82,t+11),p(x+k+i,y+1.38,t+11),'#a6b0b3',1.5);
      }
    }
    function road(x,y,length,vertical){
      function stripe(dx,dy,a,b,c){if(vertical)plane(x+dy,y+dx,b,a,c);else plane(x+dx,y+dy,a,b,c)}
      stripe(0,0,length,4.7,'#73868a');stripe(0,.27,length,4.16,'#384a55');
      for(const edge of [.46,4.2])stripe(0,edge,length,.05,'#c6c6b3');
      for(let k=0;k<length;k+=1.9)stripe(k,2.3,.99,.065,'#f1d181');
      for(let k=0;k<length;k+=9)stripe(k+1,1.44,2,.055,'#0e203425');
    }
    function car(x,y,c){
      plane(x+.12,y+.08,1.36,.74,'#14283a98');
      box(x,y,1.3,.67,1,9,c,c,'#344654');
      box(x+.23,y+.04,.78,.59,9,16,c,'#263947','#364f60');
      line(p(x+1.3,y+.08,6),p(x+1.3,y+.2,6),'#fff4ca',3);
      line(p(x+1.3,y+.49,6),p(x+1.3,y+.61,6),'#fff4ca',3);
    }
    g.fillStyle='#506d6e';g.fillRect(0,0,camera.W,camera.H);
    plane(-60,-60,140,140,'#4e7265');
    for(let i=0;i<1700;i++)plane(random()*100-32,random()*100-32,.15+random(),.21,'#b1ce8a15');
    plane(-34,-29,w+68,h+58,'#506571');
    plane(-10.6,-10.6,w+21.2,h+21.2,'#72878a');
    plane(-5,-5,w+10,h+10,'#465b68');
    // Four service roads with bridges over the channel.
    for(const y of [-10.2,h+5.5])road(-40,y,w+80,false);
    for(const x of [-10.2,w+5.5])road(x,-40,h+80,true);
    for(const x of [-10.2,w+5.5])for(const y of [-10.2,h+5.5]){
      plane(x+.25,y+.25,4.2,4.2,'#384a55');
      for(let k=.62;k<4.2;k+=.44)for(const d of [-.7,4.7]){
        plane(x+k,y+d,.2,.65,'#d4d7cc');plane(x+d,y+k,.65,.2,'#d4d7cc');
      }
    }
    for(let i=0;i<6;i++)building(-13+i*10,-19,8.85,7.3,42+random()*40);
    for(let i=0;i<3;i++)building(w+12,-6+i*10,8,7.8,58);
    for(let i=0;i<5;i++)building(-8+i*10,h+13,8,6,36);
    // Quay, moorings, ripples and stacked freight containers.
    plane(-54,-40,35,h+84,'#1c5066');
    for(let k=0;k<950;k++)plane(-19-random()*18,-22+random()*(h+40),.05,.3+random()*.9,k%2?'#66bdc135':'#10293848');
    plane(-19,-40,.32,h+80,'#8a9491');
    for(let y=-20;y<h+20;y+=2)box(-19.1,y,.26,.4,0,4,'#e1bc62','#456172','#263847');
    for(let j=0;j<20;j++)for(let i=0;i<2;i++){
      const x=-18.3+i*3.48,y=-10+j*1.72;
      if(j%5===0)continue;
      container(x,y,0);if(random()>.56)container(x,y,1);
    }
    for(let j=0;j<3;j++)for(let i=0;i<7;i++){
      if(i===2||i===5)continue;
      const x=.4+i*3.5,y=h+11+j*1.45;
      container(x,y,0);if(random()>.55)container(x,y,1);
    }
    for(const x of [-5,w]){
      for(const y of [-5,h]){
        plane(x+.2,y+.2,4.6,4.6,'#5d757b');
        for(let k=0;k<4;k++){
          plane(x+.29,y+.41+k*1.12,1.9,.045,'#c3c4ad');
          if(random()>.28)car(x+.6,y+.65+k*1.12,['#e7e1d8','#df8643','#648ca3','#b7c8ce'][k]);
        }
        plane(x+2.5,y+.2,2.25,4.55,'#466955');
        for(let k=0;k<3;k++)tree(x+3.46,y+.89+k*1.4);
      }
    }
    for(const y of [-10.83,h+10.78])for(let x=-9;x<w+10;x+=1.7)tree(x,y);
    for(const x of [-10.84,w+10.8])for(let y=-8;y<h+9;y+=1.65)tree(x,y);
    for(const y of [-5.25,h+5.25])for(let x=0;x<w;x+=5.5)lamp(x,y);
    for(const x of [-5.25,w+5.25])for(let y=1;y<h;y+=5.5)lamp(x,y);
  }
  function backdrop({ctx,camera:c,state:s,proj:p}) {
    if(!enabled()||c.mode!=='iso')return;
    const night=s.time/300<6||s.time/300>=20;
    const k=[c.W,c.H,c.dpr,c.scale,c.ox,c.oy,s.w,s.h,night].join('/');
    if(k!==key){
      bitmap??=document.createElement('canvas');
      const d=Math.min(c.dpr,1.5,2200/c.W,1650/c.H);
      const w=Math.ceil(c.W*d),h=Math.ceil(c.H*d);
      if(bitmap.width!==w||bitmap.height!==h){bitmap.width=w;bitmap.height=h}
      const g=bitmap.getContext('2d',{alpha:false});
      g.setTransform(d,0,0,d,0,0);paintDistrict(g,c,s,p,night);key=k;
    }
    ctx.drawImage(bitmap,0,0,c.W,c.H);
    // Passing road traffic is scenery, independent of the dock job queue.
    const time=window.DocklineGraphics?.effectsOn()?s.time:0;
    for(const [y,sign] of [[-8.95,1],[s.h+8.9,-1]]){
      for(let i=0;i<4;i++){
        const x=sign*((time*1.4+i*18)%72-36)+s.w/2;
        const [u,v]=p(x,y);if(u<-80||v<-50||u>c.W+80||v>c.H+50)continue;
        ctx.save();ctx.translate(u,v);ctx.transform(32*c.scale,16*c.scale,-32*c.scale,16*c.scale,0,0);
        ctx.fillStyle='#152834';ctx.fillRect(-.72,-.34,1.5,.76);
        ctx.fillStyle=i%2?'#e98e47':'#e7dfc9';ctx.fillRect(-.88,-.5,1.5,.74);
        ctx.fillStyle='#364b53';ctx.fillRect(-.6,-.46,.92,.66);
        ctx.fillStyle=i%2?'#ffb25c':'#fffbe8';ctx.fillRect(-.54,-.54,.56,.63);
        ctx.fillStyle='#fff9ab';ctx.fillRect(sign*.74-.14,-.38,.1,.18);
        ctx.restore();
      }
    }
  }
  function surface({ctx:g,camera:c,state:s,proj:p},selection) {
    if(!enabled()||c.mode!=='iso')return;
    const {w,h}=s,k=c.scale;
    g.save();
    // Work in tile units on the real floor. No fake racks, walls or collision objects.
    g.transform(32*k,16*k,-32*k,16*k,c.ox,c.oy);
    const rect=(x,y,a,b,color)=>{g.fillStyle=color;g.fillRect(x,y,a,b)};
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const t=s.grid[y][x];
      if(t==='road'){
        if(s.grid[y-1]?.[x]!=='road')rect(x,y+.04,1,.05,'#ffdc7f');
        if(s.grid[y+1]?.[x]!=='road')rect(x,y+.91,1,.05,'#ffdc7f');
        if(s.grid[y][x-1]!=='road')rect(x+.04,y,.05,1,'#ffdc7f');
        if(s.grid[y][x+1]!=='road')rect(x+.91,y,.05,1,'#ffdc7f');
      }else if(t==='floor'&&s.tool==='inspect'&&!(selection?.[0]===x&&selection?.[1]===y)){
        rect(x,y,1,1,['#e1e3d2c2','#e1e3d7c2','#d5d9cfc2'][(x*73+y*43+x*y)%3]);
        if(x%3===0)rect(x,y,.026,1,'#61747c66');
        if(y%3===0)rect(x,y,1,.026,'#61747c66');
        if(y===1||y===h-2)rect(x,y+.47,.75,.054,'#fff9ce');
        if(x===1||x===w-2)rect(x+.47,y,.054,.75,'#fff9ce');
      }else if(t==='rack')rect(x+.28,y+.06,1.4,.94,'#26354238');
    }
    if(s.tool==='inspect'){
      for(const y of [2.4,h-3.7]){
        for(let x=2;x<w-4;x+=3){
          if(![0,1,2].every(dx=>[0,1,2].every(dy=>s.grid[Math.floor(y)+dy]?.[x+dx]==='floor')))continue;
          g.strokeStyle='#fcf1c7bb';g.lineWidth=.055;g.strokeRect(x+.03,y,2.87,1.4);
          g.fillStyle='#758789';g.font='bold .43px monospace';g.textAlign='center';
          g.fillText((y<3?'A':'B')+String(Math.floor(x/3)+1).padStart(2,'0'),x+1.47,y+.75);
        }
      }
    }
    g.restore();
    // Numbered actual dock thresholds and equipment cast a short floor shadow.
    for(const [x,y] of Object.keys(s.racks).map(a=>a.split(',').map(Number))){
      const [u,v]=p(x+.9,y+.5);
      g.fillStyle='#0c243320';g.beginPath();g.ellipse(u,v,33*k,13*k,.12,0,7);g.fill();
    }
  }
  function labels({ctx:g,camera:c,state:s,proj:p},roof) {
    if(!enabled()||c.mode!=='iso'||roof==='closed'||c.scale>=1.12||s.tool!=='inspect')return;
    const names={inbound:'Receiving',sort:'Weigh',rack:'Storage',pick:'Pick',pack:'Pack',outbound:'Shipping'};
    const bounds=[];
    g.save();g.font='bold 11px system-ui';g.textAlign='center';g.textBaseline='middle';
    for(const type of ['inbound','outbound','rack','sort','pick','pack']){
      const y=s.grid.findIndex(row=>row.includes(type));if(y<0)continue;
      const x=s.grid[y].indexOf(type);
      const [u,v]=p(x+.5,y+.5,type==='rack'?52:20);
      const text=names[type],width=g.measureText(text).width+18;
      if(u<width/2||u>c.W-width/2||v<60||v>c.H-8)continue;
      const cy=v-(type==='rack'?25:35);
      if(bounds.some(([x,y,a])=>Math.abs(u-x)<(width+a)/2+4&&Math.abs(cy-y)<25))continue;
      bounds.push([u,cy,width]);
      g.strokeStyle='#142a36c7';g.lineWidth=1.5;g.beginPath();g.moveTo(u,v);g.lineTo(u,cy);g.stroke();
      g.fillStyle=type==='inbound'?'#ffb747':type==='outbound'?'#68e0b0':'#172a38ed';
      g.beginPath();g.roundRect(u-width/2,cy-10,width,20,5);g.fill();
      g.fillStyle=['inbound','outbound'].includes(type)?'#102235':'#f6f7ef';g.fillText(text,u,cy+.5);
    }
    g.restore();
  }
  window.DocklineCampus={backdrop,surface,labels,enabled};
})();
