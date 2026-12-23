/* ============ v45: a pena que escreve "Inkmind" ============
   Um único desenho para a apresentação do site e para toda tela de carregamento.
   inkPena(alvo,{loop,speed,delay,onEnd}) cria um <canvas class="pena"> de 690x525 (recorte x560 y165 da arte original).
   As camadas vêm da arte: img/pena-nome.webp (nome e enfeites) e img/pena.webp (a pena).
   Carrega antes de tudo para já animar a abertura do app; não depende de nenhum outro arquivo. */
(function(){
const X0=560,Y0=165,W=690,H=525,PEN=[260,35],NIB=[838,449];
/* região de cada letra (não deixa um traço revelar a vizinha) e os traços na ordem da escrita */
const L=[
 {r:[[570,390],[700,390],[700,436],[668,447],[665,500],[671,508],[684,514],[684,524],[640,545],[600,552],[574,460]],s:[[[581,441],[600,416],[628,404],[655,403],[689,408]],[[650,402],[651,500],[640,522],[608,544]]],w:40},
 {r:[[666,452],[700,440],[730,450],[734,500],[738,506],[738,519],[700,520],[684,514],[671,508],[665,500]],s:[[[670,458],[684,456],[684,512]],[[690,472],[708,457],[723,468],[725,513]]],w:32},
 {r:[[728,436],[770,414],[780,416],[766,450],[804,448],[804,470],[798,492],[806,512],[812,540],[770,520],[738,518],[737,506],[734,480]],s:[[[735,432],[754,427],[754,512]],[[801,455],[780,462],[763,482]],[[762,480],[785,508],[806,530]]],w:32},
 {r:[[804,454],[830,453],[900,453],[902,500],[905,508],[905,517],[808,516],[803,490]],s:[[[808,460],[822,458],[822,512]],[[828,470],[845,457],[857,468],[858,512]],[[865,468],[882,457],[894,468],[897,512]]],w:32},
 {r:[[903,448],[900,436],[918,424],[934,438],[934,516],[906,516],[902,500]],s:[[[905,463],[919,460],[919,512]],[[911,439],[926,441]]],w:30},
 {r:[[934,452],[960,444],[1000,446],[1000,470],[996,490],[1002,508],[1003,517],[935,516]],s:[[[936,463],[951,458],[951,512]],[[958,470],[975,456],[988,468],[991,512]]],w:32},
 {r:[[1000,470],[1004,448],[1034,446],[1026,408],[1082,398],[1066,440],[1066,500],[1082,516],[1080,526],[1040,524],[1000,516],[996,490]],s:[[[1044,458],[1022,457],[1006,482],[1015,511],[1046,505]],[[1036,420],[1056,411],[1057,505],[1077,520]]],w:34},
 {r:[[806,512],[905,517],[960,511],[1040,524],[1080,526],[1086,496],[1098,480],[1130,482],[1136,510],[1105,540],[1060,545],[1010,533],[955,521],[900,540],[850,548],[812,540]],s:[[[806,524],[830,538],[855,541],[900,531],[955,519],[1010,528],[1060,537],[1100,524],[1121,504],[1117,487],[1097,493]]],w:26,fast:2}
];
const hyp=Math.hypot;
/* curva suave (Catmull-Rom) amostrada a cada ~3 px */
function smooth(p){if(p.length<3)p=[p[0],[(p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2],p[1]];const o=[];
 for(let i=0;i<p.length-1;i++){const a=p[i-1]||p[i],b=p[i],c=p[i+1],d=p[i+2]||c,n=Math.max(2,Math.ceil(hyp(c[0]-b[0],c[1]-b[1])/3));
  for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;o.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(3*b[j]-a[j]-3*c[j]+d[j])*t3)))}}
 o.push(p[p.length-1]);return o}
/* roteiro: [tipo, início, fim, dados] em milissegundos */
const PLAN=[];let END=0;
{let t=0,at=null;const V=.46;
 L.forEach((l,i)=>{l.s.forEach(s=>{const q=smooth(s);if(at){const d=hyp(q[0][0]-at[0],q[0][1]-at[1]),dt=60+d*.55;PLAN.push(['m',t,t+dt,at,q[0]]);t+=dt}
   let len=0;for(let k=1;k<q.length;k++)len+=hyp(q[k][0]-q[k-1][0],q[k][1]-q[k-1][1]);const dt=Math.max(90,len/V/(l.fast||1));PLAN.push(['s',t,t+dt,i,q]);t+=dt;at=q[q.length-1]});PLAN.push(['f',t-40,t+170,i])});
 PLAN.push(['m',t,t+430,at,NIB]);PLAN.push(['o',t+260,t+1250]);END=t+1250}
const ease=x=>x<0?0:x>1?1:x*x*(3-2*x);
let imgs=null;
const load=()=>imgs||(imgs=Promise.all(['img/pena-nome.webp','img/pena.webp'].map(u=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u}))));
const calm=()=>{try{return matchMedia('(prefers-reduced-motion:reduce)').matches}catch{return false}};
window.inkPena=function(box,o={}){
 const c=document.createElement('canvas');c.className='pena';c.width=W;c.height=H;c.setAttribute('aria-hidden','true');box.appendChild(c);
 const x=c.getContext('2d'),m=document.createElement('canvas');m.width=W;m.height=H;const k=m.getContext('2d'),sp=o.speed||1;let raf=0,t0=0,P=[],dead=false;
 const poly=i=>{k.beginPath();L[i].r.forEach((p,j)=>k[j?'lineTo':'moveTo'](p[0]-X0,p[1]-Y0));k.closePath()};
 const reset=()=>{k.globalAlpha=1;k.clearRect(0,0,W,H);P=PLAN.map(a=>Object.assign([...a],{k:0}))};
 function frame(T,I){let nib=null,lift=0;
  for(const p of P){if(T<p[1])break;const u=Math.min(1,(T-p[1])/(p[2]-p[1]));
   if(p[0]==='s'){const q=p[4],n=Math.round(u*(q.length-1));if(n>p.k||!p.k){k.save();poly(p[3]);k.clip();k.strokeStyle='#fff';k.lineWidth=L[p[3]].w;k.lineCap=k.lineJoin='round';k.beginPath();const a=Math.max(0,p.k-1);k.moveTo(q[a][0]-X0,q[a][1]-Y0);for(let j=a+1;j<=Math.max(n,1);j++)k.lineTo(q[j][0]-X0,q[j][1]-Y0);k.stroke();k.restore();p.k=Math.max(n,1)}nib=q[n];lift=0}
   else if(p[0]==='f'){if(p.k<1){k.globalAlpha=u>=1?1:.16;k.fillStyle='#fff';poly(p[3]);k.fill();k.globalAlpha=1;p.k=u>=1?1:.5}}
   else if(p[0]==='m'){const e=ease(u);nib=[p[3][0]+(p[4][0]-p[3][0])*e,p[3][1]+(p[4][1]-p[3][1])*e];lift=Math.sin(e*Math.PI)*(p[4]===NIB?26:9)}
   else if(p[0]==='o'&&p.k<1){const e=ease(u),r=20+e*470,g=k.createRadialGradient(NIB[0]-X0,NIB[1]-Y0,Math.max(0,r-90),NIB[0]-X0,NIB[1]-Y0,r);g.addColorStop(0,'#fff');g.addColorStop(1,'rgba(255,255,255,0)');k.fillStyle=g;k.fillRect(0,0,W,H);p.k=u>=1?1:.5;if(u>=1)k.fillRect(0,0,W,H)}}
  x.globalCompositeOperation='source-over';x.clearRect(0,0,W,H);x.drawImage(m,0,0);x.globalCompositeOperation='source-in';x.drawImage(I[0],0,0);x.globalCompositeOperation='source-over';
  if(!nib)nib=L[0].s[0][0];const wr=T<END-1250,a=wr?Math.sin(T/95)*.045+(nib[1]-460)*.0011:0;
  x.save();x.translate(nib[0]-X0,nib[1]-Y0-lift);x.rotate(a);x.drawImage(I[1],PEN[0]-(NIB[0]-X0),PEN[1]-(NIB[1]-Y0));x.restore()}
 load().then(I=>{if(dead)return;c.classList.add('ok');
  if(calm()){reset();frame(END+1,I);o.onEnd&&o.onEnd();return}
  reset();const tick=now=>{if(dead||(!c.isConnected&&t0))return;if(!t0)t0=now+(o.delay||0);const T=Math.max(0,(now-t0)*sp);frame(Math.min(T,END+1),I);c.dataset.t=Math.round(T);
   if(T>END){if(!o.loop){o.onEnd&&o.onEnd();return}if(T>END+1100){c.style.opacity=0;if(T>END+1500){c.style.opacity=1;t0=now;reset()}}}
   raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick)}).catch(()=>{c.remove();o.onFail&&o.onFail()});
 return {el:c,stop(){dead=true;cancelAnimationFrame(raf);c.remove()},finish(){t0=-1e9}}};
/* telas de carregamento: abertura do app agora; as demais são trocadas quando aparecem */
const spl=document.getElementById('splash');if(spl){const b=spl.querySelector('.pena-box');if(b)inkPena(b,{loop:true,speed:1.35})}
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes){if(n.nodeType!==1)continue;const l=n.matches('.spin')?[n]:n.querySelectorAll?n.querySelectorAll('.spin'):[];for(const s of l){if(s.dataset.pena)continue;s.dataset.pena=1;s.className='pena-box';s.removeAttribute('style');inkPena(s,{loop:true,speed:1.5})}}}).observe(document.body,{childList:true,subtree:true});
})();
