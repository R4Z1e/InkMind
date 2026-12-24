/* ============ v51: carregamento sob demanda ============
   O app abre só com o que a área literária precisa. As ferramentas da mesa (mapas, combate, retratos, dados, tutorial…) chegam
   quando alguém abre uma mesa, cria uma campanha ou entra em Aprender; as de diagramação, quando um projeto é aberto.
   A ordem dos arquivos continua a mesma de antes. O sw.js guarda todos em segundo plano, para funcionar sem internet. */
const LAZY={rpg:['06-aparencia','07-mestre','08-tela-de-jogo','09-combate','10-aprender','11-mecanicas','19-mapa-secreto','20-painel-mover','28-zoom','29-telao','33-lojas','34-cyberpunk'],livro:['36-layout','59-vinhetas','37-layout-modelos','38-layout-editor']};
const lazyOk={},lazyP={},LAZY_V=(/\?v=(\d+)/.exec(($('script[src*="js/01-base"]')||{}).src||'')||[,''])[1];
function need(g){return lazyP[g]||(lazyP[g]=Promise.all(LAZY[g].map(f=>new Promise((ok,no)=>{const s=document.createElement('script');s.async=false;s.src=`js/${f}.js?v=${LAZY_V}`;s.onload=ok;s.onerror=()=>no(Object.assign(new Error('Não consegui carregar uma parte do app. Confira a internet e tente de novo.'),{f}));document.head.appendChild(s)}))).then(()=>{lazyOk[g]=true;(LAZY_CB[g]||[]).forEach(f=>f())}).catch(e=>{delete lazyP[g];console.warn('carregar',g,e);throw e}))}
/* mostra a pena só se demorar */
async function needUI(g,msg){if(lazyOk[g])return true;let b=null;const t=setTimeout(()=>b=busy(msg),250);try{await need(g);return true}catch(e){toast(e.message,'err');return false}finally{clearTimeout(t);if(b)b.done()}}
{const _o=openTable;openTable=function(gid,...a){if(lazyOk.rpg)return _o.call(this,gid,...a);return needUI('rpg','Preparando a mesa…').then(ok=>ok?openTable(gid,...a):undefined)}}
{const _o=openProject;openProject=async function(id,...a){const p=S.projects.find(x=>x.id===id);if(p){await needUI('livro','Abrindo o projeto…');if(p.type==='rpg')need('rpg').catch(()=>{})}return _o.call(this,id,...a)}}
{const f=async(...a)=>{if(await needUI('rpg','Abrindo o tutorial…'))return ACT.learn(...a)};ACT.learn=f}
{const _c=campForm;campForm=async function(...a){if(await needUI('rpg','Preparando a campanha…'))return _c.apply(this,a)}}
/* botão de uma parte que ainda não chegou */
document.addEventListener('click',async e=>{const el=e.target.closest&&e.target.closest('[data-act]');if(!el||ACT[el.dataset.act]||lazyOk.rpg)return;if(await needUI('rpg','Carregando…')&&ACT[el.dataset.act])ACT[el.dataset.act](el,e)});
/* telão abre direto na mesa */
const lazyBoot=/[?&]telao=/.test(location.search)?need('rpg').catch(()=>{}):null;
