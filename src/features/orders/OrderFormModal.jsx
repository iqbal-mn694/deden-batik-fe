import { useState } from 'react'
import Alert from '@/components/ui/Alert'
import Button from '@/components/ui/Button'
import Field from '@/components/ui/Field'
import Modal from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { getErrorMessage } from '@/services/errors'
import { createOrder, updateOrder } from '@/services/orderService'
import { todayISO } from '@/utils/format'
import { validateOrder } from '@/utils/validators'
import MotifSelect from './MotifSelect'

const emptyOrder = () => ({ orderDate: todayISO(), motif: '', quantity: '', customerCity: '' })

function OrderForm({ order, motifs, cities, onClose, onSaved }) {
  const toast = useToast()
  const [values, setValues] = useState(order ? { ...order, quantity: String(order.quantity) } : emptyOrder())
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmMotif, setConfirmMotif] = useState(false)

  const setValue = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: undefined }))
    if (name === 'motif') setConfirmMotif(false)
  }
  const handleChange = (event) => setValue(event.target.name, event.target.value)

  async function handleSubmit(event) {
    event.preventDefault()
    const found = validateOrder(values)
    setErrors(found)
    setFormError('')
    if (Object.keys(found).length) return

    // Motif yang belum pernah dipakai dikonfirmasi dulu agar salah ketik tidak jadi motif baru.
    const known = motifs.some((motif) => motif.toLowerCase() === values.motif.toLowerCase())
    if (!known && !confirmMotif) return setConfirmMotif(true)

    const payload = {
      orderDate: values.orderDate,
      motif: values.motif,
      quantity: Number(values.quantity),
      customerCity: values.customerCity.trim(),
    }

    setSaving(true)
    try {
      // PUT mengganti seluruh pesanan, jadi warna dikirim kembali.
      if (order) await updateOrder({ ...payload, id: order.id, color: order.color ?? null })
      else await createOrder(payload)
      toast.success(order ? 'Pesanan berhasil diubah.' : 'Pesanan berhasil ditambahkan.')
      onSaved()
      onClose()
    } catch (error) {
      setErrors(error.errors ?? {})
      setFormError(getErrorMessage(error))
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {formError && <Alert>{formError}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tanggal" name="orderDate" type="date" max={todayISO()} value={values.orderDate} onChange={handleChange} error={errors.orderDate} />
        <Field label="Jumlah potong" name="quantity" type="number" inputMode="numeric" min="1" step="1" value={values.quantity} onChange={handleChange} error={errors.quantity} />
      </div>
      <MotifSelect value={values.motif} motifs={motifs} error={errors.motif} onChange={(motif) => setValue('motif', motif)} />
      <Field label="Asal pelanggan" name="customerCity" list="city-options" placeholder="Kota atau daerah" value={values.customerCity} onChange={handleChange} error={errors.customerCity} />
      <datalist id="city-options">
        {cities.map((city) => (
          <option key={city} value={city} />
        ))}
      </datalist>

      {confirmMotif && <Alert tone="info">Motif baru &quot;{values.motif}&quot;, lanjutkan?</Alert>}

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onClose}>
          Batal
        </Button>
        <Button type="submit" loading={saving}>
          {confirmMotif ? 'Lanjutkan' : 'Simpan'}
        </Button>
      </div>
    </form>
  )
}

/**
 * Purpose: dialog tambah/ubah pesanan. `order` null = pesanan baru, objek = ubah pesanan.
 * Contract: openapi `POST /orders` dan `PUT /orders/{id}`, skema `OrderInput`; api-notes §2.
 */
export default function OrderFormModal({ open, order, ...formProps }) {
  return (
    <Modal open={open} onClose={formProps.onClose} title={order ? 'Ubah pesanan' : 'Tambah pesanan'}>
      <OrderForm order={order} {...formProps} />
    </Modal>
  )
}
