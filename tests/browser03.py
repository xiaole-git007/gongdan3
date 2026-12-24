from playwright.sync_api import sync_playwright
from pathlib import Path
import json
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True)
    t=b.new_page(viewport={'width':1440,'height':960})
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.set_default_timeout(15000)
    t.goto('http://127.0.0.1:8033/')
    t.wait_for_selector('table')
    t.screenshot(path='outputs/dashboard.png',full_page=True)
    t.click('text=新建检测')
    t.click('form button')
    t.wait_for_selector('#mel',timeout=105000)
    t.wait_for_function("document.querySelector('#mel').height===64")
    t.screenshot(path='outputs/inspection.png',full_page=True)
    for i in [1,2,3,4,5,6,7,0]:
        t.locator('nav button').nth(i).click()
        if i==1:t.wait_for_selector('#detail canvas')
        if i==2:t.wait_for_selector('#ascore:not(:empty)')
    t.click('text=人工复核')
    t.fill('[name=reviewer]','QA')
    t.fill('textarea','测试复核')
    t.click('form button')
    with t.expect_download() as d:t.click('text=导出 JSON')
    obj=json.loads(d.value.path().read_text('utf8'))
    assert obj['reviews'][0]['reviewer']=='QA'
    t.pdf(path='outputs/review.pdf',format='A4')
    t.reload()
    t.wait_for_selector('table')
    t.locator('nav button').nth(6).click()
    t.locator('text=打开').first.click()
    assert t.evaluate('x.reviews.length')==1
    t.set_viewport_size({'width':390,'height':844})
    assert t.evaluate('document.body.scrollWidth')<=390
    assert not errors,errors
    print('PASS dashboard, run, 8 routes, review, JSON, print, reload, mobile')
    b.close()


