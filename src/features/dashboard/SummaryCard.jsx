import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import Alert from '@/components/ui/Alert'
import Button from '@/components/ui/Button'
import { createSummary } from '@/services/dashboardService'
import { getErrorMessage } from '@/services/errors'

/**
 * Purpose: catatan di bawah ringkasan yang tidak ditulis asisten AI: kenapa, dan apa yang bisa dilakukan.
 * Angka di ringkasan ini tetap dari data yang sama; hanya kalimatnya disusun dari pola tetap.
 * Contract: skema `Summary` (`source`, `fallbackReason`); api-notes §6.
 */
function fallbackNote({ source, fallbackReason }) {
  if (source !== 'template' || fallbackReason === 'NO_DATA') return ''
  if (fallbackReason === 'GEMINI_QUOTA_EXCEEDED') {
    return 'Kuota asisten AI sedang habis, jadi ringkasan ini disusun langsung dari angka dashboard. Angkanya tetap sama. Coba lagi nanti untuk versi asisten AI.'
  }
  return 'Asisten AI belum merespons, jadi ringkasan ini disusun langsung dari angka dashboard. Angkanya tetap sama. Klik "Buat ringkasan" lagi untuk versi asisten AI.'
}

/**
 * Purpose: ringkasan insight untuk periode yang sedang tampil di dashboard (`from` dan `to` wajib).
 * Gunakan `key` yang berubah saat periode berubah agar hasil lama dibuang.
 * Contract: openapi `POST /summary`, skema `Summary`; api-notes §6.
 */
export default function SummaryCard({ period }) {
  const [state, setState] = useState({ status: 'idle', result: null, error: '' })

  async function handleCreate() {
    setState({ status: 'loading', result: null, error: '' })
    try {
      setState({ status: 'success', result: await createSummary(period), error: '' })
    } catch (error) {
      setState({ status: 'error', result: null, error: getErrorMessage(error) })
    }
  }

  const { status, result, error } = state

  return (
    <section className="card" data-reveal>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Ringkasan insight</h2>
          <p className="mt-1 text-sm text-muted">Ringkasan singkat dari angka dashboard dan hasil prediksi.</p>
        </div>
        <Button icon={Sparkles} loading={status === 'loading'} disabled={!period} onClick={handleCreate}>
          {status === 'loading' ? 'Membuat ringkasan...' : 'Buat ringkasan'}
        </Button>
      </div>

      {status === 'error' && (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      )}

      {status === 'success' && (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-glacier-100 px-3 py-1 font-medium text-waters-800">
              {result.source === 'gemini' && <Sparkles aria-hidden className="size-3.5" />}
              {result.source === 'gemini' ? 'Dibuat asisten AI' : 'Disusun dari angka dashboard'}
            </span>
            <span className="text-muted">Periode {result.period.label}</span>
          </div>
          <p className="leading-relaxed">{result.text}</p>
          {fallbackNote(result) && <p className="text-xs text-muted">{fallbackNote(result)}</p>}
          {result.recommendations.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold">Rekomendasi</h3>
              <ul className="mt-2 list-inside list-disc space-y-1 text-sm">
                {result.recommendations.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}
          <div>
            <h3 className="text-lg font-semibold">Angka sumber</h3>
            <dl className="mt-2 grid gap-2 sm:grid-cols-2">
              {result.figures.map(({ label, value }) => (
                <div key={label} className="flex justify-between gap-4 rounded-xl bg-glacier-50 px-3.5 py-2.5 text-sm">
                  <dt className="text-muted">{label}</dt>
                  <dd className="text-right font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
    </section>
  )
}
