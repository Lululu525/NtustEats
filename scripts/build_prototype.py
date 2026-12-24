"""把 data/menu.json 與 QR 函式庫嵌入 prototype/src/app.html，輸出單一檔案 prototype/index.html。
用法：python3 scripts/build_prototype.py"""
import json, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'prototype/src/app.html').read_text(encoding='utf-8')
menu = json.loads((root / 'data/menu.json').read_text(encoding='utf-8'))
qr = (root / 'prototype/src/qrcode.js').read_text(encoding='utf-8').split('(function (factory) {')[0]  # qrcode-generator (MIT, Kazuhiko Arase)
jsqr = (root / 'prototype/src/jsqr.min.js').read_text(encoding='utf-8')  # jsQR 1.4.0 (Apache-2.0) — 店家掃描取餐 QR Code
# 核心商業邏輯 src/core（與 Vitest 測試的是同一份程式碼）：去掉 export，包成全域 NECore
core_files = ['slots', 'pricing', 'promo', 'order', 'suspension', 'wallet', 'identity', 'settlement', 'payment']
core_src, names = [], []
for f in core_files:
    t = (root / f'src/core/{f}.js').read_text(encoding='utf-8')
    names += re.findall(r'^export (?:async )?(?:function|const|let) ([A-Za-z_$][\w$]*)', t, re.M)
    core_src.append(f'// ---- src/core/{f}.js ----\n' + re.sub(r'^export ', '', t, flags=re.M))
core = 'window.NECore=(function(){\n' + '\n'.join(core_src) + '\nreturn {' + ','.join(names) + '};\n})();'
out = src.replace('/*__CORE__*/', core).replace('/*__JSQR__*/', jsqr).replace('/*__MENU__*/', json.dumps(menu, ensure_ascii=False, separators=(',', ':'))).replace('/*__QR__*/', qr)
import base64
def data_url(rel):
    return 'data:image/png;base64,' + base64.b64encode((root / rel).read_bytes()).decode()
out = out.replace('__LOGO_DATA__', data_url('prototype/assets/logo.png')).replace('__EMBLEM_WHITE_DATA__', data_url('prototype/assets/emblem-white-96.png'))
(root / 'prototype/index.html').write_text(out, encoding='utf-8')
print('prototype/index.html', len(out), 'bytes')
