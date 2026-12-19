import { useState } from 'react'
import { MapPin, Package, Shapes } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import Alert from '@/components/ui/Alert'
import Button from '@/components/ui/Button'
import DataState from '@/components/ui/DataState'
import Field from '@/components/ui/Field'
import { DashboardSkeleton } from '@/components/ui/Skeleton'
import ChartCard from '@/features/dashboard/ChartCard'
import ForecastSection from '@/features/dashboard/ForecastSection'
import RankedBars from '@/features/dashboard/RankedBars'
import StatCard from '@/features/dashboard/StatCard'
import SummaryCard from '@/features/dashboard/SummaryCard'
import TrendChart from '@/features/dashboard/TrendChart'
import { CHART_COLORS } from '@/features/dashboard/chartTheme'
import useAsync from '@/hooks/useAsync'
import useDebounce from '@/hooks/useDebounce'
import useScrollReveal from '@/hooks/useScrollReveal'
import { getDashboard } from '@/services/dashboardService'
import { formatNumber, formatPercent } from '@/utils/format'
import { TONES } from '@/utils/tone'

const NO_PERIOD = { from: '', to: '' }

/**
 * Purpose: halaman dashboard: kartu angka, grafik, prediksi, dan ringkasan.
 * Contract: openapi `GET /dashboard`; api-notes §4.
 */
export default function DashboardPage() {
  const [period, setPeriod] = useState(NO_PERIOD)
  const applied = useDebounce(period)
  const containerRef = useScrollReveal()

  const dashboard = useAsync(() => {
    if (applied.from && applied.to && applied.from > applied.to) {
      return Promise.reject(new Error('Tanggal mulai tidak boleh setelah tanggal akhir.'))
    }
    return getDashboard(applied)
  }, [applied])

  const handleChange = (event) => setPeriod({ ...period, [event.target.name]: event.target.value })

  return (
    <div ref={containerRef} className="space-y-6">
      <PageHeader title="Dashboard" description="Pola permintaan motif batik berdasarkan data pesanan." />

      <div className="card card-batik flex flex-col gap-3 sm:flex-row sm:items-end">
        <Field label="Dari tanggal" name="from" type="date" value={period.from} onChange={handleChange} className="sm:w-48" />
        <Field label="Sampai tanggal" name="to" type="date" value={period.to} onChange={handleChange} className="sm:w-48" />
        {(period.from || period.to) && (
          <Button variant="ghost" onClick={() => setPeriod(NO_PERIOD)}>
            Atur ulang periode
          </Button>
        )}
      </div>

      <DataState
        state={dashboard}
        skeleton={<DashboardSkeleton />}
        isEmpty={({ isEmpty }) => isEmpty}
        empty={{ title: 'Belum ada data pada periode ini', hint: 'Ubah periode atau tambahkan data pesanan.' }}
      >
        {({ cards, motifs, regions, trend, hasDummy }) => (
          <div className="space-y-6">
            {hasDummy && <Alert tone="info">Mengandung data dummy</Alert>}
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard
                index={0}
                tone={TONES[0]}
                icon={Package}
                label="Total pesanan"
                value={`${formatNumber(cards.totalQuantity)} potong`}
                detail={
                  // Back-end tidak lagi menyimpan nomor nota; jumlah nota hanya tampil bila dikirim.
                  Number.isFinite(cards.totalNotes)
                    ? `${formatNumber(cards.totalOrderLines)} baris · ${formatNumber(cards.totalNotes)} nota`
                    : `${formatNumber(cards.totalOrderLines)} baris pesanan`
                }
              />
              <StatCard
                index={1}
                tone={TONES[1]}
                icon={Shapes}
                label="Motif terbanyak"
                value={cards.topMotif?.motif ?? '-'}
                detail={cards.topMotif && `${formatNumber(cards.topMotif.quantity)} potong (${formatPercent(cards.topMotif.share)})`}
              />
              <StatCard
                index={2}
                tone={TONES[2]}
                icon={MapPin}
                label="Asal pelanggan terbanyak"
                value={cards.topCity?.customerCity ?? '-'}
                detail={cards.topCity && `${formatNumber(cards.topCity.quantity)} potong (${formatPercent(cards.topCity.share)})`}
              />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <ChartCard title="Motif terbanyak">
                <RankedBars data={motifs} />
              </ChartCard>
              <ChartCard title="Sebaran asal pelanggan">
                <RankedBars data={regions} color={CHART_COLORS.soft} />
              </ChartCard>
            </div>

            <TrendChart data={trend} />
          </div>
        )}
      </DataState>

      <ForecastSection />
      <SummaryCard key={`${dashboard.data?.period.from}|${dashboard.data?.period.to}`} period={dashboard.data?.period} />
    </div>
  )
}
