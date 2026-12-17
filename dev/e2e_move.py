import json,subprocess,time,os,base64
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8773','-d','dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
os.makedirs('shots',exist_ok=True)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,service_workers='block',accept_downloads=True); g=cx.new_page(); errs=[]
    g.set_default_timeout(9000); g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m:m.type=='error' and 'fonts' not in m.text and 'ERR_FAILED' not in m.text and errs.append(m.text)); g.route('**/fonts.*',lambda r:r.abort())
    def S(n,full=True):
      if full: g.evaluate("document.querySelectorAll('img[loading]').forEach(i=>i.loading='eager')"); g.wait_for_timeout(300)
      g.screenshot(path=f'shots/{n}.png',full_page=full)
    tap=lambda t:g.locator('button:visible',has_text=t).first.click()
    act=lambda a,v=None:g.locator(f'[data-act="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).first.click()
    nav=lambda t:g.locator('nav button',has_text=t).click()
    st=lambda:g.evaluate("JSON.parse(JSON.stringify(S.careers[0]))")
    def wheel(i):
      g.locator('dialog.sheet .wheel').wait_for(); g.wait_for_timeout(150); g.evaluate(f"document.querySelector('dialog.sheet .wheel').scrollTop={i}*44"); g.wait_for_timeout(150); g.locator('dialog [data-w=ok]').click(); g.wait_for_timeout(150)
    g.goto('http://localhost:8773/'); g.wait_for_timeout(500)
    tap('新しいキャリア'); tap('Championship'); tap('Wrexham'); tap('このクラブで始める')
    g.evaluate("""()=>{const c=S.careers[0];c.manager='山田';
      c.players=[{id:'aaaaaaaa1',nick:'',name:'P. Mullin',pos:'ST',subs:[],num:10,age:30,ageSeason:1,nat:'',height:null,foot:'',ovr:75,fee:null,attrs:[null,null,null,null,null,null],captain:false,legend:true,loan:false,posY:25,values:{},stats:{1:{apps:46,goals:28,assists:7,cs:0,rating:7.8}},left:null,away:false}];
      const d=c.divisions;const i=d[1].indexOf('Wrexham'),o=d[0][0];d[1][i]=o;d[0][0]='Wrexham';c.season=2;
      c.past=[{n:1,division:1,position:2,w:28,d:9,l:9,gf:88,ga:45,trophies:['EFLカップ'],note:'最初の一年',awards:{mvp:'P. Mullin',top:'P. Mullin',assist:''}}];
      c.diary=[{id:'dddddddd1',season:1,title:'旅立ち前の日記',text:'ありがとう',photo:false,created:5}]; save(); render();}""")
    before=st()
    # move to Spain at the start of season 2
    tap('監督の移籍'); assert '別のクラブへ移る' in g.inner_text('main'); tap('スペイン'); S('m00_form'); tap('Valencia'); tap('このクラブへ移る'); g.wait_for_timeout(200)
    c=st(); assert c['club']=='Valencia' and c['country']=='esp' and c['season']==2 and c['since']==2 and not c['players'] and len(c['former'])==1 and c['former'][0]['season']==1 and c['former'][0]['club']=='Wrexham' and c['manager']=='山田',c; print('move ok')
    nav('ホーム'); txt=g.inner_text('main'); assert 'Valencia' in txt and '監督に就任' in txt or '新指揮官' in txt; assert g.locator('.stats').first.inner_text().count('1')>=1; S('m01_home')
    act('nw_all'); t=g.inner_text('main'); assert '旅立ち前の日記' in t and 'EFLカップ' in t; S('m02_news')
    g.locator('[data-act=nw_open]',has_text='旅立ち前の日記').first.click(); assert g.locator('[data-act=nw_dedit]').count()==0; act('nw_hide'); assert '旅立ち前の日記' not in g.inner_text('main'); act('nw_restore')
    g.locator('[data-act=nw_open]',has_text='昇格').first.click(); assert g.locator('[data-act=cd_open]').count()==0; print('old news ok')
    nav('クラブ史'); assert g.locator('.chapter').count()==1; act('hs_tab','data'); t=g.inner_text('main'); assert '監督の経歴' in t and 'Wrexham' in t and '28-9-9' in t; assert g.locator('.stats.four .num').nth(1).inner_text()=='28'; S('m03_data')
    act('hs_club'); wheel(1); act('hs_tab','story'); assert g.locator('.chapter').count()==1 and 'EFLカップ' in g.inner_text('.chapter') and not g.locator('.more').count(); assert not g.locator('.chapter .row.two').first.is_visible(); S('m04_old')
    act('hs_tab','trophy'); assert g.locator('.hall button').count()==1; g.locator('.hall button').click(force=True); assert g.evaluate('V')=='history'; act('hs_tab','data'); assert 'このクラブでの通算' in g.inner_text('main'); nav('ホーム'); nav('クラブ史'); assert g.evaluate('HC') is None; print('history ok')
    # backup keeps the old club
    nav('ホーム'); act('go','settings'); g.evaluate("navigator.canShare=undefined")
    with g.expect_download() as dl: act('export')
    r=g.evaluate("t=>{const x=clean(JSON.parse(t).careers[0]);return [x.club,x.since,x.former.length,x.former[0].club,x.former[0].players.length,x.former[0].past[0].trophies.length,x.former[0].resume]}",open(dl.value.path()).read()); assert r==['Valencia',2,1,'Wrexham',1,1,2],r; print('backup ok')
    # undo
    act('mv_undo'); g.locator('dialog button',has_text='取り消す').click(); g.wait_for_timeout(300); c=st(); assert c['club']=='Wrexham' and c['season']==2 and not c['former'] and c['players'] and c['divisions']==before['divisions'] and len(c['diary'])==1,c; print('undo ok')
    # mid-season move inside England to a fictional club
    g.evaluate("""()=>{const c=S.careers[0];c.matches.push({id:'mmmmmmm1',created:9,season:2,round:1,comp:'Premier League',ha:'H',opp:'Arsenal',gf:0,ga:4,goals:[],oppGoals:[],mom:null,momName:'',momRating:null,red:null,redName:'',special:false,note:'',et:false,pks:null,photo:false});save();go('home')}""")
    tap('監督の移籍'); tap('架空のクラブ'); g.locator('[data-act=club]',has_text='Chelsea').click(); g.fill('[data-in=name]','東京ユナイテッド'); tap('このクラブへ移る'); g.wait_for_timeout(200)
    c=st(); assert c['club']=='東京ユナイテッド' and c['midway'] and c['former'][0]['season']==2 and len(c['former'][0]['matches'])==1 and not c['matches'] and 'Wrexham' in sum(c['divisions'],[]) and 'Chelsea' not in sum(c['divisions'],[]),c['former'][0]['season']
    nav('クラブ史'); act('hs_tab','story'); act('hs_club'); wheel(1); assert g.locator('.chapter').count()==2 and 'ここで別れた章' in g.inner_text('main'); S('m05_midway')
    # the new club can finish a season
    nav('ホーム'); act('se_start'); assert g.evaluate('V')=='send'; print('midway ok')
    tap('次へ')
    for t in ['残りは入れずに次へ','次の選手']:
      if g.locator('button:visible',has_text=t).count(): tap(t)
    if g.evaluate('SE.step')==2: tap('次へ')
    def pickn(key,n):
      have=g.evaluate(f"(SE.{'down' if key[0]=='d' else 'up'}[{key[1]}]).length")
      loc=g.locator(f'[data-act=se_move][data-v^="{key}|"][aria-pressed=false]')
      for _ in range(n-have): loc.first.click()
    for i,k in enumerate([3,3,4]): pickn(f'd{i}',k); pickn(f'u{i}',k)
    tap('次へ'); tap('このシーズンを締めくくる'); g.locator('dialog button',has_text='締めくくる').click(); g.wait_for_timeout(300)
    n=st(); assert n['season']==3 and [e['n'] for e in n['past']]==[2] and len(n['former'])==1 and n['since']==2 and len(set(sum(n['divisions'],[])))==92,[n['season'],n['past']]
    act('go','settings'); assert g.locator('[data-act=mv_undo]').count()==0; nav('ホーム')
    nav('クラブ史'); act('hs_tab','story'); assert g.locator('.chapter').count()==2; act('hs_club'); wheel(0); assert g.locator('.chapter').count()>=1; act('hs_tab','data'); assert '監督の経歴' in g.inner_text('main'); S('m06_after'); print('season after move ok')
    assert g.evaluate("document.documentElement.scrollWidth")<=390
    print('errors',errs[:5]); b.close()
finally: srv.terminate()
