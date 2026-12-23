import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { execFileSync } from 'node:child_process'
import { mkdir, access } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { performance } from 'node:perf_hooks'
import { Builder, By, until } from 'selenium-webdriver'
import chrome from 'selenium-webdriver/chrome.js'
import ExcelJS from 'exceljs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const reportDirectory = path.join(root, 'test-results')
const reportPath = path.join(reportDirectory, 'NeuroFlow_Test_Report.xlsx')
const baseUrl = 'http://127.0.0.1:4173'
const appiumUrl = 'http://127.0.0.1:4723'
const apkPath = path.join(root, 'android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk')
const results = []
let loadMetrics = null
let previewProcess = null

async function record(suite, name, test) {
  const started = performance.now()
  try {
    const details = await test()
    results.push({
      suite,
      name,
      status: 'Passed',
      durationMs: Math.round(performance.now() - started),
      details: details || '',
    })
  } catch (error) {
    const details = error instanceof Error ? error.message : String(error)
    results.push({
      suite,
      name,
      status: 'Failed',
      durationMs: Math.round(performance.now() - started),
      details,
    })
  }
}

async function waitForUrl(url, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (previewProcess?.exitCode !== null && previewProcess?.exitCode !== undefined) {
      throw new Error(`Vite preview exited with code ${previewProcess.exitCode}.`)
    }
    try {
      const response = await fetch(url)
      if (response.ok) return
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500))
    }
  }
  throw new Error(`Timed out waiting for ${url}.`)
}

async function startPreview() {
  const viteCli = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js')
  previewProcess = spawn(process.execPath, [
    viteCli,
    'preview',
    '--host',
    '127.0.0.1',
    '--port',
    '4173',
    '--strictPort',
  ], {
    cwd: root,
    stdio: 'ignore',
    windowsHide: true,
  })
  await waitForUrl(`${baseUrl}/login`)
}

async function runSelenium() {
  const chromePaths = [
    process.env.CHROME_BIN,
    ...(process.platform === 'win32'
      ? [
          path.join(process.env.ProgramFiles || 'C:\\Program Files', 'Google', 'Chrome', 'Application', 'chrome.exe'),
          path.join(process.env.LOCALAPPDATA || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
        ]
      : process.platform === 'darwin'
        ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
        : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']),
  ].filter(Boolean)
  let browserPath = ''
  for (const candidate of chromePaths) {
    try {
      await access(candidate)
      browserPath = candidate
      break
    } catch {
      // Try the next standard Chrome installation path.
    }
  }
  if (!browserPath) {
    results.push({
      suite: 'Selenium',
      name: 'Chrome browser setup',
      status: 'Failed',
      durationMs: 0,
      details: 'Chrome was not found. Set CHROME_BIN to the Chrome executable.',
    })
    return
  }

  let driver
  try {
    const options = new chrome.Options()
      .setChromeBinaryPath(browserPath)
      .addArguments('--headless=new', '--disable-gpu', '--window-size=1280,900')
    driver = await new Builder().forBrowser('chrome').setChromeOptions(options).build()

    await record('Selenium', 'Login page renders', async () => {
      await driver.get(`${baseUrl}/login`)
      const heading = await driver.wait(until.elementLocated(By.css('h1')), 15000)
      assert.equal(await heading.getText(), 'Sign in to your garden')
      return 'Login heading is visible.'
    })

    await record('Selenium', 'Protected garden route redirects to login', async () => {
      await driver.get(`${baseUrl}/garden`)
      await driver.wait(until.urlContains('/login'), 15000)
      assert.match(await driver.getCurrentUrl(), /\/login$/)
      return 'Unauthenticated navigation redirected to /login.'
    })

    await record('Selenium', 'Invalid email shows validation error', async () => {
      await driver.get(`${baseUrl}/login`)
      await driver.wait(until.elementLocated(By.css('input[type="email"]')), 10000)
      await driver.findElement(By.css('input[type="email"]')).sendKeys('not-an-email')
      await driver.findElement(By.css('input[type="password"]')).sendKeys('test-password')
      await driver.findElement(By.css('button[type="submit"]')).click()
      const error = await driver.wait(until.elementLocated(By.css('.field-error')), 10000)
      assert.equal(await error.getText(), 'Enter a valid email address.')
      return 'Invalid email was rejected before authentication.'
    })
  } catch (error) {
    results.push({
      suite: 'Selenium',
      name: 'Browser session setup',
      status: 'Failed',
      durationMs: 0,
      details: error instanceof Error ? error.message : String(error),
    })
  } finally {
    if (driver) await driver.quit()
  }
}

function getAndroidDeviceId() {
  const sdkRoot = process.env.ANDROID_HOME
    || process.env.ANDROID_SDK_ROOT
    || (process.platform === 'win32' ? path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk') : '')
  if (!sdkRoot) {
    throw new Error('Android SDK was not found. Set ANDROID_HOME or ANDROID_SDK_ROOT.')
  }
  const adbName = process.platform === 'win32' ? 'adb.exe' : 'adb'
  const adb = path.join(sdkRoot, 'platform-tools', adbName)
  const output = execFileSync(adb, ['devices'], { encoding: 'utf8' })
  const device = output.split(/\r?\n/).find((line) => /^emulator-\d+\s+device\b/.test(line))
  return device?.split(/\s+/)[0] || ''
}

async function switchToWebView(driver) {
  const sessionId = (await driver.getSession()).getId()
  const deadline = Date.now() + 30000
  while (Date.now() < deadline) {
    const response = await fetch(`${appiumUrl}/session/${sessionId}/contexts`)
    if (response.ok) {
      const payload = await response.json()
      const webview = payload.value?.find((context) => context.startsWith('WEBVIEW'))
      if (webview) {
        const switchResponse = await fetch(`${appiumUrl}/session/${sessionId}/context`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: webview }),
        })
        if (!switchResponse.ok) {
          throw new Error(`Appium could not switch to ${webview}.`)
        }
        return
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
  throw new Error('The app WebView was not available in Appium.')
}

async function runAppium() {
  try {
    await access(apkPath)
  } catch {
    results.push({
      suite: 'Appium',
      name: 'Android APK setup',
      status: 'Blocked',
      durationMs: 0,
      details: 'Build the debug APK first with npm run android:build.',
    })
    return
  }

  let deviceId
  try {
    deviceId = getAndroidDeviceId()
  } catch (error) {
    results.push({
      suite: 'Appium',
      name: 'Android emulator setup',
      status: 'Blocked',
      durationMs: 0,
      details: error instanceof Error ? error.message : String(error),
    })
    return
  }
  if (!deviceId) {
    results.push({
      suite: 'Appium',
      name: 'Android emulator setup',
      status: 'Blocked',
      durationMs: 0,
      details: 'No booted Android emulator was found by adb.',
    })
    return
  }

  try {
    const status = await fetch(`${appiumUrl}/status`)
    if (!status.ok) throw new Error('Appium server returned an error.')
  } catch {
    results.push({
      suite: 'Appium',
      name: 'Appium server setup',
      status: 'Blocked',
      durationMs: 0,
      details: 'Start Appium at http://127.0.0.1:4723 with the UiAutomator2 driver installed.',
    })
    return
  }

  let driver
  try {
    driver = await new Builder()
      .usingServer(appiumUrl)
      .forBrowser('')
      .withCapabilities({
        browserName: '',
        platformName: 'Android',
        'appium:automationName': 'UiAutomator2',
        'appium:deviceName': deviceId,
        'appium:app': apkPath,
        'appium:autoGrantPermissions': true,
        'appium:chromedriverAutodownload': true,
        'appium:skipDeviceInitialization': true,
        'appium:newCommandTimeout': 120,
      })
      .build()

    await switchToWebView(driver)
    await record('Appium', 'Android app opens login screen', async () => {
      const heading = await driver.wait(until.elementLocated(By.css('h1')), 20000)
      assert.equal(await heading.getText(), 'Sign in to your garden')
      return `Login screen rendered in WebView on ${deviceId}.`
    })

    await record('Appium', 'Android login form validates invalid email', async () => {
      await driver.wait(until.elementLocated(By.css('input[type="email"]')), 10000)
      await driver.findElement(By.css('input[type="email"]')).sendKeys('not-an-email')
      await driver.findElement(By.css('input[type="password"]')).sendKeys('test-password')
      await driver.findElement(By.css('button[type="submit"]')).click()
      const error = await driver.wait(until.elementLocated(By.css('.field-error')), 10000)
      assert.equal(await error.getText(), 'Enter a valid email address.')
      return 'Invalid email was rejected before authentication.'
    })
  } catch (error) {
    results.push({
      suite: 'Appium',
      name: 'Android WebView session',
      status: 'Failed',
      durationMs: 0,
      details: error instanceof Error ? error.message : String(error),
    })
  } finally {
    if (driver) await driver.quit()
  }
}

function percentile(samples, value) {
  if (samples.length === 0) return 0
  return samples[Math.max(0, Math.ceil(samples.length * value) - 1)]
}

async function runLoadTest() {
  const virtualUsers = 5
  const durationSeconds = 60
  const routes = ['/login', '/garden', '/dashboard']
  const latencies = []
  let requestCount = 0
  let errorCount = 0
  const deadline = Date.now() + durationSeconds * 1000

  await Promise.all(Array.from({ length: virtualUsers }, async (_, userIndex) => {
    let routeIndex = userIndex % routes.length
    while (Date.now() < deadline) {
      const started = performance.now()
      try {
        const response = await fetch(`${baseUrl}${routes[routeIndex]}`, {
          signal: AbortSignal.timeout(10000),
        })
        await response.arrayBuffer()
        latencies.push(Math.round(performance.now() - started))
        requestCount += 1
        if (!response.ok) errorCount += 1
      } catch {
        latencies.push(Math.round(performance.now() - started))
        requestCount += 1
        errorCount += 1
      }
      routeIndex = (routeIndex + 1) % routes.length
      await new Promise((resolve) => setTimeout(resolve, 1000))
    }
  }))

  latencies.sort((left, right) => left - right)
  loadMetrics = {
    target: baseUrl,
    virtualUsers,
    durationSeconds,
    requests: requestCount,
    errors: errorCount,
    averageMs: latencies.length
      ? Math.round(latencies.reduce((sum, latency) => sum + latency, 0) / latencies.length)
      : 0,
    p50Ms: percentile(latencies, 0.5),
    p95Ms: percentile(latencies, 0.95),
    maxMs: latencies.at(-1) || 0,
    requestsPerSecond: Number((requestCount / durationSeconds).toFixed(2)),
  }

  await record('Load', 'Local SPA routes under five virtual users', async () => {
    assert.ok(requestCount > 0, 'No requests were completed.')
    assert.equal(errorCount, 0, `${errorCount} requests failed or returned a non-2xx response.`)
    return `${requestCount} requests; p95 ${loadMetrics.p95Ms} ms; ${loadMetrics.requestsPerSecond} requests/s.`
  })
}

async function writeWorkbook() {
  await mkdir(reportDirectory, { recursive: true })
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'NeuroFlow BioSense automated tests'
  workbook.created = new Date()

  const summary = workbook.addWorksheet('Summary')
  const passed = results.filter((result) => result.status === 'Passed').length
  const failed = results.filter((result) => result.status === 'Failed').length
  const blocked = results.filter((result) => result.status === 'Blocked').length
  summary.addRows([
    ['NeuroFlow BioSense Test Report'],
    ['Generated', new Date()],
    ['Web target', baseUrl],
    ['Passed', passed],
    ['Failed', failed],
    ['Blocked', blocked],
  ])
  summary.getColumn(1).width = 28
  summary.getColumn(2).width = 58
  summary.getRow(1).font = { bold: true, size: 16 }
  summary.getCell('B2').numFmt = 'yyyy-mm-dd hh:mm:ss'

  const details = workbook.addWorksheet('Test Results')
  details.columns = [
    { header: 'Suite', key: 'suite', width: 16 },
    { header: 'Test', key: 'name', width: 48 },
    { header: 'Status', key: 'status', width: 14 },
    { header: 'Duration (ms)', key: 'durationMs', width: 16 },
    { header: 'Details', key: 'details', width: 72 },
  ]
  details.addRows(results)
  details.getRow(1).font = { bold: true }
  details.views = [{ state: 'frozen', ySplit: 1 }]

  const load = workbook.addWorksheet('Load Test')
  load.columns = [
    { header: 'Metric', key: 'metric', width: 28 },
    { header: 'Value', key: 'value', width: 42 },
  ]
  load.addRow({ metric: 'Target', value: loadMetrics?.target || 'Not run' })
  if (loadMetrics) {
    load.addRows([
      { metric: 'Virtual users', value: loadMetrics.virtualUsers },
      { metric: 'Duration (seconds)', value: loadMetrics.durationSeconds },
      { metric: 'Completed requests', value: loadMetrics.requests },
      { metric: 'Failed requests', value: loadMetrics.errors },
      { metric: 'Average latency (ms)', value: loadMetrics.averageMs },
      { metric: 'P50 latency (ms)', value: loadMetrics.p50Ms },
      { metric: 'P95 latency (ms)', value: loadMetrics.p95Ms },
      { metric: 'Maximum latency (ms)', value: loadMetrics.maxMs },
      { metric: 'Throughput (requests/second)', value: loadMetrics.requestsPerSecond },
    ])
  }
  load.getRow(1).font = { bold: true }

  await workbook.xlsx.writeFile(reportPath)
}

async function main() {
  const mode = process.argv[2] || '--all'
  const runWeb = mode === '--all' || mode === '--selenium-only' || mode === '--load-only'
  const runMobile = mode === '--all' || mode === '--appium-only'

  try {
    if (runWeb) {
      await startPreview()
      if (mode === '--all' || mode === '--selenium-only') await runSelenium()
      if (mode === '--all' || mode === '--load-only') await runLoadTest()
    }
    if (runMobile) await runAppium()
  } catch (error) {
    results.push({
      suite: 'Setup',
      name: 'Test target setup',
      status: 'Failed',
      durationMs: 0,
      details: error instanceof Error ? error.message : String(error),
    })
  } finally {
    if (previewProcess && previewProcess.exitCode === null) previewProcess.kill()
  }

  await writeWorkbook()
  for (const result of results) {
    console.log(`${result.status}: ${result.suite} — ${result.name}${result.details ? ` (${result.details})` : ''}`)
  }
  console.log(`Excel report: ${path.relative(root, reportPath)}`)

  if (results.some((result) => result.status !== 'Passed')) process.exitCode = 1
}

await main()
