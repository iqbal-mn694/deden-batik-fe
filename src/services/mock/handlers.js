// Purpose: pengganti back-end untuk mode dev. Kunci handler sama dengan kunci di endpoints.js.
// Contract: bentuk request dan response mengikuti kontrak 0.2.0.
// Handler ini tidak dipakai di staging/produksi.
import { ApiError } from '../errors'
import { formatDate, formatNumber, formatPercent, titleCase, todayISO } from '@/utils/format'
import { addDays, formatPeriod, periodRange, toIsoWeek } from '@/utils/period'
import { validateOrder } from '@/utils/validators'
import { createDummyOrders } from './data'

const account = {
  username: import.meta.env.VITE_DEV_USERNAME,
  password: import.meta.env.VITE_DEV_PASSWORD,
}

// Seperti server: motif dan asal dirapikan (trim, spasi ganda dibuang, Title Case).
const clean = (text) => titleCase(String(text).trim().replace(/\s+/g, ' ').toLowerCase())
const toRow = ({ orderDate, motif, color, quantity, customerCity }) => ({
  orderDate,
  motif: clean(motif),
  color: color?.trim() || null,
  quantity: Number(quantity),
  customerCity: clean(customerCity),
  dataSource: 'dummy',
})

let sequence = 0
const newOrder = (input) => {
  const now = new Date().toISOString()
  return { id: `mock-${++sequence}`, ...toRow(input), createdAt: now, updatedAt: now }
}
const orders = createDummyOrders().map(({ tanggal, motif, jumlah, asal }) =>
  newOrder({ orderDate: tanggal, motif, quantity: jumlah, customerCity: asal }),
)

const delay = (ms = 450) => new Promise((resolve) => setTimeout(resolve, ms))
const idNumber = (order) => Number(order.id.slice(5))
const byDateDesc = (a, b) => b.orderDate.localeCompare(a.orderDate) || idNumber(b) - idNumber(a)
const toMonth = (isoDate) => isoDate.slice(0, 7)
const round = (value) => Math.round(value)
const round3 = (value) => Math.round(value * 1000) / 1000
const total = (list) => list.reduce((sum, order) => sum + order.quantity, 0)

function addMonths(yearMonth, count) {
  const [year, month] = yearMonth.split('-').map(Number)
  const date = new Date(year, month - 1 + count, 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

/** Purpose: `q` mencari sebagian teks; `motif` dan `customerCity` harus cocok persis. Contract: api-notes §2. */
function filterOrders({ q = '', motif = '', customerCity = '', from = '', to = '' }) {
  const text = q.trim().toLowerCase()
  const city = customerCity && clean(customerCity)
  return orders.filter(
    (order) =>
      (!text || [order.motif, order.color, order.customerCity].some((v) => v?.toLowerCase().includes(text))) &&
      (!motif || order.motif === clean(motif)) &&
      (!city || order.customerCity === city) &&
      (!from || order.orderDate >= from) &&
      (!to || order.orderDate <= to),
  )
}

/** Purpose: urutan hasil `q`: motif sama persis, lalu diawali `q`, lalu sisanya. Contract: api-notes §2. */
function sortOrders(list, q = '') {
  const text = q.trim().toLowerCase()
  const rank = ({ motif }) => {
    const name = motif.toLowerCase()
    return name === text ? 0 : name.startsWith(text) ? 1 : 2
  }
  return list.sort((a, b) => (text ? rank(a) - rank(b) : 0) || byDateDesc(a, b))
}

function groupBy(list, getKey) {
  const groups = new Map()
  list.forEach((order) => groups.set(getKey(order), [...(groups.get(getKey(order)) ?? []), order]))
  return [...groups]
    .map(([name, rows]) => ({ name, rows, quantity: total(rows) }))
    .sort((a, b) => b.quantity - a.quantity || String(a.name).localeCompare(String(b.name)))
}

/** Purpose: peringkat: `limit` teratas, sisanya digabung "Lainnya" dengan `isOther`. Contract: api-notes §4. */
function ranking(list, key, limit = 10) {
  const all = total(list)
  const item = (name, rows, isOther = false) => ({
    [key]: name,
    quantity: total(rows),
    orderLines: rows.length,
    share: all ? round3(total(rows) / all) : 0,
    isOther,
  })
  const groups = groupBy(list, (order) => order[key])
  const top = groups.slice(0, limit).map((group) => item(group.name, group.rows))
  const rest = groups.slice(limit).flatMap((group) => group.rows)
  return rest.length ? [...top, item('Lainnya', rest, true)] : top
}

/** Purpose: periode bawaan: 12 bulan terakhir yang ada datanya. Contract: api-notes §4. */
function resolvePeriod({ from, to }) {
  const latest = orders.map((order) => order.orderDate).sort().at(-1) ?? todayISO()
  const end = to || latest
  return { from: from || `${addMonths(toMonth(end), -11)}-01`, to: end }
}

/** Purpose: menghitung angka dashboard tiruan. Contract: openapi skema `Dashboard`; api-notes §4. */
function buildDashboard(params) {
  const period = resolvePeriod(params)
  const list = filterOrders(period)
  const topMotifs = ranking(list, 'motif')
  const customerCities = ranking(list, 'customerCity')

  const monthlyTrend = []
  for (let month = toMonth(period.from); month <= toMonth(period.to); month = addMonths(month, 1)) {
    const rows = list.filter((order) => toMonth(order.orderDate) === month)
    monthlyTrend.push({ month, quantity: total(rows), orderLines: rows.length })
  }

  const data = {
    period,
    isEmpty: !list.length,
    cards: {
      totalQuantity: total(list),
      totalOrderLines: list.length,
      topMotif: topMotifs[0] ?? null,
      topCity: customerCities[0] ?? null,
    },
    topMotifs,
    customerCities,
    monthlyTrend,
  }
  const dummy = list.filter((order) => order.dataSource === 'dummy').length
  return { data, meta: { dataSourceMix: { real: list.length - dummy, dummy }, generatedAt: new Date().toISOString() } }
}

const MIN_POINTS = { month: 6, week: 12 }
const HISTORY_POINTS = { month: 12, week: 26 }
const slug = (label) => label.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '')
const periodOf = (date, granularity) => (granularity === 'week' ? toIsoWeek(date) : toMonth(date))
const following = (period) => periodOf(addDays(periodRange(period)[1], 1), period.includes('W') ? 'week' : 'month')

/**
 * Purpose: prediksi tiruan (rata-rata 3 periode terakhir). Server asli hanya memakai data real.
 * Contract: openapi skema `ForecastResult`; api-notes §5.
 */
function buildForecast({ granularity = 'month', horizon = granularity === 'week' ? 4 : 3 }) {
  const lastActualPeriod = periodOf(orders.map((order) => order.orderDate).sort().at(-1), granularity)
  const top = groupBy(orders, (order) => order.motif).slice(0, 5).map((group) => group.name)
  const groups = [
    ...top.map((label) => ({ label, type: 'motif', rows: orders.filter((order) => order.motif === label) })),
    { label: 'Lainnya', type: 'other', rows: orders.filter((order) => !top.includes(order.motif)) },
    { label: 'Total', type: 'total', rows: orders },
  ]

  const series = groups
    .filter((group) => group.rows.length)
    .map(({ label, type, rows }) => {
      const totals = new Map(groupBy(rows, (order) => periodOf(order.orderDate, granularity)).map((g) => [g.name, g.quantity]))
      const actual = []
      for (let period = [...totals.keys()].sort()[0]; period <= lastActualPeriod; period = following(period)) {
        actual.push({ period, quantity: totals.get(period) ?? 0 })
      }

      const enough = actual.length >= MIN_POINTS[granularity]
      const recent = actual.slice(-3)
      const base = recent.reduce((sum, point) => sum + point.quantity, 0) / recent.length
      const forecast = []
      for (let period = following(lastActualPeriod); enough && forecast.length < horizon; period = following(period)) {
        forecast.push({ period, value: round(base), lower: round(base * 0.8), upper: round(base * 1.2) })
      }

      return {
        seriesId: slug(label),
        label,
        type,
        status: enough ? 'ok' : 'insufficient_data',
        pointsAvailable: actual.length,
        minPointsRequired: MIN_POINTS[granularity],
        actual: actual.slice(-HISTORY_POINTS[granularity]),
        forecast,
      }
    })

  return {
    granularity,
    generatedAt: new Date().toISOString(),
    stale: false,
    model: { name: 'rata-rata 3 periode terakhir (data tiruan)', version: 'mock', intervalMethod: 'plus_minus_20' },
    lastActualPeriod,
    series,
  }
}

/** Purpose: ringkasan tiruan beserta rekomendasinya. Contract: openapi skema `Summary`; api-notes §6. */
function buildSummary({ from, to }) {
  const { data } = buildDashboard({ from, to })
  const period = { ...data.period, label: `${formatDate(from)} - ${formatDate(to)}` }
  const share = ({ quantity, share: value }) => ({ quantity, share: value })
  const facts = {
    dataSource: 'dummy',
    totalQuantity: data.cards.totalQuantity,
    totalOrderLines: data.cards.totalOrderLines,
    topMotifs: data.topMotifs.filter((item) => !item.isOther).slice(0, 5).map((item) => ({ motif: item.motif, ...share(item) })),
    topCities: data.customerCities.filter((item) => !item.isOther).slice(0, 5).map((item) => ({ customerCity: item.customerCity, ...share(item) })),
    monthlyTrend: data.monthlyTrend.map(({ month, quantity }) => ({ month, quantity })),
    forecasts: [],
  }
  const base = { period, facts, source: 'template', createdAt: new Date().toISOString() }

  if (data.isEmpty) {
    return { ...base, id: null, text: 'Tidak ada pesanan pada periode ini.', recommendations: [], fallbackReason: 'NO_DATA' }
  }

  facts.forecasts = buildForecast({ horizon: 1 })
    .series.filter((item) => item.status === 'ok')
    .slice(0, 7)
    .map(({ seriesId, label, actual, forecast }) => ({
      seriesId,
      label,
      granularity: 'month',
      lastActualQuantity: actual.at(-1).quantity,
      nextPeriod: forecast[0].period,
      value: forecast[0].value,
      lower: forecast[0].lower,
      upper: forecast[0].upper,
    }))

  const [motif] = facts.topMotifs
  const [city] = facts.topCities
  const next = facts.forecasts.find((item) => item.label === motif.motif)
  const change = next && (next.value - next.lastActualQuantity) / Math.max(next.lastActualQuantity, 1)
  const range = next && `${formatNumber(next.lower)}-${formatNumber(next.upper)} potong`
  const recommendations = [
    change > 0.05 && `Siapkan stok ${motif.motif} lebih banyak untuk ${formatPeriod(next.nextPeriod)}: perkiraan ${range}.`,
    change < -0.05 && `Permintaan ${motif.motif} diperkirakan turun (${range}). Tahan produksi baru dan habiskan stok yang ada dulu.`,
    city.share >= 0.5 && `Sebagian besar pesanan dari ${city.customerCity} (${formatPercent(city.share)}). Prioritaskan promosi dan pengiriman ke ${city.customerCity}.`,
    !facts.forecasts.length && 'Catat setiap pesanan di aplikasi secara rutin supaya prediksi bisa dibuat.',
  ].filter(Boolean)

  const text =
    `Pada periode ${period.label}, motif ${motif.motif} paling banyak dipesan (${formatNumber(motif.quantity)} potong), ` +
    `asal pelanggan terbanyak ${city.customerCity}. ` +
    (next ? `Perkiraan ${formatPeriod(next.nextPeriod)} sekitar ${range}; ini perkiraan, bukan kepastian. ` : '') +
    'Data mengandung data dummy.'

  return { ...base, id: 'mock-summary', text, recommendations: recommendations.slice(0, 3), fallbackReason: 'AI_SERVICE_UNAVAILABLE' }
}

// Contract: api-notes §3: header = baris 1, baris tidak valid dilewati.
const COLUMNS = {
  tanggal: 'orderDate',
  motif: 'motif',
  warna: 'color',
  jumlah: 'quantity',
  asal_pelanggan: 'customerCity',
}
const REQUIRED = ['tanggal', 'motif', 'jumlah', 'asal_pelanggan']
const TEMPLATE = 'tanggal,motif,warna,jumlah,asal_pelanggan\n2026-06-08,Ondel,Oren Gold,100,Jakarta\n'

/** Purpose: membaca file CSV impor di mode dev. Contract: api-notes §3. */
function parseCsv(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/)
  const separator = lines[0].includes(';') ? ';' : ','
  const headers = lines[0].split(separator).map((cell) => cell.trim().toLowerCase())
  const missing = REQUIRED.filter((name) => !headers.includes(name))
  if (missing.length) {
    const details = Object.fromEntries(missing.map((name) => [name, 'Kolom tidak ditemukan.']))
    throw new ApiError('Kolom wajib tidak ditemukan di file.', 400, details, 'IMPORT_MISSING_COLUMNS')
  }

  const valid = []
  const errors = []
  let totalRows = 0
  lines.slice(1).forEach((line, index) => {
    const cells = line.split(separator).map((cell) => cell.trim())
    if (!cells.some(Boolean)) return
    totalRows += 1

    const raw = Object.fromEntries(Object.entries(COLUMNS).map(([header, key]) => [key, cells[headers.indexOf(header)] ?? '']))
    const values = {
      ...raw,
      orderDate: raw.orderDate.replace(/^(\d{2})[-/](\d{2})[-/](\d{4})$/, '$3-$2-$1'),
      quantity: raw.quantity.replace(/\s*(pt|potong)$/i, ''),
    }
    const [problem] = Object.entries(validateOrder(values))
    if (!problem) return valid.push(values)

    const [key, message] = problem
    const field = Object.keys(COLUMNS).find((header) => COLUMNS[header] === key)
    errors.push({ row: index + 2, field, value: raw[key], message })
  })
  if (!totalRows) throw new ApiError('File tidak berisi baris data.', 400, undefined, 'IMPORT_EMPTY_FILE')
  return { valid, errors, totalRows }
}

// Isi VITE_DEV_MUST_CHANGE_PASSWORD=true untuk mencoba halaman "Buat password baru".
let mustChangePassword = import.meta.env.VITE_DEV_MUST_CHANGE_PASSWORD === 'true'
const mockUser = () => ({ username: account.username, displayName: 'Admin Deden Batik', mustChangePassword })
const loginResult = () => ({
  success: true,
  data: { accessToken: 'mock-token', expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(), user: mockUser() },
})

export const mockHandlers = {
  async login({ username, password }) {
    await delay()
    if (username !== account.username || password !== account.password) {
      throw new ApiError('Username atau password salah.', 401, undefined, 'INVALID_CREDENTIALS')
    }
    return loginResult()
  },

  async changePassword({ currentPassword, newPassword }) {
    await delay()
    if (currentPassword !== account.password) {
      const errors = { currentPassword: 'Password lama salah.' }
      throw new ApiError('Password belum bisa diganti. Periksa kolom yang ditandai.', 400, errors, 'VALIDATION_ERROR')
    }
    account.password = newPassword
    mustChangePassword = false
    return loginResult()
  },

  async getMe() {
    return { success: true, data: mockUser() }
  },

  async listOrders({ page = 1, limit = 20, ...filters }) {
    await delay(300)
    const found = sortOrders(filterOrders(filters), filters.q)
    const meta = { page, limit, totalItems: found.length, totalPages: Math.ceil(found.length / limit) }
    return { success: true, data: found.slice((page - 1) * limit, page * limit), meta }
  },

  async getOrderOptions() {
    await delay(200)
    const unique = (key) => [...new Set(orders.map((order) => order[key]))].sort((a, b) => a.localeCompare(b))
    const dates = orders.map((order) => order.orderDate).sort()
    const dateRange = { min: dates[0] ?? null, max: dates.at(-1) ?? null }
    return { success: true, data: { motifs: unique('motif'), customerCities: unique('customerCity'), dateRange } }
  },

  async createOrder(input) {
    await delay()
    const created = newOrder(input)
    orders.push(created)
    return { success: true, data: created }
  },

  async updateOrder({ id, ...input }) {
    await delay()
    const index = orders.findIndex((item) => item.id === id)
    if (index === -1) throw new ApiError('Pesanan tidak ditemukan.', 404)
    orders[index] = { ...orders[index], ...toRow(input), updatedAt: new Date().toISOString() }
    return { success: true, data: orders[index] }
  },

  async deleteOrder({ id }) {
    await delay()
    const index = orders.findIndex((item) => item.id === id)
    if (index === -1) throw new ApiError('Pesanan tidak ditemukan.', 404)
    orders.splice(index, 1)
    return { success: true, data: { id } }
  },

  async importOrders({ file }) {
    await delay(700)
    if (!file.name.toLowerCase().endsWith('.csv')) {
      throw new ApiError('Mode dev hanya membaca CSV. Impor Excel menunggu integrasi back-end.', 415)
    }
    const { valid, errors, totalRows } = parseCsv(await file.text())
    valid.forEach((values) => orders.push(newOrder(values)))
    return {
      success: true,
      data: {
        fileName: file.name,
        totalRows,
        imported: valid.length,
        skipped: errors.length,
        errors: errors.slice(0, 100),
        forecastRefresh: valid.length ? 'queued' : 'skipped',
      },
    }
  },

  async getImportTemplate() {
    await delay(200)
    return new Blob([TEMPLATE], { type: 'text/csv' })
  },

  async getDashboard(params) {
    await delay()
    return { success: true, ...buildDashboard(params) }
  },

  async getForecast(params) {
    await delay(600)
    return { success: true, data: buildForecast(params) }
  },

  async createSummary(period) {
    await delay(900)
    return { success: true, data: buildSummary(period) }
  },
}
