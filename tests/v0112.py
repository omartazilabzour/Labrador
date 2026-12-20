import sys,os;sys.path.insert(0,os.path.dirname(__file__))
from common import *
srv,port=serve();URL=f'http://127.0.0.1:{port}/labrador.html'
R=[]
def ok(n,c,x=''):R.append((n,bool(c)));print(('PASS ' if c else 'FAIL ')+n,x)
T=f'http://127.0.0.1:{port}/target'
NOTE=f'# L\n\nSee [site]({T}/a) and {T}/bare, and <{T}/ang> end.\n\nPlain second line.\n'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);ctx=b.new_context(viewport={'width':1400,'height':850});ctx.add_init_script(INIT)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pops=[];ctx.on('page',lambda q:pops.append(q))
    pg.goto(URL);pg.evaluate(SEED_JS,{'L.md':NOTE});pg.reload();pg.wait_for_timeout(300);pg.click('#open2');pg.wait_for_timeout(1000)
    pg.locator('#files .file[title="L.md"]').click();pg.wait_for_timeout(900)
    pg.locator('#editor .cm-line',has_text='Plain second').click()
    def urls():return sorted(q.url for q in pops)
    def attempt(fn,label,expect):
        n=len(pops);fn();pg.wait_for_timeout(900);got=len(pops)-n
        ok(label,got==expect,got)
        for q in pops[n:]:
            ok('  opened the clicked address',q.url.startswith(T),q.url)
            try:ok('  no opener (cut off from Labrador)',q.evaluate('window.opener===null'))
            except Exception:pass
            try:q.close()
            except Exception:pass
    attempt(lambda:pg.get_by_text('site',exact=True).first.click(),'click on [text](url) opens a tab',1)
    pg.locator('#editor .cm-line',has_text='Plain second').click()
    attempt(lambda:pg.locator('#editor .cm-line',has_text='See').locator('span:text-is("x"), :text("/target/bare")').first.click(),'click on bare URL opens a tab',1)
    attempt(lambda:pg.locator('#editor .cm-line',has_text='See').locator(':text("/target/ang")').first.click(modifiers=['Control']),'Ctrl+click opens a tab',1)
    attempt(lambda:pg.locator('#editor .cm-line',has_text='See').locator('span:text-is("x"), :text("/target/bare")').first.click(button='middle'),'middle-click opens a tab',1)
    attempt(lambda:pg.locator('#editor .cm-line',has_text='Plain second').click(),'click on plain text opens nothing',0)
    attempt(lambda:pg.locator('#editor .cm-line',has_text='See').click(position={'x':4,'y':8}),'click on ordinary words in a link line opens nothing',0)
    # forged / script attempts must stay blocked
    attempt(lambda:pg.evaluate("window.labOpenLink('https://example.org/x')"),'script call without event is blocked',0)
    attempt(lambda:pg.evaluate("window.labOpenLink('https://example.org/x',new MouseEvent('click'))"),'script call with forged event is blocked',0)
    attempt(lambda:pg.evaluate("window.labOpenLink('javascript:alert(1)',{isTrusted:true})"),'fake trusted object is blocked',0)
    attempt(lambda:pg.evaluate("window.open('https://example.org/y')"),'window.open still blocked',0)
    ok('labOpenLink cannot be replaced',pg.evaluate("(()=>{try{window.labOpenLink=()=>1}catch{}return window.labOpenLink.name==='labOpenLink'})()"))
    ok('no errors',not errs,errs)
    b.close()
print(sum(c for _,c in R),'/',len(R));sys.exit(0 if all(c for _,c in R) else 1)
