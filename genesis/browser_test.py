from playwright.sync_api import sync_playwright
import json
with sync_playwright() as w:
 b=w.chromium.launch(args=['--no-sandbox','--disable-gpu'])
 p=b.new_page(viewport={'width':390,'height':840});p.set_default_timeout(2800)
 errs=[];p.on('pageerror',lambda e:print(e) or errs.append(str(e)))
 p.goto('http://127.0.0.1:8765')
 def enter(n,passwd,wrong=False):
  if not p.is_visible('#login'):p.click('#toggleLocal')
  p.select_option('#lane',str(n));p.fill('#pass',passwd)
  if p.is_visible('#repeat'):p.fill('#repeat',passwd)
  p.click('#enter')
  if wrong:p.wait_for_selector('#notice:text("Locked")')
  else:p.wait_for_selector('#app h1')
 def lock():
  p.click('#lock');p.wait_for_selector('#team')
 a='fictional HR passphrase';c='fictional customer passphrase'
 enter(1,a)
 assert p.inner_text('#app h1')=='HR reconciliation'
 for k,v in dict(name='H-TEST',action='Test action',owner='Reviewer',date='2026-12-12').items():p.fill('[name='+k+']',v)
 p.click('#app form button');p.wait_for_selector('.row')
 assert 'H-TEST' not in p.evaluate('JSON.stringify(localStorage)')
 p.click('#export')
 lock();enter(1,c,True);enter(1,a);assert 'H-TEST' in p.inner_text('#app')
 lock();enter(2,c);assert 'H-TEST' not in p.inner_text('#app')
 p.set_input_files('#file',dict(name='cases.json',mimeType='application/json',buffer=json.dumps([dict(area='HR reconciliation',name='H-TEST',owner='Reviewer',date='2026-12-12',action='Test',state='Open')]).encode()))
 p.wait_for_selector('#info:text("Import only")')
 print('PASS create, encrypted persistence, lock, wrong password, reopen, cross-queue import rejection')
 lock();enter(0,'test business passphrase')
 p.click('#snapshot summary');p.set_input_files('#summaryFile',dict(name='counts.json',mimeType='application/json',buffer=open('proofs/genesis/summary.txt').readlines()[-1].encode()))
 p.wait_for_selector('#summaryResult:text("Appointment starts")')
 assert p.evaluate('document.documentElement.scrollWidth<=390')
 p.click('#sample');p.click('#leave');p.click('.hero a');p.frame_locator('#auditFrame').locator('#cards article').first.wait_for();p.click('#backDesk');assert p.is_visible('#app h1')
 assert not errs
 print('PASS business summary, mobile width, sample exit, audit launch')
 p.click('#sample')
 p.locator('#primary button').nth(2).click()
 p.click('#topics [data-go="Finance"]')
 p.click('[data-axiom]')
 assert p.input_value('[name=topic]')=='Finance'
 p.click('[data-preset="1"]')
 assert p.input_value('[name=topic]')=='Operations'
 p.locator('#primary button').nth(1).click()
 p.click('#topics [data-go="Operations"]')
 p.click('.topicEvidence summary')
 p.click('[data-step=Trials]')
 for k,v in dict(name='TEST-TRIAL',x='6',observed='1',evidence='Fictional seat count',use='Capacity review',reviewer='Reviewer').items():
  p.fill('[name='+k+']',v)
 p.select_option('[name=review]','Confirmed')
 p.click('form.desk button')
 p.wait_for_selector('#app summary:has-text("Theory")')
 assert not errs
 print('PASS topic selection, numeric template, proof review and fictional Theory')
 p.click('.chips [data-go="Research"]')
 p.wait_for_selector('.brief .tag:has-text("Hold")')
 p.click('[data-study=Sources]')
 for key,value in dict(title='Fictional case',url='https://example.com/',finding='Comparison only',expires='2099-01-01').items():p.fill('[name='+key+']',value)
 p.select_option('[name=kind]','Public research')
 p.click('form.desk button.primary')
 p.wait_for_selector('.brief .tag:has-text("Review due")')
 p.click('[data-study=Outcomes]')
 for key,value in dict(actual='28.001',evidence='LOG-1',lesson='Weather').items():p.fill('[name='+key+']',value)
 p.select_option('[name=guard]','Met')
 p.select_option('[name=decision]','Repeat')
 p.click('form.desk button.primary')
 p.wait_for_selector('.brief .tag:has-text("Target met")')
 assert '-0.999' in p.inner_text('.reading')
 assert not errs
 print('PASS research evidence, safeguard, final result and signed variance')
