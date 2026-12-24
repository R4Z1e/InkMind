/* ============ v55: InkBook — arrastar, fechar, páginas do livro, sumário, modos, ajustes e sons ============
   Modos (S.prefs.rd.md): livro (duas páginas, folha que curva), pagina (uma por vez, troca simples), rolo (contínuo).
   Página do livro = páginas dos capítulos anteriores + página neste. Só o capítulo aberto é medido; os outros são estimados
   pelas palavras (toc[].w, desde a v55) até serem abertos, por isso o total aparece com "~".
   Progresso por capítulo: S.prefs.lib[chave].r = 4 letras por capítulo (3 últimas do id + 0 a 9, "a" = lido até o fim). */
/* ---------- páginas do livro inteiro ---------- */
const IBP={key:'',m:{},r:0,at:[],n:0,est:0};
function ibMeas(){const toc=RD.book.toc||[],c=rxCh();if(!c.id||!IB.z||!RD.words)return;const k=rxKey()+IB.key;if(IBP.key!==k){IBP.key=k;IBP.m={};IBP.r=0}IBP.m[c.id]=IB.C;
 const z=IB.z,p=$('#rdPaper'),fs=parseFloat(p.style.getPropertyValue('--fs'))||18,lh=fs*(parseFloat(p.style.getPropertyValue('--lh'))||1.7);if(!IBP.r)IBP.r=RD.words>300?Math.max(.0005,(IB.C-.5)/RD.words):6/((z.H/lh)*((z.pw-2*z.mx)/(fs*.47)));
 const kn=toc.reduce((a,t)=>a+(t.w||0),0),un=toc.filter(t=>t.w==null).length,av=un?Math.max(0,((RD.p&&RD.p.words)||0)-kn)/un||RD.words:0;let n=0;IBP.est=0;IBP.at=toc.map(t=>{const a=n,g=IBP.m[t.id];if(!g)IBP.est=1;n+=g||Math.max(1,Math.ceil((t.w==null?av:t.w)*IBP.r+.5));return a});IBP.n=n}
const ibBase=()=>IBP.at[RD.idx]||0;
const ibWork=()=>{const n=(RD.book.toc||[]).length||1;return IB.on&&IBP.n?clamp((ibBase()+Math.min(IB.C,(IB.s+1)*IB.n))/IBP.n,0,1):clamp((RD.idx+rxSeen())/n,0,1)};
/* linha do topo: capítulo, página e quanto do livro já foi */
function ibBar(){if(!RD.words||!$('#rx'))return;const n=(RD.book.toc||[]).length,pc=Math.floor(ibWork()*100+.001),w=$('#rxWh'),nx=(RD.book.toc||[])[RD.idx+1];if(nx&&rxSeen()>.55)rdGet(nx.id).catch(()=>{});
 if(!IB.on||!$('#ib'))return;const a=ibBase()+IB.s*IB.n+1,z=Math.min(ibBase()+IB.C,a+IB.n-1),t=(IBP.est?'~':'')+IBP.n,ph=isPhone(),cp=RD.book.kind==='rpg'?'Seção':ph?'Cap.':'Capítulo';
 if(w)w.textContent=`${cp} ${RD.idx+1} de ${n} · ${a===z?(ph?'pág. ':'página ')+a:(ph?'págs. ':'páginas ')+a+' e '+z} de ${t} · ${pc}%`;const b=$('#rxPb');if(b)b.style.width=pc+'%'}

/* ---------- progresso de cada capítulo ---------- */
const rdLv=x=>{const o={},s=x&&x.r||'';for(let i=0;i+3<s.length;i+=4)o[s.slice(i,i+3)]=parseInt(s[i+3],11);return o};
{const _p=rxPos;rxPos=function(f){const r=_p.apply(this,arguments);if($('#rx')&&RD.words){const x=libGet(RD.owner,RD.pid),id=String(rxCh().id||'').slice(-3);if(x&&x.i===RD.idx&&id.length===3){const L=rdLv(x),v=rxSeen()>.95?10:Math.floor(rxSeen()*10);if(!(L[id]>=v)){L[id]=v;x.r=Object.entries(L).slice(-400).map(([k,q])=>k+q.toString(11)).join('');if(f)savePrefs();else RD.dirty=1}}}return r}}

/* ---------- sumário ---------- */
const sumPg=i=>{const c=RD.book.toc[i],x=libGet(RD.owner,RD.pid),v=rdLv(x)[String(c.id).slice(-3)],pc=i===RD.idx&&RD.words?Math.max(v*10||0,Math.round(rxSeen()*100)):v*10||0,pg=IB.on&&IBP.at.length?IBP.at[i]+1:0;return (pg?`<b class="sm-p" title="${IBP.est?'Página estimada':'Página'}">${pg}</b>`:'')+(pc?`<i class="sm-b" role="img" aria-label="${pc>=99?'Lido':pc+'% lido'}"><i style="width:${Math.min(100,pc)}%"></i></i>`:'')};
const sumNav=()=>{const n=(RD.book.toc||[]).length;return n?`<div class="sm-n"><button class="btn sm ghost" data-act="sumGo" data-d="-1" ${RD.idx?'':'disabled'}>Anterior</button><button class="btn sm ghost" data-act="sumGo" data-d="0">Início do capítulo</button><button class="btn sm ghost" data-act="sumGo" data-d="1" ${RD.idx<n-1?'':'disabled'}>Próximo</button></div>`:''};
function ibChap(d){const n=(RD.book.toc||[]).length,i=RD.idx+d;if(!d){if(!IB.on){$('#rdScroll').scrollTop=0;return}return IB.s?ibTurn(-1,()=>ibTo(0)):null}if(i<0||i>=n||IB.lock)return;return IB.on?ibTurn(d,()=>showReaderCh(i)):showReaderCh(i)}
ACT.sumGo=el=>{const d=+el.dataset.d;if(rxOver())rxDrawer('');ibChap(d)};
{const _t=ACT.rxToc;ACT.rxToc=function(...a){rxSide();return _t.apply(this,a)}}

/* ---------- arrastar a folha ---------- */
{let D=null;const free=()=>IB.on&&$('#ib')&&!$('.ib-op,.ov,.ik-pop')&&!IB.lock;
 const begin=(d,x)=>{if(!ibCan(d))return;if(IB.fin)IB.fin();const s0=IB.s,s=s0+d;D.d=d;D.x0=x;IB.drag=Date.now();if(IB.mode!=='livro'||ibStill()||s<0||s>=IB.N){D.only=1;return}rxSelHide();
  const me=D;ibSet(d,()=>ibTo(s)).then(T=>{if(!T)return;me.T=T;const back=()=>{if(IB.fin!==back)return;IB.fin=null;T.clear();ibTo(s0)};me.s0=s0;me.back=back;IB.fin=back;if(me.end)finish(me);else move(me)})};
 const pr=m=>clamp((m.d>0?-1:1)*(m.x-m.x0)/m.span,0,1),move=m=>{if(!m.T||m.gone)return;const p=pr(m);m.T.sh.set(m.T.rev?ibTofX(-1+2*p):ibTofX(1-2*p))};
 const finish=m=>{if(m.gone)return;m.gone=1;IB.drag=Date.now();const p=pr(m),v=(m.d>0?-1:1)*m.v,ok=v>.3||(p>.34&&v>-.25);if(IB.fin!==m.back)return;const T=m.T,R=ibRun(T.sh,ok?T.to:1-T.to,Math.max(170,ibMs()*(ok?1-p*.8:p)*.8),ibOut);if(ok)ibSnd('flip');
  const fin=()=>{if(IB.fin!==fin)return;IB.fin=null;R.stop();T.clear();if(!ok)ibTo(m.s0)};IB.fin=fin;R.done.then(fin)};
 const upd=(x,m)=>{const n=performance.now();if(n-m.t>8){m.v=.6*(x-m.x)/(n-m.t)+.4*m.v;m.t=n}m.x=x};
 const over=()=>{const m=D;D=null;if(!m||!m.d)return;if(performance.now()-m.t>90)m.v=0;if(m.only){IB.drag=Date.now();const dx=(m.d>0?-1:1)*(m.x-m.x0);if(dx>44||(dx>18&&Math.abs(m.v)>.3))ibStep(m.d);return}m.end=1;if(m.T)finish(m)};
 /* mouse: só pelas margens de fora, para não atrapalhar a seleção de texto */
 document.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button||!e.target.closest||!e.target.closest('.ib-gr')||!free())return;e.preventDefault();const s=e.target.closest('.ib-gr').classList.contains('l')?-1:1;D={ms:s,px:e.clientX,x:e.clientX,t:performance.now(),v:0,span:IB.n===2?IB.z.pw*1.9:IB.z.pw*.95}});
 document.addEventListener('pointermove',e=>{if(!D||!D.ms||e.pointerType!=='mouse')return;if(!(e.buttons&1))return over();upd(e.clientX,D);if(!D.d){if((D.ms>0?D.px-e.clientX:e.clientX-D.px)>4)begin(D.ms,D.px)}else move(D)});
 document.addEventListener('pointerup',e=>{if(D&&D.ms)over()});
 document.addEventListener('touchstart',e=>{if(e.touches.length>1){if(D&&D.d){D.v=0;D.x=D.x0;over()}D=null;return}if(!e.target.closest||!e.target.closest('#rdScroll')||!free()||!getSelection().isCollapsed)return;const q=e.touches[0];D={th:1,px:q.clientX,py:q.clientY,x:q.clientX,t:performance.now(),v:0,span:IB.z.pw*(IB.n===2?1.1:.85)}},{passive:true});
 document.addEventListener('touchmove',e=>{if(!D||!D.th)return;const q=e.touches[0],dx=q.clientX-D.px,dy=q.clientY-D.py;if(!D.d){if(Math.abs(dy)>14&&Math.abs(dy)>Math.abs(dx)){D=null;return}if(Math.abs(dx)<9||Math.abs(dx)<Math.abs(dy)*1.2)return;if(!getSelection().isCollapsed){D=null;return}upd(q.clientX,D);begin(dx<0?1:-1,q.clientX);if(!D.d)D=null;return}upd(q.clientX,D);move(D)},{passive:true});
 document.addEventListener('touchend',()=>{if(D&&D.th)over()},{passive:true});document.addEventListener('touchcancel',()=>{if(D&&D.th&&D.d){D.v=0;D.x=D.x0;over()}D=null},{passive:true})}
{const _m=ibMode;ibMode=function(){_m();const b=$('#ib');if(b&&!b.querySelector('.ib-gr'))b.insertAdjacentHTML('beforeend','<i class="ib-gr l"></i><i class="ib-gr r"></i>')}}

/* ---------- fechar o livro ---------- */
function ibShut(){if(!IB.on||IB.mode!=='livro'||ibStill()||!IB.m||!$('#ib'))return null;const R=$('#ib').getBoundingClientRect(),q=IB.z,two=IB.n===2,X=R.left+(two?q.pw:0),c0=IB.s*IB.n,o=document.createElement('div');o.className='ib-op cl';o.dataset.bg=rxCfg().bg;o.setAttribute('aria-hidden','true');o.innerHTML='<div class="ib-bgd"></div>'+IB_BOOK;
 const ob=$('.ib-ob',o);ob.className='ib-ob n'+IB.n;ob.style.cssText=`left:${X}px;top:${R.top}px;--ibw:${q.pw}px;--ibh:${q.ph}px;--ibx:${q.mx}px;--iby:${q.my}px;--ibH:${q.H}px`;$('.ib-blk',o).replaceChildren(ibFace(two?c0+1:c0));const L=$$('.ib-lv',o);if(two){const l=ibFace(c0);l.classList.add('ib-bk');L[0].lastElementChild.replaceWith(l)}
 const h=document.createElement('div');h.style.cssText='position:fixed;left:0;top:0;width:300px;visibility:hidden';h.innerHTML=coverHTML(RD.p||RD.book);document.body.appendChild(h);$('.ib-cf',o).appendChild(ibCover(h.firstElementChild,q));h.remove();L.forEach(l=>l.style.transform='rotateY(-180deg)');document.body.appendChild(o);ibSnd('close');
 const oid=RD.pid;return async ready=>{const A=[];let dead=0;const kill=()=>{if(dead)return;dead=1;A.forEach(a=>a.cancel());o.remove();if(hid)hid.style.visibility=''};let hid=null;const an=(e,k,p)=>{const a=e.animate(k,{fill:'both',...p});A.push(a);return a.finished.catch(()=>{})};o.onclick=kill;const e='cubic-bezier(.42,.03,.25,1)',mx=(innerWidth-q.pw)/2-X;
  const T=[an(ob,[{transform:'none'},{transform:`translateX(${mx}px)`}],{duration:640,easing:e}),...L.map((l,i)=>an(l,[{transform:'rotateY(-180deg)'},{transform:'rotateY(0deg)'}],{duration:[470,520,600][i],delay:[0,35,70][i],easing:e}))];await Promise.all([...T,Promise.race([ready,new Promise(r=>setTimeout(r,2500))])]);if(dead)return;
  const c=$('.bk-cv .cover')||$(`.rdrow [data-id="${CSS.escape(oid)}"]`)&&$(`.rdrow [data-id="${CSS.escape(oid)}"]`).closest('.rdrow').querySelector('.cover'),r=c&&c.getBoundingClientRect(),vis=r&&r.bottom>0&&r.top<innerHeight;an($('.ib-bgd',o),[{opacity:1},{opacity:0}],{duration:330,easing:'ease-in'});
  if(vis){hid=c;c.style.visibility='hidden';await an(ob,[{transform:`translateX(${mx}px)`},{transform:`translate(${r.left-X}px,${r.top-R.top}px) scale(${r.width/q.pw},${r.height/q.ph})`}],{duration:400,easing:'cubic-bezier(.3,.05,.15,1)'});c.style.visibility='';await an(o,[{opacity:1},{opacity:0}],{duration:110})}
  else await an(ob,[{transform:`translateX(${mx}px)`,opacity:1},{transform:`translate(${mx+q.pw*.06}px,${q.ph*.06}px) scale(.88)`,opacity:0}],{duration:300,easing:'ease-in'});kill()}}
{const _b=ACT.envBack;ACT.envBack=function(...a){if(!$('#rx')||$('.ib-op'))return _b.apply(this,a);if(IB.fin)IB.fin();rxPos(true);const go=ibShut(),r=_b.apply(this,a);if(go)go(r);return r}}

/* ---------- modo contínuo: seguir rolando abre o próximo capítulo ---------- */
{let ac=0,at=0,y0=null;const end=()=>{const s=$('#rdScroll');return s&&!IB.on&&$('#rx')&&RD.words&&RD.idx<(RD.book.toc||[]).length-1&&s.scrollTop+s.clientHeight>=s.scrollHeight-3},go=()=>{ac=0;at=Date.now();showReaderCh(RD.idx+1)};
 document.addEventListener('wheel',e=>{if(!end()||e.deltaY<=0||!e.target.closest('#rdScroll')||Date.now()-at<900){ac=0;return}ac+=e.deltaY;if(ac>420)go()},{passive:true});
 document.addEventListener('touchstart',e=>{y0=end()&&e.target.closest('#rdScroll')?e.touches[0].clientY:null},{passive:true});document.addEventListener('touchend',e=>{if(y0!=null&&y0-e.changedTouches[0].clientY>110&&end())go();y0=null},{passive:true});
 const _o=rxSocial;rxSocial=function(...a){const r=_o.apply(this,a),x=$('#rxEnd');if(x&&!IB.on&&RD.words&&RD.idx<(RD.book.toc||[]).length-1)x.insertAdjacentHTML('beforeend','<p class="muted small rx-go">Continue rolando para o próximo capítulo</p>');return r}}

/* ---------- ajustes da leitura ---------- */
const RX_FTS=['Literata','Lora','Merriweather','EB Garamond','Crimson Pro','Libre Baskerville','Source Serif 4','Alegreya','Spectral','Inter','Nunito','Atkinson Hyperlegible','Courier Prime'];
rxLookDraw=function(){const c=rxCfg(),s=RD.book.settings||{},l=$('#rxL'),op=l.querySelector('.rx-ma'),open=op&&op.open,fo=l.querySelector('.rx-fo'),fop=fo&&fo.open,fy=fo?fo.lastElementChild.scrollTop:0,y=l.scrollTop,fs=c.fs||Math.max(17,+s.fontSize||18),lh=+(c.lh||s.lineHeight||1.7),bk=c.md!=='rolo',
 seg=(k,L,v,t)=>`<div class="rx-rw">${t?`<span id="rs_${k}">${t}</span>`:''}<div class="rx-sg" role="group" ${t?`aria-labelledby="rs_${k}"`:'aria-label="Modo de leitura"'}>${L.map(([a,n])=>`<button data-act="rxOpt" data-k="${k}" data-v="${a}" class="${String(v)===String(a)?'on':''}" aria-pressed="${String(v)===String(a)}">${n}</button>`).join('')}</div></div>`,
 st=(k,t,v,a,b)=>`<div class="rx-st"><span>${t}</span><button data-act="rxStep" data-k="${k}" data-d="-1" aria-label="${a}">−</button><b>${v}</b><button data-act="rxStep" data-k="${k}" data-d="1" aria-label="${b}">+</button></div>`;
 l.innerHTML=seg('md',[['livro','Livro'],['pagina','Página'],['rolo','Contínuo']],c.md)+`<div class="rx-bg" role="group" aria-label="Papel">${RX_BG.map(([k,n])=>`<button data-act="rxOpt" data-k="bg" data-v="${k}" data-bg="${k}" class="${c.bg===k?'on':''}" aria-pressed="${c.bg===k}"><i>Aa</i>${n}</button>`).join('')}</div>`
  +st('fs','Tamanho',fs,'Diminuir a letra','Aumentar a letra')+st('lh','Entre linhas',lh.toFixed(1).replace('.',','),'Diminuir o espaço','Aumentar o espaço')
  +`<details class="rx-fo" ${fop?'open':''}><summary>Letra<b style="font-family:${fontStack(c.ft||s.bodyFont||'Literata')}">${c.ft?esc(c.ft):'Do livro'}</b></summary><div class="rx-fl" id="rxFt" role="group" aria-label="Letra">${['',...RX_FTS].map(f=>`<button data-act="rxOpt" data-k="ft" data-v="${f}" class="${c.ft===f?'on':''}" aria-pressed="${c.ft===f}" style="font-family:${fontStack(f||s.bodyFont||'Literata')}">${f||'Do livro'}${f?'':`<small>${esc(s.bodyFont||'Literata')}</small>`}</button>`).join('')}</div></details>`
  +`<details class="rx-ma" ${open?'open':''}><summary>Mais ajustes</summary><div class="rx-mr">${st('ps','Entre parágrafos',String(+c.ps||0).replace('.',','),'Diminuir o espaço','Aumentar o espaço')}${bk?seg('mg',[['estreita','Estreita'],['','Normal'],['larga','Larga']],c.mg||'','Margens'):isPhone()?'':seg('w',RX_W,c.w,'Largura')}${seg('al',[['','Do livro'],['justify','Justificado'],['left','À esquerda']],c.al||'','Alinhamento')}${c.md==='livro'?seg('sp',[['lenta','Lenta'],['','Normal'],['rapida','Rápida']],c.sp||'','Virada'):''}${bk?seg('an',[['sim','Com'],['nao','Sem']],c.an==='nao'?'nao':'sim','Animação'):''}
   ${c.md==='livro'?seg('snd',[['0','Desligado'],['1','Ligado']],+c.snd?'1':'0','Som do papel')+(+c.snd?`<label class="rx-rw"><span>Volume</span><input type="range" id="rxVol" min="5" max="100" step="5" value="${+c.vol||50}"></label>`:''):''}</div></details><button class="btn sm ghost" data-act="rxReset">Voltar ao padrão do livro</button>`;l.scrollTop=y;$('#rxFt').scrollTop=fy;
 const v=$('#rxVol');if(v)v.onchange=()=>{rxSet({vol:+v.value});ibSnd('flip')}};
{const _o=ACT.rxOpt;ACT.rxOpt=el=>{const {k,v}={...el.dataset};if(k==='snd'){rxSet({snd:+v});rxLookDraw();if(+v)ibSnd('flip');return}const r=_o(el);const f=$(`#rxL [data-k="${k}"][data-v="${v}"]`);if(f)f.focus({preventScroll:true});return r}}
{const _s=ACT.rxStep;ACT.rxStep=el=>{const {k,d}={...el.dataset};if(k==='ps')rxKeep({ps:clamp(Math.round(((+rxCfg().ps||0)+d*.2)*10)/10,0,2)});else _s(el);const f=$(`#rxL [data-act=rxStep][data-k="${k}"][data-d="${d}"]`);if(f)f.focus({preventScroll:true})}}

/* ---------- sons do papel: feitos na hora, sem arquivo; desligados até a pessoa ligar ---------- */
let ibAC=null;
function ibSnd(k){const c=rxCfg();if(!+c.snd||VISITOR()&&!c.snd)return;if(navigator.userActivation&&!navigator.userActivation.hasBeenActive)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ibAC=ibAC||new AC();if(ibAC.state==='suspended')ibAC.resume();
 const x=ibAC,t=x.currentTime+.01,d=k==='flip'?.42*({lenta:1.4,rapida:.7}[c.sp]||1):k==='open'?.7:.5,n=Math.floor(x.sampleRate*d),b=x.createBuffer(1,n,x.sampleRate),D=b.getChannelData(0);let g=0;for(let i=0;i<n;i++){if(i%90===0)g=.45+Math.random()*.55;D[i]=(Math.random()*2-1)*g}
 const s=x.createBufferSource(),f=x.createBiquadFilter(),v=x.createGain(),out=x.createGain();s.buffer=b;f.type='bandpass';f.Q.value=.8;const F=k==='flip'?[1500,4200,1900]:k==='open'?[500,1500,2600]:[1800,900,350];f.frequency.setValueAtTime(F[0],t);f.frequency.linearRampToValueAtTime(F[1],t+d*.5);f.frequency.linearRampToValueAtTime(F[2],t+d);
 v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(k==='flip'?.3:.2,t+d*.35);v.gain.linearRampToValueAtTime(.12,t+d*.65);v.gain.linearRampToValueAtTime(0,t+d);out.gain.value=clamp((+c.vol||50)/100,0,1);s.connect(f);f.connect(v);v.connect(out);out.connect(x.destination);s.start(t);
 if(k!=='flip'){const o=x.createOscillator(),q=x.createGain(),w=k==='open'?t+.02:t+d*.82;o.frequency.setValueAtTime(k==='open'?95:80,w);o.frequency.exponentialRampToValueAtTime(42,w+.14);q.gain.setValueAtTime(0,w);q.gain.linearRampToValueAtTime(k==='open'?.14:.4,w+.008);q.gain.exponentialRampToValueAtTime(.001,w+.18);o.connect(q);q.connect(out);o.start(w);o.stop(w+.2)}}catch(e){console.warn('som',e)}}

/* v58: a letra escolhida chega depois do clique; quando chega, as páginas são refeitas (antes ficavam com a conta da letra anterior) */
{const _a=rxLookApply;let last='';rxLookApply=function(...a){const r=_a.apply(this,a),f=rxCfg().ft||((RD.book&&RD.book.settings)||{}).bodyFont||'Literata';if(f!==last&&document.fonts&&document.fonts.load){last=f;Promise.all(['','italic ','bold '].map(w=>document.fonts.load(`${w}16px "${f}"`,'aãé'))).then(()=>{if(last===f&&$('#rx')&&IB.on&&RD.words){IB.key='';ibLayT()}}).catch(()=>{})}return r}}

/* ---------- tela cheia ----------
   Dois passos: some com as barras do app (vale em qualquer aparelho) e pede a tela inteira ao navegador, quando ele deixa.
   No iPhone o navegador não deixa; fica só o primeiro. Tocar no meio da página, ou levar o mouse ao topo, mostra as barras. */
Object.assign(ICONS,{expand:'<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>',shrink:'<path d="M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5"/>'});
const fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement;
let fsT=0;
function rxBars(on,ms){const r=$('#rx');if(!r)return;clearTimeout(fsT);r.classList.toggle('rx-bars',!!on);if(on&&ms)fsT=setTimeout(()=>{if(!$('#rxL')||$('#rxL').hidden)rxBars(0);else rxBars(1,ms)},ms)}
function fsBtn(){const r=$('#rx'),b=$('#rxFu');if(!r||!b)return;const on=!!RD.full;r.classList.toggle('rx-full',on);b.innerHTML=I(on?'shrink':'expand');b.title=on?'Sair da tela cheia':'Tela cheia';b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',on);if(!on)r.classList.remove('rx-bars')}
function rxFull(on){if(!!RD.full===!!on)return;const f=rxFrac();RD.full=on?1:0;fsBtn();if(on)rxBars(1,2600);const d=document,e=d.documentElement,q=e.requestFullscreen||e.webkitRequestFullscreen,x=d.exitFullscreen||d.webkitExitFullscreen;
 try{const p=on?q&&!fsEl()&&q.call(e,{navigationUI:'hide'}):fsEl()&&x&&x.call(d);if(p&&p.then)p.then(()=>{if(on)RD.fsN=1}).catch(()=>{})}catch{}
 RD.fsN=0;if(!IB.on&&f>0)rxGo({f})}
ACT.rxFull=()=>{if($('.ib-op'))return;rxFull(!RD.full);if(RD.full&&!RD.fsTip){RD.fsTip=1;toast(isPhone()?'Toque no meio da página para mostrar os botões':'Leve o mouse ao topo para mostrar os botões. Esc sai.')}};
for(const ev of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(ev,()=>{if(fsEl())RD.fsN=1;else if(RD.full&&RD.fsN){RD.fsN=0;rxFull(0)}});
/* mostrar e esconder as barras */
document.addEventListener('mousemove',e=>{if(!RD.full||!$('#rx'))return;if(e.clientY<14)rxBars(1);else if(e.clientY>110&&$('#rx').classList.contains('rx-bars')&&$('#rxL').hidden&&!isPhone())rxBars(0)});
document.addEventListener('click',e=>{const r=$('#rx');if(!RD.full||!r||!e.target.closest||!e.target.closest('#rdScroll')||e.target.closest('button,a,mark,input,textarea,select,summary,img,form')||Date.now()-(IB.drag||0)<400||!getSelection().isCollapsed)return;const k=e.clientX/innerWidth;if(IB.on&&(k<.22||k>.78))return;rxBars(!r.classList.contains('rx-bars'))});
/* o foco do teclado dentro da barra também a mostra */
document.addEventListener('focusin',e=>{if(RD.full&&e.target.closest&&e.target.closest('.rx-h')&&e.target.matches(':focus-visible'))rxBars(1)});
/* sair da leitura sai da tela cheia; trocar de livro ou redesenhar a mantém */
new MutationObserver(()=>{if(!RD.full)return;if($('#rx'))fsBtn();else rxFull(0)}).observe($('#app'),{childList:true});
