import sys,os;sys.path.insert(0,os.path.dirname(__file__))
from common import *
srv,port=serve();URL=f'http://127.0.0.1:{port}/labrador.html'
R=[]
def ok(n,c,x=''):R.append((n,bool(c)));print(('PASS ' if c else 'FAIL ')+n,x)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);ctx=b.new_context(viewport={'width':1500,'height':900});ctx.add_init_script(INIT)
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(URL);pg.evaluate(SEED_JS,{f'{n}.md':f'# {n}\n' for n in 'ABCDE'});pg.reload();pg.wait_for_timeout(300);pg.click('#open2');pg.wait_for_timeout(1000)
    def opn(n):pg.locator(f'#files .file[title="{n}.md"]').click();pg.wait_for_timeout(300)
    for n in 'ABCD':opn(n)
    def drop(n,fx,fy):
        box=pg.locator('#lab-split').bounding_box() if pg.locator('#lab-split').is_visible() else pg.locator('#editor').bounding_box()
        pg.locator(f'.lab-tab[data-path="{n}.md"]').drag_to(pg.locator('#lab-split' if pg.locator('#lab-split').is_visible() else '#editor'),target_position={'x':box['width']*fx,'y':box['height']*fy});pg.wait_for_timeout(1000)
    drop('A',.9,.5)               # two columns
    drop('B',.1,.9)               # stack in left column
    drop('C',.9,.9)               # stack in right column
    ok('four panes',pg.locator('.lab-pane').count()==4,pg.locator('.lab-pane').count())
    ok('two horizontal gutters',pg.locator('.lab-hgutter').count()==2)
    def heights(ci):return pg.evaluate("ci=>[...document.querySelectorAll('.lab-col')[ci].querySelectorAll('.lab-pane')].map(p=>p.getBoundingClientRect().height)",ci)
    h0,h1=heights(0),heights(1);print('before',h0,h1)
    g=pg.locator('.lab-hgutter').nth(0).bounding_box();col=pg.locator('.lab-col').nth(0).bounding_box()
    pg.mouse.move(g['x']+g['width']/2,g['y']+5);pg.mouse.down();pg.mouse.move(g['x']+g['width']/2,col['y']+col['height']*0.7,steps=8);pg.mouse.up();pg.wait_for_timeout(200)
    a0,a1=heights(0),heights(1);print('after',a0,a1)
    ok('left column resized to ~70/30',a0[0]/(a0[0]+a0[1])>.62)
    ok('right column unchanged (independent)',abs(a1[0]-h1[0])<2)
    pg.screenshot(path='/tmp/r1.png')
    pg.locator('.lab-hgutter').nth(0).dblclick();pg.wait_for_timeout(150)
    ok('double-click resets',abs(heights(0)[0]-heights(0)[1])<4)
    # persisted across re-render: activate another pane
    pg.locator('.lab-hgutter').nth(1).focus();pg.keyboard.press('ArrowUp');pg.wait_for_timeout(150)
    ok('keyboard resizes',heights(1)[0]<heights(1)[1]-5)
    ok('column gutter still works with rows',pg.locator('.lab-gutter').count()==1)
    ok('no page errors',not errs,errs)
    b.close()
print(sum(c for _,c in R),'/',len(R));sys.exit(0 if all(c for _,c in R) else 1)
