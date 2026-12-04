/* Quantum Observatory shared station engine.
   A station page calls QO.station(cfg). See stations/05-double-slit for a full example. */
(function(){
'use strict';
const QO=window.QO={};
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
QO.$=$;QO.$$=$$;
const esc=QO.esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
QO.reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const me_src=document.currentScript&&document.currentScript.src;
QO.root=me_src?new URL('..',me_src).href:'../../';

QO.acts=['Cracks in classical physics','The wave function','Strange behaviour','Atoms and spin','The deep end'];
QO.stations=[
 [1,'blackbody','Blackbody radiation',1],[2,'photoelectric','The photoelectric effect',1],[3,'atomic-spectra','Atomic spectra and the Bohr model',1],[4,'matter-waves','Matter waves',1],
 [5,'double-slit','The double-slit experiment',2],[6,'born-rule','The wave function and the Born rule',2],[7,'schrodinger','The Schrödinger equation',2],[8,'particle-in-a-box','The particle in a box',2],
 [9,'uncertainty','The uncertainty principle',3],[10,'superposition','Superposition',3],[11,'measurement','Measurement and collapse',3],[12,'tunnelling','Quantum tunnelling',3],[13,'harmonic-oscillator','The quantum harmonic oscillator',3],
 [14,'hydrogen','Hydrogen orbitals',4],[15,'spin','Spin and the Stern–Gerlach experiment',4],[16,'pauli','Pauli exclusion and the periodic table',4],
 [17,'entanglement','Entanglement',5],[18,'bell','Bell\'s theorem',5],[19,'decoherence','Decoherence',5],[20,'qubits','Qubits and quantum gates',5]
].map(([n,slug,title,act])=>({n,slug,title,act,dir:String(n).padStart(2,'0')+'-'+slug}));
QO.url=s=>QO.root+'stations/'+s.dir+'/index.html';
QO.home=()=>QO.root+'index.html';
QO.toolkit=[['complex','Complex numbers and phase'],['linalg','Vectors, matrices and eigenvalues'],['dirac','Dirac notation and Hilbert space'],['diffeq','Differential equations'],['fourier','Fourier transforms'],['probability','Probability and statistics'],['tensor','Tensor products']]
 .map(([slug,title],i)=>({n:'T'+(i+1),idx:i,slug,title,dir:(i+1)+'-'+slug,tk:true}));
QO.tkUrl=s=>QO.root+'toolkit/'+s.dir+'/index.html';
QO.link=s=>s.tk?QO.tkUrl(s):QO.url(s);
QO.needs={'blackbody':['probability'],'matter-waves':['complex'],'double-slit':['complex','fourier'],'born-rule':['complex','probability'],'schrodinger':['diffeq','complex'],'particle-in-a-box':['diffeq'],'uncertainty':['fourier','probability'],
 'superposition':['dirac','linalg'],'measurement':['dirac','probability'],'tunnelling':['diffeq'],'harmonic-oscillator':['diffeq','linalg'],'hydrogen':['diffeq'],'spin':['linalg','dirac'],'pauli':['tensor'],
 'entanglement':['tensor','dirac'],'bell':['probability','tensor'],'decoherence':['linalg','probability'],'qubits':['linalg','dirac','tensor']};

QO.store=ns=>({get(k,d){try{const v=localStorage.getItem('qo.'+ns+'.'+k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem('qo.'+ns+'.'+k,JSON.stringify(v));}catch(e){}}});
const gstore=QO.store('global');
QO.progress=()=>gstore.get('progress',{});
QO.markDone=(slug,score,total)=>{const p=QO.progress();const prev=p[slug]||{};p[slug]={score:Math.max(score,prev.score||0),total,done:prev.done||score>=Math.ceil(total*.8)};gstore.set('progress',p);return p[slug];};

/* ---------- maths rendering (KaTeX → native MathML) ---------- */
const MAC={},COL={};
function tex(s,display){if(!window.katex)return `<code>${esc(s)}</code>`;try{return katex.renderToString(s,{output:'mathml',displayMode:!!display,throwOnError:false,strict:false,macros:MAC});}catch(e){return `<code>${esc(s)}</code>`;}}
QO.tex=tex;
function md(h){return String(h).replace(/\$\$([\s\S]+?)\$\$/g,(_,t)=>`<div class="eq">${tex(t,true)}</div>`).replace(/\$([^$\n]+?)\$/g,(_,t)=>tex(t,false));}
QO.md=md;
function tagMath(root){$$('[mathcolor]',root).forEach(el=>{const k=COL[el.getAttribute('mathcolor').toLowerCase()];if(k)el.setAttribute('data-h',k);});}

/* ---------- helpers for sims ---------- */
QO.rand=()=>Math.random();
QO.gauss=()=>{let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);};
QO.hex=c=>parseInt(c.replace('#',''),16);
/** text label sprite */
QO.label=function(T,text,color,size){const c=document.createElement('canvas'),g=c.getContext('2d'),fs=64;g.font=`600 ${fs}px Outfit, system-ui, sans-serif`;const w=Math.ceil(g.measureText(text).width)+24;c.width=w;c.height=fs+24;g.font=`600 ${fs}px Outfit, system-ui, sans-serif`;g.fillStyle=color||'#eaf0ff';g.textBaseline='middle';g.fillText(text,12,c.height/2);
 const tx=new T.CanvasTexture(c);tx.minFilter=T.LinearFilter;const s=new T.Sprite(new T.SpriteMaterial({map:tx,transparent:true,depthWrite:false}));const h=size||.5;s.scale.set(h*w/c.height,h,1);return s;};
/** cylinder between two points */
QO.rod=function(T,a,b,r,color,opacity){const v=new T.Vector3().subVectors(b,a),L=Math.max(1e-6,v.length());const m=new T.Mesh(new T.CylinderGeometry(r,r,L,12),new T.MeshBasicMaterial({color,transparent:opacity!=null,opacity:opacity==null?1:opacity}));m.position.copy(a).addScaledVector(v,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;};
/** arrow object with set(direction vector, length) */
QO.arrow=function(T,color,r){r=r||.06;const g=new T.Group(),mat=new T.MeshBasicMaterial({color,transparent:true,opacity:1});const sh=new T.Mesh(new T.CylinderGeometry(r,r,1,12),mat),hd=new T.Mesh(new T.ConeGeometry(r*2.6,r*7,16),mat);g.add(sh,hd);
 g.set=(v,len)=>{const L=len==null?v.length():len,d=v.clone().normalize();const sl=Math.max(.001,L-r*7);sh.scale.y=sl;sh.position.set(0,sl/2,0);hd.position.set(0,sl+r*3.5,0);g.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.lengthSq()?d:new T.Vector3(0,1,0));g.visible=L>.01;};g.mat=mat;return g;};
/** phase colour for a complex value */
QO.phaseRGB=function(re,im,out){const h=(Math.atan2(im,re)/(2*Math.PI)+1)%1;const f=n=>{const k=(n+h*6)%6;return 1-Math.max(0,Math.min(k,4-k,1));};out[0]=.25+.7*f(5);out[1]=.25+.7*f(3);out[2]=.25+.7*f(1);return out;};
/** twisted ribbon for a complex wavefunction along x: base at (x,y0,0), tip at (x, y0+re*sy, -im*sy) */
QO.ribbon=function(T,n,opt){opt=opt||{};const pos=new Float32Array(n*6),col=new Float32Array(n*6),idx=[];for(let i=0;i<n-1;i++){const a=2*i;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.setIndex(idx);
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:opt.opacity||.92,depthWrite:false}));mesh.frustumCulled=false;const c=[0,0,0];
 mesh.update=(xs,re,im,sy,y0,mono)=>{y0=y0||0;for(let i=0;i<n;i++){const k=i*6,x=xs[i];pos[k]=x;pos[k+1]=y0;pos[k+2]=0;pos[k+3]=x;pos[k+4]=y0+re[i]*sy;pos[k+5]=-im[i]*sy;
   if(mono){col[k]=col[k+3]=mono[0];col[k+1]=col[k+4]=mono[1];col[k+2]=col[k+5]=mono[2];}else{QO.phaseRGB(re[i],im[i],c);col[k]=c[0]*.55;col[k+1]=c[1]*.55;col[k+2]=c[2]*.55;col[k+3]=c[0];col[k+4]=c[1];col[k+5]=c[2];}}
  g.attributes.position.needsUpdate=true;g.attributes.color.needsUpdate=true;};return mesh;};
/** filled density curve in a vertical plane z=z0: from y0 up to y0+rho*s */
QO.fill=function(T,n,color,z0,opacity){const pos=new Float32Array(n*6),idx=[];for(let i=0;i<n-1;i++){const a=2*i;idx.push(a,a+1,a+2,a+1,a+3,a+2);}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(idx);
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:opacity||.55,depthWrite:false}));mesh.frustumCulled=false;
 mesh.update=(xs,rho,s,y0)=>{y0=y0||0;for(let i=0;i<n;i++){const k=i*6;pos[k]=xs[i];pos[k+1]=y0;pos[k+2]=z0||0;pos[k+3]=xs[i];pos[k+4]=y0+rho[i]*s;pos[k+5]=z0||0;}g.attributes.position.needsUpdate=true;};return mesh;};
/** Bloch sphere. Physics axes (x,y,z) map to three (x, z, -y) so that z points up. */
QO.toThree=(T,x,y,z)=>new T.Vector3(x,z,-y);
QO.bloch=function(T,R){R=R||3;const g=new T.Group();
 g.add(new T.Mesh(new T.SphereGeometry(R,40,28),new T.MeshBasicMaterial({color:0x5a6ad0,transparent:true,opacity:.07,depthWrite:false})));
 g.add(new T.Mesh(new T.SphereGeometry(R,24,16),new T.MeshBasicMaterial({color:0x6c7ad8,wireframe:true,transparent:true,opacity:.13})));
 const ring=(rx,ry,c)=>{const m=new T.Mesh(new T.TorusGeometry(R,.012,6,120),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.6}));m.rotation.set(rx,ry,0);g.add(m);};ring(Math.PI/2,0,0x8a96d0);ring(0,0,0x3a4680);ring(0,Math.PI/2,0x3a4680);
 const ax=(v,c)=>{g.add(QO.rod(T,v.clone().multiplyScalar(-1.15),v.clone().multiplyScalar(1.15),.012,c,.7));};const V=(x,y,z)=>QO.toThree(T,x,y,z);ax(V(R,0,0),0xff9b8a);ax(V(0,R,0),0x9bf0e4);ax(V(0,0,R),0xeaf0ff);
 const lab=(t,v,c)=>{const s=QO.label(T,t,c,.42);s.position.copy(v);g.add(s);};lab('|0⟩',V(0,0,R*1.28),'#eaf0ff');lab('|1⟩',V(0,0,-R*1.28),'#eaf0ff');lab('|+⟩',V(R*1.3,0,0),'#ffb4a8');lab('|−⟩',V(-R*1.3,0,0),'#ffb4a8');lab('|+i⟩',V(0,R*1.3,0),'#9bf0e4');
 const arrow=QO.arrow(T,0xffd166,.07);g.add(arrow);const tip=new T.Mesh(new T.SphereGeometry(.12,16,12),new T.MeshBasicMaterial({color:0xffd166}));g.add(tip);
 const proj=QO.rod(T,new T.Vector3(),new T.Vector3(0,1,0),.01,0xffd166,.35);g.add(proj);
 g.R=R;g.set=(x,y,z)=>{const v=V(x,y,z).multiplyScalar(R);arrow.set(v);tip.position.copy(v);tip.visible=v.length()>.05;
  const d=new T.Vector3(v.x,0,v.z),L=Math.abs(v.y);proj.visible=L>.02;proj.scale.y=L;proj.position.set(v.x,v.y/2,v.z);};
 g.arrow=arrow;g.V=V;return g;};
/** Crank–Nicolson solver for i dψ/dt = -½ψ'' + Vψ (ħ = m = 1), hard walls at both ends */
QO.CN=function(N,x0,x1,dt){const dx=(x1-x0)/(N-1),xs=new Float64Array(N),re=new Float64Array(N),im=new Float64Array(N),V=new Float64Array(N);for(let j=0;j<N;j++)xs[j]=x0+j*dx;
 const al=dt/(4*dx*dx),dr=new Float64Array(N),di=new Float64Array(N),cr=new Float64Array(N),ci=new Float64Array(N),pr=new Float64Array(N),pi=new Float64Array(N),dv=new Float64Array(N);
 function prep(){let cpr=0,cpi=0;for(let j=1;j<N-1;j++){dv[j]=dt/2*(1/(dx*dx)+V[j]);// den = (1 + i dv) - a*cp, a = -i al
   const ar=0,ai=-al;const mr=ar*cpr-ai*cpi,mi=ar*cpi+ai*cpr;const er=1-mr,ei=dv[j]-mi;dr[j]=er;di[j]=ei;const q=er*er+ei*ei;// cp = a/den
   cpr=(ar*er+ai*ei)/q;cpi=(ai*er-ar*ei)/q;cr[j]=cpr;ci[j]=cpi;}}
 function step(n){for(let s=0;s<n;s++){let ppr=0,ppi=0;for(let j=1;j<N-1;j++){// rhs = (1 - i dv)ψ + i al (ψl+ψr)
    const sr=re[j-1]+re[j+1],si=im[j-1]+im[j+1];let rr=re[j]+dv[j]*im[j]-al*si,ri=im[j]-dv[j]*re[j]+al*sr;
    // rhs - a*dp_prev, a=-i al: a*dp = (al*ppi, -al*ppr)
    rr-=al*ppi;ri+=al*ppr;const er=dr[j],ei=di[j],q=er*er+ei*ei;ppr=(rr*er+ri*ei)/q;ppi=(ri*er-rr*ei)/q;pr[j]=ppr;pi[j]=ppi;}
   let nr=0,ni=0;for(let j=N-2;j>=1;j--){const xr=pr[j]-(cr[j]*nr-ci[j]*ni),xi=pi[j]-(cr[j]*ni+ci[j]*nr);re[j]=xr;im[j]=xi;nr=xr;ni=xi;}re[0]=im[0]=re[N-1]=im[N-1]=0;}}
 const api={N,dx,xs,re,im,V,prep,step,
  norm(a,b){let s=0;for(let j=0;j<N;j++){if(a!=null&&xs[j]<a)continue;if(b!=null&&xs[j]>b)continue;s+=re[j]*re[j]+im[j]*im[j];}return s*dx;},
  gauss(xc,sig,k){for(let j=0;j<N;j++){const x=xs[j]-xc,A=Math.exp(-x*x/(4*sig*sig));re[j]=A*Math.cos(k*xs[j]);im[j]=A*Math.sin(k*xs[j]);}re[0]=im[0]=re[N-1]=im[N-1]=0;const s=Math.sqrt(api.norm());for(let j=0;j<N;j++){re[j]/=s;im[j]/=s;}},
  mean(){let s=0;for(let j=0;j<N;j++)s+=xs[j]*(re[j]*re[j]+im[j]*im[j]);return s*dx;},
  energy(){let s=0;for(let j=1;j<N-1;j++){const lr=(re[j+1]-2*re[j]+re[j-1])/(dx*dx),li=(im[j+1]-2*im[j]+im[j-1])/(dx*dx);s+=re[j]*(-.5*lr+V[j]*re[j])+im[j]*(-.5*li+V[j]*im[j]);}return s*dx;}};
 return api;};
/** 2D plot helpers */
QO.plotBg=function(g,W,H){g.clearRect(0,0,W,H);const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'rgba(8,11,28,0)');gr.addColorStop(.25,'rgba(8,11,28,.7)');gr.addColorStop(1,'rgba(8,11,28,.92)');g.fillStyle=gr;g.fillRect(0,0,W,H);};
QO.txt=function(g,s,x,y,c,al,sz){g.font=`${sz||12}px "IBM Plex Sans",system-ui,sans-serif`;g.fillStyle=c||'#a3aed0';g.textAlign=al||'left';g.textBaseline='middle';g.fillText(s,x,y);};
QO.line=function(g,pts,c,w,dash){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.strokeStyle=c;g.lineWidth=w||1.5;g.setLineDash(dash||[]);g.stroke();g.setLineDash([]);};
QO.wavelengthRGB=function(nm){let r=0,g=0,b=0;if(nm>=380&&nm<440){r=-(nm-440)/60;b=1;}else if(nm<490&&nm>=440){g=(nm-440)/50;b=1;}else if(nm<510&&nm>=490){g=1;b=-(nm-510)/20;}else if(nm<580&&nm>=510){r=(nm-510)/70;g=1;}else if(nm<645&&nm>=580){r=1;g=-(nm-645)/65;}else if(nm<=780&&nm>=645){r=1;}
 let f=1;if(nm>700)f=.3+.7*(780-nm)/80;else if(nm<420)f=.3+.7*(nm-380)/40;if(nm<380||nm>780)return null;return [r*f,g*f,b*f];};
QO.nmColor=function(nm){const c=QO.wavelengthRGB(nm);if(!c)return nm<380?'#c9b8ff':'#8a5a5a';return `rgb(${Math.round(c[0]*255)},${Math.round(c[1]*255)},${Math.round(c[2]*255)})`;};

/* ---------- narrator art ---------- */
const PHI=`<defs><linearGradient id="beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#38d9c6" stop-opacity=".5"/><stop offset="1" stop-color="#38d9c6" stop-opacity="0"/></linearGradient><pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="1.4" fill="#bffff6" opacity=".16"/></pattern>
<g id="phiArt"><path d="M28 142 L46 36 H74 L92 142Z" fill="url(#beam)"/><ellipse cx="60" cy="141" rx="34" ry="7" fill="#0e2c3a" stroke="#38d9c6" stroke-width="1.5"/><g class="float"><path d="M33 134 Q35 93 60 89 Q85 93 87 134Z" fill="#11414d" stroke="#8ff3e6" stroke-width="1.5"/><path d="M60 90 L51 113 L60 134 L69 113Z" fill="#0a2630" stroke="#8ff3e6" stroke-width="1.2"/><circle cx="76" cy="112" r="6" fill="#0a2630" stroke="#ffd166" stroke-width="1.2"/><text x="76" y="116" text-anchor="middle" font-size="10" fill="#ffd166" font-family="serif" font-style="italic">φ</text><rect x="55" y="78" width="10" height="12" rx="3" fill="#1a5361"/><circle cx="60" cy="58" r="22" fill="#1a5361" stroke="#a6faf0" stroke-width="1.5"/><path d="M38 54 Q28 32 45 35 Q43 19 58 28 Q65 12 73 28 Q88 20 83 38 Q96 40 84 56" fill="none" stroke="#dcfffb" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="51" cy="58" r="7.5" fill="#0d3540" stroke="#fff" stroke-width="1.6"/><circle cx="69" cy="58" r="7.5" fill="#0d3540" stroke="#fff" stroke-width="1.6"/><path d="M58.5 57 Q60 55 61.5 57" fill="none" stroke="#fff" stroke-width="1.4"/><circle cx="52" cy="58" r="2.2" fill="#eafffd"/><circle cx="70" cy="58" r="2.2" fill="#eafffd"/><ellipse class="mouth" cx="60" cy="72" rx="6" ry="1.6" fill="#eafffd"/><rect x="30" y="20" width="60" height="118" fill="url(#scan)"/></g></g></defs>`;
QO.PHI=PHI;
const LOGO=`<svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="11" fill="none" stroke="#38d9c6" stroke-width="2"/><ellipse cx="13" cy="13" rx="11" ry="4" fill="none" stroke="#ff6e5a" stroke-width="1.5" transform="rotate(35 13 13)"/><circle cx="13" cy="13" r="2.5" fill="#ffd166"/></svg>`;
QO.LOGO=LOGO;

/* ---------- speech ---------- */
const SS='speechSynthesis' in window?window.speechSynthesis:null;
let voices=[],keepU=[],speakGen=0,talkTimer=0,voiceOn=gstore.get('voice',true);
const talk=on=>$$('.phi').forEach(s=>s.classList.toggle('speaking',on));
function loadVoices(){try{voices=SS?SS.getVoices():[];}catch(e){voices=[];}vstat();}
function pickVoice(){const en=voices.filter(x=>/^en/i.test(x.lang)),pref=l=>en.filter(x=>x.lang.replace('_','-').toLowerCase().startsWith(l)),by=a=>a.find(x=>x.localService)||a[0];return by(pref('en-au'))||by(pref('en-gb'))||by(en)||null;}
function vstat(){const el=$('#vstat');if(!el)return;if(!SS){el.textContent='This browser has no speech support, so narration is shown as text only.';return;}const v=pickVoice();
 el.textContent=!voiceOn?'Voice is off. Narration is shown as text.':v?`Voice: ${v.name}. If you hear nothing, check your volume and that this tab isn't muted.`:voices.length?'Using your browser\'s default voice.':'No speech voices found on this device, so narration is shown as text.';}
function fake(text){talk(true);talkTimer=setTimeout(()=>talk(false),Math.min(7000,text.length*40));}
function speak(text){clearTimeout(talkTimer);const gen=++speakGen;if(!(voiceOn&&SS)){fake(text);return;}
 try{if(SS.speaking||SS.pending)SS.cancel();}catch(e){}
 const parts=(text.match(/[^.!?]+[.!?]*/g)||[text]).map(x=>x.trim()).filter(Boolean);
 setTimeout(()=>{if(gen!==speakGen)return;if(!voices.length)loadVoices();const v=pickVoice();keepU=[];
  parts.forEach((p,i)=>{const u=new SpeechSynthesisUtterance(p);if(v){u.voice=v;u.lang=v.lang;}else u.lang='en-AU';u.rate=1;u.pitch=1.05;
   if(i===0)u.onstart=()=>talk(true);u.onend=u.onerror=()=>{if(i===parts.length-1||gen!==speakGen)talk(false);};keepU.push(u);try{SS.resume();SS.speak(u);}catch(e){}});
  setTimeout(()=>{if(gen===speakGen&&!SS.speaking&&!SS.pending)fake(text);},1200);},80);}
function stopSpeech(){speakGen++;try{SS&&SS.cancel();}catch(e){}talk(false);}
if(SS){try{SS.addEventListener('voiceschanged',loadVoices);}catch(e){SS.onvoiceschanged=loadVoices;}}

/* ---------- the station ---------- */
QO.station=function(cfg){
 const tk=cfg.series==='toolkit',list=tk?QO.toolkit:QO.stations,me=list.find(s=>s.slug===cfg.slug),i=tk?me.idx:me.n-1,prev=list[i-1],next=list[i+1],st=QO.store((tk?'tk-':'')+cfg.slug),prog=QO.progress(),pkey=(tk?'tk-':'')+cfg.slug,L=QO.link;
 const needs=tk?[]:(QO.needs[cfg.slug]||[]).map(k=>QO.toolkit.find(t=>t.slug===k));
 const P=Object.assign({},cfg.params||{}),sym=cfg.sym||{};
 for(const k in sym){const s=sym[k];MAC['\\K'+k]=`\\textcolor{${s.c.toLowerCase()}}{${s.tex}}`;COL[s.c.toLowerCase()]=k;}
 document.head.insertAdjacentHTML('beforeend',`<style>${Object.entries(sym).map(([k,s])=>`.k-${k}{color:${s.c}}`).join('')}</style>`);
 document.title='Quantum Observatory: '+(cfg.short||me.title);
 const ctl=c=>{const s=sym[c.sym],col=c.color||(s&&s.c)||'#ff6e5a',lab=(s?`<span class="k-${c.sym}">${tex(s.tex)}</span> `:'')+esc(c.label);
  if(c.type==='select')return `<div class="sl"><label for="c-${c.k}"><span>${lab}</span></label><select id="c-${c.k}">${c.opts.map(o=>`<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select></div>`;
  return `<div class="sl"><label for="c-${c.k}"><span>${lab}</span><b id="v-${c.k}"></b></label><input type="range" id="c-${c.k}" min="${c.min}" max="${c.max}" step="${c.step}" style="--c:${col}"></div>`;};
 const ph=cfg.plotH||0;
 const secs=[['watch','Watch'],['maths','The maths']].concat(cfg.derive?[['derive','Derive it']]:[]).concat([['myths',tk?'Common slips':'Myths'],['quiz','Checkpoint']]),sn=id=>secs.findIndex(x=>x[0]===id)+1;
 $('#app').innerHTML=`
<svg width="0" height="0" style="position:absolute" aria-hidden="true">${PHI}</svg>
<header class="top"><div class="wrap topin"><a class="brand" href="${QO.home()}">${LOGO}Quantum Observatory</a>
 <span class="jl">${tk?`Maths Toolkit · topic ${me.idx+1} of ${list.length}`:`Act ${me.act} · Station ${me.n} of 20`}</span>
 <nav class="journey" aria-label="${tk?'Toolkit topics':'All stations'}">${list.map(s=>{const pk=(tk?'tk-':'')+s.slug;return `<a href="${L(s)}" class="${s===me?'now':prog[pk]&&prog[pk].done?'done':''}" title="${s.n}. ${esc(s.title)}" aria-label="${tk?'Toolkit':'Station'} ${s.n}: ${esc(s.title)}"></a>`;}).join('')}</nav>
 <nav class="nav" aria-label="Station navigation">${prev?`<a href="${L(prev)}" title="${prev.n}. ${esc(prev.title)}">← ${esc(prev.title)}</a>`:''}<a href="${QO.home()}">Map</a>${next?`<a href="${L(next)}" title="${next.n}. ${esc(next.title)}">${esc(next.title)} →</a>`:tk?`<a href="${QO.url(QO.stations[0])}">Start the journey →</a>`:''}</nav></div></header>
<main class="wrap app">
 <div class="left"><div class="lab">
  <div class="ttl"><h1>${esc(me.title)}</h1><p>${cfg.lede}</p></div>
  <div class="scene" id="scene">
   <canvas id="gl" aria-label="${esc(cfg.sceneLabel||'3D simulation')}. Drag to rotate, double-click to reset the view."></canvas>
   <div class="chips"><span class="chip" id="chip"></span><span class="chip" id="hlChip" hidden></span></div>
   <div class="vbtns"><button class="vbtn" id="bigBtn" aria-pressed="false" title="Wide view: give the experiment the full width"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span id="bigLab">Wide view</span></button><button class="vbtn" id="fsBtn" title="Full screen (Esc to leave)"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 12h8M12 8v8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>Full screen</span></button></div>
   <span class="hint">Drag to orbit, double-click to reset</span>
   <div id="glfail" hidden>The 3D view needs WebGL and couldn't start in this browser. The guide, maths and quiz still work.</div>
  </div>
  ${ph?`<section class="readout" aria-label="${esc(cfg.plotLabel||'Readout')}">${cfg.plotLabel?`<div class="rlab">${esc(cfg.plotLabel)}</div>`:''}<canvas id="plot" aria-hidden="true" style="height:${ph}px"></canvas></section>`:''}
  <section class="ctrl" aria-label="Experiment controls">
   <div class="row">${(cfg.buttons||[]).map(b=>`<button class="btn${b.hot?' hot':''}" id="b-${b.id}"${b.toggle?' aria-pressed="false"':''}>${esc(b.label)}</button>`).join('')}
    ${cfg.modes?`<div class="seg" role="group" aria-label="${esc(cfg.modes.label||'View')}">${cfg.modes.opts.map(o=>`<button data-mode="${o[0]}" aria-pressed="false">${esc(o[1])}</button>`).join('')}</div>`:''}</div>
   ${(cfg.controls||[]).length?`<div class="sliders">${cfg.controls.map(ctl).join('')}</div>`:''}
   ${cfg.note?`<p class="note">${md(cfg.note)}</p>`:''}
  </section>
 </div></div>
 <article class="book" aria-label="${tk?'Topic':'Station'} notebook">
  <nav class="secnav" aria-label="Sections">${secs.map(([id,lab],k)=>`<a href="#s-${id}" data-sec="${id}">${k+1} ${lab}</a>`).join('')}</nav>
  <section class="sec" id="s-watch"><h2>${sn('watch')}. Watch it happen</h2>
   <div class="prof"><svg class="phi" viewBox="0 0 120 150" role="img" aria-label="Professor Phi, your holographic guide"><use href="#phiArt"/></svg><div class="bubble"><div class="who">Professor Phi <small id="stepof">your guide</small></div><div id="say" aria-live="polite"></div></div></div>
   <div class="row"><button class="btn" id="prev">Back</button><button class="btn hot" id="next">Start the tour</button><button class="btn" id="replay">Replay</button><button class="btn" id="voice" aria-pressed="true">Voice on</button></div>
   <ol class="tourlist" id="tourList"></ol>
   <p class="note">Narration uses your device's built-in voice, and every line is also shown as text. <span id="vstat"></span></p>
  </section>
  <section class="sec" id="s-maths"><h2>${sn('maths')}. The maths</h2>
   <div class="depth" role="group" aria-label="Maths depth">${(cfg.depthLabels||['Intuitive','Undergraduate','Advanced']).map((d,j)=>`<button data-depth="${j}">${d}</button>`).join('')}</div>
   ${needs.length?`<p class="note">Need a refresher? Maths Toolkit: ${needs.map(t=>`<a href="${QO.tkUrl(t)}">${esc(t.title)}</a>`).join(', ')}.</p>`:''}
   <p class="note">Hover or tap any coloured symbol to light it up in the experiment.</p>
   <div class="legend">${Object.entries(sym).map(([k,s])=>`<button data-h="${k}"><span class="k-${k}">${tex(s.tex)}</span>${esc(s.name)}</button>`).join('')}</div>
   <div data-level="0">${md(cfg.maths[0])}</div>
   <div data-level="1" hidden>${md(cfg.maths[1])}</div>
   <div data-level="2" hidden>${md(cfg.maths[2])}</div>
  </section>
  ${cfg.derive?`<section class="sec" id="s-derive"><h2>${sn('derive')}. ${esc(cfg.deriveTitle||'Derive it yourself')}</h2><ol class="steps" id="steps"></ol><div class="row"><button class="btn hot" id="stepNext">Next step</button><button class="btn" id="stepReset">Start over</button></div></section>`:''}
  <section class="sec" id="s-myths"><h2>${sn('myths')}. ${tk?'Common slips':'Common misconceptions'}</h2>${cfg.myths.map(m=>`<div class="myth"><h3>${md(m[0])}</h3><p>${md(m[1])}</p></div>`).join('')}</section>
  <section class="sec" id="s-quiz"><h2>${sn('quiz')}. Checkpoint</h2><p class="note">Score ${Math.ceil(cfg.quiz.length*.8)} out of ${cfg.quiz.length} to complete the ${tk?'topic':'station'}. Answers are saved on this device.</p><div id="quiz"></div><div class="score" id="score"></div><button class="btn" id="quizReset">Try again</button></section>
 </article>
</main>
<p class="wrap foot">Quantum Observatory, ${tk?'Maths Toolkit topic '+(me.idx+1)+' of 7':'Station '+me.n+' of 20'}.${cfg.foot?' '+cfg.foot:''}</p>`;
 tagMath(document);

 /* state API for sims */
 let sim=null,hl=null,plotDirty=true,three=null;
 const S={P,cfg,st,reduce:QO.reduce,me,
  set(k,v,quiet){P[k]=v;syncCtl(k);if(!quiet&&sim&&sim.param)sim.param(k,v);refresh();},
  chip(t){$('#chip').textContent=t||'';},
  dirty(){plotDirty=true;},
  btn(id,label,pressed){const b=$('#b-'+id);if(!b)return;if(label!=null)b.textContent=label;if(pressed!=null)b.setAttribute('aria-pressed',pressed);},
  tab:id=>setTab(id),ping:id=>{const a=$(`.secnav [data-sec="${id==='guide'?'watch':id}"]`);if(a)a.classList.add('ping');},
  get hl(){return hl;},get three(){return three;}};
 QO.S=S;
 function syncCtl(k){const c=(cfg.controls||[]).find(c=>c.k===k);if(c){const el=$('#c-'+k);if(el&&String(el.value)!==String(P[k]))el.value=P[k];const v=$('#v-'+k);if(v)v.textContent=c.fmt?c.fmt(P[k],P):P[k];}
  if(cfg.modes&&cfg.modes.k===k)$$('.seg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===String(P[k])));}
 function refresh(){if(cfg.live){const L=cfg.live(P,S);for(const k in L)$$(`[data-live="${k}"]`).forEach(e=>e.textContent=L[k]);}if(hl)setHL(hl);plotDirty=true;}
 (cfg.controls||[]).forEach(c=>{const el=$('#c-'+c.k);el.addEventListener(c.type==='select'?'change':'input',()=>{const v=c.type==='select'?(isNaN(+el.value)||el.value===''?el.value:+el.value):+el.value;S.set(c.k,v);});syncCtl(c.k);});
 if(cfg.modes){$$('.seg button').forEach(b=>b.onclick=()=>S.set(cfg.modes.k,b.dataset.mode));syncCtl(cfg.modes.k);}
 (cfg.buttons||[]).forEach(b=>{$('#b-'+b.id).onclick=()=>b.on&&b.on(S);});

 /* highlighting */
 function setHL(k){hl=k||null;if(sim&&sim.hl)sim.hl(hl);const c=$('#hlChip');const s=hl&&sym[hl];if(s){c.hidden=false;c.textContent=s.tip?s.tip(P):s.name;}else c.hidden=true;$$('[data-h]').forEach(e=>e.classList.toggle('hl',e.dataset.h===hl));plotDirty=true;}
 S.setHL=setHL;
 document.addEventListener('pointerover',e=>{const h=e.target.closest&&e.target.closest('[data-h]');if(h)setHL(h.dataset.h);});
 document.addEventListener('pointerout',e=>{const h=e.target.closest&&e.target.closest('[data-h]');if(h&&!(e.relatedTarget&&e.relatedTarget.closest&&e.relatedTarget.closest('[data-h]')))setHL(null);});
 document.addEventListener('click',e=>{const h=e.target.closest&&e.target.closest('[data-h]');if(h&&e.pointerType&&e.pointerType!=='mouse')setHL(hl===h.dataset.h?null:h.dataset.h);});
 document.addEventListener('focusin',e=>{if(e.target.dataset&&e.target.dataset.h)setHL(e.target.dataset.h);});

 /* view size: wide view and full screen */
 const setWide=on=>{document.body.classList.toggle('wide',on);$('#bigBtn').setAttribute('aria-pressed',on);$('#bigLab').textContent=on?'Side-by-side':'Wide view';gstore.set('wide',on);};
 $('#bigBtn').onclick=()=>setWide(!document.body.classList.contains('wide'));setWide(!!gstore.get('wide',false));
 $('#fsBtn').onclick=()=>{const el=$('#scene');try{if(document.fullscreenElement)document.exitFullscreen();else{const r=el.requestFullscreen&&el.requestFullscreen();if(r&&r.catch)r.catch(()=>setWide(true));setTimeout(()=>{if(!document.fullscreenElement)setWide(true);},600);}}catch(e){setWide(true);}};
 document.addEventListener('fullscreenchange',()=>{$('#fsBtn span').textContent=document.fullscreenElement?'Exit full screen':'Full screen';});
 /* notebook sections and depth */
 function setTab(id){const el=$('#s-'+(id==='guide'?'watch':id));if(el)el.scrollIntoView({behavior:QO.reduce?'auto':'smooth',block:'start'});}
 const navA=$$('.secnav a');navA.forEach(a=>a.addEventListener('click',()=>a.classList.remove('ping')));
 try{const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){const id=e.target.id.slice(2);navA.forEach(a=>{const on=a.dataset.sec===id;a.classList.toggle('on',on);if(on){a.setAttribute('aria-current','true');a.classList.remove('ping');}else a.removeAttribute('aria-current');});}});},{rootMargin:'-20% 0px -70% 0px'});$$('.sec').forEach(x=>io.observe(x));}catch(e){}
 function setDepth(d){$$('[data-depth]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.depth===d));$$('[data-level]').forEach(p=>p.hidden=+p.dataset.level!==d);gstore.set('depth',d);}
 $$('[data-depth]').forEach(b=>b.onclick=()=>setDepth(+b.dataset.depth));
 setDepth(gstore.get('depth',0));

 /* derivation */
 if(cfg.derive){const steps=cfg.derive;let step=st.get('step',0),solved=st.get('solved',false);if(step>=steps.length)step=0;
  const qi=steps.findIndex(s=>s.q);
  const render=()=>{$('#steps').innerHTML=steps.slice(0,step+1).map(s=>`<li><div>${md(s.t)}</div>${s.m?`<div class="eq">${tex(s.m,true)}</div>`:''}${s.q?`<div class="opts">${s.q.o.map((o,j)=>`<button data-q="${j}" class="${solved&&j===s.q.a?'right':''}">${md(o)}</button>`).join('')}</div><div class="fb" id="qfb">${solved?md(s.q.ok):''}</div>`:''}</li>`).join('');tagMath($('#steps'));
   const cur=steps[step],nb=$('#stepNext');nb.disabled=step>=steps.length-1||(cur.q&&!solved);nb.textContent=step>=steps.length-1?'Derivation complete':cur.q&&!solved?'Answer to continue':'Next step';
   $$('#steps [data-q]').forEach(b=>b.onclick=()=>{const q=steps[qi].q,j=+b.dataset.q;if(j===q.a){solved=true;st.set('solved',true);render();}else{b.classList.add('wrong');$('#qfb').innerHTML=md(q.no);tagMath($('#qfb'));}});};
  $('#stepNext').onclick=()=>{if(step<steps.length-1){step++;st.set('step',step);render();}};
  $('#stepReset').onclick=()=>{step=0;solved=false;st.set('step',0);st.set('solved',false);render();};render();}

 /* quiz */
 let ans=st.get('quiz',{});const Q=cfg.quiz,need=Math.ceil(Q.length*.8);
 function renderQuiz(){$('#quiz').innerHTML=Q.map((x,i)=>{const got=ans[i];return `<div class="q"><p>${i+1}. ${md(x.q)}</p><div class="opts">${x.o.map((o,j)=>`<button data-i="${i}" data-j="${j}" ${got!=null?'disabled':''} class="${got!=null&&j===x.a?'right':got===j?'wrong':''}">${md(o)}</button>`).join('')}</div>${got!=null?`<div class="fb">${got===x.a?'Correct. ':'Not quite. '}${md(x.e)}</div>`:''}</div>`;}).join('');tagMath($('#quiz'));
  $$('#quiz [data-i]').forEach(b=>b.onclick=()=>{ans[+b.dataset.i]=+b.dataset.j;st.set('quiz',ans);renderQuiz();});
  const done=Object.keys(ans).length,sc=Q.reduce((s,x,i)=>s+(ans[i]===x.a?1:0),0);let msg;
  if(done<Q.length)msg=`${sc} correct so far, ${Q.length-done} to go`;else{QO.markDone(pkey,sc,Q.length);msg=sc>=need?`${sc} / ${Q.length}: ${tk?'Topic':'Station'} ${me.n} complete.`:`${sc} / ${Q.length}: review the maths tab and try again.`;}
  $('#score').innerHTML=esc(msg)+(done===Q.length&&sc>=need&&next?` <a href="${L(next)}">On to ${esc(next.title)} →</a>`:'');}
 $('#quizReset').onclick=()=>{ans={};st.set('quiz',ans);renderQuiz();};renderQuiz();

 /* narrator */
 const tour=cfg.tour;let ti=-1;
 const first=t=>{const m=t.match(/^[^.!?]+[.!?]/);const f=(m?m[0]:t);return f.length>90?f.slice(0,88)+'…':f;};
 function tlist(){$('#tourList').innerHTML=tour.map((x,j)=>`<li><button data-step="${j}" class="${j===ti?'now':j<ti?'seen':''}"${j===ti?' aria-current="step"':''}>${esc(first(x.s))}</button></li>`).join('');$$('#tourList [data-step]').forEach(b=>b.onclick=()=>show(+b.dataset.step));}
 function show(i){ti=i;const x=tour[i];$('#say').textContent=x.s;$('#stepof').textContent=`step ${i+1} of ${tour.length}`;tlist();
  $('#next').textContent=i>=tour.length-1?'Finish':'Next';$('#prev').disabled=i<=0;speak(x.s);if(x.a)try{x.a(S);}catch(e){console.error(e);}}
 $('#next').onclick=()=>{if(ti<tour.length-1)show(ti+1);else{stopSpeech();setTab('maths');}};
 $('#prev').onclick=()=>{if(ti>0)show(ti-1);};
 $('#replay').onclick=()=>speak(tour[Math.max(0,ti)].s);
 const voiceBtn=()=>{$('#voice').textContent=voiceOn?'Voice on':'Voice off';$('#voice').setAttribute('aria-pressed',voiceOn);vstat();};
 $('#voice').onclick=()=>{voiceOn=!voiceOn;gstore.set('voice',voiceOn);voiceBtn();if(!voiceOn)stopSpeech();};
 voiceBtn();loadVoices();$('#say').textContent=tour[0].s;tlist();$('#prev').disabled=true;

 /* 3D */
 function initThree(){if(!window.THREE)throw new Error('Three.js did not load');const T=THREE,cv=$('#gl'),box=$('#scene'),c=cfg.camera||{};
  const R=new T.WebGLRenderer({canvas:cv,antialias:true});R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.setClearColor(0x070a18,1);
  const scene=new T.Scene();scene.fog=new T.Fog(0x070a18,(c.r||14)*1.6,(c.r||14)*3.4);
  const cam=new T.PerspectiveCamera(42,1,.05,200),tgt=new T.Vector3(...(c.target||[0,0,0]));
  const home={az:c.az==null?-.4:c.az,el:c.el==null?.5:c.el,r:c.r||14};const view={...home};let rMul=1;
  const place=()=>{const r=view.r*rMul;cam.position.set(tgt.x+r*Math.cos(view.el)*Math.sin(view.az),tgt.y+r*Math.sin(view.el),tgt.z+r*Math.cos(view.el)*Math.cos(view.az));cam.lookAt(tgt);};
  scene.add(new T.AmbientLight(0x8a96d0,.65));const dl=new T.DirectionalLight(0xffffff,.8);dl.position.set(4,10,6);scene.add(dl);
  if(c.grid!==false){const g=new T.GridHelper(40,40,0x1e2858,0x131a3c);g.position.y=c.gridY==null?-.03:c.gridY;scene.add(g);}
  let drag=null;cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,az:view.az,el:view.el,t:e.pointerType};});
  addEventListener('pointermove',e=>{if(!drag)return;let az=drag.az-(e.clientX-drag.x)*.006;if(c.azRange)az=Math.max(c.azRange[0],Math.min(c.azRange[1],az));view.az=az;if(drag.t==='mouse')view.el=Math.max(c.elMin==null?.05:c.elMin,Math.min(1.45,drag.el+(e.clientY-drag.y)*.005));place();});
  addEventListener('pointerup',()=>drag=null);addEventListener('pointercancel',()=>drag=null);
  cv.addEventListener('dblclick',()=>{Object.assign(view,home);place();});
  const size=()=>{const w=box.clientWidth,h=box.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w/h<1?60:w/h<1.4?50:42;rMul=w/h<1?1.2:1;cam.updateProjectionMatrix();place();plotDirty=true;};
  new ResizeObserver(size).observe(box);size();
  return {T,R,scene,cam,place,view,home};}
 try{three=initThree();sim=cfg.sim(three.T,three.scene,S,three)||{};}catch(e){console.error(e);$('#glfail').hidden=false;$('#gl').style.display='none';sim={};}
 (cfg.controls||[]).forEach(c=>syncCtl(c.k));refresh();

 /* plot */
 const pc=$('#plot'),pg=ph?pc.getContext('2d'):null;
 function drawPlot(){if(!pg||!sim.plot)return;const W=pc.clientWidth,H=pc.clientHeight,r=Math.min(2,devicePixelRatio||1);if(pc.width!==Math.round(W*r)||pc.height!==Math.round(H*r)){pc.width=Math.round(W*r);pc.height=Math.round(H*r);}pg.setTransform(r,0,0,r,0,0);QO.plotBg(pg,W,H);sim.plot(pg,W,H,S);plotDirty=false;}
 if(pg)new ResizeObserver(()=>{plotDirty=true;}).observe(pc);

 /* loop */
 let last=performance.now(),t=0;
 function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;if(!QO.reduce)t+=dt;
  try{if(sim.update)sim.update(dt,t,S);if(three)three.R.render(three.scene,three.cam);if(plotDirty||sim.livePlot)drawPlot();}catch(e){console.error(e);}
  requestAnimationFrame(frame);}
 requestAnimationFrame(frame);
 return S;};
})();
