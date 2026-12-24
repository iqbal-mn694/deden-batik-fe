import { useEffect, useRef, useState } from 'react'

// Lebar minimal tiap titik data. Cukup kecil supaya 12–15 bulan muat di layar HP (label sumbu dijarangkan
// otomatis oleh grafik); di bawah lebar ini grafik baru bisa digeser.
const POINT_WIDTH = 18

/**
 * Purpose: membungkus grafik supaya di layar sempit tidak terpotong. Grafik memenuhi lebar kartu; bila kartu
 * lebih sempit dari lebar minimal, grafik bisa digeser, dimulai dari ujung kanan (periode terbaru dan prediksi)
 * dan disertai petunjuk geser.
 * Contract: tidak diatur kontrak (khusus tampilan).
 */
export default function ScrollChart({ points, children }) {
  const scrollRef = useRef(null)
  const [scrollable, setScrollable] = useState(false)

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return undefined
    // Grafik digambar setelah lebarnya terukur, jadi posisi geser diatur ulang setiap ukurannya berubah.
    const update = () => {
      const overflowing = el.scrollWidth > el.clientWidth + 1
      setScrollable(overflowing)
      if (overflowing) el.scrollLeft = el.scrollWidth
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    if (el.firstElementChild) observer.observe(el.firstElementChild)
    return () => observer.disconnect()
  }, [points])

  return (
    <>
      <div ref={scrollRef} className="overflow-x-auto">
        <div style={{ minWidth: points * POINT_WIDTH }}>{children}</div>
      </div>
      {scrollable && <p className="mt-1 text-center text-xs text-muted">← Geser grafik untuk melihat bulan sebelumnya</p>}
    </>
  )
}
