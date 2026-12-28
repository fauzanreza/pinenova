import { ModListResponse, TauriBridge } from '../utils/TauriBridge';

/**
 * ModMenuUI — Minecraft-style Add-On / Mod Manager & Modding Guide overlay
 * launched from the Main Menu. Lets players enable/disable mods, hot-reload,
 * export a ready-to-edit Template Add-On pack, and read the Lego Modding Guide.
 */
export class ModMenuUI {
    private root: HTMLDivElement;
    private styleEl: HTMLStyleElement;
    private tabModsBtn!: HTMLButtonElement;
    private tabGuideBtn!: HTMLButtonElement;
    private modsPanel!: HTMLDivElement;
    private guidePanel!: HTMLDivElement;
    private statusBanner!: HTMLDivElement;
    private onCloseCb: () => void;

    constructor(onClose: () => void) {
        this.onCloseCb = onClose;

        this.styleEl = document.createElement('style');
        this.styleEl.textContent = `
#pn-mod-menu {
    position: fixed;
    inset: 0;
    background: rgba(12, 7, 4, 0.72);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 900;
    font-family: "Pixelify Sans", monospace;
    color: #fff6e5;
}
#pn-mod-menu * { box-sizing: border-box; }
.pnm-box {
    width: 820px;
    max-width: 94vw;
    max-height: 86vh;
    background: linear-gradient(180deg, #5c3a21 0%, #442916 100%);
    border: 3px solid #2b180c;
    box-shadow: inset 0 0 0 2px #8c5a34, 0 8px 28px rgba(0,0,0,0.65);
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
}
.pnm-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 16px;
    background: #3b2313;
    border-bottom: 2px solid #241309;
}
.pnm-tabs { display: flex; gap: 8px; }
.pnm-tab {
    background: #4e2f1a;
    border: 2px solid #241309;
    color: #d9bc92;
    font-family: "Pixelify Sans", monospace;
    font-size: 14px;
    font-weight: 700;
    padding: 6px 14px;
    border-radius: 5px;
    cursor: pointer;
}
.pnm-tab.active {
    background: #8c5a34;
    color: #fff6e5;
    border-color: #ffd35c;
}
.pnm-btn {
    background: linear-gradient(180deg, #9a693d 0%, #764c29 100%);
    border: 2px solid #2b180c;
    box-shadow: inset 0 1px 0 #c99662;
    color: #fff6e5;
    font-family: "Pixelify Sans", monospace;
    font-size: 13px;
    font-weight: 700;
    padding: 6px 12px;
    border-radius: 5px;
    cursor: pointer;
}
.pnm-btn:hover { filter: brightness(1.12); }
.pnm-btn-green {
    background: linear-gradient(180deg, #5da844 0%, #3d7a2b 100%);
    box-shadow: inset 0 1px 0 #8bd66e;
}
.pnm-btn-red {
    background: linear-gradient(180deg, #b8443e 0%, #8a2c27 100%);
}
.pnm-toolbar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    padding: 10px 16px;
    background: rgba(34, 19, 10, 0.5);
    border-bottom: 1px solid #6e4628;
}
.pnm-path {
    font-size: 11px;
    color: #e6c696;
    margin-left: auto;
    word-break: break-all;
}
.pnm-status {
    padding: 10px 16px;
    background: linear-gradient(180deg, #275320 0%, #1d3f18 100%);
    border-bottom: 2px solid #59a848;
    font-size: 13px;
    color: #e6ffc2;
    display: none;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex-wrap: wrap;
}
.pnm-status-path {
    display: inline-block;
    background: rgba(0, 0, 0, 0.35);
    border: 1px solid #59a848;
    padding: 2px 7px;
    border-radius: 4px;
    font-family: monospace;
    font-size: 12px;
    color: #fff8d6;
    user-select: text;
    word-break: break-all;
}
.pnm-body {
    padding: 14px 16px;
    overflow-y: auto;
    flex: 1;
}
.pnm-card {
    background: #362011;
    border: 2px solid #241309;
    border-radius: 6px;
    padding: 12px;
    margin-bottom: 10px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
}
.pnm-card-title { font-size: 15px; font-weight: 700; color: #ffe6a8; }
.pnm-card-desc { font-size: 12px; color: #e2caa6; margin: 4px 0; }
.pnm-card-meta { font-size: 11px; color: #bfa074; }
.pnm-badge {
    display: inline-block;
    padding: 1px 6px;
    border-radius: 4px;
    font-size: 10px;
    margin-left: 6px;
    background: #5da844;
    color: #fff;
}
.pnm-badge.off { background: #6b4e3d; color: #d6c3b3; }
.pnm-guide h3 { color: #ffe39b; margin: 12px 0 6px; font-size: 15px; }
.pnm-guide p, .pnm-guide li { font-size: 12px; color: #f0dcc0; line-height: 1.5; }
.pnm-guide pre {
    background: #23140b;
    border: 1px solid #6e4628;
    border-radius: 5px;
    padding: 8px 10px;
    font-size: 11px;
    color: #fde68a;
    overflow-x: auto;
}
        `;
        document.head.appendChild(this.styleEl);

        this.root = document.createElement('div');
        this.root.id = 'pn-mod-menu';
        this.root.innerHTML = `
<div class="pnm-box">
    <div class="pnm-header">
        <div class="pnm-tabs">
            <button id="pnm-tab-mods" class="pnm-tab active">🧩 Daftar Mod &amp; Add-On</button>
            <button id="pnm-tab-guide" class="pnm-tab">📖 Panduan Modding (Lego)</button>
        </div>
        <button id="pnm-close" class="pnm-btn">✕ Tutup</button>
    </div>
    <div class="pnm-toolbar">
        <button id="pnm-export-tpl" class="pnm-btn pnm-btn-green">📦 Download / Buat Template Mod</button>
        <button id="pnm-reload" class="pnm-btn">🔄 Reload Mods</button>
        <span id="pnm-path" class="pnm-path">Folder: mods/</span>
    </div>
    <div id="pnm-status" class="pnm-status"></div>
    <div id="pnm-mods-panel" class="pnm-body"></div>
    <div id="pnm-guide-panel" class="pnm-body pnm-guide" style="display:none;">
        <h3>🧱 Ekosistem Mod Pinenova (Seperti Lego &amp; Minecraft Add-On)</h3>
        <p>Setiap mod cukup berupa <b>1 folder</b> di dalam folder <code>mods/</code>. Semua file JSON di dalamnya bersifat opsional — pasang bagian yang kamu butuhkan saja dan langsung menyatu dengan game!</p>
        <h3>📁 Struktur Folder Mod</h3>
        <pre>mods/nama_mod_kamu/
├── mod.json         (Wajib: info mod, author, enabled)
├── items.json       (Opsional: item, makanan, bahan baru)
├── recipes.json     (Opsional: resep crafting baru)
├── structures.json  (Opsional: bangunan baru + spawn_chance %)
├── npcs.json        (Opsional: NPC baru + pekerjaan &amp; dialog)
├── quests.json      (Opsional: misi baru + hadiah)
└── assets/          (Opsional: file PNG custom)</pre>
        <h3>🏠 Contoh Bangunan dengan Peluang Muncul (structures.json)</h3>
        <pre>[{
  "structure_id": "kedai_roti",
  "name": "Kedai Roti",
  "biome": "any",
  "spawn_chance": 0.65,
  "layout": [
    "#######",
    "#.....#",
    "###D###",
    "   R   "
  ]
}]</pre>
        <p>Simbol layout: <code>#</code> Dinding, <code>.</code> Lantai, <code>D</code> Pintu, <code>R</code> Jalan, <code>G</code> Tanah Kebun, <code>spasi</code> Biarkan terrain asli. <code>spawn_chance: 0.65</code> = 65% peluang muncul per region 32×32 tile!</p>
        <h3>🧑‍🌾 Contoh NPC &amp; Misi Baru</h3>
        <p>Klik tombol hijau <b>"📦 Download / Buat Template Mod"</b> di atas untuk langsung membuat contoh add-on lengkap (<code>mods/pinenova_template_addon/</code>) berisi Kue Apel, Kedai Roti, NPC Chef Clara (otomatis bisa dipacari &amp; dinikahi!), dan Misi baru. Tinggal duplikasi &amp; edit JSON-nya!</p>
    </div>
</div>
        `;
        document.body.appendChild(this.root);

        this.tabModsBtn = this.root.querySelector('#pnm-tab-mods')!;
        this.tabGuideBtn = this.root.querySelector('#pnm-tab-guide')!;
        this.modsPanel = this.root.querySelector('#pnm-mods-panel')!;
        this.guidePanel = this.root.querySelector('#pnm-guide-panel')!;
        this.statusBanner = this.root.querySelector('#pnm-status')!;

        this.tabModsBtn.addEventListener('click', () => this.switchTab('mods'));
        this.tabGuideBtn.addEventListener('click', () => this.switchTab('guide'));
        this.root.querySelector('#pnm-close')!.addEventListener('click', () => this.destroy());
        this.root.querySelector('#pnm-reload')!.addEventListener('click', () => this.handleReload());
        this.root.querySelector('#pnm-export-tpl')!.addEventListener('click', () => this.handleExportTemplate());

        this.loadMods();
    }

    private switchTab(tab: 'mods' | 'guide') {
        this.tabModsBtn.classList.toggle('active', tab === 'mods');
        this.tabGuideBtn.classList.toggle('active', tab === 'guide');
        this.modsPanel.style.display = tab === 'mods' ? 'block' : 'none';
        this.guidePanel.style.display = tab === 'guide' ? 'block' : 'none';
    }

    private showStatus(msg: string) {
        this.statusBanner.innerHTML = `<span>${msg}</span>`;
        this.statusBanner.style.display = 'flex';
    }

    private showSavedPathStatus(title: string, savedPath: string) {
        this.statusBanner.innerHTML = '';
        const left = document.createElement('div');
        left.style.cssText = 'display:flex;flex-direction:column;gap:4px;flex:1;';
        left.innerHTML = `<div style="font-weight:700;">${title}</div><code class="pnm-status-path">${savedPath}</code>`;

        const actions = document.createElement('div');
        actions.style.cssText = 'display:flex;gap:6px;flex-shrink:0;';

        const openBtn = document.createElement('button');
        openBtn.className = 'pnm-btn pnm-btn-green';
        openBtn.textContent = '📂 Buka Folder';
        openBtn.addEventListener('click', () => {
            TauriBridge.openFolderPath(savedPath).catch(console.error);
        });

        const copyBtn = document.createElement('button');
        copyBtn.className = 'pnm-btn';
        copyBtn.textContent = '📋 Salin Lokasi';
        copyBtn.addEventListener('click', () => {
            navigator.clipboard?.writeText(savedPath).catch(() => {});
            copyBtn.textContent = '✅ Tersalin!';
            setTimeout(() => (copyBtn.textContent = '📋 Salin Lokasi'), 1800);
        });

        actions.appendChild(openBtn);
        actions.appendChild(copyBtn);
        this.statusBanner.appendChild(left);
        this.statusBanner.appendChild(actions);
        this.statusBanner.style.display = 'flex';
    }

    private async loadMods() {
        try {
            const res = await TauriBridge.listMods();
            this.renderModList(res);
        } catch (err) {
            console.error(err);
        }
    }

    private async handleReload() {
        try {
            const res = await TauriBridge.reloadMods();
            this.renderModList(res);
            this.showStatus(`✅ Reload selesai! Ditemukan ${res.mods.length} mod di ${res.mods_dir}`);
        } catch (err) {
            console.error(err);
        }
    }

    private async handleExportTemplate() {
        try {
            const path = await TauriBridge.exportModTemplate();
            const res = await TauriBridge.listMods();
            this.renderModList(res);
            this.showSavedPathStatus('✅ Template Mod / Add-On berhasil tersimpan & aktif di:', path);
        } catch (err) {
            this.showStatus(`❌ Gagal membuat template: ${err}`);
        }
    }

    private renderModList(res: ModListResponse) {
        const pathEl = this.root.querySelector('#pnm-path')!;
        pathEl.textContent = `Folder: ${res.mods_dir}`;

        this.modsPanel.innerHTML = '';
        if (res.mods.length === 0) {
            this.modsPanel.innerHTML = `
                <div class="pnm-card">
                    <div>
                        <div class="pnm-card-title">Belum ada Mod / Add-On terpasang</div>
                        <div class="pnm-card-desc">Klik tombol hijau <b>"📦 Download / Buat Template Mod"</b> di atas untuk langsung mencoba Add-On contoh (Kedai Roti, Kue Apel, NPC Clara, &amp; Misi Baru)!</div>
                    </div>
                </div>
            `;
            return;
        }

        for (const m of res.mods) {
            const card = document.createElement('div');
            card.className = 'pnm-card';

            const left = document.createElement('div');
            left.innerHTML = `
                <div class="pnm-card-title">${m.name} <span class="pnm-badge${m.enabled ? '' : ' off'}">${m.enabled ? 'AKTIF' : 'NONAKTIF'}</span></div>
                <div class="pnm-card-desc">${m.description}</div>
                <div class="pnm-card-meta">v${m.version} oleh ${m.author} • 📦 ${m.items_count} Item • 🔨 ${m.recipes_count} Resep • 🏠 ${m.structures_count} Bangunan • 🧑‍🌾 ${m.npcs_count} NPC • 📜 ${m.quests_count} Misi</div>
            `;
            card.appendChild(left);

            const toggleBtn = document.createElement('button');
            toggleBtn.className = `pnm-btn ${m.enabled ? 'pnm-btn-red' : 'pnm-btn-green'}`;
            toggleBtn.textContent = m.enabled ? 'Nonaktifkan' : 'Aktifkan';
            toggleBtn.addEventListener('click', async () => {
                try {
                    const updated = await TauriBridge.toggleMod(m.mod_id, !m.enabled);
                    this.renderModList(updated);
                    this.showStatus(`${m.name} sekarang ${!m.enabled ? 'AKTIF' : 'NONAKTIF'}.`);
                } catch (err) {
                    console.error(err);
                }
            });
            card.appendChild(toggleBtn);

            this.modsPanel.appendChild(card);
        }
    }

    destroy() {
        this.root.remove();
        this.styleEl.remove();
        this.onCloseCb();
    }
}
