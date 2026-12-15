from pathlib import Path
import re
p=Path('src/layout.html')
s=p.read_text(encoding='utf-8-sig').replace('<div class="dockBottom"></div>','<div class="dockBottom"><button data-act="storage" class="dockSettings" aria-label="数据设置" title="数据设置"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.7 2.9-.2-.1a1.8 1.8 0 0 0-1.9.3l-.1.1h-3.4l-.1-.2a1.8 1.8 0 0 0-1.6-1.1h-.2l-3-1.7.1-.2a1.8 1.8 0 0 0-.3-1.9l-.1-.1v-3.4l.2-.1a1.8 1.8 0 0 0 1.1-1.6v-.2l1.7-3 .2.1a1.8 1.8 0 0 0 1.9-.3l.1-.1h3.4l.1.2a1.8 1.8 0 0 0 1.6 1.1h.2l3 1.7-.1.2a1.8 1.8 0 0 0 .3 1.9l.1.1z"/></svg></button></div>')
p.write_text(s,encoding='utf-8')
