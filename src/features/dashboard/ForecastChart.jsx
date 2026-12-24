import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatNumber } from '@/utils/format'
import { formatPeriod } from '@/utils/period'
import { chartMarks, MARK_MARGIN, MARK_PADDING, periodLabel, SeasonNote } from './chartMarks'
import ScrollChart from './ScrollChart'
import { AXIS_TICK, CHART_COLORS, CHART_HEIGHT } from './chartTheme'

/**
 * Purpose: keterangan satu titik: periode (beserta musim), jumlah, label Historis/Prediksi, dan rentang untuk prediksi.
 * Contract: api-notes §5 (Tampilan FE: label "prediksi", rentang `lower`-`upper`).
 */
function PointTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const { actual, prediction, range, isForecast } = payload[0].payload
  return (
    <div className="rounded-xl border border-glacier-100 bg-white px-3 py-2 text-sm shadow-md">
      <p className="font-medium">{periodLabel(label)}</p>
      <p className="mt-1 flex items-center gap-2">
        {formatNumber(isForecast ? prediction : actual)} potong
        <span className="rounded-full bg-glacier-100 px-2 py-0.5 text-xs font-medium text-waters-800">{isForecast ? 'Prediksi' : 'Historis'}</span>
      </p>
      {isForecast && (
        <p className="text-muted">
          Rentang perkiraan {formatNumber(range[0])} - {formatNumber(range[1])} potong
        </p>
      )}
    </div>
  )
}

/**
 * Purpose: keterangan arti garis dan area. Dibuat sendiri (bukan legenda Recharts) agar tetap terlihat saat grafik digeser.
 * Contract: api-notes §5 (Tampilan FE: garis aktual utuh, prediksi putus-putus, area rentang).
 */
function ChartLegend({ hasForecast }) {
  const stroke = CHART_COLORS.primary
  return (
    <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs">
      <li className="flex items-center gap-1.5">
        <svg width="24" height="8" aria-hidden>
          <line x1="0" y1="4" x2="24" y2="4" stroke={stroke} strokeWidth="2" />
        </svg>
        Historis
      </li>
      {hasForecast && (
        <>
          <li className="flex items-center gap-1.5">
            <svg width="24" height="8" aria-hidden>
              <line x1="0" y1="4" x2="24" y2="4" stroke={stroke} strokeWidth="2" strokeDasharray="6 4" />
            </svg>
            Prediksi
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden className="size-3 rounded-sm" style={{ background: stroke, opacity: 0.15 }} />
            Rentang perkiraan
          </li>
        </>
      )}
    </ul>
  )
}

/**
 * Purpose: grafik data historis (garis utuh) dan prediksi (garis putus-putus) dengan rentang nilai,
 * dipisah garis tegak di data terakhir.
 * Contract: openapi skema `ForecastSeries`; api-notes §5 (Tampilan FE dan Gaya grafik).
 */
export default function ForecastChart({ actual, forecast }) {
  const last = actual.at(-1)
  const isWeekly = actual[0]?.period.includes('W') // label minggu panjang, jadi boleh ada yang dilewati
  const hasForecast = forecast.length > 0
  const data = [
    ...actual.map(({ period, quantity }) => ({ period, actual: quantity })),
    ...forecast.map(({ period, value, lower, upper }) => ({ period, prediction: value, range: [lower, upper], isForecast: true })),
  ]
  // Titik sambung agar garis prediksi dimulai dari data aktual terakhir.
  if (hasForecast && last) {
    Object.assign(data[actual.length - 1], { prediction: last.quantity, range: [last.quantity, last.quantity] })
  }

  return (
    <>
      <ScrollChart points={data.length}>
        <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
          <ComposedChart data={data} margin={MARK_MARGIN}>
            <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
            <XAxis dataKey="period" scale="band" tick={AXIS_TICK} tickFormatter={formatPeriod} interval="preserveEnd" minTickGap={12} />
            <YAxis width={44} padding={MARK_PADDING} tick={AXIS_TICK} tickFormatter={formatNumber} />
            <Tooltip content={<PointTooltip />} />
            {chartMarks(data, 'actual')}
            {hasForecast && <Area dataKey="range" name="Rentang perkiraan" stroke="none" fill={CHART_COLORS.primary} fillOpacity={0.15} />}
            {hasForecast && last && (
              <ReferenceLine
                x={last.period}
                stroke={CHART_COLORS.text}
                strokeDasharray="4 4"
                // Label di kanan garis (wilayah prediksi) supaya tidak menabrak tulisan "Paling ramai" di layar HP.
                label={{ value: 'Prediksi →', position: 'insideTopLeft', fontSize: 11, fill: CHART_COLORS.text }}
              />
            )}
            <Line dataKey="actual" name="Historis" stroke={CHART_COLORS.primary} strokeWidth={2} dot={{ r: 3, fill: CHART_COLORS.primary }} />
            {hasForecast && (
              <Line
                dataKey="prediction"
                name="Prediksi"
                stroke={CHART_COLORS.primary}
                strokeWidth={2}
                strokeDasharray="6 4"
                // Titik kosong hanya untuk periode prediksi; titik sambung sudah punya titik historis.
                dot={({ key, cx, cy, payload }) =>
                  payload.isForecast ? <circle key={key} cx={cx} cy={cy} r={3} fill="#fff" stroke={CHART_COLORS.primary} strokeWidth={2} /> : <g key={key} />
                }
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </ScrollChart>
      <ChartLegend hasForecast={hasForecast} />
      <SeasonNote data={data} />
    </>
  )
}
