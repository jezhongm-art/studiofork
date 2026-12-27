import { spawn } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, '..', '..')
const DIST_INDEX = path.join(ROOT_DIR, 'dist', 'index.html')
const HEADERS_FILE = path.join(ROOT_DIR, 'public', '_headers')

function readProductionCsp() {
  if (!existsSync(HEADERS_FILE)) {
    return null
  }
  const text = readFileSync(HEADERS_FILE, 'utf8')
  const match = /^\s*Content-Security-Policy:\s*(.+)$/m.exec(text)
  return match ? match[1].trim() : null
}

async function loadPlaywright() {
  for (const pkg of ['playwright', 'playwright-core']) {
    try {
      return await import(pkg)
    } catch {
      // try next candidate
    }
  }

  const npxRoots = []
  if (process.env.LOCALAPPDATA) {
    npxRoots.push(path.join(process.env.LOCALAPPDATA, 'npm-cache', '_npx'))
  }
  npxRoots.push(path.join(os.homedir(), '.npm', '_npx'))

  for (const npxRoot of npxRoots) {
    if (!existsSync(npxRoot)) continue
    let entries = []
    try {
      entries = readdirSync(npxRoot, { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue
      for (const pkg of ['playwright', 'playwright-core']) {
        const candidates = [
          path.join(npxRoot, entry.name, 'node_modules', pkg, 'index.mjs'),
          path.join(npxRoot, entry.name, 'node_modules', pkg, 'index.js'),
        ]
        for (const candidate of candidates) {
          if (existsSync(candidate)) {
            return await import(pathToFileURL(candidate).href)
          }
        }
      }
    }
  }

  throw new Error(
    'Playwright が見つかりませんでした。`npx -p playwright node tests/e2e/smoke.mjs` またはローカルに playwright をインストールして実行してください。',
  )
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer()
    srv.unref()
    srv.on('error', reject)
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address()
      const port = typeof addr === 'object' && addr ? addr.port : 4173
      srv.close(() => resolve(port))
    })
  })
}

async function waitForServer(url, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 150))
  }
  throw new Error(`vite preview の起動がタイムアウトしました (${url})`)
}

function startPreviewServer(port) {
  const viteBin = path.join(ROOT_DIR, 'node_modules', 'vite', 'bin', 'vite.js')
  const child = spawn(
    process.execPath,
    [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    {
      cwd: ROOT_DIR,
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  )
  let stderr = ''
  child.stderr.on('data', (chunk) => {
    stderr += chunk.toString()
  })
  return {
    child,
    getStderr: () => stderr,
  }
}

async function stopPreviewServer(child) {
  if (!child || child.killed || child.exitCode !== null) return
  child.kill('SIGTERM')
  await new Promise((resolve) => {
    const timer = setTimeout(() => {
      try {
        child.kill('SIGKILL')
      } catch {
        // ignore
      }
      resolve()
    }, 3000)
    child.once('exit', () => {
      clearTimeout(timer)
      resolve()
    })
  })
}

async function assertNoHorizontalOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    docScrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body.scrollWidth,
  }))
  const overflowPx = Math.max(
    0,
    metrics.docScrollWidth - metrics.innerWidth,
    metrics.bodyScrollWidth - metrics.innerWidth,
  )
  if (overflowPx > 0) {
    throw new Error(
      `${label}: 横はみ出し ${overflowPx}px 検出 (innerWidth=${metrics.innerWidth}, doc=${metrics.docScrollWidth}, body=${metrics.bodyScrollWidth})`,
    )
  }
}

async function runViewportSuite(browser, baseUrl, cspHeader, profile) {
  const failures = []
  const consoleErrors = []
  const pageErrors = []
  const cspViolations = []

  const context = await browser.newContext({
    viewport: profile.viewport,
    isMobile: profile.isMobile,
    hasTouch: profile.isMobile,
    serviceWorkers: 'block',
  })

  await context.addInitScript(() => {
    window.__e2eCspViolations = []
    document.addEventListener('securitypolicyviolation', (event) => {
      window.__e2eCspViolations.push({
        directive: event.violatedDirective,
        blockedURI: event.blockedURI,
        sourceFile: event.sourceFile,
      })
    })
  })

  await context.route('**/*', async (route) => {
    const req = route.request()
    const url = new URL(req.url())

    // Static vite preview has no Worker backend; emulate unauthenticated API responses cleanly
    if (url.origin === baseUrl && url.pathname.startsWith('/api/')) {
      if (url.pathname === '/api/auth/me') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json; charset=utf-8',
          body: JSON.stringify({ user: null }),
        })
        return
      }
      if (url.pathname === '/api/public/feed') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json; charset=utf-8',
          body: JSON.stringify({ projects: [] }),
        })
        return
      }
      if (url.pathname === '/api/health') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json; charset=utf-8',
          body: JSON.stringify({
            ok: true,
            storageBackend: 'd1-chunks',
            aiCapabilities: { songstarter: 'local-theory', splitter: 'client-hpss' },
            timestamp: Date.now(),
          }),
        })
        return
      }
      await route.fulfill({
        status: 404,
        contentType: 'application/json; charset=utf-8',
        body: JSON.stringify({ error: 'Not Found' }),
      })
      return
    }

    if (cspHeader && url.origin === baseUrl && req.resourceType() === 'document') {
      const response = await route.fetch()
      const headers = { ...response.headers(), 'content-security-policy': cspHeader }
      await route.fulfill({ response, headers })
      return
    }

    await route.continue()
  })

  const page = await context.newPage()
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text())
    }
  })
  page.on('pageerror', (err) => {
    pageErrors.push(err instanceof Error ? err.message : String(err))
  })

  const collectCspViolations = async (routeLabel) => {
    const items = await page.evaluate(() => {
      const list = Array.isArray(window.__e2eCspViolations) ? [...window.__e2eCspViolations] : []
      window.__e2eCspViolations = []
      return list
    })
    for (const item of items) {
      cspViolations.push(`${routeLabel}: ${item.directive} (${item.blockedURI || 'inline'})`)
    }
  }

  try {
    // 1. Route checks: /, /projects, /studio/demo-midnight-groove
    const routes = [
      { path: '/', waitForSelector: 'main, header' },
      { path: '/projects', waitForSelector: '[data-testid="open-choice-btn-demo-midnight-groove"]' },
      { path: '/studio/demo-midnight-groove', waitForSelector: '[data-testid="timeline-drop-zone"]' },
    ]
    for (const route of routes) {
      await page.goto(`${baseUrl}${route.path}`, { waitUntil: 'networkidle' })
      await page.locator(route.waitForSelector).first().waitFor({ state: 'visible', timeout: 10000 })
      await assertNoHorizontalOverflow(page, `${profile.name} ${route.path}`)
      await collectCspViolations(`${profile.name} ${route.path}`)
    }

    // 2. /projects -> song select -> 「開く方法を選択」 modal -> 「そのまま開く」 navigation
    await page.goto(`${baseUrl}/projects`, { waitUntil: 'networkidle' })
    const songRowBtn = page.getByTestId('open-choice-btn-demo-midnight-groove')
    await songRowBtn.waitFor({ state: 'visible', timeout: 10000 })
    await songRowBtn.click()

    const choiceModal = page.getByTestId('open-choice-modal')
    await choiceModal.waitFor({ state: 'visible', timeout: 5000 })
    const modalHeading = await page.locator('dialog[open]').innerText()
    if (!modalHeading.includes('開く方法を選択')) {
      throw new Error(`${profile.name}: 「開く方法を選択」モーダル見出しが見つかりません`)
    }

    const openAsIsBtn = page.getByTestId('open-as-is-btn')
    await openAsIsBtn.click()
    await page.waitForURL('**/studio/demo-midnight-groove', { timeout: 10000 })
    await page.getByTestId('timeline-drop-zone').waitFor({ state: 'visible', timeout: 10000 })
    await assertNoHorizontalOverflow(page, `${profile.name} after-open-as-is`)
    await collectCspViolations(`${profile.name} /projects->studio`)

    // 3a. Playhead snap toggle (smooth <-> bar)
    const snapToggleBtn = page.getByTestId('playhead-snap-toggle')
    await snapToggleBtn.waitFor({ state: 'visible', timeout: 5000 })
    if ((await snapToggleBtn.getAttribute('aria-pressed')) !== 'false') {
      throw new Error(`${profile.name}: playhead-snap-toggle 初期 aria-pressed が false ではありません`)
    }
    await snapToggleBtn.click()
    if ((await snapToggleBtn.getAttribute('aria-pressed')) !== 'true') {
      throw new Error(`${profile.name}: playhead-snap-toggle クリック後の aria-pressed が true になりませんでした`)
    }
    await snapToggleBtn.click()
    if ((await snapToggleBtn.getAttribute('aria-pressed')) !== 'false') {
      throw new Error(`${profile.name}: playhead-snap-toggle 再クリック後の aria-pressed が false になりませんでした`)
    }

    // 3b. Studio Play / Stop
    const playBtn = page.locator('button[aria-label="再生"]').first()
    await playBtn.waitFor({ state: 'visible', timeout: 5000 })
    await playBtn.click()
    await page.locator('button[aria-label="一時停止"]').first().waitFor({ state: 'visible', timeout: 5000 })
    await page.waitForTimeout(150)
    const stopBtn = page.locator('button[aria-label="停止して先頭へ戻す"]').first()
    await stopBtn.click()
    await page.locator('button[aria-label="再生"]').first().waitFor({ state: 'visible', timeout: 5000 })

    // 3b. Studio FX all 5 category tabs
    if (profile.isMobile) {
      await page.locator('div[aria-label="スタジオ操作バー"] button[aria-label="下部ドックを開く"]').click()
    }
    const fxDockTab = page.locator('#dock-tab-fx')
    await fxDockTab.waitFor({ state: 'visible', timeout: 5000 })
    await fxDockTab.click()

    const fxCategories = ['dynamics', 'amp', 'modulation', 'space', 'autopitch']
    for (const cat of fxCategories) {
      const tab = page.locator(`#fx-tab-${cat}`)
      await tab.waitFor({ state: 'visible', timeout: 5000 })
      await tab.click()
      const selected = await tab.getAttribute('aria-selected')
      if (selected !== 'true') {
        throw new Error(`${profile.name}: FX タブ ${cat} が aria-selected="true" になりませんでした`)
      }
      const panel = page.locator(`#fx-panel-${cat}`)
      await panel.waitFor({ state: 'visible', timeout: 5000 })
      await assertNoHorizontalOverflow(page, `${profile.name} fx-${cat}`)
    }

    if (profile.isMobile) {
      await page.locator('button[aria-label="下部ドックシートを閉じる"]').click()
    }

    // 3c. Export modal fixed footer fits inside viewport
    const exportOpenBtn = profile.isMobile
      ? page.locator('div[aria-label="スタジオ操作バー"] button[aria-label="書き出しと共有を開く"]')
      : page.locator('header[aria-label="トランスポートバー"] button[aria-label="書き出しと共有を開く"]')
    await exportOpenBtn.waitFor({ state: 'visible', timeout: 5000 })
    await exportOpenBtn.click()

    const exportSubmitBtn = page.getByTestId('export-submit-btn')
    await exportSubmitBtn.waitFor({ state: 'visible', timeout: 10000 })
    const dialogBox = await page.locator('dialog[open]').boundingBox()
    const submitBox = await exportSubmitBtn.boundingBox()
    if (!dialogBox || !submitBox) {
      throw new Error(`${profile.name}: Export モーダルまたは送信ボタンの領域を取得できませんでした`)
    }
    const vw = profile.viewport.width
    const vh = profile.viewport.height
    if (
      submitBox.y < -1 ||
      submitBox.y + submitBox.height > vh + 1 ||
      submitBox.x < -1 ||
      submitBox.x + submitBox.width > vw + 1
    ) {
      throw new Error(
        `${profile.name}: Export モーダル固定フッターが画面外にはみ出しています (submit=${JSON.stringify(submitBox)}, viewport=${vw}x${vh})`,
      )
    }
    if (dialogBox.y + dialogBox.height > vh + 1) {
      throw new Error(
        `${profile.name}: Export モーダル本体が画面高さを超過しています (dialogBottom=${dialogBox.y + dialogBox.height}, vh=${vh})`,
      )
    }
    await assertNoHorizontalOverflow(page, `${profile.name} export-modal`)
    await page.locator('dialog[open] button', { hasText: '閉じる' }).first().click()
    await page.locator('dialog[open]').waitFor({ state: 'hidden', timeout: 5000 })
    await collectCspViolations(`${profile.name} studio-actions`)
  } catch (error) {
    failures.push(error instanceof Error ? error.message : String(error))
  } finally {
    await context.close()
  }

  if (consoleErrors.length > 0) {
    failures.push(`${profile.name}: console errors (${consoleErrors.length}): ${consoleErrors.join(' | ')}`)
  }
  if (pageErrors.length > 0) {
    failures.push(`${profile.name}: page errors (${pageErrors.length}): ${pageErrors.join(' | ')}`)
  }
  if (cspViolations.length > 0) {
    failures.push(`${profile.name}: CSP violations (${cspViolations.length}): ${cspViolations.join(' | ')}`)
  }

  return failures
}

function findCachedChromiumExecutable() {
  if (
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH &&
    existsSync(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH)
  ) {
    return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
  }

  const cacheRoots = []
  if (process.env.PLAYWRIGHT_BROWSERS_PATH) {
    cacheRoots.push(process.env.PLAYWRIGHT_BROWSERS_PATH)
  }
  if (process.env.LOCALAPPDATA) {
    cacheRoots.push(path.join(process.env.LOCALAPPDATA, 'ms-playwright'))
  }
  cacheRoots.push(
    path.join(os.homedir(), '.cache', 'ms-playwright'),
    path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright'),
  )

  for (const root of cacheRoots) {
    if (!existsSync(root)) continue
    let dirs = []
    try {
      dirs = readdirSync(root, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
        .sort()
        .reverse()
    } catch {
      continue
    }

    const candidates = []
    for (const dir of dirs) {
      if (dir.startsWith('chromium-')) {
        candidates.push(
          path.join(root, dir, 'chrome-win64', 'chrome.exe'),
          path.join(root, dir, 'chrome-win', 'chrome.exe'),
          path.join(root, dir, 'chrome-linux', 'chrome'),
          path.join(root, dir, 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'),
          path.join(root, dir, 'chrome-mac-arm64', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'),
        )
      } else if (dir.startsWith('chromium_headless_shell-')) {
        candidates.push(
          path.join(root, dir, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'),
          path.join(root, dir, 'chrome-headless-shell-linux64', 'chrome-headless-shell'),
        )
      }
    }
    for (const candidate of candidates) {
      if (existsSync(candidate)) {
        return candidate
      }
    }
  }
  return null
}

async function launchChromium(playwright) {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
    return playwright.chromium.launch({
      headless: true,
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    })
  }
  try {
    return await playwright.chromium.launch({ headless: true })
  } catch (err) {
    const cachedExe = findCachedChromiumExecutable()
    if (!cachedExe) {
      throw err
    }
    return playwright.chromium.launch({ headless: true, executablePath: cachedExe })
  }
}

async function main() {
  if (!existsSync(DIST_INDEX)) {
    console.error('[e2e] dist/index.html が見つかりません。先に `npm run build` を実行してください。')
    process.exit(1)
  }

  const playwright = await loadPlaywright()
  const cspHeader = readProductionCsp()
  const port = await getFreePort()
  const baseUrl = `http://127.0.0.1:${port}`
  const server = startPreviewServer(port)

  let browser = null
  try {
    await waitForServer(baseUrl)
    browser = await launchChromium(playwright)

    const profiles = [
      { name: 'PC (1440x900)', viewport: { width: 1440, height: 900 }, isMobile: false },
      { name: 'Mobile (390x844)', viewport: { width: 390, height: 844 }, isMobile: true },
    ]

    const allFailures = []
    for (const profile of profiles) {
      const failures = await runViewportSuite(browser, baseUrl, cspHeader, profile)
      if (failures.length === 0) {
        console.log(`[e2e] PASS ${profile.name}: routes, /projects->studio, play/stop, FX 5 tabs, Export footer, 0 errors/CSP/overflow`)
      } else {
        for (const msg of failures) {
          console.error(`[e2e] FAIL ${msg}`)
        }
        allFailures.push(...failures)
      }
    }

    if (allFailures.length > 0) {
      process.exitCode = 1
    } else {
      console.log('[e2e] ALL SMOKE CHECKS PASSED')
    }
  } catch (error) {
    console.error('[e2e] ERROR:', error instanceof Error ? error.message : String(error))
    const errOut = server.getStderr().trim()
    if (errOut) {
      console.error('[e2e] vite preview stderr:', errOut)
    }
    process.exitCode = 1
  } finally {
    if (browser) {
      await browser.close().catch(() => {})
    }
    await stopPreviewServer(server.child)
  }
}

void main()
