from pathlib import Path
from base64 import b64encode
p=Path(__file__).parent
read=lambda f:(p/f).read_text(encoding='utf-8-sig')
css=read('style.css').replace('hills.webp','data:image/webp;base64,'+b64encode((p/'hills.webp').read_bytes()).decode())
out=read('layout.html').replace('/*styles*/',css).replace('/*code*/',read('imports.js')+'\n'+read('import-ui.js')+'\n'+read('app.js')+'\n'+read('merge.js')+'\n'+read('sync-ui.js'))
(p.parent/'日常.html').write_text(out,encoding='utf8')
