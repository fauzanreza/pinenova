import { TauriBridge } from '../utils/TauriBridge';
import skinFarmer from '../../assets/stardew/skins/skin_farmer.png';
import skinFlorist from '../../assets/stardew/skins/skin_florist.png';
import skinBlacksmith from '../../assets/stardew/skins/skin_blacksmith.png';
import skinKnight from '../../assets/stardew/skins/skin_knight.png';
import skinMage from '../../assets/stardew/skins/skin_mage.png';
import skinAdventurer from '../../assets/stardew/skins/skin_adventurer.png';

export interface SkinDef {
    id: string;
    name: string;
    desc: string;
    gender: 'Laki-laki' | 'Perempuan';
    url: string;
}

export const BUILTIN_SKINS: SkinDef[] = [
    { id: 'skin_farmer', name: 'Petani Klasik (♂)', desc: 'Topi jerami, poni rapi, kemeja merah & overall biru.', gender: 'Laki-laki', url: skinFarmer },
    { id: 'skin_florist', name: 'Florist Ceria (♀)', desc: 'Rambut pirang panjang berpita pink & rok hijau zamrud.', gender: 'Perempuan', url: skinFlorist },
    { id: 'skin_blacksmith', name: 'Pandai Besi (♂)', desc: 'Rambut gelap messy, tunik terakota & sabuk kulit.', gender: 'Laki-laki', url: skinBlacksmith },
    { id: 'skin_knight', name: 'Kesatria Baja (♂)', desc: 'Rambut perak anime, zirah baja & jubah biru berkibar.', gender: 'Laki-laki', url: skinKnight },
    { id: 'skin_mage', name: 'Penyihir Hutan (♀)', desc: 'Rambut ungu panjang, topi penyihir & jubah ungu emas.', gender: 'Perempuan', url: skinMage },
    { id: 'skin_adventurer', name: 'Petualang Rimba (♂)', desc: 'Rambut coklat gelap berponi, jaket hijau zamrud & boots.', gender: 'Laki-laki', url: skinAdventurer },
];

export const STORAGE_SKIN_KEY = 'pinenova_selected_skin';
export const STORAGE_CUSTOM_SKIN_URL = 'pinenova_custom_skin_dataurl';

export function getSelectedSkinId(): string {
    return localStorage.getItem(STORAGE_SKIN_KEY) || 'skin_farmer';
}

export function getSelectedSkinGender(): 'Laki-laki' | 'Perempuan' {
    const id = getSelectedSkinId();
    const found = BUILTIN_SKINS.find((s) => s.id === id);
    return found ? found.gender : 'Laki-laki';
}

export function getCustomSkinDataUrl(): string | null {
    return localStorage.getItem(STORAGE_CUSTOM_SKIN_URL);
}

/**
 * SkinMenuUI — Minecraft-style Dressing Room / Skin Wardrobe Menu.
 * Features live animated 4-direction character preview, 6 built-in skins,
 * custom PNG skin upload (128x192 4x4 spritesheet), and 1-click template download.
 */
export class SkinMenuUI {
    private root: HTMLDivElement;
    private styleEl: HTMLStyleElement;
    private previewCanvas!: HTMLCanvasElement;
    private previewCtx!: CanvasRenderingContext2D;
    private previewNameEl!: HTMLDivElement;
    private previewDescEl!: HTMLDivElement;
    private gridEl!: HTMLDivElement;
    private statusEl!: HTMLDivElement;

    private selectedId: string;
    private previewRow: number = 0; // 0=South, 1=West, 2=East, 3=North
    private animFrame: number = 0;
    private animTimer: number | null = null;
    private loadedImages: Map<string, HTMLImageElement> = new Map();
    private onCloseCb: () => void;

    constructor(onClose: () => void) {
        this.onCloseCb = onClose;
        this.selectedId = getSelectedSkinId();

        this.styleEl = document.createElement('style');
        this.styleEl.textContent = `
#pn-skin-menu {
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
#pn-skin-menu * { box-sizing: border-box; }
.pns-box {
    width: 780px;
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
.pns-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 16px;
    background: #3b2313;
    border-bottom: 2px solid #241309;
    font-size: 17px;
    font-weight: 700;
    color: #ffe39b;
}
.pns-btn {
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
.pns-btn:hover { filter: brightness(1.12); }
.pns-btn-green {
    background: linear-gradient(180deg, #5da844 0%, #3d7a2b 100%);
    box-shadow: inset 0 1px 0 #8bd66e;
}
.pns-status {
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
.pns-status-path {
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
.pns-body {
    display: grid;
    grid-template-columns: 230px 1fr;
    gap: 16px;
    padding: 16px;
    overflow-y: auto;
}
.pns-preview-box {
    background: #2d1a0d;
    border: 2px solid #241309;
    border-radius: 6px;
    padding: 14px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
}
.pns-stage {
    width: 140px;
    height: 170px;
    background: radial-gradient(circle at 50% 65%, #5d8c46 0%, #3a5c2c 65%, #23381c 100%);
    border: 2px solid #1c1008;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
}
.pns-stage canvas {
    width: 96px;
    height: 144px;
    image-rendering: pixelated;
}
.pns-rot-row { display: flex; gap: 6px; }
.pns-name { font-size: 15px; font-weight: 700; color: #ffe6a8; text-align: center; }
.pns-desc { font-size: 11px; color: #d8be98; text-align: center; }
.pns-right {
    display: flex;
    flex-direction: column;
    gap: 10px;
}
.pns-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
}
.pns-card {
    background: #362011;
    border: 2px solid #241309;
    border-radius: 6px;
    padding: 8px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    cursor: pointer;
}
.pns-card:hover { background: #492b17; }
.pns-card.active {
    border-color: #ffd35c;
    box-shadow: inset 0 0 0 2px #ffae2b, 0 0 10px rgba(255, 211, 92, 0.45);
    background: #52321b;
}
.pns-card canvas {
    width: 48px;
    height: 72px;
    image-rendering: pixelated;
}
.pns-card-title { font-size: 12px; font-weight: 700; color: #fff6e5; text-align: center; }
.pns-custom-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding-top: 8px;
    border-top: 1px solid #6e4628;
    align-items: center;
}
        `;
        document.head.appendChild(this.styleEl);

        this.root = document.createElement('div');
        this.root.id = 'pn-skin-menu';
        this.root.innerHTML = `
<div class="pns-box">
    <div class="pns-header">
        <span>👕 Ganti Skin Karakter (Wardrobe)</span>
        <button id="pns-close" class="pns-btn">✕ Selesai</button>
    </div>
    <div id="pns-status" class="pns-status"></div>
    <div class="pns-body">
        <div class="pns-preview-box">
            <div class="pns-stage"><canvas id="pns-preview" width="32" height="48"></canvas></div>
            <div class="pns-rot-row">
                <button id="pns-rot-l" class="pns-btn">◀ Putar</button>
                <button id="pns-rot-r" class="pns-btn">Putar ▶</button>
            </div>
            <div id="pns-name" class="pns-name">Petani Klasik</div>
            <div id="pns-desc" class="pns-desc"></div>
        </div>
        <div class="pns-right">
            <div id="pns-grid" class="pns-grid"></div>
            <div class="pns-custom-bar">
                <label class="pns-btn pns-btn-green" style="display:inline-block;">
                    📂 Upload Skin Custom (PNG 128×192)
                    <input id="pns-upload" type="file" accept="image/png" style="display:none;" />
                </label>
                <button id="pns-download-tpl" class="pns-btn">
                    ⬇️ Download Template Skin
                </button>
            </div>
        </div>
    </div>
</div>
        `;
        document.body.appendChild(this.root);

        this.previewCanvas = this.root.querySelector('#pns-preview')!;
        this.previewCtx = this.previewCanvas.getContext('2d')!;
        this.previewCtx.imageSmoothingEnabled = false;
        this.previewNameEl = this.root.querySelector('#pns-name')!;
        this.previewDescEl = this.root.querySelector('#pns-desc')!;
        this.gridEl = this.root.querySelector('#pns-grid')!;
        this.statusEl = this.root.querySelector('#pns-status')!;

        this.root.querySelector('#pns-close')!.addEventListener('click', () => this.destroy());
        this.root.querySelector('#pns-rot-l')!.addEventListener('click', () => {
            this.previewRow = (this.previewRow + 3) % 4;
            this.drawPreview();
        });
        this.root.querySelector('#pns-rot-r')!.addEventListener('click', () => {
            this.previewRow = (this.previewRow + 1) % 4;
            this.drawPreview();
        });

        const uploadInput = this.root.querySelector('#pns-upload') as HTMLInputElement;
        uploadInput.addEventListener('change', () => {
            const file = uploadInput.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                const dataUrl = reader.result as string;
                localStorage.setItem(STORAGE_CUSTOM_SKIN_URL, dataUrl);
                this.selectSkin('skin_custom');
                this.preloadAndRender();
                this.showStatus('✅ Skin Custom berhasil di-upload & dipakai!');
            };
            reader.readAsDataURL(file);
        });

        this.root.querySelector('#pns-download-tpl')!.addEventListener('click', async () => {
            try {
                const savedPath = await TauriBridge.exportSkinTemplate();
                this.showSavedPathStatus('✅ Template Skin berhasil tersimpan di:', savedPath);
            } catch (err) {
                this.showStatus(`❌ Gagal menyimpan template skin: ${err}`);
            }
        });

        this.preloadAndRender();
        this.animTimer = window.setInterval(() => {
            this.animFrame = (this.animFrame + 1) % 4;
            this.drawPreview();
        }, 210);
    }

    private showStatus(msg: string) {
        this.statusEl.innerHTML = `<span>${msg}</span>`;
        this.statusEl.style.display = 'flex';
    }

    private showSavedPathStatus(title: string, savedPath: string) {
        this.statusEl.innerHTML = '';
        const left = document.createElement('div');
        left.style.cssText = 'display:flex;flex-direction:column;gap:4px;flex:1;';
        left.innerHTML = `<div style="font-weight:700;">${title}</div><code class="pns-status-path">${savedPath}</code>`;

        const actions = document.createElement('div');
        actions.style.cssText = 'display:flex;gap:6px;flex-shrink:0;';

        const openBtn = document.createElement('button');
        openBtn.className = 'pns-btn pns-btn-green';
        openBtn.textContent = '📂 Buka Folder';
        openBtn.addEventListener('click', () => {
            TauriBridge.openFolderPath(savedPath).catch(console.error);
        });

        const copyBtn = document.createElement('button');
        copyBtn.className = 'pns-btn';
        copyBtn.textContent = '📋 Salin Lokasi';
        copyBtn.addEventListener('click', () => {
            navigator.clipboard?.writeText(savedPath).catch(() => {});
            copyBtn.textContent = '✅ Tersalin!';
            setTimeout(() => (copyBtn.textContent = '📋 Salin Lokasi'), 1800);
        });

        actions.appendChild(openBtn);
        actions.appendChild(copyBtn);
        this.statusEl.appendChild(left);
        this.statusEl.appendChild(actions);
        this.statusEl.style.display = 'flex';
    }

    private getAllSkins(): SkinDef[] {
        const list = [...BUILTIN_SKINS];
        const customUrl = getCustomSkinDataUrl();
        if (customUrl) {
            list.push({
                id: 'skin_custom',
                name: 'Skin Custom',
                desc: 'Skin PNG buatanmu sendiri (128×192).',
                url: customUrl,
                gender: 'Laki-laki',
            });
        }
        return list;
    }

    private preloadAndRender() {
        const skins = this.getAllSkins();
        for (const s of skins) {
            const img = new Image();
            img.onload = () => {
                this.loadedImages.set(s.id, img);
                this.renderGrid();
                this.drawPreview();
            };
            img.src = s.url;
        }
        this.renderGrid();
        this.updatePreviewInfo();
    }

    private selectSkin(id: string) {
        this.selectedId = id;
        localStorage.setItem(STORAGE_SKIN_KEY, id);
        this.renderGrid();
        this.updatePreviewInfo();
        this.drawPreview();
    }

    private updatePreviewInfo() {
        const skin = this.getAllSkins().find((s) => s.id === this.selectedId) || BUILTIN_SKINS[0];
        this.previewNameEl.textContent = skin.name;
        this.previewDescEl.textContent = skin.desc;
    }

    private drawPreview() {
        const img = this.loadedImages.get(this.selectedId);
        this.previewCtx.clearRect(0, 0, 32, 48);
        if (!img) return;
        const fw = Math.floor(img.width / 4);
        const fh = Math.floor(img.height / 4);
        this.previewCtx.drawImage(img, this.animFrame * fw, this.previewRow * fh, fw, fh, 0, 0, 32, 48);
    }

    private renderGrid() {
        this.gridEl.innerHTML = '';
        for (const s of this.getAllSkins()) {
            const card = document.createElement('div');
            card.className = `pns-card${s.id === this.selectedId ? ' active' : ''}`;

            const c = document.createElement('canvas');
            c.width = 32;
            c.height = 48;
            const ctx = c.getContext('2d');
            const img = this.loadedImages.get(s.id);
            if (ctx && img) {
                ctx.imageSmoothingEnabled = false;
                const fw = Math.floor(img.width / 4);
                const fh = Math.floor(img.height / 4);
                ctx.drawImage(img, 0, 0, fw, fh, 0, 0, 32, 48);
            }
            card.appendChild(c);

            const title = document.createElement('div');
            title.className = 'pns-card-title';
            title.textContent = s.name;
            card.appendChild(title);

            card.addEventListener('click', () => {
                this.selectSkin(s.id);
                this.showStatus(`👕 Skin diganti menjadi "${s.name}"! Langsung aktif saat masuk world.`);
            });
            this.gridEl.appendChild(card);
        }
    }

    destroy() {
        if (this.animTimer !== null) window.clearInterval(this.animTimer);
        this.root.remove();
        this.styleEl.remove();
        this.onCloseCb();
    }
}
