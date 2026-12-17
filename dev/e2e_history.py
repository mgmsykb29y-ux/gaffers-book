import json,subprocess,time,os
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8770','-d','dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
os.makedirs('shots',exist_ok=True)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,service_workers='block'); g=cx.new_page(); errs=[]; miss=[]
    g.set_default_timeout(8000); g.on('pageerror',lambda e:errs.append(str(e))); g.on('response',lambda r:r.status>=400 and miss.append(r.url)); g.route('**/fonts.*',lambda r:r.abort())
    def S(n,full=True):
      if full: g.evaluate("document.querySelectorAll('img[loading]').forEach(i=>i.loading='eager')"); g.wait_for_timeout(500)
      g.screenshot(path=f'shots/{n}.png',full_page=full)
    tap=lambda t:g.locator('button:visible',has_text=t).first.click()
    act=lambda a,v=None:g.locator(f'[data-act="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).first.click()
    nav=lambda t:g.locator('nav button',has_text=t).click()
    st=lambda:g.evaluate("JSON.parse(JSON.stringify(S.careers[0]))")
    g.goto('http://localhost:8770/'); g.wait_for_timeout(500)
    tap('新しいキャリア'); tap('Championship'); tap('Wrexham'); tap('このクラブで始める')
    S('h00_empty_home'); nav('クラブ史'); S('h00_empty_hist'); act('hs_tab','trophy'); act('hs_tab','data'); act('hs_tab','story'); print('empty ok')
    # two past seasons and a current one with data
    g.evaluate("""()=>{const c=S.careers[0];c.manager='山田';
      c.players=[{id:'aaaaaaaa1',nick:'',name:'P. Mullin',pos:'ST',subs:[],num:10,age:30,ageSeason:1,nat:'',height:null,foot:'',ovr:75,fee:null,attrs:[null,null,null,null,null,null],captain:true,legend:true,loan:false,posY:25,values:{},stats:{1:{apps:46,goals:28,assists:7,cs:0,rating:7.8},2:{apps:40,goals:19,assists:4,cs:0,rating:7.2}},left:null,away:false},
                 {id:'aaaaaaaa2',nick:'',name:'O. Palmer',pos:'CM',subs:[],num:8,age:26,ageSeason:1,nat:'',height:null,foot:'',ovr:70,fee:null,attrs:[null,null,null,null,null,null],captain:false,legend:false,loan:false,posY:25,values:{},stats:{1:{apps:44,goals:6,assists:15,cs:0,rating:7.4}},left:null,away:false}];
      c.season=3; const d=c.divisions; const up=(from,to)=>{const i=d[from].indexOf(c.club);const o=d[to][0];d[from][i]=o;d[to][0]=c.club}; up(1,0);
      c.past=[{n:1,division:1,position:2,w:28,d:9,l:9,gf:88,ga:45,trophies:['EFLカップ'],note:'夢の始まり。最終節で昇格を決めた。',awards:{mvp:'P. Mullin',top:'P. Mullin',assist:'O. Palmer',manager:true}},
              {n:2,division:0,position:9,w:15,d:11,l:12,gf:55,ga:50,trophies:['FAカップ'],note:'',awards:{mvp:'P. Mullin',top:'',assist:''}}];
      c.transfers=[{id:'tttttttt1',season:3,kind:'in',type:'完全',window:'夏',pid:'aaaaaaaa2',name:'O. Palmer',club:'Chelsea',fee:22,wage:null,created:1000}];
      let t=2000; const m=(o)=>c.matches.push({id:'mmmmmmm'+(t),created:t++,season:3,round:o.r,comp:'Premier League',ha:'H',opp:o.o,gf:o.f,ga:o.a,goals:Array.from({length:o.f},(_,i)=>({pid:'aaaaaaaa1',name:'P. Mullin',min:String(10+i*20),ast:null,astName:'',kind:''})),oppGoals:[],mom:null,momName:'P. Mullin',momRating:null,red:null,redName:'',special:!!o.s,note:o.s||'',et:false,pks:null,photo:false});
      m({r:1,o:'Arsenal',f:1,a:0});m({r:2,o:'Chelsea',f:2,a:1});m({r:3,o:'Liverpool',f:3,a:2,s:'アンフィールドではなく、ここで勝った。'});m({r:4,o:'Everton',f:0,a:0});m({r:5,o:'Manchester City',f:0,a:3});
      save(); render();}""")
    nav('ホーム'); S('h01_home'); S('h01_home_top',False)
    act('nw_all'); S('h02_news'); heads=g.locator('.headline').all_inner_texts(); print(len(heads),'articles'); 
    act('nw_filter','transfer'); assert g.locator('[data-act=nw_open]').count()==1; act('nw_filter','all')
    g.locator('[data-act=nw_open][data-v="m:mmmmmmm2002"]').click(); S('h03_article'); assert 'ハットトリック' in g.locator('article').inner_text()
    act('nw_edit'); g.fill('[data-in=title]','<b>忘れられない夜</b>'); tap('保存する'); assert '<b>忘れられない夜</b>' in g.locator('article h1').inner_text(); act('nw_reset'); assert '忘れ' not in g.locator('article h1').inner_text()
    act('nw_hide'); assert g.locator('[data-act=nw_open][data-v="m:mmmmmmm2002"]').count()==0; act('nw_restore'); assert g.locator('[data-act=nw_open][data-v="m:mmmmmmm2002"]').count()==1; print('news ok')
    act('nw_diary'); act('nw_phrase','0'); g.fill('[data-in=title]','初勝利の夜'); g.set_input_files('[data-ch=dphoto]','src/icon-192.png'); g.wait_for_timeout(400); tap('保存する'); g.wait_for_timeout(500); c=st(); d=c['diary'][0]; assert d['photo'] and '手応え' in d['text']; S('h04_diary')
    nav('クラブ史'); S('h05_story'); assert g.locator('.chapter').count()==3; act('hs_tab','trophy'); S('h06_trophy'); assert g.locator('.cabinet figure').count()==9 and g.locator('.hall button').count()==1; act('hs_tab','data'); S('h07_data'); assert '46' and g.locator('.table.seasons>div').count()==4
    # past season editing from the story tab
    act('hs_tab','story'); act('pedit','2'); tap('保存する'); assert [x for x in st()['past'] if x['n']==2][0]['w']==15; print('history ok')
    # manual totals
    act('hs_tab','data'); act('hs_totals')
    for i in range(3):
      g.locator('dialog.sheet .wheel').wait_for(); g.wait_for_timeout(150)
      if i==0: g.evaluate("document.querySelector('dialog.sheet .wheel').scrollTop=100*44"); g.wait_for_timeout(150)
      g.locator('dialog [data-w=ok]').click(); g.wait_for_timeout(150)
    assert st()['mgrAdj']=={'w':54,'d':0,'l':0},st()['mgrAdj']; print('totals ok')
    # backup keeps diary
    with g.expect_download() as dl:
      g.evaluate("navigator.canShare=undefined"); nav('ホーム'); act('go','settings'); act('export')
    path=dl.value.path(); data=json.load(open(path)); assert any(k.endswith(':d'+d['id']) for k in data['photos'])
    r=g.evaluate("t=>{const x=clean(JSON.parse(t).careers[0]);return [x.diary.length,x.mgrAdj.w,x.matches[0].created,x.diary[0].photo]}",open(path).read()); assert r[0]==1 and r[1]==54 and r[2]==2000 and r[3],r; print('backup ok')
    g.evaluate("S.theme='light';render()"); nav('クラブ史'); act('hs_tab','data'); S('h08_light')
    assert g.evaluate("document.documentElement.scrollWidth")<=390
    print('errors',errs[:5],'missing',miss[:5]); b.close()
finally: srv.terminate()
