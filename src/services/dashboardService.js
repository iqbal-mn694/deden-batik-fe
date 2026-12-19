import { callApi } from './api'
import { formatMonth, formatNumber, formatPercent } from '@/utils/format'
import { formatPeriod } from '@/utils/period'

// Contract: skema `Dashboard`, `ForecastResult`, dan `Summary` di kontrak 0.2.0.
// `dataSource` tidak dikirim: server memakai bawaannya.

/**
 * Purpose: menyeragamkan item peringkat menjadi { name, total, share } untuk grafik.
 * Contract: openapi skema `ShareItemMotif` dan `ShareItemCity`.
 */
const toBar = (name, { quantity, share }) => ({ name, total: quantity, share })

/**
 * Purpose: mengambil angka dashboard. Tanpa `from`/`to`, server memakai 12 bulan terakhir yang ada datanya.
 * Contract: openapi `GET /dashboard` (getDashboard), skema `Dashboard` dan `DashboardMeta`; api-notes §4.
 */
export async function getDashboard(period) {
  const { data, meta } = await callApi('getDashboard', period)
  return {
    period: data.period,
    isEmpty: data.isEmpty,
    hasDummy: (meta?.dataSourceMix?.dummy ?? 0) > 0,
    cards: data.cards,
    motifs: data.topMotifs.map((item) => toBar(item.motif, item)),
    regions: data.customerCities.map((item) => toBar(item.customerCity, item)),
    trend: data.monthlyTrend.map(({ month, quantity }) => ({ period: month, total: quantity })),
  }
}

/**
 * Purpose: mengambil prediksi tersimpan: { granularity, stale, model, lastActualPeriod, series }.
 * Contract: openapi `GET /forecast` (getForecast), skema `ForecastResult`; api-notes §5.
 */
export const getForecast = async (params) => (await callApi('getForecast', params)).data

/**
 * Purpose: mengubah `facts` menjadi daftar angka sumber di bawah teks ringkasan.
 * Contract: openapi skema `Summary.facts`; api-notes §6.
 */
function toFigures({ totalQuantity, totalOrderLines, topMotifs = [], topCities = [], monthlyTrend = [], forecasts = [] }) {
  const pieces = (value) => `${formatNumber(value)} potong`
  const share = (item) => `${pieces(item.quantity)} (${formatPercent(item.share)})`
  return [
    ['Total pesanan', pieces(totalQuantity)],
    ['Baris pesanan', formatNumber(totalOrderLines)],
    ...topMotifs.map((item) => [`Motif ${item.motif}`, share(item)]),
    ...topCities.map((item) => [`Asal ${item.customerCity}`, share(item)]),
    ...monthlyTrend.map((item) => [`Pesanan ${formatMonth(item.month)}`, pieces(item.quantity)]),
    ...forecasts.map((item) => [
      `Prediksi ${item.label}, ${formatPeriod(item.nextPeriod)}`,
      `${pieces(item.value)} (rentang ${formatNumber(item.lower)} - ${formatNumber(item.upper)}; periode terakhir ${formatNumber(item.lastActualQuantity)})`,
    ]),
  ].map(([label, value]) => ({ label, value }))
}

/**
 * Purpose: meminta ringkasan insight untuk satu periode.
 * Contract: openapi `POST /summary` (createSummary), skema `SummaryRequest` dan `Summary`; api-notes §6.
 */
export async function createSummary({ from, to }) {
  const { data } = await callApi('createSummary', { from, to })
  return { ...data, figures: toFigures(data.facts) }
}
