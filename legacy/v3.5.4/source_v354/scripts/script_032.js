
/* Dockline v6.50 — Realistic 3D Railway Environment & World Expansion. Geometry is built from the
 * national railway's actual tile path; no second rail/freight simulation exists.
 * Standalone WebGL shaders, no CDN, network, or third-party runtime. */
(()=>{'use strict';
const N=()=>window.DocklineNationalRail,T=()=>window.DocklineRailTraffic,D=()=>window.DocklineRailDriving,P=()=>window.DocklineRailPhysics;
const num=(x,d=0)=>Number.isFinite(+x)?+x:d, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PALETTE={ballast:[.26,.33,.32],rail:[.74,.79,.79],wood:[.36,.29,.22],ground:[.24,.38,.31],asphalt:[.23,.3,.34],yellow:[.88,.66,.24],cab:[.24,.35,.39],blue:[.26,.57,.66],brick:[.51,.39,.32],white:[.72,.83,.82]};
const V=(x=0,y=0,z=0)=>[x,y,z],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>a.map(v=>v*s),len=a=>Math.hypot(...a),norm=a=>mul(a,1/(len(a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function perspective(fov,aspect,n,f){const q=1/Math.tan(fov/2),nf=1/(n-f);return new Float32Array([q/aspect,0,0,0,0,q,0,0,0,0,(f+n)*nf,-1,0,0,2*f*n*nf,0]);}
function look(eye,target,up=[0,1,0]){const z=norm(sub(eye,target)),x=norm(cross(up,z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-x.reduce((v,c,i)=>v+c*eye[i],0),-y.reduce((v,c,i)=>v+c*eye[i],0),-z.reduce((v,c,i)=>v+c*eye[i],0),1]);}
function shader(gl,type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('3D shader: '+gl.getShaderInfoLog(s));return s;}
function engine(canvas){let gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'default'})||canvas.getContext('webgl',{antialias:true,alpha:false});if(!gl)return null;
 const is2=typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext;
 const vert=is2?'#version 300 es\nin vec3 p;in vec3 n;in vec3 c;uniform mat4 pr;uniform mat4 vi;out vec3 vN;out vec3 vC;out vec3 vP;out float vD;void main(){vec4 v=vi*vec4(p,1.);vP=p;gl_Position=pr*v;vN=n;vC=c;vD=-v.z;}':'attribute vec3 p;attribute vec3 n;attribute vec3 c;uniform mat4 pr;uniform mat4 vi;varying vec3 vN;varying vec3 vC;varying vec3 vP;varying float vD;void main(){vec4 v=vi*vec4(p,1.);vP=p;gl_Position=pr*v;vN=n;vC=c;vD=-v.z;}';
 const frag=is2?'#version 300 es\nprecision mediump float;in vec3 vN;in vec3 vC;in vec3 vP;in float vD;out vec4 outColor;uniform vec3 fogColor;uniform float fogDistance;uniform vec3 sunDir;uniform float ambientLight;void main(){float sun=max(.0,dot(normalize(vN),normalize(sunDir)));float grain=fract(sin(dot(floor(vP.xz*2.5),vec2(127.1,311.7)))*43758.5453);vec3 col=vC*(.945+.11*grain)*(ambientLight+(1.-ambientLight)*sun);float fog=clamp((vD-36.)/fogDistance,0.,.82);outColor=vec4(mix(col,fogColor,fog),1.);}':'precision mediump float;varying vec3 vN;varying vec3 vC;varying vec3 vP;varying float vD;uniform vec3 fogColor;uniform float fogDistance;uniform vec3 sunDir;uniform float ambientLight;void main(){float sun=max(.0,dot(normalize(vN),normalize(sunDir)));float grain=fract(sin(dot(floor(vP.xz*2.5),vec2(127.1,311.7)))*43758.5453);vec3 col=vC*(.945+.11*grain)*(ambientLight+(1.-ambientLight)*sun);float fog=clamp((vD-36.)/fogDistance,0.,.82);gl_FragColor=vec4(mix(col,fogColor,fog),1.);}';
 const program=gl.createProgram();gl.attachShader(program,shader(gl,gl.VERTEX_SHADER,vert));gl.attachShader(program,shader(gl,gl.FRAGMENT_SHADER,frag));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('WebGL link: '+gl.getProgramInfoLog(program));gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
 const attrib=['p','n','c'].map(s=>gl.getAttribLocation(program,s)),unis={pr:gl.getUniformLocation(program,'pr'),vi:gl.getUniformLocation(program,'vi'),fog:gl.getUniformLocation(program,'fogColor'),distance:gl.getUniformLocation(program,'fogDistance'),sun:gl.getUniformLocation(program,'sunDir'),ambient:gl.getUniformLocation(program,'ambientLight')};
 const staticB=gl.createBuffer(),dynamicB=gl.createBuffer();let uploadedStatic=null,staticVertices=0,uploads=0,staticUploads=0,dynamicUploads=0;
 function draw(data,buffer){if(!data.length)return;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  // A static scene is uploaded only when its geometry reference changes.
  if(buffer!==staticB||uploadedStatic!==data){gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),buffer===staticB?gl.STATIC_DRAW:gl.DYNAMIC_DRAW);uploads++;if(buffer===staticB)staticUploads++;else dynamicUploads++;if(buffer===staticB){uploadedStatic=data;staticVertices=data.length/9;}}
  for(let i=0;i<3;i++){gl.enableVertexAttribArray(attrib[i]);gl.vertexAttribPointer(attrib[i],3,gl.FLOAT,false,36,i*12);}gl.drawArrays(gl.TRIANGLES,0,buffer===staticB?staticVertices:data.length/9);}
 return {gl,draw,staticB,dynamicB,uniforms:unis,program,metrics:()=>({uploads,staticUploads,dynamicUploads,staticVertices}),dispose(){gl.deleteBuffer(staticB);gl.deleteBuffer(dynamicB);gl.deleteProgram(program);}};
}
class Mesh{
 constructor(){this.a=[];}
 triangle(a,b,c,color){const n=norm(cross(sub(b,a),sub(c,a)));for(const p of [a,b,c])this.a.push(...p,...n,...color);}
 quad(a,b,c,d,color){this.triangle(a,b,c,color);this.triangle(a,c,d,color);}
 box(cx,cy,cz,w,h,d,color,yaw=0){const co=Math.cos(yaw),si=Math.sin(yaw);const p=(x,y,z)=>[cx+x*co+z*si,cy+y,cz-x*si+z*co],x=w/2,y=h/2,z=d/2;
 const a=p(-x,-y,-z),b=p(x,-y,-z),c=p(x,y,-z),d1=p(-x,y,-z),e=p(-x,-y,z),f=p(x,-y,z),g=p(x,y,z),h1=p(-x,y,z);
 this.quad(a,b,c,d1,color);this.quad(f,e,h1,g,color);this.quad(e,a,d1,h1,color);this.quad(b,f,g,c,color);this.quad(d1,c,g,h1,color);this.quad(e,f,b,a,color);}
 line(a,b,width,height,color){const dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz);this.box((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,width,height,l,color,Math.atan2(dx,dz));}
 wheel(cx,cy,cz,r,thick,color,yaw,sides=12){
  // Bogie wheel: axial discs are aligned with the actual current bogie yaw.
  const axle=[Math.cos(yaw),0,-Math.sin(yaw)],side=[Math.sin(yaw),0,Math.cos(yaw)];
  const v=(theta,ax)=>[cx+axle[0]*ax+side[0]*Math.cos(theta)*r,cy+Math.sin(theta)*r,cz+axle[2]*ax+side[2]*Math.cos(theta)*r];
  for(let j=0;j<sides;j++){const a=j*2*Math.PI/sides,b=(j+1)*2*Math.PI/sides;
    this.quad(v(a,-thick/2),v(b,-thick/2),v(b,thick/2),v(a,thick/2),color);
    this.triangle([cx+axle[0]*thick/2,cy,cz+axle[2]*thick/2],v(a,thick/2),v(b,thick/2),color);
    this.triangle([cx-axle[0]*thick/2,cy,cz-axle[2]*thick/2],v(b,-thick/2),v(a,-thick/2),color);
  }
 }
 shadow(cx,cz,w,d,yaw=0){this.box(cx,-.015,cz,w,.02,d,[.13,.23,.21],yaw);}
 roof(cx,cy,cz,w,d,h,color){const x=w/2,z=d/2;this.quad([cx-x,cy,cz-z],[cx,cy+h,cz-z],[cx,cy+h,cz+z],[cx-x,cy,cz+z],color);this.quad([cx,cy+h,cz-z],[cx+x,cy,cz-z],[cx+x,cy,cz+z],[cx,cy+h,cz+z],color);}

 cyl(cx,cy,cz,r,l,color,axis='x',sides=10){const v=(ang,dis)=>{const ca=Math.cos(ang)*r,sa=Math.sin(ang)*r;if(axis==='x')return [cx+dis,cy+ca,cz+sa];return [cx+ca,cy+dis,cz+sa];};for(let i=0;i<sides;i++){const a=2*Math.PI*i/sides,b=2*Math.PI*(i+1)/sides,lo=-l/2,hi=l/2;this.quad(v(a,lo),v(b,lo),v(b,hi),v(a,hi),color);this.triangle(v(0,hi),v(a,hi),v(b,hi),color);this.triangle(v(0,lo),v(b,lo),v(a,lo),color);}}
}
const parse=k=>String(k||'0,0').split(',').map(x=>num(x));
const pick=(path,f)=>{const idx=clamp(Math.floor(f),0,Math.max(0,path.length-1)),t=clamp(f-idx,0,1),a=parse(path[idx]),b=parse(path[Math.min(path.length-1,idx+1)]);return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];};
const seed=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x);};
let lastLifeFeatures={},lastEnvironmentFeatures={},glSupport=null,canvas=null,graphics=null,raf=0,cached=[],cacheKey='',last=0,drawSamples=0,fpsMeter=0,fpsAt=0,lastId='',drag=null,attached=false,prefs={weather:"auto",season:"auto",ambience:false,camera:'cab',quality:'high',lighting:'auto',orbitYaw:.6,orbitPitch:.38,orbitDistance:40,walkX:0,walkZ:0,lookYaw:0,lookPitch:0,zoom:1,freeX:null,freeY:11,freeZ:null,freeYaw:0,freePitch:-.15},keys=new Set(),demo=false,animationTime=0;
function current(){const t=T()?.state(),jobs=T()?.services()||[];return jobs.find(j=>String(j.id)===String(t?.selectedId))||jobs[0]||null;}
function state(){const s=N()?.state();if(!s)return prefs;const p=s.rail3d48||(s.rail3d48={version:1,camera:'cab',quality:window.innerWidth<700?'low':'high',lighting:'auto',orbitYaw:.6,orbitPitch:.38,orbitDistance:40,walkX:0,walkZ:0,lookYaw:0,lookPitch:0,zoom:1,freeX:null,freeY:11,freeZ:null,freeYaw:0,freePitch:-.15});for(const k of ['weather','season','ambience','lighting','camera','quality','orbitYaw','orbitPitch','orbitDistance','walkX','walkZ','lookYaw','lookPitch','zoom','freeX','freeY','freeZ','freeYaw','freePitch'])if(p[k]!==undefined)prefs[k]=p[k];prefs.camera=['cab','chase','free'].includes(prefs.camera)?prefs.camera:'cab';prefs.quality=['low','high','ultra'].includes(prefs.quality)?prefs.quality:'high';prefs.lighting=['auto','day','sunset','night'].includes(prefs.lighting)?prefs.lighting:'auto';prefs.weather=['auto','clear','rain','snow','fog'].includes(p.weather)?p.weather:'auto';prefs.season=['auto','spring','summer','autumn','winter'].includes(p.season)?p.season:'auto';prefs.ambience=!!p.ambience;return prefs;}
function save(){const s=N()?.state();if(s)s.rail3d48={version:1,...prefs};window.DocklineQA?.persist?.();}
function setCamera(mode){if(!['cab','chase','free'].includes(mode))return false;
 if(mode==='free'&&prefs.camera!=='free'){
  const f=followTrain(current());if(f){const pos=pick(f.path,f.pos),sy=Math.sin(f.yaw),cy=Math.cos(f.yaw);prefs.freeX=pos[0]*9-sy*19+cy*12;prefs.freeZ=-pos[1]*9-cy*19-sy*12;prefs.freeY=10;
    const dx=pos[0]*9-prefs.freeX,dz=-pos[1]*9-prefs.freeZ;prefs.freeYaw=Math.atan2(dx,dz);prefs.freePitch=-.2;}
 }
 prefs.camera=mode;save();drawButtons();return true;}
function setQuality(q){if(!['low','high','ultra'].includes(q))return false;prefs.quality=q;cacheKey='';save();drawButtons();return true;}
function setLighting(l){if(!['auto','day','sunset','night'].includes(l))return false;prefs.lighting=l;save();drawButtons();return true;}
/* v6.51: cosmetic environment derives from the existing world clock, never mutating
 * cargo, train position, accounts, or the simulation clock. Auto-adhesion can
 * read effectiveWeather, while a train's explicit rail-physics weather wins. */
const SEASONS=['spring','summer','autumn','winter'];
function environment(){
 const w=window.DocklineWorld?.read?.()||{hours:0,elapsed:0};
 const hours=Math.max(0,num(w.hours))+Math.max(0,num(w.elapsed))/300;
 const month=Math.floor(hours/24/30),season=prefs.season==='auto'?SEASONS[((month%4)+4)%4]:prefs.season;
 const hour=(8+hours)%24;
 const lighting=prefs.lighting==='auto'?(hour>=7&&hour<17?'day':hour>=17&&hour<20?'sunset':'night'):prefs.lighting;
 let weather=prefs.weather;
 if(weather==='auto'){
   const phase=Math.floor(hours/8),r=seed(phase*7+13,month*3+21);
   weather=season==='winter'?(r<.58?'snow':r<.82?'fog':'clear'):
    season==='spring'?(r<.42?'rain':r<.58?'fog':'clear'):
    season==='autumn'?(r<.36?'rain':r<.58?'fog':'clear'):(r<.22?'rain':r<.3?'fog':'clear');
 }
 return {hours,clockHour:hour,season,weather,lighting,night:lighting==='night'};
}
function setWeather(v){if(!['auto','clear','rain','snow','fog'].includes(v))return false;prefs.weather=v;cacheKey='';save();drawButtons();return true;}
function setSeason(v){if(!['auto',...SEASONS].includes(v))return false;prefs.season=v;cacheKey='';save();drawButtons();return true;}
function crossings(f){if(f.path.length<16)return [];const ratios=f.path.length>70?[.18,.49,.79]:[.5];return ratios.map(x=>Math.max(3,Math.min(f.path.length-4,Math.floor((f.path.length-1)*x))));}
function crossingClosed(f,index){return f.pos>=index-12&&f.pos<=index+2;}
const LIFE_COLORS={spring:[.32,.43,.30],summer:[.22,.39,.27],autumn:[.42,.34,.24],winter:[.56,.62,.64]};
let ambientAudio=null;
function stopAmbience(){if(!ambientAudio)return;try{ambientAudio.master.gain.setTargetAtTime(0,ambientAudio.ctx.currentTime,.08);ambientAudio.ctx.suspend().catch(()=>{});}catch(e){} }
function resumeAmbience(){if(!prefs.ambience||!active()||document.hidden)return;
 const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
 if(!ambientAudio){try{
  const ctx=new C(),master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
  const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  const src=ctx.createBufferSource();src.buffer=noise;src.loop=true;
  const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=360;
  const wind=ctx.createGain();wind.gain.value=.08;src.connect(filter);filter.connect(wind);wind.connect(master);src.start();
  const motor=ctx.createOscillator();motor.type='sine';motor.frequency.value=57;
  const motorVol=ctx.createGain();motorVol.gain.value=.025;motor.connect(motorVol);motorVol.connect(master);motor.start();
  const bell=ctx.createOscillator();bell.type='triangle';bell.frequency.value=720;const bellVol=ctx.createGain();bellVol.gain.value=0;bell.connect(bellVol);bellVol.connect(master);bell.start();
  ambientAudio={ctx,master,src,motor,wind,filter,bell,bellVol};
 }catch(e){prefs.ambience=false;return;}}
 ambientAudio.ctx.resume().catch(()=>{});
}
function setAmbience(on){prefs.ambience=!!on;if(on)resumeAmbience();else stopAmbience();save();drawButtons();return !!on;}
function updateAmbience(env,speed){if(!ambientAudio||!prefs.ambience||!active()||document.hidden)return;
 const {ctx,master,wind,filter,motor,bellVol}=ambientAudio;
 try{master.gain.setTargetAtTime(.23,ctx.currentTime,.2);wind.gain.setTargetAtTime(env.weather==='rain'?.35:env.weather==='snow'?.16:.08,ctx.currentTime,.3);filter.frequency.setTargetAtTime(env.weather==='rain'?1700:env.weather==='snow'?550:390,ctx.currentTime,.3);motor.frequency.setTargetAtTime(55+Math.min(32,num(speed))*.9,ctx.currentTime,.25);const f=followTrain(current()),gate=f&&crossings(f).some(ix=>Math.abs(ix-f.pos)<17&&crossingClosed(f,ix));bellVol.gain.setTargetAtTime(gate&&Math.sin(animationTime*11)>0?.065:0,ctx.currentTime,.035);}catch(e){}
}
function followTrain(j){const n=j?.inland?.network;const path=n?.path||[];if(!path.length)return null;const pos=clamp(num(n.position),0,path.length-1),a=pick(path,pos),b=pick(path,Math.min(path.length-1,pos+.22)),c=pick(path,Math.max(0,pos-.22));let fx=b[0]-c[0],fz=-(b[1]-c[1]);if(Math.hypot(fx,fz)<.001){const x=pick(path,Math.min(path.length-1,pos+1)),y=pick(path,Math.max(0,pos-1));fx=x[0]-y[0];fz=-(x[1]-y[1]);}const vA=point(path,Math.max(0,pos-.12),[0,0]),vB=point(path,Math.min(path.length-1,pos+.12),[0,0]);if(Math.hypot(vB[0]-vA[0],vB[2]-vA[2])>.05){fx=vB[0]-vA[0];fz=vB[2]-vA[2];}const yaw=Math.atan2(fx,fz),anchor=pick(path,Math.min(path.length-1,Math.floor(pos/3)*3));return {n,path,pos,anchor,yaw,id:String(j.id)};}
function fromKey(k,anchor){const [x,y]=parse(k);return [(x-anchor[0])*9,0,-(y-anchor[1])*9];}
function point(path,index,anchor){
 // Cubic Hermite interpolation through actual route nodes. This changes only the
 // visual centreline; shipment path indexes and dispatch authority remain exact.
 const i=clamp(Math.floor(index),0,Math.max(0,path.length-1)),t=clamp(index-i,0,1);
 const a=parse(path[Math.max(0,i-1)]),b=parse(path[i]),c=parse(path[Math.min(path.length-1,i+1)]),d=parse(path[Math.min(path.length-1,i+2)]);
 const herm=(axis)=>{const p=b[axis],q=c[axis],m=(c[axis]-a[axis])*.38,n=(d[axis]-b[axis])*.38;
  return (2*t*t*t-3*t*t+1)*p+(t*t*t-2*t*t+t)*m+(-2*t*t*t+3*t*t)*q+(t*t*t-t*t)*n;};
 return [(herm(0)-anchor[0])*9,0,-(herm(1)-anchor[1])*9];}


/* World objects derive solely from actual railway map tile coordinates. No camera-relative random
 * placement: scene sections may be evicted/rebuilt without trees or villages changing position. */
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const worldDist=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
function worldPlan(path){const long=path.length>=42;
 const bridge=long?[Math.floor(path.length*.30),Math.floor(path.length*.38)]:null;
 const tunnel=long?[Math.floor(path.length*.62),Math.floor(path.length*.72)]:null;
 return {bridge,tunnel,hasBridge:!!bridge,hasTunnel:!!tunnel};}
function pathEnvironment(f){const plan=worldPlan(f.path),origin=f.anchor;
 if(plan.bridge){const mid=point(f.path,(plan.bridge[0]+plan.bridge[1])/2,origin),a=point(f.path,plan.bridge[0],origin),b=point(f.path,plan.bridge[1],origin),dir=norm(sub(b,a));plan.river={x:mid[0],z:mid[2],fx:dir[0],fz:dir[2]};}
 const samples=[];const lo=Math.max(0,Math.floor(f.pos)-105),hi=Math.min(f.path.length-1,Math.ceil(f.pos)+145);
 for(let i=lo;i<=hi;i++){const x=point(f.path,i,origin);samples.push({x,z:x[2],i,p:x});}
 return {plan,samples};}
function nearestTrack(x,z,samples){let best=Infinity,index=0;
 for(const p of samples){const d=(p.x[0]-x)**2+(p.z-z)**2;if(d<best){best=d;index=p.i;}}
 return {d:Math.sqrt(best),index};}
function landHeight(x,z,nearest,plan){
 const rough=1.2*Math.sin(x*.009)+1.3*Math.cos(z*.012)+.48*Math.sin(x*.061+z*.044);
 // Track clearance is flattened outside bridge and tunnel; slopes rise away from the corridor.
 const corridor=smooth(6,39,nearest.d),hill=plan.tunnel&&nearest.index>=plan.tunnel[0]-2&&nearest.index<=plan.tunnel[1]+2?8*Math.pow(smooth(7,25,nearest.d),1.4):0;
 const river=plan.river;const riverAlong=river?Math.abs((x-river.x)*river.fx+(z-river.z)*river.fz):9999;
 const riverAcross=river?Math.abs(-(x-river.x)*river.fz+(z-river.z)*river.fx):9999;
 // A defined channel crosses below the bridge rather than hiding under flat grass.
 const riverCut=river&&riverAcross<165?4.0*(1-smooth(7,21,riverAlong)):0;
 const valley=plan.bridge&&nearest.index>=plan.bridge[0]-2&&nearest.index<=plan.bridge[1]+2?1.35*(1-smooth(7,45,nearest.d)):0;
 return -.13 + (rough+hill)*corridor-valley-riverCut;
}
function landscape(m,f,quality,features){
 const anchor=f.anchor,{plan,samples}=pathEnvironment(f),low=quality==='low',ultra=quality==='ultra';
 const step=low?42:ultra?18:26,range=low?245:ultra?540:410,env=environment(),base=LIFE_COLORS[env.season],snow=env.weather==='snow';
 // Grid aligned in world coordinates and sampled in local coordinates; adjacent cached
 // sections have exactly matching vertices, preventing visible terrain seams.
 const startX=Math.floor((anchor[0]*9-range)/step)*step,endX=Math.ceil((anchor[0]*9+range)/step)*step;
 const startZ=Math.floor((-anchor[1]*9-range)/step)*step,endZ=Math.ceil((-anchor[1]*9+range)/step)*step;
 const h=(x,z)=>landHeight(x-anchor[0]*9,z+anchor[1]*9,nearestTrack(x-anchor[0]*9,z+anchor[1]*9,samples),plan);
 for(let x=startX;x<endX;x+=step)for(let z=startZ;z<endZ;z+=step){
  const a=[x-anchor[0]*9,h(x,z),z+anchor[1]*9],b=[x+step-anchor[0]*9,h(x+step,z),z+anchor[1]*9],
   c=[x+step-anchor[0]*9,h(x+step,z+step),z+step+anchor[1]*9],d=[x-anchor[0]*9,h(x,z+step),z+step+anchor[1]*9];
  const variation=seed(x*.03,z*.03),col=snow?[.72+variation*.03,.77+variation*.02,.78+variation*.025]:[base[0]+variation*.035,base[1]+variation*.035,base[2]+variation*.028];
  m.quad(a,b,c,d,col);features.terrainTiles++;
 }
 return {plan,samples};
}
function worldStructures(m,f,context,quality,features){
 const {plan,samples}=context,path=f.path,anchor=f.anchor,low=quality==='low',ultra=quality==='ultra';
 const bridge=plan.bridge,tunnel=plan.tunnel,season=environment().season;
 // Structural bridge spans actual railway spline, without changing operational train coordinates.
 // Its concrete columns descend into a low flood plain and its deck is below live rails.
 if(bridge){for(let i=bridge[0];i<bridge[1];i++){
  const a=point(path,i,anchor),b=point(path,i+1,anchor),d=sub(b,a),mid=mul(add(a,b),.5),yaw=Math.atan2(d[0],d[2]);
  m.box(mid[0],-.50,mid[2],6.8,.80,len(d)+.20,[.57,.61,.60],yaw);
  if(i%2===0){m.box(mid[0],-1.95,mid[2],1.9,3.25,2.4,[.55,.57,.54]);m.box(mid[0],-3.3,mid[2],3.1,.45,3.9,[.42,.48,.48]);}
  const perp=norm([d[2],0,-d[0]]);
  for(const side of [-1,1]){const p1=add(a,mul(perp,side*3.55)),p2=add(b,mul(perp,side*3.55));p1[1]=p2[1]=.80;m.line(p1,p2,.15,.88,[.58,.64,.66]);}
  features.bridgeSpans++;
 }
 // The low water course is a continuous blue-green channel intersecting the railway.
 const middle=point(path,(bridge[0]+bridge[1])/2,anchor),prior=point(path,bridge[0],anchor),after=point(path,bridge[1],anchor);
 const dir=norm(sub(after,prior)),river=[dir[2],0,-dir[0]];
 for(let t=-150;t<150;t+=18){const a=add(middle,mul(river,t)),b=add(middle,mul(river,t+18)),yaw=Math.atan2(river[0],river[2]);m.box((a[0]+b[0])/2,-2.68,(a[2]+b[2])/2,21,.10,18.5,[.18,.36,.44],yaw);features.waterSegments++;}
 }
 // Dark rock portals and longitudinal tunnel ribs; the train passes through an open arch.
 if(tunnel){for(let i=tunnel[0];i<tunnel[1];i++){
  const p=point(path,i,anchor),n=point(path,Math.min(i+1,path.length-1),anchor),d=norm(sub(n,p)),perp=[d[2],0,-d[0]],yaw=Math.atan2(d[0],d[2]);
  const mid=mul(add(p,n),.5),distance=len(sub(n,p));
  for(const side of [-1,1]){const q=add(mid,mul(perp,side*4.5));m.box(q[0],2.5,q[2],1.4,5.7,distance+.25,[.25,.30,.30],yaw);}
  m.box(mid[0],5.6,mid[2],10,1.45,distance+.20,[.27,.30,.29],yaw);
  if(i%2===0||i===tunnel[0]){const arch=point(path,i,anchor);for(const side of [-1,1]){const q=add(arch,mul(perp,side*4.25));m.box(q[0],2.8,q[2],1.2,5.8,.55,[.45,.47,.44],yaw);}m.box(arch[0],5.65,arch[2],10,1.3,.58,[.47,.49,.46],yaw);}
  if(i%3===0){const q=add(mid,mul(perp,3.85));m.box(q[0],4.35,q[2],.32,.28,.32,[.85,.78,.48]);}
  features.tunnelSections++;
 }}
 // A parallel maintenance road, roadside barriers and road markings, attached to the
 // train's actual route; its position is stable during camera movement.
 const from=Math.max(0,Math.floor(f.pos)-24),to=Math.min(path.length-2,Math.floor(f.pos)+(low?30:52));
 for(let i=from;i<to;i++){
  if(tunnel&&i>=tunnel[0]-1&&i<=tunnel[1]+1)continue;
  if(bridge&&i>=bridge[0]&&i<=bridge[1])continue;
  const a=point(path,i,anchor),b=point(path,i+1,anchor),diff=norm(sub(b,a)),perp=[diff[2],0,-diff[0]];
  const a1=add(a,mul(perp,-18)),b1=add(b,mul(perp,-18)),mid=mul(add(a1,b1),.5),yaw=Math.atan2(diff[0],diff[2]);
  m.box(mid[0],-.02,mid[2],5.5,.09,len(sub(b1,a1))+.1,[.24,.28,.29],yaw);
  if(i%2===0){m.box(mid[0],.035,mid[2],.12,.018,2.2,[.75,.71,.50],yaw);features.roadMarkings++;}
  if(i%3===0){const c=add(a1,mul(perp,-3));m.box(c[0],2.9,c[2],.14,5.8,.14,[.57,.61,.57]);m.box(c[0],5.8,c[2],1.25,.22,.5,[.86,.79,.58]);features.roadLamps++;}
  if(i%5===0){for(const side of [-1,1]){const c=add(a1,mul(perp,side*3.0));m.box(c[0],.5,c[2],.16,.8,1.4,[.52,.57,.55],yaw);}}
 }
 // Global-coordinate vegetation and buildings. Neither repeated random numbers nor
 // local anchors can cause objects to jump when the cached environment refreshes.
 const radius=low?235:ultra?440:360,cell=low?56:ultra?35:41;
 const minX=Math.floor((anchor[0]*9-radius)/cell),maxX=Math.ceil((anchor[0]*9+radius)/cell);
 const minZ=Math.floor((-anchor[1]*9-radius)/cell),maxZ=Math.ceil((-anchor[1]*9+radius)/cell);
 for(let gx=minX;gx<=maxX;gx++)for(let gz=minZ;gz<=maxZ;gz++){
  const wx=(gx+.18+seed(gx,gz)*.65)*cell,wz=(gz+.15+seed(gz,gx)*.7)*cell,x=wx-anchor[0]*9,z=wz+anchor[1]*9;
  const near=nearestTrack(x,z,samples);if(near.d<24)continue;
  const y=landHeight(x,z,near,plan),r=seed(gx*4,gz*9);
  if(r<.14){const w=7+seed(gx,21)*7,h=4+seed(gz,12)*5,d=8+seed(gx,32)*8;
   m.box(x,y+h/2,z,w,h,d,[.41+seed(gx,3)*.12,.42,.39]);m.roof(x,y+h,z,w+.5,d+1,1.6,[.27,.31,.32]);
   if(!low){m.box(x,y+2,z+d/2+.04,w*.6,1.7,.14,[.22,.45,.51]);m.box(x,y+.24,z+d/2+2.4,6,.20,3.0,[.41,.42,.37]);}
   features.buildings++;
  }else if(r<.86){const height=4+seed(gx,gz*3)*8;
   m.box(x,y+height*.44,z,.45,height*.87,.45,[.30,.27,.22]);if(season==='winter'){for(const branch of [-1,1])m.box(x+branch*1.1,y+height*.82,z,.18,2.2,.18,[.35,.34,.32]);}else m.cyl(x,y+height,z,1.4+seed(gx,16)*1.3,3.5,season==='autumn'?[.66+seed(gx,11)*.12,.32+seed(gz,21)*.1,.12]:season==='spring'&&seed(gx,gz+1)<.24?[.75,.56,.63]:[.15+seed(gx,11)*.08,.34+seed(gz,21)*.15,.18],'y',low?5:ultra?10:7);
   if(!low&&r<.3)m.cyl(x+1.7,y+height-1,z+2,.9,2.1,[.21,.39,.21],'y',6);
   features.trees++;
  }else if(!low){const h=1.2+seed(gx,8);m.cyl(x,y+h/2,z,1.2,h,[.22,.37,.22],'y',6);features.bushes++;}
 }
}
function staticScene(f){const m=new Mesh(),s=N()?.state()||{},anchor=f.anchor,path=f.path,pos=f.pos,
 low=prefs.quality==='low',ultra=prefs.quality==='ultra',detail=low?1:ultra?4:3;
 const features={terrainTiles:0,bridgeSpans:0,tunnelSections:0,waterSegments:0,trees:0,bushes:0,buildings:0,roadMarkings:0,roadLamps:0,stationPlatforms:0};
 const context=landscape(m,f,prefs.quality,features);
 const start=Math.max(0,Math.floor(pos)-(low?22:ultra?72:50)),end=Math.min(path.length-1,Math.ceil(pos)+(low?40:ultra?100:74));
 const signals=new Set(s.signals||[]),junctions=new Set(s.junctions||[]),double=new Set(s.doubleTracks||[]);
 // Each real track tile is drawn as a cubic centreline segment; sleepers and
 // rails follow the identical smooth path used by locomotive geometry.
 for(let i=start;i<end;i++){
   for(let k=0;k<detail;k++){
     const a=point(path,i+k/detail,anchor),b=point(path,i+(k+1)/detail,anchor),delta=sub(b,a),length=len(delta);if(length<.0001)continue;
     const dir=norm(delta),perp=[dir[2],0,-dir[0]],yaw=Math.atan2(dir[0],dir[2]),mid=mul(add(a,b),.5);
     m.box(mid[0],.045,mid[2],4.1,.10,length+.18,PALETTE.ballast,yaw);
     for(const side of [-.88,.88]){const ra=add(a,mul(perp,side)),rb=add(b,mul(perp,side));ra[1]=.35;rb[1]=.35;m.line(ra,rb,.13,.22,[.73,.78,.79]);}
     for(let z=.8;z<length;z+=2.3){const c=add(a,mul(dir,z));m.box(c[0],.12,c[2],3.15,.22,.36,[.37,.29,.23],yaw);}
     if(double.has(path[i])){const side=6;const aa=add(a,mul(perp,side)),bb=add(b,mul(perp,side));m.box(mid[0]+perp[0]*side,.05,mid[2]+perp[2]*side,3.8,.10,length+.18,PALETTE.ballast,yaw);
       for(const off of [-.9,.9]){const c=add(aa,mul(perp,off)),d=add(bb,mul(perp,off));c[1]=d[1]=.35;m.line(c,d,.13,.22,PALETTE.rail);}
       for(let z=.8;z<length;z+=2.3){const x=add(aa,mul(dir,z));m.box(x[0],.12,x[2],3.15,.21,.35,PALETTE.wood,yaw);}}
   }
   const at=path[i],a=point(path,i,anchor),b=point(path,Math.min(path.length-1,i+.25),anchor),dir=norm(sub(b,a)),perp=[dir[2],0,-dir[0]];
   if(junctions.has(at)){const c=add(a,mul(dir,2)),branch=add(c,mul(perp,5));m.line(c,branch,.12,.19,[.81,.7,.46]);m.box(branch[0],.75,branch[2],.8,1.5,.8,PALETTE.yellow);}
   if(signals.has(at)||i%18===0){const pole=add(a,mul(perp,-4.1));m.box(pole[0],2.5,pole[2],.22,5,.22,[.68,.76,.75]);m.box(pole[0],4.7,pole[2],.9,1.25,.46,[.075,.13,.16]);
      m.box(pole[0],5.14,pole[2]-.26,.3,.3,.12,[.17,.83,.42]);m.box(pole[0],4.62,pole[2]-.26,.3,.3,.12,[.62,.2,.16]);
      m.box(pole[0],.4,pole[2],1.2,.7,1.1,[.31,.38,.37]);}
   if(i%24===0&&!low){const p=add(a,mul(perp,8));m.box(p[0],3.3,p[2],.24,6.6,.24,[.53,.59,.57]);m.line(add(p,[-2,6,0]),add(p,[2,6,0]),.14,.15,[.62,.67,.65]);}
 }
 // Real network branches stay visible; preserve old v6.48 paths and their positions.
 const built=new Set(s.tracks||[]),primary=new Set(path),range=low?22:ultra?42:33;let auxiliary=0;
 for(const key of built){const [x,y]=parse(key);if(Math.abs(x-anchor[0])>range||Math.abs(y-anchor[1])>range)continue;
   for(const n of [`${x+1},${y}`,`${x},${y+1}`]){if(!built.has(n)||(primary.has(key)&&primary.has(n)))continue;if(++auxiliary>(low?75:190))break;
    const a=fromKey(key,anchor),b=fromKey(n,anchor),mid=mul(add(a,b),.5),yaw=Math.atan2(b[0]-a[0],b[2]-a[2]),perp=norm([b[2]-a[2],0,a[0]-b[0]]);
    m.box(mid[0],.05,mid[2],3.9,.13,len(sub(b,a)),PALETTE.ballast,yaw);
    for(const side of [-.9,.9]){const c=add(a,mul(perp,side)),d=add(b,mul(perp,side));c[1]=d[1]=.36;m.line(c,d,.14,.24,PALETTE.rail);}
    for(let t=.8;t<8;t+=2.3){const c=add(a,mul(norm(sub(b,a)),t));m.box(c[0],.1,c[2],3,.22,.33,PALETTE.wood,yaw);}
   }
 }
 // Freight stations: warehouses, rooftop ribs, service lanes, platform lamps.
 for(const center of [point(path,0,anchor),point(path,path.length-1,anchor)]){
  if(Math.hypot(center[0],center[2])>650)continue;
  m.box(center[0]+16,.02,center[2]+5,35,.06,100,[.21,.27,.29]);
  m.box(center[0]+17,3.6,center[2]+22,23,7,29,[.44,.48,.48]);
  m.roof(center[0]+17,7.2,center[2]+22,24,30,2.2,[.22,.33,.36]);
  for(let rib=-12;rib<=12;rib+=4){m.box(center[0]+17,7.5,center[2]+22+rib,24,.16,.16,[.64,.7,.67]);}
  for(let i=0;i<5;i++){m.box(center[0]+5.4,2.5,center[2]+10+i*5.5,.18,3.4,3.2,[.21,.46,.54]);}
  for(let i=0;i<7;i++){const x=center[0]+30+i*5.5,z=center[2]+15+(i%2)*8;m.box(x,1.8,z,4.6,3.3,8.6,i%2?[.73,.49,.31]:[.31,.52,.64]);m.box(x,3.55,z,4.6,.18,8.6,[.18,.27,.32]);}
  for(let i=0;i<4;i++){const z=center[2]-26+i*16;m.box(center[0]+27,3.7,z,.18,7.2,.18,[.55,.62,.59]);m.box(center[0]+27,7.3,z,1.3,.25,1.3,[.91,.83,.59]);}
  // Platform geometry follows the actual railway bearing, not a fixed east-west axis.
  const stationIndex=worldDist(center,point(path,0,anchor))<1?0:path.length-1;
  const neighbor=point(path,stationIndex===0?1:Math.max(0,path.length-2),anchor);
  const heading=stationIndex===0?norm(sub(neighbor,center)):norm(sub(center,neighbor));
  const perp=[heading[2],0,-heading[0]],rotation=Math.atan2(heading[0],heading[2]);
  const edge=add(center,mul(perp,6.4));
  m.box(edge[0],.35,edge[2],5.5,.7,38,[.57,.59,.56],rotation);
  const caution=add(edge,mul(perp,-2.3));
  m.box(caution[0],.735,caution[2],.25,.04,37,[.96,.83,.33],rotation);
  const roofLoc=add(edge,mul(perp,1.15));m.box(roofLoc[0],4.75,roofLoc[2],5.8,.34,24,[.25,.38,.43],rotation);
  for(const along of [-10,0,10]){
    const foot=add(roofLoc,mul(heading,along));for(const side of [-2,2]){
      const pp=add(foot,mul(perp,side));m.box(pp[0],2.5,pp[2],.18,4.8,.18,[.62,.68,.67]);}
    m.box(foot[0],4.95,foot[2],5.9,.13,.4,[.78,.79,.70],rotation);
  }
  for(const along of [-8,7]){const spot=add(edge,mul(heading,along));const seat=add(spot,mul(perp,1.20));
    m.box(seat[0],1.05,seat[2],1.3,.30,2.1,[.38,.42,.39],rotation);
    m.box(seat[0]+perp[0]*.45,1.55,seat[2]+perp[2]*.45,.24,.85,2.1,[.45,.48,.44],rotation);
    const sign=add(spot,mul(perp,2.3));m.box(sign[0],2.0,sign[2],2.0,1.0,.19,[.20,.37,.44],rotation);
  }
  features.stationPlatforms++;
 }
 // Crossings are part of the live track; static road geometry is cached.
 for(const ix of crossings(f)){
  if(Math.abs(ix-f.pos)>90)continue;
  const c=point(path,ix,anchor),a=point(path,Math.max(0,ix-.3),anchor),b=point(path,Math.min(path.length-1,ix+.3),anchor),d=norm(sub(b,a)),perp=[d[2],0,-d[0]];
  const p0=add(c,mul(perp,-33)),p1=add(c,mul(perp,33));m.line(p0,p1,6.5,.16,[.24,.27,.28]);
  for(const side of [-1,1]){
   const q=add(c,mul(perp,side*9));m.box(q[0],1.65,q[2],.28,3.3,.28,[.68,.74,.73]);
   const mark=add(c,mul(perp,side*14));m.box(mark[0],.12,mark[2],3.4,.12,.7,[.91,.89,.73],Math.atan2(perp[0],perp[2]));
  }
  features.crossings=(features.crossings||0)+1;
 }
 worldStructures(m,f,context,prefs.quality,features);
 lastEnvironmentFeatures=features;
 return m.a;}
function trainMeshes(f,time,hideLoco=false){const m=new Mesh(),path=f.path,pos=f.pos,
 wagons=Math.min(prefs.quality==='low'?7:14,(f.n.wagonIds||[]).length),signal=T()?.aspectFor?.(current())?.color||'green';
 const status=D()?.trainStatus?.(current()?.id),speed=num(P()?.read(current())?.speed||status?.speed,0),rolling=time*Math.max(.08,speed)/7;
 function body(p,wagon){const base=point(path,p,f.anchor),b=point(path,Math.min(path.length-1,p+.15),f.anchor),a=point(path,Math.max(0,p-.15),f.anchor),yaw=Math.atan2(b[0]-a[0],b[2]-a[2]);
  const c=Math.cos(yaw),s=Math.sin(yaw),loco= !wagon,quality=prefs.quality;
  // Ride height and bogie movement are visual; the physics engine owns actual acceleration.
  const sway=(Math.sin(rolling*2+wagon*.7)*.034+Math.sin(rolling*.64+wagon)*.018)*Math.min(1,speed/30);
  const wp=(x,y,z)=>[base[0]+x*c+z*s,y+sway,base[2]-x*s+z*c];
  const box=(x,y,z,w,h,d,color)=>{const q=wp(x,y,z);m.box(q[0],q[1],q[2],w,h,d,color,yaw);};
  const rail=(x1,y1,z1,x2,y2,z2,r=.07,color=[.64,.7,.72])=>m.line(wp(x1,y1,z1),wp(x2,y2,z2),r,r,color);
  m.shadow(base[0]+.45,base[2]+.65,3.15,loco?7:7.3,yaw);
  box(0,.86,0,2.9,.43,loco?7:7.5,[.14,.22,.25]);
  if(loco){
    box(0,2.3,-.8,2.7,2.55,5.25,[.88,.62,.17]); // body, raised driver compartment
    box(0,3.84,-1.2,2.86,.24,3.6,[.18,.27,.31]);
    box(0,2.25,2.15,2.35,1.9,2.4,[.77,.53,.16]); // short hood and grille
    box(0,3.24,2.35,2.48,.15,2.38,[.16,.27,.29]);
    for(const x of [-1,1]){
      box(x*1.36,2.98,-.6,.1,1.1,2.05,[.19,.43,.53]);
      box(x*1.34,2.4,-2.45,.10,.95,.96,[.23,.43,.49]);
      for(let z=-.1;z<2.25;z+=.33)box(x*1.19,2.34,z,.08,1.0,.11,[.21,.31,.3]);
      rail(x*1.37,1.18,-3.25,x*1.37,1.18,3.35,.07,[.85,.79,.65]);
      for(const z of [-3,0,3])rail(x*1.37,1.18,z,x*1.37,1.6,z,.05,[.75,.79,.74]);
    }
    // Front windshield, cab doors, vents, roof horns and headlights.
    box(0,2.93,1.32,2.12,1.05,.08,[.12,.42,.51]);
    box(0,2.92,1.41,.08,1.05,.11,[.15,.22,.23]);
    box(0,1.57,3.44,2.08,.40,.18,[.69,.73,.67]);
    for(const x of [-.82,.82])box(x,2.2,3.55,.30,.3,.18,[.96,.89,.54]);
    for(const z of [-2,-1,0])box(-.6,4.14,z,.18,.2,.4,[.2,.25,.26]);
    box(0,4.14,-.35,.62,.19,.19,[.47,.55,.57]);
    if(quality!=='low')for(let z=-1.9;z<2.35;z+=.38){box(0,3.2,z,2.18,.04,.08,[.51,.45,.32]);}
  }else{
    const color=wagon%3===0?[.3,.58,.67]:wagon%3===1?[.61,.38,.28]:[.35,.52,.41];
    box(0,1.15,0,2.62,.38,7.42,[.25,.34,.36]);
    box(0,2.28,0,2.47,2.12,6.1,color);
    box(0,3.41,0,2.56,.16,6.34,[.18,.28,.3]);
    for(let z=-2.65;z<=2.7;z+=1.2)for(const side of [-1,1])box(side*1.27,2.3,z,.08,1.75,.08,[.72,.75,.69]);
    for(let z=-2.7;z<2.7;z+=1.25)box(0,3.48,z,2.45,.08,.06,[.55,.62,.61]);
    box(0,1.1,-3.76,.4,.2,.36,[.5,.56,.57]);
  }
  // Independently steered bogies follow each wagon's curved route, not just
  // its main body orientation. Axles and rotating spokes remain aligned.
  for(const bogieZ of [-2.30,2.30]){
    const bp=clamp(p+bogieZ/9,0,path.length-1),ba=point(path,Math.max(0,bp-.10),f.anchor),bb=point(path,Math.min(path.length-1,bp+.10),f.anchor),bc=point(path,bp,f.anchor);
    const bogieYaw=Math.atan2(bb[0]-ba[0],bb[2]-ba[2]),bcx=Math.cos(bogieYaw),bsn=Math.sin(bogieYaw);
    m.box(bc[0],.63+sway,bc[2],2.76,.30,1.72,[.15,.19,.21],bogieYaw);
    for(const axleZ of [-.57,.57])for(const side of [-1,1]){
      const x=side*1.44,q=[bc[0]+x*bcx+axleZ*bsn,.48+sway,bc[2]-x*bsn+axleZ*bcx];
      m.wheel(q[0],q[1],q[2],.49,.26,[.12,.15,.18],bogieYaw,prefs.quality==='low'?8:12);
      if(prefs.quality!=='low')for(let spoke=0;spoke<5;spoke++){
        const th=rolling+2*Math.PI*spoke/5;
        const center=[q[0]+side*bcx*.16,q[1],q[2]-side*bsn*.16];
        const a=[center[0]+bsn*Math.cos(th)*.10,center[1]+Math.sin(th)*.10,center[2]+bcx*Math.cos(th)*.10];
        const b=[center[0]+bsn*Math.cos(th)*.38,center[1]+Math.sin(th)*.38,center[2]+bcx*Math.cos(th)*.38];
        m.line(a,b,.045,.045,[.68,.72,.68]);
      }
    }
    for(const side of [-1,1]){const x=side*1.1;m.box(bc[0]+x*bcx,.88+sway,bc[2]-x*bsn,.2,.32,.59,[.55,.58,.56],bogieYaw);}
  }
 }
 for(let i=wagons;i>=0;i--){if(i===0&&hideLoco)continue;body(clamp(pos-i*.84,0,path.length-1),i);}
 const a=point(path,Math.min(path.length-1,pos+8),f.anchor);
 m.box(a[0]+3,4.8,a[2]+4,.55,.55,.55,signal==='red'?[.96,.17,.13]:signal==='yellow'?[1,.73,.12]:[.22,.87,.29]);
 return m.a;}
function switchAnimation(f,time){
 const m=new Mesh(),s=N()?.state()||{},path=f.path||[],start=Math.max(0,Math.floor(f.pos)-25),end=Math.min(path.length-1,Math.floor(f.pos)+70);
 for(let i=start;i<end;i++){
  const key=path[i],sw=s.switches?.[key];if(!sw)continue;
  const a=point(path,i,f.anchor),b=point(path,Math.min(path.length-1,i+1),f.anchor),dir=norm(sub(b,a)),perp=[dir[2],0,-dir[0]];
  const selected=sw.selected===1?1:0;
  const changed=sw.uiChangedAt?clamp((Date.now()-sw.uiChangedAt)/700,0,1):1;
  const progress=sw.uiChangedAt&&changed<1?(1-selected)+(selected*2-1)*changed:selected;
  const startP=add(a,add(mul(dir,1),mul(perp,-.9)));
  const endP=add(a,add(mul(dir,6),mul(perp,-.9+progress*1.8)));
  startP[1]=.48;endP[1]=.48;m.line(startP,endP,.11,.14,[.93,.75,.39]);
  const cabinet=add(a,mul(perp,4.3));m.box(cabinet[0],.6,cabinet[2],1.2,1.05,.85,[.25,.35,.37]);
  m.box(cabinet[0],1.2,cabinet[2],.6,.15,.4,selected?[.98,.69,.26]:[.30,.86,.61]);
 }
 return m.a;
}
function stationAnimation(f,time){
 const m=new Mesh(),stations=[point(f.path,0,f.anchor),point(f.path,f.path.length-1,f.anchor)];
 for(let i=0;i<stations.length;i++){
  const c=stations[i],distance=Math.hypot(c[0],c[2]);if(distance>185)continue;
  const pulse=(Math.sin(time*3+i)+1)/2,trolley=Math.sin(time*.7+i)*7;
  // Cargo terminal gantry: moving trolley and suspended container load.
  const x=c[0]+26,z=c[2]+12;m.box(x,8,z-10,.8,16,.8,[.45,.59,.61]);m.box(x,8,z+10,.8,16,.8,[.45,.59,.61]);m.box(x,16,z,1.1,.8,23,[.65,.75,.74]);
  m.box(x,15.3,z+trolley,2.2,1,.9,[.94,.72,.31]);m.box(x,12.6,z+trolley,.12,5,.12,[.86,.86,.76]);m.box(x,10,z+trolley,2.6,2.2,5,[.36,.57,.68]);
  // Terminal yard vehicle follows a short reversing loop.
  const vx=c[0]+10+Math.sin(time*.55+i)*12,vz=c[2]+17;
  m.box(vx,1.6,vz,4,2.3,6,[.72,.48,.26]);m.box(vx,3,vz+1.2,3,.8,2,[.25,.48,.56]);
  for(const dz of [-2,2])for(const dx of [-1.8,1.8])m.cyl(vx+dx,.55,vz+dz,.62,.5,[.12,.16,.19],'x',8);
  m.box(c[0]+8,7,c[2]+3,.5,.5,.5,pulse>.5?[.96,.55,.15]:[.32,.22,.16]);
 }
 return m.a;
}
/* Dynamic, GPU-side visual actors. 3D actors never write to shipment inventory or
 * locomotive paths. Crossing actors consult the actual train position, so vehicles
 * stop when a freight service is approaching and gates close before it arrives. */
function lifeMeshes(f,time,env){
 const m=new Mesh(),path=f.path,anchor=f.anchor,low=prefs.quality==='low';
 const features={roadVehicles:0,pedestrians:0,crossings:0,gatesClosed:0,stationActors:0,raindrops:0,snowflakes:0};
 const drawCar=(x,z,yaw,truck=false)=>{
  const color=truck?[.65,.49,.23]:[.25+seed(x,z)*.48,.34,.48+seed(z,x)*.20];
  m.box(x,.78,z,truck?2.25:1.8,1.05,truck?4.4:3.4,color,yaw);
  m.box(x,1.42,z-.45,truck?2:1.55,.65,1.65,[.30,.52,.59],yaw);
  for(const ax of [-1,1])for(const bz of [-(truck?1.45:1.05),(truck?1.45:1.05)]){
   const co=Math.cos(yaw),si=Math.sin(yaw),xx=x+ax*.96*co+bz*si,zz=z-ax*.96*si+bz*co;
   m.cyl(xx,.40,zz,.44,.22,[.11,.14,.16],'x',low?5:7);
  }
  features.roadVehicles++;
 };
 // Vehicles follow the existing route-aligned service road. Use fractional
 // route indices so their motion is independent of the static scenery cache.
 for(let k=0;k<(low?3:7);k++){
  const t=(time*(k%2?.39:.29)+k*13.7)%(path.length-2),i=Math.max(0,t);
  if(Math.abs(i-f.pos)>33)continue;
  const a=point(path,i,anchor),b=point(path,Math.min(path.length-1,i+.15),anchor),d=norm(sub(b,a)),perp=[d[2],0,-d[0]],q=add(a,mul(perp,-18));
  drawCar(q[0],q[2],Math.atan2(d[0],d[2]),k%3===0);
 }
 // Road vehicles approaching the gates come to a halt on their own side of
 // the railway; the actual train position controls gate closure.
 if(env.night){
  for(const ix of [0,path.length-1]){
   if(Math.abs(ix-f.pos)>28)continue;
   const q=point(path,ix,anchor);
   for(let j=0;j<3;j++){
    m.box(q[0]+27,6.7,q[2]-25+j*16,1.6,.22,1.6,[1,.90,.49]);
   }
  }
 }
 for(const ix of crossings(f)){
  if(Math.abs(ix-f.pos)>35)continue;
  const c=point(path,ix,anchor),a=point(path,ix-.25,anchor),b=point(path,ix+.25,anchor),d=norm(sub(b,a)),perp=[d[2],0,-d[0]];
  const closed=crossingClosed(f,ix),transition=closed?1:0;
  for(const side of [-1,1]){
    const post=add(c,mul(perp,side*9));
    const end=add(post,mul(d,side*4.3));
    m.line([post[0],closed?1.25:2.1,post[2]],[end[0],closed?1.25:5.2,end[2]],.19,.19,[.89,.29,.23]);
    m.box(post[0],2.5,post[2],.72,.8,.36,[.19,.23,.26]);
    m.box(post[0],2.6,post[2]+.22,.23,.23,.08,closed?[.97,.14,.12]:[.24,.85,.35]);
    if(closed)features.gatesClosed++;
    const direction=side===-1?1:-1,phase=(time*.45+(ix%5)*4)%60;
    const progress=side===-1?-32+phase:32-phase;
    const distance=closed?(side===-1?Math.min(progress,-13):Math.max(progress,13)):progress;
    if(Math.abs(distance)<37){const v=add(c,mul(perp,distance));drawCar(v[0],v[2],Math.atan2(perp[0]*direction,perp[2]*direction),false);}
  }
  features.crossings++;
 }
 const peopleColor=[[.38,.62,.68],[.71,.49,.35],[.66,.66,.47],[.35,.46,.55]];
 // Platform staff and commuters follow deterministic walking cycles instead
 // of random teleporting; figures remain safely on the platform side.
 for(const ix of [0,path.length-1]){
  if(Math.abs(ix-f.pos)>28)continue;
  const base=point(path,ix,anchor),other=point(path,ix===0?1:Math.max(0,path.length-2),anchor),d=norm(ix===0?sub(other,base):sub(base,other)),perp=[d[2],0,-d[0]];
  for(let n=0;n<(low?3:9);n++){
   const walk=Math.sin(time*(.3+n*.015)+n*2)*12,step=Math.sin(time*4+n)*.18,side=6.0+(n%3)*1.1;
   const q=add(base,add(mul(d,walk),mul(perp,side))),color=peopleColor[n%4];
   m.box(q[0],1.48,q[2],.55,.95,.4,color);
   m.cyl(q[0],2.16,q[2],.27,.42,[.78,.66,.53],'y',low?5:7);
   for(const s of [-1,1]){
     m.box(q[0]+s*.17,.55,q[2]+s*step,.17,.88,.18,[.19,.26,.30]);
     m.box(q[0]+s*.38,1.40,q[2]-s*step*.7,.14,.74,.16,color);
   }
   features.pedestrians++;features.stationActors++;
  }
 }
 // Precipitation exists only in the train-local viewport, so mobile and low
 // quality settings have bounded per-frame vertex budgets. No precipitation
 // inside the visual tunnel to avoid raining through its roof.
 const plan=worldPlan(f.path),inside=plan.tunnel&&f.pos>=plan.tunnel[0]&&f.pos<=plan.tunnel[1];
 if(!inside&&(env.weather==='rain'||env.weather==='snow')){
  const center=point(path,f.pos,anchor),count=low?26:env.weather==='rain'?105:78;
  for(let i=0;i<count;i++){
   const sx=(seed(i+17,5)*2-1)*55,sz=(seed(i+11,23)*2-1)*85,fall=(time*(env.weather==='rain'?19:3.2)+seed(i,43)*20)%21;
   const x=center[0]+sx,z=center[2]+sz,y=21-fall;
   if(env.weather==='rain'){m.box(x,y,z,.05,1.15,.05,[.66,.79,.9]);features.raindrops++;}
   else{m.box(x,y,z,.16,.16,.16,[.90,.94,.98]);features.snowflakes++;}
  }
 }
 return {mesh:m.a,features};
}
function cabMeshes(f){const m=new Mesh(),here=point(f.path,f.pos,f.anchor),yaw=f.yaw,c=Math.cos(yaw),s=Math.sin(yaw);
 const p=(x,y,z)=>[here[0]+x*c+z*s,y,here[2]-x*s+z*c];
 const box=(x,y,z,w,h,d,col)=>{const q=p(x,y,z);m.box(q[0],q[1],q[2],w,h,d,col,yaw);};
 const metal=[.22,.32,.35],rubber=[.12,.19,.21],glass=[.15,.38,.46],lit=[.68,.82,.58];
 // Hollow open-front cab: window remains unobstructed from the driver's seat.
 box(0,.73,0,3.03,.3,5.72,metal);box(0,4.29,0,3.06,.26,5.65,[.19,.27,.30]);
 for(const x of [-1.47,1.47]){box(x,1.65,0,.15,2.4,5.6,metal);box(x,3.19,0,.13,.16,5.6,metal);}
 for(const z of [-2.71,2.70]){box(-1.38,2.3,z,.21,3.6,.15,metal);box(1.38,2.3,z,.21,3.6,.15,metal);box(0,4.02,z,2.8,.26,.18,metal);}
 // Forward A pillars and wide windscreen mullions, no opaque front wall.
 for(const x of [-1.42,0,1.42])box(x,3.02,2.68,.14,2.05,.16,metal);
 box(0,1.92,2.62,2.82,.18,.16,metal);
 // Driver console with dashboard fascia, gauges and luminous displays.
 box(0,1.47,1.75,2.75,.77,1.19,[.12,.22,.26]);
 box(0,1.94,1.88,2.55,.15,.72,[.19,.33,.35]);
 for(let i=0;i<6;i++){const x=-1.02+i*.41;box(x,2.04,1.71,.28,.25,.07,[.075,.18,.2]);box(x,2.06,1.66,.10,.08,.065,i%2?lit:[.76,.69,.34]);}
 box(-.48,1.77,1.42,.34,.08,.23,[.56,.62,.62]);box(.42,1.77,1.42,.34,.08,.23,[.52,.65,.56]);
 for(const x of [-.48,.42]){box(x,2.01,1.3,.12,.52,.1,[.78,.64,.29]);box(x,2.25,1.31,.23,.1,.17,rubber);}
 // Cab seats with raised headrests and armrests.
 for(const x of [-.76,.78]){box(x,1.19,-1.13,.9,.3,.95,[.20,.27,.29]);box(x,1.75,-1.53,.85,1.25,.22,[.16,.25,.28]);box(x,2.42,-1.56,.7,.24,.28,[.15,.22,.24]);for(const side of [-1,1])box(x+side*.5,1.39,-1.16,.11,.22,.65,[.29,.35,.36]);box(x,.7,-1.18,.18,.5,.2,metal);}
 // Electrical panel, side lockers, overhead lighting and handrail.
 box(-1.27,2.05,-1.7,.18,1.3,1.15,[.14,.23,.27]);
 for(let i=0;i<7;i++)box(-1.17,1.64+i*.17,-1.9,.045,.07,.19,i%2?lit:[.71,.38,.26]);
 box(1.17,1.4,-1.95,.28,1.3,1.0,[.23,.3,.31]);box(0,4.07,-.1,.92,.13,1.1,[.82,.79,.64]);
 for(const x of [-1.12,1.12])box(x,2.55,-2.28,.08,2.2,.12,[.62,.67,.66]);
 // Floor walk strips, switches, vents.
 for(const x of [-.88,.88])box(x,.93,-.1,.14,.035,4.3,[.43,.49,.49]);
 for(let i=0;i<4;i++)box(0,2.11,2.17+i*.14,.9,.04,.04,[.53,.61,.58]);
 return m.a;}
function cameraPosition(f,dt){const yaw=f.yaw,co=Math.cos(yaw),si=Math.sin(yaw),here=point(f.path,f.pos,f.anchor),forward=[si,0,co],side=[co,0,-si];
 if(prefs.camera==='cab'){
 // Player can walk within the locomotive and look freely while the train moves.
 const walk=add(here,add(mul(side,prefs.walkX),mul(forward,prefs.walkZ+.45)));const eye=add(walk,[0,2.62,0]);const dir=[Math.sin(yaw+prefs.lookYaw)*Math.cos(prefs.lookPitch),Math.sin(prefs.lookPitch),Math.cos(yaw+prefs.lookYaw)*Math.cos(prefs.lookPitch)];return {eye,target:add(eye,mul(dir,20)),fov:clamp(69*prefs.zoom,45,100)};
 }
 if(prefs.camera==='chase'){const eye=add(here,add(add(mul(forward,-17),mul(side,13)),[0,9,0]));return {eye,target:add(here,add(mul(forward,3),[0,1.9,0])),fov:56};}
 const eye=[num(prefs.freeX,f.anchor[0]*9+20)-f.anchor[0]*9,num(prefs.freeY,10),num(prefs.freeZ,-f.anchor[1]*9+20)+f.anchor[1]*9];
 const dir=[Math.sin(prefs.freeYaw)*Math.cos(prefs.freePitch),Math.sin(prefs.freePitch),Math.cos(prefs.freeYaw)*Math.cos(prefs.freePitch)];
 return {eye,target:add(eye,mul(dir,40)),fov:68};
}
function applyKey(dt){if(!keys.size)return;const speed=dt*2.2;let change=false;
 if(prefs.camera==='cab'){
 if(keys.has('w')){prefs.walkZ=clamp(prefs.walkZ+speed,-2.1,2.0);change=true;}if(keys.has('s')){prefs.walkZ=clamp(prefs.walkZ-speed,-2.1,2.0);change=true;}if(keys.has('a')){prefs.walkX=clamp(prefs.walkX-speed,-1.08,1.08);change=true;}if(keys.has('d')){prefs.walkX=clamp(prefs.walkX+speed,-1.08,1.08);change=true;}
 }else if(prefs.camera==='free'){
 const pace=dt*(keys.has('shift')?65:22),sy=Math.sin(prefs.freeYaw),cy=Math.cos(prefs.freeYaw);
 if(keys.has('w')){prefs.freeX+=sy*pace;prefs.freeZ+=cy*pace;change=true;}
 if(keys.has('s')){prefs.freeX-=sy*pace;prefs.freeZ-=cy*pace;change=true;}
 if(keys.has('a')){prefs.freeX-=cy*pace;prefs.freeZ+=sy*pace;change=true;}
 if(keys.has('d')){prefs.freeX+=cy*pace;prefs.freeZ-=sy*pace;change=true;}
 if(keys.has('q')){prefs.freeY=clamp(prefs.freeY-pace,1.7,150);change=true;}
 if(keys.has('e')){prefs.freeY=clamp(prefs.freeY+pace,1.7,150);change=true;}
 }if(change&&Math.floor(performance.now()/1500)!==Math.floor((performance.now()-dt*1000)/1500))save();}
function active(){const root=document.getElementById('railTrafficOverlay');return root&&!root.hidden&&T()?.state()?.visualMode==='train'&&canvas&&canvas.isConnected;}
function draw(t){raf=requestAnimationFrame(draw);if(!active()||!graphics)return;if(t-last<(prefs.quality==='low'?48:prefs.quality==='ultra'?19:30))return;const dt=Math.min(.15,(t-last)/1000||0);last=t;animationTime+=dt;applyKey(dt);drawSamples++;if(t-fpsAt>1000){fpsMeter=Math.round(drawSamples*1000/Math.max(1,t-fpsAt));drawSamples=0;fpsAt=t;}
 const j=current();const f=followTrain(j);if(!f){return;}
 const gl=graphics.gl,scale=Math.min(prefs.quality==='low'?1:prefs.quality==='high'?1.5:2,window.devicePixelRatio||1),w=Math.max(2,Math.round(canvas.clientWidth*scale)),h=Math.max(2,Math.round(canvas.clientHeight*scale));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}gl.viewport(0,0,w,h);
 const env=environment(),phys=P()?.read(j),dark=env.weather==='rain'||env.weather==='snow';const fog=env.weather==='fog'?[.52,.58,.59]:env.lighting==='night'?[.085,.13,.22]:env.lighting==='sunset'?[.56,.43,.38]:dark?[.32,.41,.46]:[.54,.7,.76];gl.clearColor(...fog,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(graphics.program);
 const cam=cameraPosition(f,dt);gl.uniformMatrix4fv(graphics.uniforms.pr,false,perspective(cam.fov*Math.PI/180,w/h,.08,1500));gl.uniformMatrix4fv(graphics.uniforms.vi,false,look(cam.eye,cam.target));gl.uniform3fv(graphics.uniforms.fog,new Float32Array(fog));gl.uniform1f(graphics.uniforms.distance,env.weather==='fog'?115:prefs.quality==='low'?260:470);gl.uniform3fv(graphics.uniforms.sun,new Float32Array(env.lighting==='night'?[.15,.65,-.3]:env.lighting==='sunset'?[.7,.45,.1]:[.48,1,.3]));gl.uniform1f(graphics.uniforms.ambient,env.lighting==='night'?.30:env.lighting==='sunset'?.49:.60);
 const cache=`${j.id}:${f.path.length}:${Math.floor(f.pos/3)}:${prefs.quality}:${env.season}:${env.weather==='snow'}:${(N()?.state()?.doubleTracks||[]).length}:${(N()?.state()?.signals||[]).length}:${(N()?.state()?.tracks||[]).length}`;
 if(cache!==cacheKey){cacheKey=cache;cached=staticScene(f);}graphics.draw(cached,graphics.staticB);
 const moving=new Mesh();moving.a=trainMeshes(f,animationTime,prefs.camera==='cab');if(prefs.camera==='cab')moving.a.push(...cabMeshes(f));moving.a.push(...switchAnimation(f,animationTime));moving.a.push(...stationAnimation(f,animationTime));const life=lifeMeshes(f,animationTime,env);moving.a.push(...life.mesh);lastLifeFeatures=life.features;graphics.draw(moving.a,graphics.dynamicB);updateAmbience(env,num(phys?.speed));
 const stats=document.getElementById('rail48-hud');if(stats&&t-(stats._update||0)>230){stats._update=t;const d=D()?.trainStatus?.(j.id),t47=P()?.read(j),aspect=T()?.aspectFor(j)?.color||'green';stats.innerHTML=`<span><small>TRAIN</small><b>#${safe(j.id)}</b></span><span><small>SPEED</small><b>${num(t47?.speed||d?.speed).toFixed(0)} <i>km/h</i></b></span><span><small>LIMIT</small><b>${d?.limit??80} <i>km/h</i></b></span><span><small>SIGNAL</small><b class="aspect-${safe(aspect)}">${safe(aspect.toUpperCase())}</b></span><span><small>WAGONS</small><b>${(f.n.wagonIds||[]).length}</b></span><span><small>ROUTE</small><b>${Math.round(f.pos/Math.max(1,f.path.length-1)*100)}%</b></span><span><small>LANDSCAPE</small><b>${worldPlan(f.path).tunnel&&f.pos>=worldPlan(f.path).tunnel[0]&&f.pos<=worldPlan(f.path).tunnel[1]?'TUNNEL':worldPlan(f.path).bridge&&f.pos>=worldPlan(f.path).bridge[0]&&f.pos<=worldPlan(f.path).bridge[1]?'BRIDGE':'COUNTRYSIDE'}</b></span><span><small>SEASON</small><b>${safe(env.season.toUpperCase())}</b></span><span><small>WEATHER</small><b>${safe(env.weather.toUpperCase())}</b></span><span><small>RENDER</small><b>${fpsMeter} <i>FPS</i></b></span>`;}
}
function drawButtons(){const host=document.querySelector('.rail48-shell');if(!host)return;host.querySelectorAll('[data-rail48-camera]').forEach(b=>{b.classList.toggle('active',b.dataset.rail48Camera===prefs.camera);b.setAttribute('aria-pressed',String(b.dataset.rail48Camera===prefs.camera));});host.querySelector('[data-rail48-quality]')?.setAttribute('aria-label',`Render quality ${prefs.quality}`);const q=host.querySelector('[data-rail48-quality]');if(q)q.textContent='⚙ '+prefs.quality.toUpperCase();const light=host.querySelector('[data-rail49-light]');if(light)light.value=prefs.lighting;const weather=host.querySelector('[data-rail51-weather]');if(weather)weather.value=prefs.weather;const season=host.querySelector('[data-rail51-season]');if(season)season.value=prefs.season;const audio=host.querySelector('[data-rail51-audio]');if(audio){audio.textContent=prefs.ambience?'🔊 Ambience On':'🔇 Ambience Off';audio.setAttribute('aria-pressed',String(prefs.ambience));}const h=host.querySelector('.rail48-modehint');if(h)h.textContent=prefs.camera==='cab'?'Drag to look · WASD to walk inside the cab · pinch to zoom':prefs.camera==='chase'?'External camera follows the live locomotive':'Drag to look · WASD to fly · Q/E vertical · Shift faster';}
function ensure(){if(canvas&&graphics)return true;
 canvas=document.createElement('canvas');canvas.className='rail48-canvas';canvas.setAttribute('aria-label','Interactive WebGL 3D railway scene generated from live track and freight train');canvas.tabIndex=0;
 graphics=engine(canvas);if(!graphics){canvas=null;return false;}
 canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId);canvas.focus({preventScroll:true});});
 canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag={x:e.clientX,y:e.clientY};if(prefs.camera==='cab'){prefs.lookYaw=clamp(prefs.lookYaw-dx*.005,-2.1,2.1);prefs.lookPitch=clamp(prefs.lookPitch-dy*.004,-.72,.72);}else{prefs.freeYaw-=dx*.006;prefs.freePitch=clamp(prefs.freePitch-dy*.004,-1.4,1.4);}drawButtons();});
 canvas.addEventListener('pointerup',()=>{drag=null;save();});canvas.addEventListener('pointercancel',()=>drag=null);
 canvas.addEventListener('wheel',e=>{e.preventDefault();if(prefs.camera==='cab')prefs.zoom=clamp(prefs.zoom+Math.sign(e.deltaY)*.1,.7,1.7);else if(prefs.camera==='free'){const step=Math.sign(e.deltaY)*-5;prefs.freeX+=Math.sin(prefs.freeYaw)*step;prefs.freeZ+=Math.cos(prefs.freeYaw)*step;}else prefs.orbitDistance=clamp(prefs.orbitDistance+Math.sign(e.deltaY)*5,9,210);save();},{passive:false});
 canvas.addEventListener('keydown',e=>{if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight'].includes(e.code)){keys.add(e.key.toLowerCase());e.preventDefault();e.stopPropagation();}});canvas.addEventListener('keyup',e=>{keys.delete(e.key.toLowerCase());save();});canvas.addEventListener('blur',()=>keys.clear());
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();graphics=null;cacheKey='';});canvas.addEventListener('webglcontextrestored',()=>{graphics=engine(canvas);cacheKey='';});
 raf=requestAnimationFrame(draw);return true;
}
function mount(root){if(!root)return;state();if(!ensure()){const fallback=root.querySelector('.rail48-webgl-slot');if(fallback)fallback.innerHTML='<div class="rail48-unavailable"><b>WebGL unavailable</b><p>Enable hardware acceleration in your browser to use the 3D Railway World. The 2.5D simulator and all company operations are still available.</p></div>';return;}
 const slot=root.querySelector('.rail48-webgl-slot');if(!slot)return;if(canvas.parentElement!==slot)slot.appendChild(canvas);drawButtons();
 root.querySelectorAll('[data-rail48-camera]').forEach(b=>b.onclick=()=>{setCamera(b.dataset.rail48Camera);});root.querySelector('[data-rail48-quality]')?.addEventListener('click',()=>setQuality(prefs.quality==='low'?'high':prefs.quality==='high'?'ultra':'low'));const light=root.querySelector('[data-rail49-light]');if(light)light.onchange=()=>setLighting(light.value);const weather=root.querySelector('[data-rail51-weather]');if(weather)weather.onchange=()=>setWeather(weather.value);const season=root.querySelector('[data-rail51-season]');if(season)season.onchange=()=>setSeason(season.value);const audio=root.querySelector('[data-rail51-audio]');if(audio)audio.onclick=()=>setAmbience(!prefs.ambience);
 root.querySelector('[data-rail48-reset]')?.addEventListener('click',()=>{prefs.walkX=prefs.walkZ=prefs.lookYaw=prefs.lookPitch=0;prefs.orbitYaw=.6;prefs.orbitPitch=.38;prefs.orbitDistance=40;if(prefs.camera==='free'){prefs.camera='chase';setCamera('free');}save();canvas.focus();});
 root.querySelectorAll('[data-rail48-walk]').forEach(b=>{let timer=null;const k=b.dataset.rail48Walk;const stop=()=>{keys.delete(k);clearInterval(timer);timer=null;};b.addEventListener('pointerdown',e=>{e.preventDefault();keys.add(k);b.setPointerCapture?.(e.pointerId);});b.addEventListener('pointerup',stop);b.addEventListener('pointercancel',stop);b.addEventListener('pointerleave',stop);});
}
function detach(){stopAmbience();if(canvas&&canvas.parentElement)canvas.remove();keys.clear();drag=null;}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAmbience();else if(prefs.ambience)resumeAmbience();});
function view(){return `<div class="rail48-shell"><div class="rail48-toolbar"><strong>DOCKLINE 3D <span>v6.52 / RAILWAY & PASSENGERS</span></strong><div class="rail48-camera-actions"><button data-rail48-camera="cab" type="button">🚆 Cab interior</button><button data-rail48-camera="chase" type="button">🎥 Follow</button><button data-rail48-camera="free" type="button">🧭 Free camera</button><button data-rail48-reset type="button" title="Reset camera">↺ Reset</button><button data-rail48-quality type="button" title="Cycle Low, High, Ultra rendering quality">⚙ HIGH</button><label class="rail49-light-wrap">Lighting <select data-rail49-light aria-label="Railway lighting"><option value="auto">Auto day/night</option><option value="day">Day</option><option value="sunset">Sunset</option><option value="night">Night</option></select></label><label class="rail51-select">Weather <select data-rail51-weather aria-label="3D railway weather"><option value="auto">Auto</option><option value="clear">Clear</option><option value="rain">Rain</option><option value="snow">Snow</option><option value="fog">Fog</option></select></label><label class="rail51-select">Season <select data-rail51-season aria-label="3D railway season"><option value="auto">Auto</option><option value="spring">Spring</option><option value="summer">Summer</option><option value="autumn">Autumn</option><option value="winter">Winter</option></select></label><button data-rail51-audio type="button" aria-pressed="false">🔇 Ambience Off</button></div></div><div class="rail48-stage"><div class="rail48-webgl-slot"></div><div id="rail48-hud" class="rail48-hud" aria-live="off"></div><div class="rail48-mobile-walk" aria-label="Walk in cab"><button data-rail48-walk="w">▲</button><div><button data-rail48-walk="a">◀</button><button data-rail48-walk="s">▼</button><button data-rail48-walk="d">▶</button></div></div><div class="rail48-credit">3D WORLD · TRAFFIC · STATION LIFE · LIVE FREIGHT</div></div><div class="rail48-modehint">Drag to look · WASD to move</div></div>`;}
window.DocklineRail3D={Mesh,perspective,look,view,mount,detach,state,setCamera,setQuality,setLighting,setWeather,setSeason,setAmbience,effectiveWeather:()=>{const w=environment().weather;return w==='snow'?'snow':w==='rain'?'rain':'clear';},environment,crossings,crossingClosed,lifeMeshes,lifeMetrics:()=>({...lastLifeFeatures}),followTrain,engine,parse,point,staticScene,trainMeshes,webglAvailable:()=>{if(glSupport!==null)return glSupport;const c=document.createElement('canvas'),gl=c.getContext('webgl2')||c.getContext('webgl');glSupport=!!gl;gl?.getExtension('WEBGL_lose_context')?.loseContext();return glSupport;},getCanvas:()=>canvas,metrics:()=>graphics?.metrics?.(),environmentMetrics:()=>({...lastEnvironmentFeatures}),worldPlan,nearestTrack,landHeight};
})();

