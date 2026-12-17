import sys,os;sys.path.insert(0,os.path.dirname(__file__))
from common import *
srv,port=serve();URL=f'http://127.0.0.1:{port}/labrador.html'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);ctx=b.new_context(viewport={'width':1400,'height':850});ctx.add_init_script(INIT)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type=='error' and errs.append(m.text))
    pg.goto(URL)
    pg.evaluate(SEED_JS,{
     'Inbox/Alpha.md':'# Alpha\n\nSee [[Beta]] and [[Projects/Gamma]].\n',
     'Inbox/Beta.md':'# Beta\n\nBack to [[Alpha]].\n',
     'Projects/Gamma.md':'# Gamma\n\nLink [[Inbox/Alpha]]\n',
     'Projects/Deep/Delta.md':'# Delta\n\n[[Gamma]] and [Alpha](Inbox/Alpha.md)\n',
     'Archive/readme.md':'# Archive\n',
     'paper.pdf':list(minimal_pdf(6)),
    })
    pg.reload();pg.wait_for_timeout(500)
    print('blank?',pg.evaluate("document.body.innerText.length"),'errors',errs)
    pg.screenshot(path='/tmp/s0.png')
    print('version in left aside:',pg.evaluate("!!document.querySelector('aside.left #version')"),pg.evaluate("document.querySelector('#version').textContent"))
    b.close()
