import json,subprocess,time,os
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8774','-d','dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,service_workers='block'); g=cx.new_page(); errs=[]
    g.set_default_timeout(8000); g.on('pageerror',lambda e:errs.append(str(e))); g.route('**/fonts.*',lambda r:r.abort())
    S=lambda n:g.screenshot(path=f'shots/{n}.png',full_page=True)
    tap=lambda t:g.locator('button:visible',has_text=t).first.click()
    act=lambda a,v=None:g.locator(f'[data-act="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).first.click()
    st=lambda:g.evaluate("JSON.parse(JSON.stringify(S.careers[0]))")
    g.goto('http://localhost:8774/'); g.wait_for_timeout(500)
    tap('新しいキャリア'); tap('Crystal Palace'); tap('このクラブで始める')
    g.evaluate("go('players')"); tap('まとめて登録'); g.fill('[data-in=text]','Y. Pino CAM 10 85\nJ. Mateta ST 14 83\nD. Henderson GK 1 83\nT. Mitchell CB 3 80'); tap('読み取る'); tap('登録する')
    # 手入力：先発に入れる
    g.evaluate("go('matches')"); g.wait_for_timeout(300); tap('くわしく1試合'); g.wait_for_timeout(300); print('E',errs,'V',g.evaluate('V'),g.evaluate('MF===null')); g.evaluate("MF.opp='Arsenal';MF.gf=1;MF.ga=0;render(true)")
    assert g.locator('.lurow').count()==4
    g.locator('[data-act=lu_cycle]').first.click(); g.locator('[data-act=lu_cycle]').first.click(); # 先発→ベンチ
    assert g.evaluate("MF.lineup.length")==1 and g.evaluate("MF.lineup[0].st")==False
    g.locator('[data-act=lu_cycle]').first.click(); assert g.evaluate("MF.lineup.length")==0
    g.locator('[data-act=lu_cycle]').first.click(); g.locator('[data-act=lu_card]').first.click(); g.locator('[data-act=lu_cap]').first.click()
    assert g.evaluate("MF.lineup[0].card")=='Y' and g.evaluate("MF.lineup[0].cap")==True
    g.fill('[data-in=date]','2027-12-08'); S('l01_form'); tap('保存する')
    m=st()['matches'][0]; assert m['date']=='2027-12-08' and m['lineup'][0]['st'] and m['lineup'][0]['card']=='Y',m
    print('form ok')
    # 取り込み
    memo='''試合 第15節 Norwich City A 0-1 日付:2027-12-08 形:3-4-2-1 得点:Mateta 23分
先発 1 Henderson GK, 3 Mitchell CB, 10 Pino CAM(C), 14 Mateta ST, 9 Smith ST
ベンチ 22 Bertrand
交代 60分 Mitchell→Bertrand
カード Pino Y 35分
評価 Mateta 8.2, Pino 7.1'''
    g.evaluate("go('import')"); tap('試合の詳細'); g.fill('[data-in=text]',memo); tap('読み取る'); S('l02_preview')
    R=g.evaluate('IM.rows'); r=R[0]; assert r['opp']=='Norwich City' and r['form']=='3-4-2-1' and r['date']=='2027-12-08',r
    lu=r['lineup']; assert len(lu)==6 and sum(e['st'] for e in lu)==5,lu
    by={e['name']:e for e in lu}; assert by['T. Mitchell']['off']==60,lu
    assert any(e['cap'] for e in lu) and any(e['rating']==8.2 for e in lu) and any(e['card']=='Y' for e in lu)
    tap('件を保存する')
    c=st(); mm=[x for x in c['matches'] if x['opp']=='Norwich City'][0]; assert mm['lineup'] and mm['round']==15 and mm['mom'],mm
    assert [e for e in mm['lineup'] if e['name']=='Bertrand'][0]['on']==60
    print('import ok')
    # 選手ページ
    pid=[x for x in c['players'] if x['name']=='J. Mateta'][0]['id']
    g.evaluate(f"PID='{pid}';PT='matches';go('player')"); t=g.inner_text('main'); assert 'Norwich City' in t and '先発' in t and '8.2' in t,t; S('l03_player')
    g.evaluate("PT='profile';render(true)"); assert '1' in g.inner_text('.statcard'); S('l04_prof')
    # 取り込み用の依頼文
    pr=g.evaluate("aiPrompt(active(),'detail')"); assert '先発' in pr and 'J. Mateta' in pr
    # バックアップの往復
    g.evaluate("go('settings')"); data=g.evaluate("JSON.stringify(S)"); assert 'lineup' in data
    print('errors',errs)
finally: srv.terminate()
