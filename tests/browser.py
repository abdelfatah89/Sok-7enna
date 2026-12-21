"""Run with python tests/browser.py after building and installing Playwright Chromium."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = (ROOT/'index.html').as_uri()
KEY = 'sok_v12_modern_state_v1'


def stored(page):
    return page.evaluate('key => JSON.parse(localStorage.getItem(key))', KEY)


def navigate(page, view):
    page.goto(URL+'#'+view)
    page.wait_for_function("view=>location.hash==='#'+view",arg=view)
    page.wait_for_timeout(50)


def layouts(page):
    for width in (320,390,768,901,1024,1141,1280,1440):
        page.set_viewport_size({'width':width, 'height':844})
        for route in ['home','shipments','sales','customers','finance','collections','settlements','reports','more']:
            navigate(page,route)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (width,route)
            assert page.locator('#page h1').count()==1
        navigate(page,'home')
        for op in ['sale','trip','pay','settle']:
            page.click('.shortcuts [data-open='+op+']')
            assert page.locator('dialog[open]').evaluate('e=>e.scrollWidth <= e.clientWidth'),(width,op)
            page.keyboard.press('Escape')
        print('Layouts OK',width,flush=True)


def workflow(page):
    page.set_viewport_size({'width':320,'height':720})
    navigate(page,'home')
    page.select_option('#period','30')
    assert page.locator('.point').count()==30
    page.select_option('#period','7')
    page.locator('.point').last.hover()
    assert '18,090' in page.inner_text('#tip')
    page.locator('.point').last.focus()
    page.keyboard.press('ArrowLeft')
    assert '12,950' in page.inner_text('#tip')
    page.keyboard.press('Escape')
    assert page.is_hidden('#tip')
    page.locator('.key button').first.click()
    assert page.locator('.point').last.locator('i').count()==1
    page.locator('.point').last.hover()
    assert '12,350' in page.inner_text('#tip') and '18,090' not in page.inner_text('#tip')
    page.locator('.key button').first.click()
    page.click('.stock button')
    assert page.locator('.ship').count()==4
    navigate(page,'home')
    page.click('.due button')
    assert page.is_visible('#dSettle')
    page.keyboard.press('Escape')
    page.click('#themeBtn')
    page.reload()
    assert page.locator('html').get_attribute('data-theme')=='dark'
    page.click('#themeBtn')
    page.click('.shortcuts [data-open=trip]')
    page.fill('[data-tf=bags]','٩٩٩٩٩')
    assert page.input_value('[data-tf=bags]')=='99999'
    assert page.locator('[data-tf=bags]').evaluate('el=>el.scrollWidth<=el.clientWidth')
    page.click('[data-step="-1"]')
    assert page.input_value('[data-tf=bags]')=='99998'
    page.fill('[data-tf=bags]','2')
    page.click('#addTripRow')
    rows=page.locator('[data-tf=farmerId]')
    rows.last.select_option(rows.first.input_value())
    assert page.is_disabled('#trSubmit')
    page.locator('[data-create=farmers]').last.click()
    page.fill('#newName','فلاح تجريبي')
    page.click('#dPerson .btn.pri')
    page.locator('[data-tf=bags]').last.fill('3')
    assert page.inner_text('#trSumBags')=='5'
    page.click('#trSubmit')
    data=stored(page)
    assert len(data['trips'][0]['shipIds'])==2
    assert data['ships'][0]['recv']==3 and data['ships'][1]['recv']==2
    sid=data['ships'][0]['id']
    page.locator('[data-sell-ship]').first.click()
    assert not page.is_checked('#slFull')
    page.click('[data-create=customers]')
    page.fill('#newName','زبون تجريبي')
    page.click('#dPerson .btn.pri')
    page.fill('[data-lf=bags]','4')
    page.fill('[data-lf=kg]','٢٫٥')
    assert page.is_disabled('#slSubmit')
    page.fill('[data-lf=bags]','3')
    page.fill('[data-lf=price]','72,50')
    page.click('#addSaleLine')
    page.locator('[data-lf=bags]').last.fill('1')
    page.locator('[data-lf=kg]').last.fill('10')
    options=page.locator('[data-lf=shipId]')
    second=options.last.input_value()
    options.last.select_option(sid)
    assert page.is_disabled('#slSubmit')
    options.last.select_option(second)
    assert page.inner_text('#slTotSum')=='901.25'
    page.click('#slSubmit')
    sold=stored(page)
    assert sold['invoices'][0]['paid']==0 and len(sold['receipts'])==len(data['receipts'])
    assert sold['ships'][0]['sold']==3 and sold['ships'][1]['sold']==1
    page.click('#searchBtn')
    page.fill('#gsearch',sid)
    page.locator('#matches [data-ship-detail]').first.click()
    assert page.locator('#dDetail tbody tr').count()==1
    assert '181.25' in page.inner_text('#dDetail')
    page.click('#dDetail [data-settle-ship]')
    assert page.input_value('#stAmt')=='181.25'
    page.fill('#stAmt','182')
    assert page.is_disabled('#stSubmit')
    page.fill('#stAmt','100,25')
    page.click('#stSubmit')
    assert stored(page)['settlements'][0]['amount']==100.25
    assert stored(page)['invoices'][0]['paid']==0
    navigate(page,'home')
    page.click('#searchBtn')
    page.fill('#gsearch','زبون تجريبي')
    page.click('#matches [data-cust-detail]')
    page.click('#dDetail [data-collect-cust]')
    page.fill('#pyAmt','100.25')
    page.click('#pySubmit')
    assert stored(page)['invoices'][0]['paid']==100.25
    page.click('.shortcuts [data-open=pay]')
    page.select_option('#pyCust',sold['invoices'][0]['customerId'])
    page.fill('#pyAmt','806')
    page.click('#pySubmit')
    page.reload()
    assert stored(page)['customers'][-1]['credit']==5
    assert stored(page)['invoices'][0]['paid']==901.25
    page.click('.shortcuts [data-open=sale]')
    page.fill('[data-lf=bags]','1')
    page.fill('[data-lf=kg]','3')
    page.check('#slFull')
    page.click('#slSubmit')
    assert stored(page)['receipts'][0]['amount']==216
    assert '13,472.25' in page.inner_text('.metric.income')
    navigate(page,'more')
    page.click('[data-more-sub=backup]')
    with TemporaryDirectory() as folder:
        with page.expect_download() as downloaded:
            page.click('#exportBtn')
        file=Path(folder)/'backup.json'
        downloaded.value.save_as(file)
        before=stored(page)
        page.click('#themeBtn')
        page.once('dialog',lambda d:d.accept())
        page.set_input_files('#importInput',file)
        page.wait_for_function("document.documentElement.dataset.theme==='light'")
        assert stored(page)==before
    print('Workflow OK')


def compatibility(browser):
    import json
    for name in ('original/index.html','index.html','pre-react.html'):
        old = browser.new_page(offline=True, reduced_motion='reduce')
        old.goto((ROOT/'previous'/name).as_uri())
        data = stored(old)
        assert data
        old.close()
        data['settings']['shopName'] = 'اختبار استرجاع ' + name
        page = browser.new_page(offline=True, reduced_motion='reduce')
        page.goto(URL+'#backup')
        def upload(payload):
            page.set_input_files('#importInput',{
                'name':'backup.json','mimeType':'application/json',
                'buffer':json.dumps(payload).encode()
            })
        page.once('dialog',lambda d:d.accept())
        upload(data)
        page.wait_for_function("name=>document.getElementById('shopNameLabel').textContent===name", arg=data['settings']['shopName'])
        page.reload()
        assert not page.locator('#storageWarning').count()
        assert stored(page)==data
        upload({**data, 'counters':{}})
        page.wait_for_selector('#toast.on')
        assert 'غير صالح' in page.inner_text('#toast')
        assert stored(page)==data
        page.close()
    print('All three archived V12 formats restored. Malformed backup rejected.')


def interactions(browser):
    for reduced in (False, True):
        page=browser.new_page(offline=True, viewport={'width':390,'height':844},
                              reduced_motion='reduce' if reduced else 'no-preference')
        page.set_default_timeout(4000)
        page.goto(URL)
        page.wait_for_selector('#bars')
        page.evaluate("Promise.all(document.getAnimations().map(a=>a.finished))")
        for mode in ['bars','curve','bars']:
            page.locator('#'+mode).evaluate('el=>el.click()')
            page.wait_for_selector('#'+mode+'[aria-pressed=true]')
        page.evaluate("Promise.all(document.getAnimations().map(a=>a.finished.catch(()=>{})))")
        assert page.locator('.bar').first.evaluate("el=>getComputedStyle(el).opacity")=='1'
        assert page.locator('#plot svg').evaluate("el=>getComputedStyle(el).opacity")=='0'
        page.locator('.point').last.hover()
        assert '18,090' in page.inner_text('#tip')
        page.select_option('#period','14')
        assert page.locator('.bar').count()==28
        page.click('.shortcuts [data-open=trip]')
        if reduced:
            assert not page.evaluate('document.getAnimations().length')
        page.fill('[data-tf=bags]','17')
        page.click('[data-create=carriers]')
        page.keyboard.press('Escape')
        assert page.input_value('[data-tf=bags]')=='17'
        page.keyboard.press('Escape')
        assert page.locator('dialog[open]').count()==0
        page.close()

    page=browser.new_page(offline=True,reduced_motion='reduce')
    page.set_default_timeout(4000)
    page.goto(URL)
    data=stored(page)
    for route,query,selector in [
        ('customers',data['customers'][0]['phone'].replace(' ',''),'tr[data-cust-detail]'),
        ('trips',data['trips'][0]['id'],'tbody tr:not(:has(.empty))'),
        ('sales','IV-٤٠','tr[data-inv-detail]'),
        ('shipments',data['ships'][0]['id'],'.ship')
    ]:
        navigate(page,route)
        page.fill('.quick-search input',query)
        assert page.locator(selector).count()==1,route
        page.fill('.quick-search input','zzzzzzz')
        assert page.locator(selector).count()==0
        assert page.is_visible('.empty')
    navigate(page,'settings')
    page.fill('#setPrice','٧٥,٥٠')
    page.click('#settingsForm .pri')
    assert stored(page)['settings']['defaultPrice']==75.5
    navigate(page,'settlements')
    page.click('[data-open=claim]')
    page.fill('#clAmt','12,25')
    assert page.is_disabled('#clSubmit')
    page.fill('#clNote','فرق وزن')
    page.click('#clSubmit')
    after=stored(page)
    assert after['settlements'][0]['type']=='claim'
    assert after['receipts']==data['receipts']
    assert after['invoices']==data['invoices']
    page.close()
    print('Chart, reduced motion, nested dialogs, filters, settings and claims passed')



if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        page=browser.new_page(reduced_motion='reduce',offline=True)
        page.set_default_timeout(4000)
        errors=[]
        page.on('pageerror',lambda error:errors.append(error))
        page.goto(URL)
        page.evaluate('document.fonts.ready')
        layouts(page)
        workflow(page)
        assert not errors, errors
        interactions(browser)
        compatibility(browser)
        browser.close()
        print('Offline Chromium passed, no page errors')

