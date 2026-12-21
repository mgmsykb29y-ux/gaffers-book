import json,subprocess,time,os
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8765','-d','dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
os.makedirs('shots',exist_ok=True)
U='http://localhost:8765/'
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); cx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,accept_downloads=True); g=cx.new_page(); errs=[]
    g.on('pageerror',lambda e:errs.append(str(e))); g.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'fonts' not in m.text and 'ERR_' not in m.text else None)
    S=lambda n:g.screenshot(path=f'shots/{n}.png')
    tap=lambda t:g.locator('button:visible',has_text=t).first.click()
    st=lambda:g.evaluate("JSON.parse(JSON.stringify(S))")
    g.goto(U); g.wait_for_timeout(600); S('01_empty')
    # real club, mid career
    tap('新しいキャリア'); tap('Championship'); tap('Wrexham'); g.fill('[data-in=manager]','テスト監督'); tap('途中から'); g.select_option('[data-ch=season]','3'); S('02_new'); tap('このクラブで始める')
    g.wait_for_timeout(200); S('03_members')
    before=st()['careers'][0]['divisions']
    # swap: Wrexham up to Premier League
    g.locator('[data-act=swapa][data-v="Wrexham"]').click(); g.locator('[data-act=swapb][data-v="Burnley"]').click()
    d=st()['careers'][0]['divisions']; assert 'Wrexham' in d[0] and 'Burnley' in d[1] and [len(x) for x in d]==[20,24,24,24]
    # paste standings for Premier League (with game-style short names)
    g.locator('[data-act=ediv][data-v="0"]').click(); tap('順位表の文字を貼り付けて')
    pl=[x for x in d[0] if x not in('Wolverhampton Wanderers','West Ham United','Manchester United','Manchester City')]+['Coventry City','West Ham','Man Utd','Man City']
    g.fill('[data-in=text]','\n'.join(f'{i+1} {n} 38 10 8 20 38' for i,n in enumerate(pl))); tap('クラブを探す')
    assert g.locator('text=20 / 20').count()==1, g.locator('.sec').last.inner_text(); S('04_paste'); tap('この顔ぶれにする')
    d=st()['careers'][0]['divisions']; assert 'Coventry City' in d[0] and 'Wolverhampton Wanderers' not in d[0] and [len(x) for x in d]==[20,24,24,24] and len(set(sum(d,[])))==92
    tap('この内容でよい'); S('05_home')
    # past seasons
    tap('成績'); g.locator('[data-act=pedit][data-v="1"]').click(); g.select_option('[data-ch=pos]','2'); tap('Championship 優勝'); tap('FAカップ'); g.fill('[data-in=note]','<img src=x onerror=alert(1)>最高の1年'); S('06_past'); tap('保存する'); S('07_history')
    g.reload(); g.wait_for_timeout(700); c=st()['careers'][0]; assert c['season']==3 and c['past'][0]['position']==2 and c['manager']=='テスト監督'; print('persist ok')
    # fictional from League Two
    g.evaluate("go('list')"); tap('新しいキャリア'); tap('架空のクラブ'); tap('League Two'); tap('Walsall'); g.fill('[data-in=name]','Arsenal'); assert g.locator('#create').is_disabled(); g.fill('[data-in=name]','Minato FC'); tap('青'.strip()) if False else g.locator('[data-act=color][data-v="#1f5fbf"]').click(); S('08_own'); tap('このクラブで始める')
    c=st()['careers'][1]; assert 'Minato FC' in c['divisions'][3] and 'Walsall' not in sum(c['divisions'],[]) and c['season']==1; S('09_home_own'); print('fictional ok')
    # backup
    g.evaluate("go('settings')"); 
    with g.expect_download() as dl: tap('ファイルに書き出す')
    path='shots/backup.json'; dl.value.save_as(path); data=json.load(open(path)); assert len(data['careers'])==2
    tap('ライト'); S('10_settings_light'); tap('ホーム'); S('11_home_light'); g.evaluate("go('settings')"); tap('ダーク')
    # delete and restore
    tap('このキャリアを削除'); g.locator('dialog button',has_text='削除する').click(); g.wait_for_timeout(300); assert len(st()['careers'])==1
    tap('バックアップと設定'); g.set_input_files('[data-ch=import]',path); g.locator('dialog button',has_text='上書き').click(); g.wait_for_timeout(300); assert len(st()['careers'])==2; S('12_restored'); print('backup ok')
    # bad files
    open('shots/bad.json','w').write('{"app":"x"}'); tap('バックアップと設定'); g.set_input_files('[data-ch=import]','shots/bad.json'); g.wait_for_timeout(200); assert len(st()['careers'])==2
    # fresh device restore
    cx2=b.new_context(viewport={'width':390,'height':844}); h=cx2.new_page(); h.goto(U); h.wait_for_timeout(500); h.set_input_files('[data-ch=import]',path); h.wait_for_timeout(500); assert h.locator('.career').count()==2; print('fresh restore ok')
    # offline
    g.wait_for_function('navigator.serviceWorker.controller!==null',timeout=15000); cx.set_offline(True); g.reload(); g.wait_for_timeout(800); assert g.locator('.career').count()+g.locator('header.top').count()>0; print('offline ok')
    # trial build
    t=cx2.new_page(); t.goto('file:///home/claude/gaffers-book/dev/trial.html'); t.wait_for_timeout(500); t.screenshot(path='shots/13_trial.png'); print('trial', t.locator('.hero').count())
    print('errors',errs[:6]); b.close()
finally: srv.terminate()
