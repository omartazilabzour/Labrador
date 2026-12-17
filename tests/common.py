import http.server,threading,socketserver,os,functools,json
from playwright.sync_api import sync_playwright
DIST=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','dist')
def serve():
    h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=DIST)
    class Q(h.func):
        def log_message(self,*a):pass
    h=functools.partial(Q,directory=DIST)
    s=socketserver.TCPServer(('127.0.0.1',0),h);threading.Thread(target=s.serve_forever,daemon=True).start();return s,s.server_address[1]
INIT="""
FileSystemDirectoryHandle.prototype.queryPermission=async()=>'granted';
FileSystemDirectoryHandle.prototype.requestPermission=async()=>'granted';
window.showDirectoryPicker=async()=>navigator.storage.getDirectory();
"""
def minimal_pdf(pages=5):
    objs=[];
    def add(b):objs.append(b);return len(objs)
    cat=add(b'');pg=add(b'');font=add(b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
    kids=[]
    for i in range(pages):
        txt=f'BT /F1 24 Tf 72 700 Td (Page {i+1} of the test document) Tj ET'.encode()
        c=add(b'<< /Length %d >>\nstream\n'%len(txt)+txt+b'\nendstream')
        p=add(b'<< /Type /Page /Parent %d 0 R /MediaBox [0 0 612 792] /Contents %d 0 R /Resources << /Font << /F1 %d 0 R >> >> >>'%(pg,c,font));kids.append(p)
    objs[cat-1]=b'<< /Type /Catalog /Pages %d 0 R >>'%pg
    objs[pg-1]=b'<< /Type /Pages /Count %d /Kids [%s] >>'%(pages,b' '.join(b'%d 0 R'%k for k in kids))
    out=b'%PDF-1.4\n';offs=[]
    for i,o in enumerate(objs):
        offs.append(len(out));out+=b'%d 0 obj\n'%(i+1)+o+b'\nendobj\n'
    x=len(out);out+=b'xref\n0 %d\n0000000000 65535 f \n'%(len(objs)+1)
    for o in offs:out+=b'%010d 00000 n \n'%o
    out+=b'trailer\n<< /Size %d /Root %d 0 R >>\nstartxref\n%d\n%%%%EOF'%(len(objs)+1,cat,x)
    return out
SEED_JS="""
async (files)=>{const root=await navigator.storage.getDirectory();
 for await(const [n] of root.entries())await root.removeEntry(n,{recursive:true});
 for(const [path,val] of Object.entries(files)){const parts=path.split('/'),name=parts.pop();let d=root;for(const p of parts)d=await d.getDirectoryHandle(p,{create:true});
  const f=await d.getFileHandle(name,{create:true}),w=await f.createWritable();await w.write(typeof val==='string'?val:new Uint8Array(val));await w.close()}}
"""
