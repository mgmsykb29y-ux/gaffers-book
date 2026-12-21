import json,subprocess,time,os,base64
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8766','-d','dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
os.makedirs('shots',exist_ok=True)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,accept_downloads=True,service_workers='block'); g=cx.new_page(); errs=[]
    g.on('pageerror',lambda e:errs.append(str(e)))
    g.route('**/fonts.*',lambda r:r.abort())
    S=lambda n,full=False:g.screenshot(path=f'shots/{n}.png',full_page=full)
    tap=lambda t:g.locator('button:visible',has_text=t).first.click()
    st=lambda:g.evaluate("JSON.parse(JSON.stringify(S))")
    def wheel(i):
      g.locator('dialog.sheet .wheel').wait_for(); g.wait_for_timeout(120)
      g.evaluate(f"document.querySelector('dialog.sheet .wheel').scrollTop={i}*44"); g.wait_for_timeout(120); g.locator('dialog [data-w=ok]').click(); g.wait_for_timeout(80)
    g.goto('http://localhost:8766/'); g.wait_for_timeout(500)
    tap('新しいキャリア'); tap('Championship'); tap('Wrexham'); tap('このクラブで始める')
    tap('選手名鑑'); S('p01_empty')
    tap('選手を追加'); g.fill('[data-in=name]','林 蓮'); g.locator('.pitch [data-v=ST]').click(); tap('サブを選ぶ'); g.locator('.pitch [data-v=LW]').click()
    g.locator('[data-v=num]').click(); wheel(9); g.locator('[data-act=pfield][data-v=age]').click(); wheel(7)  # 21歳
    g.locator('[data-act=pfield][data-v=ovr]').click(); wheel(45)  # 84
    g.locator('[data-act=pfield][data-v=value]').click(); g.locator('dialog [data-w=manual]').click(); g.fill('dialog [data-w=num]','42.75'); g.locator('dialog [data-w=ok]').click()
    g.locator('[data-act=pfield][data-v=nat]').click(); g.locator('dialog [data-w=edit]').click(); g.fill('dialog [data-w=new]','架空国'); g.locator('dialog [data-w=add]').click(); g.wait_for_timeout(150); g.locator('dialog [data-w=ok]').click(); g.wait_for_timeout(100)
    for i,v in enumerate([86,84,72,83,38,70]): g.locator(f'[data-v=attr{i}]').click(); wheel(v)
    # draft survives reload
    g.reload(); g.wait_for_timeout(600); tap('選手'); tap('選手を追加'); assert g.input_value('[data-in=name]')=='林 蓮'; print('draft ok')
    S('p02_form',True); tap('登録する'); g.wait_for_timeout(200)
    pl=st()['careers'][0]['players'][0]; assert pl['num']==9 and pl['age']==21 and pl['ovr']==84 and pl['values']['1']==42.75 and pl['nat']=='架空国' and pl['attrs']==[86,84,72,83,38,70] and pl['subs']==['LW'], pl
    # stats
    tap('成績を入力'); 
    for _ in range(3): g.locator('[data-act=sinc][data-v=apps]').click()
    g.locator('[data-act=swheel][data-v=goals]').click(); wheel(17)
    g.locator('[data-act=swheel][data-v=rating]').click(); wheel(40)  # 7.9
    S('p03_stats'); tap('保存する')
    pl=st()['careers'][0]['players'][0]; assert pl['stats']['1']=={'apps':3,'goals':17,'assists':0,'rating':7.9,'cs':0},pl['stats']
    # photo
    png=g.evaluate("(()=>{const c=document.createElement('canvas');c.width=600;c.height=900;const x=c.getContext('2d');x.fillStyle='#246';x.fillRect(0,0,600,900);x.fillStyle='#d9a';x.beginPath();x.arc(300,300,150,0,7);x.fill();return c.toDataURL('image/png').split(',')[1]})()")
    open('shots/face.png','wb').write(base64.b64decode(png)); g.set_input_files('[data-ch=pphoto]','shots/face.png'); g.wait_for_timeout(600); S('p04_player',True)
    # bulk
    tap('選手'); tap('まとめて登録'); g.fill('[data-in=text]','佐藤 健 GK 1 29 80\nJames O’Brien CB/RB 4 26 78\n高橋 CM/CDM 8 24 79\nマルコ CF 11 19\n名無しの人 20\n林 蓮 ST 9'); tap('読み取る'); S('p05_bulk')
    assert g.locator('text=ポジション未選択が1人').count()==1 and g.locator('.upd').count()==1
    g.locator('[data-act=bedit]',has_text='名無し').click(); g.locator('.pitch [data-v=LB]').click(); tap('完了'); tap('更新する'); g.wait_for_timeout(200)
    assert len(st()['careers'][0]['players'])==6 and st()['careers'][0]['players'][0]['subs']==['LW'] and st()['careers'][0]['players'][0]['ovr']==84
    S('p06_list',True); g.locator('[data-act=pgroup][data-v=DF]').click(); g.locator('[data-act=ppos][data-v=RB]').click(); assert g.locator('.prow').count()==1
    g.locator('[data-act=pgroup][data-v=""]').click(); tap('並べ替え'); wheel(1); S('p08_sorted')
    g.locator('.prow',has_text='佐藤').click(); tap('成績を入力'); assert g.locator('[data-v=cs]').count()>0; tap('戻る')
    # reload keeps photo
    g.reload(); g.wait_for_timeout(700); tap('選手'); assert g.locator('.face img').count()==1; print('photo persist ok')
    # backup and restore on fresh device
    tap('ホーム'); g.evaluate("go('settings')")
    with g.expect_download() as dl: tap('ファイルに書き出す')
    dl.value.save_as('shots/bk2.json'); d=json.load(open('shots/bk2.json')); assert len(d['photos'])==1
    cx2=b.new_context(viewport={'width':390,'height':844},service_workers='block'); h=cx2.new_page(); h.route('**/fonts.*',lambda r:r.abort()); h.goto('http://localhost:8766/'); h.wait_for_timeout(500); h.set_input_files('[data-ch=import]','shots/bk2.json'); h.wait_for_timeout(800)
    s2=h.evaluate("JSON.parse(JSON.stringify(S))"); a=st()['careers'][0]['players']; bb=s2['careers'][0]['players']
    assert [x['name'] for x in a]==[x['name'] for x in bb] and h.evaluate("Object.keys(PHOTOS).length")==1
    for x,y in zip(a,bb):
      for k in ('pos','subs','num','age','ovr','stats','values','attrs','nat'): assert x.get(k)==y.get(k),(k,x.get(k),y.get(k))
    print('restore ok')
    # schema1 data (stage 1) still opens
    h.evaluate("(async()=>{const o=JSON.parse(JSON.stringify(S));delete o.drafts;delete o.nations;o.schema=1;o.careers.forEach(c=>delete c.players);await dbSet('state',o)})()"); h.wait_for_timeout(300); h.reload(); h.wait_for_timeout(600)
    h.locator('nav button',has_text='選手').click(); assert h.locator('text=まだ選手がいません').count()==1; print('old data ok')
    # delete player, light theme
    g.locator('nav button',has_text='選手').click(); g.locator('.prow',has_text='林').click(); g.locator('[data-act=pmenu]').click(); tap('この選手を削除'); g.locator('dialog button',has_text='削除する').click(); g.wait_for_timeout(300); assert len(st()['careers'][0]['players'])==5 and g.evaluate("Object.keys(PHOTOS).length")==0
    tap('ホーム'); g.evaluate("go('settings')"); tap('ライト'); tap('選手'); S('p09_light')
    g.locator('.prow').first.click(); S('p10_light_player',True)
    assert g.evaluate("document.documentElement.scrollWidth")<=390
    print('errors',errs[:6]); b.close()
finally: srv.terminate()
