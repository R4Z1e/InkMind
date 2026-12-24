"""Testes automáticos do Inkmind (rodam no GitHub Actions a cada envio).

Usam o Firebase falso (fbmock.js, gerado de fb/src/entry-mock.js), que imita as regras de segurança.
Rodar no computador:
  npx esbuild fb/src/entry-mock.js --bundle --format=esm --outfile=fbmock.js
  python3 -m http.server 8765 &      (na pasta do projeto)
  pip install playwright && python -m playwright install chromium
  python3 tests/run.py               (ou: python3 tests/run.py coautoria mapa)
"""
import asyncio, os, sys, time, traceback
from playwright.async_api import async_playwright

BASE = os.environ.get('INK_BASE', 'http://localhost:8765/')
CHROME = os.environ.get('CHROME_PATH')            # opcional: Chrome do sistema
LIBS = os.environ.get('LOCAL_LIBS')               # opcional: cópias locais das bibliotecas (sem internet)
HERE = os.path.dirname(os.path.abspath(__file__))
FB = "window.INK_FB={apiKey:'test',projectId:'demo',src:'./fbmock.js'};window.INK_TEST_PUBLIC=1;window.INK_NOLP=1;window.MOCK_ADMINS=['adm@teste.com'];window.INK_ADMINS=['adm@teste.com'];"
LIBMAP = {
  'dompurify@3.1.6/dist/purify.min.js': 'dompurify-3.1.6/package/dist/purify.min.js',
  'html2pdf.bundle.min.js': 'html2pdf.js-0.10.1/package/dist/html2pdf.bundle.min.js',
  'mammoth.browser.min.js': 'mammoth-1.6.0/package/mammoth.browser.min.js',
  'jszip.min.js': 'jszip-3.10.1/package/dist/jszip.min.js',
  'docx@8.5.0/build/index.umd.js': 'docx-8.5.0/package/build/index.umd.js',
  'marked@12.0.2/marked.min.js': 'marked-12.0.2/package/marked.min.js',
}

class Fail(Exception): pass
def check(cond, msg):
  if not cond: raise Fail(msg)
  print('   ✓', msg, flush=True)

async def route(r):
  u = r.request.url
  if u.startswith(BASE) or u.startswith('http://127.0.0.1') or not LIBS: return await r.continue_()
  for k, v in LIBMAP.items():
    if u.endswith(k): return await r.fulfill(path=os.path.join(LIBS, v), content_type='application/javascript')
  return await r.abort()

class Ctx:
  def __init__(self, b): self.b = b; self.errs = []
  async def __aenter__(self):
    self.ctx = await self.b.new_context(viewport={'width': 1360, 'height': 860}, device_scale_factor=float(os.environ.get('ESCALA', 1))); await self.ctx.route('**/*', route); return self
  async def __aexit__(self, *a): await self.ctx.close()
  async def page(self, name, init=FB, url='index.html', vp=None):
    pg = await self.ctx.new_page()
    if vp: await pg.set_viewport_size(vp)
    pg.on('pageerror', lambda e: self.errs.append(f'{name}: {e}'))
    await pg.add_init_script(init); await pg.goto(BASE + url, wait_until='domcontentloaded'); return pg
  async def user(self, name, url='index.html', vp=None):
    pg = await self.page(name, url=url, vp=vp); await pg.wait_for_selector('#inkLogin', timeout=20000)
    await pg.wait_for_function("document.activeElement&&document.activeElement.id==='ilE'", timeout=5000); await pg.wait_for_timeout(60)   # a tela põe o foco no e-mail 50 ms depois de abrir
    await pg.fill('#ilE', name + '@teste.com'); await pg.fill('#ilP', 'segredo1'); await pg.click('#ilUp')
    for _ in range(90):                       # espera entrar; se a conta já existir, usa "Já tenho conta"
      if await pg.locator('.home').count(): return pg
      er = await pg.locator('#ilEr').inner_text() if await pg.locator('#ilEr').count() else ''
      if 'Entrar' in er and await pg.locator('#ilIn').count(): await pg.click('#ilIn')
      await pg.wait_for_timeout(500)
    info = await pg.evaluate("[location.href,(document.getElementById('ilEr')||{}).innerText||'',document.body.innerText.slice(0,200),!!window.INK&&!!INK.user]")
    raise Fail(f'{name} não conseguiu entrar: {info}')
  def no_errors(self): check(not self.errs, 'sem erros de JavaScript' + ('' if not self.errs else ': ' + ' | '.join(self.errs[:3])))

async def new_project(pg, kind, title):
  await pg.evaluate(f"ACT.newProject(fakeEl({{type:'{kind}'}})),0"); await pg.fill('#np-t', title); await pg.click('.dlg-f .btn.primary'); await pg.wait_for_selector('#page[contenteditable=true]', timeout=15000)
async def type_in(pg, txt, wait=1500):
  await pg.click('#page'); await pg.keyboard.press('Control+End'); await pg.keyboard.type(txt); await pg.wait_for_timeout(wait)
async def open_table(pg):
  await pg.click('[data-act=openTableP]'); await pg.wait_for_selector('.tpltabs', timeout=15000); await pg.wait_for_timeout(1200); return await pg.evaluate('T.gid')
async def join_table(pg, gid, name='Jill'):
  await pg.evaluate(f"openTable('{gid}',{{}})"); await pg.wait_for_selector('#tLobby', timeout=15000); await pg.wait_for_timeout(500)
  await pg.click('[data-act=tEnter][data-as=player]'); await pg.wait_for_selector('#joinBox')
  await pg.fill('#jName', name); await pg.click('.choice:has-text("Guerreiro")'); await pg.click('#jGo'); await pg.wait_for_timeout(900)
  if await pg.locator('#lbSave').count(): await pg.click('#lbSave'); await pg.wait_for_timeout(300)
LS = "(k=>JSON.parse(localStorage['mockfs:'+k]||'null'))"

# ---------------- cenários ----------------
async def t_modo_local(b):
  async with Ctx(b) as c:
    pg = await c.page('local', init="window.INK_FB={};"); await pg.wait_for_selector('.home', timeout=20000)
    await new_project(pg, 'book', 'Livro Local'); await type_in(pg, 'Texto guardado no navegador.')
    await pg.evaluate('flushChapter()'); await pg.wait_for_timeout(500); await pg.reload(wait_until='domcontentloaded'); await pg.wait_for_selector('.home', timeout=20000)
    check(await pg.evaluate("S.projects.some(p=>p.title==='Livro Local')"), 'projeto continua na estante depois de recarregar')
    await pg.click('.book[data-id]'); await pg.wait_for_selector('#page', timeout=10000); await pg.wait_for_timeout(600)
    check('guardado no navegador' in await pg.evaluate("$('#page').innerText"), 'texto do capítulo foi salvo')
    c.no_errors()

async def t_conta_nuvem(b):
  async with Ctx(b) as c:
    pg = await c.user('autora'); await new_project(pg, 'book', 'Livro Nuvem'); await type_in(pg, 'Salvo no Firebase.')
    await pg.evaluate('flushWrites()'); await pg.wait_for_timeout(800)
    pid = await pg.evaluate('S.P.id')
    check(await pg.evaluate(f"!!{LS}('data/users/u_autora/p_{pid}')"), 'projeto gravado no espaço privado da conta')
    await pg.reload(wait_until='domcontentloaded'); await pg.wait_for_selector('.home', timeout=20000)
    await pg.evaluate(f"openProject('{pid}')"); await pg.wait_for_selector('#page', timeout=10000); await pg.wait_for_timeout(700)
    check('Salvo no Firebase' in await pg.evaluate("$('#page').innerText"), 'texto volta depois de recarregar')
    other = await c.user('intrusa')
    check(await other.evaluate(f"S.db.doc('data/users/u_autora/p_{pid}').get().then(()=>'leu',()=>'negado')") == 'negado', 'outra conta não lê os projetos dela')
    c.no_errors()

async def t_economia(b):
  async with Ctx(b) as c:
    pg = await c.user('escritor'); await new_project(pg, 'book', 'Economia')
    await pg.wait_for_timeout(1500); w0 = await pg.evaluate('INK.usage.session.w')
    for i in range(8): await type_in(pg, f' frase {i}.', wait=600)
    await pg.wait_for_timeout(2000); w1 = await pg.evaluate('INK.usage.session.w')
    check(1 <= w1 - w0 <= 6, f'8 trechos digitados geram poucas gravações ({w1 - w0})')
    await pg.evaluate('flushWrites()'); await pg.wait_for_timeout(800); pid = await pg.evaluate('S.P.id'); cid = await pg.evaluate('S.cid')
    check('frase 7' in (await pg.evaluate(f"{LS}('data/users/u_escritor/c_{cid}').html")), 'ao sair, o último texto é gravado')
    c.no_errors()

async def t_mesa_visitante(b):
  async with Ctx(b) as c:
    m = await c.user('mestre'); await new_project(m, 'rpg', 'Vale'); gid = await open_table(m)
    check(await m.evaluate('T.game.access') == 'public', 'mesa de teste nasce pública')
    v = await c.page('visitante'); await v.wait_for_selector('#inkLogin', timeout=20000)
    await v.click('#ilAn'); await v.fill('#ilNick', 'Lia'); await v.click('#ilAn'); await v.wait_for_selector('.home', timeout=20000)
    check(await v.evaluate('VISITOR()'), 'entrou como visitante')
    check(await v.evaluate("S.db.doc('games/xx1').set({masterId:S.uid,kind:'game'}).then(()=>'criou',()=>'negado')") == 'negado', 'visitante não cria mesa')
    await join_table(v, gid, 'Lia')
    check(await v.evaluate('T.seats.some(s=>s.uid===S.uid)'), 'visitante entra na mesa pública')
    await m.evaluate("setAccess('private')"); await m.wait_for_timeout(600)
    v2 = await c.page('visitante2', url=f'index.html?mesa={await m.evaluate("T.game.code")}'); await v2.wait_for_selector('#inkLogin', timeout=20000)
    await v2.click('#ilAn'); await v2.fill('#ilNick', 'Teo'); await v2.click('#ilAn'); await v2.wait_for_selector('#tAsk', timeout=20000)
    check(True, 'mesa particular: visitante novo vê a tela de pedido, não entra')
    c.no_errors()

async def t_combate(b):
  async with Ctx(b) as c:
    m = await c.user('mestre'); await new_project(m, 'rpg', 'Cripta'); gid = await open_table(m)
    await m.evaluate("ACT.tTab(fakeEl({t:'maps'})),0"); await m.click('.empty [data-act=mNew]'); await m.wait_for_selector('.stylecv'); await m.click('.dlg-f .primary'); await m.wait_for_timeout(800)
    mid = await m.evaluate('T.edit.id'); await m.evaluate(f"gamePatch({{activeMap:'{mid}'}})"); sp = await m.evaluate('T.edit.spawn')
    p = await c.user('jogador'); await join_table(p, gid)
    await p.evaluate(f"seatPatch(S.uid,{{pos:{{m:'{mid}',x:{sp['x']},y:{sp['y']}}}}})"); await p.wait_for_timeout(500)
    await m.click('[data-act=sessStart]'); await m.wait_for_timeout(600)
    for pg in (m, p):
      if await pg.locator('.intro-skip').count(): await pg.click('.intro-skip')
    await m.wait_for_timeout(1200)
    await m.click('[data-act=cbSpawn]'); await m.wait_for_selector('[data-q]'); await m.fill('[data-q] >> nth=0', '1'); await m.click('.dlg-f .primary'); await m.wait_for_timeout(700)
    gob = await m.evaluate('T.game.chars.filter(c=>c.clone&&c.token).map(c=>c.id)'); check(len(gob) == 1, 'goblin apareceu no mapa')
    await m.evaluate(f"gamePatch({{chars:T.game.chars.map(c=>c.id==='{gob[0]}'?{{...c,token:{{m:'{mid}',x:{sp['x']+1},y:{sp['y']}}}}}:c)}})"); await m.wait_for_timeout(600)
    await m.click('[data-act=cbStart]'); await m.wait_for_selector('[data-id]'); await m.click('.dlg-f .primary'); await m.wait_for_timeout(800)
    for i in range(4):
      if await m.evaluate('curId()===T.seats[0].uid'): break
      await m.click('[data-act=cbNext]'); await m.wait_for_timeout(500)
    await p.wait_for_timeout(2600)
    await p.evaluate("()=>{crypto.getRandomValues=a=>{a[0]=19;return a}}"); await p.click('[data-act=pAct][data-k=atk]'); await p.wait_for_selector('.tg'); await p.click('.tg:not([disabled]) >> nth=0'); await p.wait_for_timeout(4000)
    hp = await m.evaluate(f"(()=>{{const a=actorRef('npc','{gob[0]}');return a?hpOf(a).cur:0}})()")
    check(hp == 0, 'ataque crítico derrota o goblin')
    c.no_errors()

async def t_mapa_secreto(b):
  async with Ctx(b) as c:
    m = await c.user('mestre'); await new_project(m, 'rpg', 'Moinho'); gid = await open_table(m)
    check(await m.evaluate(f"[T.game.sv,{LS}('games/{gid}').sv]") == [1, 1], 'mesa protegida (mapa do mestre separado)')
    await m.evaluate('buildAdventure()'); await m.wait_for_timeout(2500)
    ids = await m.evaluate("(()=>{const ms=Object.values(T.maps),by=n=>ms.find(x=>x.name===n).id;return {v:by('Vila de Vale Raso'),p:by('Porão do Moinho')}})()")
    pub = await m.evaluate(f"{LS}('games/{gid}')")
    check(all(not ch.get('inv') for ch in pub['chars']), 'documento público não leva inventário dos monstros')
    check(not any('Grik' in ch['name'] for ch in pub['chars']), 'chefe escondido não aparece para os jogadores')
    p = await c.user('jogador'); await join_table(p, gid)
    check(await p.evaluate(f"S.db.collection('games/{gid}/gmmaps').get().then(()=>'leu',()=>'negado')") == 'negado', 'jogador não lê o mapa do mestre')
    check(await p.evaluate(f"S.db.doc('games/{gid}/secret/gm').get().then(()=>'leu',()=>'negado')") == 'negado', 'jogador não lê os segredos')
    await m.evaluate(f"gamePatch({{activeMap:'{ids['p']}'}})"); await p.evaluate(f"seatPatch(S.uid,{{pos:{{m:'{ids['p']}',x:20,y:6}}}})"); await p.wait_for_timeout(1800)
    names = await p.evaluate('T.game.chars.map(c=>c.name)')
    check('Goblin vigia' in names and not any('Grik' in n for n in names), 'jogador vê só os goblins perto dele')
    check(await m.evaluate("T.game.chars.filter(c=>c.inv&&c.inv.length).length") > 0, 'mestre continua com tudo')
    c.no_errors()

async def t_coautoria(b):
  async with Ctx(b) as c:
    a = await c.user('autor'); await new_project(a, 'book', 'A Quatro Mãos'); await type_in(a, 'Começo do autor.')
    await a.evaluate('ACT.chAdd()'); await a.wait_for_timeout(800); await type_in(a, 'Segundo capítulo.')
    ch = await a.evaluate('S.P.chapters.map(c=>c.id)'); pid = await a.evaluate('S.P.id')
    await a.evaluate(f"openChapter('{ch[0]}')"); await a.wait_for_timeout(500)
    await a.click('[data-act=colShare]'); await a.wait_for_selector('.dlg-f .btn.primary'); await a.click('.dlg-f .btn.primary'); await a.wait_for_selector('.col-link', timeout=15000)
    links = await a.evaluate("[...document.querySelectorAll('.col-link input')].map(i=>i.value)"); await a.click('.dlg-f .btn.primary')
    check(len(links) == 2, 'links de coautor e de leitor beta criados')
    co = await c.user('coautor', url=links[0].split('/')[-1]); await co.wait_for_selector('.dlg-f .btn.primary', timeout=10000); await co.click('.dlg-f .btn.primary'); await co.wait_for_selector('#page', timeout=15000); await co.wait_for_timeout(1200)
    check(await co.evaluate('colRole()') == 'edit', 'coautor entrou pelo link')
    await co.evaluate(f"openChapter('{ch[0]}')"); await co.wait_for_timeout(1200)
    check(await co.evaluate("$('#page').contentEditable") == 'false', 'capítulo em uso pelo autor fica só leitura para o coautor')
    await type_in(a, ' Mais texto.', wait=6500)
    check('Mais texto' in await co.evaluate("$('#page').innerText"), 'coautor acompanha o texto ao vivo')
    await co.evaluate(f"openChapter('{ch[1]}')"); await co.wait_for_timeout(1000)
    check(await co.evaluate("$('#page').contentEditable") == 'true', 'capítulo livre: coautor edita')
    await co.evaluate('ACT.chAdd()'); await co.wait_for_timeout(2500)
    check(len(await a.evaluate('S.P.chapters')) == 3, 'capítulo criado pelo coautor aparece para o autor')
    be = await c.user('leitora', url=links[1].split('/')[-1]); await be.wait_for_selector('.dlg-f .btn.primary', timeout=10000); await be.click('.dlg-f .btn.primary'); await be.wait_for_selector('#page', timeout=15000); await be.wait_for_timeout(1000)
    check(await be.evaluate(f"S.db.doc('collab/{pid}/k/c_{ch[0]}').set({{html:'x'}}).then(()=>'gravou',()=>'negado')") == 'negado', 'leitora beta não altera o texto')
    await be.click('#colFab'); await be.wait_for_selector('#cdT'); await be.fill('#cdT', 'Gostei!'); await be.click('#cdForm button'); await be.wait_for_timeout(1200)
    check(await a.evaluate('S.col.notes.length') == 1, 'autor recebe o comentário da leitora')
    c.no_errors()

async def t_moderacao_conta(b):
  async with Ctx(b) as c:
    a = await c.user('autor'); await new_project(a, 'rpg', 'Mesa Ruim'); gid = await open_table(a)
    r = await c.user('leitor'); await r.evaluate('ACT.explore()'); await r.wait_for_timeout(2500)
    await r.click('#exMesaList .ex-more'); await r.wait_for_selector('.ik-pop'); await r.evaluate("[...document.querySelectorAll('.ik-pop .ik-it')][0].click()"); await r.wait_for_selector('.rp-opt')
    await r.click('.rp-opt input[value=hate]'); await r.click('.dlg-f .btn.primary'); await r.wait_for_timeout(600); await r.click('.dlg-f .btn.primary'); await r.wait_for_timeout(800)
    check(await r.evaluate("S.db.collection('reports').get().then(()=>'leu',()=>'negado')") == 'negado', 'só a moderação lê denúncias')
    check(len(await r.evaluate('Object.keys(S.prefs.blocked||{})')) == 1, 'bloqueio guardado')
    ad = await c.user('adm')
    await ad.evaluate("(()=>{const u=JSON.parse(sessionStorage.mockauth);u.emailVerified=true;sessionStorage.mockauth=JSON.stringify(u);INK.user.emailVerified=true})()")
    await ad.evaluate('ACT.modPanel(),0'); await ad.wait_for_selector('#modBox .mod-r', timeout=8000); await ad.click('#modBox [data-mh]'); await ad.wait_for_timeout(1000)
    check(await ad.evaluate(f"{LS}('games/{gid}').access") == 'private', 'moderação oculta e fecha a mesa')
    await a.evaluate('ACT.tBack&&ACT.tBack()'); await a.wait_for_timeout(500); await a.evaluate('ACT.home()'); await a.wait_for_timeout(300)
    await a.evaluate('ACT.inkDelete(),0'); await a.wait_for_selector('#delT'); await a.fill('#delT', 'EXCLUIR'); await a.fill('#delP', 'segredo1'); await a.click('.dlg-f .btn.danger')
    await a.wait_for_selector('#inkLogin .er.ok', timeout=20000)
    left = await a.evaluate("Object.keys(localStorage).filter(k=>/mockfs:(data\\/users\\/u_autor|games\\/|profiles\\/u_autor)/.test(k))")
    check(not left, 'excluir conta apaga projetos, mesas e perfil' + ('' if not left else f' (sobrou: {left[:4]})'))
    c.no_errors()

async def t_levar_para_o_site(b):
  mock = open(os.path.join(HERE, 'claude-mock.js')).read()
  site = BASE.replace('localhost', '127.0.0.1') + 'index.html'
  init = "if(location.href==='about:blank'){}else if(/importar=/.test(location.search)){" + FB + "}else{window.INK_SITE='" + site + "';" + mock + "\n}"
  async with Ctx(b) as c:
    await c.ctx.add_init_script(init)
    cl = await c.ctx.new_page(); await cl.goto(BASE + 'index.html?u=pedro'); await cl.wait_for_selector('.home', timeout=20000)
    await new_project(cl, 'book', 'Meu Romance'); await type_in(cl, 'Primeira frase.'); await cl.evaluate('ACT.home()'); await cl.wait_for_timeout(600)
    check(await cl.evaluate("!!document.getElementById('toSiteCard')"), 'no Claude aparece o cartão Levar para o site')
    await cl.click('[data-act=toSite]'); await cl.wait_for_selector('.dlg-f .btn.primary')
    async with c.ctx.expect_page() as np: await cl.click('.dlg-f .btn.primary')
    s = await np.value; await s.wait_for_selector('#inkLogin', timeout=20000)
    await s.fill('#ilE', 'pedro@teste.com'); await s.fill('#ilP', 'segredo1'); await s.click('#ilUp'); await s.wait_for_selector('.imp-list', timeout=30000)
    await s.click('.dlg-f .btn.primary'); await s.wait_for_timeout(5000)
    check('Meu Romance' in await s.evaluate('S.projects.map(p=>p.title)'), 'o site recebeu e importou o projeto')
    c.no_errors()

async def t_celular(b):
  async with Ctx(b) as c:
    m = await c.user('mestre', vp={'width': 390, 'height': 844}); await new_project(m, 'rpg', 'Celular')
    await m.evaluate('ACT.dice()'); await m.wait_for_selector('#dice.open'); await m.click('#dice [data-roll="1d20"]'); await m.wait_for_timeout(800)
    check(await m.evaluate("!!document.querySelector('canvas.fx-over')"), 'rolador do editor mostra os dados animados')
    await m.wait_for_timeout(3200); check(await m.evaluate("/^\\d+$/.test($('#dice .res').textContent)"), 'resultado aparece depois da animação')
    await m.evaluate('ACT.dice()'); await m.click('[data-act=openTableP]'); await m.wait_for_selector('.tpltabs', timeout=15000); await m.wait_for_timeout(800)
    await m.evaluate("ACT.tTab(fakeEl({t:'maps'})),0"); await m.wait_for_timeout(500); await m.click('[data-act=mNew]'); await m.wait_for_selector('.stylecv'); await m.wait_for_timeout(400)
    w = await m.evaluate("[$('.dlg').getBoundingClientRect().width,innerWidth,$('.dlg .typepick').scrollWidth>$('.dlg .typepick').clientWidth]")
    check(w[0] <= w[1] and w[2], 'no celular a janela cabe na tela e os estilos deslizam para o lado')
    c.no_errors()

async def t_menus(b):
  async with Ctx(b) as c:
    m = await c.user('autor', vp={'width': 390, 'height': 844}); vis = "[...document.querySelectorAll('#tabs button')].filter(b=>b.offsetParent).map(b=>b.innerText.trim())"
    await new_project(m, 'book', 'Livro'); bar = await m.evaluate(vis)
    check(any(x.startswith('Wiki') for x in bar) and 'Mesa de jogo' not in bar, 'livro: Wiki na barra e sem Mesa de jogo')
    await m.evaluate('ACT.home()'); await m.wait_for_timeout(400); await new_project(m, 'rpg', 'Campanha'); bar = await m.evaluate(vis)
    check('Publicar' not in bar and 'Compêndio' in bar and 'Mesa de jogo' in bar, 'RPG: Publicar saiu da barra')
    await m.click('.ik-more'); await m.wait_for_timeout(300)
    check('Publicar' in await m.evaluate("[...document.querySelectorAll('.ik-pop .tx')].map(x=>x.innerText)"), 'RPG: Publicar continua em Mais')
    c.no_errors()

async def t_revisor(b):
  async with Ctx(b) as c:
    m = await c.user('autor'); await new_project(m, 'book', 'Revisão')
    check('Wiki e dicionário' in await m.evaluate("[...document.querySelectorAll('#tabs button')].map(b=>b.innerText).join('|')"), 'livro tem Wiki e dicionário')
    txt = ['- Vamos embora. — disse ele.', 'Ela caminhava derrepente e e pensava... Fazem dois anos.', 'Deu o livro à ele. Houveram problemas com o mestre Arin.', 'Escrevi uma palvra e a sombraluz brilhou.']
    html = ''.join(f'<p>{t}</p>' for t in txt)
    await m.evaluate(f"(()=>{{$('#page').innerHTML={html!r};markDirty();S.P.codex.push({{id:'c1',cat:'Personagem',name:'Aryn',img:null,tags:'',desc:'',attrs:[]}});S.P.dict=[{{id:'d1',w:'sombraluz',def:'luz sem sombra'}}];saveProject()}})()")
    await m.evaluate('ACT.rvOpen()'); await m.wait_for_selector('.rv-i', timeout=10000); await m.wait_for_timeout(500)
    rules = await m.evaluate('RV.issues.map(x=>x.rule)')
    check(all(r in rules for r in ['travessao', 'tagponto', 'derrepente', 'rep', 'retic', 'fazem', 'crasepron', 'houveram']), 'regras de gramática e diálogo encontradas')
    await m.evaluate('ACT.rvDicts(),0'); await m.wait_for_selector('[data-rvdl="pt-BR"]'); await m.click('[data-rvdl="pt-BR"]'); await m.wait_for_timeout(5000)
    if await m.locator('.ov').count(): await m.click('.dlg-f .btn.primary')
    await m.wait_for_timeout(2500)
    sp = await m.evaluate("RV.issues.filter(x=>x.cat==='sp').map(x=>x.word)")
    check('palvra' in sp and 'sombraluz' not in sp and 'caminhava' not in sp, 'dicionário baixado acha o erro e aceita a palavra inventada')
    check('Arin' in sp and await m.evaluate("RV.issues.find(x=>x.word==='Arin').sug[0]") == 'Aryn', 'nome parecido com o da wiki é apontado')
    await m.wait_for_timeout(1200)
    check(await m.evaluate("(RV.issues.find(x=>x.word==='palvra').sug||[])[0]") == 'palavra', 'primeira sugestão para “palvra” é “palavra”')
    c.no_errors()

async def t_relatos(b):
  async with Ctx(b) as c:
    u = await c.user('testador'); await u.evaluate('ACT.feedback(),0'); await u.wait_for_selector('#fbT')
    await u.fill('#fbT', 'O dado não apareceu.'); await u.click('.dlg-f .btn.primary'); await u.wait_for_timeout(800)
    docs = await u.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('mockfs:feedback/')).map(k=>JSON.parse(localStorage[k]))")
    check(len(docs) == 1 and docs[0]['kind'] == 'bug' and docs[0]['ctx']['v'], 'relato enviado com versão e aparelho')
    check(await u.evaluate("S.db.collection('feedback').get().then(()=>'leu',()=>'negado')") == 'negado', 'só a moderação lê os relatos')
    await u.evaluate("setTimeout(()=>{null.teste},0)"); await u.wait_for_timeout(800)
    check(await u.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('mockfs:feedback/')).map(k=>JSON.parse(localStorage[k])).some(d=>d.kind==='error')"), 'erro do app registrado sozinho')

async def t_zoom(b):
  async with Ctx(b) as c:
    m = await c.user('mestre', vp={'width': 390, 'height': 844}); await new_project(m, 'rpg', 'Zoom'); await open_table(m)
    await m.evaluate('buildAdventure()'); await m.wait_for_timeout(1200); await m.evaluate("ACT.tTab(fakeEl({t:'maps'})),0"); await m.wait_for_timeout(700)
    check(await m.evaluate("!!document.getElementById('mzCtl')"), 'editor de mapa tem os botões de zoom')
    await m.click('#mzCtl [data-act=mzIn]'); await m.wait_for_timeout(300); check(await m.inner_text('#mzCtl .mz-v') == '125%', 'botão + aproxima')
    await m.click('#mzCtl [data-act=mzFit]'); await m.wait_for_timeout(300)
    check(await m.evaluate("$('#mapC').getBoundingClientRect().width<=$('#mapScroll').clientWidth"), 'ver o mapa inteiro cabe na tela')
    tiles = await m.evaluate('T.edit.tiles'); z0 = await m.evaluate('T.zoom')
    await m.evaluate("""()=>{const cv=$('#mapC'),r=cv.getBoundingClientRect(),cx=r.left+80,cy=r.top+80,ev=(t,id,x,y)=>cv.dispatchEvent(new PointerEvent(t,{pointerId:id,pointerType:'touch',clientX:x,clientY:y,bubbles:true,cancelable:true}));
      ev('pointerdown',1,cx-20,cy);ev('pointerdown',2,cx+20,cy);for(let i=1;i<=5;i++){ev('pointermove',1,cx-20-i*8,cy);ev('pointermove',2,cx+20+i*8,cy)}ev('pointerup',2,cx+60,cy);ev('pointerup',1,cx-60,cy)}""")
    await m.wait_for_timeout(500)
    check(await m.evaluate('T.zoom') > z0 and await m.evaluate('T.edit.tiles') == tiles, 'pinça com dois dedos aproxima sem desenhar no mapa')
    c.no_errors()

async def t_telao(b):
  async with Ctx(b) as c:
    await c.ctx.add_init_script(FB)
    m = await c.user('mestre'); await new_project(m, 'rpg', 'Telão'); gid = await open_table(m)
    await m.evaluate('buildAdventure()'); await m.wait_for_timeout(1500)
    ids = await m.evaluate("(()=>{const ms=Object.values(T.maps),by=n=>ms.find(x=>x.name===n).id;return {p:by('Porão do Moinho')}})()")
    p = await c.user('jogador'); await join_table(p, gid)
    await m.evaluate(f"gamePatch({{activeMap:'{ids['p']}'}})"); await p.evaluate(f"seatPatch(S.uid,{{pos:{{m:'{ids['p']}',x:20,y:6}}}})"); await m.wait_for_timeout(1500)
    check(await m.evaluate("!!document.querySelector('.tbl-h [data-act=telao]')"), 'mestre tem o botão Telão')
    await m.click('.tbl-h [data-act=telao]'); await m.wait_for_selector('.tv-opt')
    async with c.ctx.expect_page() as np: await m.click('.tv-opt[data-v=here]')
    tv = await np.value; await tv.wait_for_load_state('domcontentloaded')
    for _ in range(40):
      if await tv.evaluate("!!(window.T&&T.screen&&T.game&&document.getElementById('mapC'))"): break
      await tv.wait_for_timeout(500)
    st = await tv.evaluate("[T.screen,isMaster(),T.view,document.body.classList.contains('telao')]")
    check(st == [True, False, 'play', True], 'telão abre como espectador, na tela de jogo')
    names = await tv.evaluate('T.game.chars.map(c=>c.name)')
    check('Goblin vigia' in names and not any('Grik' in n for n in names), 'telão mostra só os monstros que os jogadores veem')
    check(await tv.evaluate('T.secret') in (None, {}) and not await tv.evaluate('!!T.gmMaps'), 'telão não carrega os segredos nem o mapa do mestre')
    check(await m.evaluate('T.seats.length') == 1, 'telão não ocupa vaga de jogador')
    check(await tv.evaluate("getComputedStyle(document.querySelector('.tbl-h')).display") == 'none', 'telão esconde os controles da mesa')

async def t_rotulo(b):
  async with Ctx(b) as c:
    pg = await c.page('rotulo', init="window.INK_FB={};"); await pg.wait_for_selector('.home', timeout=20000)
    await new_project(pg, 'book', 'Com Prólogo'); await type_in(pg, 'Era uma vez.', 600)
    await pg.click('#kicker'); await pg.wait_for_selector('.kick-pop'); await pg.click('.kick-pop button:has-text("Prólogo")'); await pg.wait_for_timeout(400)
    check(await pg.evaluate("$('#kicker').textContent") == 'Prólogo', 'rótulo trocado para Prólogo no editor')
    await pg.evaluate('ACT.chAdd()'); await pg.wait_for_timeout(900)
    st = await pg.evaluate("[$('#kicker').textContent,P().chapters[1].title,chNum(P().chapters[0].id)]")
    check(st[0] == 'Capítulo 1' and st[1] == 'Capítulo 1' and st[2] is None, f'capítulo seguinte vira Capítulo 1 ({st})')
    await pg.click('#kicker'); await pg.wait_for_selector('.kick-pop'); await pg.keyboard.press('Control+A'); await pg.keyboard.type('Parte da Tempestade'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
    check(await pg.evaluate("$('#kicker').textContent") == 'Parte da Tempestade', 'rótulo livre digitado')
    await pg.click('#kicker'); await pg.wait_for_selector('.kick-pop'); await pg.click('.kp-auto'); await pg.wait_for_timeout(300)
    check(await pg.evaluate("$('#kicker').textContent") == 'Capítulo 1', 'volta para número automático')
    await pg.evaluate('flushChapter()')
    out = await pg.evaluate("(async()=>{S.exp=S.exp||{};S.exp.scope='all';const chs=await gather();return [chs.map(chapterHTML).join(''),buildTXT(chs),tocHTML(chs)]})()")
    check('>Prólogo<' in out[0] and '>Capítulo 1<' in out[0], 'exportação mostra Prólogo e Capítulo 1')
    check('PRÓLOGO' in out[1] and 'CAPÍTULO 1' in out[1], 'TXT mostra os rótulos')
    check('1. Capítulo 1' in out[2] and '>Era' not in out[2], 'sumário numera só os capítulos')
    c.no_errors()

async def t_previa_celular(b):
  async with Ctx(b) as c:
    pg = await c.page('previa', init="window.INK_FB={};", vp={'width': 390, 'height': 844}); await pg.wait_for_selector('.home', timeout=20000)
    await new_project(pg, 'book', 'Prévia'); await type_in(pg, 'Uma frase para a folha. ' * 30, 600)
    await pg.evaluate("showView('print')"); await pg.wait_for_selector('#pvGrip'); await pg.wait_for_timeout(1500)
    check(await pg.evaluate("$('.pv').classList.contains('pv-min') && $('.pv-side').offsetHeight < 70"), 'no celular os ajustes começam recolhidos')
    await pg.click('#pvFold'); await pg.wait_for_timeout(300)
    h1 = await pg.evaluate("$('.pv-side').offsetHeight"); check(h1 > 150, f'tocar em Ajustes abre o painel ({h1}px)')
    g = await pg.locator('#pvGrip').bounding_box(); y = g['y'] + 10
    await pg.mouse.move(195, y); await pg.mouse.down(); await pg.mouse.move(195, y + 160, steps=8); await pg.mouse.up(); await pg.wait_for_timeout(300)
    h2 = await pg.evaluate("$('.pv-side').offsetHeight"); check(h2 > h1 + 100, f'arrastar a alça aumenta o painel ({h1} → {h2}px)')
    z0 = await pg.evaluate("S.pvZoom||pvFit()")
    await pg.evaluate("""(()=>{const sc=$('#pvScroll'),r=sc.getBoundingClientRect(),cy=r.top+200;
      const T=(id,x)=>new Touch({identifier:id,target:sc,clientX:x,clientY:cy});
      const ev=(type,ts)=>sc.dispatchEvent(new TouchEvent(type,{touches:ts,targetTouches:ts,changedTouches:ts,bubbles:true,cancelable:true}));
      ev('touchstart',[T(1,150),T(2,250)]);ev('touchmove',[T(1,100),T(2,300)]);ev('touchend',[])})()""")
    z1 = await pg.evaluate("S.pvZoom"); check(z1 and z1 > z0 * 1.8, f'pinça com dois dedos aumenta a folha ({z0:.2f} → {z1})')
    await pg.reload(wait_until='domcontentloaded'); await pg.wait_for_selector('.home, #page', timeout=20000)
    check(await pg.evaluate("JSON.parse(localStorage['ink.pvSide']).min===false"), 'tamanho escolhido fica guardado')
    c.no_errors()

async def t_modificacoes(b):
  async with Ctx(b) as c:
    a = await c.user('autor'); await new_project(a, 'book', 'Registro'); await type_in(a, 'O vento soprava forte na montanha.')
    await a.evaluate('ACT.chAdd()'); await a.wait_for_timeout(800); await type_in(a, 'A vila dormia em silêncio.')
    ch = await a.evaluate('S.P.chapters.map(c=>c.id)')
    mine = await a.evaluate("modList().map(e=>[e.title,e.snip,e.by===modMe()])")
    check(len(mine) == 2 and all(x[2] for x in mine) and 'vila dormia' in mine[0][1], f'mudanças do autor aparecem com trecho ({mine})')
    check(await a.locator('#modBox .mod').count() == 2 and 'por você' in await a.evaluate("$('#modBox').innerText"), 'lista Últimas modificações embaixo de Rascunhos')
    await a.evaluate(f"openChapter('{ch[0]}')"); await a.wait_for_timeout(500)
    await a.click('[data-act=colShare]'); await a.wait_for_selector('.dlg-f .btn.primary'); await a.click('.dlg-f .btn.primary'); await a.wait_for_selector('.col-link', timeout=15000)
    links = await a.evaluate("[...document.querySelectorAll('.col-link input')].map(i=>i.value)"); await a.click('.dlg-f .btn.primary')
    co = await c.user('coautor', url=links[0].split('/')[-1]); await co.wait_for_selector('.dlg-f .btn.primary', timeout=10000); await co.click('.dlg-f .btn.primary'); await co.wait_for_selector('#page', timeout=15000); await co.wait_for_timeout(1200)
    await co.evaluate(f"openChapter('{ch[1]}')"); await co.wait_for_timeout(1000)
    await co.click('#page'); await co.keyboard.press('Control+Home'); await co.keyboard.type('Um dragão pousou no telhado. '); await co.wait_for_timeout(1600)
    await co.evaluate('flushWrites()'); await a.wait_for_timeout(2500)
    un = await a.evaluate("modUnread().map(e=>[e.title,e.snip,e.name])")
    check(len(un) == 1 and 'dragão pousou' in un[0][1], f'autor vê a mudança do coautor com o trecho ({un})')
    check(await a.locator('#modBox .mod.unread').count() == 1 and await a.locator('#modBox .mod-badge').count() == 1, 'mudança nova aparece destacada com selo')
    check(await a.locator('#modToast').count() == 1, 'aviso aparece na tela do autor')
    await a.click('#modToast .mt-go'); await a.wait_for_timeout(900)
    check(await a.evaluate('S.cid') == ch[1], 'clicar no aviso abre o capítulo alterado')
    check(await a.evaluate("!CSS.highlights||CSS.highlights.has('ink-mod')"), 'trecho alterado fica marcado')
    check(await a.evaluate('modUnread().length') == 0 and await a.locator('#modBox .mod-badge').count() == 0, 'depois de ver, o selo some')
    check(len(await a.evaluate(f"modList().filter(e=>e.cid==='{ch[0]}')")) == 1, 'a mudança antiga do autor continua na lista (as listas se somam)')
    c.no_errors()

async def t_lojas(b):
  async with Ctx(b) as c:
    m = await c.user('mestre'); await new_project(m, 'rpg', 'Mercado'); gid = await open_table(m)
    await m.evaluate("gamePatch({items:[{id:'i1',name:'Poção de cura',icon:'🧪',type:'Consumível',value:'50 PO'},{id:'i2',name:'Espada longa',icon:'🗡️',type:'Arma',value:'15'}]})"); await m.wait_for_timeout(400)
    await m.evaluate("ACT.tTab(fakeEl({t:'shop'})),0"); await m.wait_for_selector('[data-sh=new]')
    await m.fill('#shStart', '100'); await m.dispatch_event('#shStart', 'change'); await m.fill('#shCoin', 'PO'); await m.dispatch_event('#shCoin', 'change')
    await m.click('[data-sh=new]'); await m.wait_for_selector('.shop-tpl'); await m.click('.shop-tpl[data-v=botica]'); await m.wait_for_selector('.shop-ed')
    sh = await m.evaluate("shopsOf().map(s=>[s.name,s.items.map(e=>[e.item,e.price])])")
    check(sh == [['Botica', [['i1', 50]]]], f'loja Botica criada com a poção pelo tipo e preço do Valor ({sh})')
    await m.fill('.shop-row[data-item=i1] [data-s]', '2'); await m.dispatch_event('.shop-row[data-item=i1] [data-s]', 'change'); await m.wait_for_timeout(200)
    await m.click('.shop-ed .toggle'); await m.wait_for_timeout(500)
    check(await m.evaluate("shopsOf()[0].open && shopsOf()[0].items[0].stock===2"), 'estoque 2 e loja aberta')
    if os.environ.get('SHOTS'): await m.screenshot(path='/tmp/loja_m.png', full_page=True)
    p = await c.user('jogador'); await join_table(p, gid)
    check(await p.evaluate('mySeat().coins') == 100, 'personagem novo começa com 100 moedas')
    await p.wait_for_selector('[data-act=tTab][data-t=shop]', timeout=8000); await p.click('[data-act=tTab][data-t=shop]'); await p.wait_for_selector('[data-buy=i1]')
    check('100' in await p.evaluate("$('.shop-purse').innerText") and 'PO' in await p.evaluate("$('.shop-purse').innerText"), 'jogador vê a bolsa com o nome da moeda')
    if os.environ.get('SHOTS'): await p.set_viewport_size({'width':390,'height':800}); await p.wait_for_timeout(400); await p.screenshot(path='/tmp/loja_p.png'); await p.set_viewport_size({'width':1280,'height':800})
    await p.click('[data-buy=i1]'); await p.wait_for_timeout(1500)
    st = await p.evaluate("[mySeat().coins,(mySeat().inv||[]).filter(e=>e.item==='i1').reduce((a,e)=>a+e.qty,0),shopsOf()[0].items[0].stock]")
    check(st == [50, 1, 1], f'compra: tira 50 moedas, poção na mochila, estoque baixa para 1 ({st})')
    await p.click('[data-buy=i1]'); await p.wait_for_timeout(1500)
    check(await p.evaluate("$('[data-buy=i1]').disabled && /Esgotado/.test($('[data-buy=i1]').textContent)"), 'estoque acabou: Esgotado')
    await p.click('[data-sht=sell]'); await p.wait_for_selector('[data-sell]'); await p.click('[data-sell] >> nth=0'); await p.wait_for_timeout(1200)
    check(await p.evaluate('mySeat().coins') == 25, 'vender devolve metade do preço')
    await m.wait_for_timeout(500)
    check('Botica' in await m.evaluate("$('#tMain').innerText") and 'comprou Poção de cura' in await m.evaluate("$('#tMain').innerText"), 'mestre vê as compras na aba Lojas')
    await m.click('.shop-ed .toggle'); await m.wait_for_timeout(1200)
    check(await p.locator('[data-act=tTab][data-t=shop]').count() == 1 and 'Nenhuma loja aberta' in await p.evaluate("$('#tMain').innerText"), 'loja fechada some para o jogador')
    c.no_errors()

async def t_cyberpunk(b):
  async with Ctx(b) as c:
    m = await c.user('mestre'); await new_project(m, 'rpg', 'Neon'); gid = await open_table(m)
    check(await m.evaluate("!availRaces().includes('ciborgue')"), 'mesa de fantasia não mostra ciborgue/androide')
    await m.evaluate("T.mtab='camp';renderSubtabs();renderTab()"); await m.wait_for_selector('#cyGo')
    await m.click('#cyGo'); await m.wait_for_timeout(1200)
    st = await m.evaluate("""[tplFields(T.game.template).find(f=>f.label==='Classe').choices.map(c=>c.name).join(','),
      T.game.items.some(i=>i.name==='Katana monomolecular'), T.game.chars.some(c=>c.name==='Ciberpsicopata'),
      shopsOf().some(s=>s.name==='Mercado negro'), Object.values(T.maps).some(x=>x.name==='Distrito Neon'&&x.style==='cyber'), T.game.coinName, T.game.startCoins,
      tplFields(T.game.template).find(f=>f.label==='Classe').choices.find(c=>c.name==='Netrunner').items.length>0]""")
    check(st[0] == 'Solo,Netrunner,Techie,Medtech,Fixer,Nômade', f'ficha Cyberpunk com as classes ({st[0]})')
    check(st[1] and st[2] and st[3] and st[4], f'armas, inimigos, Mercado negro e mapa Distrito Neon criados ({st[1:5]})')
    check(st[5] == 'eb' and st[6] == 500 and st[7], 'moeda eb, 500 iniciais e classes equipadas')
    check(await m.evaluate("availRaces().join(',')") == 'humano,ciborgue,androide', 'mesa cyberpunk oferece Humano, Ciborgue e Androide')
    await m.evaluate("T.mtab='maps';T.edit=cl(Object.values(T.maps).find(x=>x.name==='Distrito Neon'));renderSubtabs();renderTab()"); await m.wait_for_selector('#mapC'); await m.wait_for_timeout(600)
    check(await m.evaluate("$('.mtool[data-t=road]').title") == 'Asfalto', 'ferramentas com nomes cyberpunk (Asfalto, Prédio, Loja neon…)')
    if os.environ.get('SHOTS'): await m.screenshot(path='/tmp/cy_map.png')
    imgs = await m.evaluate("""[['ciborgue','tatico','visor','#00e5ff'],['androide','netrunner','fones','#ff2bd6'],['humano','jaqueta','oculos','#9dff00'],['ciborgue','corpo','mascara','#ff6a00']].map(([r,o,a,h],i)=>{const L=defaultLook(r,o,'p'+i);Object.assign(L,{acc:a,hairColor:h,marks:i===2?'circuito':'nenhuma',outfitColor:OUTFIT_COLORS[o][0],accent:OUTFIT_COLORS[o][1]});return lookAvatar(L,160)})""")
    check(all(x.startswith('data:image/png') for x in imgs), 'retratos cyberpunk desenhados')
    if os.environ.get('SHOTS'):
      await m.evaluate("document.body.insertAdjacentHTML('beforeend','<div id=cyP style=\"position:fixed;inset:0;z-index:9999;background:#111;display:flex;gap:8px;padding:20px\"></div>')")
      await m.evaluate("""[['ciborgue','tatico','visor','#00e5ff'],['androide','netrunner','fones','#ff2bd6'],['humano','jaqueta','oculos','#9dff00'],['ciborgue','corpo','mascara','#ff6a00'],['androide','jaqueta','implante','#8a2be2']].forEach(([r,o,a,h],i)=>{const L=defaultLook(r,o,'p'+i);Object.assign(L,{acc:a,hairColor:h,marks:i===2?'circuito':'nenhuma',outfitColor:OUTFIT_COLORS[o][0],accent:OUTFIT_COLORS[o][1],bg:'#160a26'});const cv=document.createElement('canvas');cv.width=200;cv.height=240;cv.style.cssText='width:200px;height:240px;flex:none';drawPortrait(cv.getContext('2d'),L,200,240);document.getElementById('cyP').appendChild(cv)})""")
      await m.wait_for_timeout(300); await m.screenshot(path='/tmp/cy_look.png', clip={'x':0,'y':0,'width':1100,'height':290})
    c.no_errors()

async def t_offline_abrir(b):
  import subprocess
  root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); port = 8779
  srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1'], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
  ctx = await b.new_context(viewport={'width': 1200, 'height': 800}); errs = []
  try:
    await asyncio.sleep(1)
    pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.add_init_script("window.INK_FB={};")
    await pg.goto(f'http://localhost:{port}/index.html'); await pg.wait_for_selector('.home', timeout=20000)
    await pg.evaluate("navigator.serviceWorker.ready.then(()=>1)")
    n = 0
    for _ in range(40):
      n = await pg.evaluate("caches.keys().then(ks=>ks.find(k=>k.startsWith('ink-app-'))).then(k=>k?caches.open(k).then(c=>c.keys()).then(x=>x.length):0)")
      if n > 40: break
      await pg.wait_for_timeout(500)
    check(n > 40, f'arquivos do app guardados no aparelho ({n})')
    await pg.evaluate("localStorage.setItem('escritas:p_off1',JSON.stringify({id:'off1',kind:'project',type:'book',title:'Livro de teste',chapters:[],drafts:[],updatedAt:Date.now()}))")
    srv.terminate(); srv.wait()
    t0 = time.time(); await pg.reload(wait_until='domcontentloaded'); await pg.wait_for_selector('.home', timeout=15000)
    check(True, f'sem servidor/internet o app abre do mesmo jeito ({time.time()-t0:.1f} s)')
    check(await pg.evaluate("!!window.DOMPurify && /<b>/.test(sanitize('<b>ok</b><img src=x onerror=alert(1)>'))") if await pg.evaluate("typeof sanitize==='function'") else await pg.evaluate("!!window.DOMPurify"), 'limpeza de HTML (DOMPurify) funciona offline: a formatação do texto não se perde')
    check(not errs, 'sem erros de JavaScript offline' + ('' if not errs else ': ' + ' | '.join(errs[:3])))
  finally:
    try: srv.terminate()
    except Exception: pass
    await ctx.close()

async def t_offline_rascunhos(b):
  async with Ctx(b) as c:
    a = await c.user('offlinista'); await new_project(a, 'book', 'Diário'); await type_in(a, 'Texto escrito com internet.', 2500)
    await a.evaluate('flushWrites&&flushWrites()'); await a.wait_for_timeout(800)
    cid = await a.evaluate('S.cid')
    await c.ctx.set_offline(True); await a.wait_for_timeout(300)
    if os.environ.get('SHOTS'): await a.wait_for_timeout(300); await a.screenshot(path='/tmp/off1.png')
    check(await a.locator('#offBanner').count() == 1 and 'Sem conexão' in await a.evaluate("$('#status').innerText"), 'aviso de sem internet aparece')
    await type_in(a, ' Frase escrita sem internet.', 1800); await a.evaluate('flushWrites()'); await a.wait_for_timeout(400)
    j = await a.evaluate("Object.keys(offJ.load().e)")
    cloud = await a.evaluate(f"_offGet('c_{cid}').then(d=>d&&d.html||'')")
    check(f'c_{cid}' in j and 'sem internet' not in cloud, f'sem internet o texto fica no aparelho e não vai para o capítulo na nuvem ({j})')
    await a.evaluate('ACT.chAdd()'); await a.wait_for_timeout(900); await type_in(a, 'Capítulo inteiro criado offline.', 1800); await a.evaluate('flushWrites()'); await a.wait_for_timeout(400)
    newid = await a.evaluate('S.cid')
    await a.evaluate(f"openChapter('{cid}')"); await a.wait_for_timeout(700)
    check('sem internet' in await a.evaluate("$('#page').innerText"), 'ao voltar no capítulo, o texto offline continua na tela')
    await c.ctx.set_offline(False); await a.wait_for_timeout(5000)
    st = await a.evaluate(f"""[P().drafts.map(id=>P().chapters.find(c=>c.id===id).title), P().drafts.includes('{newid}'), offJ.count(), S.cid!=='{cid}', !!$('#offBar'), !!$('#offDone')]""")
    check(any('(offline' in t for t in st[0]) and st[1], f'internet de volta: cópia offline e capítulo novo foram para Rascunhos ({st[0]})')
    check(st[2] == 0 and st[3] and st[4] and st[5], f'diário limpo, rascunho aberto com a faixa e aviso na tela ({st[2:]})')
    if os.environ.get('SHOTS'): await a.screenshot(path='/tmp/off2.png')
    orig = await a.evaluate(f"_offGet('c_{cid}').then(d=>d&&d.html||'')")
    check('com internet' in orig and 'sem internet' not in orig, 'o capítulo original não foi mexido')
    await a.click('#offRep'); await a.wait_for_selector('.dlg-f .btn.primary'); await a.click('.dlg-f .btn.primary'); await a.wait_for_timeout(1500)
    await a.evaluate('flushWrites&&flushWrites()'); await a.wait_for_timeout(800)
    orig = await a.evaluate(f"_offGet('c_{cid}').then(d=>d&&d.html||'')")
    check('sem internet' in orig and await a.evaluate(f"S.cid==='{cid}' && !P().chapters.some(c=>/\\(offline/.test(c.title))"), 'Substituir leva o texto offline para o capítulo e apaga o rascunho')
    c.no_errors()

async def t_offline_mesa(b):
  async with Ctx(b) as c:
    m = await c.user('mestreoff'); await new_project(m, 'rpg', 'Mesa off'); gid = await open_table(m)
    await c.ctx.set_offline(True); await m.wait_for_timeout(300)
    await m.evaluate("gamePatch({gmNotes:'Preparado sem internet'})"); await m.wait_for_timeout(300)
    check(await m.evaluate('S.offGame===true'), 'mudança na mesa sem internet fica na fila')
    await c.ctx.set_offline(False); await m.wait_for_timeout(2500)
    txt = await m.evaluate("[...document.querySelectorAll('.toast,.toasts *')].map(e=>e.innerText).join(' | ')")
    check(await m.evaluate('S.offGame===false') and 'sincronizada' in txt, f'internet de volta: mesa sincronizada ({txt[:120]})')
    c.no_errors()

async def t_layout(b):
  async with Ctx(b) as c:
    pg = await c.page('layout', init="window.INK_FB={};"); await pg.wait_for_selector('.home', timeout=20000)
    await new_project(pg, 'book', 'Livro Montado')
    await pg.evaluate("(async()=>{const c=P().chapters[0];P().author='Autora';c.title='O Despertar';S.cache[c.id]={html:LY_FILL.repeat(12),notes:''};await openChapter(c.id)})()")
    antes = await pg.evaluate("(async()=>{const r=await paginate(await gather(),pgOpts());const n=r.pages.length;r.host.remove();return [n,!!lyOf(),!!r.kinds]})()")
    check(antes[1] is False and antes[2] is False, 'sem layout próprio, a paginação antiga continua valendo')
    await pg.click('#tabs [data-v=layout]'); await pg.wait_for_selector('#lycP .pg')
    check(await pg.locator('.lye-tpl').count() >= 12, 'aba Layout da página abre com os modelos prontos')
    await pg.click('[data-tpl=rpg]'); await pg.click('.dlg-f .btn.primary'); await pg.wait_for_timeout(900)
    check(await pg.evaluate("!!lyOf()&&prCfg().page==='a4'&&P().settings.layout.pages.open.find(e=>e.t==='body').cols===2"), 'modelo Manual de RPG aplicado (A4, 2 colunas)')
    # arrastar um elemento com o mouse
    await pg.click('[data-pg=text]'); await pg.wait_for_timeout(700); await pg.click('[data-add=text]'); await pg.wait_for_timeout(700)
    x0 = await pg.evaluate('[lySelE().x,lySelE().y]'); h = await pg.locator('.lyh.on').bounding_box()
    await pg.mouse.move(h['x'] + h['width'] / 2, h['y'] + h['height'] / 2); await pg.mouse.down(); await pg.keyboard.down('Alt'); await pg.mouse.move(h['x'] + h['width'] / 2 - 60, h['y'] + h['height'] / 2 + 50, steps=6); await pg.mouse.up(); await pg.keyboard.up('Alt'); await pg.wait_for_timeout(700)
    x1 = await pg.evaluate('[lySelE().x,lySelE().y]'); check(x1[0] < x0[0] - 5 and x1[1] > x0[1] + 5, f'arrastar move o elemento ({x0} → {x1})')
    w0 = await pg.evaluate('lySelE().w'); d = await pg.locator('.lyh.on [data-d=se]').bounding_box()
    await pg.mouse.move(d['x'] + 5, d['y'] + 5); await pg.mouse.down(); await pg.mouse.move(d['x'] + 45, d['y'] + 25, steps=5); await pg.mouse.up(); await pg.wait_for_timeout(700)
    check(await pg.evaluate('lySelE().w') > w0 + 4, 'puxar a alça muda o tamanho')
    # o texto contorna o elemento
    r = await pg.evaluate("""(async()=>{const e=lySelE();Object.assign(e,{x:70,y:120,w:50,h:40,wrap:1});lyCommit();const r=await lyPaginate(await gather(),{title:true,toc:true,numbers:true});const i=r.kinds.indexOf('text'),pg=r.pages[i],m=pg.getBoundingClientRect(),q=pg.querySelector('[data-e="'+e.id+'"]').getBoundingClientRect();let hit=0;pg.querySelectorAll('.pgc p').forEach(p=>{const g=document.createRange();g.selectNodeContents(p);for(const b of g.getClientRects())if(b.right>q.left+2&&b.left<q.right-2&&b.bottom>q.top+2&&b.top<q.bottom-2)hit++});
      const over=r.pages.filter(p=>[...p.querySelectorAll('.pgc')].some(c=>{const k=[...c.children].filter(x=>!x.classList.contains('ly-x')).pop();return k&&k.getBoundingClientRect().bottom>c.getBoundingClientRect().bottom+2})).length;const txt=r.pages.map(p=>[...p.querySelectorAll('.pgc')].map(c=>c.textContent).join('')).join('').replace(/\\s+/g,'').length;const src=(await gather()).map(c=>{const d=document.createElement('div');d.innerHTML=c.html;return d.textContent}).join('').replace(/\\s+/g,'').length;const o={hit,over,ratio:txt/src,kinds:r.kinds.join(','),n:r.pages.length};r.host.remove();return o})()""")
    check(r['hit'] == 0, f'o texto contorna o elemento marcado ({r["kinds"]})'); check(r['over'] == 0 and abs(r['ratio'] - 1) < .02, f'nenhum texto cortado nem perdido ({r["ratio"]:.3f})')
    # desfazer e refazer
    n = await pg.evaluate('lyArr().length'); await pg.click('[data-ly=del]'); await pg.wait_for_timeout(300); a = await pg.evaluate('lyArr().length'); await pg.click('[data-ly=undo]'); await pg.wait_for_timeout(500)
    check(a == n - 1 and await pg.evaluate('lyArr().length') == n, 'apagar e desfazer')
    # página extra, numeração a partir do 1º capítulo e folha própria
    await pg.click('[data-ly=extra]'); await pg.click('[data-x=dedic]'); await pg.wait_for_timeout(500)
    k = await pg.evaluate("(async()=>{lyL().num={from:'body',front:'none'};lyCommit();const r=await paginate(await gather(),pgOpts());const o=[r.kinds.join(','),r.labels.join(','),r.starts[P().chapters[0].id]];r.host.remove();return o})()")
    check('extra' in k[0] and k[1].startswith(',,1,2'), f'dedicatória entra no livro e a contagem começa no capítulo ({k[0]} | {k[1]})')
    await pg.click('[data-lt=page]'); await pg.select_option('[data-pr=page]', 'a5'); await pg.wait_for_timeout(700)
    f = await pg.evaluate("[lyL().W,lyLists(lyL()).flat().every(e=>e.rot||e.x+e.w<=lyL().W+2)]"); check(f[0] == 148 and f[1], 'mudar o tamanho da folha ajusta tudo na proporção')
    await pg.click('[data-ly=print]'); await pg.wait_for_selector('#pvPages .pg', timeout=20000)
    check(await pg.locator('.ly-note').count() == 1 and await pg.locator('#pvPages .ly-e').count() > 3, 'Visualizar e PDF usa o layout montado')
    await pg.evaluate("showView('layout')"); await pg.wait_for_selector('#lyOn', state='attached'); await pg.click('.lye-on'); await pg.wait_for_timeout(300)
    check(await pg.evaluate("!lyOf()&&!!P().settings.layout"), 'desligar volta ao visual antigo e guarda o desenho')
    await pg.set_viewport_size({'width': 360, 'height': 740}); await pg.wait_for_timeout(500)
    check(await pg.evaluate("document.documentElement.scrollWidth<=360&&$('#lyc').getBoundingClientRect().width<360"), 'no celular a folha cabe na tela')
    c.no_errors()

async def t_fontes(b):
  async with Ctx(b) as c:
    pg = await c.page('fontes', init="window.INK_FB={};"); await pg.wait_for_selector('.home', timeout=20000)
    await new_project(pg, 'book', 'Fontes'); await pg.evaluate("pickFont('Lora'),0"); await pg.wait_for_selector('.fp-item')
    r = await pg.evaluate("$$('.fp-item').map(b=>[b.dataset.f,getComputedStyle(b.querySelector('.s')).fontFamily]).filter(([n,f])=>!f.replace(/[\"']/g,'').startsWith(n+','))")
    check(r == [] and await pg.locator('.fp-item').count() > 25, f'cada amostra usa a sua própria fonte ({r[:3]})')
    await pg.click('.dlg-f .btn'); await pg.evaluate("showView('style')"); await pg.wait_for_selector('.fontbtn')
    check('Literata' in await pg.evaluate("P().settings.headFont='Literata';RENDER.style();getComputedStyle($('.fontbtn[data-k=headFont]')).fontFamily"), 'botão de fonte em Estilo do livro também')
    c.no_errors()

async def t_layout_capitulo(b):
  async with Ctx(b) as c:
    pg = await c.page('laycap', init="window.INK_FB={};"); await pg.wait_for_selector('.home', timeout=20000)
    await new_project(pg, 'book', 'Por Capítulo')
    await pg.evaluate("(async()=>{for(let i=0;i<2;i++)await ACT.chAdd();P().chapters.forEach((c,i)=>{c.title='Cap '+(i+1);S.cache[c.id]={html:LY_FILL.repeat(8),notes:''}});S.chDirty=false;await openChapter(P().chapters[1].id,true);await showView('layout')})()")
    await pg.wait_for_selector('#lycP .pg'); await pg.click('[data-tpl=classico]'); await pg.click('.dlg-f .btn.primary'); await pg.wait_for_timeout(900)
    await pg.click('[data-sc=ch]'); await pg.wait_for_timeout(700)
    ids = await pg.evaluate('P().chapters.map(c=>c.id)')
    check(await pg.evaluate('LYE.ch') == ids[1] and not await pg.evaluate(f"lyHas('{ids[1]}')"), 'Por capítulo abre no capítulo atual, que ainda segue o livro')
    await pg.click('[data-lt=tpl]'); await pg.click('[data-tpl=neon]'); await pg.click('.dlg-f .btn.primary'); await pg.wait_for_timeout(1000)
    st = await pg.evaluate(f"[lyHas('{ids[1]}'),lyHas('{ids[0]}'),P().settings.layout.bg,P().settings.headFont,prCfg().page,P().settings.layout.ch['{ids[1]}'].st.headFont]")
    check(st == [True, False, '#ffffff', 'Playfair Display', '14x21', 'Orbitron'], f'modelo só no capítulo; livro, fontes e folha não mudam ({st})')
    await pg.click('[data-lt=txt]'); await pg.evaluate("(()=>{const i=$('#lye [data-s=pt]');i.value=15;i.dispatchEvent(new Event('input',{bubbles:true}))})()"); await pg.wait_for_timeout(900)
    r = await pg.evaluate("""(async()=>{const r=await paginate(await gather(),pgOpts());const f=i=>{const p=r.pages[r.starts[P().chapters[i].id]-1],q=p.querySelector('.pgc p'),s=getComputedStyle(q);return [p.style.background,s.fontFamily.split(',')[0].replace(/["']/g,''),Math.round(parseFloat(s.fontSize)*72/96*10)/10,s.textAlign,!!p.querySelector('.dc')]};const o={c:[0,1,2].map(f),sz:new Set(r.pages.map(p=>p.style.width+p.style.height)).size,t:r.pages.map(p=>[...p.querySelectorAll('.pgc')].map(x=>x.textContent).join('')).join('').split('grimório').length};r.host.remove();return o})()""")
    check(r['c'][0] == r['c'][2] and r['c'][0][1:] == ['EB Garamond', 11, 'justify', True], f'capítulos 1 e 3 seguem o livro ({r["c"][0]})')
    check(r['c'][1][0] == 'rgb(11, 12, 20)' and r['c'][1][1:] == ['Inter', 15, 'left', False], f'capítulo 2 com papel, fonte, tamanho e alinhamento próprios ({r["c"][1]})')
    check(r['sz'] == 1 and r['t'] == 25, 'folhas do mesmo tamanho e texto completo')
    await pg.click('[data-ly=chcopy]'); await pg.click(f'label:has([data-c="{ids[2]}"])'); await pg.click('.dlg-f .btn.primary'); await pg.wait_for_timeout(500)
    check(await pg.evaluate(f"lyHas('{ids[2]}')&&P().settings.layout.ch['{ids[2]}']!==P().settings.layout.ch['{ids[1]}']"), 'usar em outros capítulos copia o layout')
    await pg.click('[data-ly=chreset]'); await pg.click('.dlg-f .btn >> nth=-1'); await pg.wait_for_timeout(500); a = await pg.evaluate(f"lyHas('{ids[1]}')"); await pg.click('[data-ly=undo]'); await pg.wait_for_timeout(600)
    check(a is False and await pg.evaluate(f"lyHas('{ids[1]}')"), 'voltar ao do livro e desfazer')
    await pg.click('[data-sc=""]'); await pg.wait_for_timeout(500); await pg.click('[data-lt=page]'); await pg.select_option('[data-pr=page]', 'a5'); await pg.wait_for_timeout(700)
    check(await pg.evaluate(f"P().settings.layout.ch['{ids[1]}'].W") == 148, 'mudar a folha do livro acompanha nos capítulos')
    f = await pg.evaluate("(async()=>{lyBase().flow=true;const r=await paginate(await gather(),pgOpts());const o=r.kinds.join(',');r.host.remove();lyBase().flow=false;return o})()")
    check(f.count('open') == 2, f'com capítulos contínuos, os que têm layout próprio abrem folha nova ({f})')
    await pg.set_viewport_size({'width': 360, 'height': 740}); await pg.click('[data-sc=ch]'); await pg.wait_for_timeout(600)
    check(await pg.evaluate("document.documentElement.scrollWidth<=360&&$('#lySco').scrollWidth<=360"), 'seletor de capítulo cabe no celular')
    if os.environ.get('SHOTS'): await pg.screenshot(path='/tmp/lcm.png'); await pg.set_viewport_size({'width': 1360, 'height': 860}); await pg.wait_for_timeout(700); await pg.screenshot(path='/tmp/lcd.png')
    c.no_errors()

async def t_apresentacao(b):
  async with Ctx(b) as c:
    pg = await c.page('novo', init=FB.replace('window.INK_NOLP=1;', '')); await pg.wait_for_selector('#lp h1')
    check(await pg.evaluate("[...document.querySelectorAll('#lp img:not(.lp-dlg img)')].every(i=>i.alt)"), 'página de apresentação aparece para quem é novo')
    check(await pg.locator('#lp .lp-shot img').count() >= 13 and await pg.locator('.lp-ft [aria-label=R4Z1]').count() == 1, 'funções com imagem e assinatura R4Z1')
    await pg.wait_for_function("+(document.querySelector('#lpPena .pena')||{dataset:{}}).dataset.t>5200", timeout=20000)
    check(await pg.evaluate("(()=>{const c=document.querySelector('#lpPena .pena'),x=c.getContext('2d'),a=(l,t,w,h)=>{const d=x.getImageData(l-560,t-165,w,h).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>120)n++;return n/(w*h)};return [a(640,410,24,90),a(815,470,20,36),a(1046,430,18,70)].every(v=>v>.6)})()"), 'a pena escreveu o nome inteiro')
    check('Escreva. Publique. Jogue.' in ' '.join((await pg.inner_text('#lp h1')).split()), 'mensagem principal')
    a0 = await pg.inner_text('.dm-wo'); await pg.click('.dm-bk button:not(.on) >> nth=0'); check(await pg.inner_text('.dm-wo') != a0, 'demonstração do livro para a mesa responde ao toque')
    await pg.click('[data-big=layout]'); check(await pg.evaluate('lpD.open'), 'imagem amplia ao toque'); await pg.click('.lp-dlg img'); check(not await pg.evaluate('lpD.open'), 'e fecha')
    await pg.wait_for_selector('#inkLogin', state='attached', timeout=20000)
    await pg.fill('#lpC', '???'); await pg.click('#lpF button'); check('Não reconheci' in await pg.inner_text('#lpEr'), 'código inválido avisa')
    await pg.click('[data-lp=write]'); await pg.wait_for_timeout(300)
    check(await pg.locator('#lp').count() == 0 and 'Crie sua conta' in await pg.inner_text('#inkLogin h1'), 'Começar a escrever leva a criar conta')
    await pg.fill('#ilE', 'novata@teste.com'); await pg.fill('#ilP', 'segredo1'); await pg.click('#ilUp'); await pg.wait_for_selector('.home', timeout=20000)
    check(await pg.locator('.dbtn').count() == 2 and await pg.locator('#dAct .env-empty').count() == 1, 'Estúdio vazio oferece livro ou campanha')
    await pg.reload(wait_until='domcontentloaded'); await pg.wait_for_selector('.home', timeout=20000); check(await pg.locator('#lp').count() == 0, 'quem já entrou não vê de novo')
    n = await pg.evaluate("(window._lp=0,new MutationObserver(()=>{if($('#lp'))_lp=1}).observe(document.body,{childList:true}),0)"); await pg.wait_for_timeout(500); check(await pg.evaluate('_lp') == 0, 'nem de relance')
    k = await c.page('aparelho_conhecido', init=FB.replace('window.INK_NOLP=1;', '') + "Object.defineProperty(navigator,'standalone',{get:()=>true});", vp={'width': 386, 'height': 800}); await k.wait_for_selector('#inkLogin', state='attached', timeout=20000); await k.wait_for_selector('#lp h1'); check(await k.evaluate("lpKnown()&&isStandalone()"), 'app instalado, sem conta aberta: apresentação antes da tela de entrar')
    await k.screenshot(path='/tmp/lp_app.png'); await k.click('.lp-top [data-lp=in]'); await k.wait_for_timeout(300); check(await k.locator('#lp').count() == 0 and await k.is_visible('#ilE'), 'Entrar leva ao login, e ela não volta sozinha'); await k.screenshot(path='/tmp/lp_login.png')
    await k.click('.lp-kn'); await k.wait_for_selector('#lp h1'); await k.click('.lp-top [data-lp=in]'); await k.fill('#ilE', 'novata@teste.com'); await k.fill('#ilP', 'segredo1'); await k.click('#ilIn'); await k.wait_for_selector('.home', timeout=20000); check(await k.locator('#lp').count() == 0, 'da tela de entrar dá para rever, e entrar funciona')
    await k.evaluate("INK.logout?INK.logout():ACT.inkLogout(),0"); await k.wait_for_selector('#lp h1', timeout=15000); check(True, 'sair da conta volta para a apresentação')
    await k.goto(BASE + 'index.html?mesa=ABC123'); await k.wait_for_timeout(1500); check(await k.locator('#lp').count() == 0, 'convite vai direto'); await k.close()
    await pg.evaluate("window._b=busy('Gerando…'),0"); await pg.wait_for_selector('.busy .pena.ok'); check(True, 'carregamento usa a pena'); await pg.evaluate('_b.done()'); check(await pg.locator('.shelfhome .r4').count() == 1, 'assinatura no fim do Estúdio')
    await pg.evaluate('ACT.lpOpen(),0'); check('Voltar ao app' in await pg.inner_text('.lp-top'), 'dá para rever pelo menu da conta')
    await pg.click('[data-lp=in]'); check(await pg.locator('#lp').count() == 0 and await pg.locator('.home').count() == 1, 'volta para o Estúdio')
    c.no_errors()
  async with Ctx(b) as c:
    m = await c.user('mestre'); await new_project(m, 'rpg', 'Convite'); gid = await open_table(m); code = await m.evaluate("T.game.code||T.gid")
    v = await c.page('convidado', init=FB.replace('window.INK_NOLP=1;', ''), url='index.html?apresentacao'); await v.wait_for_selector('#lp h1'); await v.fill('#lpC', code); await v.click('#lpF button')
    await v.wait_for_selector('#inkLogin', timeout=20000); await v.fill('#ilE', 'convidado@teste.com'); await v.fill('#ilP', 'segredo1'); await v.click('#ilUp')
    await v.wait_for_selector('#tLobby', timeout=20000); check(await v.evaluate('T.gid') == gid, 'código na apresentação abre a mesa certa depois de entrar')
    c.no_errors()
  async with Ctx(b) as c:
    v = await c.page('visita', init=FB.replace('window.INK_NOLP=1;', ''), vp={'width': 360, 'height': 740}); await v.wait_for_selector('#lp h1')
    check(await v.evaluate('lp.scrollWidth<=lp.clientWidth'), 'cabe em 360 px'); await v.wait_for_selector('#inkLogin', state='attached', timeout=20000)
    await v.click('[data-lp=guest]'); await v.fill('#ilNick', 'Lia'); await v.click('#ilAn'); await v.wait_for_selector('#exList', timeout=20000); check(True, 'visitante cai nas mesas abertas'); c.no_errors()

async def t_ambientes(b):
  async with Ctx(b) as c:
    m = await c.user('marina'); await new_project(m, 'book', 'Fogo e Cinzas'); await type_in(m, 'O reino apagou a própria história.', 2500)
    await m.evaluate("ACT.chAdd()"); await m.wait_for_timeout(700); await type_in(m, 'Segundo capítulo.', 2500); await m.evaluate("P().genre='Fantasia';saveProject();publishProject()"); await m.wait_for_timeout(1500)
    a = await c.user('pedro'); nav = await a.evaluate("[...document.querySelectorAll('.hnav [data-k]')].map(b=>b.textContent.trim()).join()")
    check(nav == 'Descobrir,Livros,RPG,Comunidade,Biblioteca,Estúdio', f'seis ambientes no topo ({nav})')
    await a.click('.hnav [data-k=discover]'); await a.wait_for_selector('#exList .book'); check('Fogo e Cinzas' in await a.inner_text('#exList'), 'Descobrir mostra o que foi publicado')
    await a.click('.hnav [data-k=books]'); await a.wait_for_selector('#exList .book'); await a.click('#exList .book'); await a.wait_for_selector('.bk'); await a.click('.bk-act [data-act=bkRead]'); await a.wait_for_selector('#rdNext'); await a.wait_for_timeout(500); await a.click('#rdNext'); await a.wait_for_timeout(600)
    await a.click('[data-act=libDone]'); check('Lido' in await a.inner_text('#rdDone'), 'marcar como lido'); await a.click('[data-act=libDone]')
    await a.click('[data-act=envBack]'); await a.wait_for_selector('.bk'); await a.click('[data-act=envBack]'); await a.wait_for_selector('#exRead'); check('Capítulo 2 de 2' in await a.inner_text('#exRead'), 'Livros mostra Continuar lendo no capítulo certo')
    await a.evaluate('flushWrites&&flushWrites()'); await a.wait_for_timeout(900); await a.reload(wait_until='domcontentloaded'); await a.wait_for_selector('.home', timeout=20000)
    await a.click('.hnav [data-k=library]'); await a.wait_for_selector('#lbRead .rdrow'); check('Fogo e Cinzas' in await a.inner_text('#lbRead'), 'Biblioteca guarda a leitura na conta (continua depois de recarregar)')
    await a.click('#lbRead .rdrow'); await a.wait_for_selector('.bk-pg'); check('Capítulo 2 de 2' in await a.inner_text('.bk-pg') and 'Continuar leitura' in await a.inner_text('.bk-main') and 'Voltar à biblioteca' in await a.inner_text('.au-back'), 'na Biblioteca, tocar no livro mostra a apresentação com o progresso'); await a.click('.bk-main [data-act=bkRead]'); await a.wait_for_selector('#rdT'); await a.wait_for_timeout(600); check(await a.evaluate('RD.idx') == 1, 'reabre no capítulo em que parou'); await a.click('[data-act=envBack]'); await a.wait_for_selector('.bk'); await a.click('[data-act=envBack]'); await a.wait_for_selector('#lbRead')
    await a.click('.hnav [data-k=community]'); await a.wait_for_selector('#cmAut .au'); await a.click('#cmAut [data-act=follow]'); await a.click('.hnav [data-k=community]'); await a.wait_for_selector('#cmBody .shelf .book'); check('Fogo e Cinzas' in await a.inner_text('#cmBody .shelf'), 'seguir um autor traz as publicações dele')
    await a.click('#cmAut .au-m'); await a.wait_for_selector('.au-top'); check('marina' in await a.inner_text('.au-top') and await a.locator('.shelf .book').count() == 1, 'página do autor com as obras')
    await a.click('.hnav [data-k=rpg]'); await a.wait_for_selector('#exMesas'); x = await a.locator('.rp-top [data-act=joinByCode]').count(); await a.click('.rp-t [data-t=learn]'); await a.wait_for_selector('.lr'); check(x == 1 and await a.locator('.lr').count() == 5 and await a.locator('.rp-t button').count() == 4, 'RPG reúne campanhas, mesas, código e Aprender')
    await a.set_viewport_size({'width': 360, 'height': 740}); await a.wait_for_timeout(300)
    for k in ('discover', 'books', 'rpg', 'community', 'library', 'studio'):
      await a.evaluate(f"envGo('{k}'),0"); await a.wait_for_timeout(900); w = await a.evaluate("[$('.home').scrollWidth,innerWidth,document.querySelectorAll('.hnav button').length&&[...document.querySelectorAll('.hnav button')].filter(b=>b.offsetWidth).length]"); check(w[0] <= w[1] and w[2] == 5, f'{k} cabe em 360 px com 5 botões embaixo ({w})')
    await a.click('[data-act=envMore]'); await a.wait_for_selector('.ik-pop'); check('Biblioteca' in await a.inner_text('.ik-pop') and 'Comunidade' in await a.inner_text('.ik-pop'), 'Mais abre Comunidade e Biblioteca')
    c.no_errors()

async def t_vitrine(b):
  async with Ctx(b) as c:
    m = await c.user('marina')
    for t, g, st, age, tag in (('Fogo e Cinzas', 'Fantasia', 'completa', '14', 'guerra'), ('Sal na Janela', 'Romance', 'andamento', 'L', 'cartas'), ('Trem Noturno', 'Terror', 'andamento', '18', 'trem')):
      await new_project(m, 'book', t); await type_in(m, 'Era uma vez ' + t, 2500); await m.evaluate("([g,st,age,tag])=>{P().genre=g;P().synopsis='Sinopse de '+P().title;P().pub={st,age,tags:[tag]};saveProject();return publishProject()}", [g, st, age, tag]); await m.wait_for_timeout(400); await m.evaluate('ACT.home(),0'); await m.wait_for_selector('.dash')
    a = await c.user('pedro'); await a.evaluate("envGo('discover'),0"); await a.wait_for_selector('#exList .book')
    names = lambda: a.evaluate("[...document.querySelectorAll('#exList .book-meta>b')].map(x=>x.textContent).join()")
    check(await a.locator('.ban').count() == 1 and len((await names()).split(',')) == 3, 'Descobrir com banner e publicações')
    for q, r in (('#guerra', 'Fogo e Cinzas'), ('romance', 'Sal na Janela'), ('marina trem', 'Trem Noturno'), ('sinopse cinzas', 'Fogo e Cinzas')):
      await a.fill('#exq', q); await a.wait_for_timeout(400); check(await names() == r, f'pesquisa por "{q}" acha {r} ({await names()})')
    await a.fill('#exq', ''); await a.wait_for_timeout(400); await a.click('[data-act=exFil]'); await a.select_option('[data-f=st]', 'completa'); check(await names() == 'Fogo e Cinzas', 'filtro: completas'); await a.select_option('[data-f=st]', '')
    await a.select_option('[data-f=age]', '14'); check(set((await names()).split(',')) == {'Fogo e Cinzas', 'Sal na Janela'}, 'filtro: classificação até 14'); await a.click('#exFil [data-act=exClr]')
    await a.click('#exG [data-g=Terror]'); check(await names() == 'Trem Noturno', 'filtro por gênero'); await a.click('#exG [data-g=""]')
    await a.click('#exList .book:has-text("Sal na Janela")'); await a.wait_for_selector('.toc'); await a.click('.stars.edt [data-s="4"]'); await a.click('#bkLike'); await a.fill('#cmX', '<img src=x onerror=alert(1)> Adorei'); await a.click('#cmF button'); await a.wait_for_selector('.cms li')
    check('<img' in await a.inner_text('.cms li') and await a.locator('.cms li img').count() == 0, 'comentário vira texto, nunca código')
    await a.wait_for_timeout(500); await a.reload(wait_until='domcontentloaded'); await a.wait_for_selector('.dash', timeout=20000); await a.evaluate("envGo('discover'),0"); await a.wait_for_selector('#exList .book')
    await a.select_option('#exS', 'rate'); n1 = (await names()).split(',')[0]; await a.select_option('#exS', 'com'); n2 = (await names()).split(',')[0]; await a.select_option('#exS', 'pop'); check(n1 == n2 == (await names()).split(',')[0] == 'Sal na Janela', 'ordens melhor avaliadas, mais comentadas e mais populares usam as reações reais')
    await a.click('[data-act=exFil]') if await a.evaluate("$('#exFil').hidden") else None; await a.select_option('[data-f=rate]', '4'); check(await names() == 'Sal na Janela', 'filtro por avaliação')
    await m.evaluate("S._pubsAt=0;ACT.home(),0"); await m.wait_for_selector('.bell .bdg'); check('comentou' in await m.inner_text('#dAct') and 'deu nota 4' in await m.inner_text('#dAct'), 'autora vê a reação na atividade')
    await m.click('.bell'); await m.wait_for_selector('#ntf .act'); await m.wait_for_timeout(300); check('pedro' in await m.inner_text('#ntf') and await m.locator('.bell .bdg').count() == 0, 'notificações abrem e o selo some')
    await m.click('#ntf .act:has-text("comentou")'); await m.wait_for_selector('.cms li'); check(await m.locator('.stars.edt').count() == 0 and await m.locator('#bkLike').count() == 0, 'autora não avalia o próprio livro')
    await m.click('.cms [data-act=cmMenu]'); await m.click('.ik-pop .ik-it:has-text("Esconder")'); await m.wait_for_timeout(500); check(await m.locator('.cms li').count() == 0, 'autora esconde comentário no livro dela')
    await a.evaluate("envGo('discover'),0"); await a.wait_for_selector('#exList .book'); await a.click('#exList .book:has-text("Trem Noturno")'); await a.wait_for_selector('.bk'); await a.click('[data-act=bkRead]'); await a.wait_for_selector('.dlg-f'); check('18 anos' in await a.inner_text('.dlg'), 'aviso antes de obra para maiores'); await a.keyboard.press('Escape')
    await a.set_viewport_size({'width': 360, 'height': 740})
    for k in ('discover', 'books', 'studio', 'worlds'):
      await a.evaluate("document.querySelectorAll('.ov').forEach(x=>x.remove())"); await a.evaluate(f"envGo('{k}'),0"); await a.wait_for_timeout(700); w = await a.evaluate("[$('.home').scrollWidth,innerWidth]"); check(w[0] <= w[1], f'{k} cabe em 360 px ({w})')
    c.no_errors()

async def t_leitor(b):
  async with Ctx(b) as c:
    m = await c.user('marina'); await new_project(m, 'book', 'Marés'); fr = 'O farol apagou antes da maré. Ninguém viu quem subiu a escada. '
    await m.evaluate("""async f=>{const p=P();p.pub={st:'andamento',age:'L',tags:[]};const h='<p>'+Array(14).fill(f.repeat(4)).join('</p><p>')+'</p>';$('#page').innerHTML=h;markDirty();await flushChapter();await ACT.chAdd();$('#page').innerHTML='<p>Segundo capítulo.</p>';markDirty();await flushChapter();flushWrites();await publishProject()}""", fr); await m.wait_for_timeout(700)
    a = await c.user('pedro'); await a.evaluate("S.prefs.rd={md:'rolo'};savePrefs()"); await a.evaluate("envGo('books'),0"); await a.click('#exList .book'); await a.click('[data-act=bkRead]'); await a.wait_for_selector('#rdBody p:nth-child(9)'); await a.wait_for_timeout(500)
    check(await a.locator('#rxS .rx-ol button').count() == 2 and 'Seguir' in await a.inner_text('.rx-au'), 'sumário com capítulos, obra e autor'); await a.click('#rxTb'); check(not await a.evaluate("$('#rx').classList.contains('rx-toc')"), 'sumário recolhe'); await a.click('#rxTb')
    await a.click('#rxAa'); await a.click('[data-act=rxOpt][data-v=perg]'); fs = await a.evaluate("parseInt($('#rdPaper').style.getPropertyValue('--fs'))"); await a.click('[data-k=fs][data-d="1"]'); await a.click('[data-k=lh][data-d="1"]')
    st = await a.evaluate("[$('#rx').dataset.bg,parseInt($('#rdPaper').style.getPropertyValue('--fs')),rxCfg().lh>0]"); check(st == ['perg', fs + 1, True], f'pergaminho, letra e espaço mudam ({st})'); await a.keyboard.press('Escape')
    await a.evaluate("rxGo({f:.6})"); await a.wait_for_timeout(300); await a.click('#rxMk'); check(await a.locator('.rx-mk li').count() == 1, 'marcador criado')
    await a.evaluate("()=>{const t=$('#rdBody p:nth-child(9)').firstChild,q='Ninguém viu',i=t.data.indexOf(q,70),r=document.createRange();r.setStart(t,i);r.setEnd(t,i+q.length);const s=getSelection();s.removeAllRanges();s.addRange(r)}"); await a.wait_for_selector('#rxSel'); await a.click('[data-act=rxSelC]'); await a.fill('#rxX', '<b>Quem</b> foi?'); await a.click('#rxF [type=submit]'); await a.wait_for_selector('#rxC .cms li')
    h = await a.evaluate("(()=>{const m=$('#rdBody mark.rxq');return [m&&m.textContent,m&&[...$('#rdBody').children].indexOf(m.closest('p')),$('#rxC .cms li b+*')?1:0,$$('#rxC .cms li p b').length]})()"); check(h[0] == 'Ninguém viu' and h[1] == 8, f'comentário preso ao trecho certo, mesmo com texto repetido ({h})'); check('<b>Quem</b>' in await a.inner_text('#rxC .cms'), 'comentário de trecho vira texto, nunca código')
    await a.fill('#rxX', 'Capítulo forte.'); await a.click('#rxF [type=submit]'); await a.wait_for_timeout(400); check('2 comentários' in await a.inner_text('#rxC h2'), 'comentário geral do capítulo')
    await a.click('[data-act=envBack]'); await a.wait_for_selector('.bk'); check('no capítulo 1' in await a.inner_text('#bkCm') and 'Continuar' in await a.inner_text('[data-act=bkRead]'), 'página do livro mostra de qual capítulo é o comentário'); await a.wait_for_timeout(600)
    await a.reload(wait_until='domcontentloaded'); await a.wait_for_selector('.dash', timeout=20000); await a.evaluate("envGo('library'),0"); await a.click('#lbRead .rdrow .rd-go'); await a.wait_for_selector('#rdBody mark.rxq'); await a.wait_for_timeout(500)
    f = await a.evaluate("[rxFrac(),$('#rx').dataset.bg,$$('.rx-mk li').length]"); check(.5 < f[0] < .7 and f[1] == 'perg' and f[2] == 1, f'volta no mesmo ponto, com aparência e marcador ({f})')
    await a.click('[data-act=rxMore]'); await a.click('.ik-pop .ik-it:has-text("favoritos")'); await a.click('#rdNext'); await a.wait_for_timeout(400); check(await a.evaluate("$('#rxC .cms')===null && $('#rdNext').hidden") and await a.locator('#rxEnd .stars.edt').count() == 1, 'último capítulo pede a nota; comentários são de cada capítulo')
    await a.evaluate("envGo('library'),0"); await a.click('[data-f=fv]'); check(await a.locator('#lbRead .rdrow').count() == 1, 'favoritos na biblioteca'); await a.click('[data-f=h]'); check(await a.locator('.rx-hi button').count() == 2, 'histórico com os dois capítulos')
    await m.evaluate("S._pubsAt=0;renderReader(S.uid,P().id,0),0"); await m.wait_for_selector('#rdBody mark.rxq'); await m.click('#rxCb'); await m.click('#rxC li:has-text("Quem") [data-act=cmMenu]'); await m.click('.ik-pop .ik-it:has-text("Esconder")'); await m.wait_for_timeout(500); check(await m.locator('#rdBody mark.rxq').count() == 0, 'autora esconde o comentário e o destaque some')
    await a.set_viewport_size({'width': 360, 'height': 740}); await a.click('.rx-hi button'); await a.wait_for_selector('#rdBody p'); await a.wait_for_timeout(400); check(await a.evaluate("$('#rdScroll').scrollWidth<=innerWidth&&document.documentElement.scrollWidth<=innerWidth&&!$('#rx').classList.contains('rx-toc')"), 'leitor cabe em 360 px com sumário fechado')
    c.no_errors()

async def t_estudio(b):
  async with Ctx(b) as c:
    pg = await c.user('estudio'); await new_project(pg, 'book', 'Painéis'); ST = "$('#stSave').innerText.trim()"
    await type_in(pg, 'Elara Vance chegou à Vila do Sal.', 100); check(await pg.evaluate(ST) == 'Salvando…', 'digitando: Salvando')
    await pg.wait_for_function(ST + "==='Salvo'", timeout=15000); check(True, 'parado: Salvo')
    await pg.evaluate("window.MOCK_SLOW=5000;window.INK_ACK=300;0"); await type_in(pg, ' De noite.', 1700); await pg.evaluate('flushWrites()'); await pg.wait_for_timeout(1500); s = await pg.evaluate(f"[{ST},INK.sync.n]"); check(s[0] == 'Sincronizando…' and s[1] > 0, f'servidor lento não vira Salvo ({s})')
    await pg.evaluate("window.MOCK_SLOW=0;0"); await pg.wait_for_function(ST + "==='Salvo'", timeout=20000); check(True, 'confirmado pelo servidor: Salvo')
    await pg.evaluate("window.MOCK_FAIL='c_';0"); await type_in(pg, ' Falha.', 1700); await pg.evaluate('flushWrites()'); await pg.wait_for_function(ST + ".startsWith('Erro')", timeout=9000); await pg.evaluate("window.MOCK_FAIL='';0"); await pg.click('[data-act=saveRetry]'); await pg.wait_for_function(ST + "==='Salvo'", timeout=15000); check('Falha.' in await pg.evaluate("_offGet('c_'+S.cid).then(d=>d.html)"), 'erro aparece e Tentar de novo grava')
    await pg.click('#ebL'); check(await pg.evaluate("$('#side').offsetWidth<5"), 'estrutura recolhe'); await pg.click('#ebL')
    await pg.click('#ebR'); await pg.wait_for_selector('#hxL'); n0 = await pg.evaluate("P().codex.length")
    await pg.click('[data-act=hxNew]'); await pg.fill('#eName', 'Elara Vance'); await pg.fill('#eDesc', 'Voltou do mar.'); await pg.click('.dlg-f .btn.primary'); await pg.wait_for_selector('.hx-h h3'); check(await pg.evaluate("S.view==='write'&&!!$('#page')&&P().codex.length") == n0 + 1, 'ficha criada sem sair do editor')
    await pg.click('.hx-m button:has-text("Personalidade")'); await pg.fill('.hx-ed textarea', 'Teimosa'); await pg.click('.hx-ed [type=submit]'); check(await pg.evaluate("P().codex.find(e=>e.name==='Elara Vance').attrs.find(a=>a[0]==='Personalidade')[1]") == 'Teimosa', 'campo gravado na própria ficha do compêndio')
    await pg.evaluate("""()=>{const e=(cat,name,attrs)=>P().codex.push({id:uid(),cat,name,img:null,tags:'',attrs,desc:''});e('Local','Vila do Sal',[]);e('Linha do tempo','Chegada',[['Data/Época','Ano 322'],['Envolvidos','Elara Vance']]);e('Linha do tempo','Naufrágio',[['Data/Época','Ano 312'],['Envolvidos','Elara Vance']]);e('Personagem','Bento',[]);hxCtx()}""")
    check('Naufrágio' in (await pg.inner_text('#ntCtx')).split('Acontecimentos')[1].split('Chegada')[0], 'participação nos acontecimentos em ordem de data'); await pg.click('[data-act=hxBack]')
    t = await pg.inner_text('#hxL'); check(t.index('Neste capítulo') < t.index('Elara') < t.index('Outros') < t.index('Bento'), 'quem está no capítulo vem primeiro'); await pg.click('[data-act=hxK][data-k=t]'); check((await pg.inner_text('.hx-tl')).index('Naufrágio') < (await pg.inner_text('.hx-tl')).index('Chegada'), 'cronologia em ordem')
    await pg.click('[data-nt=notes]'); await pg.fill('#hxNF textarea', 'Rever <i>marés</i>'); await pg.click('#hxNF button'); check('<i>marés</i>' in await pg.inner_text('.hx-nl') and await pg.evaluate("P().codex.some(e=>e.cat==='Nota')"), 'anotação do projeto vira ficha Nota')
    await pg.click('[data-nt=refs]'); check('Vila do Sal' in await pg.inner_text('#ntRefs'), 'referências citadas no capítulo'); await pg.click('[data-nt=ctx]'); await pg.click('[data-act=hxK][data-k=p]'); await pg.click('.hx-r:has-text("Bento")'); await pg.click('[data-act=hxMen]'); check(await pg.locator('#page .mention:has-text("Bento")').count() == 1, 'mencionar pelo painel')
    x = await pg.inner_text('#cnt'); check(all(w in x for w in ('palavras', 'caracteres', 'pág', 'leitura')), f'estatísticas ({x})')
    await pg.click('#edBar [data-act=focusMode]'); check(await pg.evaluate("!$('#edBar').offsetHeight&&!$('#notes').offsetWidth&&!!$('#stFoc').innerText"), 'foco esconde painéis e mantém o estado'); await pg.click('#focX')
    for w in (1100, 360):
      await pg.set_viewport_size({'width': w, 'height': 760}); await pg.wait_for_timeout(300); r = await pg.evaluate("[$('#edBar').scrollWidth,$('#edBar').clientWidth]"); check(r[0] <= r[1] + 1, f'barra cabe em {w} px ({r})')
    c.no_errors()

async def t_mundos(b):
  async with Ctx(b) as c:
    m = await c.user('marina'); await new_project(m, 'book', 'Livro Um'); await m.evaluate("()=>{P().codex.push({id:'e1',cat:'Personagem',name:'Elara',img:null,tags:'',attrs:[],desc:'Mora em Porto Alto.'},{id:'n1',cat:'Nota',name:'nota',img:null,tags:'Ideia',attrs:[],desc:'nota'});insertHTML('<p><span class=mention data-ref=cx:e1 contenteditable=false>Elara</span> chegou.</p>');saveProject.flush()}"); await m.wait_for_timeout(500)
    await m.evaluate("envGo('worlds'),0"); await m.click('[data-act=wFrom]'); await m.click('.dlg-f .btn.primary'); await m.wait_for_selector('.wv')
    st = await m.evaluate("[S.W.codex.length,S.projects[0].codex.map(e=>e.cat).join(),S.projects[0].world===S.W.id,S.projects.some(p=>p.type==='world')]"); check(st == [1, 'Nota', True, False], f'fichas viram universo sem cópia; anotação fica no livro ({st})')
    kinds = await m.evaluate("[...$$('.wv-n button span')].map(x=>x.textContent)"); check(all(k in kinds for k in ('Raças', 'Espécies', 'Reinos', 'Cidades', 'Organizações', 'Religiões', 'Sistemas de magia', 'Tecnologias', 'Personagens', 'Criaturas', 'História do mundo', 'Acontecimentos históricos', 'Mapas')), 'os 13 tipos do mundo')
    await m.click('[data-act=wAdd]'); await m.fill('#wN', 'Porto Alto'); await m.select_option('#wC', 'Cidade'); await m.click('#wRa'); await m.fill('[data-rk]', 'Origem'); await m.click('.dlg-f .btn.primary'); await m.wait_for_selector('.wv-t'); check('Elara' in await m.inner_text('.wv-e') and 'Origem' in await m.inner_text('.wv-e'), 'ligação aparece na ficha'); await m.click('.wv-rl .hx-r'); check('Porto Alto' in await m.inner_text('.wv-rl'), 'e também do outro lado')
    await m.evaluate("()=>{S.W.codex.push({id:'s1',cat:'Personagem',name:'Traidor',img:null,tags:'',attrs:[],desc:'Mata <img src=x onerror=alert(1)>',priv:1});S.W.codex.find(e=>e.id==='e1').desc+=' <b>x</b>';wSave(S.W);wGo('e1')}"); check('<b>x</b>' in await m.inner_text('.wv-e'), 'descrição é texto, nunca código')
    wid = await m.evaluate('S.W.id');
    await new_project(m, 'rpg', 'Campanha Um'); await m.evaluate(f"()=>{{P().world='{wid}';saveProject.flush()}}"); await m.click('#tabs [data-v=codex]'); await m.wait_for_selector('#cxW'); check('Porto Alto' in await m.inner_text('#view') and await m.evaluate('P().codex.length') == 0, 'campanha usa o mesmo universo, sem copiar'); await m.click('.cx:has-text("Porto Alto")'); await m.fill('#wD', 'Editada pela campanha'); await m.click('.dlg-f .btn.primary'); await m.wait_for_timeout(300)
    await m.evaluate('flushWrites()'); await m.wait_for_timeout(900); await m.reload(wait_until='domcontentloaded'); await m.wait_for_selector('.dash', timeout=20000); check(await m.evaluate("S.worlds[0].codex.find(e=>e.name==='Porto Alto').desc") == 'Editada pela campanha', 'edição feita na campanha grava no universo')
    await m.evaluate("openProject(S.projects.find(p=>p.title==='Livro Um').id),0"); await m.wait_for_selector('#page .mention'); await m.click('#page .mention'); await m.wait_for_selector('#mcard'); check('Elara' in await m.inner_text('#mcard') and 'excluída' not in await m.inner_text('#mcard'), 'menções antigas continuam valendo'); await m.keyboard.press('Escape')
    await m.evaluate("worldOpen(S.worlds[0].id),0"); await m.wait_for_selector('.wv'); await m.evaluate("()=>{wPublish(S.W)}"); await m.click('.dlg-f .btn.primary'); await m.wait_for_timeout(700); raw = await m.evaluate(f"localStorage['mockfs:pubs/u_marina/books/{wid}']"); check('Traidor' not in raw and 'Porto Alto' in raw, 'universo público sai sem os segredos')
    await m.evaluate("()=>{ACT.wShare()}"); await m.click('.dlg-f .btn.primary'); await m.wait_for_selector('[data-cpy]'); links = await m.evaluate("[...$$('[data-cpy]')].map(b=>b.dataset.cpy)"); await m.keyboard.press('Escape')
    a = await c.user('leitor'); await a.evaluate(f"colJoin('{links[1].split('=')[-1]}'),0"); await a.click('.dlg-f .btn.primary'); await a.wait_for_selector('.wv'); check(await a.locator('[data-act=wAdd]').count() == 0 and not await a.evaluate('wCan(S.W)') and 'Livro Um' not in await a.inner_text('.wv'), 'leitor do universo só consulta e não vê os livros')
    ro = await a.evaluate(f"S.db.doc('collab/{wid}/k/p_{wid}').set({{x:1}}).then(()=>'gravou',()=>'negado')"); check(ro == 'negado', 'regra impede leitor de gravar')
    z = await c.user('curioso'); await z.evaluate("worldPub('u_marina','%s'),0" % wid); await z.wait_for_selector('.wv'); check('Porto Alto' in await z.inner_text('.wv') and 'Traidor' not in await z.content() and await z.locator('[data-act=wAdd]').count() == 0, 'qualquer pessoa vê a versão pública')
    c.no_errors()

async def t_comunidade(b):
  async with Ctx(b) as c:
    m = await c.user('marina'); await new_project(m, 'book', 'Marés'); await type_in(m, 'Era uma vez.', 1500); await m.evaluate("()=>{P().pub={st:'completa',age:'L',tags:[]};return publishProject()}"); await m.wait_for_timeout(500)
    a = await c.user('pedro'); await a.evaluate("renderProfile('u_marina'),0"); await a.wait_for_selector('.pf'); check('Ponto final' in await a.inner_text('#pfAch') and await a.locator('.shelf .book').count() == 1, 'perfil com conquistas reais e obras')
    await a.click('.pf-a [data-act=follow]'); await a.wait_for_timeout(400); check('1 seguidor' in await a.inner_text('.pf-n'), 'seguir conta como seguidor'); await m.evaluate("async()=>{S._pubsAt=0;await loadPubs()}"); check(await m.evaluate("folN(S.uid)===1&&socNews().some(n=>/seguir/.test(n.x))"), 'autora recebe a notificação')
    await a.evaluate("async()=>{await loadPubs();S.env='books';renderBook(S.pubs[0])}"); await a.click('[data-act=lsAdd]'); await a.click('.dlg-f .btn >> nth=0'); await a.fill('#lfN', 'Chuva <i>'); await a.click('.dlg-f .btn.primary'); await a.wait_for_timeout(500); await m.evaluate("async()=>{S._pubsAt=0;await loadPubs();await renderProfile('u_pedro')}"); await m.click('.lsc'); await m.wait_for_selector('.ls-h'); check('Chuva <i>' in await m.inner_text('.ls-h') and await m.locator('.shelf .book').count() == 1, 'lista pública aberta por outra pessoa')
    await a.evaluate("renderProfile(S.uid),0"); await a.click('.lsc'); await a.click('[data-act=lsEdit]'); await a.click('.toggle:has(#lfP)'); await a.click('.dlg-f .btn.primary'); await a.wait_for_timeout(400); check(await a.evaluate("Object.values(JSON.parse(localStorage['mockfs:pubs/u_pedro']).ls).filter(Boolean).length") == 0, 'lista particular sai do registro público')
    await a.evaluate("ACT.profEdit(),0"); await a.fill('#peB', 'Leio de tudo'); await a.click('.toggle:has(#peF)'); await a.click('.dlg-f .btn.primary'); await a.wait_for_timeout(500); d = await a.evaluate("(d=>[d.about.bio,Object.values(d.fo||{}).filter(Boolean).length])(JSON.parse(localStorage['mockfs:pubs/u_pedro']))"); check(d == ['Leio de tudo', 0], f'perfil editado; esconder quem sigo tira do público ({d})')
    await a.evaluate("async()=>{await envGo('community')}"); await a.wait_for_selector('#cmGr'); await a.click('[data-act=grpNew]'); await a.fill('#gfN', 'Clube da Maré'); await a.click('.dlg-f .btn.primary'); await a.wait_for_selector('.gr-2'); gid = await a.evaluate('S.GR'); await a.click('[data-act=grpNow]'); await a.click('.cklist label'); await a.fill('#gnX', 'até o cap. 1'); await a.click('.dlg-f .btn.primary'); await a.wait_for_selector('.gr-2 .rdrow')
    await m.evaluate(f"groupOpen('{gid}'),0"); await m.click('[data-act=grpJoin]'); await m.wait_for_selector('[data-act=grpLeave]'); check('2 pessoas' in await m.inner_text('.env-group') and 'Marés' in await m.inner_text('.gr-2'), 'entrar no clube e ver a leitura')
    r = await m.evaluate(f"Promise.all([S.db.doc('groups/{gid}').update({{name:'Meu'}}),S.db.doc('groups/{gid}').update({{members:{{u_pedro:'m'}}}}),S.db.doc('pubs/u_pedro').update({{about:{{name:'x'}}}})].map(p=>p.then(()=>'gravou',()=>'negado')))"); check(r == ['negado'] * 3, f'regras: participante não muda o grupo nem o perfil de outra pessoa ({r})')
    await a.evaluate(f"groupOpen('{gid}'),0"); await a.click('[data-act=grpKick]'); await a.click('.dlg-f .btn.primary'); await a.wait_for_timeout(500); check(await m.evaluate(f"S.db.doc('groups/{gid}').update({{members:{{u_marina:'m'}},names:{{u_marina:'m'}}}}).then(()=>'gravou',()=>'negado')") == 'negado', 'quem foi removido não volta')
    z = await c.page('link', url='index.html?perfil=u_marina'); await z.wait_for_selector('#inkLogin', timeout=20000); await z.fill('#ilE', 'nova@teste.com'); await z.fill('#ilP', 'segredo1'); await z.click('#ilUp'); await z.wait_for_selector('.pf', timeout=20000); check('marina' in await z.inner_text('.pf'), 'link de perfil abre depois de entrar')
    c.no_errors()

async def t_campanhas(b):
  async with Ctx(b) as c:
    m = await c.user('mestra'); await m.evaluate("()=>{const w=wNew('Mar de Bronze');w.codex.push({id:'b1',cat:'Criatura',name:'Serpe',img:null,tags:'',attrs:[],desc:'Vive na torre.',priv:1});wSave(w);envGo('rpg')}"); await m.wait_for_selector('.rp-t'); await m.click('.rp-top [data-act=campNew]')
    await m.fill('#cfN', 'A Torre'); await m.fill('#cfD', 'Investigue.'); await m.select_option('#cfW', label='Mar de Bronze'); await m.select_option('#cfT', 'horror'); await m.fill('#cfH', 'Sem <b>gore</b>'); await m.fill('#cfM', '3'); await m.click('label:has(input[value=public])'); await m.click('.dlg-f .btn.primary'); await m.wait_for_selector('.tpltabs', timeout=15000); await m.wait_for_timeout(1200)
    g = await m.evaluate("[T.game.access,T.game.maxPlayers,T.game.sys,T.game.world,!!T.game.code,S.projects.find(p=>p.id===T.gid).world===S.worlds[0].id]"); check(g == ['public', 3, 'Horror investigativo', 'Mar de Bronze', True, True], f'campanha criada com tudo que foi escolhido ({g})')
    await m.evaluate("wDrawer(wTable()),0"); await m.click('#wDrL .hx-r'); await m.click('#wDrN'); await m.wait_for_timeout(500); check(await m.evaluate("T.game.chars.some(x=>x.name==='Serpe')"), 'criatura do universo vai para a mesa'); await m.click('#wDrX')
    a = await c.user('pedro'); await a.evaluate("envGo('rpg'),0"); await a.wait_for_selector('.ms'); check('Mar de Bronze' in await a.inner_text('.ms') and '0/3' in await a.inner_text('.ms'), 'Explorar mostra sistema, universo e vagas'); await a.fill('#rpQ', 'xyz'); await a.wait_for_timeout(500); check(await a.locator('.ms').count() == 0, 'busca filtra'); await a.fill('#rpQ', 'bronze'); await a.wait_for_selector('.ms'); await a.click('.ms'); await a.wait_for_selector('#tLobby .lb-i'); await a.click('.lb-i summary'); check('<b>gore</b>' in await a.inner_text('.lb-i') and 'Vive na torre' not in await a.content(), 'entrada mostra regras da casa e nada do universo secreto')
    await m.evaluate("envGo('rpg'),0"); await m.wait_for_selector('.cp'); await m.click('[data-act=campMenu]'); await m.click('.ik-pop .ik-it:has-text("Configurar")'); await m.fill('#cfN', 'A Torre Muda'); await m.click('label:has(input[value=private])'); await m.click('.dlg-f .btn.primary'); await m.wait_for_selector('.cp:has-text("A Torre Muda")'); await m.wait_for_timeout(300); x = await m.inner_text('.cp'); check('Com aprovação' in x, f'configurar muda nome e visibilidade ({x[:200]!r})')
    await m.click('.rp-t [data-t=ch]'); await m.wait_for_selector('.chr'); check('Serpe' in await m.inner_text('#rpB'), 'personagens separados por campanha')
    c.no_errors()

async def t_visual(b):
  async with Ctx(b) as c:
    pg = await c.user('visual'); await new_project(pg, 'book', 'Primeiro'); await type_in(pg, 'O sino tocou.', 3000)
    check(await pg.evaluate('tb.scrollWidth<=tb.clientWidth+1'), 'barra do editor cabe em 1360 px')
    await pg.click('[data-act=focusMode]'); h = await pg.evaluate("[$('.ed').clientHeight,innerHeight,getComputedStyle(tb).display]"); check(h[0] > h[1] * .9 and h[2] == 'none', 'modo foco usa a tela inteira')
    await pg.keyboard.press('Escape'); check(not await pg.evaluate("document.body.classList.contains('focus')"), 'Esc sai do foco')
    await pg.evaluate('ACT.home(),0'); await pg.wait_for_selector('.cont'); check('O sino tocou' in await pg.inner_text('.cont'), 'Continuar mostra o último trecho')
    await pg.click('.cont .btn'); await pg.wait_for_selector('#page'); await pg.wait_for_timeout(700); tx = await pg.inner_text('#page'); check('sino tocou' in tx, 'Continuar abre o capítulo (' + repr(tx[:60]) + ')'); await pg.evaluate('ACT.home(),0'); await pg.wait_for_selector('.cont')
    await new_project(pg, 'rpg', 'Mesa'); await pg.evaluate('ACT.home(),0'); await pg.wait_for_selector('[data-act=hType]'); await pg.click('[data-act=hType][data-k=rpg]'); check(await pg.locator('.shelf .book').count() == 1, 'filtro Livros / RPG')
    await pg.click('.shelf .book'); await pg.wait_for_selector('#page'); await open_table(pg)
    await pg.click('.mtg [data-g=Mundo]'); check(await pg.evaluate('T.mtab') == 'maps', 'grupo Mundo abre Mapas'); await pg.click('.mtg [data-g=Campanha]'); await pg.click('.mtg [data-g=Fichas]')
    await pg.click('.tf-sum'); await pg.fill('.tf-ed [data-k=label]', 'Ofício'); await pg.wait_for_timeout(900); check(await pg.evaluate("T.game.template.sections[0].fields[0].label") == 'Ofício', 'campo da ficha abre ao toque e salva')
    await pg.set_viewport_size({'width': 360, 'height': 740}); await pg.wait_for_timeout(400)
    check(await pg.evaluate("[...document.querySelectorAll('.tbl-h .btn')].filter(b=>b.offsetWidth).every(b=>b.getBoundingClientRect().right<=innerWidth)"), 'topo da mesa cabe em 360 px')
    await pg.click('[data-act=tMore]'); await pg.wait_for_timeout(300); await pg.click('text=Ver como jogador'); await pg.wait_for_timeout(500); check(await pg.evaluate('T.mode') == 'player', 'menu ⋯ troca para jogador')
    c.no_errors()

async def t_livro_mesa(b):
  async with Ctx(b) as c:
    m = await c.user('ponte'); await new_project(m, 'book', 'O Sal'); await m.evaluate("()=>{const e=(id,cat,name,x)=>P().codex.push({id,cat,name,img:null,tags:'',attrs:[],desc:'Sobre '+name,...x});e('e1','Personagem','Elara');e('e2','Raça','Filhos do sal');e('e3','Criatura','Serpe');e('e4','Sistema de magia','Marés');e('e5','Reino','Costa');e('e6','Personagem','Traidor',{priv:1});saveProject.flush()}"); await m.wait_for_timeout(500)
    check(await m.evaluate("!!lazyOk.rpg") is False and await m.evaluate("!document.querySelector('script[src*=\"09-combate\"]')"), 'escrever um livro não carrega as ferramentas da mesa')
    await m.evaluate("ACT.campFrom(fakeEl({})),0"); await m.click('.dlg-f .btn.primary:has-text("Continuar")'); await m.wait_for_selector('#cfN'); await m.wait_for_selector('#cfG [data-wg]')
    ks = await m.evaluate("[...$$('#cfG [data-wg]')].map(i=>i.dataset.wg).join()"); check(ks == 'race,npc,foe,magic', f'a criação oferece o que o universo tem ({ks})')
    await m.fill('#cfN', 'Marés Altas'); await m.click('.dlg-f .btn.primary'); await m.wait_for_function("S.projects.some(p=>p.title==='Marés Altas')", timeout=20000); await m.wait_for_timeout(2500)
    if not await m.evaluate("!!T.gid"): await m.evaluate("openTable(S.projects.find(p=>p.title==='Marés Altas').id,{from:S.projects.find(p=>p.title==='Marés Altas').id}),0"); await m.wait_for_function("T.game&&T.game.template", timeout=15000); await m.wait_for_timeout(800)
    st = await m.evaluate("[(T.game.chars||[]).filter(x=>x.wid).map(x=>x.name).sort().join(),(T.game.skills||[]).some(x=>x.name==='Marés'),JSON.stringify(T.game.template).includes('Filhos do sal'),JSON.stringify(T.game).includes('Traidor')]")
    check(st == ['Elara,Serpe', True, True, False], f'raças, NPCs, criaturas e magia chegam à mesa; segredos não ({st})')
    w = await m.evaluate("[S.projects.find(p=>p.title==='O Sal').world,S.projects.find(p=>p.title==='Marés Altas').world,S.projects.find(p=>p.title==='Marés Altas').codex.length]"); check(w[0] and w[0] == w[1] and w[2] == 0, 'livro e campanha apontam para o mesmo universo, sem cópia de fichas')
    n = await m.evaluate("wgBuild(S.worlds[0],['race','npc','foe','magic'],T.game).then(o=>o.n)"); check(n == 0, 'levar de novo não duplica')
    await m.evaluate("S._mrt=T.mtab;T.mtab='rules';renderTab()"); await m.wait_for_timeout(300); a = await m.evaluate("[...$$('#tMain .tpad>.card')].filter(x=>x.offsetWidth).map(x=>(x.querySelector('h3')||{}).textContent||'').join('|')"); check('Backup' not in a, 'regras sem misturar outras seções')
    await m.evaluate("T.mtab='camp';renderTab()"); await m.wait_for_timeout(300); check('Backup da campanha' in await m.inner_text('#tMain'), 'aba Campanha continua com o backup'); await m.evaluate("T.mtab='mods';renderTab()"); await m.wait_for_timeout(300); check('Mecânicas da mesa' in await m.inner_text('#tMain'), 'aba Mecânicas continua')
    c.no_errors()

async def t_dois_aparelhos(b):
  async with Ctx(b) as c:
    a = await c.user('dupla'); await new_project(a, 'book', 'Dois'); await type_in(a, 'Base comum.', 2500); await a.evaluate('flushWrites()'); await a.wait_for_timeout(700); cid, pid = await a.evaluate('[S.cid,P().id]')
    z = await c.user('dupla'); await z.evaluate(f"openProject('{pid}'),0"); await z.wait_for_selector('#page[contenteditable=true]'); await z.wait_for_timeout(600)
    await type_in(z, ' Escrito no celular.', 1800); await z.evaluate('flushWrites()'); await z.wait_for_timeout(800)
    await a.evaluate("()=>{for(const k in SY.at)SY.at[k]=0}"); await type_in(a, ' Escrito no notebook.', 2500); await a.evaluate('flushWrites()'); await a.wait_for_timeout(1500)
    dr = await a.evaluate("P().drafts.map(id=>P().chapters.find(c=>c.id===id)).map(c=>[c.title,c.id])"); check(len(dr) == 1 and 'outro aparelho' in dr[0][0], f'conflito vira rascunho ({dr})')
    t = await a.evaluate(f"Promise.all([_offGet('c_{cid}'),_offGet('c_{dr[0][1]}')]).then(x=>x.map(d=>d.html))"); check('notebook' in t[0] and 'celular' in t[1], 'as duas versões estão guardadas')
    r = await a.evaluate("merge3({a:1,L:[{id:1,t:'x'},{id:2,t:'y'}]},{a:2,L:[{id:1,t:'novo'},{id:2,t:'y'},{id:3,t:'z'}]},{a:1,b:5,L:[{id:1,t:'x'}]})"); check(r == {'a': 2, 'b': 5, 'L': [{'id': 1, 't': 'novo'}, {'id': 3, 't': 'z'}]}, f'junção mantém o que cada um mudou ({r})')
    await z.close(); await a.evaluate(f"openChapter('{cid}'),0"); await a.wait_for_timeout(700)
    await a.evaluate("window.MOCK_FAIL='c_'"); await type_in(a, ' Frase que não foi salva.', 1600); has = await a.evaluate("rcAll().length"); check(has == 1, 'cópia do texto fica no aparelho enquanto não salva')
    await a.reload(wait_until='domcontentloaded'); await a.wait_for_selector('.home', timeout=20000); await a.wait_for_selector('#rcHome', timeout=10000); await a.click('#rcHome .btn'); await a.wait_for_selector('#rcY'); await a.click('#rcY'); await a.wait_for_timeout(1800)
    check('não foi salva' in await a.inner_text('#page') and await a.locator('#rcBar').count() == 0, 'texto recuperado depois de fechar'); await a.evaluate('flushWrites()'); await a.wait_for_timeout(2500); check('não foi salva' in await a.evaluate(f"_offGet('c_{cid}').then(d=>d.html)") and await a.evaluate('rcAll().length') == 0, 'e salvo na nuvem; a cópia local some')
    ls = await a.evaluate("Promise.all(['invites','cinv'].map(k=>S.db.collection(k).get().then(()=>'listou',()=>'negado')))"); check(ls == ['negado', 'negado'], f'ninguém lista convites ({ls})')
    c.no_errors()

async def t_acesso(b):
  async with Ctx(b) as c:
    m = await c.user('teclado', vp={'width': 375, 'height': 740}); await new_project(m, 'book', 'Toque'); await type_in(m, 'Olá.', 1500)
    bx = await m.evaluate("(()=>{const r=tb.getBoundingClientRect();return[r.top>innerHeight*.6,document.documentElement.scrollWidth<=innerWidth]})()"); check(bx == [True, True], f'ferramentas do texto ficam embaixo no celular ({bx})')
    await m.evaluate('ACT.home(),0'); await m.wait_for_selector('.fab'); await m.click('.fab'); await m.wait_for_timeout(300); check('Novo universo' in await m.inner_text('body'), 'botão + abre o que dá para criar'); await m.keyboard.press('Escape'); await m.wait_for_timeout(200)
    await m.evaluate("()=>{const x=$('.fab');x.focus();modal({title:'Teste',body:'<input id=q1>',actions:[{label:'Fechar'}]})}"); await m.wait_for_timeout(200)
    for _ in range(6): await m.keyboard.press('Tab')
    check(await m.evaluate("!!document.activeElement.closest('[aria-modal=true]')"), 'o foco não sai da janela'); await m.keyboard.press('Escape'); await m.wait_for_timeout(300); check(await m.evaluate("document.activeElement.classList.contains('fab')"), 'e volta para onde estava')
    await m.evaluate("()=>{$('.book[data-act=open],.cont [data-act],[role=button][data-act=open]').focus()}"); await m.keyboard.press('Enter'); await m.wait_for_selector('#page', timeout=15000); check(True, 'Enter abre um livro')
    un = await m.evaluate("[...document.querySelectorAll('button')].filter(b=>b.offsetWidth&&!(b.innerText.trim()||b.getAttribute('aria-label')||b.title)).map(b=>b.outerHTML.slice(0,80))"); check(not un, f'todo botão tem nome ({un[:3]})')
    c.no_errors()

async def t_seriado(b):
  async with Ctx(b) as c:
    m = await c.user('serial'); await new_project(m, 'book', 'Folhetim'); await type_in(m, 'Capítulo de abertura.', 1500); c1 = await m.evaluate('S.cid')
    await m.evaluate('ACT.chAdd()'); await m.wait_for_timeout(700); await type_in(m, 'Segundo capítulo.', 1500); c2 = await m.evaluate('S.cid')
    await m.evaluate("()=>{P().pub={st:'andamento',age:'L',tags:['mar','cartas'],cw:['Violência']};P().genre='Romance';saveProject();$('#tabs [data-v=publish]').click()}"); await m.wait_for_selector('#serP'); check(await m.evaluate('S.view') == 'pub' and 'Publicar agora' in await m.inner_text('.pub-go'), 'Publicar abre direto na publicação'); await m.evaluate("P().title='Sem título';ACT.pubDo(),0"); await m.wait_for_timeout(300); check(not await m.evaluate('!!P().published'), 'sem título não publica'); await m.fill('#pvTi', 'Folhetim')
    await m.click(f'[data-sp="{c2}"]'); check('1 de 2' in await m.inner_text('#serC'), 'autor escolhe o que publicar'); await m.click('[data-act=pubDo]'); await m.wait_for_selector('.pubcard :text("Atualizar publicação")', timeout=15000)
    pid = await m.evaluate('P().id'); ks = await m.evaluate(f"Object.keys(localStorage).filter(k=>k.includes('{pid}/ch/')).length"); check(ks == 1, f'só o capítulo escolhido vai para o ar ({ks})')
    r = await m.evaluate("(()=>{const i=P().id;S.colP[i]={members:{[S.uid]:'edit'}};RENDER.pub();const o=[$('.pubcard').innerText.includes('Só o dono'),!$('[data-act=pubDo]')];delete S.colP[i];RENDER.pub();return o})()"); check(r == [True, True], 'coautor não cria uma segunda publicação')
    await m.click('.ik-sub [data-v=export]'); await m.wait_for_selector('.pub-to'); check(await m.locator('.pubcard').count() == 0 and await m.locator('.fmt').count() == 6, 'Exportar só com os arquivos'); await m.click('.pub-to .btn'); await m.wait_for_selector('#serP')
    a = await c.user('leitora'); await a.evaluate("envGo('books'),0"); await a.click('#exList .book'); await a.wait_for_selector('.toc'); check('Violência' in await a.inner_text('.bk-cw') and await a.locator('.toc li').count() == 1, 'página do livro mostra avisos e só o que saiu')
    await a.click('#serFw'); await a.wait_for_timeout(300); check('Acompanhando' in await a.inner_text('#serFw'), 'acompanhar história'); await a.click('[data-act=bkRead]'); await a.wait_for_selector('.ser-e', timeout=10000); await a.wait_for_timeout(500); await a.click('[data-act=envBack]'); await a.wait_for_timeout(400)
    w0 = await m.evaluate("(window._w=[],(f=>S.db.doc=(p)=>{const d=f(p),s=d.set;d.set=function(...x){_w.push(p);return s.apply(this,x)};return d})(S.db.doc.bind(S.db)),0)")
    await m.wait_for_timeout(1200); await m.wait_for_selector(f'[data-sp="{c2}"]'); await m.click(f'[data-sp="{c2}"]'); await m.click('[data-act=pubDo]'); await m.wait_for_timeout(2500)
    ws = await m.evaluate("_w.filter(p=>p.includes('/ch/')).map(p=>p.split('/').pop())"); check(ws == [c2], f'atualizar só grava o capítulo que mudou ({len(ws)})')
    await a.evaluate("S._pubsAt=0;envGo('library'),0"); await a.wait_for_selector('.rdrow .nw', timeout=10000); check('1 capítulo novo' in await a.inner_text('.rdrow'), 'Biblioteca avisa o capítulo novo')
    await a.evaluate("S.prefs.nSeen=0;ACT.home(),0"); await a.wait_for_selector('.bell'); await a.click('.bell'); await a.wait_for_selector('#ntf .act'); check('capítulo novo' in await a.inner_text('#ntf'), 'notificação para quem acompanha, sem seguir a autora'); await a.keyboard.press('Escape')
    await a.evaluate("envGo('library'),0"); await a.wait_for_selector('.rdrow .nw'); await a.click('.rdrow .rd-go'); await a.wait_for_selector('#rdBody p'); await a.wait_for_timeout(500); check('Segundo' in await a.inner_text('#rdBody'), 'continua direto no capítulo novo'); await a.evaluate("envGo('library'),0"); await a.wait_for_selector('.rdrow'); check(await a.locator('.rdrow .nw').count() == 0, 'depois de ler, o aviso some')
    await a.evaluate("envGo('books'),0"); await a.wait_for_selector('#exList .book'); await a.click('[data-act=exFil]')
    await a.fill('#tg_inc', 'mar'); await a.keyboard.press('Enter'); check(await a.locator('#exList .book').count() == 1 and await a.locator('#tl_inc .chip').count() == 1, 'filtro por tag'); await a.fill('#tg_inc', 'dragão'); await a.keyboard.press('Enter'); check(await a.locator('#exList .book').count() == 0, 'todas as tags precisam bater'); await a.click('#tl_inc [data-t="dragão"]')
    await a.fill('#tg_exc', 'violencia'); await a.keyboard.press('Enter'); check(await a.locator('#exList .book').count() == 0, 'excluir por aviso, com ou sem acento'); await a.click('#exFil [data-act=exClr]'); check(await a.locator('#exList .book').count() == 1 and await a.locator('.tgf .chip').count() == 0, 'limpar filtros')
    await a.evaluate("reactSet(S.pubs[0],{l:1,s:5})"); await a.evaluate("cmPost(S.pubs[0],'Quero mais')"); await a.wait_for_timeout(500)
    await m.evaluate("S._pubsAt=0;ACT.pubPanel(),0"); await m.wait_for_selector('.pp-l li'); t = await m.inner_text('.env-pubs'); check('5,0 (1)' in t and 'Quero mais' in t, 'Suas publicações mostra nota e comentário reais')
    await m.evaluate(f"()=>{{const o=S.pubs[0];delete o.lc;delete o.cw;delete o.at0;o.updatedAt=1}}"); await m.evaluate("envGo('discover'),0"); await m.wait_for_selector('#exList .book'); check(True, 'obra antiga, sem os campos novos, continua aparecendo')
    await a.set_viewport_size({'width': 360, 'height': 740}); await a.evaluate("envGo('books'),0"); await a.wait_for_selector('#exList .book'); check(await a.evaluate("$('.home').scrollWidth<=innerWidth"), 'filtros cabem em 360 px')
    c.no_errors()

async def t_inkbook(b):
  async with Ctx(b) as c:
    m = await c.user('marina'); await new_project(m, 'book', 'Marés'); fr = 'O farol apagou antes da maré. Ninguém viu quem subiu a escada. '
    await m.evaluate("""async f=>{const p=P();p.synopsis='Um farol.';p.genre='Fantasia';p.pub={st:'andamento',age:'12',tags:[]};const h='<p>'+Array(40).fill(0).map((_,i)=>i+' '+f.repeat(4)).join('</p><p>')+'</p>';$('#page').innerHTML=h;markDirty();await flushChapter();await ACT.chAdd();$('#page').innerHTML='<p>Segundo capítulo.</p>'+h;markDirty();await flushChapter();flushWrites();await publishProject()}""", fr); await m.wait_for_timeout(700)
    a = await c.user('pedro', vp={'width': 1360, 'height': 860}); await a.evaluate("envGo('books'),0"); await a.click('#exList .book'); await a.wait_for_selector('.bk-m'); t = await a.inner_text('.bk')
    check(all(x in t for x in ('Marés', 'marina', 'Um farol.', 'Fantasia', 'Em andamento', 'Classificação', 'Capítulos', 'Começar a ler', 'Ver sumário', 'Favoritar')), 'apresentação completa da obra'); await a.click('#bkFav'); check('Favorito' in await a.inner_text('#bkFav') and await a.evaluate("libList()[0].fv") == 1, 'favoritar')
    await a.click('.bk-main [data-act=bkRead]'); await a.wait_for_selector('.ib-op'); check(await a.locator('.ib-cf .cover').count() == 1, 'a capa abre o livro'); await a.wait_for_selector('.ib-op', state='detached', timeout=8000); await a.wait_for_timeout(300)
    q = "(()=>{const v=$('#ibV').getBoundingClientRect(),n=[...$$('#rdBody p')].filter(p=>[...p.getClientRects()].some(r=>r.left>=v.left-1&&r.right<=v.right+1)).map(p=>parseInt(p.textContent));return [IB.n,IB.s,n[0],n[n.length-1],$$('#ibHd b').map(b=>b.textContent).join()]})()"
    s0 = await a.evaluate(q); check(s0[0] == 2 and s0[4] == '1,2', f'duas páginas com numeração ({s0})')
    await a.keyboard.press('ArrowRight'); await a.wait_for_selector('.ib-leaf'); await a.wait_for_timeout(1000); s1 = await a.evaluate(q); check(s1[1] == 1 and s0[3] <= s1[2] <= s0[3] + 1 and await a.locator('.ib-leaf,.ib-cov').count() == 0, f'vira a página sem perder nem repetir texto ({s0} {s1})')
    z = await a.evaluate("(()=>{let ok=1;for(let i=0;i<IB.N;i++){ibTo(i);if(Math.floor(ibColOf(Math.round(rxFrac()*1000)/1000)/IB.n)!==i)ok=0}ibTo(1);return ok})()"); check(z == 1, 'posição guardada volta para a mesma página')
    await a.click('#rxMk'); await a.wait_for_timeout(200); await a.click('#ibZ'); await a.wait_for_timeout(1000); check(not await a.evaluate("$('#rxMk').classList.contains('on')"), 'marcador é da página'); await a.click('#rxTb'); await a.wait_for_timeout(500); await a.click('.rx-mk button'); await a.wait_for_timeout(500); check(await a.evaluate("$('#rxMk').classList.contains('on')"), 'marcador leva de volta à página'); await a.click('#rxTb'); await a.wait_for_timeout(500)
    await a.evaluate("()=>{ibTo(1);const v=$('#ibV').getBoundingClientRect(),p=[...$$('#rdBody p')].find(p=>{const r=p.getClientRects();return r.length===1&&r[0].left>v.left+v.width/2}),t=p.firstChild,q='Ninguém viu',i=t.data.indexOf(q,70),r=document.createRange();window._pi=[...p.parentNode.children].indexOf(p);r.setStart(t,i);r.setEnd(t,i+q.length);const s=getSelection();s.removeAllRanges();s.addRange(r)}"); await a.wait_for_selector('#rxSel'); await a.click('[data-act=rxSelC]'); await a.wait_for_timeout(500); await a.fill('#rxX', 'Quem?'); await a.click('#rxF [type=submit]'); await a.wait_for_selector('#rdBody mark.rxq')
    check(await a.evaluate("[...$('#rdBody').children].indexOf($('#rdBody mark.rxq').closest('p'))===_pi"), 'comentar trecho funciona no livro'); await a.click('#rxC .rx-ch .rx-x'); await a.wait_for_timeout(500)
    await a.evaluate("ibTo(0)"); await a.evaluate("ibTo(IB.N-1)"); await a.keyboard.press('ArrowRight'); await a.wait_for_function('RD.idx===1&&!IB.lock&&!IB.fin'); check('Segundo capítulo.' in await a.inner_text('#rdBody') and await a.evaluate('IB.s') == 0, 'depois da última página vem o próximo capítulo'); await a.keyboard.press('ArrowLeft'); await a.wait_for_function('RD.idx===0&&!IB.lock&&!IB.fin'); check(await a.evaluate('IB.s') >= await a.evaluate('IB.N') - 2, 'voltar cai no fim do capítulo anterior')
    await a.evaluate('ibTo(1)'); p1 = await a.evaluate(q)
    await a.set_viewport_size({'width': 375, 'height': 740}); await a.wait_for_timeout(700); p2 = await a.evaluate(q); check(p2[0] == 1 and p1[2] - 1 <= p2[2] <= p1[2] + 1 and await a.evaluate("document.documentElement.scrollWidth<=innerWidth"), f'no celular, uma página por vez, no mesmo ponto ({p1} {p2})')
    await a.click('#rxAa'); await a.click('[data-k=bg][data-v=claro]'); await a.click('#rxL .rx-ma summary'); await a.click('[data-k=an][data-v=nao]'); check(await a.evaluate("[rxCfg().bg,rxCfg().ft,ibStill()].join()") == 'claro,Inter,true', 'papel moderno e animação desligada'); await a.click('[data-k=md][data-v=rolo]'); await a.wait_for_timeout(400); p3 = await a.evaluate("[!$('#ib'),rxFrac(),!!$('#rdScroll>#rdPaper')]"); check(p3[0] and p3[2] and p3[1] > .02, f'troca para rolagem no mesmo ponto ({p3})'); await a.click('[data-k=md][data-v=livro]'); await a.wait_for_timeout(400); check(await a.evaluate("!!$('#ib #rdPaper')"), 'e volta para o livro'); await a.keyboard.press('Escape')
    s = await a.evaluate('IB.s'); await a.click('#ibZ'); await a.wait_for_timeout(200); check(await a.evaluate('IB.s') == s + 1 and await a.locator('.ib-leaf').count() == 0, 'sem animação, a página troca na hora')
    await a.click('[data-act=envBack]'); await a.wait_for_selector('.bk-pg'); check('Continuar leitura' in await a.inner_text('.bk-main'), 'apresentação passa a oferecer Continuar leitura'); check(await a.evaluate("$('.home').scrollWidth<=innerWidth"), 'apresentação cabe no celular')
    c.no_errors()

async def t_folha(b):
  async with Ctx(b) as c:
    m = await c.user('marina'); await new_project(m, 'book', 'Folhas'); fr = 'A folha vira devagar e o texto segue inteiro. '
    await m.evaluate("""async f=>{const p=P();p.pub={st:'andamento',age:'L',tags:[]};const h=k=>'<p>'+Array(36).fill(0).map((_,i)=>k+i+' '+f.repeat(5)).join('</p><p>')+'</p>';$('#page').innerHTML=h('a');markDirty();await flushChapter();for(const k of ['b','c']){await ACT.chAdd();$('#page').innerHTML=h(k);markDirty();await flushChapter()}flushWrites();await publishProject()}""", fr); await m.wait_for_timeout(700)
    a = await c.user('pedro', vp={'width': 1360, 'height': 860}); await a.evaluate("envGo('books'),0"); await a.click('#exList .book'); await a.wait_for_selector('.bk-m'); await a.click('.bk-main [data-act=bkRead]'); await a.wait_for_selector('.ib-op'); await a.wait_for_selector('.ib-op', state='detached', timeout=8000); await a.wait_for_timeout(400)
    r = await a.evaluate("(()=>{const r=$('#ib').getBoundingClientRect();return [r.left,r.right,r.top+r.height/2,r.width/2]})()"); idle = "!IB.fin&&!IB.lock&&!$('.ib-leaf,.ib-cov,.ib-cast')"
    await a.mouse.move(r[1] - 14, r[2]); await a.mouse.down(); await a.mouse.move(r[1] - 200, r[2], steps=6); await a.wait_for_timeout(120)
    q = await a.evaluate("[$$('.ib-leaf .ib-st').length,new Set($$('.ib-leaf .ib-st').map(x=>x.style.transform)).size,$$('.ib-leaf .ib-sf.ib-bk').length,+getComputedStyle($('.ib-cast .r')).opacity>.1]"); check(q[0] >= 8 and q[1] >= 4 and q[2] == q[0] and q[3], f'arrastando, a folha curva, tem verso e faz sombra ({q})')
    await a.mouse.move(r[1] - r[3] * 1.5, r[2], steps=8); await a.mouse.up(); await a.wait_for_function(idle); check(await a.evaluate('IB.s') == 1, 'arrastar com o mouse vira a página')
    await a.mouse.move(r[1] - 14, r[2]); await a.mouse.down(); await a.mouse.move(r[1] - 120, r[2], steps=5); await a.wait_for_timeout(150); await a.mouse.move(r[1] - 60, r[2], steps=5); await a.wait_for_timeout(120); await a.mouse.up(); await a.wait_for_function(idle); check(await a.evaluate("[IB.s,$('#ibV').scrollLeft===IB.s*IB.n*IB.z.pw].join()") == '1,true', 'soltar no começo devolve a folha')
    await a.mouse.move(r[0] + 14, r[2]); await a.mouse.down(); await a.mouse.move(r[0] + r[3] * 1.5, r[2], steps=8); await a.mouse.up(); await a.wait_for_function(idle); check(await a.evaluate('IB.s') == 0, 'e volta puxando pelo outro lado')
    await a.evaluate("()=>{ibStep(1);ibStep(1)}"); await a.wait_for_timeout(60); await a.evaluate("()=>{ibStep(1)}"); await a.wait_for_function(idle); s = await a.evaluate('IB.s'); check(s >= 2, f'viradas seguidas não se atropelam ({s})')
    sm = "$$('#rxS .sm-p').map(x=>+x.textContent)"; await a.click('#rxTb'); await a.wait_for_timeout(400); p0 = await a.evaluate(sm); w0 = await a.evaluate("IB.z.pw"); check(len(p0) == 3 and p0[0] == 1 and p0[0] < p0[1] < p0[2] and w0 == await a.evaluate("IB.z.pw") and '~' in await a.inner_text('#rxWh'), f'sumário com a página de cada capítulo, sem refazer o livro ({p0})')
    await a.click('#rxS .rx-ol button >> nth=1'); await a.wait_for_function("RD.idx===1&&" + idle); f = await a.evaluate("[$('#ibHd b').textContent,IBP.at[1]+1,IBP.m[RD.book.toc[0].id]]"); check(str(f[1]) == f[0] and f[1] == f[2] + 1 == p0[1], f'a numeração continua do capítulo anterior ({f})')
    n0 = await a.evaluate("(window._n=0,(f=>{S.db.doc=p=>{if(p.includes('/ch/'))_n++;return f(p)}})(S.db.doc.bind(S.db)),0)"); await a.keyboard.press('Shift+ArrowLeft'); await a.wait_for_function("RD.idx===0&&" + idle); check(await a.evaluate('_n') == 0, 'voltar a um capítulo já aberto não baixa de novo')
    await a.evaluate("ibTo(IB.N-1)"); await a.evaluate("rxPos(true)"); await a.click('#rxTb'); await a.wait_for_timeout(300); check(await a.locator('#rxS .sm-b[aria-label=Lido]').count() == 1, 'sumário mostra o capítulo lido'); await a.click('[data-act=sumGo][data-d="0"]'); await a.wait_for_function(idle); check(await a.evaluate('IB.s') == 0, 'ir ao início do capítulo')
    await a.evaluate("()=>{ibTo(2)}"); tx = await a.evaluate("rxSnip()"); await a.click('[data-act=envBack]'); await a.wait_for_selector('.ib-op.cl'); check(True, 'fechar o livro tem animação'); await a.wait_for_selector('.bk-pg'); await a.wait_for_selector('.ib-op', state='detached', timeout=6000)
    await a.reload(wait_until='domcontentloaded'); await a.wait_for_selector('.dash', timeout=20000); await a.evaluate("envGo('library'),0"); await a.click('#lbRead .rd-go'); await a.wait_for_selector('.ib-op'); await a.wait_for_selector('.ib-op', state='detached', timeout=9000); check(await a.evaluate("[IB.s,rxSnip()].join('|')") == '2|' + tx, 'depois de fechar tudo, reabre na mesma página')
    z = await a.evaluate("(()=>{const a=[IB.s,rxFrac()],p=$('#rdPaper'),v=p.style.getPropertyValue('--fs');for(const f of ['23px','15px','20px',v]){p.style.setProperty('--fs',f);ibLay()}return [a[0],IB.s,a[1]===rxFrac()]})()"); check(z[0] == z[1] and z[2], f'refazer as páginas não empurra a posição ({z})')
    await a.click('#rxAa'); await a.click('#rxL .rx-ma summary'); check(await a.evaluate('ibAC') is None, 'nenhum som antes de ligar'); await a.click('[data-k=snd][data-v="1"]'); check(await a.locator('#rxVol').count() == 1 and await a.evaluate('rxCfg().snd') == 1, 'som opcional, com volume'); await a.click('[data-k=snd][data-v="0"]')
    C = await a.evaluate('IB.C'); await a.click('[data-k=mg][data-v=larga]'); await a.wait_for_timeout(200); C2 = await a.evaluate('IB.C'); await a.click('[data-k=ps][data-d="1"]'); await a.click('[data-k=al][data-v=left]'); await a.wait_for_timeout(200); st = await a.evaluate("[getComputedStyle($('#rdBody p')).textAlign,parseFloat(getComputedStyle($('#rdBody p')).marginBottom)>2]"); check(C2 > C and st == ['left', True], f'margens, parágrafo e alinhamento ({C} {C2} {st})')
    await a.click('[data-k=md][data-v=pagina]'); await a.wait_for_timeout(300); await a.keyboard.press('Escape'); s = await a.evaluate('[IB.n,IB.s]'); await a.keyboard.press('ArrowRight'); await a.wait_for_function(idle); check(s[0] == 1 and await a.evaluate('IB.s') == s[1] + 1, 'modo Página: uma por vez, troca simples')
    await a.click('#rxAa'); await a.click('[data-k=md][data-v=rolo]'); await a.wait_for_timeout(300); await a.keyboard.press('Escape'); await a.evaluate("$('#rdScroll').scrollTop=9e6"); await a.wait_for_timeout(300); await a.mouse.move(680, 500)
    for _ in range(5): await a.mouse.wheel(0, 150); await a.wait_for_timeout(60)
    await a.wait_for_function('RD.idx===1', timeout=5000); check(True, 'modo Contínuo: seguir rolando abre o próximo capítulo')
    t = await c.user('toque', vp={'width': 390, 'height': 800}); await t.evaluate("loadPubs().then(()=>renderReader(S.pubs[0].owner,S.pubs[0].id,0)),0"); await t.wait_for_selector('.ib-op'); await t.wait_for_selector('.ib-op', state='detached', timeout=9000)
    sw = """async([x0,x1,hold])=>{const el=$('#rdBody'),f=(n,x)=>{const e=new Event(n,{bubbles:true,cancelable:true}),q=[{clientX:x,clientY:400}];Object.defineProperty(e,'touches',{value:n==='touchend'?[]:q});Object.defineProperty(e,'changedTouches',{value:q});el.dispatchEvent(e)},w=ms=>new Promise(r=>setTimeout(r,ms));f('touchstart',x0);for(let i=1;i<=8;i++){f('touchmove',x0+(x1-x0)*i/8);await w(16)}const n=$$('.ib-leaf').length;if(hold)await w(hold);f('touchend',x1);return n}"""
    n = await t.evaluate(sw, [330, 90, 0]); await t.wait_for_function(idle); check(n == 1 and await t.evaluate('[IB.n,IB.s].join()') == '1,1', 'no celular, a folha segue o dedo e vira'); await t.evaluate(sw, [330, 290, 200]); await t.wait_for_function(idle); check(await t.evaluate('IB.s') == 1, 'arrasto curto não vira'); await t.evaluate(sw, [60, 300, 0]); await t.wait_for_function(idle); check(await t.evaluate('IB.s') == 0, 'puxar para a direita volta')
    await t.emulate_media(reduced_motion='reduce'); await t.evaluate('ibStep(1),0'); await t.wait_for_timeout(40); check(await t.locator('.ib-leaf').count() == 0, 'movimento reduzido: sem folha em 3D'); await t.wait_for_function(idle); check(await t.evaluate('IB.s') == 1, 'e a página troca')
    c.no_errors()

async def t_livraria(b):
  async with Ctx(b) as c:
    pub = "async([t,g,s,a])=>{const p=P();p.title=t;p.genre=g;p.author=a;p.synopsis=s;p.pub={st:'andamento',age:'L',tags:['mar']};await flushChapter();flushWrites();await publishProject()}"; sy = 'Quando o farol da vila se apaga, alguém precisa descer os quarenta degraus.'
    m = await c.user('marina', vp={'width': 1440, 'height': 900})
    await m.evaluate("envGo('books'),0"); await m.wait_for_selector('.lv-em'); check('pode ser a sua' in await m.inner_text('#lvHero') and await m.locator('#exTop>*').count() == 0, 'sem obras: convite no lugar do destaque, nenhuma seção vazia')
    for t, g in (('O Sal', 'Fantasia'), ('Maré Baixa', 'Romance'), ('Casa 14', 'Terror')):
      await new_project(m, 'book', t); await type_in(m, 'Um texto de verdade. ' * 12, 1200); await m.evaluate(pub, [t, g, sy, 'Marina Alves'])
    a = await c.user('pedro', vp={'width': 1440, 'height': 900}); await a.evaluate("envGo('books'),0"); await a.wait_for_selector('#exList .book'); h = await a.inner_text('#lvHero')
    check(all(x in h for x in ('Em destaque', 'Marina Alves', 'farol da vila', 'Começar a ler', 'Conhecer a obra')) and '3 obras publicadas por 1 autor' in await a.inner_text('#lvN'), 'destaque com obra real, sinopse e ações')
    check(await a.evaluate("$$('#lvTop,#lvNew,#lvUp,#lvRec,#exRead').length") == 0, 'com poucas obras e sem dados, nada de seção repetida ou inventada')
    p = await a.evaluate("$$('.lv-p').map(x=>x.innerText.replace(/\\s+/g,' '))"); check(len(p) == 10 and 'Fantasia 1 obra' in p[0] and any('Poesia Nenhuma ainda' in x for x in p), 'dez gêneros com a quantidade real'); check(await a.evaluate("Promise.all($$('.lv-p img').map(i=>(i.loading='eager',i.decode().then(()=>i.naturalWidth>0)))).then(r=>r.every(Boolean))"), 'ilustrações carregam')
    await a.evaluate("window._hd=$('.home')"); await a.click('.lv-p[data-g=Terror]'); r = await a.evaluate("[$$('#exList .book-meta>b').map(x=>x.textContent).join(),$('#lvHero').children.length,_hd===$('.home'),$('.lv-p[data-g=Terror]').getAttribute('aria-pressed')]"); check(r == ['Casa 14', 0, True, 'true'], f'gênero filtra sem recarregar a página ({r})')
    await a.click('.lv-p[data-g=Poesia]'); check('primeira pessoa' in await a.inner_text('#exList'), 'gênero sem obras convida a escrever'); await a.click('#exHd [data-act=exClr]'); check(await a.locator('#lvHero .lv-hc').count() == 1, 'limpar volta à vitrine')
    await a.fill('#exq', 'quarenta degraus'); await a.wait_for_timeout(350); check(await a.locator('#exList .book').count() == 3, 'pesquisa dentro da sinopse'); await a.fill('#exq', ''); await a.wait_for_timeout(350)
    await a.evaluate("window.INK_HIT_MS=300"); await a.hover('#exList .book:has-text("O Sal")'); await a.wait_for_timeout(300); await a.click('#exList .book:has-text("O Sal") .lv-rd'); await a.wait_for_selector('.ib-op'); await a.wait_for_selector('.ib-op', state='detached', timeout=9000); await a.wait_for_timeout(700); check(await a.locator('#ib').count() == 1, 'Ler agora abre o livro com a capa')
    k = await a.evaluate("pubK(S.pubs.find(p=>p.title==='O Sal'))"); g = "k=>S.db.doc('reads/'+k).get().then(d=>d.exists?d.data():null)"; d = await a.evaluate(g, k); check(d and d['n'] == 1 and d['wn'] == 1 and 'uid' not in str(d), f'leitor contado, só com números ({d})')
    await a.evaluate("async k=>{const x=S.prefs.lib[Object.keys(S.prefs.lib)[0]];x.rc=0;await rdsHit(...k.split('__'));x.rc=0;await rdsHit(...k.split('__'))}", k); check((await a.evaluate(g, k))['n'] == 1, 'a mesma pessoa não conta duas vezes')
    x = await a.evaluate("k=>Promise.all([S.db.doc('reads/'+k).set({n:999,wk:1,wn:1}),S.db.doc('vitrine/livros').set({o:'x'})].map(p=>p.then(()=>'gravou',()=>'negado')))", k); check(x == ['negado', 'negado'], 'ninguém infla o número nem escolhe o destaque sem ser da administração')
    await m.evaluate("async k=>{libPut(pubFind(...k.split('__'))||{owner:S.uid,id:k.split('__')[1],title:'x'},{});await rdsHit(...k.split('__'))}", k); check((await a.evaluate(g, k))['n'] == 1, 'a autora não conta na própria obra')
    v = await c.page('visita'); await v.click('#ilAn'); await v.fill('#ilNick', 'Bia') if await v.locator('#ilNick').count() else None; await v.wait_for_timeout(300)
    for u in ('ana', 'leo'):
      z = await c.user(u); await z.evaluate("window.INK_HIT_MS=200"); await z.evaluate("loadPubs().then(async()=>{for(const p of S.pubs){libPut(p,{});await rdsHit(p.owner,p.id)}await reactSet(S.pubs[0],{l:1,s:5})})"); await z.close()
    await a.evaluate("()=>{S._pubsAt=0;S._rdsAt=0;S.reads=null;envGo('books')}"); await a.wait_for_selector('#lvTop'); t = await a.inner_text('#lvTop'); check('Mais lidos' in t and '3 leitores' in t and '2 leitores' in t and await a.inner_text('#lvTop .lv-r1 h3') == 'O Sal', 'Mais lidos usa a contagem real')
    check('Capítulo 1' in await a.inner_text('#exRead'), 'Continue lendo só com as leituras da própria conta'); await a.select_option('#exS', 'read'); check(await a.evaluate("$('#exList .book-meta>b').textContent") == 'O Sal', 'ordenar por mais lidos'); await a.select_option('#exS', 'new')
    await a.click('.lv-hc'); await a.wait_for_selector('.bk-main'); await a.wait_for_selector('#bkRds'); check(True, 'capa do destaque leva à apresentação, com leitores'); await a.click('[data-act=envBack]'); await a.wait_for_selector('#lvHero .lv-hc')
    ad = await c.user('adm'); check(not await ad.evaluate('isAdminU()'), 'sem e-mail confirmado não é administração')
    await ad.evaluate("(()=>{const u=JSON.parse(sessionStorage.mockauth);u.emailVerified=true;sessionStorage.mockauth=JSON.stringify(u);INK.user.emailVerified=true})()"); await ad.evaluate("INK.emailVerified=true")
    await ad.evaluate("loadPubs().then(()=>loadReads()).then(()=>renderBook(S.pubs.find(p=>p.title==='Casa 14')))"); await ad.wait_for_selector('.bk-main'); await ad.click('[data-act=bkMore]'); await ad.wait_for_selector('.ik-pop')
    n = await ad.locator('.ik-pop .ik-it:has-text("Pôr em destaque")').count()
    if n: await ad.click('.ik-pop .ik-it:has-text("Pôr em destaque")'); await ad.wait_for_timeout(400); await a.evaluate("()=>{S.lvPick=undefined;S._rdsAt=0;S.reads=null;envGo('books')}"); await a.wait_for_timeout(700); check('Casa 14' in await a.inner_text('#lvHero h2'), 'a administração escolhe o destaque')
    check(n == 1, 'menu de destaque só para a administração')
    for w in (1440, 1024, 768, 360):
      await a.set_viewport_size({'width': w, 'height': 800}); await a.wait_for_timeout(250); check(await a.evaluate("$('.home').scrollWidth<=innerWidth"), f'cabe em {w} px')
    await a.evaluate("()=>{const o=S.pubs[0];delete o.genre;delete o.synopsis;delete o.at0;delete o.lc;o.author='';lvDraw()}"); check(await a.locator('#exList .book').count() == 3, 'obra sem gênero, sinopse ou autor continua aparecendo')
    c.no_errors()

async def t_ajustes_v58(b):
  async with Ctx(b) as c:
    m = await c.user('marina', vp={'width': 1360, 'height': 860}); await new_project(m, 'book', 'Marés')
    await m.evaluate("showView('pub'),0"); await m.wait_for_selector('#exGenre[data-gen]'); await m.evaluate("(()=>{const s=$('#exGenre');s.selectedIndex=[...s.options].findIndex(o=>o.dataset.new!=null);s.dispatchEvent(new Event('change',{bubbles:true}))})()")
    await m.fill('.gen-n', 'realismo mágico'); check(await m.evaluate("P().genre") == 'Realismo mágico', 'autora cria um gênero novo'); await m.fill('.gen-n', 'ROMANCE'); check(await m.evaluate("P().genre") == 'Romance', 'nome que já existe usa o gênero existente'); await m.fill('.gen-n', 'realismo mágico')
    await m.evaluate("""async()=>{const p=P();p.synopsis='Um farol que ninguém apaga há quarenta anos.';p.pub={st:'andamento',age:'L',tags:pubTags('Ficção científica, assassinato., mistério, #Assassinato')};S.view='write';await showView('write');$('#page').innerHTML='<p>'+Array(16).fill('<b>O farol apagou antes da maré. </b>Ninguém viu quem subiu a escada até o alto. '.repeat(4)).join('</p><p>')+'</p>';markDirty();await flushChapter();flushWrites();await publishProject()}"""); await m.wait_for_timeout(600)
    a = await c.user('pedro', vp={'width': 1360, 'height': 860}); await a.evaluate("envGo('books'),0"); await a.wait_for_selector('#lvCx'); cx = await a.inner_text('#lvCx'); check('Realismo mágico 1' in cx and cx.count('ssassinato') == 1 and 'ficção' not in cx.lower() and 'mistério' not in cx.lower(), f'categorias novas entram sozinhas, sem repetir ({cx!r})')
    check('1 obra' in await a.inner_text('.lv-p[data-g="Ficção científica"]') and '1 obra' in await a.inner_text('.lv-p[data-g="Mistério"]'), 'tag igual a um gênero conta no gênero'); await a.click('#lvCx button:has-text("Assassinato")'); check(await a.locator('#exList .book').count() == 1 and 'Assassinato' in await a.inner_text('#exHd'), 'categoria nova filtra'); await a.click('#exHd [data-act=exClr]')
    await m.evaluate("async()=>{P().pub.tags=['náutico'];await publishProject()}"); await a.evaluate("S._pubsAt=0;document.dispatchEvent(new Event('visibilitychange'))"); await a.wait_for_timeout(500); cx = await a.inner_text('#lvCx'); check('Náutico 1' in cx and 'ssassinato' not in cx, 'lista se atualiza sem recarregar: entra a nova, sai a que ninguém usa')
    await a.evaluate("envGo('discover'),0"); await a.wait_for_selector('#exG [data-g="Náutico"]'); check(True, 'Descobrir usa a mesma lista')
    await a.evaluate("ACT.newProject(fakeEl({type:'book'})),0"); await a.wait_for_selector('#np-g[data-gen]'); await a.wait_for_timeout(300); check('Náutico' in await a.inner_text('#np-g') and 'Criar nova' in await a.inner_text('#np-g'), 'projeto novo oferece as categorias da comunidade'); await a.evaluate("$$('.ov').forEach(x=>x.remove())")
    await a.evaluate("envGo('books'),0"); await a.click('#exList .book'); await a.click('[data-act=bkRead]'); await a.wait_for_selector('.ib-op', state='detached', timeout=9000); await a.wait_for_selector('#rdBody p'); await a.click('#rxAa')
    for _ in range(12): await a.click('[data-act=rxStep][data-k=fs][data-d="-1"]')
    z = await a.evaluate("[rxCfg().fs,getComputedStyle($('#rdBody p')).fontSize,getComputedStyle($('#rdBody b')).fontSize]"); check(z == [9, '9px', '9px'], f'letra vai até 9 ({z})')
    for _ in range(8): await a.click('[data-act=rxStep][data-k=fs][data-d="1"]')
    await a.click('.rx-fo summary'); W = {}
    for f in await a.evaluate("RX_FTS"):
      await a.click(f'#rxFt [data-v="{f}"]'); await a.wait_for_timeout(260); W[f] = await a.evaluate("f=>{const s=$('#rdBody b'),c=document.createElement('span');c.style.cssText='position:absolute;white-space:nowrap;font:40px '+getComputedStyle(s).fontFamily;c.textContent='O farol apagou antes da maré Qg';document.body.append(c);const w=c.offsetWidth;c.remove();return [w,getComputedStyle(s).fontFamily.includes(f),f==='Inter'||document.fonts.check('16px \"'+f+'\"')]}", f)
    w = [v[0] for v in W.values()]; check(all(v[1] and v[2] for v in W.values()) and len(set(w[:9] + w[10:])) == 12, f'cada letra muda a página ({ {k: v[0] for k, v in W.items()} })')
    n = await a.evaluate("[IB.C,Math.round(($('#rdPaper').scrollWidth+2*IB.z.mx)/IB.z.pw)]"); check(n[0] == n[1], f'páginas refeitas com a letra nova ({n})'); await a.keyboard.press('Escape')
    h = await a.evaluate("$('#rdScroll').clientHeight"); await a.click('#rxFu'); await a.wait_for_timeout(500); check(await a.evaluate("!!document.fullscreenElement&&$('#rx').classList.contains('rx-full')&&$('#rdScroll').clientHeight") > h, 'tela cheia: navegador inteiro e página maior'); await a.mouse.move(600, 400); await a.wait_for_timeout(2900); check(await a.evaluate("getComputedStyle($('.rx-h')).visibility") == 'hidden', 'barra some sozinha'); await a.mouse.move(600, 5); await a.wait_for_timeout(300); check(await a.evaluate("getComputedStyle($('.rx-h')).visibility") == 'visible', 'mouse no topo traz a barra')
    await a.click('#rxFu'); await a.wait_for_timeout(500); check(await a.evaluate("!document.fullscreenElement&&!$('#rx').classList.contains('rx-full')"), 'sai da tela cheia'); await a.keyboard.press('f'); await a.wait_for_timeout(400); await a.evaluate("ACT.envBack()"); await a.wait_for_selector('.bk'); await a.wait_for_timeout(500); check(await a.evaluate("!document.fullscreenElement&&!RD.full"), 'sair do livro sai da tela cheia')
    q = await c.user('bia', vp={'width': 360, 'height': 740}); await q.evaluate("Element.prototype.requestFullscreen=undefined;Element.prototype.webkitRequestFullscreen=undefined;loadPubs().then(()=>renderReader(S.pubs[0].owner,S.pubs[0].id,0)),0"); await q.wait_for_selector('#rdBody p'); await q.wait_for_timeout(700); check(await q.evaluate("(b=>b.left>=0&&b.right<=innerWidth&&b.width>=40)($('#rxFu').getBoundingClientRect())&&$$('.rx-bt .rx-b').every(x=>x.getBoundingClientRect().right<=innerWidth)"), 'botão cabe em 360 px')
    await q.click('#rxFu'); await q.wait_for_timeout(3000); v = "getComputedStyle($('.rx-bt')).visibility"; check(await q.evaluate(v) == 'hidden' and await q.evaluate("$('#rdScroll').clientHeight") > 730, 'sem tela cheia no navegador (iPhone), as barras somem do mesmo jeito'); await q.mouse.click(180, 370); await q.wait_for_timeout(300); check(await q.evaluate(v) == 'visible', 'toque no meio mostra os botões'); await q.click('#rxFu'); await q.wait_for_timeout(300); check(await q.evaluate("!RD.full"), 'botão sai do modo')
    await m.evaluate("showView('layout'),0"); await m.wait_for_timeout(1500); await m.evaluate("lyAdd('vin'),0"); await m.wait_for_selector('#lyVl [data-vin]'); k = await m.evaluate("[$$('#lyVl [data-vin]').length,Object.keys(LY_VIN).length,Object.keys(LY_VIN).filter(k=>!VK[k]).length,LY_ORS.flatMap(x=>x[1]).length]"); check(k[0] == k[1] >= 118 and k[2] == 0 and k[3] >= 230, f'listagem de vinhetas e símbolos ({k})')
    await m.fill('#lyVq', 'dragao'); check(await m.locator('#lyVl [data-vin]').count() == 1, 'busca de vinheta sem depender de acento'); await m.click('[data-vin=dragao]'); await m.wait_for_timeout(500); check(await m.evaluate("lySelE().v") == 'dragao' and await m.evaluate("$('#lyVq').value") == 'dragao' and await m.evaluate("$$('#lycP img').some(i=>i.src.includes('M3%202C14'))"), 'vinheta vai para a folha'); await m.fill('#lyVq', ''); await m.select_option('#lyVg', 'canto'); check(await m.locator('#lyVl [data-vin]').count() == 10, 'filtro por tipo')
    check(await m.evaluate("lyFlip([{t:'vin',v:'c_teia',x:0,y:0,w:10,h:10}],100)[0].fx") == 1, 'cantos novos espelham na outra folha'); await m.evaluate("lyAdd('orn'),0"); await m.wait_for_selector('.lye-ors [data-v="🙐"]'); await m.click('.lye-ors [data-v="♞"]'); await m.wait_for_timeout(500); check(await m.evaluate("lySelE().txt") == '♞' and await m.evaluate("$$('#lycP .ly-t').some(x=>x.textContent.startsWith('♞')&&getComputedStyle(x).fontFamily.includes('Ink Ornamentos'))"), 'símbolo novo na folha, com a letra própria')
    c.no_errors()

TESTS = [('modo_local', t_modo_local), ('conta_nuvem', t_conta_nuvem), ('economia', t_economia), ('mesa_visitante', t_mesa_visitante),
         ('combate', t_combate), ('mapa_secreto', t_mapa_secreto), ('coautoria', t_coautoria), ('moderacao_conta', t_moderacao_conta),
         ('levar_para_o_site', t_levar_para_o_site), ('celular', t_celular), ('menus', t_menus), ('revisor', t_revisor), ('relatos', t_relatos), ('zoom', t_zoom), ('telao', t_telao), ('rotulo', t_rotulo), ('previa_celular', t_previa_celular), ('modificacoes', t_modificacoes), ('lojas', t_lojas), ('cyberpunk', t_cyberpunk), ('offline_abrir', t_offline_abrir), ('offline_rascunhos', t_offline_rascunhos), ('offline_mesa', t_offline_mesa), ('layout', t_layout), ('fontes', t_fontes), ('layout_capitulo', t_layout_capitulo), ('apresentacao', t_apresentacao), ('visual', t_visual), ('leitor', t_leitor), ('estudio', t_estudio), ('mundos', t_mundos), ('comunidade', t_comunidade), ('campanhas', t_campanhas), ('ambientes', t_ambientes), ('vitrine', t_vitrine), ('livro_mesa', t_livro_mesa), ('dois_aparelhos', t_dois_aparelhos), ('acesso', t_acesso), ('seriado', t_seriado), ('inkbook', t_inkbook), ('folha', t_folha), ('livraria', t_livraria), ('ajustes_v58', t_ajustes_v58)]

async def main():
  only = sys.argv[1:]; fails = []
  async with async_playwright() as p:
    b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox']) if CHROME else await getattr(p, os.environ.get('NAVEGADOR', 'chromium')).launch()   # NAVEGADOR=firefox ou webkit
    for name, fn in TESTS:
      if only and not any(o in name for o in only): continue
      for tent in (1, 2):                     # testes de navegador às vezes oscilam: tenta de novo uma vez
        print(f'▶ {name}' + (' (2ª tentativa)' if tent == 2 else ''), flush=True); t0 = time.time()
        try: await asyncio.wait_for(fn(b), 300); print(f'  ok ({time.time() - t0:.0f} s)', flush=True); break
        except Exception as e:
          print(f'  ✗ FALHOU: {e if isinstance(e, Fail) else repr(e)[:400]}', flush=True)
          if not isinstance(e, Fail): traceback.print_exc(limit=2)
          if tent == 2: fails.append(name)
    await b.close()
  print('\nResultado:', 'tudo certo ✅' if not fails else f'{len(fails)} falha(s): {", ".join(fails)} ❌')
  sys.exit(1 if fails else 0)

asyncio.run(main())
