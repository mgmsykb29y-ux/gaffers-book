import subprocess,time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8775','-d','dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,service_workers='block'); cx.grant_permissions(['clipboard-read','clipboard-write']); g=cx.new_page(); errs=[]
    g.set_default_timeout(8000); g.on('pageerror',lambda e:errs.append(str(e))); g.route('**/fonts.*',lambda r:r.abort())
    S=lambda n:g.screenshot(path=f'shots/{n}.png',full_page=True)
    tap=lambda t:g.locator('button:visible',has_text=t).first.click()
    st=lambda:g.evaluate("JSON.parse(JSON.stringify(S.careers[0]))")
    g.goto('http://localhost:8775/'); g.wait_for_timeout(500)
    tap('新しいキャリア'); tap('Crystal Palace'); tap('このクラブで始める')
    g.evaluate("go('players')"); tap('まとめて登録'); g.fill('[data-in=text]','Y. Pino CAM 10 85\nJ. Mateta ST 14 83\nD. Henderson GK 1 83'); tap('読み取る'); tap('登録する')
    g.evaluate("go('social')"); assert '試合を記録すると' in g.inner_text('main')
    g.evaluate("go('home')"); tap('写真・メモから'); g.fill('[data-in=text]','第1節 アーセナル H 2-0 Pino 10分 Mateta 88分 A:Pino MOM Pino\n第2節 チェルシー A 3-0 Mateta ハットトリック\n第3節 リーズ H 1-0 Pino 90分'); tap('読み取る'); tap('件を保存する')
    g.evaluate("go('social')"); t=g.inner_text('main'); S('n01_social'); assert 'FULL TIME' in t or '勝' in t,t
    assert g.locator('.post').count()>=4; assert '3連勝' in t,t
    tap('公式'); assert g.locator('.post.fan').count()==0
    g.locator('[data-act=sn_like]').first.click(); assert '♥' in g.inner_text('.post')
    tap('ファン'); assert g.locator('.post.fan').count()>=1
    g.evaluate("navigator.clipboard.writeText('')"); tap('AIで投稿を作り直す'); cl=g.evaluate("navigator.clipboard.readText()"); assert '1-0' in cl and 'Pino' in cl,cl
    g.evaluate("SNF='all';SNM=S.careers[0].matches[0].id;go('social')"); tap('貼り付ける'); g.locator('dialog textarea').fill('公式: 開幕戦勝利！\n選手 Pino: 最高の夜\nファン ミツオ: 泣いた'); g.locator('dialog button[value=ok]').click(); g.wait_for_timeout(200)
    assert g.locator('.post').count()==3 and '泣いた' in g.inner_text('main'),g.inner_text('main')
    assert st()['matches'][0]['sns'][0]['who']=='official'
    tap('自動の投稿に戻す'); assert g.locator('.post').count()>=4
    g.evaluate("go('news')"); g.locator('.lead,.nrow').first.click(); tap('AIで書き直す依頼文'); 
    print('errors',errs)
finally: srv.terminate()
