"""Run with Python Playwright and Chromium. Pass the site URL and optional --preview or --failure."""
from playwright.sync_api import sync_playwright
import sys,shutil,time,os
with sync_playwright() as p:
    preview='--preview' in sys.argv
    b=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
    page=b.new_page(ignore_https_errors=bool(os.getenv('TEST_PROXY')),viewport={'width':1920,'height':1080} if preview else {'width':1280,'height':800})
    page.on('pageerror',lambda e:print(e,flush=True))
    page.on('requestfailed',lambda r:print(r.url,r.failure,flush=True))
    page.on('console',lambda m:print(m.text[:180],flush=True) if m.type in ('error','warning') else None)
    if '--failure' in sys.argv:
        for f in ('structures.dat','trails.dat','forest.png','summit24.dat'):
            page.route('**/'+f,lambda r:r.abort())
    start=time.monotonic()
    page.goto(sys.argv[1],wait_until='domcontentloaded',timeout=90000)
    page.wait_for_selector('#loading',state='hidden',timeout=110000)
    assert page.locator('#quality').input_value()=='High'
    print('First view',time.monotonic()-start,page.locator('#alt').inner_text(),flush=True)
    page.wait_for_selector('#detail',state='hidden',timeout=90000)
    page.wait_for_timeout(1500)
    if preview:page.add_style_tag(content='body > :not(canvas),body:after{display:none !important}')
    page.screenshot(path='public/preview.jpg' if preview else 'raw/review.jpg',quality=94)
    print('Ready',time.monotonic()-start,flush=True)
