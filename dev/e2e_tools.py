import json,subprocess,time,os
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8768','-d','dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
os.makedirs('shots',exist_ok=True)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,service_workers='block'); cx.grant_permissions(['clipboard-read','clipboard-write']); g=cx.new_page(); errs=[]
    g.set_default_timeout(8000); g.on('pageerror',lambda e:errs.append(str(e))); g.route('**/fonts.*',lambda r:r.abort())
    S=lambda n:g.screenshot(path=f'shots/{n}.png',full_page=True)
    tap=lambda t:g.locator('button:visible',has_text=t).first.click()
    act=lambda a,v=None:g.locator(f'[data-act="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).first.click()
    st=lambda:g.evaluate("JSON.parse(JSON.stringify(S.careers[0]))")
    def wheel(i):
      g.locator('dialog.sheet .wheel').wait_for(); g.wait_for_timeout(100); g.evaluate(f"document.querySelector('dialog.sheet .wheel').scrollTop={i}*44"); g.wait_for_timeout(100); g.locator('dialog [data-w=ok]').click(); g.wait_for_timeout(80)
    g.goto('http://localhost:8768/'); g.wait_for_timeout(500)
    tap('新しいキャリア'); tap('Crystal Palace'); tap('このクラブで始める')
    tap('選手名鑑'); tap('まとめて登録'); g.fill('[data-in=text]','Y. Pino CAM 10 85 呼び名:ピノ\nJ. Mateta ST 14 83\nD. Henderson GK 1 83\n林 蓮 ST 9'); tap('読み取る'); tap('登録する')
    ids={x['name']:x['id'] for x in st()['players']}
    memo='''第1節 アーセナル H 2-1 ピノ2 MOM ピノ
第2節 チェルシー アウェイ ● 3-1 Mateta 45+2分 失点:パーマー 12分, 敵B
第3節マンU A 0ー0
FAカップ リーズ 1-1 PK4-3 林 88分(PK) メモ:劇的な勝利
第4節 Crystal Palace 2-0 Liverpool J. Mateta 10分 A:Y. Pino OG
第5節 Brighton 1-3 Crystal Palace ピノ ハットトリック
第6節 謎のクラブ H 1-0 だれか'''
    g.locator('nav button',has_text='ホーム').click(); tap('写真・メモから'); g.fill('[data-in=text]',memo); tap('読み取る'); S('k01_preview')
    R=g.evaluate('IM.rows')
    def chk(i,**kw):
      for k,v in kw.items(): assert R[i][k]==v,(i,k,R[i][k],v,R[i])
    chk(0,round=1,opp='Arsenal',ha='H',gf=2,ga=1,momName='Y. Pino'); assert [x['name'] for x in R[0]['goals']]==['Y. Pino','Y. Pino'],R[0]
    chk(1,opp='Chelsea',ha='A',gf=1,ga=3); assert R[1]['goals'][0]['name']=='J. Mateta' and R[1]['goals'][0]['min']=='45+2' and [x['name'] for x in R[1]['oppGoals']]==['パーマー','敵B'],R[1]
    chk(2,round=3,opp='Manchester United',ha='A',gf=0,ga=0)
    chk(3,comp='FAカップ',opp='Leeds United',pks=[4,3],note='劇的な勝利'); assert R[3]['goals'][0]['name']=='林 蓮' and R[3]['goals'][0]['kind']=='PK' and R[3]['goals'][0]['min']=='88',R[3]
    chk(4,opp='Liverpool',ha='H',gf=2,ga=0); assert R[4]['goals'][0]['astName']=='Y. Pino' and R[4]['goals'][1]['kind']=='OG',R[4]
    chk(5,opp='Brighton & Hove Albion',ha='A',gf=3,ga=1); assert len(R[5]['goals'])==3,R[5]
    chk(6,opp='',gf=1); assert g.locator('[data-act=im_save]').is_disabled(); print('memo ok')
    act('im_row','6'); g.locator('dialog button',has_text='この行を外す').click(); tap('件を保存する'); g.wait_for_timeout(200); assert len(st()['matches'])==6
    # same text again updates instead of duplicating
    act('im_open','matches'); g.fill('[data-in=text]','第1節 アーセナル H 4-1'); tap('読み取る'); assert g.locator('.upd').count()==1; tap('件を保存する'); m=st()['matches']; assert len(m)==6 and [x for x in m if x['opp']=='Arsenal'][0]['gf']==4; print('update ok'); S('k02_matches')
    # tap entry
    tap('結果を続けて入力'); assert g.evaluate('QK.round')==6; act('qk_opp'); wheel(1); act('qk_score','gf:2'); act('qk_score','ga:1'); act('qk_goal',ids['J. Mateta']); act('qk_goal',ids['J. Mateta']); act('qk_goal',ids['Y. Pino']); S('k03_quick'); tap('保存して次の試合へ')
    m=st()['matches'][-1]; assert m['round']==6 and m['gf']==2 and [x['name'] for x in m['goals']]==['J. Mateta','J. Mateta'] and g.evaluate('QK.round')==7 and g.evaluate('QK.ha')=='A'; print('quick ok')
    # transfers
    act('im_open') if g.locator('[data-act=im_open]').count() else g.locator('nav button',has_text='ホーム').click()
    g.locator('nav button',has_text='移籍').click(); act('im_open','transfers'); g.fill('[data-in=text]','加入 佐藤 ST 21歳 OVR72 €20M アーセナル\n退団 ピノ €35M レアル 冬\n放出 いない人'); tap('読み取る'); S('k04_tr'); R=g.evaluate('IM.rows')
    assert R[0]['name']=='佐藤' and R[0]['club']=='Arsenal' and R[0]['fee']==20 and R[1]['name']=='Y. Pino' and R[1]['club']=='Real Madrid' and R[1]['window']=='冬' and R[2]['error'],R
    act('im_row','2'); g.locator('dialog button',has_text='この行を外す').click(); tap('件を保存する'); c=st(); assert len(c['transfers'])==2 and {x['name']:x for x in c['players']}['Y. Pino']['left']; print('transfers ok')
    # table in Japanese + prompts
    g.locator('nav button',has_text='ホーム').click(); tap('写真・メモから'); act('im_type','table'); g.fill('[data-in=text]','アーセナル 26 7 5 80 30\nクリスタルパレス 20 10 8 60 40'); tap('読み取る'); assert len(st()['table']['rows'])==2
    g.locator('nav button',has_text='ホーム').click(); tap('写真・メモから')
    for t in ('matches','players','transfers','table'):
      act('im_type',t); act('im_copy'); g.wait_for_timeout(150); txt=g.evaluate('navigator.clipboard.readText()'); assert 'Crystal Palace' in txt and len(txt)>200,t
    S('k05_import'); print('prompt ok')
    assert g.evaluate("document.documentElement.scrollWidth")<=390
    print('errors',errs[:6]); b.close()
finally: srv.terminate()
