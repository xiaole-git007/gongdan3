from pathlib import Path
from playwright.sync_api import sync_playwright

root='http://127.0.0.1:8033/'
with sync_playwright() as p:
    browser=p.chromium.launch(channel='chrome',headless=True)
    t=browser.new_page()
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.set_default_timeout(4500)
    t.goto(root)
    t.click('text=25 个原型页面')
    t.wait_for_selector('a.chip')
    links=t.locator('a.chip').evaluate_all('els=>els.map(x=>x.href)')
    assert len(links)==25
    for link in links:
        resp=t.request.get(link)
        assert resp.ok and '<title>' in resp.text(),link
    t.click('text=模型推理')
    t.click('text=上传图像与录音')
    t.fill('[name=product]','QA-LOCAL')
    t.fill('[name=batch]','TEST')
    for field in ('photo','measure'):
        t.set_input_files('[name='+field+']','frontend/casting.png')
    for point in (40,120):t.click('#pick',position={'x':point,'y':40})
    t.click('form button')
    t.wait_for_selector('dialog',state='hidden')
    t.click('text=人工复核')
    t.fill('[name=person]','QA')
    t.fill('textarea','测试')
    t.click('form button')
    t.wait_for_selector('dialog',state='hidden')
    t.goto(root)
    t.click('text=检测记录')
    t.click('text=查看本地筛查记录')
    t.wait_for_selector('text=QA-LOCAL')
    t.locator('text=打开').first.click()
    assert t.evaluate('current.reviews.length')==1
    for i in range(6):
        t.select_option('select',str(i))
        assert t.evaluate('current.demo')==i
    for path in [Path('frontend/index.html'),Path('../index.html')]:
        if not path.exists():continue
        t.goto(path.resolve().as_uri())
        t.wait_for_selector('text=本地文件筛查')
        assert t.evaluate('typeof choose')=='function'
        assert t.evaluate("getComputedStyle(document.querySelector('.shot')).backgroundImage.includes('casting.png')")
    assert not errors,errors
    print('PASS local upload, measurement, review, reload, switch, 6 demos, 25 pages, offline')
    browser.close()

