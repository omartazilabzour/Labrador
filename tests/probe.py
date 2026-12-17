import sys,os,threading,http.server,socketserver;sys.path.insert(0,os.path.dirname(__file__))
from common import *
hits=[]
class L(http.server.BaseHTTPRequestHandler):
    def do_GET(self):hits.append(self.path);self.send_response(200);self.end_headers();self.wfile.write(b'ok')
    def log_message(self,*a):pass
ls=socketserver.TCPServer(('127.0.0.1',0),L);lp=ls.server_address[1];threading.Thread(target=ls.serve_forever,daemon=True).start()
srv,port=serve();URL=f'http://127.0.0.1:{port}/labrador.html'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);ctx=b.new_context();ctx.add_init_script(INIT)
    pg=ctx.new_page();pg.goto(URL);pg.wait_for_timeout(500)
    T=f'http://127.0.0.1:{lp}'
    pg.evaluate(f"fetch('{T}/fetch').catch(()=>{{}})");pg.evaluate(f"new Image().src='{T}/img'")
    pg.evaluate(f"navigator.sendBeacon&&navigator.sendBeacon('{T}/beacon','x')")
    pg.wait_for_timeout(800);base=list(hits);print('background channels (fetch/img/beacon) reached:',base)
    print('WebRTC available:',pg.evaluate("typeof RTCPeerConnection"))
    with ctx.expect_page() as pp:pg.evaluate(f"window.open('{T}/open')")
    pp.value.wait_for_timeout(500);print('window.open reached listener:',any('/open' in h for h in hits))
    pg.evaluate(f"location.href='{T}/nav'");pg.wait_for_timeout(800);print('navigation reached listener:',any('/nav' in h for h in hits))
    b.close()
