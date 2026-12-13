/* Dockline 3.6.5 — interactive base-grid digital twin; read-only. */
(()=>{'use strict';
const HUMAN=new Set(['worker','picker','packer']);
const COLORS={floor:'#263945',road:'#537187',rack:'#a28c65',conveyor:'#8b69b0',inbound:'#448b72',outbound:'#4c8db6',sort:'#d6b458',pick:'#4bafa9',pack:'#ce9a5d',charge:'#b6c957',forkdrop:'#649b78',tally:'#789bc9',inventory:'#789bc9'};
const finite=Number.isFinite, key=(x,y)=>x+','+y;
function snapshot(s,{site,flow,maintenance,congestion}={}){
 const width=s.w,height=s.h;
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width*height>100000||!Array.isArray(s.grid))return null;
 const inside=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<width&&y<height;
 const point=p=>Array.isArray(p)&&p.length>=2&&inside(p[0],p[1])?[p[0],p[1]]:null;
 const parse=p=>typeof p==='string'&&/^\d+,\d+$/.test(p)?point(p.split(',').map(Number)):null;
 const tiles=Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=>typeof s.grid[y]?.[x]==='string'?s.grid[y][x]:'unknown'));
 const cells=Object.create(null),agents=[],unmapped=[];
 const at=(x,y)=>cells[key(x,y)]||(cells[key(x,y)]={agents:[],faults:[],holds:[],shelf:0});
 for(const a of s.agents||[]){
  const x=Math.round(a.x),y=Math.round(a.y);
  if(!finite(a.x)||!finite(a.y)||!inside(x,y)){unmapped.push(a.id);continue;}
  const entry={id:a.id,kind:a.kind,x:a.x,y:a.y,cell:[x,y],human:HUMAN.has(a.kind),work:a.work??null,phase:a.phase??null};
  agents.push(entry);at(x,y).agents.push(entry);
 }
 let mappedShelf=0;
 for(const b of s.boxes||[]){
  const loc=b.location,p=parse(loc?.rack),r=loc&&s.racks?.[loc.rack];
  if(!p||tiles[p[1]][p[0]]!=='rack'||!r||!(loc.level>=1&&loc.level<=r.levels)||b.isPickPackage)continue;
  const shelf=['stored','reserved','retrieving','verticalQueuedUp'].includes(b.status)||(['tallying','counting'].includes(b.status)&&(!b.auditPosition||b.auditPosition==='rack'));
  if(shelf){at(...p).shelf++;mappedShelf++;}
 }
 for(const a of maintenance?.assets||[]){
  if(!['failed','repairing','due','watch'].includes(a.status))continue;
  const agent=a.kind==='robot'?agents.find(x=>String(x.id)===String(a.agentId)):null;
  const p=a.kind==='robot'?agent?.cell:parse(a.pos);
  if(!p||a.kind!=='robot'&&tiles[p[1]][p[0]]!==a.type)continue;
  at(...p).faults.push({key:a.key,type:a.type,status:a.status});
 }
 if(congestion&&String(congestion.site)===String(site))for(const g of congestion.ranked||[]){
  const p=Array.isArray(g.position)?point(g.position.slice(0,2).map(Math.round)):null;
  if(p)at(...p).holds.push({caseId:g.caseId,type:g.type,affected:g.affected,seconds:g.seconds});
 }
 return {site:String(site),width,height,tiles,cells,agents,unmapped,mappedShelf,flow:flow?{occupied:flow.occupied??null,total:flow.total??null,assignable:flow.assignable??null,inbound:flow.inbound??null,atScale:flow.atScale??null,putaway:flow.putaway??null,transit:flow.transit??null,atCache:flow.atCache??null}:null};
}
function cellAt(v,x,y){if(!v||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=v.width||y>=v.height)return null;return {x,y,tile:v.tiles[y][x],...(v.cells[key(x,y)]||{agents:[],faults:[],holds:[],shelf:0})};}
function pixelCell(v,x,y,w,h){if(!v||![x,y,w,h].every(finite)||w<=0||h<=0||x<0||y<0||x>=w||y>=h)return null;return [Math.floor(x/w*v.width),Math.floor(y/h*v.height)];}
const L={
en:['Warehouse digital twin','Native base-grid view','Agents','Maintenance','Congestion','Rack cartons','Inbound','At scale','Putaway jobs','Free to assign','Select cell','Focus main map','Tile','No cell selected','Agent','No data','Base-grid coordinates only; upper-floor and exterior positions are not reconstructed. Shelf totals are physical native records. Colored markers indicate observations, not a new simulation.','Road','Rack','Conveyor','Station','Human','Robot','Fault / service','Traffic / queue','Unmapped agents','X','Y','Selected warehouse'],
de:['Digitaler Lagerzwilling','Original-Grundraster','Akteure','Wartung','Engpässe','Regalkartons','Eingang','Waage','Einlageraufträge','Frei zuweisbar','Zelle wählen','Hauptkarte fokussieren','Feld','Keine Zelle gewählt','Akteur','Keine Daten','Nur Grundraster; Obergeschosse und Außenpositionen werden nicht rekonstruiert. Regalbestand aus Originaldaten. Markierungen zeigen Beobachtungen.','Fahrweg','Regal','Förderband','Station','Mensch','Roboter','Störung / Wartung','Verkehr / Warteschlange','Nicht kartierte Akteure','X','Y','Gewähltes Lager'],
pl:['Cyfrowy bliźniak magazynu','Natywna siatka podstawowa','Agenci','Serwis','Zatory','Kartony na regałach','Przyjęcie','Na wadze','Zadania składowania','Wolne do przydziału','Wybierz pole','Pokaż na mapie','Pole','Nie wybrano pola','Agent','Brak danych','Tylko siatka podstawowa; bez rekonstrukcji pięter i pozycji zewnętrznych. Stan regałów z danych natywnych. Znaczniki pokazują obserwacje.','Droga','Regał','Przenośnik','Stanowisko','Człowiek','Robot','Awaria / serwis','Ruch / kolejka','Agenci poza mapą','X','Y','Wybrany magazyn'],
az:['Anbarın rəqəmsal əkizi','Əsas xəritə','Agentlər','Texniki xidmət','Tıxac','Rəfdə qutular','Qəbul','Tərəzidə','Yerləşdirmə tapşırıqları','Təyinat üçün boş','Xana seç','Əsas xəritəyə fokuslan','Xana','Xana seçilməyib','Agent','Məlumat yoxdur','Yalnız əsas xəritə; yuxarı mərtəbələr və xarici mövqelər bərpa edilmir. Rəf sayı sistem məlumatıdır. İşarələr müşahidədir.','Yol','Rəf','Konveyer','Stansiya','İnsan','Robot','Nasazlıq / xidmət','Hərəkət / növbə','Xəritəsiz agentlər','X','Y','Seçilmiş anbar'],
ru:['Цифровой двойник склада','Основная сетка','Агенты','Обслуживание','Заторы','Коробки на стеллажах','Приёмка','На весах','Задания размещения','Свободно для назначения','Выбрать клетку','Фокус основной карты','Клетка','Клетка не выбрана','Агент','Нет данных','Только основная сетка; верхние этажи и внешние позиции не реконструируются. Остатки на стеллажах из исходных данных. Метки отражают наблюдения.','Дорога','Стеллаж','Конвейер','Станция','Человек','Робот','Сбой / ТО','Движение / очередь','Агенты вне карты','X','Y','Выбранный склад']
};
let root,summary,body,canvas,metrics,detail,legend,note,form,xInput,yInput,submit,focus,labels=[],latest=null,selected=null,lastSite=null;
const layers={agents:true,maintenance:true,congestion:true};
const words=()=>L[window.DocklineI18n?.getLanguage?.()]||L.en;
const el=(tag,val)=>{const e=document.createElement(tag);if(val!=null)e.textContent=String(val);return e;};
const fmt=v=>v==null?'—':String(v);
function draw(){
 if(!latest||!canvas)return;
 const v=latest,ctx=canvas.getContext('2d');if(!ctx)return;
 const w=canvas.width,h=canvas.height,cw=w/v.width,ch=h/v.height;
 ctx.clearRect(0,0,w,h);
 for(let y=0;y<v.height;y++)for(let x=0;x<v.width;x++){
  const c=v.cells[key(x,y)],px=x*cw,py=y*ch;
  ctx.fillStyle=COLORS[v.tiles[y][x]]||'#18262e';ctx.fillRect(px,py,cw,ch);
  if(c?.shelf){ctx.fillStyle='rgba(255,230,150,'+Math.min(.7,.12+c.shelf*.06)+')';ctx.fillRect(px,py,cw,ch);}
  if(cw>=5&&ch>=5){ctx.strokeStyle='rgba(9,18,24,.45)';ctx.lineWidth=.6;ctx.strokeRect(px,py,cw,ch);}
  if(layers.maintenance&&c?.faults.length){ctx.strokeStyle=c.faults.some(a=>a.status==='failed')?'#ff6666':c.faults.some(a=>a.status==='repairing')?'#70c6ff':'#ffce68';ctx.lineWidth=Math.min(3,cw*.24,ch*.24);ctx.strokeRect(px+1,py+1,Math.max(0,cw-2),Math.max(0,ch-2));}
  if(layers.congestion&&c?.holds.length){ctx.fillStyle='#ff9f4d';ctx.fillRect(px,py,Math.max(2,cw*.35),Math.max(2,ch*.35));}
 }
 if(layers.agents)for(const a of v.agents){
  const px=Math.max(0,Math.min(w,(a.x+.5)*cw)),py=Math.max(0,Math.min(h,(a.y+.5)*ch));
  ctx.beginPath();ctx.arc(px,py,Math.max(1.7,Math.min(5,cw*.30,ch*.30)),0,Math.PI*2);ctx.fillStyle=a.human?'#a4f5c5':'#e0f0ff';ctx.fill();ctx.strokeStyle='#14222a';ctx.lineWidth=1;ctx.stroke();
 }
 if(selected){ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.strokeRect(selected[0]*cw+1,selected[1]*ch+1,Math.max(0,cw-2),Math.max(0,ch-2));}
}
function select(x,y){if(!cellAt(latest,x,y))return;selected=[x,y];xInput.value=String(x);yInput.value=String(y);draw();renderDetail();}
function renderDetail(){
 const t=words(),c=selected&&cellAt(latest,...selected);focus.disabled=!c;
 if(!c){detail.textContent=t[13];return;}
 const lines=[t[12]+' '+c.x+','+c.y+' · '+c.tile,t[5]+': '+c.shelf];
 for(const a of c.agents)lines.push(t[14]+' #'+a.id+' · '+a.kind+' · '+fmt(a.phase)+(a.work!=null?' · #'+a.work:''));
 for(const f of c.faults)lines.push(t[3]+' · '+f.key+' · '+f.status);
 for(const g of c.holds)lines.push(t[4]+' · '+g.caseId+' · '+fmt(g.affected)+' · '+Math.floor(g.seconds||0)+'s');
 detail.replaceChildren(...lines.map(x=>el('div',x)));
}
function tick(){
 if(!root||document.hidden)return;
 const t=words();summary.textContent=t[0];if(!root.open||!root.getClientRects().length)return;
 const q=window.DocklineQA,s=q?.state?.();if(!s)return;
 const site=String(q.currentSiteId());if(site!==lastSite){lastSite=site;selected=null;xInput.value='0';yInput.value='0';}
 const maint=window.DocklineV363?.snapshotState?.(s);
 const congestion=window.DocklineV360?.snapshot?.();
 latest=snapshot(s,{site,flow:q.flowSnapshot?.(),maintenance:maint,congestion});
 if(!latest){metrics.textContent=t[15];canvas.getContext('2d')?.clearRect(0,0,canvas.width,canvas.height);detail.textContent=t[13];focus.disabled=true;return;}
 const v=latest; if(selected&&!cellAt(v,...selected))selected=null;
 canvas.width=640;canvas.height=Math.max(120,Math.min(640,Math.round(640*v.height/v.width)));canvas.style.aspectRatio=canvas.width+' / '+canvas.height;
 xInput.max=String(v.width-1);yInput.max=String(v.height-1);
 labels.forEach((l,i)=>l.textContent=t[2+i]);submit.textContent=t[10];focus.textContent=t[11];
 metrics.textContent=t[28]+': '+site+' · '+v.width+' × '+v.height+' · '+t[2]+': '+v.agents.length+' · '+t[25]+': '+v.unmapped.length+' · '+t[5]+': '+v.mappedShelf+' · '+t[6]+': '+fmt(v.flow?.inbound)+' · '+t[7]+': '+fmt(v.flow?.atScale)+' · '+t[8]+': '+fmt(v.flow?.putaway)+' · '+t[9]+': '+fmt(v.flow?.assignable);
 legend.replaceChildren();legend.style.cssText='display:flex;flex-wrap:wrap;gap:6px 12px';
 for(const [i,color] of [[17,COLORS.road],[18,COLORS.rack],[19,COLORS.conveyor],[20,COLORS.sort],[21,'#a4f5c5'],[22,'#e0f0ff'],[23,'#ff6666'],[24,'#ff9f4d']]){const row=el('span'),sw=el('span');sw.style.cssText='display:inline-block;width:10px;height:10px;margin-right:4px;background:'+color;row.append(sw,document.createTextNode(t[i]));legend.append(row);}
 note.textContent=t[16];canvas.setAttribute('aria-label',t[1]);draw();renderDetail();
}
function init(){
 const pane=document.getElementById('tasksPane');if(!pane||document.getElementById('dl365Twin'))return;
 const t=words();root=el('details');root.id='dl365Twin';root.className='dl222-box';summary=el('summary',t[0]);summary.style.cursor='pointer';body=el('div');
 metrics=el('p');const toggles=el('div');toggles.style.cssText='display:flex;gap:8px;flex-wrap:wrap';
 for(const [i,k] of Object.keys(layers).entries()){const l=el('label'),input=el('input'),label=el('span',t[2+i]);input.type='checkbox';input.checked=layers[k];input.onchange=()=>{layers[k]=input.checked;draw();};l.append(input,label);toggles.append(l);labels.push(label);}
 canvas=el('canvas');canvas.style.cssText='width:100%;height:auto;display:block;background:#18262e;border:1px solid #536a78;border-radius:4px;cursor:crosshair';canvas.addEventListener('click',e=>{const r=canvas.getBoundingClientRect(),p=pixelCell(latest,e.clientX-r.left,e.clientY-r.top,r.width,r.height);if(p)select(...p);});
 form=el('form');form.style.cssText='display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin:8px 0';
 const input=(name)=>{const l=el('label',name+' '),n=el('input');n.type='number';n.min='0';n.step='1';n.required=true;n.value='0';n.style.width='65px';l.append(n);form.append(l);return n;};
 xInput=input('X');yInput=input('Y');submit=el('button',t[10]);submit.type='submit';form.append(submit);form.addEventListener('submit',e=>{e.preventDefault();select(Number(xInput.value),Number(yInput.value));});
 focus=el('button',t[11]);focus.type='button';focus.disabled=true;focus.onclick=()=>{const q=window.DocklineQA;if(latest&&String(q?.currentSiteId?.())===latest.site&&selected&&cellAt(latest,...selected))q.focusAt?.(...selected,1.2);};
 detail=el('div',t[13]);detail.style.cssText='max-height:140px;overflow:auto;overflow-wrap:anywhere';legend=el('small');note=el('p');
 body.append(metrics,toggles,canvas,form,detail,focus,legend,note);root.append(summary,body);pane.querySelector('.panehead')?.after(root);
 root.addEventListener('toggle',tick);document.addEventListener('dockline:languagechanged',tick);document.getElementById('saveFile')?.addEventListener('change',()=>{selected=null;latest=null;lastSite=null;focus.disabled=true;},{capture:true});
 setInterval(tick,1000);tick();
}
window.DocklineV365={version:'3.6.5',snapshotState:snapshot,cellAt,pixelCell,snapshot:()=>latest?JSON.parse(JSON.stringify(latest)):null};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
