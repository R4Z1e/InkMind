/* ============ v44: página de apresentação do site ============
   Aparece para quem abre o link pela primeira vez, antes da tela de entrar (que continua no inkmind-fb.js).
   Quem já entrou neste aparelho, abriu convite (?mesa= / ?colab= / ?telao=) ou usa o app instalado vai direto.
   Para ver a qualquer momento: ?apresentacao no endereço ou menu da conta → Ver apresentação. */
const LP_KEY='ink-conhece';
const lpForce=()=>/[?&]apresentacao\b/.test(location.search);
const lpKnown=()=>{try{return localStorage[LP_KEY]==='1'||Object.keys(localStorage).some(k=>/^escritas:|^ink\.offj/.test(k))}catch{return true}};
const lpInvite=()=>/[?&](mesa|colab|telao|importar)=/.test(location.search);
function lpWanted(){if(window.INK_NOLP||IN_CLAUDE()||!FBAVAIL())return false;if(lpForce())return true;return !lpKnown()&&!lpInvite()&&!isStandalone()}

/* assinatura do criador: R4Z1 */
const lpSign=()=>`<div class="r4"><span>Criado por</span><svg viewBox="0 0 186 74" role="img" aria-label="R4Z1"><path d="M14 60 24 13C44 4 58 15 45 28 38 34 28 35 20 35M31 35 50 60"/><path d="M82 12 61 42 95 39M88 24 79 62"/><path d="M104 17 136 13 104 58 139 54"/><path d="M150 25 164 11 155 59"/><path class="fl" d="M6 71C60 63 122 64 180 55"/></svg></div>`;
function lpHTML(){const logged=!!(window.INK&&INK.user)||IN_CLAUDE();
 const li=(k,t,d,alt)=>`<li><button class="lp-shot" data-big="${k}" aria-label="Ampliar imagem: ${t}"><img src="img/f-${k}.webp" alt="${alt}" loading="lazy" width="1200" height="750"></button><h3>${t}</h3><p>${d}</p></li>`;
 return `<header class="lp-top"><a class="lp-skip" href="#lpEsc" data-lp="esc">Escrever</a><a href="#lpJog" data-lp="jog">Jogar</a><span class="sp"></span><button class="lp-b ghost" data-lp="in">${logged?'Voltar ao app':'Entrar'}</button></header>
 <section class="lp-hero"><picture><source media="(max-width:760px)" srcset="img/arte-limpa-m.webp"><img src="img/arte-limpa.webp" alt="Inkmind: à esquerda, um castelo roxo sob a lua, livros e um tinteiro; à direita, um dragão, um guerreiro e um dado de vinte lados ao pôr do sol" fetchpriority="high"></picture><div class="lp-pena" id="lpPena"></div>
  <div class="lp-hc"><h1>Escreva seus livros. Mestre suas aventuras.</h1><p>Do primeiro rascunho ao livro pronto para imprimir, e da ficha ao combate na mesa. Grátis, em português, no celular e no computador.</p>
   <div class="lp-act"><button class="lp-b main" data-lp="write">Começar a escrever</button><button class="lp-b line" data-lp="join">Entrar numa mesa</button></div></div></section>
 <section class="lp-sec esc" id="lpEsc"><div class="lp-w"><h2>Para quem escreve</h2><p class="lp-lead">Um editor feito para livro, do prólogo à última página.</p><ul class="lp-grid">
   ${li('escrever','Capítulos sempre à mão','Estrutura, rascunhos e meta de palavras ao lado do texto. O modo foco deixa só a página.','Editor com o capítulo “O primeiro selo” aberto e a lista de capítulos ao lado')}
   ${li('layout','Livro montado do seu jeito','Folha, margens, fontes, vinhetas e abertura. Um layout para o livro todo ou um para cada capítulo.','Montagem da página de abertura de um capítulo, com cantos ornamentados e letra capitular')}
   ${li('dicionario','A wiki do seu mundo','Personagens, lugares e objetos com imagem e ficha. O revisor passa a reconhecer os nomes que você inventou.','Wiki do mundo com cartões de personagens e lugares')}
   ${li('coautoria','Escrita a várias mãos','Convide coautores e leitores beta. Cada mudança mostra quem fez, quando e onde.','Lista de últimas modificações: Marina alterou “A torre sem portas”, com o trecho e o horário')}
   ${li('offline','Funciona sem internet','Continue escrevendo no ônibus. Quando a conexão voltar, o texto vai para Rascunhos.','Aviso “Sem internet” enquanto o capítulo continua aberto para escrita')}
   ${li('publicar','Pronto para sair','PDF para impressão com sumário e numeração, Word e EPUB para leitor digital.','Prévia do livro pronto, com folha de título, sumário e primeiro capítulo')}</ul></div></section>
 <section class="lp-sec jog" id="lpJog"><div class="lp-w"><h2>Para quem joga</h2><p class="lp-lead">A mesa inteira no navegador: cada jogador no seu celular, ou todos na mesma sala.</p><ul class="lp-grid">
   ${li('dados','Dados que rolam de verdade','Do d4 ao d100, animados na tela de todo mundo, com o resultado já somado.','Um d20 e dois d6 rolados sobre o mapa, com o total do ataque')}
   ${li('mapa','Mapas com névoa e segredos','O jogador só enxerga o que o personagem descobriu. O resto fica no escuro até ele chegar lá.','Porão visto pelo jogador: uma sala iluminada com dois goblins e o resto no escuro')}
   ${li('ficha','Fichas que você define','Classes, raças, atributos e lojas do seu sistema. O jogador escolhe e começa.','Ficha de uma guerreira humana com vida e mana')}
   ${li('cyberpunk','Fantasia ou cyberpunk','Desenhe masmorras, vilas ou ruas de neon com as mesmas ferramentas, prontas para arrastar.','Editor de mapa com ruas, prédios e lojas de neon')}
   ${li('telao','Telão para jogo presencial','Projete o mapa na TV ou no projetor sem mostrar a tela do mestre.','Mapa da vila em tela cheia, sem os controles do mestre')}
   ${li('tutorial','Nunca jogou?','Um tutorial de 10 minutos ensina a criar o herói, rolar os dados e vencer o primeiro combate.','Passo do tutorial que ensina a jogar em grupo')}</ul></div></section>
 <section class="lp-join" id="lpJoin"><div class="lp-jn"><h2>Recebeu um convite?</h2><p>Cole o link ou o código que o mestre mandou.</p>
  <form id="lpF"><input id="lpC" autocomplete="off" autocapitalize="characters" aria-label="Link ou código da mesa" placeholder="Código ou link da mesa"><button class="lp-b main" type="submit">Entrar na mesa</button></form><p class="lp-er" id="lpEr" role="alert"></p>
  <button class="lp-a" data-lp="guest">Não tenho código, quero ver as mesas abertas</button></div></section>
 <footer class="lp-ft"><img src="img/wm-word.webp" alt="Inkmind"><div class="lp-fl"><button class="lp-a" data-lp="inst" hidden>Instalar no celular</button><a href="termos.html" target="_blank" rel="noopener">Termos de Uso</a><a href="privacidade.html" target="_blank" rel="noopener">Privacidade</a></div>${lpSign()}</footer><dialog class="lp-dlg" id="lpD"><button class="lp-b ghost" data-lp="shut">Fechar</button><img alt=""></dialog>`}

function lpClose(){const l=$('#lp');if(!l)return;document.removeEventListener('keydown',lpEsc);l.remove()}
const lpEsc=e=>{if(e.key==='Escape'&&!$('#lpD[open]')&&(window.INK&&INK.user||IN_CLAUDE()))lpClose()};
/* a pena fica exatamente onde o nome está na arte, em qualquer tamanho de tela */
function lpFit(){const b=$('#lpPena'),im=$('.lp-hero picture img');if(!b||!im)return;const mob=matchMedia('(max-width:760px)').matches,iw=mob?730:1672,ih=941,w=im.clientWidth,h=im.clientHeight;if(!w)return;
 const k=Math.max(w/iw,h/ih),ox=(w-iw*k)*.5,oy=(h-ih*k)*.25;b.style.cssText=`left:${ox+(560-(mob?490:0))*k}px;top:${im.offsetTop+oy+165*k}px;width:${690*k}px;height:${525*k}px`}
addEventListener('resize',lpFit);
/* deixa a tela de entrar no estado certo (criar conta / visitante) quando ela aparecer */
function lpThen(fn){let n=0;const go=()=>{const l=$('#inkLogin');if(l)return fn(l);if(++n<120&&!(window.INK&&INK.user))setTimeout(go,150)};go()}
const lpUrl=q=>{try{history.replaceState(null,'',location.pathname+(q||''))}catch{}};
function lpGo(k){const inApp=!!$('.home,.ws,.tbl')&&!$('#inkLogin');
 if(k==='esc'||k==='jog'||k==='join'){$({esc:'#lpEsc',jog:'#lpJog',join:'#lpJoin'}[k]).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});if(k==='join')setTimeout(()=>$('#lpC')&&$('#lpC').focus({preventScroll:true}),500);return}
 if(k==='inst')return ACT.installApp();
 if(lpForce())lpUrl();lpClose();
 if(inApp){if(k==='write'&&!VISITOR()&&$('.home'))ACT.newProject(fakeEl({type:'book'}));if(k==='guest')ACT.explore();return}
 if(k==='write')lpThen(l=>{const h=$('h1',l),up=$('#ilUp',l),n=$('#ilIn',l);if(h)h.textContent='Crie sua conta grátis';if(up&&n){up.className='b p';n.className='b o';up.parentNode.insertBefore(up,n);n.textContent='Já tenho conta'}});
 if(k==='guest')lpThen(l=>{S._afterGuest=1;const a=$('#ilAn',l);if(a){a.click();$('#ilVis',l).scrollIntoView({block:'center'})}})}
function lpShow(){if($('#lp'))return;const d=document.createElement('div');d.id='lp';d.innerHTML=lpHTML();document.body.appendChild(d);lpFit();inkPena($('#lpPena'),{delay:350,speed:1.2,onFail:()=>{const i=$('.lp-hero picture img');$$('.lp-hero source').forEach(x=>x.srcset='img/arte-m.webp');i.src='img/arte.webp'}});
 d.addEventListener('click',e=>{const g=e.target.closest('[data-big]'),D=$('#lpD');if(g){const i=$('img',g);$('img',D).src=i.src;$('img',D).alt=i.alt;D.showModal();return}if(D.open){D.close();return}const b=e.target.closest('[data-lp]');if(b){e.preventDefault();lpGo(b.dataset.lp)}});
 d.addEventListener('scroll',()=>d.classList.toggle('sc',d.scrollTop>40),{passive:true});
 $('#lpF').onsubmit=e=>{e.preventDefault();const g=parseMesa($('#lpC').value);if(!g){$('#lpEr').textContent='Não reconheci esse link ou código. Confira com o mestre.';return}
  const inApp=!!$('.home,.ws,.tbl')&&!$('#inkLogin');lpClose();if(inApp)return goMesa(g,true);
  S._mesaParam=0;lpUrl('?mesa='+encodeURIComponent(g));lpThen(l=>{const h=$('h1',l),p=$('p.s',l);if(h)h.textContent='Falta só entrar';if(p)p.textContent='Depois de entrar, a mesa do convite abre sozinha.'})};
 const ib=$('[data-lp=inst]',d);if(ib&&canInstall())ib.hidden=false;
 try{const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('go');io.disconnect()}}),{root:d,threshold:.6});io.observe($('.r4',d))}catch{$('.r4',d).classList.add('go')}
 document.addEventListener('keydown',lpEsc);d.tabIndex=-1;d.focus({preventScroll:true})}
ACT.lpOpen=()=>lpShow();
addEventListener('beforeinstallprompt',()=>{const b=$('#lp [data-lp=inst]');if(b)b.hidden=false});
{const _rh=renderHome;renderHome=function(...a){const r=_rh.apply(this,a);try{if(window.INK&&INK.user){localStorage[LP_KEY]='1';if($('#lp')&&!lpForce()&&!S._lpUser){S._lpUser=1;lpClose()}
  if(S._afterGuest){S._afterGuest=0;if(VISITOR())setTimeout(()=>ACT.explore(),200)}}}catch{}return r}}
if(lpWanted())lpShow();
/* a assinatura também fecha a Estante */
{const _rh2=renderHome;renderHome=function(...a){const r=_rh2.apply(this,a);const h=$('.shelfhome');if(h&&!$('.r4',h))h.insertAdjacentHTML('beforeend',lpSign().replace('class="r4"','class="r4 go app"'));return r}}
