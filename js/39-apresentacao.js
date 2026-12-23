/* ============ v44: página de apresentação do site ============
   Aparece para quem abre o link pela primeira vez, antes da tela de entrar (que continua no inkmind-fb.js).
   Quem já entrou neste aparelho, abriu convite (?mesa= / ?colab= / ?telao=) ou usa o app instalado vai direto.
   Para ver a qualquer momento: ?apresentacao no endereço ou menu da conta → Ver apresentação. */
const LP_KEY='ink-conhece';
const lpForce=()=>/[?&]apresentacao\b/.test(location.search);
const lpKnown=()=>{try{return localStorage[LP_KEY]==='1'||Object.keys(localStorage).some(k=>/^escritas:|^ink\.offj/.test(k))}catch{return true}};
const lpInvite=()=>/[?&](mesa|colab|telao|importar)=/.test(location.search);
function lpWanted(){if(window.INK_NOLP||IN_CLAUDE()||!FBAVAIL())return false;if(lpForce())return true;return !lpKnown()&&!lpInvite()&&!isStandalone()}

function lpHTML(){const logged=!!(window.INK&&INK.user)||IN_CLAUDE();
 const li=(t,d)=>`<li><b>${t}</b><span>${d}</span></li>`;
 return `<header class="lp-top"><a class="lp-skip" href="#lpEsc" data-lp="esc">Escrever</a><a href="#lpJog" data-lp="jog">Jogar</a><span class="sp"></span><button class="lp-b ghost" data-lp="in">${logged?'Voltar ao app':'Entrar'}</button></header>
 <section class="lp-hero"><picture><source media="(max-width:760px)" srcset="img/arte-m.webp"><img src="img/arte.webp" alt="Inkmind: à esquerda, um castelo roxo sob a lua, livros e um tinteiro; à direita, um dragão, um guerreiro e um dado de vinte lados ao pôr do sol" fetchpriority="high"></picture>
  <div class="lp-hc"><h1>Escreva seus livros. Mestre suas aventuras.</h1><p>Do primeiro rascunho ao livro pronto para imprimir, e da ficha ao combate na mesa. Grátis, em português, no celular e no computador.</p>
   <div class="lp-act"><button class="lp-b main" data-lp="write">Começar a escrever</button><button class="lp-b line" data-lp="join">Entrar numa mesa</button></div></div></section>
 <section class="lp-sec esc" id="lpEsc"><div class="lp-w"><div class="lp-tx"><h2>Para quem escreve</h2><p class="lp-lead">Um editor feito para livro, do prólogo à última página.</p><ul>
   ${li('Livro montado do seu jeito','Folha, margens, fontes, vinhetas e abertura de capítulo. Um layout para o livro todo ou um para cada capítulo.')}
   ${li('Dicionário do seu mundo','Personagens, lugares e termos inventados ficam na wiki, e o revisor passa a reconhecer esses nomes.')}
   ${li('Escrita a várias mãos','Convide coautores e leitores beta. Cada mudança mostra quem fez, quando e onde.')}
   ${li('Funciona sem internet','O que você escrever offline vai para Rascunhos quando a conexão voltar.')}
   ${li('Pronto para sair','PDF para impressão, Word e EPUB para leitor digital.')}</ul></div>
   <figure class="lp-fig"><img src="img/tela-livro.webp" alt="Tela de escrita do Inkmind com um capítulo aberto" loading="lazy" width="1280" height="800"><img class="lp-ph" src="img/tela-layout.webp" alt="Montagem do layout da página no celular" loading="lazy" width="390" height="780"></figure></div></section>
 <section class="lp-sec jog" id="lpJog"><div class="lp-w"><div class="lp-tx"><h2>Para quem joga</h2><p class="lp-lead">A mesa inteira no navegador: cada jogador no seu celular, ou todos na mesma sala.</p><ul>
   ${li('Dados que rolam de verdade','Do d4 ao d100, animados na tela de todo mundo.')}
   ${li('Mapas com névoa e segredos','Desenhe masmorras, cidades ou ruas cyberpunk. O jogador só vê o que o personagem descobriu.')}
   ${li('Fichas que você define','Classes, raças, atributos e lojas do seu sistema. O jogador só escolhe.')}
   ${li('Telão para jogo presencial','Projete o mapa na TV sem mostrar a tela do mestre.')}
   ${li('Nunca jogou?','Um tutorial de 10 minutos ensina a criar o herói e vencer o primeiro combate.')}</ul></div>
   <figure class="lp-fig"><img src="img/tela-mapa.webp" alt="Mapa de uma vila na tela do mestre" loading="lazy" width="1280" height="800"><img class="lp-ph" src="img/tela-ficha.webp" alt="A mesma mesa no celular de um jogador" loading="lazy" width="390" height="780"></figure></div></section>
 <section class="lp-join" id="lpJoin"><div class="lp-jn"><h2>Recebeu um convite?</h2><p>Cole o link ou o código que o mestre mandou.</p>
  <form id="lpF"><input id="lpC" autocomplete="off" autocapitalize="characters" aria-label="Link ou código da mesa" placeholder="Código ou link da mesa"><button class="lp-b main" type="submit">Entrar na mesa</button></form><p class="lp-er" id="lpEr" role="alert"></p>
  <button class="lp-a" data-lp="guest">Não tenho código, quero ver as mesas abertas</button></div></section>
 <footer class="lp-ft"><img src="img/wm-word.webp" alt="Inkmind"><div class="lp-fl"><button class="lp-a" data-lp="inst" hidden>Instalar no celular</button><a href="termos.html" target="_blank" rel="noopener">Termos de Uso</a><a href="privacidade.html" target="_blank" rel="noopener">Privacidade</a></div></footer>`}

function lpClose(){const l=$('#lp');if(!l)return;document.removeEventListener('keydown',lpEsc);l.remove()}
const lpEsc=e=>{if(e.key==='Escape'&&(window.INK&&INK.user||IN_CLAUDE()))lpClose()};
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
function lpShow(){if($('#lp'))return;const d=document.createElement('div');d.id='lp';d.innerHTML=lpHTML();document.body.appendChild(d);
 d.addEventListener('click',e=>{const b=e.target.closest('[data-lp]');if(b){e.preventDefault();lpGo(b.dataset.lp)}});
 d.addEventListener('scroll',()=>d.classList.toggle('sc',d.scrollTop>40),{passive:true});
 $('#lpF').onsubmit=e=>{e.preventDefault();const g=parseMesa($('#lpC').value);if(!g){$('#lpEr').textContent='Não reconheci esse link ou código. Confira com o mestre.';return}
  const inApp=!!$('.home,.ws,.tbl')&&!$('#inkLogin');lpClose();if(inApp)return goMesa(g,true);
  S._mesaParam=0;lpUrl('?mesa='+encodeURIComponent(g));lpThen(l=>{const h=$('h1',l),p=$('p.s',l);if(h)h.textContent='Falta só entrar';if(p)p.textContent='Depois de entrar, a mesa do convite abre sozinha.'})};
 const ib=$('[data-lp=inst]',d);if(ib&&canInstall())ib.hidden=false;
 document.addEventListener('keydown',lpEsc);d.tabIndex=-1;d.focus({preventScroll:true})}
ACT.lpOpen=()=>lpShow();
addEventListener('beforeinstallprompt',()=>{const b=$('#lp [data-lp=inst]');if(b)b.hidden=false});
{const _rh=renderHome;renderHome=function(...a){const r=_rh.apply(this,a);try{if(window.INK&&INK.user){localStorage[LP_KEY]='1';if($('#lp')&&!lpForce()&&!S._lpUser){S._lpUser=1;lpClose()}
  if(S._afterGuest){S._afterGuest=0;if(VISITOR())setTimeout(()=>ACT.explore(),200)}}}catch{}return r}}
if(lpWanted())lpShow();
