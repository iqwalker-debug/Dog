from playwright.sync_api import sync_playwright
import json
import os
base=os.getenv('GENESIS_URL','http://127.0.0.1:8765')
width=int(os.getenv('GENESIS_WIDTH','390'))
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('GENESIS_CHROME') or None,args=['--no-sandbox','--disable-gpu'])
 p=b.new_page(viewport={'width':width,'height':840});p.set_default_timeout(9000)
 errs=[];p.on('pageerror',lambda e:print(e) or errs.append(str(e)))
 p.goto(base)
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
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 p.click('#sample');p.click('#leave');p.click('.hero a');p.frame_locator('#auditFrame').locator('#cards article').first.wait_for();p.click('#backDesk');assert p.is_visible('#app h1')
 assert not errs
 print('PASS business summary, mobile width, sample exit, audit launch')
 p.click('#sample')
 assert p.locator('.areamap .tile').count()==17
 for area,word in [('Liability','Hold'),('Finance','On track'),('Goals','Watch'),('Hiring','No records')]:
  assert word in p.inner_text('.areamap [data-go="'+area+'"]'),area
 assert p.locator('.legend li').count()==4
 p.click('.areamap [data-go="Liability"]');assert p.inner_text('#app h1')=='Liability';p.evaluate("view('Overview')")
 print('PASS business map: 17 areas, hold/watch/on track/no records, legend, tile opens area')
 p.click("#app [data-go=\"Profit desk\"]")
 p.wait_for_selector(".pulse .big:has-text(\"$35.00\")")
 assert "−$15.00" in p.inner_text("#projection")
 p.fill("#simmoved","2");assert "$35.00" in p.inner_text("#projection")
 p.click("#pin");p.wait_for_selector("#pinNote:has-text(\"Estimate saved\")")
 p.fill("#capacity","1");assert "Unstable" in p.inner_text("#signals")
 p.click("#loadDemand");assert len(p.input_value("#demand").split(","))==14
 assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
 p.fill("#ideaGoal","Increase access");p.click("[data-draft='1']")
 assert "Increase access" in p.input_value("[name=question]") and p.input_value("[name=forecast]")=="35.00"
 p.click('.chips [data-go="Profit desk"]')
 p.click("#closeReview");assert p.input_value("[name=brief]")=="DAY-01"
 print("PASS profit, what-if estimate, saved scenario, live methods and review link")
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
 p.wait_for_selector('#app summary:has-text("Theorem")')
 assert 'Theory' not in p.inner_text('#app summary')
 p.click('[data-step=Surveys]')
 for k,v in dict(name='S-TEST',invited='10',yes='4',no='2',unsure='1',context='Shift workers',check='Roster').items():p.fill('[name='+k+']',v)
 p.select_option('[name=agreement]','Agrees')
 p.click('form.desk button')
 p.wait_for_selector('text=4 to 8 possible')
 p.click('summary:has-text("R&D playbook")')
 p.click('[data-eval]')
 p.wait_for_selector('text=Checked every integer')
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errs
 print('PASS topic selection, numeric template, proof review and survey workers')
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
 assert '1 closer' in p.text_content('.scorecard') and '0.999 vs 4.001' in p.text_content('.scorecard')
 assert not errs
 print('PASS research evidence, safeguard, final result and signed variance plus baseline comparison')
 p.click('.chips [data-go=Axioms]')
 p.click('[data-step=Reviews]')
 for k,v in dict(name='REF',reviewer='Owner',prior='Old schedule LOG',advance='Alternate day',benefit='Four visits',challenge='Compared like weeks',scope='Pilot route',gap='Weather',next='Repeat next month').items():p.fill('[name='+k+']',v)
 p.select_option('[name=decision]','Advance')
 p.click('form.desk button')
 p.wait_for_selector('text=Support each REF')
 for k in ['originality','significance','rigour']:p.select_option('[name='+k+']','Supported')
 p.click('form.desk button')
 p.wait_for_selector('summary:has-text("Theory")')
 p.click('summary:has-text("R&D playbook")')
 p.click('[data-retest]')
 assert p.input_value('[name=question]')=='Repeat next month'
 assert p.input_value('[name=forecast]')==''
 print('PASS REF hold, scoped Theory and next test')
 p.goto(base+'/blind.html')
 p.click('button')
 for i in range(2):
  assert 'key ·' not in p.inner_text('body')
  p.locator('form input').first.fill('NONE,NONE')
  p.click('button')
  assert p.is_visible('form')
  p.locator('form input').last.fill('A,A')
  p.click('button')
 assert 'Round 2 key' in p.inner_text('body')
 p.reload()
 p.select_option('#kind',index=1)
 p.fill('#task','Test');p.fill('#key','HIDDEN_977')
 p.click('button')
 assert 'HIDDEN_977' not in p.content()
 p.locator('form input').first.fill('other')
 p.locator('form input').last.fill('HIDDEN_977')
 p.click('button')
 assert 'A challenger passed' in p.inner_text('body')
 assert not errs
 print('PASS hidden custom key, incomplete replies, simultaneous reveal and relabeled holdout')

 if os.getenv('GENESIS_PILOT'):
  p.goto(os.environ['GENESIS_PILOT'])
  p.click('#pilotPanel [data-go=Integrations]');p.click('#examples')
  assert '10 of 10' in p.inner_text('#readout') and '2 checks' in p.inner_text('#readout')
  p.select_option('#sourceType','1');p.fill('#paste','[{"day":"2026-12-01","booking":"V1"},{"day":"2026-12-02","booking":"V2"}]')
  p.click('#columns');p.click('#applyMap');assert '1 check' in p.inner_text('#readout')
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  p.click('#guide');p.click('#pilotPanel [data-go="Axiom studio"]')
  assert '−15' in p.inner_text('#calculated') or '-15' in p.inner_text('#calculated')
  p.fill('#formula','A/0');assert 'Hold' in p.inner_text('#calculated')
  p.select_option('#kit','1');assert '6' in p.inner_text('#calculated')
  assert '36.4%' in p.inner_text('#returnResult')
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  with p.expect_download() as dl:p.click('#freezeKit')
  p.select_option('#kit','2');p.set_input_files('#loadKit',dl.value.path());p.wait_for_selector('#kitNotice:has-text("loaded")')
  p.fill('#disproof','Too costly');p.click('#draftKit')
  assert p.input_value('[name=forecast]')=='6.000'
  p.click('#guide');p.click('#simulate');p.fill('#simmoved','2');assert '$35.00' in p.inner_text('#projection')
  p.click('#guide');p.click('#checks');p.frame_locator('#auditFrame').locator('#cards article').first.wait_for()
  # Wait for the blind page itself (the audit page has a #setup too), its handler and its first paint. The step failed 3 times in CI with the
  # form ready and the click without effect; the cause is not proven, so a failure prints where the click went.
  p.click('#backDesk');p.click('#blindLink');f=p.frame_locator('#auditFrame')
  f.locator('#setup:has(#names)').evaluate('''e=>new Promise(r=>{const t=()=>e.onsubmit&&performance.getEntriesByName('first-contentful-paint').length?r():setTimeout(t,20);t()})''')
  log='''()=>{window.got=[];for(const t of['pointerdown','click','submit'])addEventListener(t,e=>got.push(t+' '+(e.target.id||e.target.tagName)),true)}'''
  p.evaluate(log);f.locator('body').evaluate(log);f.locator('#setup button').click()
  try:f.locator('#desk > textarea').wait_for()
  except Exception:print('Blind form: page got',p.evaluate('got'),'frame got',f.locator('body').evaluate('()=>window.got'),'notice',f.locator('#notice').inner_text());raise
  p.click('#backDesk');assert not errs,errs
  print('PASS',width,'offline trial, audit, integration comparison, JSON mapping, ROI, formula, template round trip, blind test')
