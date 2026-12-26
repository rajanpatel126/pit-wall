import { test, expect, type Page, type APIRequestContext } from '@playwright/test'
import { calendar2027 } from '../../src/lib/schedule-2027'

const preseason = new Date('2026-12-23T12:00:00Z')

async function prepareDashboard(page: Page, request: APIRequestContext) {
  await page.clock.install({ time: preseason })
  // Use the bundled timetable and real archived results, independent of external providers.
  await page.route('**/api/schedule?season=2027', route => route.fulfill({ json: { season: 2027, races: calendar2027, source: 'published-calendar' } }))
  const archivedRace = await request.get('/api/race-results?season=2026&round=23')
  expect(archivedRace.ok()).toBeTruthy()
  const result = await archivedRace.json()
  await page.route('**/api/last-race?season=2026', route => route.fulfill({ json: { ...result, weather: null, stints: [] } }))
  await page.route('**/api/intel', route => route.fulfill({ json: { items: [], source: 'Motorsport.com' } }))
}

async function onboard(page: Page, name = 'Browser Tester') {
  await page.getByRole('textbox', { name: 'Your name' }).fill(name)
  await page.getByRole('button', { name: 'Continue' }).click()
  const antonelli = page.getByRole('button', { name: /Andrea Kimi.*Antonelli/ })
  await expect(antonelli.getByText('1', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /Rafael.*Câmara/ }).getByText('50', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /Max.*Verstappen/ }).getByText('3', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /Lando.*Norris/ }).getByText('4', { exact: true })).toBeVisible()
  await antonelli.click()
  await page.getByRole('button', { name: /Confirm driver/ }).click()
  await page.waitForURL('**/dashboard**')
}

async function expectNoPageOverflow(page: Page) {
  const dimensions = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth }))
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.width + 2)
}

test('system color mode follows device changes and respects saved overrides', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  const mode = page.getByRole('combobox', { name: 'Color mode' })
  const root = page.locator('html')
  await expect(mode).toHaveValue('system')
  await expect(root).toHaveAttribute('data-theme', 'light')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(root).toHaveAttribute('data-theme', 'dark')
  await mode.selectOption('light')
  await page.reload()
  await expect(mode).toHaveValue('light')
  await expect(root).toHaveAttribute('data-theme', 'light')
  await mode.selectOption('system')
  await expect(root).toHaveAttribute('data-theme', 'dark')
  await page.goto('/driver/VER?season=2026')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(root).toHaveAttribute('data-theme', 'light')
})

test('last race classification follows the summary height and scrolls to the final result', async ({ page, request }) => {
  await prepareDashboard(page, request)
  const result = await (await request.get('/api/race-results?season=2026&round=23')).json()
  const stints = result.race.Results.slice(0, 3).map((row: { number: string }) => ({
    driver_number: Number(row.number), stint_number: 1, lap_start: 1, lap_end: 58, compound: 'SOFT',
  }))
  await page.route('**/api/last-race?season=2026', route => route.fulfill({ json: {
    ...result, stints, weather: { air_temperature: 25, track_temperature: 29, humidity: 70, rainfall: 0 },
  } }))
  await page.addInitScript(() => localStorage.setItem('pit-wall-profile', JSON.stringify({
    state: { userName: 'Test', driverCode: 'VER', teamId: 'redbull', onboardingComplete: true }, version: 0,
  })))
  await page.goto('/dashboard')
  const lastRace = page.locator('#last-race')
  const table = lastRace.getByRole('region', { name: /race classification$/ })
  const strategy = lastRace.getByText(/Tyre Strategy/).locator('..')
  await expect(table.locator('tbody tr')).toHaveCount(22)
  for (const width of [1280, 1707]) {
    await page.setViewportSize({ width, height: Math.round(width * 0.625) })
    await strategy.scrollIntoViewIfNeeded()
    await expect.poll(async () => {
      const left = (await strategy.boundingBox())!
      const right = (await table.boundingBox())!
      return Math.abs(left.y + left.height - right.y - right.height)
    }).toBeLessThanOrEqual(2)
    await table.evaluate(el => {
      el.scrollIntoView({ block: 'end', behavior: 'instant' })
      el.scrollTop = el.scrollHeight
    })
    await expect(table.locator('tbody tr').last()).toBeInViewport()
    await expectNoPageOverflow(page)
  }
})

test('onboarding, archived weekends, season rollover and responsive profile lifecycle', async ({ page, request }) => {
  const pageErrors: string[] = []
  page.on('pageerror', error => pageErrors.push(error.message))
  await prepareDashboard(page, request)
  await page.goto('/')
  await onboard(page)
  await expect(page.getByText('2027 preseason · Completed statistics from 2026')).toBeVisible()
  await expect(page.getByRole('img', { name: 'Bahrain International Circuit reference layout' })).toBeVisible()
  const upcoming = page.getByRole('region', { name: 'Upcoming races' })
  await expect(upcoming.getByRole('listitem')).toHaveCount(3)
  const featured = upcoming.locator('[aria-current="true"]')
  await expect(featured).toContainText('Bahrain International Circuit')
  await expect(featured.getByRole('img', { name: 'Bahrain', exact: true })).toBeVisible()
  await expect(featured.getByRole('img', { name: 'Bahrain International Circuit reference map' })).toBeVisible()
  await expect(upcoming.getByRole('link', { name: 'View full calendar' })).toHaveAttribute('href', '#calendar')
  await page.setViewportSize({ width: 1280, height: 800 })
  await expect(upcoming.getByRole('listitem')).toHaveCount(6)
  await expect(upcoming.getByRole('listitem').last()).toContainText('Miami Grand Prix')
  const lastRace = page.locator('#last-race')
  const classification = lastRace.getByRole('region', { name: /race classification$/ })
  await expect(classification.locator('tbody tr')).toHaveCount(22)
  const winner = lastRace.getByText('Race Winner', { exact: true })
  await expect(winner).toBeVisible()
  expect((await classification.boundingBox())!.x).toBeGreaterThan((await winner.boundingBox())!.x)
  await expect(classification.getByRole('columnheader', { name: 'Grid' })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  expect((await classification.boundingBox())!.y).toBeGreaterThan((await winner.boundingBox())!.y)
  await expect(page.getByText('Career Wins', { exact: true })).toBeVisible()
  const fullSeason = page.getByRole('link', { name: 'Full season', exact: true })
  await expect(fullSeason).toHaveAttribute('href', '/driver/ANT?season=2026')
  await expect(fullSeason).toHaveCSS('font-size', '14px')
  await expect(page.getByText('Career Poles', { exact: true })).toBeVisible()
  const constructorWins = page.getByRole('region', { name: 'Grand Prix wins by constructor' })
  await expect(constructorWins.getByRole('listitem').filter({ hasText: 'Mercedes' })).toContainText('13 wins')
  await expect(constructorWins.getByRole('listitem').filter({ hasText: 'Cadillac' })).toContainText('0 wins')
  await expect(page.getByText('191 points behind leader', { exact: true })).toBeVisible()
  await expectNoPageOverflow(page)

  await page.locator('#season-select').selectOption('1950')
  await expect(fullSeason).toHaveAttribute('href', '/driver/ANT?season=1950')
  await expect(page.getByRole('heading', { name: "1950 Drivers' Championship" })).toBeVisible()
  await expect(upcoming).toHaveCount(0)
  await expect(page.getByText('The Constructors’ Championship began in 1958.')).toBeVisible()
  const driverWins = page.getByRole('region', { name: 'Grand Prix wins by driver' })
  await expect(driverWins.getByRole('listitem').filter({ hasText: 'Johnnie Parsons' })).toContainText('1 win')
  await expect(constructorWins).toHaveCount(0)
  await expect(page.getByText('Your favorite driver has no published standings in this season.')).toBeVisible()
  await page.getByRole('link', { name: 'View weekend for British Grand Prix' }).click()
  await page.getByRole('button', { name: 'Explore this circuit' }).click()
  const oldMap = page.getByRole('img', { name: 'Silverstone Circuit 1950 historical layout' })
  await expect(oldMap).toBeVisible()
  await expect(page.locator('#weekend-circuit')).toContainText('4.649 km')
  const oldPath = await oldMap.locator('path').first().getAttribute('d')
  await page.getByText('Full race classification (23 entries)', { exact: true }).click()
  await expect(page.locator('#weekend-hub table tbody tr')).toHaveCount(23)

  await page.locator('#season-select').selectOption('2026')
  await page.getByRole('link', { name: 'View weekend for British Grand Prix' }).click()
  const modernCircuit = page.getByRole('button', { name: 'Explore this circuit' })
  if (await modernCircuit.isVisible()) await modernCircuit.click()
  const modernMap = page.getByRole('img', { name: 'Silverstone Circuit 2026 historical layout' })
  await expect(modernMap).toBeVisible()
  expect(await modernMap.locator('path').first().getAttribute('d')).not.toBe(oldPath)
  await expect(page.locator('#weekend-circuit')).toContainText('5.891 km')

  await page.locator('#weekend-round').selectOption('17')
  const sessionRequests: string[] = []
  page.on('request', req => { if (req.url().includes('/api/session-results')) sessionRequests.push(req.url()) })
  await expect(page.getByText('Qualifying classification', { exact: true })).toBeVisible()
  expect(sessionRequests).toHaveLength(0)
  await page.getByText('Qualifying classification', { exact: true }).click()
  const qualifying = page.getByRole('region', { name: 'Singapore Grand Prix qualifying classification' })
  await expect(qualifying.locator('tbody tr')).toHaveCount(22)
  await expect(qualifying.locator('tbody tr').first().getByText('Q3', { exact: true })).toBeVisible()
  await expect(qualifying).toHaveJSProperty('scrollLeft', 0)
  expect(await qualifying.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
  await page.setViewportSize({ width: 1280, height: 900 })
  await expect(qualifying.getByRole('columnheader', { name: 'Q3' })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByText('Sprint classification', { exact: true }).click()
  await expect(page.getByRole('region', { name: 'Singapore Grand Prix sprint classification' }).locator('tbody tr')).toHaveCount(22)
  expect(sessionRequests.some(url => url.includes('session=sprint'))).toBeTruthy()
  await expectNoPageOverflow(page)

  await page.setViewportSize({ width: 1280, height: 900 })
  await page.reload()
  await expect(page.getByRole('navigation', { name: 'Dashboard sections' })).toBeVisible()
  await expect(constructorWins).toBeVisible()
  const profile = await page.evaluate(() => JSON.parse(localStorage.getItem('pit-wall-profile')!).state)
  expect(profile.userName).toBe('Browser Tester')
  expect(profile.driverCode).toBe('ANT')
  await expectNoPageOverflow(page)
  await page.getByRole('button', { name: '/ edit profile' }).click()
  await page.waitForURL('**/profile')
  await expect(page.getByRole('button', { name: /Andrea Kimi.*Antonelli/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('textbox', { name: 'Your name' })).toHaveCount(0)
  await page.getByRole('button', { name: /Max.*Verstappen/ }).click()
  await page.getByRole('button', { name: 'Save changes' }).click()
  await page.waitForURL('**/dashboard')
  await expect(page.getByRole('heading', { name: "Browser Tester's Pit Wall" })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Full season', exact: true })).toHaveAttribute('href', '/driver/VER?season=2026')
  await page.setViewportSize({ width: 320, height: 568 })
  await page.getByRole('button', { name: '/ edit profile' }).click()
  await page.getByRole('button', { name: 'Change name' }).click()
  const name = page.getByRole('textbox', { name: 'Your name' })
  await expect(name).toHaveValue('Browser Tester')
  await name.fill('   ')
  await expect(page.getByRole('button', { name: 'Save changes' })).toBeDisabled()
  await name.fill('Alex')
  await page.getByRole('link', { name: 'Cancel', exact: true }).click()
  await expect(page.getByRole('heading', { name: "Browser Tester's Pit Wall" })).toBeVisible()
  await page.getByRole('button', { name: '/ edit profile' }).click()
  await page.getByRole('button', { name: 'Change name' }).click()
  await name.fill('  Alex  ')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await page.waitForURL('**/dashboard')
  await page.reload()
  await expect(page.getByRole('heading', { name: "Alex's Pit Wall" })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Full season', exact: true })).toHaveAttribute('href', '/driver/VER?season=2026')
  expect(pageErrors).toEqual([])
})

test('temporary standings failure can be recovered from the dashboard', async ({ page, request }) => {
  await prepareDashboard(page, request)
  await page.addInitScript(() => localStorage.setItem('pit-wall-profile', JSON.stringify({ state: { userName: 'Recovery Test', driverCode: 'ANT', teamId: 'mercedes', onboardingComplete: true }, version: 0 })))
  const pattern = '**/api/standings?season=2026'
  await page.route(pattern, route => route.fulfill({ status: 502, json: { error: 'Simulated provider outage' } }))
  await page.goto('/dashboard')
  const retry = page.getByRole('button', { name: 'Retry data' })
  await expect(retry).toBeVisible()
  await page.unroute(pattern)
  await retry.click()
  await expect(retry).toBeHidden()
  await expect(page.getByText('Career Wins', { exact: true })).toBeVisible()
})

test('standings ticker pauses in place and resumes from that position', async ({ page, request }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await prepareDashboard(page, request)
  await page.addInitScript(() => localStorage.setItem('pit-wall-profile', JSON.stringify({ state: { userName: 'Ticker Test', driverCode: 'ANT', teamId: 'mercedes', onboardingComplete: true }, version: 0 })))
  await page.goto('/dashboard')
  const track = page.locator('.ticker-track')
  const pause = page.getByRole('button', { name: 'Pause standings ticker' })
  await expect(pause).toBeVisible()
  await track.evaluate(element => { element.getAnimations()[0].currentTime = 15_000 })
  const position = () => track.evaluate(element => ({
    time: Number(element.getAnimations()[0].currentTime),
    offset: new DOMMatrixReadOnly(getComputedStyle(element).transform).m41,
    count: element.children.length,
  }))
  const before = await position()
  expect(before.offset).toBeLessThan(-1)

  // The pointer can stay over the sticky ticker during trackpad scrolling.
  await page.locator('[aria-label="Driver standings ticker"]').hover()
  for (const delta of [600, -600]) {
    const start = await position()
    const scrollY = await page.evaluate(() => window.scrollY)
    await page.mouse.wheel(0, delta)
    await expect.poll(() => page.evaluate(() => window.scrollY)).not.toBe(scrollY)
    await expect(track).toHaveCSS('animation-play-state', 'running')
    await expect.poll(async () => (await position()).time).toBeGreaterThan(start.time)
  }

  await pause.click()
  await expect(track).toHaveCSS('animation-play-state', 'paused')
  const paused = await position()
  expect(paused.time).toBeGreaterThanOrEqual(before.time)
  expect(paused.offset).toBeLessThanOrEqual(before.offset)
  expect(paused.count).toBe(before.count)
  await page.waitForTimeout(300)
  expect(await position()).toEqual(paused)

  await page.getByRole('button', { name: 'Resume standings ticker' }).click()
  await expect(track).toHaveCSS('animation-play-state', 'running')
  await expect.poll(async () => (await position()).time).toBeGreaterThan(paused.time + 50)
  expect((await position()).offset).toBeLessThan(paused.offset)
})

test('teammate battle uses singular and plural win labels', async ({ page, request }) => {
  await prepareDashboard(page, request)
  await page.addInitScript(() => localStorage.setItem('pit-wall-profile', JSON.stringify({ state: { userName: 'Win Label Test', driverCode: 'HAM', teamId: 'ferrari', onboardingComplete: true }, version: 0 })))
  await page.goto('/dashboard')
  const battle = page.getByRole('region', { name: 'Teammate battle' })
  const rival = battle.getByLabel('Compare against')
  await expect(battle.getByText('1 win', { exact: true })).toHaveCount(2)
  await rival.selectOption('oscar-piastri')
  await expect(battle.getByText('0 wins', { exact: true })).toBeVisible()
  await rival.selectOption('kimi-antonelli')
  await expect(battle.getByText('10 wins', { exact: true })).toBeVisible()
  await expect(battle.getByText('1 win', { exact: true })).toHaveCount(1)
})

test('dashboard controls stay visible and standings remain navigable while scrolling', async ({ page, request }) => {
  await prepareDashboard(page, request)
  await page.addInitScript(() => localStorage.setItem('pit-wall-profile', JSON.stringify({ state: { userName: 'Navigation Test', driverCode: 'VER', teamId: 'redbull', onboardingComplete: true }, version: 0 })))
  await page.goto('/dashboard')
  const controls = page.getByRole('banner', { name: 'Dashboard controls' })
  const season = page.getByLabel('Season', { exact: true })
  const navigation = page.getByRole('navigation', { name: 'Dashboard sections' })
  await season.selectOption('2024')
  const standings = page.getByRole('heading', { name: "2024 Drivers' Championship" })
  await expect(standings).toBeVisible()

  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 900 })
    await navigation.getByRole('link', { name: 'Standings' }).click()
    await expect.poll(async () => (await controls.boundingBox())?.y).toBe(0)
    await expect.poll(async () => (await standings.boundingBox())!.y).toBeGreaterThanOrEqual((await controls.boundingBox())!.height)
    await expectNoPageOverflow(page)
    if (width < 1024) {
      await page.getByRole('link', { name: 'View constructors' }).click()
      await expect.poll(async () => (await page.locator('#constructor-standings').boundingBox())!.y).toBeGreaterThanOrEqual((await controls.boundingBox())!.height)
    } else {
      const list = page.getByRole('region', { name: 'Driver standings list' })
      const dimensions = await list.evaluate(element => ({ height: element.clientHeight, scroll: element.scrollHeight }))
      expect(dimensions.scroll).toBeGreaterThan(dimensions.height)
      await list.evaluate(element => { element.scrollTop = element.scrollHeight })
      await expect.poll(() => list.evaluate(element => element.scrollTop)).toBeGreaterThan(0)
    }
    await navigation.getByRole('link', { name: 'Paddock Intel' }).click()
    await expect.poll(async () => (await controls.boundingBox())?.y).toBe(0)
    await expect(season).toBeVisible()
    const backToTop = page.getByRole('button', { name: 'Back to top' })
    await expect(backToTop).toBeVisible()
    await backToTop.click()
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
    await expect(backToTop).toBeHidden()
  }
  for (const year of [1950, 1958, 1980, 2000, 2026]) {
    await season.selectOption(String(year))
    await expect(page.getByRole('heading', { name: `${year} Drivers' Championship` })).toBeVisible()
    const list = page.getByRole('region', { name: 'Driver standings list' })
    const height = await list.evaluate(element => ({ top: element.getBoundingClientRect().top, bottom: element.getBoundingClientRect().bottom }))
    const right = await page.locator('#constructor-standings').locator('..').boundingBox()
    expect(height.bottom).toBeLessThanOrEqual(right!.y + Math.max(right!.height, 384) + 2)
    await expectNoPageOverflow(page)
  }
})

test('race replay accumulates newest-first race control messages and rewinds history', async ({ page, request }) => {
  await prepareDashboard(page, request)
  await page.addInitScript(() => localStorage.setItem('pit-wall-profile', JSON.stringify({ state: { userName: 'Replay Test', driverCode: 'ANT', teamId: 'mercedes', onboardingComplete: true }, version: 0 })))
  await page.route('**/api/replay?*', route => route.fulfill({ json: {
    season: 2026, round: '23', raceName: 'Replay fixture', start: '2026-12-06T13:00:00Z', duration: 240,
    totalLaps: 3, laps: [{ time: 0, lap: 1 }, { time: 80, lap: 2 }, { time: 160, lap: 3 }], chequeredAt: 230,
    intervals: { 2: [{ time: 20, gap: 5.123, interval: 1.456 }] },
    drivers: Array.from({ length: 20 }, (_, i) => ({ number: i + 1, code: `D${i + 1}`, name: `Driver ${i + 1}`, colour: '#00D2BE' })),
    events: Array.from({ length: 20 }, (_, i) => ({ time: i === 0 ? 0 : 5, driver: i + 1, position: i + 1 })),
    notices: Array.from({ length: 25 }, (_, i) => ({ time: i * 10, category: 'Flag', message: `Race control message ${i}` })),
  } }))
  await page.goto('/dashboard')
  await page.getByRole('button', { name: 'Load race replay' }).click()
  const control = page.getByRole('region', { name: 'Race control', exact: true })
  const history = control.getByRole('region', { name: 'Race control message history' })
  const timeline = page.getByRole('slider', { name: 'Replay timeline' })
  await expect(control.getByText('0 messages', { exact: true })).toBeVisible()
  await expect(history).toHaveCount(0)

  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await page.clock.runFor(1100)
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await expect(history.getByRole('listitem').filter({ hasText: 'Race control message 0' })).toHaveCount(1)
  await timeline.fill('25')
  await expect(page.getByText('Lap 1 / 3', { exact: true })).toBeVisible()
  await expect(page.getByText('+1.456', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Gap to leader' }).click()
  await expect(page.getByText('+5.123', { exact: true })).toBeVisible()
  await expect(control.getByText('3 messages', { exact: true })).toBeVisible()
  await expect(history.getByRole('listitem')).toHaveText([
    /Race control message 2$/, /Race control message 1$/, /Race control message 0$/,
  ])

  await timeline.fill('160')
  await expect(page.getByText('Final lap', { exact: true })).toBeVisible()
  await timeline.fill('240')
  await expect(page.getByText('Chequered flag', { exact: true })).toBeVisible()
  await expect(control.getByText('25 messages', { exact: true })).toBeVisible()
  await expect(history.getByRole('listitem').first()).toContainText('Race control message 24')
  await expect(history.getByRole('listitem').last()).toContainText('Race control message 0')
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    const dimensions = await history.evaluate(element => ({ height: element.clientHeight, scroll: element.scrollHeight }))
    expect(dimensions.scroll).toBeGreaterThan(dimensions.height)
    if (width === 1440) {
      const tower = page.getByRole('region', { name: 'Timing tower' })
      await expect.poll(async () => Math.abs((await tower.boundingBox())!.height - (await control.boundingBox())!.height)).toBeLessThan(2)
      expect(dimensions.height).toBeGreaterThan(576)
    }
    await history.evaluate(element => { element.scrollTop = element.scrollHeight })
    await expect.poll(() => history.evaluate(element => element.scrollTop)).toBeGreaterThan(0)
    await expectNoPageOverflow(page)
  }

  await timeline.fill('10')
  await expect(control.getByText('2 messages', { exact: true })).toBeVisible()
  await expect(history.getByRole('listitem').first()).toContainText('Race control message 1')
  await page.getByRole('button', { name: 'Restart', exact: true }).click()
  await expect(control.getByText('0 messages', { exact: true })).toBeVisible()
  await expect(history).toHaveCount(0)
})

test('weekend briefing supports both themes and replay positions follow the timeline', async ({ page, request }) => {
  await prepareDashboard(page, request)
  await page.addInitScript(() => localStorage.setItem('pit-wall-profile', JSON.stringify({ state: { userName: 'Map Test', driverCode: 'ANT', teamId: 'mercedes', onboardingComplete: true }, version: 0 })))
  await page.route('**/api/replay?*', route => route.fulfill({ json: {
    season: 2026, round: '23', raceName: 'Replay map fixture', start: '2026-12-06T13:00:00Z', duration: 60,
    drivers: [{ number: 1, code: 'ANT', name: 'Andrea Kimi Antonelli', colour: '#27f4d2' }, { number: 11, code: 'PER', name: 'Sergio Pérez', colour: '#c9a24b', outcome: { status: 'DNF', time: 18 } }],
    events: [{ time: 0, driver: 1, position: 1 }, { time: 0, driver: 11, position: 2 }], notices: [],
  } }))
  await page.route('**/api/replay/track?*', route => {
    const params = new URL(route.request().url()).searchParams
    return params.get('mode') === 'outline'
      ? route.fulfill({ json: { points: [[0, 0], [800, 0], [800, 600], [0, 600], [0, 0]] } })
      : route.fulfill({ json: { from: Number(params.get('from')), cars: { '1': [[0, 0, 0], [10_000, 400, 0], [20_000, 800, 600]] } } })
  })
  await page.goto('/dashboard')
  await page.setViewportSize({ width: 320, height: 700 })
  const brief = page.getByRole('region', { name: 'Weekend briefing' })
  await expect(brief.getByRole('heading', { name: 'Bahrain Grand Prix', exact: true })).toBeVisible()
  const bahrainPhoto = brief.getByRole('img', { name: /Bahrain International Circuit illuminated at night/ })
  await expect(bahrainPhoto).toHaveAttribute('src', '/images/circuits/Bahrain.jpg')
  await bahrainPhoto.evaluate((image: HTMLImageElement) => image.decode())
  await expect(brief.getByRole('link', { name: 'Musco Lighting' })).toHaveAttribute('href', 'https://www.musco.com/me/project/bic/')
  const weekend = page.getByRole('region', { name: 'Race weekend', exact: true })
  await weekend.getByLabel('Choose a Grand Prix').selectOption('11')
  const austriaPhoto = weekend.getByRole('img', { name: /steel bull sculpture at the Red Bull Ring/ })
  await expect(austriaPhoto).toHaveAttribute('src', '/images/circuits/Austria.webp')
  await austriaPhoto.scrollIntoViewIfNeeded()
  await austriaPhoto.evaluate((image: HTMLImageElement) => image.decode())
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    const ratio = await austriaPhoto.evaluate((image: HTMLImageElement) => image.clientWidth / image.clientHeight - image.naturalWidth / image.naturalHeight)
    expect(Math.abs(ratio)).toBeLessThan(0.02)
  }
  await page.setViewportSize({ width: 320, height: 700 })
  await expect(weekend.getByRole('link', { name: 'United Autosports' })).toBeVisible()
  await expect(weekend.getByRole('link', { name: 'CC BY-SA 2.0' })).toHaveAttribute('href', 'https://creativecommons.org/licenses/by-sa/2.0')
  await weekend.getByRole('button', { name: 'Back to next race' }).click()
  await expect(austriaPhoto).toHaveCount(0)
  const bahrainFlag = page.locator('#calendar').getByRole('img', { name: 'Bahrain', exact: true })
  const calendar = page.locator('#calendar')
  await expect(calendar.getByRole('img', { name: /reference map$/ })).toHaveCount(24)
  await expect(calendar.getByText('British GP', { exact: true })).toBeVisible()
  await expect(calendar.getByText('Silverstone Circuit', { exact: true })).toBeVisible()
  await page.setViewportSize({ width: 1280, height: 800 })
  const rows = await calendar.locator('[data-next]').evaluateAll(cards => cards.map(card => card.getBoundingClientRect().top))
  expect(new Set(rows).size).toBe(6)
  expect(rows.filter(top => top === rows[0])).toHaveLength(4)
  await page.setViewportSize({ width: 320, height: 700 })
  await expect(bahrainFlag).toHaveAttribute('src', '/flags/bh.webp')
  const sessionHeading = brief.getByRole('heading', { name: 'Weekend sessions', exact: true })
  const headingContrast = () => sessionHeading.evaluate(heading => {
    const luminance = (colour: string) => {
      const channels = colour.match(/\d+/g)!.slice(0, 3).map(value => Number(value) / 255)
      const [r, g, b] = channels.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const foreground = luminance(getComputedStyle(heading).color)
    const background = luminance(getComputedStyle(heading.closest('aside')!).backgroundColor)
    return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05)
  })
  expect(await headingContrast()).toBeGreaterThanOrEqual(4.5)
  await page.getByRole('combobox', { name: 'Color mode' }).selectOption('light')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  expect(await headingContrast()).toBeGreaterThanOrEqual(4.5)
  await expectNoPageOverflow(page)
  await page.reload()
  await expect(page.getByRole('combobox', { name: 'Color mode' })).toHaveValue('light')
  await page.getByRole('button', { name: 'Load race replay' }).click()
  await page.getByRole('button', { name: 'Show track map' }).click()
  const map = page.getByRole('img', { name: 'Replay map fixture circuit replay map' })
  const marker = map.locator('[data-driver="ANT"] circle')
  await expect(marker).toHaveCount(1)
  const startX = await marker.getAttribute('cx')
  await page.getByRole('slider', { name: 'Replay timeline' }).fill('10')
  await expect(marker).not.toHaveAttribute('cx', startX!)
  await page.getByRole('slider', { name: 'Replay timeline' }).fill('16')
  await expect(marker).toHaveCount(0)
  await page.getByRole('slider', { name: 'Replay timeline' }).fill('20')
  await expect(marker).toHaveCount(1)
  const retiredDriver = page.getByRole('region', { name: 'Timing tower' }).getByRole('listitem').filter({ hasText: 'Sergio Pérez' })
  await expect(retiredDriver).toContainText('DNF')
  await page.getByRole('slider', { name: 'Replay timeline' }).fill('10')
  await expect(retiredDriver).toContainText('P2')
  await expectNoPageOverflow(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.getByRole('combobox', { name: 'Color mode' }).selectOption('dark')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(map).toBeVisible()
  await expectNoPageOverflow(page)
})

test('fast replay keeps the cursor at the last buffered track segment', async ({ page, request }) => {
  await prepareDashboard(page, request)
  const start = Date.parse('2026-12-06T13:00:00Z') / 1000
  const nextWindow = `${start + 120}`
  let release!: () => void
  const hold = new Promise<void>(resolve => { release = resolve })
  await page.addInitScript(() => localStorage.setItem('pit-wall-profile', JSON.stringify({ state: { userName: 'Fast Replay', driverCode: 'ANT', teamId: 'mercedes', onboardingComplete: true }, version: 0 })))
  await page.route('**/api/replay?*', route => route.fulfill({ json: {
    season: 2026, round: '23', raceName: 'Fast replay fixture', start: '2026-12-06T13:00:00Z', duration: 240,
    drivers: [{ number: 1, code: 'ANT', name: 'Andrea Kimi Antonelli', colour: '#27f4d2' }],
    events: [{ time: 0, driver: 1, position: 1 }], notices: [],
  } }))
  await page.route('**/api/replay/track?*', async route => {
    const params = new URL(route.request().url()).searchParams
    if (params.get('mode') === 'outline') return route.fulfill({ json: { points: [[0, 0], [800, 0], [800, 600], [0, 600], [0, 0]] } })
    if (params.get('from') === nextWindow) await hold
    return route.fulfill({ json: { from: Number(params.get('from')), cars: { '1': Array.from({ length: 241 }, (_, i) => [i * 500, 300 + i, 200]) } } })
  })
  await page.goto('/dashboard')
  await page.getByRole('button', { name: 'Load race replay' }).click()
  await page.getByRole('button', { name: 'Show track map' }).click()
  const map = page.getByRole('img', { name: 'Fast replay fixture circuit replay map' })
  const marker = map.locator('[data-driver="ANT"] circle')
  const timeline = page.getByRole('slider', { name: 'Replay timeline' })
  await expect(marker).toHaveCount(1)
  await timeline.fill('110')
  await page.getByLabel('Speed', { exact: true }).selectOption('120')
  const incoming = page.waitForResponse(response => new URL(response.url()).searchParams.get('from') === nextWindow)
  try {
    await page.getByRole('button', { name: 'Play', exact: true }).click()
    await page.clock.runFor(400)
    await expect(timeline).toHaveValue('119')
    await expect(page.getByText('Buffering circuit locations…', { exact: true })).toBeVisible()
    await expect(marker).toHaveCount(1)
  } finally {
    release()
  }
  await incoming
  await expect(page.getByText('Buffering circuit locations…', { exact: true })).toHaveCount(0)
  await page.clock.runFor(200)
  expect(Number(await timeline.inputValue())).toBeGreaterThanOrEqual(120)
  await expect(marker).toHaveCount(1)
})

test('championship chart keeps distinct, readable team colors in light mode', async ({ page, request }) => {
  await prepareDashboard(page, request)
  await page.addInitScript(() => localStorage.setItem('pit-wall-profile', JSON.stringify({ state: { userName: 'Chart Test', driverCode: 'ANT', teamId: 'mercedes', onboardingComplete: true }, version: 0 })))
  await page.goto('/dashboard')
  const progression = page.getByRole('region', { name: 'Championship progression' })
  await progression.getByRole('button', { name: 'Explore points history' }).click()
  const legend = progression.getByRole('group', { name: 'Toggle drivers in the chart' })
  await expect(legend.getByRole('button')).toHaveCount(8)
  await page.getByRole('combobox', { name: 'Color mode' }).selectOption('light')
  const colors = await progression.evaluate(section => {
    const rgb = (value: string) => value.match(/\d+/g)!.slice(0, 3).map(Number)
    const luminance = (channels: number[]) => channels.reduce((sum, channel, index) => {
      const value = channel / 255
      return sum + (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][index]
    }, 0)
    const background = luminance(rgb(getComputedStyle(section).backgroundColor))
    const strokes = [...section.querySelectorAll('polyline')].map(line => getComputedStyle(line).stroke)
    return [...section.querySelectorAll('[aria-pressed]')].map((button, index) => {
      const color = getComputedStyle(button.querySelector('span')!).color
      const channels = rgb(color)
      return { color, contrast: (background + 0.05) / (luminance(channels) + 0.05), chroma: Math.max(...channels) - Math.min(...channels), matchesLine: color === strokes[index] }
    })
  })
  expect(new Set(colors.map(item => item.color)).size).toBe(4)
  for (const item of colors) {
    expect(item.contrast).toBeGreaterThanOrEqual(4.5)
    expect(item.chroma).toBeGreaterThan(70)
    expect(item.matchesLine).toBe(true)
  }
  const antonelli = legend.getByRole('button', { name: /Antonelli/ })
  await antonelli.click()
  await expect(antonelli).toHaveAttribute('aria-pressed', 'false')
  await expect(progression.locator('polyline')).toHaveCount(7)
  await page.getByRole('combobox', { name: 'Color mode' }).selectOption('dark')
  await antonelli.click()
  await expect(progression.locator('polyline')).toHaveCount(8)
  await expectNoPageOverflow(page)
})

test('maximum-length profile names remain visible on a 320px viewport', async ({ page, request }) => {
  await prepareDashboard(page, request)
  await page.setViewportSize({ width: 320, height: 568 })
  const name = 'W'.repeat(24)
  const displayed = `W${'w'.repeat(23)}'s`
  await page.goto('/')
  await page.getByRole('textbox', { name: 'Your name' }).fill(name)
  const preview = page.getByText(displayed, { exact: true })
  await expect(preview).toBeVisible()
  const previewBox = await preview.boundingBox()
  expect(previewBox).not.toBeNull()
  expect(previewBox!.x + previewBox!.width).toBeLessThanOrEqual(320)
  await onboard(page, name)
  const heading = page.getByRole('heading', { name: `${displayed} Pit Wall` })
  await expect(heading).toBeVisible()
  const nameLine = heading.locator('span').first()
  await expect(nameLine).toHaveText(displayed)
  const dimensions = await nameLine.evaluate(element => ({ text: element.scrollWidth, box: element.clientWidth }))
  expect(dimensions.text).toBeLessThanOrEqual(dimensions.box + 2)
  await expectNoPageOverflow(page)

  await page.getByRole('link', { name: 'Full season', exact: true }).click()
  const driverName = page.getByRole('heading', { name: 'Andrea Kimi Antonelli' })
  await expect(driverName).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  const overflow = await driverName.evaluate(element => {
    const card = element.closest('.glass')!.getBoundingClientRect()
    const range = document.createRange()
    range.selectNodeContents(element)
    return Array.from(range.getClientRects()).some(line => line.left < card.left || line.right > card.right)
  })
  expect(overflow).toBe(false)
  await expectNoPageOverflow(page)
})

test('weekly challenge follows the driver and keeps the first answer through Thursday', async ({ page, request }) => {
  await prepareDashboard(page, request)
  await page.goto('/')
  await onboard(page)
  const dashboard = page.getByRole('link', { name: /Weekly challenge/ })
  const path = await dashboard.getAttribute('href')
  expect(path).toContain('?via=weekly')
  await page.getByRole('link', { name: 'My calls', exact: true }).first().click()
  const feature = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Weekly challenge' }) })
  await expect(feature.getByRole('link')).toHaveAttribute('href', path!)
  await feature.getByRole('link').click()
  await expect(page.getByText(/Antonelli/).first()).toBeVisible()
  await page.getByRole('button', { name: 'Skip to the outcome' }).locator('..').getByRole('button').first().click()
  await expect(page.getByText(/Your call:/)).toBeVisible()
  await page.getByRole('link', { name: 'My calls', exact: true }).first().click()
  await expect(feature.getByText(/Your first call/)).toBeVisible()
  await page.reload()
  await expect(feature.getByRole('link').first()).toHaveAttribute('href', path!)
  await feature.getByRole('link', { name: 'Review and challenge a friend' }).click()
  await expect(page.getByText(/Your call:/)).toBeVisible()
  await expect(page.getByText('Who crossed first?')).toBeVisible()
  await page.goto('/moments')
  await page.clock.setFixedTime(new Date('2026-12-24T00:00:00Z'))
  await page.reload()
  await expect(feature.getByRole('link')).not.toHaveAttribute('href', path!)
  await expect(feature.getByText(/Your first call/)).toHaveCount(0)
  await expectNoPageOverflow(page)
  await page.evaluate(() => {
    const profile = JSON.parse(localStorage.getItem('pit-wall-profile')!)
    localStorage.setItem('pit-wall-profile', JSON.stringify({
      ...profile, state: { ...profile.state, driverCode: 'NOR', teamId: 'mclaren' },
    }))
  })
  await page.reload()
  await feature.getByRole('link').click()
  await expect(page.getByText('Norris', { exact: true })).toBeVisible()
})

test('weekly challenge works without storage and falls back when history is down', async ({ page }) => {
  await page.route('**/api/calls', route => route.fulfill({ status: 503, json: {} }))
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage blocked') } })
  })
  await page.goto('/moments')
  await expect(page.getByText(/Shared history is unavailable/)).toBeVisible()
  const weekly = page.locator('section a').first()
  await expect(weekly).toHaveAttribute('href', /via=weekly/)
  await weekly.click()
  await page.getByRole('button', { name: 'Skip to the outcome' }).locator('..').getByRole('button').first().click()
  await expect(page.getByText(/Your call:/)).toBeVisible()
  await expect(page.getByText(/Shared votes are unavailable/)).toBeVisible()
  await page.getByRole('link', { name: 'My calls', exact: true }).first().click()
  await expect(page.getByRole('heading', { name: 'Weekly challenge' }).locator('..')).toContainText('Your first call')
})

test('weekly review uses account history without voting again and allows a challenge', async ({ page }) => {
  const slug = 'silverstone-2024-lap-38'
  const challenge = '12345678-1234-1234-1234-123456789abc'
  let votes = 0
  await page.route('**/api/calls', async route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: {
      signedIn: true, google: true, history: [{ slug, choice: 0, answered_at: '2026-12-23T10:00:00Z', challenge: null }],
    } })
    const action = route.request().postDataJSON().action
    if (action === 'answer') {
      votes++
      expect(route.request().postDataJSON().challenge).toBe(challenge)
      return route.fulfill({ json: { choice: 1, votes: [1, 1], challenge: { id: challenge, mine: false, other: 0 } } })
    }
    return route.fulfill({ json: { id: challenge } })
  })
  await page.addInitScript(() => localStorage.setItem('pit-wall-call:silverstone-2024-lap-38', '1'))
  await page.goto('/moments/' + slug + '?via=weekly')
  await expect(page.getByText('Your call: Box now')).toBeVisible()
  await page.getByRole('button', { name: 'Challenge a friend' }).click()
  await expect(page.getByLabel('Challenge link')).toHaveValue(new RegExp('via=share#challenge=' + challenge))
  expect(votes).toBe(0)
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.getByRole('button', { name: 'Copy challenge' }).click()
  await expect(page.getByText('Challenge link copied.')).toBeVisible()
  const invite = await page.evaluate(() => navigator.clipboard.readText())
  await page.goto('/moments')
  await page.goto(invite)
  await expect(page.getByText(/A friend challenged you/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Box now' })).toBeVisible()
  await page.getByRole('button', { name: 'Stay out' }).click()
  await expect(page.getByText('You split the call')).toBeVisible()
  expect(votes).toBe(1)
})

test('public race decision works without a profile and reveals the recorded timing', async ({ page, request }) => {
  const path = '/moments/silverstone-2024-lap-38'
  let replays = 0
  await page.route('**/api/replay?*', route => {
    replays++
    const url = new URL(route.request().url())
    expect(url.searchParams.get('round')).toBe('12')
    expect(url.searchParams.get('season')).toBe('2024')
    return route.fulfill({ json: {
      sessionKey: 9558, season: 2024, round: '12', raceName: 'British Grand Prix',
      start: '2024-07-07T15:00:00Z', duration: 600,
      drivers: [{ number: 4, code: 'NOR', name: 'Lando Norris', colour: '#ff8000' }],
      events: [{ time: 10, driver: 4, position: 1 }], notices: [],
    } })
  })
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/')
  await page.getByRole('link', { name: 'Would you box Norris on lap 38?' }).click()
  await expect(page).toHaveURL(new RegExp(path + '$'))
  await expect(page.getByText('Who crossed first?')).toHaveCount(0)
  await page.getByRole('button', { name: 'Box now' }).click()
  await expect(page.getByText('Your call: Box now')).toBeVisible()
  await expect(page.getByText(/The gap swung by 4.451 s/)).toBeVisible()
  expect(replays).toBe(0)
  await page.getByRole('button', { name: 'Open race replay' }).click()
  const timeline = page.getByRole('slider', { name: 'Replay timeline' })
  await expect(timeline).toHaveValue('156')
  await expect(page.getByRole('button', { name: 'Show track map' })).toBeVisible()
  await page.getByRole('button', { name: 'Restart' }).click()
  await expect(timeline).toHaveValue('0')
  await page.getByRole('button', { name: 'Jump to lap 38' }).click()
  await expect(timeline).toHaveValue('156')
  await expectNoPageOverflow(page)
  await page.getByRole('button', { name: 'Close race replay' }).click()
  await page.getByRole('button', { name: /Lap 40, Norris ahead/ }).click()
  await expect(page.getByText('Norris 15:05:51.295')).toBeVisible()
  await expectNoPageOverflow(page)
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByText('Who crossed first?')).toHaveCount(0)
  await page.getByRole('button', { name: 'Stay out' }).click()
  await expect(page.getByText('Your call: Stay out')).toBeVisible()
  await page.getByRole('combobox', { name: 'Color mode' }).selectOption('light')
  await page.setViewportSize({ width: 1280, height: 800 })
  await expectNoPageOverflow(page)
  await page.reload()
  await page.getByRole('button', { name: 'Skip to the outcome' }).click()
  await expect(page.getByText('Who crossed first?')).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('pit-wall-profile'))).toBeNull()
  expect((await request.get('/moments/not-published')).status()).toBe(404)
  const image = await page.locator('meta[property="og:image"]').getAttribute('content')
  expect(image).toBeTruthy()
  const preview = await request.get(new URL(image!, page.url()).pathname)
  expect(preview.headers()['content-type']).toContain('image/png')
  await page.goto('/moments')
  await page.getByRole('combobox', { name: 'Season' }).selectOption('2023')
  await expect(page.locator('section')).toContainText(/RD \d+/)
  await expect(page.getByRole('article')).toHaveCount(22)
  await expect(page.getByRole('article').first()).toContainText('RD 1 Bahrain')
  await expect(page.getByRole('article').nth(1)).toContainText('RD 2 Jeddah')
  await page.getByLabel('Unanswered only').check()
  await expect(page.getByRole('article').nth(9)).toContainText('RD 10 Silverstone')
  await page.getByRole('heading', { name: 'Would you undercut Verstappen in Austin?' }).locator('..').getByRole('link').click()
  await page.getByRole('button', { name: 'Skip to the outcome' }).click()
  await page.route('**/api/replay?*', route => route.fulfill({ json: { season: 2023, round: '18', sessionKey: 9558 } }))
  await page.getByRole('button', { name: 'Open race replay' }).click()
  await expect(page.getByText(/The full replay is unavailable/)).toBeVisible()
  await expect(page.getByText('Who crossed first?')).toBeVisible()
})

test('a fragment invitation survives onboarding and requires an explicit join', async ({ page, request }) => {
  await prepareDashboard(page, request)
  const code = 'AbCdEf0123456789_-WxYz'
  const leagueId = '11111111-1111-4111-8111-111111111111'
  const memberId = '22222222-2222-4222-8222-222222222222'
  const summary = { id: leagueId, name: 'Browser league', season: 2027, owner: false, memberId, displayName: 'Invite Tester' }
  const global = { ...summary, id: '00000000-0000-4000-8000-000000002027', name: 'PIT-League', global: true, displayName: 'Fan 12345678' }
  let joins = 0
  // Isolate the browser invitation flow from any real or local database.
  await page.route('**/api/leagues', async route => {
    if (route.request().method() === 'POST') {
      if (route.request().postDataJSON().action === 'enroll') {
        expect(route.request().postDataJSON()).toEqual({ action: 'enroll' })
        return route.fulfill({ json: { configured: true, leagueId: global.id, leagues: joins ? [summary, global] : [global] } })
      }
      expect(route.request().postDataJSON()).toMatchObject({ action: 'join', invite: code, displayName: 'Invite Tester' })
      joins++
      await route.fulfill({ json: { leagueId } })
    } else await route.fulfill({ json: { configured: true, leagues: joins ? [summary] : [] } })
  })
  await page.route('**/api/leagues?league=*', route => {
    const league = route.request().url().endsWith(global.id) ? global : summary
    const member = { id: memberId, displayName: league.displayName }
    return route.fulfill({ json: { configured: true, detail: { league, members: [member], rounds: [], drivers: [], picks: [], leaderboard: [{ ...member, points: 0, scoredPicks: 0 }], scoringAvailable: true } } })
  })
  await page.goto(`/#invite=${code}`)
  await onboard(page, 'Invite Tester')
  await expect(page.getByLabel('Invitation code')).toHaveValue(code)
  await expect(page.getByRole('heading', { name: 'PIT-League' })).toBeVisible()
  await expect(page.getByText('Your score · 0 pts')).toBeVisible()
  await expect(page.getByText('League settings')).toHaveCount(0)
  await expect(page).toHaveURL(/\/dashboard#predictions$/)
  expect(joins).toBe(0)
  await page.getByRole('button', { name: 'Join league' }).click()
  await expect(page.getByRole('heading', { name: 'Browser league' })).toBeVisible()
  await page.getByText('League settings').click()
  await expect(page.getByRole('button', { name: 'Leave league' })).toBeDisabled()
  expect(joins).toBe(1)

  await page.goto(`/#invite=${code}`)
  await expect(page.getByLabel('Invitation code')).toHaveValue(code)
  await expect(page).toHaveURL(/\/dashboard#predictions$/)
  expect(joins).toBe(1)
})
