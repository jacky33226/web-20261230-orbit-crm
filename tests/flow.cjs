const { chromium } = require('playwright-core')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const base = process.argv[2]
const errors = []
let browser
const act = (page, name) =>
  page
    .locator('[data-act="' + name + '"]:visible')
    .first()
    .click()
const check = async (page) =>
  assert(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        [...document.querySelectorAll('dialog[open]')].every((d) => d.scrollWidth <= d.clientWidth),
    ),
    page.url() + ' ' + JSON.stringify(page.viewportSize()),
  )
async function audit(p) {
  await p.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
  const issues = await p.evaluate(async () =>
    (await axe.run()).violations.map((v) => [
      v.id,
      v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary]),
    ]),
  )
  if (issues.length) {
    console.log(JSON.stringify(issues))
    errors.push(...issues)
  }
}
async function test() {
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 920 } })
  ctx.setDefaultTimeout(4800)
  ctx.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)))
  ctx.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  const p = await ctx.newPage()
  const click = (a) => act(p, a)
  const wait = (sel) => p.locator(sel).first().waitFor()
  await p.goto(base)
  await wait('#lang')
  await audit(p)

  const goto = async (key) => {
    if (p.viewportSize().width <= 1100) await click('nav')
    await p.locator('nav a[href="#' + key + '"]:visible').click()
    await wait('h1')
    assert.equal(new URL(p.url()).hash, '#' + key)
  }
  const submit = (page) => page.click('form button[type=submit]')
  const fill = (name, value, page = p) => page.fill('[name="' + name + '"]', value)
  for (const width of [320, 390, 768, 1024, 1440]) {
    await p.setViewportSize({ width, height: 850 })
    for (const [index, lang] of ['zh-Hant', 'en', 'ja'].entries()) {
      await p.selectOption('#lang', String(index))
      assert.equal(await p.getAttribute('html', 'lang'), lang)
      for (const [key, form] of [
        ['people', 'people'],
        ['tasks', 'tasks'],
        ['quotes', 'quotes'],
        ['reports'],
        ['pipeline', 'deals'],
      ]) {
        await goto(key)
        await check(p)
        if (form) {
          await click('create:' + form)
          await check(p)
          await p.keyboard.press('Escape')
        }
      }
      await click('details:d0')
      await check(p)
      await click('close')
    }
  }
  await p.reload()
  await wait('#lang')
  assert.equal(await p.getAttribute('html', 'lang'), 'ja')
  await p.selectOption('#lang', '0')
  console.log('3 languages, 5 widths, board, navigation and modals')
  await p.dragAndDrop('[data-id=d0]', '[data-stage="2"]')
  await wait('[data-stage="2"] [data-id=d0]')
  await click('mode:1')
  assert.equal(await p.locator('.tr').count(), 11)
  await click('mode:0')
  await p.selectOption('#owner', '1')
  assert.equal(await p.locator('.card').count(), 2)
  await goto('people')
  await click('create:people')
  await fill('company', '   ')
  await fill('contact', 'Tess')
  await submit(p)
  await wait('.err:not(:empty)')
  await fill('company', 'Luma Studio')
  await submit(p)
  await wait('.err:has-text("已存在")')
  await fill('company', 'Northwave <Test>')
  await fill('email', 'demo@example.com')
  await submit(p)
  await wait('[data-act^="forClient:"]')
  await p.click('[data-act^="forClient:"]')
  await fill('title', '=Demo')
  await fill('value', '1000000000')
  await submit(p)
  await wait('.err:not(:empty)')
  assert.equal(await p.inputValue('[name=value]'), '1000000000')
  await fill('value', '50000')
  await submit(p)
  await wait('[data-act="move:4"]')
  const dealId = (await p.getAttribute('[data-act^="forDeal:tasks:"]', 'data-act')).split(':')[2]
  await p.selectOption('[name=stage]', '3')
  await click('stage')
  await goto('pipeline')
  await p.fill('#query', 'Tess')
  assert.equal(await p.locator('.card').count(), 1)
  await wait('[data-stage="3"] .card')
  await click('details:' + dealId)
  await click('forDeal:tasks:' + dealId)
  await fill('task', 'Send mockup')
  await fill('due', '2024-08-01')
  await submit(p)
  await click('alerts')
  await wait('dialog .taskrow:has-text("Send mockup")')
  await p.click('dialog .taskrow:has-text("Send mockup") [data-act^="toggle:"]')
  await p.waitForSelector('dialog .taskrow:has-text("Send mockup")', { state: 'detached' })
  await click('close')
  await goto('tasks')
  await click('taskFilter:3')
  await wait('.taskrow:has-text("Send mockup")')
  await goto('pipeline')
  await click('details:' + dealId)
  await click('forDeal:quotes:' + dealId)
  await fill('item', 'Design')
  await fill('qty', '2')
  await fill('unit', '20000')
  await click('addLine')
  await p.locator('[name=item]').last().fill('Print')
  await p.locator('[name=unit]').last().fill('999999999')
  await submit(p)
  await wait('.err:not(:empty)')
  await p.locator('[name=unit]').last().fill('10000')
  assert.equal(await p.innerText('#total'), 'NT$50,000')
  await p.selectOption('[name=status]', '2')
  await submit(p)
  await wait('.sheet')
  assert.match(await p.innerText('.sheet'), /50,000/)
  await p.setViewportSize({ width: 320, height: 830 })
  await check(p)
  await p.emulateMedia({ media: 'print' })
  const pdf = await p.pdf({ format: 'A4' })
  assert(pdf.length > 5000)
  await p.emulateMedia({ media: 'screen' })
  await click('close')
  await goto('people')
  await p.fill('#query', 'Northwave')
  await p.click('.tr .link')
  await p.click('[data-act^="edit:people:"]')
  await fill('company', 'Bluewave')
  await submit(p)
  await wait('dialog .titleline')
  await click('close')
  await goto('quotes')
  await p.fill('#query', 'Bluewave')
  await p.click('.tr .link')
  await wait('.sheet')
  assert.match(await p.innerText('.sheet'), /Northwave <Test>/)
  await click('close')
  await goto('pipeline')
  await click('details:' + dealId)
  await click('move:4')
  await click('status:1')
  await wait('[data-act="details:' + dealId + '"]')
  await goto('reports')
  assert.match(await p.innerText('.stats'), /348,000/)
  assert.match(await p.innerText('.stats'), /75%/)
  const download = p.waitForEvent('download')
  await click('export')
  const file = await download
  const csv = fs.readFileSync(await file.path(), 'utf8')
  assert(csv.includes('Bluewave') && csv.includes("'=Demo") && csv.includes('50000'))
  await p.reload()
  await wait('.stats')
  assert.match(await p.innerText('.stats'), /348,000/)
  await audit(p)
  console.log(
    'deal drag, contacts, overdue tasks, quote math, PDF, customer snapshot, win rate, CSV and reload',
  )
  await p.setViewportSize({ width: 1440, height: 920 })
  await goto('pipeline')
  const q = await ctx.newPage()
  await q.goto(base + '#pipeline')
  for (const page of [p, q]) {
    await act(page, 'details:d0')
    await act(page, 'edit:deals:d0')
  }
  await fill('value', '77777', q)
  await submit(q)
  await q.waitForSelector('.titleline')
  await fill('value', '99999')
  await submit(p)
  await wait('.err:not(:empty)')
  assert.match(await p.innerText('.err'), /變更/)
  await click('close')
  await p.reload()
  await wait('[data-id=d0]')
  assert.match(await p.innerText('[data-id=d0]'), /77,777/)
  console.log('concurrent edit rejected, persisted value retained')
  const retryPage = await ctx.newPage()
  await retryPage.addInitScript(() => {
    const failures = Number(sessionStorage.getItem('failures') ?? '2')
    if (failures > 0) {
      sessionStorage.setItem('failures', String(failures - 1))
      indexedDB.open = () => {
        throw Error('blocked')
      }
    }
  })
  await retryPage.goto(base)
  for (const remaining of ['1', '0']) {
    await retryPage.waitForSelector('[data-act=retry]')
    assert.equal(await retryPage.evaluate(() => sessionStorage.getItem('failures')), remaining)
    await Promise.all([retryPage.waitForEvent('load'), act(retryPage, 'retry')])
  }
  await retryPage.waitForSelector('#lang')
  console.log('manual recovery after two failed storage initializations')

  assert.deepEqual(errors, [])
  console.log('PASS', base)
}
test()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(() => browser?.close())
