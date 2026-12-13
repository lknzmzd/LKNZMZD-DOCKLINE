
/* Dockline v2.0.5 — warehouse decoration renderer.
 * VISUAL ONLY: never mutates simulation data, inventory, traffic, jobs, costs or saves.
 * All decorations derive from real tile positions, with no collision bodies.
 */
(()=>{'use strict';
const KEY='dockline-decor-v192',RACKKEY='dockline-rack-theme-v192';
const rackThemes={gold:{post:'#f4ba34',shelf:'#c58c26',sheen:'#fae087',rail:'#ffdb58',edge:'#f0ba45',top:'#ffe16c',topEdge:'#fff0a7',cross:'#a97426'},steel:{post:'#6aabe0',shelf:'#49799c',sheen:'#a9d3ec',rail:'#b7ddf4',edge:'#649abc',top:'#9bcce5',topEdge:'#e0f3fa',cross:'#52718f'},mint:{post:'#3da892',shelf:'#267b6c',sheen:'#a1efcf',rail:'#9ce5cf',edge:'#51b5a0',top:'#89ddbd',topEdge:'#d3ffe9',cross:'#287869'}};
const rackLabels={en:['Gold racks','Steel racks','Mint racks'],de:['Goldregale','Stahlregale','Mintregale'],pl:['Złote regały','Stalowe regały','Miętowe regały'],az:['Qızılı rəflər','Polad rəflər','Nanə rəflər'],ru:['Золотые стеллажи','Стальные стеллажи','Мятные стеллажи']};
const words={
 en:['✦ Decorations on','✦ Decorations off','Toggle visual warehouse props and detailed interiors'],
 de:['✦ Deko an','✦ Deko aus','Visuelle Lagerdetails und Innenausstattung ein-/ausschalten'],
 pl:['✦ Dekoracje wł.','✦ Dekoracje wył.','Włącz lub wyłącz dekoracje magazynu'],
 az:['✦ Dekor açıq','✦ Dekor bağlı','Anbarın dekorlarını göstər və ya gizlət'],
 ru:['✦ Декор вкл.','✦ Декор выкл.','Показать или скрыть оформление склада']
};
let show=true,theme='gold';
try{show=localStorage.getItem(KEY)!=='off';const stored=localStorage.getItem(RACKKEY);if(stored in rackThemes)theme=stored;}catch(_){ }
const lang=()=>window.DocklineI18n?.getLanguage?.()||'en';
function active(c){return show&&window.DocklineVisuals?.enabled?.()!==false&&c?.camera?.mode==='iso';}
function at(c,x,y,z=0){return c.proj(x,y,z)}
function face(c,points,fill,stroke='#607783',width=.7){
 const g=c.ctx;g.beginPath();points.forEach((p,i)=>{if(i)g.lineTo(p[0],p[1]);else g.moveTo(p[0],p[1])});g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.lineWidth=Math.max(.35,c.camera.scale*width);g.strokeStyle=stroke;g.stroke()}
}
function line(c,x0,y0,z0,x1,y1,z1,color,width=1){const g=c.ctx,[a,b]=[at(c,x0,y0,z0),at(c,x1,y1,z1)];g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineWidth=Math.max(.45,c.camera.scale*width);g.strokeStyle=color;g.stroke()}
function block(c,x,y,w,h,z,height,palette){
 const A=at(c,x,y,z),B=at(c,x+w,y,z),C=at(c,x+w,y+h,z),D=at(c,x,y+h,z);
 const a=at(c,x,y,z+height),b=at(c,x+w,y,z+height),cc=at(c,x+w,y+h,z+height),d=at(c,x,y+h,z+height);
 face(c,[D,C,cc,d],palette[1],palette[3]||'#516773');face(c,[B,C,cc,b],palette[2],palette[3]||'#516773');face(c,[a,b,cc,d],palette[0],palette[3]||'#516773');
}
function disc(c,x,y,z,r,color){const g=c.ctx,p=at(c,x,y,z);g.beginPath();g.ellipse(p[0],p[1],Math.max(1,r*1.9*c.camera.scale),Math.max(1,r*.85*c.camera.scale),0,0,Math.PI*2);g.fillStyle=color;g.fill()}
function label(c,x,y,z,text,color='#34566a',size=6){if(c.camera.scale<.38)return;const g=c.ctx,p=at(c,x,y,z);g.font=`700 ${Math.max(6,size*c.camera.scale)}px system-ui`;g.textAlign='center';g.fillStyle=color;g.fillText(text,p[0],p[1])}
function stripe(c,x,y,fill='#eabe50'){
 face(c,[at(c,x+.06,y+.16,.16),at(c,x+.92,y+.16,.16),at(c,x+.92,y+.26,.16),at(c,x+.06,y+.26,.16)],fill,'#00000000');
 face(c,[at(c,x+.06,y+.71,.16),at(c,x+.92,y+.71,.16),at(c,x+.92,y+.81,.16),at(c,x+.06,y+.81,.16)],fill,'#00000000');
}
function ground(c){if(!active(c))return;
 // Mark only real operational tile types; decorations never claim to be inventory.
 const s=c.state,g=s.grid||[],W=s.w,H=s.h;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const t=g[y]?.[x];
  if(t==='inbound'||t==='outbound'){
    stripe(c,x,y,t==='inbound'?'#f6c958':'#daf2a0');
    for(let n=0;n<4;n++)line(c,x+.12+n*.22,y+.9,.2,x+.26+n*.22,y+.67,.2,'#fdf3ce',.75);
  }
  if(t==='sort'||t==='pick'||t==='pack'||t==='inventory'||t==='tally'){
    line(c,x+.10,y+.06,.2,x+.90,y+.06,.2,'#f6f2d9',1.3);
    line(c,x+.90,y+.06,.2,x+.90,y+.90,.2,'#f6f2d9',1.3);
    line(c,x+.90,y+.90,.2,x+.10,y+.90,.2,'#f6f2d9',1.3);
    line(c,x+.10,y+.90,.2,x+.10,y+.06,.2,'#f6f2d9',1.3);
  }
  if(t==='rack'){
    // Base plate and machine footprint shadow follow actual shelves only.
    face(c,[at(c,x+.04,y+.05,.18),at(c,x+.96,y+.05,.18),at(c,x+.96,y+.96,.18),at(c,x+.04,y+.96,.18)],'#32465321',null);
  }
  if(t==='charge'){
    face(c,[at(c,x+.18,y+.2,.2),at(c,x+.78,y+.2,.2),at(c,x+.78,y+.83,.2),at(c,x+.18,y+.83,.2)],'#e2cb6d','#a68549',.8);
    label(c,x+.48,y+.50,1.5,'⚡','#654824',8);
  }
 }
}
function pallet(c,x,y,z=0,size=.7){
 const dx=(1-size)/2,dy=(1-size)/2;
 const a=x+dx,b=y+dy;
 disc(c,x+.5,y+.5,z,.35,'#182c3540');
 for(let k=0;k<3;k++)block(c,a+k*size/3,b,size/3-.02,size,z,1.9,['#e3b764','#ad7e40','#946438','#89633a']);
 for(const ox of [0,size*.43,size*.85])block(c,a+ox,b+.05,size*.10,size*.9,z+2.3,1.0,['#e9c788','#c89456','#ad7a3b','#916a40']);
}
function extinguisher(c,x,y){
 disc(c,x,y,0,.11,'#2e48534d');block(c,x-.12,y-.09,.19,.19,0,10,['#fa5044','#bc2828','#8f1826','#8b2932']);
 line(c,x-.06,y,10,x+.07,y,12.2,'#f5f6f1',1.2);
 label(c,x,y,15,'FIRE','#fa6961',6);
}
function bollard(c,x,y){disc(c,x,y,0,.22,'#0f293b55');block(c,x-.08,y-.08,.16,.16,0,12,['#f5d767','#e7b52f','#bc901e','#75612d']);line(c,x-.08,y+.09,6,x+.08,y+.09,6,'#1b323d',1.6)}
function stationFurniture(c,x,y,t){
 const kind=t==='sort'?'scale':t==='pack'?'wrap':t==='pick'?'pick':t==='tally'?'audit':t==='inventory'?'counter':t==='forkdrop'?'fork':null;
 if(!kind)return;
 // A small equipment silhouette is drawn within the station tile; collision still uses game state.
 if(kind==='scale'){
  block(c,x+.19,y+.17,.6,.56,6,7,['#f3f6e4','#639dab','#467b8a','#3d6874']);
  block(c,x+.34,y+.2,.30,.18,14,4,['#67d2b9','#2a8d93','#24687f','#24687f']);
  label(c,x+.5,y+.36,21,'KG','#fff9e8',8);
 }else if(kind==='wrap'){
  block(c,x+.18,y+.19,.60,.60,7,6,['#e4ddba','#b78f58','#927045','#80623d']);
  for(const v of [0,1])line(c,x+.26+v*.42,y+.23,15,x+.26+v*.42,y+.78,15,'#637f86',2.5);
  for(const v of [0,1])line(c,x+.26,y+.23+v*.50,24,x+.68,y+.23+v*.50,24,'#9ecfd5',2.3);
  block(c,x+.60,y+.22,.12,.14,11,8,['#b2d8e0','#6e9da7','#577886','#425f6d']);
 }else if(kind==='pick'){
  block(c,x+.15,y+.24,.67,.45,6,5,['#72d2b5','#3a937c','#237568','#237568']);
  line(c,x+.28,y+.34,14,x+.28,y+.63,14,'#e5fcf1',2);
  line(c,x+.56,y+.34,14,x+.56,y+.63,14,'#e5fcf1',2);
 }else if(kind==='fork'){
  pallet(c,x+.05,y+.03,3,.52);
 }else{
  block(c,x+.22,y+.18,.56,.60,5,9,['#b5d3e6','#789aad','#59778f','#4f7088']);
  block(c,x+.36,y+.26,.26,.22,16,6,['#557f94','#3d6474','#315263','#315263']);
 }
}
function rackDetail(c,x,y,levels){if(!active(c))return;
 // Rack bracing and foot plates in addition to the actual stored cartons drawn by the game.
 const z=Math.min(levels,24)*11+1;
 for(const [ox,oy] of [[.08,.08],[.92,.08],[.08,.92],[.92,.92]]){
  block(c,x+ox-.045,y+oy-.045,.09,.09,0,2.3,['#a9b7b9','#6d8288','#55737a','#456272']);
 }
 for(let h=5;h<z-2;h+=22){
  line(c,x+.09,y+.91,h,x+.89,y+.91,Math.min(h+15,z),rackColors().cross,1.15);
  line(c,x+.89,y+.91,h,x+.09,y+.91,Math.min(h+15,z),'#f9dd7e',1.15);
 }
 if(c.camera.scale>1.15){
  label(c,x+.52,y+.99,4,'MAX 30kg','#284954',6);
 }
}
function wallDetail(c){if(!active(c))return;
 const s=c.state,g=s.grid||[],W=s.w,H=s.h;
 // Safety rails, pipe fixtures and shutters use only existing walls/doors.
 for(let x=1;x<W-1;x+=4){
  if(['inbound','outbound'].includes(g[0]?.[x]))continue;
  line(c,x,0,8,x+.75,0,8,'#69858a',1.7);
  line(c,x+.08,0,6,x+.08,0,11,'#55727b',1);
 }
 for(let y=1;y<H-1;y+=5){
  if(['inbound','outbound'].includes(g[y]?.[0]))continue;
  line(c,0,y,8,0,y+.78,8,'#6f8c98',1.6);
 }
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const t=g[y]?.[x];if(t!=='inbound'&&t!=='outbound')continue;
  if(x>0&&x<W-1&&y>0&&y<H-1)continue;
  const east=x===W-1,west=x===0,north=y===0,south=y===H-1;
  const vx=east?1:west?-1:0,vy=south?1:north?-1:0;
  const tx=-vy,ty=vx;
  const cx=x+.5,cy=y+.5;
  for(const side of [-.37,.37]){
   line(c,cx+tx*side,cy+ty*side,1,cx+tx*side,cy+ty*side,20,t==='inbound'?'#ffe38d':'#b7eea3',2.7);
  }
  // Slatted roller shutter above the opening; remains high so trucks can still be seen.
  for(let h=13;h<=18;h+=2.6)line(c,cx-tx*.37,cy-ty*.37,h,cx+tx*.37,cy+ty*.37,h,'#ddeaf0',1.5);
  line(c,cx-tx*.4+vx*.28,cy-ty*.4+vy*.28,20,cx+tx*.4+vx*.28,cy+ty*.4+vy*.28,20,'#8aabb6',3);
  bollard(c,cx+tx*.48-vx*.24,cy+ty*.48-vy*.24);
 }
 // Fire cabinets on selected wall positions where no dock is present.
 for(const [x,y] of [[1,.27],[Math.max(1,W-2),.27],[.27,Math.max(1,H-2)]]){
  const tx=Math.floor(x),ty=Math.floor(y);
  if((g[ty]?.[tx]||'floor')!=='floor')continue;
  extinguisher(c,x,y);
 }
}
function props(c){if(!active(c))return;
 const s=c.state,g=s.grid||[],W=s.w,H=s.h;
 // Distinct interior station equipment tied to actual station tiles.
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const t=g[y]?.[x];
  if(['sort','pack','pick','tally','inventory','forkdrop'].includes(t))stationFurniture(c,x,y,t);
 }
 // Yard furniture is outside playable grid, and never creates or blocks real stock.
 for(let i=2;i<Math.min(W-1,24);i+=6){
  pallet(c,i,-2.55,0,.73);
  if(i+1<W-1)bollard(c,i+1,-2.3);
 }
 for(let i=2;i<Math.min(H-1,19);i+=5){
  pallet(c,-2.6,i,0,.75);
 }
 // Lightweight wall-mounted signs over existing operational zones.
 const names={sort:'SCALE',pick:'PICK',pack:'PACK',tally:'AUDIT',inventory:'INVENTORY'};
 if(c.camera.scale>.5)for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  if(!(g[y]?.[x] in names))continue;
  label(c,x+.5,y+.5,28,names[g[y][x]],'#f8f8e4',8);
 }
}
function sync(){const b=document.getElementById('dlDecorToggle');const w=words[lang()]||words.en;if(b){b.textContent=show?w[0]:w[1];b.title=w[2];b.setAttribute('aria-pressed',String(show))}const rack=document.getElementById('dlRackTheme');if(rack){rack.textContent='▤ '+(rackLabels[lang()]||rackLabels.en)[['gold','steel','mint'].indexOf(theme)];rack.title='Change rack colors (appearance only)';rack.setAttribute('data-rack-theme',theme)}}
function set(next){show=!!next;try{localStorage.setItem(KEY,show?'on':'off')}catch(_){}sync();}
function rackColors(){return rackThemes[theme]||rackThemes.gold}
function setRackTheme(next){if(!(next in rackThemes))return;theme=next;try{localStorage.setItem(RACKKEY,theme)}catch(_){}sync()}
function cycleRackTheme(){const order=['gold','steel','mint'];setRackTheme(order[(order.indexOf(theme)+1)%order.length])}
function mount(){const b=document.getElementById('dlDecorToggle');if(b)b.addEventListener('click',()=>set(!show));document.getElementById('dlRackTheme')?.addEventListener('click',cycleRackTheme);
 document.getElementById('languageSelect')?.addEventListener('change',sync);
 document.addEventListener('click',e=>{if(e.target.closest('[data-locale]'))setTimeout(sync,0)});
 sync();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
window.DocklineDecor={enabled:()=>show,set,active,ground,props,wallDetail,rackDetail,sync,rackColors,setRackTheme,rackTheme:()=>theme};
})();

