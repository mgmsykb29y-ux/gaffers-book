import subprocess,time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8777','-d','dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,service_workers='block'); g=cx.new_page(); errs=[]
    g.set_default_timeout(8000); g.on('pageerror',lambda e:errs.append(str(e))); g.route('**/fonts.*',lambda r:r.abort())
    S=lambda n:g.screenshot(path=f'shots/{n}.png',full_page=True)
    tap=lambda t:g.locator('button:visible',has_text=t).first.click()
    g.goto('http://localhost:8777/'); g.wait_for_timeout(500)
    tap('新しいキャリア'); tap('Crystal Palace'); tap('このクラブで始める')
    g.evaluate("go('players')"); tap('まとめて登録'); g.fill('[data-in=text]','Y. Pino CAM 10 85 23歳\nJ. Mateta ST 14 83'); tap('読み取る'); tap('登録する')
    memo='''第1節 アーセナル H 1-0 Pino 90分
第2節 チェルシー A 0-1
第3節 リーズ H 0-0
第4節 ブライトン A 0-2
第5節 チェルシー H 3-0 Mateta ハットトリック
第6節 マンU A 1-0 Pino 10分'''
    g.evaluate("go('home')"); tap('写真・メモから'); g.fill('[data-in=text]',memo); tap('読み取る'); tap('件を保存する')
    g.evaluate("S.careers[0].matches.forEach((m,i)=>{m.date=(i==0?'2026-12-03':'2027-12-0'+(i+1))});save();go('home')"); g.wait_for_timeout(300)
    t=g.inner_text('main'); S('i01_home'); print(t[:600].replace('\n',' | '))
    assert 'このペースなら' in t and '転機の試合' in t and '1年前の今日' in t
    # 成長ログ
    pid=g.evaluate("S.careers[0].players[0].id")
    g.evaluate(f"PID='{pid}';PT='stats';go('player')"); assert '成長ログ' in g.inner_text('main')
    g.evaluate("S.careers[0].players[0].ovrs={1:80};S.careers[0].players[0].values={1:10};save();render(true)"); assert '80' in g.inner_text('.growth'); S('i02_growth')
    g.evaluate("go('cards')"); print('errors',errs)
finally: srv.terminate()
