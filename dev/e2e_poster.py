import subprocess,time,base64
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8776','-d','dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,service_workers='block'); g=cx.new_page(); errs=[]
    g.set_default_timeout(8000); g.on('pageerror',lambda e:errs.append(str(e))); g.route('**/fonts.*',lambda r:r.abort())
    tap=lambda t:g.locator('button:visible',has_text=t).first.click()
    g.goto('http://localhost:8776/'); g.wait_for_timeout(500)
    tap('新しいキャリア'); tap('Crystal Palace'); tap('このクラブで始める')
    g.evaluate("go('players')"); tap('まとめて登録'); g.fill('[data-in=text]','Y. Pino CAM 10 85\nJ. Mateta ST 14 83\nD. Henderson GK 1 83'); tap('読み取る'); tap('登録する')
    g.evaluate("go('home')"); tap('写真・メモから'); tap('試合の詳細')
    g.fill('[data-in=text]','''試合 第15節 Norwich City A 2-1 日付:2027-12-08 形:4-3-3 得点:Mateta 23分 A:Pino Pino 70分
先発 1 Henderson GK, 10 Pino CAM(C), 14 Mateta ST
ベンチ 22 Bertrand'''); tap('読み取る'); tap('件を保存する')
    for t,idx in (('xi',0),('goal',0),('milestone',0)):
      if t=='milestone':
        g.evaluate("for(let i=0;i<60;i++)S.careers[0].matches.push({...S.careers[0].matches[0],id:'zz'+i,goals:[],oppGoals:[],lineup:[]})")
      g.evaluate(f"CD.type='{t}';CD.id=null;CD.bg=1;go('cards')"); g.evaluate("buildCard(active())"); g.wait_for_timeout(1500)
      assert g.evaluate("!!CD.url"),t
      u=g.evaluate("(async()=>{const c=active();const it=cardItems(c,CD.type);const cv=await drawCard(c,CD.type,it[0][2],1);return cv.toDataURL('image/png')})()")
      open(f'shots/poster_{t}.png','wb').write(base64.b64decode(u.split(',')[1]))
    print('errors',errs)
finally: srv.terminate()
