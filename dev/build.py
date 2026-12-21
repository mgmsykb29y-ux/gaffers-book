import json,base64,hashlib,os,shutil
src='src'; d=json.load(open('leagues.json'))
leagues='window.LEAGUES='+json.dumps(d,ensure_ascii=False,separators=(',',':'))+';\n'
css=open(f'{src}/app.css').read(); js=open(f'{src}/players.js').read()+open(f'{src}/season.js').read()+open(f'{src}/lineup.js').read()+open(f'{src}/social.js').read()+open(f'{src}/poster.js').read()+open(f'{src}/insight.js').read()+open(f'{src}/tools.js').read()+open(f'{src}/history.js').read()+open(f'{src}/finish.js').read()+open(f'{src}/sync.js').read()+open(f'{src}/move.js').read()+open(f'{src}/app.js').read()
FONT='<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Noto+Serif+JP:wght@900&family=Shippori+Mincho+B1:wght@800&family=Noto+Sans+JP:wght@400;700&display=swap">'
os.makedirs('dist',exist_ok=True)
files=['app.css','players.js','season.js','lineup.js','social.js','poster.js','insight.js','tools.js','history.js','finish.js','sync.js','move.js','app.js','icon-180.png','icon-192.png','icon-512.png','head-list.jpg','head-home.jpg','head-new.jpg','head-hist.jpg']
for f in files: shutil.copy(f'{src}/{f}',f'dist/{f}')
open('dist/leagues.js','w').write(leagues)
html=f'''<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com https://api.github.com">
<title>Gaffer's Book</title>
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Gaffer's Book">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="theme-color" content="#08080b">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="manifest" href="manifest.webmanifest">
{FONT}
<link rel="stylesheet" href="app.css">
</head><body>
<div id="app"></div><div id="toast" role="status"></div>
<script src="leagues.js"></script>
<script src="players.js"></script>
<script src="season.js"></script>
<script src="lineup.js"></script>
<script src="social.js"></script>
<script src="poster.js"></script>
<script src="insight.js"></script>
<script src="tools.js"></script>
<script src="history.js"></script>
<script src="finish.js"></script>
<script src="sync.js"></script>
<script src="move.js"></script>
<script src="app.js"></script>
</body></html>
'''
open('dist/index.html','w').write(html)
json.dump({'name':"Gaffer's Book",'short_name':"Gaffer's Book",'start_url':'./','scope':'./','display':'standalone','background_color':'#08080b','theme_color':'#08080b','lang':'ja',
 'icons':[{'src':'icon-192.png','sizes':'192x192','type':'image/png'},{'src':'icon-512.png','sizes':'512x512','type':'image/png'}]},open('dist/manifest.webmanifest','w'),ensure_ascii=False)
assets=['./','index.html','manifest.webmanifest','leagues.js']+files
shutil.copytree(f'{src}/art','dist/art',dirs_exist_ok=True)
arts=sorted(os.path.relpath(os.path.join(d,f),'dist').replace(os.sep,'/') for d,_,fs in os.walk('dist/art') for f in fs)
ah=hashlib.sha256(b''.join(open('dist/'+a,'rb').read() for a in arts)).hexdigest()[:10]
h=hashlib.sha256(b''.join(open('dist/'+a,'rb').read() for a in assets if a!='./')).hexdigest()[:10]
open('dist/sw.js','w').write(f'''const C='gb-{h}';
const A={json.dumps(assets)};
const R='gb-art-{ah}';
const B={json.dumps(arts)};
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(A.map(u=>new Request(u,{{cache:'reload'}}))))
  .then(()=>caches.open(R)).then(c=>c.keys().then(k=>k.length>=B.length?0:c.addAll(B))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('gb-')&&x!==C&&x!==R&&x!=='gb-font').map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{{
  const u=new URL(e.request.url); if(e.request.method!=='GET')return;
  if(u.origin===location.origin){{e.respondWith(caches.match(e.request,{{ignoreSearch:true}}).then(r=>r||fetch(e.request)));return;}}
  if(/fonts\\.(googleapis|gstatic)\\.com$/.test(u.hostname))e.respondWith(caches.open('gb-font').then(c=>c.match(e.request).then(r=>r||fetch(e.request).then(n=>{{c.put(e.request,n.clone());return n;}}))));
}});
''')
open('dist/README.md','w').write("# Gaffer's Book\nFC監督キャリアの記録帳（個人用）。記録は端末の中だけに保存し、このリポジトリには含まれない。\n\n## 開発用\n`dev/` にソースがある。`cd dev && python3 build.py` で `dev/dist/` を作り、中身をリポジトリ直下にコピーする。\n`dev/e2e.py`、`e2e_players.py`、`e2e_season.py`、`e2e_tools.py`、`e2e_history.py`、`e2e_finish.py`、`e2e_move.py` は画面操作の確認（Playwright）。\n")
# single-file trial copy
b=lambda f,t:f'data:{t};base64,'+base64.b64encode(open(f'{src}/{f}','rb').read()).decode()
img={n:b(n+'.jpg','image/jpeg') for n in ('head-list','head-home','head-new','head-hist')}
open('trial.html','w').write(f'''<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Gaffer's Book 試し版</title><meta name="claude:search" content="Gaffer's Book trial: a notebook app for football manager career saves. Create a career, pick a league and club, and add past seasons. Dark record-book design.">{FONT}<style>{css}</style></head><body>
<div id="app"></div><div id="toast" role="status"></div>
<script>window.TRIAL=true;window.IMG={json.dumps(img)};\n{leagues}</script>
<script>{js}</script></body></html>''')
print(sum(os.path.getsize(os.path.join(d,f)) for d,_,fs in os.walk('dist') for f in fs)//1024,'KB dist',os.path.getsize('trial.html')//1024,'KB trial')
