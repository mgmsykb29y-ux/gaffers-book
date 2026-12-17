import json,subprocess,time,os,base64,hashlib,re
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8772','-d','dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
os.makedirs('shots',exist_ok=True)
REPO={}; PRIVATE=[True]; LOG=[]
def api(route):
    r=route.request; u=r.url.split('api.github.com')[1]; h=r.headers
    cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,PUT'}
    if r.method=='OPTIONS': return route.fulfill(status=204,headers=cors)
    send=lambda code,obj:route.fulfill(status=code,headers=cors,content_type='application/json',body=json.dumps(obj))
    if h.get('authorization')!='Bearer TESTTOKEN': return send(401,{})
    if u=='/repos/me/data': return send(200,{'private':PRIVATE[0]})
    path=u.split('/contents/')[1]; LOG.append((r.method,path))
    sha=lambda b:hashlib.sha1(b).hexdigest()
    if r.method=='GET':
        if path not in REPO: return send(404,{})
        if 'raw' in h.get('accept',''): return route.fulfill(status=200,headers=cors,body=REPO[path])
        return send(200,{'sha':sha(REPO[path])})
    b=json.loads(r.post_data)
    if path in REPO and b.get('sha')!=sha(REPO[path]): return send(409,{})
    REPO[path]=base64.b64decode(b['content']); return send(200,{'content':{'sha':sha(REPO[path])}})
try:
  with sync_playwright() as p:
    b=p.chromium.launch()
    def fresh():
      cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,service_workers='block',accept_downloads=True); g=cx.new_page()
      g.set_default_timeout(9000); g.on('pageerror',lambda e:errs.append(str(e))); g.on('response',lambda r:r.status>=400 and 'github' not in r.url and miss.append(r.url)); g.route('**/fonts.*',lambda r:r.abort()); g.route('https://api.github.com/**',api)
      g.add_init_script('window.GH_DELAY=600')
      g.goto('http://localhost:8772/'); g.wait_for_timeout(500); return g
    errs=[]; miss=[]; g=fresh()
    def S(n,full=True):
      if full: g.evaluate("document.querySelectorAll('img[loading]').forEach(i=>i.loading='eager')"); g.wait_for_timeout(300)
      g.screenshot(path=f'shots/{n}.png',full_page=full)
    tap=lambda t:g.locator('button:visible',has_text=t).first.click()
    act=lambda a,v=None:g.locator(f'[data-act="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).first.click()
    nav=lambda t:g.locator('nav button',has_text=t).click()
    st=lambda:g.evaluate("JSON.parse(JSON.stringify(S.careers[0]))")
    def wheel(i=None):
      g.locator('dialog.sheet .wheel').wait_for(); g.wait_for_timeout(150)
      if i is not None: g.evaluate(f"document.querySelector('dialog.sheet .wheel').scrollTop={i}*44"); g.wait_for_timeout(150)
      g.locator('dialog [data-w=ok]').click(); g.wait_for_timeout(150)
    tap('新しいキャリア'); tap('Crystal Palace'); tap('このクラブで始める')
    nav('クラブ史'); act('cd_open'); g.wait_for_timeout(1500); act('cd_type','match'); g.wait_for_timeout(300); assert 'まだ作れる' in g.inner_text('main'); print('empty card ok')
    nav('クラブ史'); act('bx_open'); S('f00_emptybest'); act('go','history'); act('pc_open'); act('go','history')
    g.evaluate("""()=>{const c=S.careers[0];c.manager='山田';
      const names=[['D. Henderson','GK',1],['D. Muñoz','RB',2],['J. Canvot','CB',5],['M. Lacroix','CB',4],['B. Sosa','LB',24],['C. Richards','CB',26],['A. Wharton','CM',20],['H. Larsson','CM',13],['L. Goretzka','CM',7],['Y. Pino','LW',10],['J. Mateta','ST',14],['I. Sarr','RW',23],['B. Johnson','LM',11]];
      c.players=names.map(([name,pos,num],i)=>({id:'pppppppp'+i,nick:'',name,pos,subs:[],num,age:25,ageSeason:1,nat:'フランス',height:180,foot:'右',ovr:75+i%9,fee:null,attrs:[80,70,60+i,75,50,65],captain:false,legend:false,loan:false,posY:25,values:{1:20+i},stats:{1:{apps:30+i,goals:i,assists:13-i,cs:0,rating:7+i/20}},left:null,away:false}));
      c.matches=[{id:'mmmmmmm1',created:1,season:1,round:3,comp:'Premier League',ha:'H',opp:'Brighton & Hove Albion',gf:3,ga:2,goals:[{pid:'pppppppp10',name:'J. Mateta',min:'12',ast:null,astName:'',kind:''},{pid:'pppppppp9',name:'Y. Pino',min:'55',ast:null,astName:'',kind:''},{pid:'pppppppp10',name:'J. Mateta',min:'90+3',ast:null,astName:'',kind:'PK'}],oppGoals:[],mom:null,momName:'J. Mateta',momRating:null,red:null,redName:'',special:true,note:'',et:false,pks:null,photo:false}];
      c.transfers=[{id:'tttttttt1',season:1,kind:'in',type:'完全',window:'夏',pid:'pppppppp8',name:'L. Goretzka',club:'Bayern München',fee:12.5,wage:null,created:2}];
      c.season=2; c.past=[{n:1,division:0,position:4,w:20,d:10,l:8,gf:66,ga:40,trophies:['FAカップ','カンファレンスリーグ'],note:'',awards:{mvp:'J. Mateta',top:'J. Mateta',assist:'D. Henderson'}}];
      c.matches[0].season=1; save(); render();}""")
    PNG=base64.b64encode(open('src/icon-512.png','rb').read()).decode()
    g.evaluate("async u=>{const k=S.careers[0].id+':pppppppp10';PHOTOS[k]=u;await dbSet('photo:'+k,u)}", 'data:image/png;base64,'+PNG)
    # cards
    nav('クラブ史'); S('f01_hist',False); act('cd_open'); 
    def card(name):
      g.locator('img.preview').wait_for(); g.wait_for_timeout(200)
      data=g.evaluate("async()=>{const b=CD.blob;return await new Promise(o=>{const r=new FileReader();r.onload=()=>o(r.result);r.readAsDataURL(b)})}")
      open(f'shots/{name}.jpg','wb').write(base64.b64decode(data.split(',')[1]))
    for t in ['season','trophy','player','transfer','match','best']:
      act('cd_type',t); g.wait_for_timeout(300)
      if t=='season': act('cd_item'); wheel(1); g.wait_for_timeout(300)
      if t=='player': act('cd_item'); wheel(10); g.wait_for_timeout(500)
      card('card_'+t)
    act('cd_bg','3'); g.wait_for_timeout(600); card('card_best_bg3')
    S('f02_cards')
    g.evaluate("navigator.canShare=undefined")
    with g.expect_download() as dl: act('cd_save')
    assert dl.value.suggested_filename.endswith('.jpg'); print('cards ok')
    # best xi
    nav('クラブ史'); act('bx_open'); g.evaluate("BX=1;render()"); S('f03_best')
    ids=g.evaluate("bestOf(S.careers[0],1).ids"); assert len(set(ids))==11 and ids[0]=='pppppppp0',ids
    act('bx_form','4-4-2'); act('bx_slot','10'); wheel(0); assert st()['best']['1']['ids'][10] is None; act('bx_auto'); act('bx_mvp'); wheel(1); assert st()['best']['1']['mvp']; print('best ok')
    nav('クラブ史'); act('pc_open'); act('pc_pick','a'); wheel(10); act('pc_pick','b'); wheel(11); act('pc_scope','all'); S('f04_compare'); assert g.locator('.vs>div').count()>10; print('compare ok')
    # national
    nav('クラブ史'); act('go','national'); act('nt_new'); act('nt_nation');  wheel(4);  act('nt_result'); wheel(10); act('nt_n','w:1'); act('nt_n','w:1'); g.fill('[data-in=squad]','K. Mbappé\nW. Saliba'); tap('保存する'); c=st(); n=c['national'][0]; assert n['result']=='優勝' and n['w']==2 and n['nation'],n; S('f05_national')
    nav('クラブ史'); act('hs_tab','trophy'); assert '世界大会' in g.locator('.cabinet').first.inner_text(); nav('ホーム'); act('nw_all'); assert '代表' in g.inner_text('main'); S('f06_news'); print('national ok')
    nav('クラブ史'); act('cd_open'); act('cd_type','trophy'); g.wait_for_timeout(800); card('card_nat')
    # github
    nav('ホーム'); act('go','settings')
    g.fill('#ghrepo','me/data'); g.fill('#ghtoken','TESTTOKEN'); PRIVATE[0]=False; act('gh_connect'); g.wait_for_timeout(600); assert g.evaluate('GH')is None and not REPO; print('public refused ok')
    g.fill('#ghrepo','https://github.com/me/data'); g.fill('#ghtoken','TESTTOKEN'); PRIVATE[0]=True; act('gh_connect'); g.wait_for_timeout(1500)
    assert 'data.json' in REPO and any(k.startswith('photos/') for k in REPO),list(REPO); txt=REPO['data.json'].decode(); assert 'TESTTOKEN' not in txt and 'data:image/png' not in txt; print('connect ok'); S('f07_settings')
    before=len(LOG); g.fill('[data-cin=manager]','佐藤'); g.locator('[data-cin=manager]').blur(); g.wait_for_timeout(2000); assert '佐藤' in REPO['data.json'].decode(); assert sum(1 for m,p in LOG[before:] if m=='PUT' and p.startswith('photos/'))==0; print('auto save ok')
    with g.expect_download() as dl: act('export')
    assert 'TESTTOKEN' not in open(dl.value.path()).read()
    # fresh phone restores
    remote=REPO['data.json']
    g2=fresh(); g2.locator('button:visible',has_text='設定').first.click() if g2.locator('button:visible',has_text='設定').count() else g2.evaluate("go('settings')")
    g2.fill('#ghrepo','me/data'); g2.fill('#ghtoken','TESTTOKEN'); g2.locator('[data-act=gh_connect]').click(); g2.locator('dialog button',has_text='読み込む').click(); g2.wait_for_timeout(2000)
    assert g2.evaluate("S.careers.length")==1 and g2.evaluate("S.careers[0].national.length")==1 and g2.evaluate("Object.keys(PHOTOS).length")==1; print('restore ok')
    # the first phone must not overwrite what it has not seen
    g2.evaluate("S.careers[0].manager='二台目';save()"); g2.wait_for_timeout(2000); assert '二台目' in REPO['data.json'].decode()
    g.evaluate("S.careers[0].manager='一台目';save()"); g.wait_for_timeout(2000); assert '二台目' in REPO['data.json'].decode() and g.evaluate('GH.conflict'); print('conflict ok')
    act('gh_save'); g.locator('dialog button',has_text='上書き').click(); g.wait_for_timeout(1500); assert '一台目' in REPO['data.json'].decode(); act('gh_off'); g.wait_for_timeout(300); assert g.evaluate("dbGet('gh')") is None; print('disconnect ok')
    assert g.evaluate("document.documentElement.scrollWidth")<=390
    print('errors',errs[:5],'missing',miss[:5]); b.close()
finally: srv.terminate()
