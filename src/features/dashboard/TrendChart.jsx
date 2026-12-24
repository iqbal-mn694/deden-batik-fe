import { useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatMonth, formatNumber } from '@/utils/format'
import ChartCard from './ChartCard'
import { chartMarks, MARK_MARGIN, MARK_PADDING, periodLabel, SeasonNote } from './chartMarks'
import ScrollChart from './ScrollChart'
import { AXIS_TICK, CHART_COLORS, CHART_HEIGHT } from './chartTheme'

/**
 * Purpose: grafik tren bulanan. Filter tahun hanya menyaring data yang sudah diterima (`period` = YYYY-MM).
 * Contract: openapi skema `Dashboard` (monthlyTrend); api-notes §4.
 */
export default function TrendChart({ data }) {
  const [year, setYear] = useState('')
  const years = [...new Set(data.map((item) => item.period.slice(0, 4)))].sort().reverse()
  const activeYear = years.includes(year) ? year : ''
  const visible = activeYear ? data.filter((item) => item.period.startsWith(activeYear)) : data

  const yearFilter = (
    <select
      aria-label="Filter tahun"
      className="input w-auto"
      value={activeYear}
      onChange={(event) => setYear(event.target.value)}
    >
      <option value="">Semua tahun</option>
      {years.map((item) => (
        <option key={item} value={item}>
          {item}
        </option>
      ))}
    </select>
  )

  return (
    <ChartCard title="Tren jumlah pesanan per bulan" action={yearFilter}>
      <ScrollChart points={visible.length}>
        <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
          <AreaChart data={visible} margin={MARK_MARGIN}>
            <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
            <XAxis dataKey="period" scale="band" tick={AXIS_TICK} tickFormatter={formatMonth} interval="preserveEnd" minTickGap={12} />
            <YAxis width={44} padding={MARK_PADDING} tick={AXIS_TICK} tickFormatter={formatNumber} />
            <Tooltip labelFormatter={periodLabel} formatter={(value) => [`${formatNumber(value)} potong`, 'Jumlah pesanan']} />
            {chartMarks(visible, 'total')}
            <Area dataKey="total" stroke={CHART_COLORS.primary} strokeWidth={2} fill={CHART_COLORS.primary} fillOpacity={0.15} />
          </AreaChart>
        </ResponsiveContainer>
      </ScrollChart>
      <SeasonNote data={visible} />
    </ChartCard>
  )
}
