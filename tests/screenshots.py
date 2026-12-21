"""Capture fresh demo data without touching the user's local browser."""
from playwright.sync_api import sync_playwright
from pathlib import Path

root = Path(__file__).resolve().parents[1]
(root/'screenshots').mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(offline=True, reduced_motion='reduce')
    page.goto((root/'index.html').as_uri())
    page.evaluate('document.fonts.ready')
    for name,width,height in [('desktop',1440,980),('mobile',390,844),('dark',1280,920),('invoice',390,844),('arrival',320,760),('bars',1280,900),('shipments',390,844)]:
        page.set_viewport_size({'width':width,'height':height})
        if name=='dark':
            page.click('#themeBtn')
        if name=='invoice':
            page.click('.shortcuts [data-open=sale]')
            page.fill('[data-lf=bags]','5')
            page.fill('[data-lf=kg]','47.5')
            page.evaluate('document.activeElement.blur()')
            page.locator('#dSale').evaluate("el=>el.scrollTop=0")
        if name=='arrival':
            page.click('.shortcuts [data-open=trip]')
            page.fill('[data-tf=bags]','99999')
        if name=='bars':
            page.click('#bars')
            page.mouse.move(0,0)
        if name=='shipments':
            page.click('.stock button')
        page.screenshot(path=root/'screenshots'/f'{name}.png',full_page=name=='desktop')
        if name=='dark':
            page.click('#themeBtn')
        if name in ('invoice','arrival'):
            page.keyboard.press('Escape')
    browser.close()
