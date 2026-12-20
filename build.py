#!/usr/bin/env python3
"""Build labrador.html from src/. Recomputes the CSP script hash. Usage: python3 build.py [out]"""
import re,json,hashlib,base64,sys,os
D=os.path.dirname(os.path.abspath(__file__)); S=os.path.join(D,'src')
r=lambda n:open(os.path.join(S,n),encoding='utf8').read()
css=r('app.css'); fonts=json.loads(r('data-urls.json'))
css=re.sub(r'/\*@DATA(\d+)@\*/',lambda m:fonts[int(m.group(1))],css)
js=r('guard.js')+r('vendor.js')+r('app.js')
h=base64.b64encode(hashlib.sha256(js.encode('utf8')).digest()).decode()
head=re.sub(r"script-src 'sha256-[^']*'","script-src 'sha256-%s'"%h,r('head.html'),count=1)
assert h in head
out=head+'<style>'+css+'</style>'+r('mid.html')+'<script>'+js+'</script>'+r('tail.html')
dst=sys.argv[1] if len(sys.argv)>1 else os.path.join(D,'dist','labrador.html')
open(dst,'w',encoding='utf8').write(out); print('wrote',dst,len(out),'bytes, hash',h)
