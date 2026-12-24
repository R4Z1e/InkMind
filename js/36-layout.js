/* ============ v41: Layout da página — modelo, modelos prontos e paginação ============
   P().settings.layout = {v,on,W,H,own,flipOpen,flow,bg,ink,acc,scene,end,dcl,hal,num:{from,front},
     pages:{open,text,textL,title,part},extra:[{id,name,where:'front'|'back',on,els}]}
   Cada folha é uma lista de elementos em milímetros {id,t,x,y,w,h,…}; a ordem da lista é a ordem das camadas.
   t:'body' é a caixa por onde o texto do capítulo corre (várias caixas e colunas são permitidas).
   A folha da esquerda é o espelho da direita (own:false) ou tem desenho próprio (own:true → textL).
   Capítulos com layout próprio ficam em layout.ch[idDoCapítulo] = {pages:{open,text,textL},own,bg,ink,…,st:{fontes e texto}}.
   Sem layout ligado, o app continua usando a paginação antiga (js/14-paginacao.js). */
Object.assign(PAGES,{
 '14x21':{fmt:[140,210],w:140,h:210,l:'14×21 cm (romance)'},'16x23':{fmt:[160,230],w:160,h:230,l:'16×23 cm (livro padrão)'},
 '11x18':{fmt:[110,180],w:110,h:180,l:'11×18 cm (bolso)'},a6:{fmt:'a6',w:105,h:148,l:'A6 (mini)'},'17x24':{fmt:[170,240],w:170,h:240,l:'17×24 cm (HQ / técnico)'},
 '20x25':{fmt:[200,250],w:200,h:250,l:'20×25 cm (ilustrado)'},'21x21':{fmt:[210,210],w:210,h:210,l:'21×21 cm (quadrado)'},'21x28':{fmt:[210,280],w:210,h:280,l:'21×28 cm (revista)'},
 custom:{fmt:[140,210],w:140,h:210,l:'Medida própria'}});
const LY_T={
 body:['Caixa de texto','📄','O texto do capítulo corre por aqui'],chapter:['Título do capítulo','🅣',''],kicker:['Rótulo do capítulo','🏷','Capítulo 1, Prólogo…'],chnum:['Número do capítulo','①','1, I, Um'],
 number:['Número da página','#',''],booktitle:['Título do livro','📕',''],author:['Autor','✍',''],part:['Nome da parte','📂','Pasta do capítulo'],text:['Texto livre','✎','O que você quiser'],
 image:['Imagem','🖼','Do aparelho ou da Galeria'],pic:['Ilustração do texto','🌄','Mostra aqui as imagens do capítulo'],cover:['Capa do livro','📔',''],syn:['Sinopse','¶',''],
 orn:['Símbolo','❦',''],vin:['Vinheta','〰','Enfeites desenhados'],line:['Linha','—',''],box:['Caixa / moldura','▢','Fundo, borda, faixa']};
const LY_TEXTY=new Set(['chapter','kicker','chnum','number','booktitle','author','part','text','syn','orn']);
const LY_FOR={body:['open','text','textL'],pic:['open','text','textL'],kicker:['open','text','textL'],chnum:['open','text','textL'],chapter:['open','text','textL']};
const lyCan=(t,k)=>!LY_FOR[t]||LY_FOR[t].includes(k);
const LY_ORN=['❦','❧','☙','⁂','✦','✧','❖','◆','◇','✵','✶','❀','✿','☾','☀','★','☆','♠','♥','⚔','⚜','☠','∞','§','•••','～','— ✦ —','* * *'];
/* vinhetas próprias, desenhadas em vetor (a cor é trocada na hora) */
const LY_VIN={
 filete:['Filete com losango','0 0 200 20','<path d="M2 10H86M114 10H198" stroke="C" stroke-width="1.4"/><path d="M100 3l7 7-7 7-7-7z" fill="C"/><circle cx="88" cy="10" r="1.8" fill="C"/><circle cx="112" cy="10" r="1.8" fill="C"/>'],
 arabesco:['Arabesco','0 0 200 40','<g fill="none" stroke="C" stroke-width="1.8" stroke-linecap="round"><path d="M96 20C80 2 58 4 56 18s16 16 20 6-8-12-11-5"/><path d="M56 18C44 30 24 30 6 20"/><path d="M104 20c16-18 38-16 40-2s-16 16-20 6 8-12 11-5"/><path d="M144 18c12 12 32 12 50 2"/></g><path d="M100 12l5 8-5 8-5-8z" fill="C"/>'],
 canto:['Canto','0 0 100 100','<g fill="none" stroke="C" stroke-width="2" stroke-linecap="round"><path d="M6 96V22C6 12 12 6 22 6h74"/><path d="M14 80V30c0-10 6-16 16-16h50"/><path d="M14 44c14 0 24-8 22-18s-16-6-12 2 18 2 20-14"/></g><circle cx="6" cy="96" r="3" fill="C"/><circle cx="96" cy="6" r="3" fill="C"/>'],
 folhas:['Ramo de folhas','0 0 200 40','<path d="M10 20H190" stroke="C" stroke-width="1.3"/><g fill="C">'+[[1,[108,132,156]],[-1,[92,68,44]]].map(([k,xs])=>xs.map(x=>`<g transform="translate(${x} 20) scale(${k} 1)"><path d="M0 0C4-12 16-15 26-13 22-4 13 1 0 0z"/><path d="M0 0C4 12 16 15 26 13 22 4 13-1 0 0z"/></g>`).join('')).join('')+'<circle cx="100" cy="20" r="4"/></g>'],
 ondas:['Ondas','0 0 200 24','<g fill="none" stroke="C" stroke-width="1.8"><path d="M4 9q12-10 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0"/><path d="M4 18q12-10 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0" opacity=".5"/></g>'],
 estrelas:['Estrelas','0 0 200 30','<g fill="C"><path d="M100 2l3.4 9.6L113 15l-9.6 3.4L100 28l-3.4-9.6L87 15l9.6-3.4z"/><path d="M68 8l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM132 8l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><circle cx="44" cy="15" r="2"/><circle cx="156" cy="15" r="2"/><circle cx="26" cy="15" r="1.3"/><circle cx="174" cy="15" r="1.3"/></g>'],
 circuito:['Circuito','0 0 200 30','<g fill="none" stroke="C" stroke-width="1.6"><path d="M4 15h40l10-9h30l8 9h16l8-9h30l10 9h40"/><path d="M54 24h26l10-9M146 24h-26l-10-9"/></g><g fill="C"><circle cx="4" cy="15" r="3"/><circle cx="196" cy="15" r="3"/><circle cx="54" cy="24" r="2.4"/><circle cx="146" cy="24" r="2.4"/><rect x="95" y="10" width="10" height="10"/></g>'],
 espinhos:['Espinhos','0 0 200 24','<path d="M4 12H196" stroke="C" stroke-width="2"/><g fill="C">'+[20,48,76,104,132,160,184].map((x,i)=>`<path d="M${x-5} 12l5 ${i%2?9:-9} 5 ${i%2?-9:9}z"/>`).join('')+'</g>'],
 moldura:['Moldura de página','0 0 140 210','<g fill="none" stroke="C"><rect x="2" y="2" width="136" height="206" stroke-width="1.4"/><rect x="5" y="5" width="130" height="200" stroke-width=".5"/></g><g fill="C"><path d="M2 2h16L2 18zM138 2v16L122 2zM2 208v-16l16 16zM138 208h-16l16-16z"/></g>',1]};
const lyVinSrc=(k,col)=>{const v=LY_VIN[k]||LY_VIN.filete;return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v[1]}" width="600" height="${Math.round(600*(+v[1].split(' ')[3])/(+v[1].split(' ')[2]))}"${v[3]?' preserveAspectRatio="none"':''}>${v[2].replace(/"C"/g,`"${col}"`)}</svg>`)};
/* ---------- modelo ---------- */
const lyOf=(p=P())=>{const L=p&&p.settings&&p.settings.layout;return L&&L.on&&L.pages?L:null};
const r1=v=>Math.round(v*10)/10;
const lyE=(t,x,y,w,h,o)=>({id:uid(),t,x:r1(x),y:r1(y),w:r1(w),h:r1(h),...(o||{})});
const lyFlip=(els,W)=>els.map(e=>({...e,x:r1(W-e.x-e.w),...(e.rot?{rot:-e.rot}:{}),...(e.t!=='body'&&(e.al==='left'||e.al==='right')&&Math.abs(e.x-(W-e.x-e.w))>W*.12?{al:e.al==='left'?'right':'left'}:{}),...(e.fx?{fx:0}:e.t==='vin'&&lyCorner(e.v)?{fx:1}:{})}));
/* na abertura, o que está dentro da coluna do texto acompanha a coluna em vez de trocar de lado */
function lyFlipOpen(els,W){const b=lyBox(els),f=lyFlip(els,W);if(!b)return f;const d=(W-b.r)-b.x;return f.map((e,i)=>{const o=els[i];return o.t!=='body'&&o.t!=='number'&&o.x>=b.x-1&&o.x+o.w<=b.r+1?{...o,x:r1(o.x+d)}:e})}
/* caixa de texto que também ocupa o espaço da ilustração (sumário, páginas sem imagem) */
function lyGrow(els,L){const b=lyBox(els),ps=els.filter(e=>e.t==='pic');if(!b||!ps.length)return els;const x=Math.min(b.x,Math.max(L.W*.08,Math.min(...ps.map(e=>e.x)))),y=Math.min(b.y,Math.max(L.H*.08,Math.min(...ps.map(e=>e.y)))),r=Math.max(b.r,Math.min(L.W*.92,Math.max(...ps.map(e=>e.x+e.w)))),t=Math.max(b.b,Math.min(L.H*.9,Math.max(...ps.map(e=>e.y+e.h))));const f=els.find(e=>e.t==='body');return els.filter(e=>e.t!=='pic'&&(e.t!=='body'||e===f)).map(e=>e===f?{...e,x,y,w:r-x,h:t-y}:e)}
function lyLists(L){return[...Object.values(L.pages),...(L.extra||[]).map(x=>x.els)].filter(Array.isArray)}
/* a folha mudou de tamanho em outro lugar: acompanha na proporção */
function lyFit(L,W,H){Object.values(L.ch||{}).forEach(q=>lyFit(q,W,H));if(L.W===W&&L.H===H)return false;const kx=W/L.W,ky=H/L.H,kf=Math.sqrt(kx*ky);lyLists(L).forEach(a=>a.forEach(e=>{e.x=r1(e.x*kx);e.w=r1(e.w*kx);e.y=r1(e.y*ky);e.h=r1(e.h*ky);if(e.fs)e.fs=Math.round(e.fs*clamp(kf,.6,1.7)*2)/2}));L.W=W;L.H=H;return true}
function lyBox(els){const b=els.filter(e=>e.t==='body');if(!b.length)return null;return{x:Math.min(...b.map(e=>e.x)),y:Math.min(...b.map(e=>e.y)),r:Math.max(...b.map(e=>e.x+e.w)),b:Math.max(...b.map(e=>e.y+e.h))}}
/* margens equivalentes (régua do editor, Word) */
function lyMargins(p,pg){const L=lyOf(p);if(!L)return null;const b=lyBox(L.pages.text||[]);if(!b)return null;const kx=pg.w/L.W,ky=pg.h/L.H;return[b.y*ky,(L.W-b.r)*kx,(L.H-b.b)*ky,b.x*kx].map(v=>clamp(Math.round(v),3,120))}
function lySetMargins(m){const L=lyOf();if(!L)return false;const mv=(els,m)=>{const o=lyBox(els);if(!o)return;const n={x:m[3],r:L.W-m[1]};const k=(n.r-n.x)/Math.max(1,o.r-o.x);els.forEach(e=>{if(e.t==='body'){e.x=r1(n.x+(e.x-o.x)*k);e.w=r1(e.w*k)}})};
 mv(L.pages.text,m);mv(L.pages.open,m);if(L.own&&L.pages.textL)mv(L.pages.textL,[m[0],m[3],m[2],m[1]]);return true}
const lyCol=(c,L)=>c==='ink'||!c?(L.ink||'#1b1b1b'):c==='acc'?(L.acc||'#8b3a2b'):c==='soft'?lyMix(L.ink||'#1b1b1b',L.bg||'#ffffff',.45):c;
function lyMix(a,b,k){const h=s=>{s=String(s||'#000').replace('#','');if(s.length===3)s=[...s].map(x=>x+x).join('');const n=parseInt(s,16)||0;return[n>>16&255,n>>8&255,n&255]},A=h(a),B=h(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*k).toString(16).padStart(2,'0')).join('')}
const lyFont=(f,s)=>fontStack(f==='head'||!f?s.headFont:f==='body'?s.bodyFont:f);
function lyRoman(n){if(!(n>0))return'';let o='';for(const[v,r]of[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']])while(n>=v){o+=r;n-=v}return o}
const LY_EXT=['','Um','Dois','Três','Quatro','Cinco','Seis','Sete','Oito','Nove','Dez','Onze','Doze','Treze','Quatorze','Quinze','Dezesseis','Dezessete','Dezoito','Dezenove','Vinte'];
function lyExt(n){if(n<=20)return LY_EXT[n]||'';const d=['','','Vinte','Trinta','Quarenta','Cinquenta','Sessenta','Setenta','Oitenta','Noventa'][Math.floor(n/10)];return n<100?d+(n%10?' e '+LY_EXT[n%10].toLowerCase():''):String(n)}
function lyTxt(e,x){switch(e.t){
 case'chapter':return x.chap||'';case'kicker':return x.kick||'';case'booktitle':return x.book||'';case'author':return x.author||'';case'part':return x.part||'';case'syn':return x.syn||'';case'orn':return(e.txt||'❦')+'\uFE0E';
 case'chnum':return!x.num?'':e.fmt==='r'?lyRoman(x.num):e.fmt==='e'?lyExt(x.num):e.fmt==='0'?String(x.num).padStart(2,'0'):String(x.num);
 case'number':{const n=x.n;if(!n)return'';return e.fmt==='-'?`— ${n} —`:e.fmt==='p'?`Página ${n}`:e.fmt==='t'?`${n} / ${x.N}`:e.fmt==='b'?`[ ${n} ]`:e.fmt==='r'&&+n?lyRoman(+n):String(n)}
 default:return String(e.txt||'').replace(/\{(\w+)\}/g,(m,k)=>({livro:x.book,titulo:x.book,autor:x.author,capitulo:x.chap,rotulo:x.kick,numero:x.num,parte:x.part,pagina:x.n,total:x.N,ano:new Date().getFullYear()}[k]??m))}}
/* ---------- desenho de um elemento ---------- */
const LYNAT={};
async function lyReady(L){const ims=new Set(),p=P(),S0=L._s||{...p.settings,...(L.st||{})},fs=new Set([S0.bodyFont,S0.headFont]);lyLists(L).forEach(a=>a.forEach(e=>{if(e.t==='image'&&e.src)ims.add(e.src);if(e.t==='cover'&&p.cover)ims.add(p.cover);if(e.font&&e.font!=='head'&&e.font!=='body')fs.add(e.font)}));
 fs.forEach(loadFont);await Promise.all([...ims].filter(s=>!LYNAT[s]).map(s=>Promise.race([loadImg(s).then(i=>{LYNAT[s]={w:i.naturalWidth||1,h:i.naturalHeight||1}}).catch(()=>{}),new Promise(r=>setTimeout(r,8000))])));
 try{await Promise.race([Promise.all([...[...fs].map(f=>document.fonts.load(`16px "${f}"`)),document.fonts.load('16px "Ink Ornamentos"',[L.scene,L.end,...lyLists(L).flat().filter(e=>e.t==='orn').map(e=>e.txt||'❦')].join('')||'❦')]),new Promise(r=>setTimeout(r,1200))])}catch{}}
function lyPos(d,e){const K=MMPX;d.style.position='absolute';d.style.left=e.x*K+'px';d.style.top=e.y*K+'px';d.style.width=e.w*K+'px';d.style.height=e.h*K+'px'}
function lyImgIn(d,e,src,nat){const K=MMPX,W=e.w*K,H=e.h*K,i=document.createElement('img');i.alt='';let w=W,h=H;if(nat){const k=(e.fit==='contain'?Math.min:Math.max)(W/nat.w,H/nat.h)*(e.zm||1);w=nat.w*k;h=nat.h*k}
 i.style.cssText=`position:absolute;max-width:none;margin:0;width:${w}px;height:${h}px;left:${(W-w)*((e.px??50)/100)}px;top:${(H-h)*((e.py??50)/100)}px`;i.src=src;d.appendChild(i)}
function lyFill(d,e,x,L){const s=L._s||P().settings,K=MMPX,PX=96/72;lyPos(d,e);d.className='ly-e';d.dataset.e=e.id;d.innerHTML='';const st=d.style;
 st.boxSizing='border-box';st.opacity=e.op??1;if(e.rot)st.transform=`rotate(${e.rot}deg)`;
 const bg=e.bg&&e.bg!=='none'?lyCol(e.bg,L):'';if(e.t!=='line'){if(bg)st.background=bg;if(e.bw)st.border=`${e.bw*PX}px ${e.bs||'solid'} ${lyCol(e.bc||'ink',L)}`;if(e.rad)st.borderRadius=e.rad*K+'px'}
 if(e.t==='line'){const hz=e.w>=e.h,b=`${(e.bw||.75)*PX}px ${e.bs||'solid'} ${lyCol(e.c,L)}`,l=document.createElement('div');l.style.cssText=hz?`position:absolute;left:0;right:0;top:50%;border-top:${b}`:`position:absolute;top:0;bottom:0;left:50%;border-left:${b}`;d.appendChild(l);return}
 if(e.t==='box')return;
 if(e.t==='image'||e.t==='cover'){st.overflow='hidden';const src=e.t==='cover'?P().cover:e.src;if(src)lyImgIn(d,e,src,LYNAT[src]);else if(x.sample)lyHold(d,e.t==='cover'?'Capa do livro':'Escolha a imagem');return}
 if(e.t==='vin'){const i=document.createElement('img');i.alt='';i.style.cssText=`position:absolute;left:0;top:0;margin:0;max-width:none;width:100%;height:100%;${e.fx||e.fy?`transform:scale(${e.fx?-1:1},${e.fy?-1:1})`:''}`;const v=LY_VIN[e.v]||LY_VIN.filete;if(!v[3]){const[, ,vw,vh]=v[1].split(' ').map(Number),k=Math.min(e.w/vw,e.h/vh);i.style.width=vw*k*K+'px';i.style.height=vh*k*K+'px';i.style.left=(e.w-vw*k)/2*K+'px';i.style.top=(e.h-vh*k)/2*K+'px'}i.src=lyVinSrc(e.v,lyCol(e.c||'acc',L));d.appendChild(i);return}
 if(e.t==='pic'){st.overflow='hidden';lyHold(d,'Ilustração do texto');return}
 let t=lyTxt(e,x);if(!t&&x.sample&&e.t!=='number')t={part:'Nome da parte',syn:'A sinopse do livro aparece aqui.',author:'Nome do autor',kicker:'',text:'Texto livre'}[e.t]||'';
 if(!t){if(!bg&&!e.bw)st.display='none';return}
 const fs=(e.fs||11)*PX,pad=(e.pad||0)*K;st.display='flex';st.flexDirection='column';st.justifyContent={top:'flex-start',bottom:'flex-end'}[e.va]||(e.va==='middle'||!e.va?'center':'flex-start');st.padding=pad+'px';
 const n=document.createElement('div');n.className='ly-t';n.style.cssText=`font-family:${e.t==='orn'?LY_ORF:''}${lyFont(e.font,s).replace(/"/g,"'")};font-size:${fs}px;line-height:${e.lh||1.2};color:${lyCol(e.c,L)};text-align:${e.al||'center'};font-weight:${e.b?700:400};font-style:${e.i?'italic':'normal'};letter-spacing:${(e.ls||0)/100}em;text-transform:${e.up?'uppercase':'none'};white-space:pre-wrap;overflow-wrap:break-word;width:100%;margin:0`;n.textContent=t;d.appendChild(n);
 if(e.fit!==false&&d.isConnected){const mh=e.h*K-pad*2-2*(e.bw||0)*PX,mw=e.w*K-pad*2-2*(e.bw||0)*PX;let k=fs,g=0;while(g++<26&&k>5&&(n.offsetHeight>mh+1||n.scrollWidth>mw+2)){k*=.94;n.style.fontSize=k+'px'}}}
function lyHold(d,l){d.style.background='repeating-linear-gradient(45deg,#e9e4ee,#e9e4ee 10px,#ddd6e6 10px,#ddd6e6 20px)';const n=document.createElement('div');n.style.cssText='position:absolute;left:0;right:0;top:50%;margin-top:-8px;text-align:center;font:12px/16px Inter,sans-serif;color:#6a5f7c';n.textContent='🌄 '+l;d.appendChild(n)}
/* ---------- elementos de uma folha ---------- */
function lyEls(L,kind,n,info){const even=n%2===0,g=L.pages;
 if(kind==='open')return even&&L.flipOpen!==false?lyFlipOpen(g.open||[],L.W):(g.open||[]);
 if(kind==='text'||kind==='toc'||kind==='appx'){const a=even?(L.own&&g.textL?g.textL:lyFlip(g.text||[],L.W)):(g.text||[]);return kind!=='text'||(info&&info.grow&&a.some(e=>e.t==='pic'&&e.grow))?lyGrow(a,L):a}
 if(kind==='title')return g.title||[];if(kind==='part')return g.part||[];if(kind==='extra')return info.els||[];return[]}
function lyRows(bs){const a=bs.slice().sort((p,q)=>p.y-q.y),out=[];while(a.length){const f=a.shift(),row=[f];for(let i=0;i<a.length;)if(Math.min(f.y+f.h,a[i].y+a[i].h)-Math.max(f.y,a[i].y)>Math.min(f.h,a[i].h)*.5)row.push(a.splice(i,1)[0]);else i++;out.push(...row.sort((p,q)=>p.x-q.x))}return out}
/* cada variante (livro = 0, capítulos com layout próprio = 1, 2…) vale só nas suas folhas; :where não muda a prioridade das regras */
const lyCSS=vs=>vs.map(v=>proseCSS({...v.s,indentEm:v.c.ind},`.pgc:where(.k${v.k})`,v.px)).join('')+PG_CSS+vs.map(lyCSS1).join('');
function lyVar(p,L,q,k){const s={...p.settings,...((q||L).st||{})},c0=prCfg(p),c={...c0,pt:+((q||L).st||{}).pt||c0.pt,ind:s.indentEm??1.5};return{k,s,c,px:c.pt*96/72,L:{...L,...(q||{}),pages:{...L.pages,...(q?q.pages:{})},num:L.num,flow:L.flow&&!q,extra:L.extra,_s:s}}}
function lyCSS1({s,c,L,px,k}){const w=`:where(.k${k})`,lh=+s.lineHeight||1.5,n=L.dcl||3,df=((n-1)*lh+.68)/.7,ink=lyCol('ink',L),acc=lyCol('acc',L),R='.pg .pgc'+w;const sc=(L.scene??'* * *').replace(/\\/g,'').replace(/'/g,'’');
 return `
${R}{color:${ink};background:transparent}.pg{-webkit-print-color-adjust:exact;print-color-adjust:exact}.pg .pgfn${w}{color:${ink}}
${R} .dc{color:${acc};font-size:${df.toFixed(3)}em;line-height:${(n*lh/df*.985).toFixed(3)};padding:0 .07em 0 0}
${R} hr{overflow:visible}${R} hr::before{content:'${sc}';font-family:'Ink Ornamentos',${lyFont('body',s)};color:${acc};letter-spacing:${/^\*/.test(sc)?'.4em':'.1em'}}
${R} h2,${R} h3,${R} h4{text-align:${L.hal||'left'}}${R} .kicker{color:${lyCol('soft',L)}}${R} .chead h1{text-align:center}
${R} .boxed{border-left-color:${acc}}${L.bg&&L.bg!=='#ffffff'?`${R} .boxed,${R} .statblock{background:${lyMix(L.bg,L.ink||'#1b1b1b',.08)};border-color:${acc}}${R} .statblock h4,${R} .statblock th{color:${acc}}`:''}
${R} .ly-end{font-family:'Ink Ornamentos',${lyFont('body',s)};text-align:center!important;text-indent:0!important;color:${acc};margin:1em 0 0}${R} .ly-x{margin:0;padding:0}
.pg .ly-rule${w}{position:absolute;width:0;border-left:.75px solid ${lyCol('soft',L)}}.pg .ly-e,.pg .ly-e *{box-sizing:border-box}
`+(s.align==='justify'?`.pgc${w} .split-a{text-align-last:justify}`:'')}
/* recorte: o texto contorna os elementos marcados com "o texto contorna" */
function lyExclude(f,rects){const g=MMPX*3,W=f.W,H=f.CH;let A=[],B=[];for(const r of rects){const x1=clamp(r.x*MMPX-f.x-g,0,W),x2=clamp((r.x+r.w)*MMPX-f.x+g,0,W),y1=clamp(r.y*MMPX-f.y-g*.6,0,H),y2=clamp((r.y+r.h)*MMPX-f.y+g*.6,0,H);if(x2-x1<=g||y2-y1<=1)continue;const a=x1,b=W-x2;if(Math.max(a,b)<Math.max(W*.28,70))A.push([W,y1,y2]);else if(b>=a)A.push([x2,y1,y2]);else B.push([W-x1,y1,y2])}
 if(!A.length&&!B.length)return;const mx=l=>l.length?Math.max(...l.map(v=>v[0])):0;if(mx(A)+mx(B)>W-1&&B.length){A.push(...B.map(v=>[W,v[1],v[2]]));B=[]}
 const mk=(l,left)=>{const w=mx(l),h=Math.max(...l.map(v=>v[2])),ys=[...new Set([0,h,...l.flatMap(v=>[v[1],v[2]])])].sort((a,b)=>a-b),pt=[[0,0]];for(let i=0;i<ys.length-1;i++){const m=(ys[i]+ys[i+1])/2,r=Math.max(0,...l.filter(v=>v[1]<=m&&v[2]>=m).map(v=>v[0]));pt.push([r,ys[i]],[r,ys[i+1]])}pt.push([0,h]);
  const d=document.createElement('div');d.className='ly-x';d.style.cssText=`float:${left?'left':'right'};width:${w}px;height:${h}px;shape-outside:polygon(${pt.map(([x,y])=>`${(left?x:w-x).toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`;return d};
 if(B.length)f.c.prepend(mk(B,false));if(A.length)f.c.prepend(mk(A,true));f.ex=true}
/* ---------- paginação com o layout ---------- */
async function lyPaginate(chs,o,onProg,Lx){const p=P(),BL=Lx||lyOf(p),K=MMPX,smp=!!o.sample;{const g=prCfg(p).pg;lyFit(BL,g.w,g.h)}const V0=lyVar(p,BL,null,0),vs=[V0],vOf={};if(!Lx)for(const ch of chs){const q=(BL.ch||{})[ch.id];if(q&&q.pages)vs.push(vOf[ch.id]=lyVar(p,BL,q,vs.length))}
 let{L,s,c,px,k:vk}=V0;const use=v=>({L,s,c,px,k:vk}=v);for(const v of vs)await lyReady(v.L);
 let st=$('#pgStyle');if(!st){st=document.createElement('style');st.id='pgStyle';document.head.appendChild(st)}st.textContent=lyCSS(vs);
 const host=document.createElement('div');host.className='pg-host';host.style.cssText='position:fixed;left:-40000px;top:0;width:'+Math.ceil(c.W)+'px';document.body.appendChild(host);
 const pages=[];let page=null,cur=null,blocks=0,part='';const picQ=[];
 const kids=f=>[...f.c.children].filter(e=>!e.classList.contains('ly-x')),empty=()=>!cur||!kids(cur).length,pageEmpty=()=>page.frames.every(f=>!kids(f).length);
 const syncFn=()=>{if(!cur)return;const refs=$$('sup.fn',cur.c),k=refs.map(r=>r.textContent+'|'+(r.title||'')).join('§');if(k===cur.nk)return;cur.nk=k;cur.nb.innerHTML=refs.length?'<div class="fnsep"></div>'+refs.map(r=>`<p><sup>${esc(r.textContent)}</sup> ${esc(r.title||'')}</p>`).join(''):'';cur.nbH=refs.length?cur.nb.offsetHeight+6:0;cur.c.style.height=(cur.CH-cur.nbH)+'px'};
 const used=f=>{const k=kids(f),l=k[k.length-1];return l?l.getBoundingClientRect().bottom-f.c.getBoundingClientRect().top:0};
 const fits=()=>{syncFn();const lim=cur.CH-(cur.nbH||0)+.5;return cur.ex?used(cur)<=lim:cur.c.scrollHeight<=lim};
 const fillPic=(sl,im)=>{sl.full=true;const e=sl.e,d=sl.d;lyPos(d,e);d.className='ly-e';d.dataset.e=e.id;d.style.overflow='hidden';d.style.boxSizing='border-box';if(e.rad)d.style.borderRadius=e.rad*K+'px';if(e.bw)d.style.border=`${e.bw*96/72}px ${e.bs||'solid'} ${lyCol(e.bc,L)}`;d.style.opacity=e.op??1;if(e.rot)d.style.transform=`rotate(${e.rot}deg)`;if(im)lyImgIn(d,e,im.src,im.nat);else lyHold(d,'Ilustração do texto');if(e.wrap)page.wraps.push(e)};
 const newPage=(kind,info={})=>{syncFn();if(kind==='text'&&!smp&&!picQ.length&&!info.pic)info.grow=true;const n=pages.length+1,el=document.createElement('div');el.className='pg';el.style.width=c.W+'px';el.style.height=c.H+'px';el.style.background=L.bg||'#fff';host.appendChild(el);
  page={el,kind,n,L,vk,chap:info.chap||null,part,frames:[],slots:[],wraps:[],late:[]};pages.push(page);cur=null;const fr={},els=lyEls(L,kind,n,info);let bodies=els.filter(e=>e.t==='body');
  const flow=kind==='open'||kind==='text'||kind==='toc'||kind==='appx';let list=els;if(flow&&!bodies.length){const b=lyE('body',L.W*.12,L.H*.1,L.W*.76,L.H*.8);list=[...els,b];bodies=[b]}
  for(const e of list){if(e.t==='body'){if(!flow)continue;const cols=clamp(e.cols||1,1,4),gap=(e.gap??6),cw=(e.w-gap*(cols-1))/cols;fr[e.id]=[];
    for(let i=0;i<cols;i++){const X=(e.x+i*(cw+gap))*K,Y=e.y*K,W=Math.max(20,cw*K),CH=Math.max(16,e.h*K);const cc=document.createElement('div');cc.className='pgc k'+vk;cc.style.cssText=`left:${X}px;top:${Y}px;width:${W}px;height:${CH}px`;const nb=document.createElement('div');nb.className='pgfn k'+vk;nb.style.cssText=`left:${X}px;bottom:${c.H-Y-CH}px;width:${W}px;font-size:${(px*.78).toFixed(2)}px;font-family:${fontStack(s.bodyFont).replace(/"/g,"'")}`;el.append(cc,nb);
     if(i&&e.rule){const r=document.createElement('div');r.className='ly-rule k'+vk;r.style.cssText=`left:${X-gap*K/2}px;top:${Y}px;height:${CH}px`;el.appendChild(r)}fr[e.id].push({c:cc,nb,nk:'',nbH:0,x:X,y:Y,W,CH,keep:null,va:e.va})}}
   else{const d=document.createElement('div');d.className='ly-e';el.appendChild(d);if(e.t==='pic')page.slots.push({e,d});else{page.late.push([e,d]);if(e.wrap)page.wraps.push(e)}}}
  page.frames=lyRows(bodies).flatMap(b=>fr[b.id]||[]);cur=page.frames[0]||null;
  if(flow&&page.slots.length){for(const sl of page.slots){if(picQ.length)fillPic(sl,picQ.shift());else if(smp)fillPic(sl,null)}}if(flow)page.frames.forEach(f=>lyExclude(f,page.wraps));return page};
 const cont=k=>k==='open'?'text':k,next=()=>{const i=page.frames.indexOf(cur);if(i>=0&&i<page.frames.length-1){syncFn();cur=page.frames[i+1];cur.keep=null}else newPage(cont(page.kind),{chap:page.chap})};
 const splitText=(el,min)=>{const ends=wordEnds(el),n=ends.length;if(n<2)return null;let lo=1,hi=n-1,best=0;while(lo<=hi){const mid=(lo+hi)>>1,a=cutAt(el,mid,ends,true);a.classList.add('split-a');cur.c.appendChild(a);const ok=fits();a.remove();if(ok){best=mid;lo=mid+1}else hi=mid-1}
  if(!best)return null;const a=cutAt(el,best,ends,true);a.classList.add('split-a');cur.c.appendChild(a);const lh=parseFloat(getComputedStyle(a).lineHeight)||px*1.6,lines=Math.round(a.getBoundingClientRect().height/lh);a.remove();if(lines<min)return null;const b=cutAt(el,best,ends,false);b.classList.remove('split-a');b.classList.add('split-b');if(b.style)b.style.textIndent='';return[a,b]};
 const splitKids=(el,sel,mk)=>{const k=sel(el);if(k.length<2)return null;let best=0;for(let n=1;n<k.length;n++){const a=mk(k.slice(0,n),0);cur.c.appendChild(a);const ok=fits();a.remove();if(ok)best=n;else break}return best?[mk(k.slice(0,best),0),mk(k.slice(best),best)]:null};
 const splitTable=el=>splitKids(el,e=>[...e.querySelectorAll(':scope>tbody>tr,:scope>tr')],rows=>{const t=el.cloneNode(false);if(el.tHead)t.appendChild(el.tHead.cloneNode(true));const tb=document.createElement('tbody');rows.forEach(r=>tb.appendChild(r.cloneNode(true)));t.appendChild(tb);return t});
 const splitList=el=>splitKids(el,e=>[...e.children],(k,from)=>{const a=el.cloneNode(false);k.forEach(x=>a.appendChild(x.cloneNode(true)));if(from&&el.tagName==='OL')a.setAttribute('start',(+(el.getAttribute('start')||1))+from);return a});
 const imgOf=el=>el.tagName==='IMG'?el:(el.tagName==='FIGURE'||el.tagName==='P'||el.tagName==='DIV')&&!el.textContent.trim()&&el.querySelectorAll('img').length===1?el.querySelector('img'):null;
 const slotsNext=()=>lyEls(L,'text',pages.length+1,{}).some(e=>e.t==='pic');
 const takePic=async el=>{const im=imgOf(el);if(!im||smp||(page.kind!=='open'&&page.kind!=='text'))return false;const src=im.getAttribute('src');const fre=page.slots.find(x=>!x.full);if(!fre&&!slotsNext())return false;let nat=LYNAT[src];if(!nat){try{const i=await loadImg(src);nat=LYNAT[src]={w:i.naturalWidth||1,h:i.naturalHeight||1}}catch{return false}}
  if(fre&&!picQ.length&&(pageEmpty()||!fre.e.wrap)){fillPic(fre,{src,nat});if(fre.e.wrap){page.frames.forEach(f=>{$$('.ly-x',f.c).forEach(x=>x.remove());f.ex=false;lyExclude(f,page.wraps)})}}else picQ.push({src,nat});return true};
 const place=async el=>{if(++blocks%25===0)await new Promise(r=>setTimeout(r,0));if(await takePic(el))return;let skip=0;
  for(let g=0;g<800;g++){if(smp&&pages.length>(o.max||3))return;cur.c.appendChild(el);if(fits()){cur.keep=(/^H[1-6]$/.test(el.tagName)||el.classList.contains('chead'))?el:null;return}
   el.remove();const was=empty();let parts=null;
   if(el.tagName==='TABLE')parts=splitTable(el);else if(!el.classList.contains('statblock')&&!el.classList.contains('chead')&&!/^(FIGURE|HR|IMG|H1|H2|H3|H4|H5|H6)$/.test(el.tagName))parts=isTextual(el)?splitText(el,was?1:2):splitList(el);
   if(parts){cur.c.appendChild(parts[0]);cur.keep=null;next();el=parts[1];continue}
   if(was){if(skip<6&&(cur.ex||page.frames.some(f=>f.CH>cur.CH+1)||page.kind==='open')){skip++;next();continue}
    $$('img',el).concat(el.tagName==='IMG'?[el]:[]).forEach(i=>{i.style.maxHeight=(cur.CH*.9)+'px';i.style.width='auto'});cur.c.appendChild(el);cur.keep=null;return}
   const k=cur.keep,ks=kids(cur);let carry=null;if(k&&k===ks[ks.length-1]&&ks.length>1){carry=k;k.remove()}next();if(carry){cur.c.appendChild(carry);cur.keep=carry}}};
 const frag=html=>{const d=document.createElement('div');d.innerHTML=html;const out=[];let run=null;[...d.childNodes].forEach(n=>{if(n.nodeType===1&&BLOCKS.has(n.tagName)){run=null;out.push(n)}else if(n.nodeType===3&&!n.data.trim()){}else{if(!run){run=document.createElement('p');out.push(run)}run.appendChild(n)}});return out};
 const pad=()=>{if(c.recto&&(pages.length+1)%2===0)newPage('blank')},tocl=async(cls,key,val,txt)=>{const e=document.createElement('p');e.className='tocl'+cls;e.dataset[key]=val;e.innerHTML=`<span class="tt">${txt}</span><span class="dots"></span><span class="pn">000</span>`;await place(e)};
 const apx=p.type==='rpg'?'Compêndio':'Wiki do mundo',whole=!smp&&S.exp.scope!=='cur',extra=w=>{if(whole)(L.extra||[]).filter(x=>x.where===w&&x.on!==false).forEach(x=>newPage('extra',{els:x.els}))};
 if(o.title&&(L.pages.title||[]).length)newPage('title');extra('front');
 const partPg={},starts={};let appxPg=null,first=null;
 if(o.toc&&chs.length>1){newPage('toc');await place(Object.assign(document.createElement('h2'),{textContent:'Sumário'}));for(const ch of chs){if(ch.part)await tocl(' tocpart','tocp',ch.id,esc(ch.part));await tocl('','toc',ch.id,tocPre(ch)+esc(ch.title))}if(o.codex)await tocl('','toca','1','Apêndice — '+apx)}
 for(let i=0;i<chs.length;i++){const ch=chs[i];onProg&&onProg((i+.5)/(chs.length+(o.codex?1:0)));
  const v=vOf[ch.id]||V0;use(V0);
  if(ch.part){part=ch.part;if((L.pages.part||[]).length){pad();newPage('part');partPg[ch.id]=pages.length;first=first||pages.length}}
  if(v.k){pad();use(v)}const flow=L.flow&&page&&page.kind==='text'&&page.vk===v.k&&i>0&&!ch.part;
  if(!L.flow){if(!v.k)pad();newPage('open',{chap:ch});starts[ch.id]=pages.length}else{if(!flow)newPage('text',{chap:ch});const hd=document.createElement('div');hd.className='chead';hd.dataset.ch=ch.id;hd.innerHTML=`<div class="kicker"${flow&&!empty()?'':' style="margin-top:0"'}>${esc(kickTxt(ch))}</div><h1>${esc(ch.title)}</h1>`;await place(hd);starts[ch.id]=pages.length;if(!page.chap||pageEmpty())page.chap=ch}
  first=first||starts[ch.id];
  const fr=frag(withDropcap(ch.html,!!s.dropcap));for(let q=0;q<fr.length;q++){const el=fr[q];if(smp&&pages.length>(o.max||3))break;if(el.tagName==='HR'&&el.classList.contains('pgbreak')){if(!pageEmpty()||page.slots.some(x=>x.full)){cur.keep=null;newPage('text',{chap:ch,pic:!!(fr[q+1]&&imgOf(fr[q+1]))})}continue}await place(el)}
  if(L.end&&!smp){const e=document.createElement('p');e.className='ly-end';e.textContent=L.end;await place(e)}
  for(let g=0;picQ.length&&g<60;g++)newPage('text',{chap:ch});if(L.flow)page.chap=ch}
 use(V0);
 if(o.codex){pad();newPage('appx');appxPg=pages.length;await place(Object.assign(document.createElement('h1'),{textContent:apx}));for(const el of frag(codexHTML()))await place(el)}
 syncFn();while(pages.length>1&&['text','appx','toc'].includes(page.kind)&&pageEmpty()&&!page.slots.some(x=>x.full)){pages.pop().el.remove();page=pages[pages.length-1]}cur=null;extra('back');
 /* números: contar do começo do livro ou do primeiro capítulo */
 const nm=L.num||{},b0=nm.from==='body'&&first?first:1,N=pages.length-b0+1,label=i=>i>=b0?String(i-b0+1):nm.front==='roman'?lyRoman(i).toLowerCase():'';
 const put=(sel,v)=>$$(sel,host).forEach(e=>{const q=v(e),pn=e.querySelector('.pn');pn.textContent=q?label(q)||q:'';if(q)pn.dataset.p=q});put('[data-toc]',e=>starts[e.dataset.toc]);put('[data-tocp]',e=>partPg[e.dataset.tocp]);put('[data-toca]',()=>appxPg);
 const base={book:p.title||'',author:p.author||'',syn:p.synopsis||''};
 pages.forEach(pg=>{const ch=pg.chap,x={...base,sample:smp,part:pg.part||'',chap:ch?ch.title:pg.kind==='toc'?'Sumário':pg.kind==='appx'?apx:'',kick:ch?(kickTxt(ch)||''):'',num:ch&&ch.kick==null&&ch.n?+ch.n:0,n:label(pg.n),N};
  pg.frames.forEach(f=>{const k=f.va==='middle'?.5:f.va==='bottom'?1:0;if(k&&!f.ex&&kids(f).length){const sl=f.CH-(f.nbH||0)-used(f);if(sl>1){f.c.style.top=f.y+sl*k+'px';f.c.style.height=f.CH-(f.nbH||0)-sl*k+'px'}}});
  pg.late.forEach(([e,d])=>{if(e.t==='number'&&(o.numbers===false||!x.n))d.remove();else lyFill(d,e,x,pg.L)});pg.slots.forEach(sl=>{if(!sl.full)sl.d.remove()})});
 onProg&&onProg(1);return{host,pages:pages.map(x=>x.el),starts,cfg:c,labels:pages.map(x=>label(x.n)),kinds:pages.map(x=>x.kind)}}
{const _pg=paginate;paginate=async function(chs,o,onProg){return lyOf()?lyPaginate(chs,o,onProg):_pg(chs,o,onProg)}}
/* ---------- Word: folha, margens, colunas, cabeçalho e rodapé parecidos ---------- */
function lyDocx(D){const p=P(),L=lyOf(p);if(!L)return{properties:{}};const c=prCfg(p),tw=mm=>Math.round(mm*56.7),m=c.mm,b=(L.pages.text||[]).filter(e=>e.t==='body'),cols=b.length>1?Math.min(3,b.length):(b[0]&&b[0].cols)||1,bx=lyBox(L.pages.text)||{y:20,b:L.H-20};
 const par=els=>{const e=els.filter(e=>['number','booktitle','author','chapter','text'].includes(e.t)&&(e.t!=='chapter'));if(!e.length)return null;const a={left:D.AlignmentType.LEFT,right:D.AlignmentType.RIGHT}[e[0].al]||D.AlignmentType.CENTER;const runs=[];e.sort((x,y)=>x.x-y.x).forEach((q,i)=>{if(i)runs.push(new D.TextRun('   '));runs.push(q.t==='number'?new D.TextRun({children:[D.PageNumber.CURRENT],size:Math.round((q.fs||9)*2)}):new D.TextRun({text:lyTxt(q,{book:p.title,author:p.author||''}).replace(/\{\w+\}/g,''),size:Math.round((q.fs||9)*2),italics:!!q.i}))});return new D.Paragraph({children:runs,alignment:a})};
 const top=par((L.pages.text||[]).filter(e=>e.y+e.h<=bx.y+2)),bot=par((L.pages.text||[]).filter(e=>e.y>=bx.b-2));
 return{properties:{page:{size:{width:tw(Math.min(c.pg.w,c.pg.h)),height:tw(Math.max(c.pg.w,c.pg.h)),...(c.pg.w>c.pg.h?{orientation:D.PageOrientation.LANDSCAPE}:{})},margin:{top:tw(m[0]),right:tw(m[1]),bottom:tw(m[2]),left:tw(m[3]),header:tw(8),footer:tw(8)}},...(cols>1?{column:{count:cols,space:tw((b[0]&&b[0].gap)||6),separate:!!(b[0]&&b[0].rule)}}:{})},...(top?{headers:{default:new D.Header({children:[top]})}}:{}),...(bot?{footers:{default:new D.Footer({children:[bot]})}}:{})}}
