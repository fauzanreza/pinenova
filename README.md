# Pinenova

**Pinenova** adalah game **2D Open-World Sandbox, Life-Simulation, dan Town-Building RPG** lintas platform (Windows, macOS, & Linux) yang dibangun dengan arsitektur **Rust + Tauri v2** di sisi backend dan **TypeScript + Phaser 3** di sisi frontend.

Mulailah perjalananmu sebagai seorang perantau, bangun kehidupan dari bawah, rancang bangunan dan pemukimanmu sendiri, jalankan bisnis hingga menjadi kota makmur, serta bangun hubungan sosial dan keluarga yang hangat dan realistis.

---

## Fitur Utama

### 1. Dunia Luas Berbasis Chunk Streaming (60 FPS Ringan)
- **Pilihan Ukuran Dunia:** `50×50`, `100×100`, `Custom`, hingga **`Infinite` (`±30.000.000` petak)** dengan performa stabil dan penggunaan RAM konstan.
  > 🌍 **Seberapa Luas Mode Infinite Pinenova?**  
  > Jika diproyeksikan ke dunia nyata dengan skala **1 petak ≈ 1 meter × 1 meter** (seukuran 1 langkah karakter / pintu / kasur):
  > - **Panjang & Lebar Dunia:** `60.000 km × 60.000 km` *(keliling khatulistiwa Bumi saja ~40.075 km)*
  > - **Luas Total Pinenova:** **`3.600.000.000 km²` (3,6 miliar km²)**
  > - **Perbandingan dengan Bumi:** Luas total permukaan Bumi (darat + laut) hanya sekitar **510 juta km²** — artinya dunia Pinenova seluas **~7 kali lipat permukaan Bumi** (atau **~24 kali lipat seluruh daratan Bumi**)! 🌍×7
- **3 Pilihan Mode Awal & Cerita Pembuka Berbeda:**
  - **🌲 Kosong (Alam Liar Perintis):** Mulai dari nol di rimba perawan dengan api unggun pertama, bangun peradaban sendiri dari awal.
  - **🏡 Desa (Lembah Pinus):** Kisah perantau yang disambut Kepala Desa (Kakek Oren) dan diizinkan tinggal di Gubuk Perantau bersama Kakek Darma (`4♥ Keluarga`) serta kuda setia Surya, terhubung jalan raya rapi menuju alun-alun desa.
  - **🏙️ Kota (Grand Boulevard Pinenova):** Kisah arsitek muda yang dipanggil Wali Kota Ardi untuk merevitalisasi kota modern lengkap dengan jalan aspal, trotoar, air mancur marmer, gedung bertingkat, kafe, koperasi pusat, dan klinik kota.
- **3 Bioma:** Forest, Desert, dan Winter, dilengkapi siklus siang-malam, cuaca dinamis (Cerah, Hujan, Badai, Angin Sakura), serta **Zona Aman (Negative Exclusion)** agar gunung batu & air tidak pernah menghalangi pintu rumah atau jalan desa/kota.
- **Penyimpanan SQLite (`world.db`):** Delta perubahan dunia, inventaris, bangunan, dan hubungan tersimpan cepat dan aman, termasuk *auto-save* saat tidur di kasur.
- **Peta Eksplorasi & Fog of War (`[M]`):** Minimap radar lokal & peta layar penuh yang bisa di-zoom dan digeser, terbuka perlahan seiring eksplorasi.

### 2. Sistem Cetak Biru Arsitek (`[B]`), Interior & Jenjang Kepemimpinan
- **Layar Cetak Biru Arsitek:** Rancang ukuran bangunan (`W×H`), material dinding, warna/gaya atap, pintu, dan jendela lengkap dengan **RAB (Rencana Anggaran Biaya)** otomatis.
- **2 Jalur Konstruksi:**
  - **Bangun Sendiri (DIY):** Gratis ongkos tukang, selesai dalam beberapa detik dengan animasi konstruksi.
  - **Sewa Kontraktor:** Selesai dalam 1–3 hari in-game melalui 3 fase visual (Patok lahan → Rangka & terpal proyek → Serah terima).
- **Interior Lega & Dekorasi Kelayakan Huni:** Masuk ke pintu rumah untuk mendekorasi perabot (Kasur, Lampu, Meja, Perapian, Rak Buku). Rumah yang layak huni menarik warga baru pindah dan otomatis menghasilkan uang sewa harian!
- **Jenjang Pangkat Organik:** **Pekerja → Perintis → Kepala Desa → Walikota** seiring berkembangnya rumah & populasi.

### 3. Ekonomi Dinamis, Pasar, Toko Bangunan & Bisnis Properti
- **Siklus Tren Pasar Harian:** Setiap pagi hadir tren harga berbeda (Musim Panen & Kopi `+40%`, Proyek Tambang `+45%`, Pesta Ikan `+50%`, Kuliner & Bunga `+35%`).
- **Koperasi Benih & Toko Bahan Bangunan:** Beli benih beragam (Gandum, Stroberi, Jagung Emas, Kopi Pinus), makanan, Jamu Herbal, serta bahan bangunan (Kayu, Batu, Biji Besi, Pagar).
- **Bisnis & Pendapatan Pasif Harian:**
  - **Kontrakan Rumah Cetak Biru:** `+150 G / hari` per rumah layak huni.
  - **Sewa Lapak Pasar (`250 G`)** → `+85 G / hari`
  - **Kedai Kopi & Roti (`800 G`)** → `+260 G / hari`
  - **Perkebunan Kopi Pinus (`2.500 G`)** → `+780 G / hari`
  - **Resort Lembah Pinus (`6.000 G`)** → `+2.100 G / hari`
- **Festival Lampion Mingguan (Setiap Hari ke-7):** Pasar Malam buka 24 jam dengan diskon belanja 25%, bonus jual +35% untuk semua barang, dan lampion emas di langit malam.

### 4. Kehidupan Sosial, Psikologi Hubungan, Klinik & Keluarga Realistis
- **NPC Hidup & Kesadaran Sosial (*Attentive Pause*):** Setiap warga (dewasa maupun anak-anak) memiliki profil eksplisit, jadwal kerja, dan pulang ke rumahnya saat malam. Saat kamu mendekat, warga otomatis berhenti sejenak dan menoleh sabar menunggumu berbicara, serta sesekali saling mengobrol satu sama lain.
- **Percakapan Berbasis Topik & Memori:** Pilih topik obrolan (*Kabar & Cuaca*, *Bercanda*, *Puji*, *Kabar Desa & Tren Pasar*, serta khusus pasangan: *Curhat Mendalam*, *Rayu Romantis*, dan *Bicara Masa Depan / Minta Maaf*), dilengkapi ingatan momen penting dan inisiatif sarapan pagi dari pasangan.
- **Mesin Psikologi Hubungan, Cemburu & Poligami Konsensual:** Mencakup **Keintiman, Gairah, Komitmen**, **Gaya Kelekatan** (*Aman*, *Cemas*, *Menghindar*), **5 Bahasa Cinta** (bonus resonansi `1.7×`), dinamika rasa **Cemburu** jika menggoda warga lain tanpa izin, hingga opsi diskusi jujur **Poligami Konsensual** berbasis tingkat kepercayaan dan karakter pasangan.
- **Interaksi Lengkap & Momen Kencan (`[J]`):** Gandeng Tangan berdampingan (`[G]`), Peluk (`[H]`), Cium (`[K]`), momen kencan di tepi air/api unggun/kafe (`[J]`), Kencan Lilin, Bercinta (`18+`), upacara pernikahan, serta perawatan sup hangat gratis dari pasangan saat kamu sakit.
- **Klinik, Kesehatan & Siklus Kehamilan Edukatif (9 Hari = 9 Bulan):**
  - Peluang kecil terkena sakit ringan harian yang bisa diobati di **Klinik (Dokter Sari)**, dengan **Jamu Herbal**, atau dirawat pasangan di rumah.
  - Konsepsi terjadi secara realistis melalui peluang acak (khusus pasangan nikah lawan jenis): mulai dari tanda mual pagi → cek kehamilan di Klinik → **Trimester 1, 2, 3** lengkap dengan quest ngidam & panduan suami siaga → persalinan di Klinik di Bulan ke-9 dengan pilihan menamai bayimu sendiri.
  - **Boks Bayi & Pertumbuhan Bertahap:** Bayi lahir otomatis memiliki boks bayi di rumahmu, bisa digendong dan ditidurkan kembali, lalu tumbuh perlahan menjadi balita/anak kecil hingga dewasa.

### 5. Ekologi Alam Hidup, 4 Musim, Pencahayaan Halus & Gua Tambang Tak Terbatas
- **Siklus 4 Musim (*Semi, Panas, Gugur, Dingin*):** Berganti setiap 7 hari lengkap dengan kelopak bunga, daun gugur, salju lembut, kabut pagi, bayangan awan, regenerasi jamur/bunga setelah hujan, serta jejak kaki di pasir/salju/tanah basah.
- **Ekologi Siang vs Nokturnal, Berburu & Peternakan:**
  - Hewan diurnal (Sapi, Domba, Ayam, Kuda, Kelinci) merumput, minum di tepi air, berteduh saat hujan, dan tidur malam (`20:30–06:00`); makhluk nokturnal (**Burung Hantu**, **Serigala Rimba** yang takut api/obor, **Roh Hutan Wisp** penuntun tambang, dan **Slime Malam**) aktif di malam hari bersama kunang-kunang dan soundscape jangkrik/burung/hujan.
  - Berburu hewan untuk daging, kulit, wol, & bulu (lengkap resep masakan Steak, Ayam Panggang, Sup Domba, Keju, & Tas Kulit), atau giring hewan dengan pakan favorit ke dalam kandang pagar untuk **dijinakkan, dikawinkan (melahirkan anak hewan), diperah susunya, diambil telurnya, & dicukur wolnya**.
- **Atmosfer HD-2D Sinematik (Post-FX 1-pass, $O(1)$):** *Tilt-shift* lembut, *glow* halus, kabut cakrawala, serta *color grading* lanskap alami yang menyesuaikan Fajar, Siang, Senja (*Golden Hour*), Malam bulan, dan Hujan. **Bayangan awan terkunci pada koordinat dunia** (bergerak pelan tertiup angin, tidak mengikuti kamera) dengan celah sorot matahari dan berkas cahaya yang jatuh ke tanah & bangunan. Jendela rumah hanya menyala di sore–malam; label bangunan hanya tampil saat didekati. Bayangan miring mengikuti jam matahari dan *rim light* otomatis untuk semua sprite (termasuk skin & aset mod).
- **Sistem Tunggangan & Kendaraan Terpadu (`[V]` & `[R]`):** Konfigurasi berbasis JSON untuk **Kuda (termasuk Surya)** yang tangguh di padang & jalan desa (butuh pakan Apel/Gandum), **Motor Klasik** yang lincah di aspal kota, dan **Mobil Touring** berkecepatan tertinggi di jalan raya dengan *clearance check* & lampu sorot depan malam hari (butuh **Jerigen Bensin**), dilengkapi *dynamic chunk prefetch* (`7×7` chunk) saat berkendara kencang. Kuda memakai satu sprite 4 arah dengan animasi derap yang sama untuk kuda liar/NPC dan kuda tunggangan; mobil punya sprite depan, samping, dan belakang.
- **Tambang Tebing Gunung & Gua Bawah Tanah Tak Terbatas (`[U]`):** Pahat tebing gunung di permukaan dengan Beliung, atau tekan **`[U]`** untuk turun ke **Gua Tambang Bawah Tanah** tak terbatas (Lantai `1` hingga tak terhingga) untuk menggali **Batu Bara**, **Biji Besi**, **Biji Emas** (Lt.5+), **Berlian Murni** (Lt.10+), **Kristal Aether** (Lt.20+), serta menempa **Beliung Besi** & **Pedang Besi**.

### 6. Kustomisasi Skin, Pengaturan GUI & Ekosistem Mod JSON
- **Wardrobe Skin:** 6 skin bawaan bergaya anime chibi 4 arah, pratinjau animasi live, upload skin PNG custom (`128×192`), & unduh template 1-klik.
- **Skala GUI (`85% – 160%`)** di Settings & Pause Menu, mode **Survival** maupun **Creative**.
- **Mod & Add-On 100% Data-Driven:** Tambah item, resep crafting, NPC, bangunan, dan misi baru cukup lewat file JSON di folder `mods/` tanpa mengubah kode inti.

---

## Kontrol Bermain

| Tombol | Aksi |
| :--- | :--- |
| **W A S D / Panah** | Bergerak |
| **Klik Kiri / Spasi** | Tebang pohon, tambang batu/besi/tebing gunung, cangkul, tanam, siram, mancing, berburu/serang |
| **Klik Kanan / F / P** | Masuk pintu rumah, buka Klinik, buka Menu Interaksi NPC/Pasangan, beri pakan/panen ternak |
| **U** | Masuk / keluar **Gua Tambang Bawah Tanah** (saat dekat gunung/batu atau memegang Beliung) |
| **V / R** | Naik atau parkir **Kuda / Motor Klasik / Mobil Touring** (`[V]`) • Isi Bensin / Pakan (`[R]`) |
| **1 – 9 / Scroll Mouse** | Pilih slot Hotbar |
| **E / Tombol `•••`** | Buka menu Tas, Crafting, Sosial, Misi, & Pasar/Bisnis |
| **B** | Buka Layar Cetak Biru Arsitek |
| **M** | Buka Peta Layar Penuh |
| **G / H / K / J** | Gandeng Tangan (atau turun lantai di gua) / Peluk / Cium / Momen Kencan Lokasi |
| **ESC** | Tutup menu / Naik ke permukaan tambang / Pause & Settings |

---

## Menjalankan dari Source Code (Development)

### Prasyarat
- **Node.js** `>= 20` & **npm**
- **Rust** (`rustup` + `cargo`)
- **Linux:** `webkit2gtk-4.1`, `gtk3`, `libappindicator`, `librsvg`, `openssl` dev packages

### Jalankan
```bash
npm install
npm run tauri dev
```

### Jalankan Unit Test Backend (Rust)
```bash
cargo test --manifest-path src-tauri/Cargo.toml
```

### Rilis Installer Otomatis (GitHub Actions)
Push tag versi baru (misalnya `v0.5.0`) atau jalankan workflow **`Release Pinenova`** dari tab **Actions** di GitHub untuk otomatis membangun dan memublikasikan installer:
- **Windows:** `.exe` (NSIS) & `.msi`
- **macOS (Apple Silicon & Intel):** `.dmg` & `.app`
- **Linux:** `.deb`, `.rpm`, `.AppImage`, & portable `.tar.gz`

```bash
git tag v0.5.0
git push origin v0.5.0
```
