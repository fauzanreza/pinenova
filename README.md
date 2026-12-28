# 🌲 Pinenova

> *A cozy, living 2D Infinite Open-World Sandbox Life-Simulation & Survival RPG — memadukan Stardew Valley, Minecraft, dan The Sims.*

Selamat datang di **Pinenova**! Jelajahi dunia **Infinite On-Demand Chunk Streaming (`±30.000.000` petak)** penuh hutan pohon raksasa, gunung tebing 3D berurat besi, padang bunga liar, desa-desa hidup dengan rumah Stardew yang bisa dimasuki interiornya, cuaca dinamis, memancing, pertarungan slime, peti harta karun, hingga **Simulator Psikologi Hubungan Nyata** (berteman, gandengan tangan, berpacaran, upacara pernikahan, scene romantis & 18+ ala *The Sims*, dan membangun keluarga lintas generasi).

---

## ✨ Fitur Utama

### 🌍 Infinite World Engine & Performa Ramah Hardware Rendah
- **On-Demand `16×16` Chunk Streaming (`±30.000.000` tiles / `60M × 60M`):** Arsitektur seperti Minecraft & GTA 5 — hanya chunk di sekitar kamera (`5×5` chunk) yang di-generate & dirender, sementara chunk jauh otomatis di-unload agar RAM & FPS tetap stabil 60 FPS di spesifikasi rendah.
- **Pilihan Ukuran Dunia & Game Mode di Create World:**
  - Ukuran: **`50 × 50`**, **`100 × 100`**, **`Infinite (60M × 60M ∞)`**, atau **`Custom`** (hingga 6 digit, bebas crash!).
  - Mode: **`⚔️ Survival (Klasik)`** atau **`✨ Creative (Bebas & Instan!)`** (Nyawa/Lapar tak terbatas, `999.999 G`, tab **Katalog Creative** untuk ambil semua item gratis `+1`/`+16`, editor Hati `-1♥`/`+1♥`/`10♥`, serta Pacaran & Nikah instan!).
- **Auto-Village & On-Demand NPC Spawning:** Setiap region `32×32` petak berpeluang memunculkan desa lengkap (**Sumur Desa**, **4 Rumah Stardew Top-Down** dengan **InteriorScene** yang bisa dimasuki, **4 Lampu Jalan**, **Api Unggun**, **Kebun Gandum**) lengkap dengan **warga & hewan ternak** yang otomatis muncul saat desa didekati!
- **O(1) Surgical World Deltas & Sparse Save:** Menebang pohon, menambang batu, memetik bunga, atau mencangkul tanah diproses dalam `< 0.5 ms` tanpa freeze. Save/load `world.json` hanya menyimpan perubahan pemain (*sparse deltas*).
- **Auto-Fullscreen & GTA/RTS Fog-of-War Map:** Game otomatis dibuka fullscreen, lengkap dengan **Radar Lokal** di kanan atas dan **Peta Dunia Fullscreen (`M`)** yang gelap (*Fog of War*) dan terbuka perlahan seiring eksplorasi (Zoom `+`/`-`/Scroll ke titik kursor, Drag/WASD/Panah untuk geser, `C` untuk fokus pemain).

### ⛏️ Survival, Farming, Fishing, Shop, Combat & Weather
- **Survival & 27-Slot Inventory:** Nyawa (♥), Lapar (🍗), Koin (🪙), 9-slot Hotbar + 18-slot Tas, Meja Crafting, dan **Toko Desa (`🏪`)** untuk jual-beli benih, hasil panen, ikan, & tambang.
- **Multi-Stage Farming & Watering:** Tanam **Gandum** & **Stroberi**, siram dengan **Penyiram (`Watering Can`)** atau hujan alami untuk tumbuh cepat (`stage_0 → stage_1 → stage_2`).
- **Memancing (`Fishing Rod`), Peti Harta Karun & Slime Mobs:** Pancing Ikan Mas, Salmon, Ikan Emas Langka, atau Peti Tenggelam di tepi air; temukan Peti Harta Karun tersembunyi di hutan; lawan Slime dengan Pedang untuk Gel Slime & Koin!
- **Cuaca & Pencahayaan Dinamis + Efek Suara Retro:** Cerah, Angin Sakura, Hujan, Badai, siklus Fajar–Siang–Senja–Malam, tidur sampai pagi (`🛏️ Tidur`), dan Web Audio SFX (`SoundFX.ts`).

### 👕 Ganti Skin Karakter (Wardrobe ala Minecraft)
- Menu **Skins** di Main Menu dengan preview animasi 4 arah, **6 Skin Bawaan** (*Petani Klasik, Florist Ceria, Pandai Besi, Kesatria Baja, Penyihir Hutan, Petualang Rimba*), upload **Skin Custom PNG (`128×192`)**, serta tombol **⬇️ Download Template Skin** yang langsung menyimpan file ke `~/Downloads/pinenova_skin_template.png` lengkap dengan notifikasi path & tombol **📂 Buka Folder**.

### 💕 AI NPC Pintar, Mini Hover Menu & Simulator Psikologi Hubungan
- **Sadar Kehadiran Pemain:** NPC menoleh saat kamu mendekat (`≤ 3` petak), menyapa spontan sesuai status hubungan, bahkan langsung sadar & berbinar jika kamu sedang memegang **hadiah favoritnya**!
- **Mini Hover Interaction Menu:** Klik Kanan / tekan `F` / `P` di dekat warga atau pedagang untuk membuka menu interaksi melayang (`💬 Ngobrol`, `🎁 Beri Hadiah`, `🏪 Buka Toko Desa`, `🤝 Gandeng Tangan`, `🤗 Peluk`, `💋 Cium`, `💕 Pacaran`, `💍 Nikah`, dan menu `18+` khusus pasangan nikah).
- **Berpegangan Tangan (`[G]`):** Gandeng tangan Teman (≥ 2♥), Sahabat, Pacar, Pasangan, & Anak (hingga 3 orang sekaligus!) untuk diajak jalan-jalan ke mana pun di Dunia Tak Terbatas!
- **Scene Animasi Khusus ala *The Sims* (`WeddingScene` & `RomanceScene`):**
  - **💍 Upacara Pernikahan (`WeddingScene`):** Karpet merah, altar lengkung bunga sakura, Kakek Oren sebagai penghulu, warga desa bersorak, tukar cincin, ciuman di altar, fanfare lonceng & kembang api hati!
  - **Scene Romantis & 18+ (`RomanceScene`):** Animasi berbeda untuk **🤗 Pelukan**, **💋 Ciuman Manis**, **🔞💋 Ciuman Mesra `[18+]`**, **🔞🔥 Bercinta / WooHoo di Kamar Tidur `[18+]`** (ranjang memantul ritmis + kembang api hati ala *The Sims*), dan **🔞🍷 Kencan Malam Lilin `[18+]`**! *(Semua interaksi `18+` bertanda lencana merah **`18+`** dan khusus pasangan yang sudah resmi menikah.)*
- **Simulator Psikologi Hubungan Nyata (Khusus Pacar / Pasangan):**
  - **Metadata Eksplisit O(1) per NPC:** Setiap NPC membawa `gender` (`♀ Perempuan` / `♂ Laki-laki`), `age_years`, `attachment_style`, & `love_language`.
  - **Teori Segitiga Cinta (*Sternberg*):** 3 pilar hidup (**💖 Keintiman**, **🔥 Gairah**, **🤝 Komitmen**) + klasifikasi Tipe Cinta (*Cinta Sempurna*, *Cinta Romantis*, *Cinta Persahabatan*, *Butuh Perhatian*).
  - **Gaya Kelekatan (*Bowlby*) & 5 Bahasa Cinta (*Gary Chapman*):** Tipe **Aman**, **Cemas**, & **Menghindar** + **bonus 1.7×** saat memenuhi Bahasa Cinta pasangan + nuansa psikologis komunikasi Perempuan (*Emotional Validation*) vs. Laki-laki (*Appreciation & Shared Action*).
  - **Keinginan / Random Quest Pasangan (`💌`) & Saran Psikologi (`🧠`):** Pasangan memiliki permintaan harian & panel panduan *Gottman Repair Attempt*.
  - **Kehendak Bebas & Sebab-Akibat Nyata:** Jika diabaikan, pasangan bisa **Merajuk** (menolak ciuman & `18+` sampai ditenangkan!), masuk **🚨 Krisis Hubungan**, hingga **💔 Minta Putus / Minta Cerai secara otomatis** jika tetap diabaikan!

---

## 🎮 Kontrol (Gaya Minecraft × Stardew)

| Tombol | Fungsi |
|---|---|
| **`WASD`** / **Panah** | Berjalan 4 arah (atau menggeser peta saat Peta Dunia `M` terbuka) |
| **`1–9`** / **Scroll Mouse** | Memilih slot aktif di Hotbar (atau Zoom saat Peta Dunia `M` terbuka) |
| **Klik Kiri** / **`Spasi`** | Memakai alat aktif (tebang, tambang, cangkul, tanam, siram, pancing, lawan slime, buka peti) |
| **Klik Kanan** / **`F`** / **`P`** | Buka **Mini Hover Menu** warga/pedagang, masuk pintu rumah Stardew, elus hewan, atau makan |
| **`G`** | **🤝 Gandeng Tangan / Lepas Gandengan** dengan teman/pacar/pasangan/anak terdekat |
| **`H`** | **🤗 Peluk** Sahabat / Pacar / Pasangan / Anak (memicu scene pelukan!) |
| **`K`** | **💋 Cium** Pacar / Pasangan (memicu scene ciuman!) |
| **`E`** / Tombol **`•••`** | Buka/tutup menu **Tas & Craft**, **♥ Sosial & Keluarga**, **📜 Misi**, **🏪 Toko Desa**, & **✨ Creative** |
| **`M`** | Buka/tutup **Peta Dunia Fullscreen** (`+`/`-`/Scroll Zoom, Drag/WASD Geser, `C` Fokus Player) |
| **`ESC`** | Tutup menu yang terbuka, atau buka **Pause Menu** |

---

## 🧩 Ekosistem Mod & Add-On (Seperti Lego & Minecraft!)

Pinenova dirancang **100% data-driven & modular**. Siapa pun bisa menambahkan item, resep, bangunan (dengan `spawn_chance %`), NPC (termasuk metadata `gender`, `age_years`, `attachment_style`, `love_language`!), hingga misi baru tanpa menyentuh kode Rust/TypeScript.

### Cara Cepat Mulai Modding
1. Buka **Main Menu** → klik **`Mods & Add-Ons`**.
2. Klik **`📦 Download / Buat Template Mod`** — otomatis membuat `mods/pinenova_template_addon/` lengkap dengan notifikasi lokasi & tombol **📂 Buka Folder**.
3. Duplikasi folder di `mods/`, edit file JSON-nya, lalu klik **`🔄 Reload Mods`**!

### Contoh `npcs.json` (dengan Metadata Psikologi Eksplisit)
```json
[
  {
    "npc_id": "mod_npc_clara",
    "name": "Clara Manis",
    "family_name": "Manis",
    "gender": "Perempuan",
    "age_years": 24,
    "attachment_style": "Aman",
    "love_language": "Kata-Kata Afirmasi",
    "job": "Pembuat Roti (Mod)",
    "work_activity": "Memanggang kue apel di Kedai Roti",
    "trait_name": "Penyayang",
    "favorite_gift": "apple",
    "favorite_gift_name": "Apel Hutan",
    "sprite_key": "npc_maya",
    "dialogue": ["Halo! Aku Clara dari Template Add-On!"]
  }
]
```

---

## 🛠️ Cara Menjalankan & Build dari Source

### Prasyarat
- **Node.js** (v18+) & **npm**
- **Rust & Cargo** (`https://rustup.rs`)
- **Linux (Fedora):**
  ```bash
  sudo dnf install -y webkit2gtk4.1-devel openssl-devel gtk3-devel librsvg2-devel libappindicator-gtk3-devel gcc gcc-c++ make pkgconf-pkg-config
  ```

### Menjalankan Aplikasi Desktop
```bash
npm install
npm run tauri dev
```

### Struktur Utama
- `src-tauri/src/`: Backend otoritatif Rust (Infinite `16×16` chunk streaming engine `infinite.rs`, collision, inventory/shop/crafting, NPC AI & psychology engine, mod loader, sparse save/load).
- `src/`: Frontend Phaser 3 + TypeScript (`TileRenderer`, `EntityChunkManager`, `WorldScene`, `InteriorScene`, `WeddingScene`, `RomanceScene`, `GameUI`, `ModMenuUI`, `SkinMenuUI`, `SoundFX`).
- `scripts/`: Generator asset pixel-art Python Pillow.

---
*Built with ❤️ using Rust (Tauri v2) & TypeScript (Phaser 3).*
