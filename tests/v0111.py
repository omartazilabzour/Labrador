import sys,os,io,base64,re;sys.path.insert(0,os.path.dirname(__file__))
from common import *
srv,port=serve();URL=f'http://127.0.0.1:{port}/labrador.html'
R=[]
def ok(n,c,x=''):R.append((n,bool(c)));print(('PASS ' if c else 'FAIL ')+n,x)
def outline_pdf():
    from pypdf import PdfReader,PdfWriter
    w=PdfWriter(clone_from=PdfReader(io.BytesIO(minimal_pdf(8))))
    a=w.add_outline_item('Intro',0);w.add_outline_item('Sub A',1,parent=a);s=w.add_outline_item('Sub B',2,parent=a);w.add_outline_item('Deep',3,parent=s)
    c=w.add_outline_item('Chapter 2',4);w.add_outline_item('Sub C',5,parent=c);w.add_outline_item('Last',7)
    b=io.BytesIO();w.write(b);return list(b.getvalue())
NOTE='# T\n\n- one\n- two\n\nA [[Other]] link.\n'
html=open('dist/labrador.html',encoding='utf8').read()
m=re.search(r'rel="icon" type="image/svg\+xml" href="data:image/svg\+xml;base64,([A-Za-z0-9+/=]+)"',html);svg=base64.b64decode(m.group(1)).decode()
ok('logo colour is #4c6fd0',svg.count('#4c6fd0')>=1 and '#125c83' not in svg.lower())
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);ctx=b.new_context(viewport={'width':1400,'height':850});ctx.add_init_script(INIT)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('dialog',lambda d:(errs.append('DIALOG:'+d.message),d.accept()))
    pg.goto(URL);pg.evaluate(SEED_JS,{'T.md':NOTE,'Other.md':'# Other\n','doc.pdf':outline_pdf()});pg.reload();pg.wait_for_timeout(300);pg.click('#open2');pg.wait_for_timeout(1200)
    ok('rail is wider (>=56px)',pg.evaluate("document.querySelector('#lab-rail').getBoundingClientRect().width")>=56)
    ok('rail buttons bigger',pg.evaluate("document.querySelector('#litbtn').getBoundingClientRect().width")>=42)
    pg.locator('#files .file[title="T.md"]').click();pg.wait_for_timeout(900)
    col=pg.evaluate("getComputedStyle(document.querySelector('.lab-bullet'),'::after').color");print(col)
    nums=[float(x) for x in re.findall(r'[\d.]+',col)[-3:]];rgb=[x*255 if all(v<=1 for v in nums) else x for x in nums]
    ok('bullet is grey (not accent blue)',max(rgb)-min(rgb)<40,col)
    ok('bullet is darker than white',max(rgb)<200,col)
    pg.evaluate("document.documentElement.dataset.theme='dark'");pg.wait_for_timeout(200)
    pg.locator('#editor .cm-line',has_text='A ').click();pg.wait_for_timeout(300)
    bl=pg.evaluate("(()=>{const c=document.querySelector('#editor .cm-cursor');return c?getComputedStyle(c).borderLeftColor:'none'})()");ok('dark theme cursor element white',bl=='rgb(255, 255, 255)',bl)
    pg.evaluate("document.documentElement.dataset.theme='light'");pg.wait_for_timeout(100)
    lc=pg.evaluate("getComputedStyle(document.querySelector('#editor .cm-cursor')).borderLeftColor");ok('light theme cursor not white',lc!='rgb(255, 255, 255)',lc)
    # outline
    pg.click('#paneltoggle');pg.locator('#files .file[title="doc.pdf"]').click();pg.wait_for_timeout(1800)
    vis=lambda:pg.evaluate("[...document.querySelectorAll('#outline .outline-row')].filter(r=>!r.hidden).map(r=>r.querySelector('.outline').textContent)")
    ok('all 7 entries visible at first',vis()==['Intro','Sub A','Sub B','Deep','Chapter 2','Sub C','Last'],vis())
    ok('toggle only for parents',pg.evaluate("[...document.querySelectorAll('#outline .outline-row')].map(r=>!r.querySelector('.outline-tg').disabled)")==[True,False,True,False,True,False,False])
    pg.locator('#outline .outline-row',has_text='Intro').locator('.outline-tg').click()
    ok('collapsing Intro hides its descendants',vis()==['Intro','Chapter 2','Sub C','Last'],vis())
    pg.locator('#outline .outline-row',has_text='Intro').locator('.outline-tg').click()
    ok('expanding restores',len(vis())==7)
    pg.locator('#outline .outline-row',has_text='Sub B').locator('.outline-tg').click()
    ok('nested collapse hides only Deep',vis()==['Intro','Sub A','Sub B','Chapter 2','Sub C','Last'],vis())
    ok('button says Collapse all',pg.inner_text('.outline-all')=='Collapse all')
    pg.click('.outline-all');ok('Collapse all collapses every parent',vis()==['Intro','Chapter 2','Last'],vis())
    ok('button now says Expand all',pg.inner_text('.outline-all')=='Expand all')
    pg.click('.outline-all');ok('Expand all reopens everything',len(vis())==7,vis())
    pg.locator('#outline .outline-row',has_text='Chapter 2').locator('.outline-tg').click()
    pg.locator('#outline .outline',has_text='Last').click();pg.wait_for_timeout(700)
    cur=pg.evaluate("(()=>{const pages=document.querySelector('#pdf .pdfpages'),r=pages.getBoundingClientRect();const p=[...pages.children].find(c=>c.getBoundingClientRect().bottom>r.top+40);return +p.dataset.n})()")
    ok('clicking an item still jumps (Last = p8)',cur==8,cur)
    ok('collapse state survives outline refresh','Sub C' not in vis(),vis())
    pg.screenshot(path='/tmp/o1.png')
    # graph smooth drag
    pg.locator('#files .file[title="T.md"]').click();pg.wait_for_timeout(500)
    pg.click('#graphbtn');pg.wait_for_timeout(2500)
    nodes=pg.evaluate("document.querySelector('#graph')._nodes()")
    ok('graph has nodes',len(nodes)>=2,len(nodes))
    if nodes:
        n0=nodes[0];pg.mouse.move(n0['x'],n0['y']);pg.mouse.down()
        tr=[]
        for k in range(1,41):
            pg.mouse.move(n0['x']+k*5,n0['y']+k*2);pg.wait_for_timeout(16)
            nn=pg.evaluate("document.querySelector('#graph')._nodes()");tr.append((nn[0]['x'],nn[0]['y']))
        pg.mouse.up()
        steps=[((tr[i+1][0]-tr[i][0])**2+(tr[i+1][1]-tr[i][1])**2)**.5 for i in range(len(tr)-1)]
        ok('dragged node follows pointer',tr[-1][0]-n0['x']>120,tr[-1])
        ok('no big jumps while dragging (max step <30px)',max(steps)<30,max(steps))
        ok('drag moves are monotonic in x',all(tr[i+1][0]>=tr[i][0]-1 for i in range(len(tr)-1)))
        pg.wait_for_timeout(1500)
        pg.screenshot(path='/tmp/g1.png')
    ok('no errors',not errs,errs)
    b.close()
print(sum(c for _,c in R),'/',len(R));sys.exit(0 if all(c for _,c in R) else 1)
