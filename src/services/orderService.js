import { callApi } from './api'

// Contract: skema `Order` di kontrak 0.2.0:
// { id, orderDate (YYYY-MM-DD), motif, color, quantity, customerCity }.
// `dataSource` tidak pernah dikirim: server memakai default `real` (api-notes §2).

/**
 * Purpose: mengambil daftar pesanan sesuai pencarian, filter, dan halaman.
 * Contract: openapi `GET /orders` (listOrders), skema `Order` dan `PaginationMeta`.
 */
export async function listOrders({ page, limit, ...filters }) {
  const { data, meta } = await callApi('listOrders', { ...filters, page, limit })
  const lastPage = Math.max(1, meta.totalPages)
  // Halaman terakhir bisa hilang setelah baris dihapus.
  if (page > lastPage) return listOrders({ ...filters, page: lastPage, limit })
  return { items: data, total: meta.totalItems, page }
}

/**
 * Purpose: mengambil saran motif dan asal pelanggan: { motifs, customerCities, dateRange }.
 * Contract: openapi `GET /orders/options` (getOrderOptions), skema `OrderOptions`; api-notes §2.
 */
export const getOrderOptions = async () => (await callApi('getOrderOptions')).data

/** Purpose: menambah satu pesanan. Contract: openapi `POST /orders` (createOrder), skema `OrderInput`. */
export const createOrder = (order) => callApi('createOrder', order)
/** Purpose: mengubah satu pesanan. Contract: openapi `PUT /orders/{id}` (updateOrder), skema `OrderInput`. */
export const updateOrder = (order) => callApi('updateOrder', order)
/** Purpose: menghapus satu pesanan. Contract: openapi `DELETE /orders/{id}` (deleteOrder). */
export const deleteOrder = (id) => callApi('deleteOrder', { id })
/**
 * Purpose: mengimpor file CSV/Excel. Hasil: { totalRows, imported, skipped, errors: [{ row, field, value, message }] }.
 * Contract: openapi `POST /orders/import` (importOrders), skema `ImportResult`; api-notes §3.
 */
export const importOrders = async (file) => (await callApi('importOrders', { file })).data
/**
 * Purpose: mengambil template impor (CSV) sebagai Blob.
 * Contract: openapi `GET /orders/import/template` (downloadImportTemplate); api-notes §3.
 */
export const getImportTemplate = () => callApi('getImportTemplate')
