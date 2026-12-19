import { useState } from 'react'
import { Download, Upload } from 'lucide-react'
import Alert from '@/components/ui/Alert'
import Button from '@/components/ui/Button'
import Field from '@/components/ui/Field'
import Modal from '@/components/ui/Modal'
import { USE_MOCK } from '@/services/api'
import { getErrorMessage } from '@/services/errors'
import { getImportTemplate, importOrders } from '@/services/orderService'
import { validateImportFile } from '@/utils/validators'

const COLUMNS = 'Judul kolom: tanggal, motif, jumlah, asal_pelanggan (warna boleh ditambahkan).'
const HINT = USE_MOCK
  ? `Mode dev hanya membaca CSV, maksimal 2 MB. ${COLUMNS}`
  : `Format CSV atau Excel (.xlsx), maksimal 2 MB. ${COLUMNS}`

/**
 * Purpose: menampilkan hasil impor dan baris yang dilewati.
 * Contract: openapi skema `ImportResult`; api-notes §3 (gagal bila `imported` 0, maksimal 100 kesalahan).
 */
function ImportResult({ result, onClose }) {
  const { imported, skipped, errors } = result
  return (
    <div className="space-y-4">
      {imported > 0 ? (
        <Alert tone="success">{imported} baris berhasil disimpan.</Alert>
      ) : (
        <Alert>Impor gagal. Tidak ada baris yang disimpan.</Alert>
      )}
      {skipped > 0 && (
        <Alert>
          <p className="font-medium">{skipped} baris dilewati:</p>
          <ul className="mt-1 max-h-40 list-inside list-disc overflow-y-auto">
            {errors.map(({ row, field, value, message }, index) => (
              <li key={index}>
                Baris {row}, kolom {field}
                {value ? ` ("${value}")` : ''}: {message}
              </li>
            ))}
          </ul>
          {errors.length >= 100 && <p className="mt-1">Hanya 100 kesalahan pertama yang ditampilkan.</p>}
        </Alert>
      )}
      <div className="flex justify-end">
        <Button onClick={onClose}>Selesai</Button>
      </div>
    </div>
  )
}

function ImportForm({ onClose, onImported }) {
  const [file, setFile] = useState(null)
  const [fileError, setFileError] = useState('')
  const [formError, setFormError] = useState('')
  const [importing, setImporting] = useState(false)
  const [result, setResult] = useState(null)

  function handleFileChange(event) {
    const selected = event.target.files[0] ?? null
    setFile(selected)
    setFileError(selected ? validateImportFile(selected) : '')
    setFormError('')
  }

  async function handleTemplate() {
    setFormError('')
    try {
      const url = URL.createObjectURL(await getImportTemplate())
      Object.assign(document.createElement('a'), { href: url, download: 'template-impor-pesanan.csv' }).click()
      URL.revokeObjectURL(url)
    } catch (error) {
      setFormError(getErrorMessage(error))
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const message = validateImportFile(file)
    setFileError(message)
    if (message) return

    setImporting(true)
    setFormError('')
    try {
      const summary = await importOrders(file)
      setResult(summary)
      if (summary.imported > 0) onImported()
    } catch (error) {
      // Untuk kolom yang kurang, nama kolomnya ikut ditampilkan.
      const missing = error.code === 'IMPORT_MISSING_COLUMNS' ? Object.keys(error.errors ?? {}).join(', ') : ''
      setFormError([getErrorMessage(error), missing && `Kolom: ${missing}.`].filter(Boolean).join(' '))
    }
    setImporting(false)
  }

  if (result) return <ImportResult result={result} onClose={onClose} />

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {formError && <Alert>{formError}</Alert>}
      <Field
        label="File pesanan"
        name="file"
        type="file"
        accept=".csv,.xlsx"
        hint={HINT}
        error={fileError}
        onChange={handleFileChange}
        className="[&_input]:py-2 [&_input]:file:mr-3 [&_input]:file:rounded-full [&_input]:file:border-0 [&_input]:file:bg-glacier-100 [&_input]:file:px-4 [&_input]:file:py-1.5 [&_input]:file:text-sm [&_input]:file:font-medium [&_input]:file:text-waters-800"
      />
      <Button variant="ghost" icon={Download} onClick={handleTemplate}>
        Unduh template
      </Button>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Batal
        </Button>
        <Button type="submit" icon={Upload} loading={importing}>
          Impor
        </Button>
      </div>
    </form>
  )
}

/**
 * Purpose: dialog impor file dan unduh template.
 * Contract: openapi `POST /orders/import` dan `GET /orders/import/template`; api-notes §3.
 */
export default function ImportModal({ open, onClose, onImported }) {
  return (
    <Modal open={open} onClose={onClose} title="Impor data pesanan">
      <ImportForm onClose={onClose} onImported={onImported} />
    </Modal>
  )
}
