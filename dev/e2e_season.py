import json,subprocess,time,os,base64
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8767','-d','dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
os.makedirs('shots',exist_ok=True)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); cx=b.new_context(viewport={'width':390,'height':844},has_touch=True,accept_downloads=True,service_workers='block'); g=cx.new_page(); errs=[]
    g.set_default_timeout(8000); g.on('pageerror',lambda e:errs.append(str(e))); g.route('**/fonts.*',lambda r:r.abort())
    S=lambda n,full=True:g.screenshot(path=f'shots/{n}.png',full_page=full)
    tap=lambda t:g.locator('button:visible',has_text=t).first.click()
    act=lambda a,v=None:g.locator(f'[data-act="{a}"]'+(f'[data-v="{v}"]' if v is not None else '')).first.click()
    st=lambda:g.evaluate("JSON.parse(JSON.stringify(S.careers[0]))")
    def choose(label):
      g.locator('dialog.sheet .wheel').wait_for(); g.wait_for_timeout(100)
      i=g.evaluate("(l)=>[...document.querySelectorAll('dialog.sheet .wheel button')].findIndex(b=>b.textContent===l||b.textContent.endsWith('　'+l))",label); assert i>=0,label
      g.evaluate(f"document.querySelector('dialog.sheet .wheel').scrollTop={i}*44"); g.wait_for_timeout(100); g.locator('dialog [data-w=ok]').click(); g.wait_for_timeout(80)
    g.goto('http://localhost:8767/'); g.wait_for_timeout(500)
    tap('新しいキャリア'); tap('Championship'); tap('Wrexham'); tap('このクラブで始める')
    tap('選手名鑑'); tap('まとめて登録')
    g.fill('[data-in=text]','A GK 1 29 75 スペイン 192cm 右利き 価値€12M 能力80/70/60/85/50/75 出場3\nB ST 9 24 80 移籍金€500K キャプテン\nC CM 8 22歳 OVR72 国籍:架空国 レンタル\nD CB 5 30 70'); tap('読み取る'); S('s00_bulk'); tap('登録する')
    c=st(); A,B,C,D=c['players']; assert A['nat']=='スペイン' and A['height']==192 and A['foot']=='右' and A['values']['1']==12 and A['attrs']==[80,70,60,85,50,75] and A['stats']['1']['apps']==3 and A['age']==29 and A['ovr']==75, A
    assert B['fee']==0.5 and B['captain'] and C['age']==22 and C['ovr']==72 and C['nat']=='架空国' and C['loan'],(B,C); print('bulk extras ok')
    # match
    g.locator('nav button',has_text='試合').click(); tap('試合を記録'); act('mx_opp'); choose('Birmingham City') if 'Birmingham City' in c['divisions'][1] else choose(c['divisions'][1][0] if c['divisions'][1][0]!='Wrexham' else c['divisions'][1][1])
    for _ in range(2): act('mx_score','gf:1')
    act('mx_score','ga:1')
    act('mx_g','0:pid'); choose('B'); act('mx_g','0:min'); g.locator('dialog [data-w=tab][data-v="2"]').click(); choose('90+3分'); act('mx_g','0:ast'); choose('C'); act('mx_g','0:kind'); choose('PK')
    g.fill('[data-in=opp0]','敵の人'); act('mx_mom'); choose('B'); act('mx_special'); g.fill('[data-in=note]','<b>最高</b>')
    png=g.evaluate("(()=>{const c=document.createElement('canvas');c.width=900;c.height=500;const x=c.getContext('2d');x.fillStyle='#264';x.fillRect(0,0,900,500);return c.toDataURL('image/png').split(',')[1]})()")
    open('shots/m.png','wb').write(base64.b64decode(png)); g.set_input_files('[data-ch=mphoto]','shots/m.png'); g.wait_for_timeout(400); S('s01_match'); tap('保存する'); g.wait_for_timeout(200)
    m=st()['matches'][0]; assert m['gf']==2 and m['ga']==1 and m['goals'][0]=={**m['goals'][0],'name':'B','min':'90+3','astName':'C','kind':'PK'} and m['oppGoals'][0]['name']=='敵の人' and m['photo'],m; S('s02_matches'); print('match ok')
    # cup with extra time and penalties
    tap('試合を記録'); act('mx_comp'); choose('FAカップ'); act('mx_opp'); choose('Arsenal'); act('mx_et'); act('mx_pkt'); act('mx_pks','0:1'); tap('保存する'); assert st()['matches'][1]['pks']==[1,0]
    # table
    tap('順位表'); c=st(); clubs=c['divisions'][1]
    lines=[f'{i+1} {n} {46-i} 0 {i} {90-i} {30+i}' for i,n in enumerate(sorted(clubs,key=lambda n:(n!='Wrexham',n)))]
    tap('順位表の文字を貼り付ける'); g.fill('[data-in=table]','\n'.join(lines)); tap('読み取る'); c=st(); assert len(c['table']['rows'])==24,len(c['table']['rows']); assert c['table']['rows']['Wrexham']==[46,0,0,90,30]; S('s03_table')
    act('tb_row','Wrexham'); act('tb_step','1:1'); act('tb_step','0:-1'); tap('決定'); assert st()['table']['rows']['Wrexham']==[45,1,0,90,30]
    # game style line P W D L GF GA GD PTS
    assert g.evaluate("parseTable(active(), '3 Wrexham 46 30 10 6 80 40 +40 100')")=={'Wrexham':[30,10,6,80,40]}; print('table ok')
    # transfers
    g.locator('nav button',has_text='移籍').click(); tap('＋ 加入'); g.fill('[data-in=name]','新加入'); act('tr_f','pos'); choose('LW'); act('tr_f','fee'); g.locator('dialog [data-w=manual]').click(); g.fill('dialog [data-w=num]','20'); g.locator('dialog [data-w=ok]').click(); tap('保存する')
    tap('＋ 退団'); act('tr_f','pid'); choose('D'); act('tr_f','fee'); g.locator('dialog [data-w=manual]').click(); g.fill('dialog [data-w=num]','35'); g.locator('dialog [data-w=ok]').click(); tap('保存する')
    tap('＋ 退団'); tap('レンタル'); act('tr_f','pid'); choose('A'); tap('保存する')
    c=st(); P={x['name']:x for x in c['players']}; assert P['D']['left']['type']=='完全' and P['A']['away'] and P['新加入']['fee']==20; S('s04_transfers'); assert g.locator('text=+€15M').count()==1
    act('tr_open',c['transfers'][1]['id']); tap('この移籍を消す'); g.locator('dialog button',has_text='消す').click(); g.wait_for_timeout(200); assert {x['name']:x for x in st()['players']}['D']['left'] is None; print('transfer ok')
    # season end
    g.locator('nav button',has_text='ホーム').click(); S('s05_home'); act('se_start'); c=st()
    assert g.evaluate('SE.position')==1 and g.evaluate('SE.w')==45
    act('se_cup','FAカップ'); choose('優勝'); act('se_award','mvp'); choose('B'); act('se_mgr'); g.fill('[data-in=note]','昇格！'); S('s06_end1'); tap('次へ')
    assert g.locator('text=タップで反映').count()==0; act('sinc','apps'); tap('次の選手')   # GK A is away, so first is D
    g.locator('[data-act=se_apply]').click() if g.locator('[data-act=se_apply]').count() else None; S('s07_end2')
    # reload keeps the draft
    g.reload(); g.wait_for_timeout(600); act('se_start'); assert g.evaluate('SE.step')==2 and g.evaluate('SE.cups["FAカップ"]')=='優勝'; print('season draft ok')
    tap('残りは入れずに次へ'); S('s08_end3')
    d=c['divisions']
    assert g.evaluate('SE.up[0].length')==2 and g.evaluate('SE.down[1].length')==3
    def pickn(key,n):
      have=g.evaluate(f"(SE.{'down' if key[0]=='d' else 'up'}[{key[1]}]).length")
      loc=g.locator(f'[data-act=se_move][data-v^="{key}|"][aria-pressed=false]')
      for _ in range(n-have): loc.first.click()
    for i,k in enumerate([3,3,4]): pickn(f'd{i}',k); pickn(f'u{i}',k)
    assert g.locator('button',has_text='次へ').count()==1; tap('次へ'); S('s09_end4'); tap('このシーズンを締めくくる'); g.locator('dialog button',has_text='締めくくる').click(); g.wait_for_timeout(300)
    n=st(); assert n['season']==2 and 'Wrexham' in n['divisions'][0] and [len(x) for x in n['divisions']]==[20,24,24,24] and len(set(sum(n['divisions'],[])))==92
    e=n['past'][0]; assert e['position']==1 and e['division']==1 and 'Championship 優勝' in e['trophies'] and 'FAカップ' in e['trophies'] and e['awards']['mvp']=='B' and len(e['table'])==24
    P={x['name']:x for x in n['players']}; assert P['C']['left']['type']=='レンタル満了' and not P['A']['away'] and n['table'] is None
    assert g.evaluate("ageOf(active(), active().players.find(p=>p.name==='B'))")==25; S('s10_home2'); g.locator('nav button',has_text='クラブ史').click(); S('s11_hist'); print('season end ok')
    # backup round trip on fresh device
    g.locator('nav button',has_text='ホーム').click(); tap('設定')
    with g.expect_download() as dl: tap('ファイルに書き出す')
    dl.value.save_as('shots/bk3.json')
    cx2=b.new_context(viewport={'width':390,'height':844},service_workers='block'); h=cx2.new_page(); h.route('**/fonts.*',lambda r:r.abort()); h.goto('http://localhost:8767/'); h.wait_for_timeout(500); h.set_input_files('[data-ch=import]','shots/bk3.json'); h.wait_for_timeout(800)
    r=h.evaluate("JSON.parse(JSON.stringify(S.careers[0]))")
    for k in ('matches','transfers','past','divisions','season'): assert r[k]==n[k],(k,r[k],n[k])
    assert h.evaluate('Object.keys(PHOTOS).length')==1; print('restore ok')
    # undo
    tap('直前のシーズン終了を取り消す'); g.locator('dialog button',has_text='取り消す').click(); g.wait_for_timeout(300); u=st(); assert u['season']==1 and u['divisions']==d; print('undo ok')
    # German playoff and reserve rule
    tap('‹ 戻る') if g.locator('.back').count() else None
    g.evaluate("go('list')"); tap('新しいキャリア'); tap('Germany') if False else act('country','ger'); tap('3. Liga'); g.locator('.club').first.click(); tap('このクラブで始める')
    act('se_start'); tap('次へ'); tap('次へ'); assert g.locator('[data-act=se_move][data-v="u1|VfB Stuttgart II"]').count()==0; act('se_po','1'); assert g.locator('text=0 / 3').count()==2; S('s12_ger'); print('germany ok')
    assert g.evaluate("document.documentElement.scrollWidth")<=390
    print('errors',errs[:6]); b.close()
finally: srv.terminate()
