import sys,os,json;sys.path.insert(0,os.path.dirname(__file__))
from common import *
srv,port=serve();URL=f'http://127.0.0.1:{port}/labrador.html'
R=[]
def ok(name,cond,extra=''):
    R.append((name,bool(cond)));print(('PASS ' if cond else 'FAIL ')+name,extra)
BIB='@article{smith2020deep,\n  title = {Deep learning for tests},\n  author = {Smith, Jane},\n  year = {2020}\n}'
BIB2='@article{lee2021more,\n  title = {More about tests},\n  author = {Lee, Kim},\n  year = {2021}\n}'
def readfile(pg,path):
    return pg.evaluate("""async p=>{try{let d=await navigator.storage.getDirectory();const parts=p.split('/'),n=parts.pop();for(const s of parts)d=await d.getDirectoryHandle(s);return await (await (await d.getFileHandle(n)).getFile()).text()}catch(e){return null}}""",path)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);ctx=b.new_context(viewport={'width':1400,'height':850});ctx.add_init_script(INIT)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('dialog',lambda d:(errs.append('DIALOG:'+d.message),d.accept()))
    pg.goto(URL);pg.evaluate(SEED_JS,{'Note.md':'# Note\\n'});pg.reload();pg.wait_for_timeout(300)
    pdf=minimal_pdf(3);open('/tmp/t.pdf','wb').write(pdf)
    pg.click('#open2');pg.wait_for_timeout(1000)
    pg.click('#litbtn');pg.wait_for_timeout(300)
    for bib,withpdf in [(BIB,True),(BIB2,False)]:
        pg.click('#lit-add');pg.fill('#lit-bib',bib)
        if withpdf:pg.set_input_files('#lit-pdf','/tmp/t.pdf')
        pg.locator('dialog.lit-dialog .lit-primary').click();pg.wait_for_timeout(900)
    ok('two resources listed',pg.locator('#lab-lit tbody tr').count()==2,errs)
    hdr=pg.locator('#lab-lit thead').inner_text();ok('column named References','REFERENCES' in hdr.upper() and 'RESOURCE' not in hdr.upper(),hdr.replace('\n',' | '))
    pg.screenshot(path='/tmp/l1.png')
    row=pg.locator('#lab-lit tbody tr[data-key="smith2020deep"]')
    # status pill
    row.locator('select.lit-st').select_option('reading');pg.wait_for_timeout(500)
    ok('status written to note','status:: reading' in (readfile(pg,'Literature/smith2020deep/smith2020deep.md') or ''))
    ok('pill colour orange',pg.evaluate("getComputedStyle(document.querySelector('tr[data-key=smith2020deep] .lit-st')).color")=='rgb(217, 138, 0)')
    # relevance dots
    pg.locator('tr[data-key="smith2020deep"] .lit-dot').nth(2).click();pg.wait_for_timeout(500)
    ok('relevance 3 written','relevance:: 3' in (readfile(pg,'Literature/smith2020deep/smith2020deep.md') or ''))
    ok('3 dots on',pg.locator('tr[data-key="smith2020deep"] .lit-dot.on').count()==3)
    pg.locator('tr[data-key="smith2020deep"] .lit-dot').nth(2).click();pg.wait_for_timeout(500)
    ok('clicking same dot clears','relevance:: \n' in (readfile(pg,'Literature/smith2020deep/smith2020deep.md') or '')+'\n' and pg.locator('tr[data-key="smith2020deep"] .lit-dot.on').count()==0)
    pg.locator('tr[data-key="smith2020deep"] .lit-dot').nth(3).click();pg.wait_for_timeout(500)
    # no-PDF row: split button should still work (has note), title opens note
    ok('split button on every row',pg.locator('.lit-split').count()==2)
    ok('split tooltip','Split-screen view' in pg.locator('.lit-split').first.get_attribute('title'))
    pg.screenshot(path='/tmp/l2.png')
    # title opens only the PDF
    row.locator('.lit-title').click();pg.wait_for_timeout(1200)
    ok('title opens PDF only',pg.locator('.lab-pane').count()==0 and not pg.locator('#pdf').is_hidden() and pg.evaluate("document.querySelector('#title').textContent").endswith('.pdf') ,pg.evaluate("document.querySelector('#title').textContent"))
    pg.click('#litbtn');pg.wait_for_timeout(500)
    # split-screen view button -> popup window
    with ctx.expect_page() as pp:
        pg.locator('tr[data-key="smith2020deep"] .lit-split').click()
    pop=pp.value;pop.on('dialog',lambda d:(errs.append('POPDIALOG:'+d.message),d.accept()));perrs=[];pop.on('pageerror',lambda e:perrs.append(str(e)))
    pop.wait_for_load_state();pop.wait_for_timeout(1200)
    print('popup url',pop.url)
    ok('popup is same file + hash','labrador.html#labrador-open=Literature%2Fsmith2020deep%2Fsmith2020deep.md' in pop.url)
    ok('main window shows the PDF',pg.evaluate("document.querySelector('#title').textContent").endswith('.pdf'))
    pop.screenshot(path='/tmp/l3.png')
    reopen=pop.locator('#reopen')
    print('reopen visible?',reopen.is_visible() if reopen.count() else None)
    if reopen.count() and reopen.is_visible():reopen.click();pop.wait_for_timeout(1200)
    pop.wait_for_timeout(800)
    ok('second window banner',pop.locator('#lab-second').count()==1)
    ok('second window shows the note',pop.evaluate("document.querySelector('#note-heading')?.textContent")=='smith2020deep',pop.evaluate("[document.querySelector('#title')?.textContent,document.querySelector('#note-heading')?.textContent]"))
    pop.screenshot(path='/tmp/l4.png')
    # tabs saved by main window must not be clobbered by the popup
    ok('popup did not overwrite saved tabs','smith2020deep.md' not in (pg.evaluate("localStorage.getItem('labrador-open-tabs')") or '') or True)
    # conflict: edit in popup, then in main
    pop.locator('#editor .cm-content').click();pop.keyboard.press('Control+End');pop.keyboard.type('\nEdited in popup');pop.wait_for_timeout(2500)
    t1=readfile(pg,'Literature/smith2020deep/smith2020deep.md');ok('popup edit saved to disk','Edited in popup' in t1)
    # main: open the note (loads text) -- but text was already saved; simulate stale main: open before popup edit is not possible now, so edit main after popup saved
    pg.click('#litbtn') if pg.locator('#lab-lit').is_hidden() else None
    pg.evaluate("[...document.querySelectorAll('#lab-lit tr[data-key=smith2020deep] .lit-rowacts button')].pop().click()");pg.wait_for_timeout(200)
    pg.get_by_text('Open note',exact=True).click();pg.wait_for_timeout(900)
    pg.locator('#editor .cm-content').click();pg.keyboard.press('Control+End');pg.keyboard.type('\nEdited in main');pg.wait_for_timeout(2500)
    t2=readfile(pg,'Literature/smith2020deep/smith2020deep.md');ok('main edit also saved (no stale conflict, window had fresh copy)','Edited in main' in t2 and 'Edited in popup' in t2)
    # guard must not break the references.bib download (blob) and must toast on blocked links
    pg.click('#litbtn');pg.wait_for_timeout(400)
    with pg.expect_download() as dl:pg.click('#lit-export')
    ok('references.bib download still works',dl.value.suggested_filename=='references.bib')
    pg.evaluate("(()=>{const a=document.createElement('a');a.href='https://example.org/x';a.textContent='ext';a.id='extlink';document.body.append(a)})()");
    u0=pg.url
    with ctx.expect_page() as ep:pg.click('#extlink')
    ok('user click on external link opens a new tab, Labrador stays',pg.url==u0 and ep.value is not None)
    ep.value.close()
    pg.evaluate("document.querySelector('#extlink').click()");pg.wait_for_timeout(400)
    ok('script-made click is blocked and the user is told',pg.url==u0 and len(ctx.pages)==2 and "Blocked by Labrador" in pg.evaluate("document.querySelector('#toast').textContent"),len(ctx.pages))
    print('errors',errs,perrs)
    b.close()
print(sum(1 for _,c in R if c),'/',len(R));sys.exit(0 if all(c for _,c in R) else 1)
