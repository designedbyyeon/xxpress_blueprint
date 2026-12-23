import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'msedge', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  const errors = []
  page.setDefaultTimeout(6000)
  const watch = (p) =>
    p.on('pageerror', (e) => {
      console.log(e.message)
      errors.push(e.message)
    })
  watch(page)
  const url = process.argv[2] || 'http://127.0.0.1:5173/'
  const result = await page.goto(url)
  console.log(result.status(), page.url())
  assert.equal(await page.locator('[data-open="works"] small').textContent(), '0')
  assert.equal(await page.locator('[data-open="furniture"] small').textContent(), '0')
  await page.click('#front')
  await page.click('#measure')
  await page.getByText('2,070 mm', { exact: true }).waitFor()
  await page.click('#measure')
  await page.click('[data-quick="vinyl"]')
  await page.fill('[data-field="text"]', '전시 시작')
  await page.selectOption('[data-field="panel"]', 'side')
  assert.equal(await page.inputValue('#field-w'), '380')
  assert.equal(await page.inputValue('#field-h'), '66')
  await page.selectOption('[data-field="panel"]', 'right')
  await page.fill('#field-w', '750')
  await page.fill('#field-x', '1490')
  await page.click('#done')
  await page.click('#three')
  await page.reload()
  await page.locator('.row').first().click()
  assert.equal(await page.inputValue('#field-x'), '1125')
  assert.equal(await page.inputValue('[data-field="text"]'), '전시 시작')
  const png = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 120
    canvas.height = 60
    canvas.getContext('2d').fillRect(15, 10, 60, 30)
    return canvas.toDataURL().split(',')[1]
  })
  await page.setInputFiles('#picture', {
    name: 'decal.png',
    mimeType: 'image/png',
    buffer: Buffer.from(png, 'base64'),
  })
  await page.waitForSelector('.upload img[src^="data:image/webp"]')
  assert.equal(await page.inputValue('#field-h'), '375')
  await page.click('#done')
  await page.click('#share')
  const sheetLink = await page.inputValue('#url')
  const recipient = await browser.newPage()
  watch(recipient)
  await recipient.goto(sheetLink)
  await recipient.locator('.row').first().click()
  assert.equal(await recipient.inputValue('[data-field="panel"]'), 'right')
  assert.equal(
    await recipient.evaluate(async () => {
      const img = document.querySelector('.upload img')
      await img.decode()
      const ctx = document.createElement('canvas').getContext('2d')
      ctx.drawImage(img, 0, 0)
      return ctx.getImageData(0, 0, 1, 1).data[3]
    }),
    0,
  )
  await recipient.close()
  await page.click('#close')
  await page.click('#three')
  await page.click('#info')
  await page.click('#reset')
  await page.click('#accept')
  await page.locator('.row').first().click()
  await page.fill('[data-field="name"]', '전시 테스트 A')
  await page.fill('#field-w', '875')
  await page.fill('#field-inset', '105')
  assert.match(await page.innerText('#hook'), /2065/)
  await page.click('#done')
  await page.click('#add')
  await page.click('[data-add="table"]')
  await page.fill('[data-field="name"]', '가구 추가')
  await page.fill('#field-x', '2435')
  await page.click('#done')
  await page.click('#night')
  await page.click('[data-toggle="hanging"]')
  await page.click('#share')
  const link = await page.inputValue('#url')
  console.log('share length', link.length)
  const copy = await browser.newPage()
  watch(copy)
  await copy.goto(link)
  await copy.waitForTimeout(600)
  console.log(await copy.innerText('#save'), await copy.locator('.row strong').first().textContent())
  assert.equal(await copy.locator('.row strong').first().textContent(), '전시 테스트 A')
  assert.equal(await copy.locator('.pin.hanging').count(), 5)
  await copy.click('[data-open="furniture"]')
  await copy.getByText('가구 추가', { exact: true }).click()
  assert.equal(await copy.inputValue('#field-x'), '2435')
  await copy.close()
  await page.click('#close')
  await page.click('#undo')
  assert.equal(await page.locator('[data-open="furniture"] small').textContent(), '4')
  await page.click('#redo')
  await page.reload()
  await page.click('[data-open="furniture"]')
  await page.getByText('가구 추가', { exact: true }).click()
  assert.equal(await page.inputValue('#field-x'), '2435')
  await page.click('#delete')
  await page.click('#undo')
  await page.click('#info')
  await page.click('#clear')
  await page.click('#accept')
  assert.equal(await page.locator('[data-open="works"] small').textContent(), '0')
  await page.click('#undo')
  assert.equal(await page.locator('[data-open="works"] small').textContent(), '7')
  await page.click('#day')
  await page.click('#plan')
  await page.waitForTimeout(350)
  const { width, height, x, y } = await page.locator('#viewer').boundingBox()
  await page.mouse.click(x + width / 2, y + height / 2)
  await page.waitForTimeout(400)
  console.log('selected', await page.locator('#editor h2').textContent())
  const start = await page.inputValue('#field-x')
  await page.mouse.move(x + width / 2, y + height / 2)
  await page.mouse.down()
  await page.mouse.move(x + width / 2 + 50, y + height / 2 + 20, { steps: 4 })
  await page.mouse.up()
  assert.notEqual(await page.inputValue('#field-x'), start)
  console.log('drag', start, await page.inputValue('#field-x'))
  await page.click('#done')
  await page.click('#three')
  await page.click('[data-toggle="hanging"]')
  await page.mouse.move(450, 270)
  await page.mouse.down()
  await page.mouse.move(185, 295, { steps: 7 })
  await page.mouse.up()
  await page.waitForTimeout(500)
  await page.click('#home')
  await page.locator('.row').nth(5).click()
  assert.equal(
    await page.inputValue('#field-x'),
    String(
      3580 +
        Number(
          await page.evaluate(
            () => JSON.parse(localStorage.getItem('xxpress-room-v1')).data.find((a) => a.type === 'stand').x,
          ),
        ) -
        Number(start),
    ),
  )
  assert.deepEqual(errors, [])
  console.log('PASS')
} finally {
  await browser.close()
}
