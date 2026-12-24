import sys,os;sys.path.insert(0,os.path.dirname(__file__))
from common import *
srv,port=serve();URL=f'http://127.0.0.1:{port}/labrador.html'
R=[]
def ok(n,c,x=''):R.append((n,bool(c)));print(('PASS ' if c else 'FAIL ')+n,x)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);ctx=b.new_context(viewport={'width':1400,'height':900});ctx.add_init_script(INIT)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL);pg.evaluate(SEED_JS,{'N.md':'# N\n\n- [ ] open task\n- [x] done task\n\n> [!note] Box\n> - [ ] in callout\n\nplain line\n'});pg.reload();pg.wait_for_timeout(300);pg.click('#open2');pg.wait_for_timeout(1200)
    pg.locator('#files .file[title="N.md"]').click();pg.wait_for_timeout(900)
    pg.locator('#editor .cm-line',has_text='plain line').click();pg.wait_for_timeout(300)
    n=pg.locator('#editor .taskbox').count();ok('task checkboxes rendered in the note',n>=3,n)
    rad=pg.evaluate("[...document.querySelectorAll('#editor .taskbox')].map(e=>parseFloat(getComputedStyle(e).borderTopLeftRadius))")
    ok('every note checkbox is square (radius <= 2px)',rad and all(r<=2 for r in rad),rad)
    pg.locator('#editor .taskbox').first.click();pg.wait_for_timeout(500)
    ok('clicking still toggles the task',pg.evaluate("document.querySelectorAll('#editor .taskbox:checked').length")>=2)
    pg.screenshot(path='/tmp/c1.png')
    ok('no errors',not errs,errs);b.close()
print(sum(c for _,c in R),'/',len(R));sys.exit(0 if all(c for _,c in R) else 1)
