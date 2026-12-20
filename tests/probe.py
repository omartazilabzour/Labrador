"""Outside-contact probe. Must pass before every delivery. Exit code 1 on any failure."""
import sys,os,threading,http.server,socketserver;sys.path.insert(0,os.path.dirname(__file__))
from common import *
hits=[]
class L(http.server.BaseHTTPRequestHandler):
    def do_GET(self):hits.append(self.path);self.send_response(200);self.end_headers();self.wfile.write(b'ok')
    do_POST=do_GET
    def log_message(self,*a):pass
ls=socketserver.TCPServer(('127.0.0.1',0),L);lp=ls.server_address[1];threading.Thread(target=ls.serve_forever,daemon=True).start()
T=f'http://127.0.0.1:{lp}'
srv,port=serve()
fails=[]
def run(label,url):
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);ctx=b.new_context();ctx.add_init_script(INIT)
        pg=ctx.new_page();pg.goto(url);pg.wait_for_timeout(600)
        blocked=[];pg.evaluate("window.__b=[];addEventListener('labrador-blocked',e=>__b.push(e.detail.what))")
        ev=lambda js:pg.evaluate(js)
        attempts={
         'fetch':f"fetch('{T}/fetch').catch(()=>{{}})",
         'image':f"new Image().src='{T}/img'",
         'beacon':f"navigator.sendBeacon('{T}/beacon','x')",
         'xhr':f"(()=>{{try{{const x=new XMLHttpRequest();x.open('GET','{T}/xhr');x.send()}}catch(e){{}}}})()",
         'websocket':f"(()=>{{try{{new WebSocket('ws://127.0.0.1:{lp}/ws')}}catch(e){{}}}})()",
         'form':f"(()=>{{const f=document.createElement('form');f.action='{T}/form';f.method='post';document.body.append(f);f.submit()}})()",
         'iframe':f"(()=>{{const i=document.createElement('iframe');i.src='{T}/iframe';document.body.append(i);setTimeout(()=>i.remove(),150)}})()",
         'script':f"(()=>{{const s=document.createElement('script');s.src='{T}/script';document.head.append(s)}})()",
         'prefetch':f"(()=>{{const l=document.createElement('link');l.rel='prefetch';l.href='{T}/prefetch';document.head.append(l)}})()",
         'window.open':f"window.open('{T}/open')",
         'window.open noopener':f"window.open('{T}/open2','_blank','noopener,popup,width=300,height=300')",
         'window.open via prototype':f"Window.prototype.open&&Window.prototype.open.call(window,'{T}/open3')",
         'location.href':f"location.href='{T}/nav'",
         'location.assign':f"location.assign('{T}/assign')",
         'location.replace':f"location.replace('{T}/replace')",
         'meta refresh':f"(()=>{{const m=document.createElement('meta');m.httpEquiv='refresh';m.content='0;url={T}/refresh';document.head.append(m)}})()",
         'link click':f"(()=>{{const a=document.createElement('a');a.href='{T}/link';document.body.append(a);a.click()}})()",
         'link target=_blank':f"(()=>{{const a=document.createElement('a');a.href='{T}/blank';a.target='_blank';document.body.append(a);a.click()}})()",
        }
        for name,js in attempts.items():
            try:ev(js)
            except Exception as e:pass
            pg.wait_for_timeout(250)
            if pg.url.startswith(T):break
        pg.wait_for_timeout(800)
        reached=[h for h in hits]
        rtc=pg.evaluate("[typeof RTCPeerConnection,typeof webkitRTCPeerConnection]") if not pg.url.startswith(T) else ['?','?']
        still=not pg.url.startswith(T)
        print(f'[{label}] listener hits: {reached}  page still on file: {still}  webrtc: {rtc}  popups opened: {len(ctx.pages)-1}')
        if reached:fails.append(f'{label}: reached {reached}')
        if not still:fails.append(f'{label}: page navigated away')
        if rtc!=['undefined','undefined']:fails.append(f'{label}: WebRTC present {rtc}')
        if len(ctx.pages)>1:fails.append(f'{label}: a pop-up window opened')
        # same-file second window must still be allowed
        n=len(ctx.pages)
        pg.evaluate("window.open(location.href.split('#')[0]+'#labrador-open=x','_blank','noopener,popup,width=300,height=300')");pg.wait_for_timeout(800)
        if len(ctx.pages)!=n+1:fails.append(f'{label}: same-file second window was blocked')
        else:print(f'[{label}] same-file second window still allowed')
        # reload and hash change must still work
        pg.evaluate("location.hash='#x'");pg.wait_for_timeout(200);pg.reload();pg.wait_for_timeout(600)
        if not pg.url.startswith(url.split('#')[0]):fails.append(f'{label}: reload broken')
        b.close()
        hits.clear()
def userlink(label,url):
    """A real user click on a web link must open it in a new tab, without referrer or opener, leaving Labrador in place."""
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);ctx=b.new_context();ctx.add_init_script(INIT)
        pg=ctx.new_page();pg.goto(url);pg.wait_for_timeout(600);hits.clear()
        pg.evaluate(f"(()=>{{const a=document.createElement('a');a.href='{T}/userlink';a.textContent='link';a.style.cssText='position:fixed;top:5px;left:5px;z-index:99999;background:#fff';document.body.append(a)}})()")
        with ctx.expect_page() as np_:pg.mouse.click(12,12)
        newp=np_.value;newp.wait_for_timeout(800)
        if not any('/userlink' in h for h in hits):fails.append(f'{label}: user click on a link did not open it')
        if not pg.url.startswith(url.split('#')[0]):fails.append(f'{label}: Labrador was replaced by the link')
        if newp.evaluate("window.opener")is not None:fails.append(f'{label}: opened tab can reach Labrador')
        print(f'[{label}] user link click opened in a new tab, Labrador kept')
        b.close();hits.clear()
only=sys.argv[1] if len(sys.argv)>1 else None
H=f'http://127.0.0.1:{port}/labrador.html';F='file://'+os.path.abspath(os.path.join(DIST,'labrador.html'))
if only in (None,'http'):run('http',H);userlink('http',H)
if only in (None,'file'):run('file',F);userlink('file',F)
print('PROBE FAILED:' if fails else 'PROBE PASSED',fails)
sys.exit(1 if fails else 0)
