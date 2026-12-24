import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

/**
 * Purpose: dialog native. Isi hanya dirender saat terbuka, sehingga form selalu mulai dari kondisi bersih.
 * Dialog dipasang langsung di <body> lewat portal, supaya aturan jarak antar-elemen induk (mis. `space-y-*`)
 * tidak menimpa `margin: auto` yang menaruh dialog di tengah layar.
 * Contract: tidak diatur kontrak (khusus tampilan).
 */
export default function Modal({ open, onClose, title, children }) {
  const dialogRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return createPortal(
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => event.target === dialogRef.current && onClose()}
    >
      {open && (
        <div className="modal-panel" data-lenis-prevent>
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 id={titleId} className="text-2xl font-semibold">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="btn btn-ghost btn-icon -mr-2 -mt-1 rounded-full"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>,
    document.body
  )
}
