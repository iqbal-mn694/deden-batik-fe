# Panduan Penggunaan Admin Deden Batik

Panduan ini untuk admin Galeri Batik Tasik Deden. Isinya langkah memakai website dari login sampai membaca ringkasan, beserta arti pesan yang muncul.

Website: <https://deden-batik-fe.vercel.app>. Bisa dibuka dari browser laptop atau ponsel. Akun demo diberikan oleh tim lewat kanal terbatas, tidak ditulis di sini.

> Data di website demo adalah **data dummy** buatan tim untuk pengujian, bukan penjualan asli toko.

## 1. Masuk

![Halaman login](panduan/01-login.png)

1. Buka website, isi **Nama pengguna** dan **Kata sandi**, lalu tekan **Masuk**.
2. Jika nama pengguna atau kata sandi salah, muncul pesan "Username atau password salah." Periksa lagi lalu coba ulang.
3. Saat pertama kali memakai password sementara, website meminta Anda membuat password baru sebelum lanjut.
4. Untuk mengganti password kapan saja, pilih **Ganti password** di kanan atas. Untuk keluar, pilih **Keluar**.

## 2. Mencatat pesanan

![Halaman Data Pesanan](panduan/05-data-pesanan.png)

Buka menu **Data Pesanan**.

**Tambah satu pesanan**

1. Tekan **Tambah pesanan**.
2. Isi tanggal, jumlah potong, motif, dan asal pelanggan, lalu tekan **Simpan**.
3. Pesanan baru muncul di daftar dan pesan berhasil tampil sebentar.

Jika ada kolom yang kosong atau salah, pesan merah muncul di bawah kolom itu dan pesanan tidak disimpan. Contoh: "Jumlah wajib diisi.", "Jumlah harus bilangan bulat lebih dari 0.", "Tanggal pesanan tidak boleh melewati hari ini."

![Pesan kolom wajib diisi](panduan/08-validasi.png)

**Ubah atau hapus**

Tekan ikon pensil untuk mengubah, atau ikon tempat sampah untuk menghapus. Website meminta konfirmasi sebelum menghapus.

**Impor banyak pesanan sekaligus**

![Jendela impor](panduan/07-impor.png)

1. Tekan **Impor CSV/Excel**, lalu **Unduh template** agar judul kolomnya benar: `tanggal`, `motif`, `jumlah`, `asal_pelanggan` (kolom `warna` boleh ditambahkan).
2. Isi template, pilih file (.csv atau .xlsx, maksimal 2 MB dan 5.000 baris), lalu tekan **Impor**.
3. Website menampilkan berapa baris yang tersimpan dan berapa yang dilewati. Baris yang dilewati disebutkan nomor barisnya beserta alasannya, misalnya "Format tanggal harus YYYY-MM-DD." Perbaiki baris itu di file lalu impor lagi baris tersebut saja.
4. File selain .csv/.xlsx, lebih dari 2 MB, atau lebih dari 5.000 baris ditolak seluruhnya dengan pesan yang menjelaskan alasannya.

Setelah pesanan disimpan atau diimpor, prediksi diperbarui otomatis di latar belakang. Grafik prediksi berubah setelah beberapa saat.

**Mencari pesanan**

Isi kolom **Cari** (motif atau asal), atau pakai filter **Motif**, **Daerah**, dan rentang tanggal. Jika tidak ada yang cocok, daftar menampilkan keterangan kosong.

## 3. Membaca dashboard

![Dashboard](panduan/02-dashboard.png)

1. Buka menu **Dashboard**. Tanpa memilih tanggal, dashboard menampilkan 12 bulan terakhir yang ada datanya. Pilih **Dari tanggal** dan **Sampai tanggal** untuk periode lain.
2. Tiga kartu di atas: total potong terjual, motif terbanyak, dan asal pelanggan terbanyak.
3. Grafik **Motif terbanyak** dan **Sebaran asal pelanggan** menunjukkan urutan motif dan daerah.
4. Grafik **Tren jumlah pesanan per bulan** menunjukkan naik-turunnya pesanan.

## 4. Melihat prediksi

![Grafik prediksi](panduan/03-prediksi.png)

1. Di bagian **Prediksi jumlah pesanan**, pilih motif di kanan atas, atau **Semua motif** untuk totalnya.
2. Garis utuh adalah data yang sudah terjadi. Garis putus-putus adalah perkiraan 3 bulan ke depan. Area berwarna adalah rentang perkiraan: jumlah sebenarnya kemungkinan besar ada di dalam rentang itu.
3. Prediksi adalah **perkiraan, bukan kepastian**. Pakai sebagai bahan pertimbangan bersama pengalaman Anda.

Pesan yang mungkin muncul:

- **"Data belum cukup"**: motif ini punya data kurang dari 6 bulan, jadi belum bisa diprediksi.
- **"Layanan prediksi sedang tidak tersedia"**: layanan prediksi sedang tidak bisa dihubungi, atau motif ini belum dikenal model. Saat ini model mengenal 4 motif: Melati, Ondel, Sasiko, dan Truntum.

## 5. Membuat ringkasan

![Ringkasan insight](panduan/04-ringkasan.png)

1. Di bagian **Ringkasan insight**, tekan **Buat ringkasan**. Ringkasan dibuat untuk periode yang sedang dipilih di dashboard.
2. Hasilnya berupa satu paragraf bahasa sehari-hari dan beberapa rekomendasi.
3. **Angka sumber** di bawahnya adalah angka dari dashboard dan prediksi yang dipakai untuk ringkasan. Gunakan untuk mencocokkan isi ringkasan.

Arti label di atas ringkasan:

- **Dibuat asisten AI**: ringkasan disusun oleh asisten AI (Gemini) dari angka dashboard. Setiap angka di dalamnya sudah dicek ada di data.
- **Disusun dari angka dashboard**: asisten AI sedang tidak merespons atau kuotanya habis, jadi ringkasan disusun langsung dari angka dashboard dengan kalimat baku. Angkanya tetap sama. Tekan **Buat ringkasan** lagi nanti untuk versi asisten AI.
