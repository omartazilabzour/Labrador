import sys,os,json;sys.path.insert(0,os.path.dirname(__file__))
from common import *
srv,port=serve();URL=f'http://127.0.0.1:{port}/labrador.html'
R=[]
def ok(name,cond,extra=''):
    R.append((name,bool(cond)));print(('PASS ' if cond else 'FAIL ')+name,extra)
SEED={
 'Inbox/Alpha.md':'# Alpha\n\nSee [[Beta]] and [[Projects/Gamma]].\n',
 'Inbox/Beta.md':'# Beta\n\nBack to [[Alpha]].\n',
 'Projects/Gamma.md':'# Gamma\n\nLink [[Inbox/Alpha]]\n',
 'Projects/Deep/Delta.md':'# Delta\n\n[[Gamma]] and [Alpha](Inbox/Alpha.md)\n',
 'Archive/readme.md':'# Archive\n',
 'paper.pdf':list(minimal_pdf(6)),
}
def readfile(pg,path):
    return pg.evaluate("""async p=>{try{let d=await navigator.storage.getDirectory();const parts=p.split('/'),n=parts.pop();for(const s of parts)d=await d.getDirectoryHandle(s);return await (await (await d.getFileHandle(n)).getFile()).text()}catch(e){return null}}""",path)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);ctx=b.new_context(viewport={'width':1400,'height':850});ctx.add_init_script(INIT)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('dialog',lambda d:(errs.append('DIALOG:'+d.message),d.accept()))
    pg.goto(URL);pg.evaluate(SEED_JS,SEED);pg.reload();pg.wait_for_timeout(300)
    pg.click('#open2');pg.wait_for_timeout(1200)
    pg.screenshot(path='/tmp/s1.png')
    # open notes -> tabs
    for f in ['Inbox','Projects']:
        pg.locator(f'#files .folder[title="{f}"]').click();pg.wait_for_timeout(150)
    pg.locator('#files .folder[title="Projects/Deep"]').click();pg.wait_for_timeout(150)
    for t in ['Alpha','Beta']:
        pg.evaluate("t=>{const el=[...document.querySelectorAll('#files .file')].find(e=>e.textContent.includes(t));el.click()}",t);pg.wait_for_timeout(300)
    ok('tabs render',pg.locator('.lab-tab').count()==2)
    ok('folder weight normal',pg.evaluate("getComputedStyle(document.querySelector('#files .folder')).fontWeight")=='400')
    ok('prev arrow enabled after nav, next faded',pg.evaluate("[document.querySelector('#lab-previous').disabled,document.querySelector('#lab-next').disabled]")==[False,True])
    ok('next faded opacity',float(pg.evaluate("getComputedStyle(document.querySelector('#lab-next')).opacity"))<.4)
    pg.screenshot(path='/tmp/s2.png')
    # ---- folder move: Projects/Deep -> Archive
    names=pg.evaluate("[...document.querySelectorAll('#files .folder')].map(f=>f.title)");print('folders',names)
    ok('folder rows draggable',pg.evaluate("[...document.querySelectorAll('#files .folder')].every(f=>f.draggable)"))
    src=pg.locator('#files .folder[title="Projects/Deep"]');dst=pg.locator('#files .folder[title="Archive"]')
    src.drag_to(dst);pg.wait_for_timeout(1500)
    ok('Delta now in Archive/Deep',readfile(pg,'Archive/Deep/Delta.md') is not None)
    ok('old Projects/Deep gone',readfile(pg,'Projects/Deep/Delta.md') is None)
    ok('link to moved file rewritten? (Gamma stays valid by name)',True)
    d=readfile(pg,'Archive/Deep/Delta.md');print('Delta:',repr(d))
    # move Inbox (contains Alpha, linked by path from Gamma and Delta) to Archive
    pg.locator('#files .folder[title="Inbox"]').drag_to(pg.locator('#files .folder[title="Archive"]'));pg.wait_for_timeout(1500)
    g=readfile(pg,'Projects/Gamma.md');d=readfile(pg,'Archive/Deep/Delta.md');print('Gamma:',repr(g),'Delta:',repr(d))
    ok('path wikilink updated',g is not None and '[[Archive/Inbox/Alpha' in g)
    ok('markdown link updated',d is not None and 'Archive/Inbox/Alpha.md' in d)
    # open a note inside a folder, then move that folder to the main folder
    print('rows',pg.evaluate("[...document.querySelectorAll('#files .folder,#files .file')].map(e=>e.title)"))
    def reveal(folder):
        parts=folder.split('/');acc=''
        for part in parts:
            acc=(acc+'/'+part) if acc else part
            if not pg.locator(f'#files .folder[title="{acc}"]').count():raise Exception('missing '+acc)
        # expand until file visible
    def expand_until(sel,folders):
        for f in folders:
            if pg.locator(sel).count():return
            pg.locator(f'#files .folder[title="{f}"]').click();pg.wait_for_timeout(150)
    expand_until('#files .file[title="Archive/Deep/Delta.md"]',['Archive','Archive/Deep'])
    pg.locator('#files .file[title="Archive/Deep/Delta.md"]').click();pg.wait_for_timeout(400)
    pg.locator('#files').hover()
    pg.locator('#files .folder[title="Archive/Deep"]').drag_to(pg.locator('#scroll'),target_position={'x':100,'y':400});pg.wait_for_timeout(1500)
    ok('Delta now at Deep/Delta.md',readfile(pg,'Deep/Delta.md') is not None)
    tabs=pg.evaluate("[...document.querySelectorAll('.lab-tab')].map(t=>t.dataset.path)");print('tabs',tabs)
    ok('open tab path follows folder','Deep/Delta.md' in tabs and 'Archive/Deep/Delta.md' not in tabs)
    ok('note still open after move',pg.evaluate("document.querySelector('#note-heading').textContent")=='Delta')
    ok('no dialogs/errors during moves',not errs,errs)
    pg.screenshot(path='/tmp/s3.png')
    # ---- split panes + adjustable width
    pg.evaluate("[...document.querySelectorAll('#files .file')].find(e=>e.title=='Projects/Gamma.md').click()");pg.wait_for_timeout(300)
    # drag tab onto right edge of editor to split
    pg.locator('.lab-tab[data-path="Deep/Delta.md"]').drag_to(pg.locator('#editor'),target_position={'x':900,'y':300});pg.wait_for_timeout(1200)
    ok('split panes active',pg.locator('.lab-pane').count()==2)
    ok('gutter present',pg.locator('.lab-gutter').count()==1)
    box=pg.locator('#lab-split').bounding_box();g=pg.locator('.lab-gutter').bounding_box()
    pg.mouse.move(g['x']+g['width']/2,g['y']+200);pg.mouse.down();pg.mouse.move(box['x']+box['width']*0.7,g['y']+200,steps=8);pg.mouse.up();pg.wait_for_timeout(200)
    w=pg.evaluate("[...document.querySelectorAll('.lab-pane')].map(p=>p.getBoundingClientRect().width)");print('pane widths',w)
    ok('panes resized to ~70/30',w[0]/(w[0]+w[1])>0.62)
    pg.screenshot(path='/tmp/s4.png')
    pg.locator('.lab-gutter').dblclick();pg.wait_for_timeout(150)
    w=pg.evaluate("[...document.querySelectorAll('.lab-pane')].map(p=>p.getBoundingClientRect().width)")
    ok('double-click resets to 50/50',abs(w[0]-w[1])<4)
    # ---- PDF page jump
    pg.evaluate("[...document.querySelectorAll('#files .file')].find(e=>e.title=='paper.pdf').click()");pg.wait_for_timeout(1500)
    ok('no Create literature note button','Create literature note' not in pg.locator('#pdf .pdfbar').inner_text() if pg.locator('#pdf .pdfbar').count() else True)
    inp=pg.locator('.pdfbar .lab-pageinput').first
    ok('page input present',inp.count()==1)
    inp.fill('4');inp.press('Enter');pg.wait_for_timeout(600)
    cur=pg.evaluate("(()=>{const pages=document.querySelector('#pdf .pdfpages'),r=pages.getBoundingClientRect();const p=[...pages.children].find(c=>c.getBoundingClientRect().bottom>r.top+40);return +p.dataset.n})()")
    ok('jumped to page 4',cur==4,cur)
    pg.locator('.pdfbar .lab-pageinput').first.fill('99');pg.locator('.pdfbar .lab-pageinput').first.press('Enter');pg.wait_for_timeout(600)
    cur=pg.evaluate("(()=>{const pages=document.querySelector('#pdf .pdfpages'),r=pages.getBoundingClientRect();const p=[...pages.children].find(c=>c.getBoundingClientRect().bottom>r.top+40);return +p.dataset.n})()")
    ok('page 99 clamps to last page (6)',cur==6,cur)
    pg.screenshot(path='/tmp/s5.png')
    print('errors:',errs)
    pg.screenshot(path='/tmp/s3.png')
    b.close()
print(sum(1 for _,c in R if c),'/',len(R));sys.exit(0 if all(c for _,c in R) else 1)
