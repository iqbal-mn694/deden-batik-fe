import { useState } from 'react'
import Alert from '@/components/ui/Alert'
import DataState from '@/components/ui/DataState'
import Field from '@/components/ui/Field'
import { ChartSkeleton } from '@/components/ui/Skeleton'
import useAsync from '@/hooks/useAsync'
import { getForecast } from '@/services/dashboardService'
import { formatPeriod } from '@/utils/period'
import ForecastChart from './ForecastChart'

// Contract: openapi `GET /forecast`. Prediksi bulanan 3 bulan ke depan dengan 12 titik historis.
const FORECAST_QUERY = { granularity: 'month', horizon: 3, historyPoints: 12 }

const notice = (title, hint) => (
  <DataState state={{ data: true }} isEmpty={() => true} empty={{ title, hint }}>
    {() => null}
  </DataState>
)

/**
 * Purpose: tampilan satu motif menurut statusnya (ok, insufficient_data, unavailable).
 * Contract: openapi skema `ForecastSeries`; api-notes §5 (Tampilan FE per status).
 */
function SeriesView({ series, result }) {
  const unit = 'bulan'
  if (series.status === 'insufficient_data') {
    return notice(
      `Data belum cukup (minimal ${series.minPointsRequired} ${unit})`,
      `Data asli ${series.label} baru ${series.pointsAvailable} ${unit}.`,
    )
  }

  const unavailable = series.status === 'unavailable'
  return (
    <>
      {unavailable && <Alert tone="info">Layanan prediksi sedang tidak tersedia</Alert>}
      <ForecastChart actual={series.actual} forecast={unavailable ? [] : series.forecast} />
      <p className="mt-2 text-xs text-muted">
        {!unavailable && 'Garis utuh adalah data historis, garis putus-putus adalah prediksi; area berwarna menunjukkan rentang nilai perkiraan. '}
        Data aktual sampai {formatPeriod(result.lastActualPeriod)}.
        {!unavailable && ` Metode: ${result.model.name}.`}
      </p>
    </>
  )
}

/**
 * Purpose: bagian prediksi bulanan dengan pilihan motif.
 * Contract: openapi `GET /forecast`; api-notes §5.
 */
export default function ForecastSection() {
  const [seriesId, setSeriesId] = useState('total')

  const forecast = useAsync(() => getForecast(FORECAST_QUERY), [])
  // "Semua motif" (total) ditaruh paling atas di pilihan; "Lainnya" tidak ditampilkan.
  const allSeries = [...(forecast.data?.series ?? [])]
    .filter(({ type }) => type === 'total' || type === 'motif')
    .sort((a, b) => (b.type === 'total') - (a.type === 'total'))
  const selected = allSeries.find((item) => item.seriesId === seriesId) ?? allSeries[0]

  return (
    <section className="card" data-reveal>
      <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Prediksi jumlah pesanan</h2>
          <p className="mt-1 text-sm text-muted">Perkiraan, bukan kepastian. Gunakan sebagai bahan pertimbangan.</p>
        </div>
        <div className="grid gap-3">
          <Field label="Motif" name="forecast-motif" as="select" value={selected?.seriesId ?? ''} onChange={(event) => setSeriesId(event.target.value)}>
            {allSeries.map(({ seriesId: id, label, type }) => (
              <option key={id} value={id}>
                {type === 'total' ? 'Semua motif' : label}
              </option>
            ))}
          </Field>
        </div>
      </div>

      <DataState
        state={forecast}
        skeleton={<ChartSkeleton />}
        errorTitle="Prediksi belum dapat ditampilkan"
        isEmpty={(data) => !data.series.length}
        empty={{ title: 'Belum ada prediksi', hint: 'Prediksi dibuat setelah ada data pesanan.' }}
      >
        {(result) => (
          <div className="space-y-3">
            {result.stale && <Alert tone="info">Prediksi sedang diperbarui</Alert>}
            {selected && (
              <div>
                <SeriesView series={selected} result={result} />
              </div>
            )}
          </div>
        )}
      </DataState>
    </section>
  )
}
