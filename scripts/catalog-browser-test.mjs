// Exercise the actual prerendered files in a disposable context, without a server.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'

const { chromium } = createRequire(path.resolve('admin/package.json'))('playwright-core')
const root = path.resolve('.output/public')
const origin = 'https://catalog.test'
assert.equal(existsSync(path.join(root, 'admin')), false)
for (const route of ['', 'projects', 'about']) {
  const html = readFileSync(path.join(root, route, 'index.html'), 'utf8')
  assert.match(html, /<a [^>]*href="\/admin\/"[^>]*rel="nofollow"[^>]*>管理后台/)
}
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
)
const errors = []
try {
  const context = await browser.newContext({ baseURL: origin })
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    const name = url.pathname.replace(/^\/(projects|about)$/, '/$1/').replace(/\/$/, '/index.html')
    const file = path.resolve(root, '.' + name)
    if (url.origin !== origin || !file.startsWith(root + path.sep)) return route.abort()
    return route.fulfill({ path: file })
  })
  context.on('page', (page) => {
    page.setDefaultTimeout(6000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error' || /hydration/i.test(m.text())) errors.push(m.text())
    })
  })
  const page = await context.newPage()
  const ready = () =>
    page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__))
  const bookmark = page.getByRole('button', { name: '收藏项目：XiaoWork Blog' })
  const savedFilter = page.locator('.saved-filter')
  const search = page.locator('#project-search')
  const titles = () => page.locator('#project-results h2').allTextContents()
  await page.goto('/')
  await ready()
  await bookmark.click()
  await page.locator('.project-card .bookmark-button[aria-pressed=true]').waitFor()
  await page.getByRole('link', { name: '探索项目' }).click()
  await savedFilter.waitFor()
  assert.equal(await bookmark.getAttribute('aria-pressed'), 'true')
  await savedFilter.click()
  await page.waitForURL('**/projects?saved=1')
  await page.reload()
  await ready()
  await page.locator('.saved-filter[aria-pressed=true]').waitFor()
  assert.deepEqual(await titles(), ['XiaoWork Blog'])
  await savedFilter.click()
  await page.waitForURL('**/projects')
  await search.fill('  ＢＬＯＧ  ')
  await search.press('Enter')
  await page.waitForURL('**/projects?q=*')
  assert.deepEqual(await titles(), ['XiaoWork Blog'])
  assert.deepEqual(await page.locator('.category-filter span').allTextContents(), [
    '1',
    '1',
    '0',
    '0',
  ])
  await page.locator('.category-filter').nth(2).click()
  await page.locator('.empty-state').waitFor()
  await search.press('Escape')
  await page.getByRole('heading', { name: 'XiaoWork ERP' }).waitFor()
  assert.deepEqual(await titles(), ['XiaoWork ERP'])
  await page.goBack()
  await page.locator('.empty-state').waitFor()
  await page.getByRole('button', { name: '查看全部项目' }).click()
  await bookmark.waitFor()
  const tab = await context.newPage()
  await tab.goto('/projects/?saved=1')
  await readyForBookmarks(tab)
  await bookmark.click()
  await tab.getByRole('heading', { name: '还没有收藏项目' }).waitFor()
  await tab.close()
  for (const width of [320, 375, 768, 1280]) {
    await page.setViewportSize({ width, height: 820 })
    await page.locator('.project-card').last().scrollIntoViewIfNeeded()
    await page.waitForFunction(() =>
      [...document.querySelectorAll('.project-cover img')].every(
        (img) => img.complete && img.naturalWidth,
      ),
    )
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      `overflow at ${width}`,
    )
    const entry = page.getByRole('link', { name: '管理后台', exact: true })
    assert.equal(await entry.getAttribute('href'), '/admin/')
    assert.ok(await entry.isVisible())
    const covers = await page
      .locator('.project-cover img')
      .evaluateAll((images) => images.map((image) => new URL(image.currentSrc).pathname))
    assert.equal(covers.length, 3)
    for (const [index, name] of ['journal', 'compass', 'modules'].entries()) {
      assert.ok(covers[index].startsWith('/_nuxt/' + name + '.') && covers[index].endsWith('.svg'))
    }
  }
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('disabled')
      },
    })
  })
  await page.goto('/projects/')
  await page.getByText(/浏览器存储不可用/).waitFor()
  await bookmark.click()
  await savedFilter.click()
  await readyForBookmarks(page)
  assert.deepEqual(await titles(), ['XiaoWork Blog'])
  assert.deepEqual(errors, [])
  console.log(
    'PASS catalog: bookmarks, reload, cross-tab, storage denied, search, history, counts, artwork, 4 widths',
  )
} finally {
  await browser.close()
}

async function readyForBookmarks(page) {
  await page.locator('.saved-filter[aria-pressed=true]').waitFor()
  await page.locator('.project-card .bookmark-button[aria-pressed=true]').waitFor()
}
