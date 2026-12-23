"""Refaz as imagens das funções da página de apresentação (img/f-*.webp) a partir do próprio app.
Uso: CHROME_PATH=... LOCAL_LIBS=... [LOCAL_FONTS=pasta com @fontsource] python3 tests/telas.py [nome]"""
import os, re, sys, io
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'run.py')).read().rsplit('asyncio.run(main())', 1)[0]
exec(compile(src, 'run.py', 'exec'))
from PIL import Image
FONTS = os.environ.get('LOCAL_FONTS'); ONLY = sys.argv[1:]
OUT = os.path.join(HERE, '..', 'img')
async def fontes(ctx):
  if not FONTS: return
  async def css(r):
    o = ''
    for fam in re.findall(r'family=([^:&]+)', r.request.url):
      n = fam.replace('+', ' '); s = n.lower().replace(' ', '-')
      for w in (400, 500, 600, 700):
        for st in ('normal', 'italic'):
          p = f'{FONTS}/{s}/files/{s}-latin-{w}-{st}.woff2'
          if os.path.exists(p): o += f"@font-face{{font-family:'{n}';font-weight:{w};font-style:{st};src:url(https://fonts.gstatic.com/{s}/{w}/{st})}}"
    await r.fulfill(body=o, content_type='text/css', headers={'access-control-allow-origin': '*'})
  async def arq(r):
    s, w, st = r.request.url.split('/')[-3:]; await r.fulfill(path=f'{FONTS}/{s}/files/{s}-latin-{w}-{st}.woff2', content_type='font/woff2', headers={'access-control-allow-origin': '*'})
  await ctx.route('**/fonts.googleapis.com/**', css); await ctx.route('**/fonts.gstatic.com/**', arq)
async def foto(pg, nome, w=1120, h=700, espera=700, rec=None):
  await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(espera)
  await pg.evaluate("(q=>{document.querySelectorAll(q).forEach(e=>e.remove())})('.toast'+(window._mt?'':',#modToast'))")
  b = await pg.screenshot(**({'clip': dict(zip(('x', 'y', 'width', 'height'), rec))} if rec else {})); im = Image.open(io.BytesIO(b)).convert('RGB').resize((1200, 750), Image.LANCZOS); im.save(f'{OUT}/f-{nome}.webp', quality=80, method=6); print('  ', nome, flush=True)
TX = ['A névoa cobria o vale quando Elara abriu os olhos. O velho grimório repousava sobre o seu peito, e as páginas tremiam como asas de mariposa sob uma brisa que não existia.', '— Você também ouviu? — sussurrou Tavish, a mão já no cabo da espada.', 'Ela assentiu. Lá embaixo, entre as ruínas da torre, algo antigo havia despertado. E chamava pelo nome dela.', 'O sino tocou três vezes. Na primeira, os pássaros deixaram as árvores. Na segunda, a chuva parou no ar. Na terceira, o portão que ninguém abria desde a guerra começou a ceder.', '— Não olhe para trás — disse ela. — Se for quem eu penso, ele já sabe que estamos aqui.']
async def livro(b):
  async with Ctx(b) as c:
    await fontes(c.ctx); a = await c.user('pedro'); await new_project(a, 'book', 'A Era dos Selos')
    await a.evaluate("""(async tx=>{const h=tx.map(t=>'<p>'+t+'</p>').join('');for(let i=0;i<4;i++)await ACT.chAdd();
      ['O primeiro selo','A torre sem portas','Fogo e cinzas','O nome proibido','Corvos no telhado'].forEach((t,i)=>{const c=P().chapters[i];c.title=t;c.words=812+i*340;S.cache[c.id]={html:h.repeat(3),notes:''};queueWrite('c_'+c.id,{kind:'chapter',pid:P().id,id:c.id,html:h.repeat(3),notes:''})});
      const now=Date.now(),m=(i,by,name,min,snip)=>P().chapters[i].mods=[{id:uid(),by,name,at:now-min*6e4,snip,q:'',pos:0}];
      m(1,'u_marina','Marina',6,'…e a porta se abriu para dentro da parede.');m(0,modMe(),myName(),24,'O sino tocou três vezes.');m(2,'u_theo','Theo (leitor beta)',95,'…ninguém apagou o fogo daquela noite.');
      const C=(cat,name,desc,attrs)=>P().codex.push({id:uid(),cat,name,desc,img:null,tags:'',attrs});
      C('Personagem','Elara','Última guardiã do grimório. Ouve o que os selos dizem.',[['Idade','19'],['Origem','Vale Raso']]);C('Personagem','Tavish','Espadachim que deve a vida à família de Elara.',[['Idade','27']]);C('Local','Torre de Ennor','Uma torre sem portas. Só abre para quem sabe o nome dela.',[]);C('Objeto','Grimório de Vael','As páginas se escrevem sozinhas quando um selo se rompe.',[]);C('Grupo','Os Seis','Os que juraram manter os selos fechados.',[]);C('Local','Vale Raso','Vila entre o rio e a névoa. Ninguém sai depois do sino.',[]);
      S.chDirty=false;await openChapter(P().chapters[0].id,true);saveProject()})""", TX); await a.wait_for_timeout(1500)
    await a.evaluate('''(async()=>{const im=new Image();im.src='img/arte-limpa.webp';await im.decode();const cut=(x,y,w,h)=>{const c=document.createElement('canvas');c.width=480;c.height=300;c.getContext('2d').drawImage(im,x,y,w,h,0,0,480,300);return c.toDataURL('image/webp',.85)};
      const rt=(r,o,h,i)=>{const L=defaultLook(r,o,'e'+i);Object.assign(L,{hairColor:h,bg:'#241338'});const c=document.createElement('canvas');c.width=480;c.height=300;const q=document.createElement('canvas');q.width=300;q.height=360;drawPortrait(q.getContext('2d'),L,300,360);const x=c.getContext('2d');x.fillStyle='#1c1030';x.fillRect(0,0,480,300);x.drawImage(q,0,20,300,300,90,0,300,300);return c.toDataURL('image/webp',.85)};
      const S1={'Elara':()=>rt('elfo','tunica','#b8552a',1),'Tavish':()=>rt('humano','armadura','#3a2a1e',2),'Torre de Ennor':()=>cut(170,40,400,250),'Grimório de Vael':()=>cut(0,470,420,262),'Os Seis':()=>cut(1090,650,340,212),'Vale Raso':()=>cut(1200,260,400,250)};
      for(const e of P().codex)try{e.img=S1[e.name]()}catch(x){console.warn(x)}})()'''); await a.evaluate("showView('codex'),0"); await foto(a, 'dicionario', 1120, 700)
    await a.evaluate("showView('write'),0"); await a.wait_for_timeout(700); await a.evaluate("modRefresh&&modRefresh();window._mt=1"); await foto(a, 'coautoria', 1000, 700, 700, (200, 230, 752, 470)); await a.evaluate('window._mt=0')
    await a.evaluate("(async()=>{await openChapter(P().chapters[1].id,true);await showView('layout')})()"); await a.set_viewport_size({'width': 1240, 'height': 775}); await a.wait_for_selector('#lycP .pg')
    await a.click('[data-tpl=fantasia]'); await a.click('.dlg-f .btn.primary'); await a.wait_for_timeout(1200); await foto(a, 'layout', 1240, 775, 1200)
    await a.evaluate("showView('print'),0"); await a.wait_for_timeout(3500)
    for t in ('Ajustar',):
      if await a.locator(f'button:has-text("{t}")').count(): await a.locator(f'button:has-text("{t}")').first.click()
    await a.evaluate("(()=>{const b=[...document.querySelectorAll('.pv-bar button')].pop();b&&b.click()})()"); await foto(a, 'publicar', 1240, 775, 1500)
    await a.evaluate("showView('write'),0"); await a.wait_for_timeout(700); await a.evaluate('flushWrites()'); await a.wait_for_timeout(700)
    await c.ctx.set_offline(True); await a.wait_for_timeout(600); await a.evaluate("openChapter(P().chapters[3].id,true)"); await type_in(a, ' Escrevi este trecho no ônibus, sem sinal.', 1200); await foto(a, 'offline', 1000, 625, 700, (0, 175, 720, 450)); await c.ctx.set_offline(False)
    print(c.errs)
async def novas(b):
  """v51: editor com os três painéis, leitor, universo e perfil"""
  ART = """async(x,y,w,h,W,H)=>{const im=new Image();im.src='img/arte-limpa.webp';await im.decode();const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(im,x,y,w,h,0,0,W,H);return c.toDataURL('image/webp',.86)}"""
  async with Ctx(b) as c:
    await fontes(c.ctx); a = await c.user('marina'); await new_project(a, 'book', 'A Era dos Selos')
    cut = lambda *v: a.evaluate('(async()=>(' + ART + ')(' + ','.join(map(str, v)) + '))()')
    castelo, vale, livros = await cut(90, 30, 480, 300, 900, 560), await cut(1180, 240, 440, 275, 900, 560), await cut(0, 470, 420, 262, 480, 300)
    await a.evaluate("""(async([tx,castelo,vale,livros])=>{prof().nick='Marina Duarte';prof().bio='Escrevo fantasia sobre lugares que guardam segredos. Mestro às sextas.';prof().emoji='🪶';prof().color='#5b3a8c';prof().cov=castelo;savePrefs();
      const h=tx.map(t=>'<p>'+t+'</p>').join('');for(let i=0;i<4;i++)await ACT.chAdd();
      ['O primeiro selo','A torre sem portas','Fogo e cinzas','O nome proibido','Corvos no telhado'].forEach((t,i)=>{const k=P().chapters[i];k.title=t;k.words=812+i*340;S.cache[k.id]={html:h.repeat(3),notes:''};queueWrite('c_'+k.id,{kind:'chapter',pid:P().id,id:k.id,html:h.repeat(3),notes:''})});
      const w=wNew('Vale dos Selos');w.synopsis='Seis selos mantêm a névoa do outro lado da serra. O primeiro acaba de se romper na Torre de Ennor.';w.cover=castelo;const e=(id,cat,name,desc,attrs,x={})=>w.codex.push({id,cat,name,desc,img:null,tags:'',attrs:attrs||[],...x});
      e('e1','Personagem','Elara','Última guardiã do grimório. Ouve o que os selos dizem.',[['Papel na história','Protagonista']]);e('e2','Personagem','Tavish','Espadachim que deve a vida à família de Elara.',[['Papel na história','Aliado']]);e('t1','Cidade','Torre de Ennor','Uma torre sem portas. Só abre para quem sabe o nome dela.',[['Reino','Vale Raso']]);e('v1','Reino','Vale Raso','Vila entre o rio e a névoa. Ninguém sai depois do sino.',[],{img:vale});e('o1','Organização','Os Seis','Os que juraram manter os selos fechados.');e('m1','Sistema de magia','Nomear','Quem diz o nome certo comanda a coisa.',[['Custo','Uma lembrança']]);e('s1','Criatura','Serpe de Vael','Dorme enrolada nos degraus da torre.');e('r1','Raça','Povo da névoa','Nasceram do outro lado da serra e não fazem sombra.');e('h1','Acontecimento','O juramento dos Seis','Seis famílias fecham a passagem.',[['Data','Ano 41']]);e('h2','Acontecimento','A torre perde as portas','Ninguém sabe quem as levou.',[['Data','Ano 298']]);e('h3','Acontecimento','O primeiro selo se rompe','O sino toca três vezes.',[['Data','Ano 322']]);e('mp','Mapa','Vale Raso e a serra','',[],{img:vale,pins:[{x:30,y:52,id:'v1'},{x:66,y:38,id:'t1'}]});wSave(w);
      const p=P();p.world=w.id;p.genre='Fantasia';p.author='Marina Duarte';p.synopsis='Quando o primeiro selo se rompe, uma aprendiz descobre que a torre só abre para quem sabe o nome dela.';p.pub={st:'completa',age:'12',tags:['selos']};S.chDirty=false;S.prefs.edR=1;await openChapter(p.chapters[0].id,true);saveProject.flush();await publishProject()})""", [TX, castelo, vale, livros])
    await a.wait_for_timeout(1500); await a.set_viewport_size({'width': 1360, 'height': 850}); await a.evaluate("showView('write'),0"); await a.wait_for_selector('.hx-r'); await a.wait_for_function("$('#stSave').innerText.trim()==='Salvo'", timeout=20000); await foto(a, 'escrever', 1360, 850)
    await a.evaluate("worldOpen(S.worlds[0].id),0"); await a.wait_for_selector('.wv'); await a.evaluate("wPublish(S.W),0"); await a.click('.dlg-f .btn.primary'); await a.wait_for_timeout(900); await foto(a, 'mundo', 1240, 775, 900)
    l = await c.user('leo'); await l.evaluate("(async()=>{prof().nick='Leo';prof().emoji='🦊';savePrefs();await loadPubs();const b=S.pubs[0];S.env='books';await reactSet(b,{l:1,s:5});ACT.follow(fakeEl({o:b.owner,n:b.author}));rxSet({bg:'perg'});await renderReader(b.owner,b.id,0)})()"); await l.wait_for_selector('#rdBody p:nth-child(4)'); await l.set_viewport_size({'width': 1360, 'height': 850})
    await l.evaluate("(async()=>{const p=[...document.querySelectorAll('#rdBody p')][2],q='algo antigo havia despertado';await cmPost(RD.p,'Aqui eu larguei tudo e fui até o fim.',{c:rxCh().id,q,n:0});rxSocial();ACT.rxCm()})()"); await foto(l, 'leitor', 1360, 850)
    for i, (n, em) in enumerate((('Bia', '🐺'), ('Téo', '🎲'))):
      u = await c.user('amigo%d' % i); await u.evaluate("([n,em])=>{prof().nick=n;prof().emoji=em;savePrefs();return loadPubs().then(async()=>{const b=S.pubs[0];await reactSet(b,{l:1,s:5-(n==='Bia')});ACT.follow(fakeEl({o:b.owner,n:b.author}))})}", [n, em]); await u.wait_for_timeout(500)
    await a.evaluate("(async()=>{S._pubsAt=0;await renderProfile(S.uid)})()"); await foto(a, 'comunidade', 1240, 775, 900); print(c.errs)
async def pular(p):
  await p.wait_for_timeout(3500)
  if await p.locator('.intro-skip').count(): await p.click('.intro-skip')
  await p.wait_for_timeout(1200)
async def jogo(b):
  async with Ctx(b) as c:
    await fontes(c.ctx); await c.ctx.add_init_script(FB)
    m = await c.user('mestre'); await new_project(m, 'rpg', 'O Porão do Moinho'); gid = await open_table(m); await m.evaluate('buildAdventure()'); await m.wait_for_timeout(1500)
    p = await c.user('lia'); await join_table(p, gid, 'Lia'); pid = await m.evaluate("Object.values(T.maps).find(x=>x.name==='Porão do Moinho').id")
    await p.evaluate("ACT.tTab(fakeEl({t:'sheet'})),0"); await foto(p, 'ficha', 1000, 625)
    await m.evaluate("ACT.sessStart(),0"); await m.wait_for_timeout(700)
    if await m.locator('.dlg-f .primary').count(): await m.click('.dlg-f .primary')
    await pular(p); await pular(m); await p.set_viewport_size({'width': 1120, 'height': 700}); await p.wait_for_timeout(900)
    await p.evaluate("tRoll('1d20+2d6+3','Ataque com espada longa')"); await foto(p, 'dados', 1120, 700, 2100, (200, 100, 720, 450)); await p.wait_for_timeout(3000)
    await m.click('[data-act=telao]:visible'); await m.wait_for_selector('.tv-opt')
    async with c.ctx.expect_page() as np: await m.click('.tv-opt[data-v=here]')
    tv = await np.value; await tv.wait_for_timeout(5000); await foto(tv, 'telao', 1200, 750, 1500)
    await m.evaluate(f"gamePatch({{activeMap:'{pid}'}})"); await p.evaluate(f"seatPatch(S.uid,{{pos:{{m:'{pid}',x:20,y:6}}}})"); await m.wait_for_timeout(1500)
    await p.wait_for_timeout(2500); await p.set_viewport_size({'width': 1120, 'height': 700}); await p.evaluate("T.zoom=1.55;T.playKey=null;redrawPlay()"); await p.wait_for_timeout(500)
    await p.evaluate("(()=>{const s=$('#mapScroll');s.scrollLeft=20*28*1.55-s.clientWidth*.5;s.scrollTop=7*28*1.55-s.clientHeight*.45})()"); await foto(p, 'mapa', 1120, 700, 900)
    print(c.errs)
  async with Ctx(b) as c:
    await fontes(c.ctx); m = await c.user('neon'); await new_project(m, 'rpg', 'Ruas de Neon'); await open_table(m); await m.evaluate("T.mtab='camp';renderSubtabs();renderTab()"); await m.wait_for_selector('#cyGo'); await m.click('#cyGo'); await m.wait_for_timeout(1500)
    await m.evaluate("T.mtab='maps';T.edit=cl(Object.values(T.maps).find(x=>x.name==='Distrito Neon'));renderSubtabs();renderTab()"); await foto(m, 'cyberpunk', 1240, 775, 1500)
    await m.evaluate("ACT.learn(fakeEl({lt:'tut'})),0"); await m.wait_for_timeout(700); print(await m.evaluate("[...document.querySelectorAll('[data-tstep]')].map(x=>x.dataset.tstep).join()"))
    await m.evaluate("(async()=>{for(const n of [1,2,3,4,5,6,7]){const b=document.querySelector('[data-tstep=\"'+n+'\"]');b&&b.click();await new Promise(r=>setTimeout(r,250))}})()"); await foto(m, 'tutorial', 1000, 625)
    print(c.errs)
async def telas():
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'], ) if CHROME else await p.chromium.launch()
    for n, f in (('livro', livro), ('novas', novas), ('jogo', jogo)):
      if not ONLY or n in ONLY: print(n); await f(b)
    await b.close()
asyncio.run(telas())
