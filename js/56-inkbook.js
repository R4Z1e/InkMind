/* ============ v54: InkBook Experience — o livro aberto ============
   Não é um leitor novo: é outro jeito de mostrar o MESMO #rdBody do js/44. O texto continua um só elemento, repartido em
   colunas do tamanho da página (CSS columns); duas colunas à vista = página esquerda e direita. Por isso comentários de
   trecho, marcadores, posição, histórico e biblioteca seguem iguais e valem nos dois modos (S.prefs.rd.md: 'livro' ou 'rolo').
   Virada: as faces da folha são cópias só do trecho visível (ibFace), descartadas no fim.
   Abertura: uma camada por cima (.ib-op) leva a capa até o lugar do livro, abre e some quando o leitor de baixo está pronto.
   Quem pede menos movimento no aparelho, ou desliga a animação em Aa, recebe tudo sem animação. */
const IB={on:0,n:2,s:0,N:1,C:1,z:null,m:null,f:0,key:'',lock:0,fin:null,rd:null,src:null};
const ibStill=()=>matchMedia('(prefers-reduced-motion:reduce)').matches||rxCfg().an==='nao';
const IB_BAR=()=>innerHeight<480&&innerWidth>innerHeight?{t:47,b:0}:isPhone()?{t:55,b:58}:{t:62,b:0};

/* ---------- medidas da página ---------- */
function ibSize(W,H){if(H<430&&W>H*1.3){const pw=Math.floor(Math.min((W-96)/2,440)),ph=Math.floor(H-10);return{n:2,pw,ph,mx:Math.round(clamp(pw*.07,16,28)),my:24}}/* celular deitado */
 const ph1=W<720,px=ph1?8:62,py=ph1?10:26;let ph=Math.min(980,H-2*py),n=W>=760&&(W-2*px)/2>=290&&W>H*1.02?2:1,pw=Math.min((W-2*px)/n,ph*(n===2?.72:ph1?.92:.76));
 if(ph>pw*1.72&&!ph1)ph=pw*1.72;pw=Math.floor(pw);ph=Math.floor(ph);
 return{n,pw,ph,mx:Math.round(clamp(pw*(ph1?.068:.105),18,62)),my:Math.round(clamp(ph*.082,38,68))}}
const ibCol=r=>Math.round((r.left-$('#rdPaper').getBoundingClientRect().left)/IB.z.pw);
const ibTot=()=>{const m=IB.m;return m?Math.max(1,(m.c1-m.c0)*IB.z.H+m.y1-m.y0):1};
const ibLin=c=>clamp(((c-IB.m.c0)*IB.z.H-IB.m.y0)/ibTot(),0,1);
/* f (0 a 1 no capítulo) ↔ página; a folga cobre o arredondamento de 3 casas com que a posição é guardada */
const ibColOf=f=>IB.m?clamp(IB.m.c0+Math.floor((f*ibTot()+IB.m.y0+Math.min(IB.z.H*.2,ibTot()*.0006+2))/IB.z.H),0,IB.C-1):0;
function ibLay(){const d=$('#rdScroll'),b=$('#ib'),p=$('#rdPaper');if(!IB.on||!b||!d.clientWidth||!d.clientHeight)return;
 const z=ibSize(d.clientWidth,d.clientHeight),fs=parseFloat(p.style.getPropertyValue('--fs'))||18,lh=fs*(parseFloat(p.style.getPropertyValue('--lh'))||1.7);z.H=Math.max(lh*4,Math.floor((z.ph-2*z.my)/lh)*lh);
 const key=[z.n,z.pw,z.ph,fs,lh,p.style.getPropertyValue('--bf')].join(),same=key===IB.key;IB.z=z;IB.n=z.n;IB.key=key;
 b.className='ib n'+z.n;for(const [k,v] of [['--ibw',z.pw],['--ibh',z.ph],['--ibx',z.mx],['--iby',z.my],['--ibH',z.H]])b.style.setProperty(k,v+'px');
 const g=2*z.mx;IB.C=Math.max(1,Math.round((p.scrollWidth+g)/z.pw));IB.N=Math.ceil(IB.C/z.n);$('#ibT').style.left=IB.N*z.n*z.pw-1+'px';
 const R=$('#rdBody').getClientRects(),o=p.getBoundingClientRect();if(R.length){const a=R[0],e=R[R.length-1];IB.m={c0:ibCol(a),y0:a.top-o.top,c1:ibCol(e),y1:e.bottom-o.top}}else IB.m=null;
 ibTo(same?IB.s:Math.floor((IB.f>0?ibColOf(IB.f):0)/z.n),1)}
function ibTo(s,keep){if(!IB.z)return;IB.s=clamp(s,0,IB.N-1);const v=$('#ibV');if(!v)return;v.scrollLeft=IB.s*IB.n*IB.z.pw;if(!keep)IB.f=rxFrac();ibDress();rxScroll()}
/* cabeçalho, número da página, bordas das folhas e setas */
const ibHead=(c,sd)=>{const t=rxCh().title||'',open=c===0||c>=IB.C;return `<div class="ib-hd ${sd}" aria-hidden="true">${open?'':`<span>${esc(sd==='l'?RD.book.title:t)}</span>`}${c<IB.C?`<b>${c+1}</b>`:''}</div>`};
function ibDress(){const b=$('#ib');if(!b)return;const c=IB.s*IB.n,n=(RD.book.toc||[]).length||1,pr=clamp((RD.idx+(IB.m?rxSeen():0))/n,0,1);
 $('#ibHd').innerHTML=IB.n===2?ibHead(c,'l')+ibHead(c+1,'r'):ibHead(c,'r');b.style.setProperty('--ibl',Math.round(2+11*pr)+'px');b.style.setProperty('--ibr',Math.round(2+11*(1-pr))+'px');
 const a=$('#ibA'),z=$('#ibZ');if(a){a.disabled=!IB.s&&!RD.idx;z.disabled=IB.s>=IB.N-1&&RD.idx>=n-1}}

/* ---------- liga e desliga o livro em volta do texto ---------- */
function ibMode(){const on=rxCfg().md!=='rolo',s=$('#rdScroll'),p=$('#rdPaper'),r=$('#rx');if(!r)return;IB.on=on?1:0;r.classList.toggle('ib-on',on);
 if(on&&!$('#ib')){IB.key='';IB.s=0;IB.f=0;r.classList.remove('rx-toc');s.scrollTop=0;
  s.insertAdjacentHTML('beforeend',`<button class="ib-a" id="ibA" data-act="ibPrev" aria-label="Página anterior">${I('back')}</button><div class="ib" id="ib"><i class="ib-ed l"></i><i class="ib-ed r"></i><div class="ib-p l"></div><div class="ib-p r"></div><div class="ib-v" id="ibV"><i id="ibT"></i></div><div id="ibHd"></div><i class="ib-fold"></i></div><button class="ib-a z" id="ibZ" data-act="ibNext" aria-label="Próxima página">${I('back')}</button>`);
  $('#ibV').prepend(p);const v=$('#ibV');
  v.addEventListener('scroll',()=>{if(!IB.z)return;const w=IB.n*IB.z.pw,k=Math.floor((v.scrollLeft+w*.5)/w);if(v.scrollTop)v.scrollTop=0;if(Math.abs(v.scrollLeft-IB.s*w)>2)ibTo(k)});
  v.addEventListener('load',()=>ibLayT(),true);
  if(window.ResizeObserver){if(IB.ro)IB.ro.disconnect();IB.ro=new ResizeObserver(()=>ibLayT());IB.ro.observe(s)}
 }else if(!on&&$('#ib')){s.prepend(p);$('#ib').remove();$('#ibA').remove();$('#ibZ').remove();if(IB.ro)IB.ro.disconnect()}}
const ibLayT=debounce(()=>{if(IB.on&&$('#ib')&&!IB.lock){if(IB.fin)IB.fin();ibLay()}},90);
{const _a=rxLookApply;rxLookApply=function(...a){const r=_a.apply(this,a);ibMode();if(IB.on&&RD.words)ibLay();return r}}

/* ---------- posição: as mesmas funções do leitor, medidas em páginas ---------- */
{const _f=rxFrac,_g=rxGo,_s=rxSeen,_h=rxHead,_n=rxSnip,_o=rxSocial,_k=rxNear,_y=rxSide;
 rxFrac=function(){return IB.on&&$('#ib')?(IB.m?Math.round(ibLin(IB.s*IB.n)*1e4)/1e4:0):_f()};
 rxSeen=function(){return IB.on&&$('#ib')?(IB.m?ibLin((IB.s+1)*IB.n):0):_s()};
 rxGo=function(at){if(!IB.on||!$('#ib'))return _g(at);IB.f=at.f;ibLay();ibTo(Math.floor(ibColOf(at.f)/IB.n))};
 rxNear=function(a,b){return IB.on&&IB.m?Math.floor(ibColOf(a)/IB.n)===IB.s:_k(a,b)};
 rxSnip=function(){if(!IB.on||!IB.m)return _n();const c=IB.s*IB.n,e=[...$('#rdBody').children].find(x=>{const R=x.getClientRects();return R.length&&ibCol(R[0])>=c&&x.textContent.trim()});return e?e.textContent.trim().slice(0,90):''};
 rxHead=function(){_h();if(!IB.on||!RD.words||!$('#ib'))return;const w=$('#rxWh'),a=IB.s*IB.n+1,z=Math.min(IB.C,a+IB.n-1),n=(RD.book.toc||[]).length,left=Math.ceil(RD.words*(1-rxSeen())/230);if(w)w.textContent=`${RD.book.kind==='rpg'?'Seção':'Capítulo'} ${RD.idx+1} de ${n} · ${a===z?`página ${a}`:`páginas ${a} e ${z}`} de ${IB.C}${!isPhone()&&left>0?` · ${left} min para o fim`:''}`};
 rxSocial=function(...a){const r=_o.apply(this,a);if(IB.on&&RD.words&&$('#ib'))ibLay();return r}}
{const _m=ACT.rxSelM;ACT.rxSelM=()=>{const x=RD.sel;if(!IB.on||!x||!IB.m)return _m();rxSelHide();getSelection().removeAllRanges();const o=$('#rdPaper').getBoundingClientRect(),c=ibCol({left:x.box.left-IB.z.mx*.5});rxMarkAdd(clamp(((c-IB.m.c0)*IB.z.H+x.box.top-o.top-IB.m.y0)/ibTot(),0,1),x.q)}}
{const _s=showReaderCh;showReaderCh=async function(i,...a){IB.s=0;IB.f=0;IB.key='';RD.words=0;const r=await _s.call(this,i,...a);if($('#rx')){if(IB.on)ibLay();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if($('#rx')&&IB.on){IB.key='';ibLayT()}});if(IB.rd){IB.rd(true);IB.rd=null}}return r}}

/* ---------- virar a página ---------- */
/* cópia de uma página: só os blocos que aparecem nela, com um calço no lugar do que veio antes na mesma coluna */
function ibFace(col){const sd=IB.n===1||col%2?'r':'l',f=document.createElement('div');f.className='ib-f '+sd;f.setAttribute('aria-hidden','true');f.innerHTML=`<div class="ib-p ${sd}"></div><div class="ib-fv"></div>${ibHead(col,sd)}<i class="ib-sh"></i>`;
 const P=$('#rdPaper'),B=$('#rdBody');if(!P||col<0||col>=IB.C)return f;const o=P.getBoundingClientRect(),at=e=>{const R=e.getClientRects();return R.length?{c:ibCol(R[0]),y:R[0].top-o.top,d:ibCol(R[R.length-1])}:null};
 const hit=[];for(const k of P.children){if(k===B){for(const x of B.children){const q=at(x);if(q&&q.c<=col&&q.d>=col)hit.push([x,1,q]);else if(q&&q.c>col)break}}else{const q=at(k);if(q&&q.c<=col&&q.d>=col)hit.push([k,0,q])}}
 const p=P.cloneNode(false);p.classList.add('ib-cl');if(hit.length){const [a,inB,q]=hit[0],sp=document.createElement(inB&&a.previousElementSibling?a.previousElementSibling.tagName:'div');sp.className='ib-gap';sp.style.height=Math.max(0,q.y)+'px';let b=null;const body=()=>{if(!b){b=B.cloneNode(false);p.appendChild(b)}return b};
  if(inB&&a!==B.firstElementChild){body().classList.remove('dropcap');body().appendChild(sp)}else p.appendChild(sp);
  hit.forEach(([e,i],n)=>{const c=e.cloneNode(true);if(e.id==='rxEnd')c.classList.add('rxe');if(e.id==='rdDone')c.style.textAlign='center';if(!n)c.style.setProperty('margin-top','0','important');(i?body():p).appendChild(c)});
  p.style.transform=`translateX(${-(col-q.c)*IB.z.pw}px)`}
 [p,...p.querySelectorAll('[id]')].forEach(e=>e.removeAttribute('id'));f.querySelector('.ib-fv').appendChild(p);p.inert=true;return f}
async function ibTurn(d,change){rxSelHide();if(IB.lock)return;if(IB.fin)IB.fin();const b=$('#ib');if(!b||!IB.z||ibStill()){IB.lock=1;try{await change()}finally{IB.lock=0}return}
 const n=IB.n,two=n===2,c=IB.s*n,cov=two?ibFace(d>0?c:c+1):d<0?ibFace(c):null,leaf=document.createElement('div');leaf.className='ib-leaf '+(d<0&&two?'l':'r');
 const front=two?ibFace(d>0?c+1:c):d>0?ibFace(c):null;if(cov){cov.classList.add('ib-cov');b.appendChild(cov)}if(front)leaf.appendChild(front);if(front)b.appendChild(leaf);
 const clear=()=>{leaf.remove();if(cov)cov.remove();b.classList.remove('turning')};IB.lock=1;b.classList.add('turning');
 try{await change()}catch(e){console.warn(e)}finally{IB.lock=0}
 if(!b.isConnected||IB.n!==n)return clear();const m=IB.s*n;
 if(two){const k=ibFace(d>0?m:m+1);k.classList.add('ib-bk');leaf.appendChild(k)}else if(d>0){const k=document.createElement('div');k.className='ib-f l ib-bk';k.innerHTML='<div class="ib-p l"></div>';leaf.appendChild(k)}else{leaf.appendChild(ibFace(m));b.appendChild(leaf)}
 const [from,to]=two?[0,d>0?-180:180]:d>0?[0,-180]:[-180,0],o={duration:two?760:560,easing:'cubic-bezier(.42,.04,.22,1)',fill:'both'};
 const an=leaf.animate([{transform:`rotateY(${from}deg)`},{transform:`rotateY(${to}deg)`}],o);
 leaf.querySelectorAll('.ib-sh').forEach(x=>x.animate([{opacity:0},{opacity:1,offset:.5},{opacity:0}],o));
 let end;const done=new Promise(r=>end=r),fin=()=>{if(IB.fin!==fin)return;IB.fin=null;an.cancel();clear();end()};IB.fin=fin;an.onfinish=fin;return done}
const ibCan=d=>d>0?IB.s<IB.N-1||RD.idx<((RD.book.toc||[]).length-1):IB.s>0||RD.idx>0;
function ibStep(d){if(!IB.on||!IB.z||IB.lock||!ibCan(d))return;const s=IB.s+d;return ibTurn(d,s<0?()=>{RD.at={f:1};return showReaderCh(RD.idx-1)}:s>=IB.N?()=>showReaderCh(RD.idx+1):()=>ibTo(s))}
ACT.ibPrev=()=>ibStep(-1);ACT.ibNext=()=>ibStep(1);
document.addEventListener('keydown',e=>{if(!IB.on||!$('#ib')||$('.ov,.ib-op,.ik-pop')||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;const btn=e.target.closest&&e.target.closest('button,a,[role=button]');
 const d=e.key==='PageDown'||(e.key===' '&&!e.shiftKey&&!btn)?1:e.key==='PageUp'||(e.key===' '&&e.shiftKey&&!btn)?-1:0;if(d){e.preventDefault();ibStep(d)}else if(e.key==='Home'||e.key==='End'){e.preventDefault();ibTo(e.key==='Home'?0:IB.N-1)}});
/* toque: deslizar vira; tocar perto da borda também. Clique em botão, link, comentário ou texto selecionado não vira */
{let x0=0,y0=0,t0=0,sw=0;const inB=e=>IB.on&&e.target.closest&&e.target.closest('#rdScroll')&&$('#ib');
 document.addEventListener('touchstart',e=>{if(!inB(e)||e.touches.length>1){t0=0;return}x0=e.touches[0].clientX;y0=e.touches[0].clientY;t0=Date.now()},{passive:true});
 document.addEventListener('touchend',e=>{if(!t0||!inB(e))return;const q=e.changedTouches[0],dx=q.clientX-x0,dy=q.clientY-y0;if(Math.abs(dx)>44&&Math.abs(dx)>Math.abs(dy)*1.4&&Date.now()-t0<900&&getSelection().isCollapsed){sw=Date.now();ibStep(dx<0?1:-1)}t0=0},{passive:true});
 document.addEventListener('click',e=>{if(!inB(e)||Date.now()-sw<400||e.target.closest('button,a,mark,input,textarea,select,summary,img,form')||!getSelection().isCollapsed||$('#rxSel')||!$('#rxL').hidden)return;const r=$('#ib').getBoundingClientRect(),k=(e.clientX-r.left)/r.width,z=IB.n===2?.09:.2;if(k<z)ibStep(-1);else if(k>1-z)ibStep(1)});
 let wt=0;document.addEventListener('wheel',e=>{if(!inB(e)||e.ctrlKey)return;const v=Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX;if(Math.abs(v)<18||Date.now()-wt<650)return;wt=Date.now();ibStep(v>0?1:-1)},{passive:true})}

/* ---------- aparência: jeito de ler e animação ---------- */
{const _d=rxLookDraw;rxLookDraw=function(...a){_d.apply(this,a);const c=rxCfg(),on=c.md!=='rolo',sg=(k,v,L)=>`<div class="rx-sg" role="group">${L.map(([x,l])=>`<button data-act="rxOpt" data-k="${k}" data-v="${x}" class="${v===x?'on':''}" aria-pressed="${v===x}">${l}</button>`).join('')}</div>`,l=$('#rxL');
 l.insertAdjacentHTML('afterbegin',sg('md',on?'livro':'rolo',[['livro','Livro aberto'],['rolo','Rolagem']]));const w=l.querySelector('[data-k=w]');if(on&&w)w.parentElement.remove();
 l.querySelector('[data-act=rxReset]').insertAdjacentHTML('beforebegin',sg('an',c.an==='nao'?'nao':'sim',[['sim','Com animação'],['nao','Sem animação']]))}}
/* o papel moderno traz letra sem serifa, se a pessoa não escolheu outra */
{const _o=ACT.rxOpt;ACT.rxOpt=el=>{const {k,v}={...el.dataset};if(k==='ft')rxSet({af:0});if(k==='bg'){const c=rxCfg();if(v==='claro'&&!c.ft)rxSet({ft:'Inter',af:1});else if(v!=='claro'&&c.af)rxSet({ft:'',af:0})}return _o(el)}}

/* ---------- da estante à página do livro: a capa vai junto ---------- */
document.addEventListener('click',e=>{let t=e.target.closest&&e.target.closest('[data-act]');if(!t)return;let c=t.querySelector('.cover');for(let i=0;!c&&t&&i<3;i++){t=t.parentElement;c=t&&t.children.length<8?t.querySelector('.cover'):null}IB.src=c?{el:c,t:Date.now()}:null},true);
const ibSrc=()=>{const s=IB.src;IB.src=null;if(!s||!s.el.isConnected||Date.now()-s.t>4e3)return null;const r=s.el.getBoundingClientRect();return r.width>20&&r.bottom>0&&r.top<innerHeight?r:null};
{const _b=renderBook;renderBook=function(p,...a){const r=$('.reader')?null:ibSrc(),q=_b.call(this,p,...a),c=$('.bk-cv');if(r&&c&&!ibStill()){const t=c.getBoundingClientRect(),e='cubic-bezier(.22,.7,.18,1)';
  c.animate([{transform:`translate(${r.left-t.left}px,${r.top-t.top}px) scale(${r.width/t.width},${r.height/t.height})`,zIndex:5},{transform:'none',zIndex:5}],{duration:560,easing:e});
  $$('.bk-t>*,.bk-2').forEach((x,i)=>x.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:420,delay:140+Math.min(i,7)*45,easing:'ease-out',fill:'backwards'}));const m=$('.bk-amb');if(m)m.animate([{opacity:0},{opacity:getComputedStyle(m).opacity}],{duration:700})}return q}}

/* ---------- abrir o livro ---------- */
function ibOpen(src){if(rxCfg().md==='rolo'||ibStill())return null;let c=src;if(!c||!c.isConnected)c=$('.cover.bkcov');const r=c&&c.getBoundingClientRect(),vis=r&&r.width>20&&r.bottom>40&&r.top<innerHeight-40;
 const B=IB_BAR(),z=ibSize(innerWidth,innerHeight-B.t-B.b),x=(innerWidth-z.pw)/2,y=B.t+(innerHeight-B.t-B.b-z.ph)/2,o=document.createElement('div');o.className='ib-op';o.dataset.bg=rxCfg().bg;o.setAttribute('aria-hidden','true');
 o.innerHTML='<div class="ib-ob"><div class="ib-blk"><div class="ib-p r"></div></div><div class="ib-lv" style="--k:1"><div class="ib-f r"><div class="ib-p r"></div></div><div class="ib-f l ib-bk"><div class="ib-p l"></div></div></div><div class="ib-lv" style="--k:2"><div class="ib-f r"><div class="ib-p r"></div></div><div class="ib-f l ib-bk"><div class="ib-p l"></div></div></div><div class="ib-lv ib-cvr" style="--k:3"><div class="ib-f ib-cf"></div><div class="ib-f ib-bk ib-in"></div></div></div>';
 const ob=o.firstChild,put=(l,t,w,h)=>{ob.style.cssText=`left:${l}px;top:${t}px;--ibw:${w}px;--ibh:${h}px`};put(x,y,z.pw,z.ph);
 if(c){const w0=c.offsetWidth||200,k=c.cloneNode(true);k.style.cssText+=`;zoom:${z.pw/w0};width:${w0}px;height:${z.ph/z.pw*w0}px`;k.classList.remove('bkcov');k.classList.add('ib-cz');const cs=getComputedStyle(c),t0=c.querySelector('.ct');k.style.padding=cs.padding;if(t0&&k.querySelector('.ct'))k.querySelector('.ct').style.fontSize=getComputedStyle(t0).fontSize;$('.ib-cf',o).appendChild(k)}
 document.body.appendChild(o);document.body.classList.add('ib-opening');const A=[],an=(e,k,p)=>{const q=e.animate(k,{fill:'both',...p});A.push(q);return q.finished.catch(()=>{})};let dead=0;const kill=()=>{if(dead)return;dead=1;A.forEach(q=>q.cancel());o.remove();document.body.classList.remove('ib-opening');document.removeEventListener('keydown',esc1,true)};
 let skip;const skp=new Promise(s=>skip=s),esc1=e=>{if(e.key==='Escape'||e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();skip()}};o.onclick=skip;document.addEventListener('keydown',esc1,true);
 an(o,[{backgroundColor:'transparent',backgroundImage:'none'},{}],{duration:1});an(o,[{opacity:0},{opacity:1}],{duration:260,easing:'ease-out'});
 const near=vis?an(ob,[{transform:`translate(${r.left-x}px,${r.top-y}px) scale(${r.width/z.pw},${r.height/z.ph})`},{transform:'none'}],{duration:680,easing:'cubic-bezier(.3,.02,.14,1)'}):an(ob,[{transform:`translate(${z.pw*.06}px,${z.ph*.06}px) scale(.88)`,opacity:0},{transform:'none',opacity:1}],{duration:520,easing:'cubic-bezier(.2,.7,.2,1)'});
 const slow=setTimeout(()=>document.body.classList.remove('ib-opening'),1700),life=setTimeout(kill,15e3);
 return async rdy=>{const step=async()=>{const ok=(await Promise.all([rdy,near]))[0];clearTimeout(slow);document.body.classList.add('ib-opening');const b=$('#ib');if(dead||!ok||!b||!IB.z)return;
   const R=b.getBoundingClientRect(),q=IB.z,two=IB.n===2,X=R.left+(two?q.pw:0),c0=IB.s*IB.n;const cz=$('.ib-cz',o);if(cz){const k0=q.pw/z.pw;cz.style.zoom=(parseFloat(cz.style.zoom)||1)*k0;cz.style.height=(parseFloat(cz.style.height)||0)*(q.ph/z.ph)/k0+'px'}
   put(X,R.top,q.pw,q.ph);for(const [k,v] of [['--ibx',q.mx],['--iby',q.my],['--ibH',q.H]])ob.style.setProperty(k,v+'px');$('.ib-blk',o).replaceChildren(ibFace(two?c0+1:c0));if(two){const l=ibFace(c0);l.classList.add('ib-bk');$$('.ib-lv',o)[0].lastElementChild.replaceWith(l)}
   ob.className='ib-ob n'+IB.n;const e='cubic-bezier(.45,.03,.2,1)',L=$$('.ib-lv',o);an(ob,[{transform:`translate(${x-X}px,${y-R.top}px) scale(${z.pw/q.pw},${z.ph/q.ph})`},{transform:'none'}],{duration:1000,easing:e});
   const M=[an(L[2],[{transform:'rotateY(0deg)'},{transform:'rotateY(-180deg)'}],{duration:1050,easing:e}),an(L[1],[{transform:'rotateY(0deg)'},{transform:'rotateY(-180deg)'}],{duration:980,delay:230,easing:e}),an(L[0],[{transform:'rotateY(0deg)'},{transform:'rotateY(-180deg)'}],{duration:920,delay:400,easing:e})];
   await Promise.all(M);if(!dead)await an(o,[{opacity:1},{opacity:0}],{duration:240})};
  await Promise.race([step(),skp.then(()=>rdy)]);clearTimeout(life);clearTimeout(slow);kill()}}
{const _r=renderReader;renderReader=async function(...a){const s=IB.src;IB.src=null;const go=ibOpen(s&&Date.now()-s.t<4e3?s.el:null);const rdy=new Promise(r=>IB.rd=r),mine=IB.rd,q=_r.apply(this,a);if(go)go(rdy);try{return await q}finally{mine(false)}}}

/* ---------- apresentação da obra ---------- */
ACT.bkTocGo=()=>{const t=$('#bkToc');if(t){t.scrollIntoView({block:'start',behavior:ibStill()?'auto':'smooth'});const b=t.querySelector('button');if(b)b.focus({preventScroll:true})}};
const bkFavDraw=()=>{const b=$('#bkFav'),p=S.BK;if(!b||!p)return;const x=libGet(p.owner,p.id),on=!!(x&&x.fv);b.innerHTML=I('star')+(on?' Favorito':' Favoritar');b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)};
ACT.bkFav=()=>{const p=S.BK;if(VISITOR())return visitorBlock('guardar favoritos');const x=libGet(p.owner,p.id)||libPut(p);if(!x)return;x.fv=x.fv?0:1;savePrefs();toast(x.fv?'Está nos seus favoritos':'Saiu dos favoritos');bkDraw()};
{const _d=bkDraw;bkDraw=function(...a){const r=_d.apply(this,a);bkFavDraw();return r}}
function bkProg(p,lb){if(!lb||lb.st==='quero')return'';const n=p.chapters||lb.n||1,nw=serNew(lb),done=lb.st==='lido'&&!nw,i=serAt(lb),pc=done?100:Math.min(99,Math.round((i+(i===lb.i?lb.p||0:0))/n*100));return `<div class="bk-pg"><span>${done?'Leitura concluída':`Capítulo ${i+1} de ${n}`}</span><i class="pbar" role="progressbar" aria-label="Progresso da leitura" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pc}"><i style="width:${pc}%"></i></i><b>${pc}%</b></div>`}
const bkGoL=lb=>lb&&lb.st==='lido'&&!serNew(lb)?'Ler de novo':lb&&lb.st!=='quero'?'Continuar leitura':'Começar a ler';
ACT.bkRead=async()=>{const p=S.BK,l=libGet(p.owner,p.id),s=IB.src;if(!await ageOK(p))return;if(s)IB.src={...s,t:Date.now()};renderReader(p.owner,p.id,l&&l.st==='lido'&&!serNew(l)?0:serAt(l))};
/* na Biblioteca, tocar na obra mostra a apresentação; o botão Continuar vai direto para a leitura */
ACT.libOpen=async el=>{const {o,id}={...el.dataset},s=IB.src;await loadPubs();const p=pubFind(o,id);if(s)IB.src={...s,t:Date.now()};p?renderBook(p):ACT.libRead(el)};
