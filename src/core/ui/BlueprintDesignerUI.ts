import { BillOfQuantities, BlueprintDef, BuildActionResult, TauriBridge } from '../utils/TauriBridge';
import { SoundFX } from '../utils/SoundFX';

/**
 * BlueprintDesignerUI — Architect Blueprint Paper Modal (`[B]`)!
 * Authentic deep blueprint blue (#0f2b5c) with white engineering grid:
 * - Modular footprint (W x H), wall material, roof style/color, ornaments
 * - Live automatic RAB (Bill of Quantities: wood, stone, iron, contractor gold & days, DIY hunger)
 * - Save reusable JSON blueprint (`blueprints/<id>.json`)
 * - Dual Construction: Bangun Sendiri (DIY 3-5s) OR Sewa Tukang (Kontraktor 1-3 hari)!
 */
export class BlueprintDesignerUI {
    private root: HTMLDivElement;
    private styleEl: HTMLStyleElement;
    private canvas!: HTMLCanvasElement;
    private ctx!: CanvasRenderingContext2D;
    private rabBox!: HTMLDivElement;
    private statusEl!: HTMLDivElement;
    private presetSelect!: HTMLSelectElement;

    private bp: BlueprintDef = {
        blueprint_id: 'bp_custom_1',
        name: 'Rumah Perantau',
        width: 6,
        height: 5,
        wall_material: 'wood',
        roof_style: 'gable',
        roof_color: '#b84a39',
        door_x: 3,
        windows: [[1, 2], [4, 2]],
        ornaments: ['flower_box', 'lantern'],
    };

    private savedBlueprints: BlueprintDef[] = [];
    private playerX: number;
    private playerY: number;
    private onBuiltCb: (mode: 'diy' | 'contractor', res: BuildActionResult) => void;
    private onCloseCb: () => void;

    constructor(
        playerX: number,
        playerY: number,
        onBuilt: (mode: 'diy' | 'contractor', res: BuildActionResult) => void,
        onClose: () => void
    ) {
        this.playerX = playerX;
        this.playerY = playerY;
        this.onBuiltCb = onBuilt;
        this.onCloseCb = onClose;

        this.styleEl = document.createElement('style');
        this.styleEl.textContent = `
#pn-bp-modal {
    position: fixed; inset: 0; z-index: 880;
    background: rgba(6, 14, 30, 0.82);
    display: flex; align-items: center; justify-content: center;
    font-family: "Pixelify Sans", monospace; color: #eaf4ff;
}
#pn-bp-modal * { box-sizing: border-box; }
.pnb-sheet {
    width: 860px; max-width: 95vw; max-height: 90vh;
    background-color: #0e2a5c;
    background-image:
        linear-gradient(rgba(255,255,255,0.12) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255,255,255,0.12) 1px, transparent 1px),
        linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px);
    background-size: 40px 40px, 40px 40px, 10px 10px, 10px 10px;
    border: 3px solid #93c5fd;
    box-shadow: inset 0 0 0 2px rgba(255,255,255,0.22), 0 12px 36px rgba(0,0,0,0.75);
    border-radius: 8px;
    display: flex; flex-direction: column; overflow: hidden;
}
.pnb-header {
    display: flex; justify-content: space-between; align-items: center;
    padding: 12px 18px; background: rgba(7, 22, 50, 0.9);
    border-bottom: 2px solid #60a5fa;
}
.pnb-body {
    display: grid; grid-template-columns: 1.15fr 1fr; gap: 16px;
    padding: 16px; overflow-y: auto;
}
.pnb-panel {
    background: rgba(9, 28, 64, 0.82);
    border: 2px solid rgba(147, 197, 253, 0.55);
    border-radius: 6px; padding: 12px;
    display: flex; flex-direction: column; gap: 9px;
}
.pnb-canvas-wrap {
    display: flex; align-items: center; justify-content: center;
    min-height: 240px; border: 1px dashed rgba(255,255,255,0.45);
    border-radius: 6px; background: rgba(6, 18, 42, 0.65); padding: 10px;
}
.pnb-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 13px; }
.pnb-input, .pnb-select {
    background: #0a1f45; color: #fff; border: 1px solid #60a5fa;
    border-radius: 4px; padding: 4px 8px; font-family: "Pixelify Sans", monospace; font-size: 13px;
}
.pnb-btn {
    background: linear-gradient(180deg, #2563eb 0%, #1d4ed8 100%);
    border: 2px solid #93c5fd; color: #fff;
    font-family: "Pixelify Sans", monospace; font-size: 13px; font-weight: 700;
    padding: 7px 12px; border-radius: 5px; cursor: pointer;
}
.pnb-btn:hover { filter: brightness(1.12); }
.pnb-btn-diy { background: linear-gradient(180deg, #16a34a 0%, #15803d 100%); border-color: #86efac; }
.pnb-btn-con { background: linear-gradient(180deg, #d97706 0%, #b45309 100%); border-color: #fde047; }
.pnb-rab {
    background: rgba(5, 16, 38, 0.9); border: 2px solid #fde047;
    border-radius: 6px; padding: 10px; font-size: 13px; line-height: 1.55;
}
.pnb-swatches { display: flex; gap: 6px; }
.pnb-swatch {
    width: 24px; height: 24px; border-radius: 4px; border: 2px solid #fff; cursor: pointer;
}
.pnb-status {
    padding: 7px 16px; background: #14532d; border-bottom: 1px solid #86efac;
    color: #dcfce7; font-size: 13px; display: none;
}
        `;
        document.head.appendChild(this.styleEl);

        this.root = document.createElement('div');
        this.root.id = 'pn-bp-modal';
        this.root.innerHTML = `
<div class="pnb-sheet">
    <div class="pnb-header">
        <div>
            <div style="font-size:18px;font-weight:700;color:#dbeafe;">📐 MEJA CETAK BIRU ARSITEK (BLUEPRINT DESIGNER)</div>
            <div style="font-size:11px;color:#93c5fd;">Rancang eksterior modular • Interior otomatis 2× lebih lega (TARDIS) • Simpan &amp; bagikan sebagai JSON</div>
        </div>
        <button id="pnb-close" class="pnb-btn">✕ Tutup [ESC]</button>
    </div>
    <div id="pnb-status" class="pnb-status"></div>
    <div class="pnb-body">
        <div class="pnb-panel">
            <div class="pnb-row">
                <span>📂 Preset / Cetak Biru Tersimpan:</span>
                <select id="pnb-presets" class="pnb-select"></select>
            </div>
            <div class="pnb-canvas-wrap">
                <canvas id="pnb-canvas" width="360" height="240"></canvas>
            </div>
            <div id="pnb-rab" class="pnb-rab">Menghitung RAB...</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button id="pnb-build-diy" class="pnb-btn pnb-btn-diy" style="flex:1;">🔨 Bangun Sendiri (DIY • 3-5 dtk)</button>
                <button id="pnb-build-con" class="pnb-btn pnb-btn-con" style="flex:1;">👷 Sewa Tukang (1-3 Hari)</button>
            </div>
        </div>
        <div class="pnb-panel">
            <div class="pnb-row">
                <span>Nama Bangunan:</span>
                <input id="pnb-name" class="pnb-input" value="${this.bp.name}" style="width:185px;" />
            </div>
            <div class="pnb-row">
                <span>Lebar Tapak (W): <b id="pnb-w-val">${this.bp.width}</b> petak</span>
                <input id="pnb-w" type="range" min="4" max="10" value="${this.bp.width}" />
            </div>
            <div class="pnb-row">
                <span>Panjang Tapak (H): <b id="pnb-h-val">${this.bp.height}</b> petak</span>
                <input id="pnb-h" type="range" min="4" max="8" value="${this.bp.height}" />
            </div>
            <div class="pnb-row">
                <span>Material Dinding:</span>
                <select id="pnb-wall" class="pnb-select">
                    <option value="wood">🪵 Kayu (Ringan &amp; Hangat)</option>
                    <option value="stone">🪨 Batu (Kokoh &amp; Klasik)</option>
                    <option value="brick">🧱 Bata Merah (Mewah)</option>
                </select>
            </div>
            <div class="pnb-row">
                <span>Gaya Atap:</span>
                <select id="pnb-roof" class="pnb-select">
                    <option value="gable">🏠 Pelana (Gable)</option>
                    <option value="pagoda">🏯 Bertingkat (Pagoda)</option>
                    <option value="flat">🏢 Datar Modern</option>
                </select>
            </div>
            <div class="pnb-row">
                <span>Warna Atap:</span>
                <div class="pnb-swatches" id="pnb-colors">
                    <div class="pnb-swatch" data-c="#b84a39" style="background:#b84a39;" title="Terakota"></div>
                    <div class="pnb-swatch" data-c="#3b6ea5" style="background:#3b6ea5;" title="Biru Laut"></div>
                    <div class="pnb-swatch" data-c="#3f7d4d" style="background:#3f7d4d;" title="Hijau Rimba"></div>
                    <div class="pnb-swatch" data-c="#d49a3a" style="background:#d49a3a;" title="Emas Gurun"></div>
                    <div class="pnb-swatch" data-c="#6d4c7d" style="background:#6d4c7d;" title="Ungu Senja"></div>
                </div>
            </div>
            <div style="border-top:1px solid rgba(147,197,253,0.3);padding-top:6px;font-size:13px;">
                <div style="margin-bottom:4px;color:#93c5fd;">Ornamen Fasad:</div>
                <label style="margin-right:10px;"><input type="checkbox" id="pnb-orn-flower" checked /> 🌸 Kotak Bunga</label>
                <label style="margin-right:10px;"><input type="checkbox" id="pnb-orn-lantern" checked /> 🏮 Lentera</label>
                <label><input type="checkbox" id="pnb-orn-chimney" /> 🧱 Cerobong</label>
            </div>
            <div style="margin-top:auto;display:flex;gap:8px;">
                <button id="pnb-save" class="pnb-btn" style="flex:1;">💾 Simpan Cetak Biru (JSON)</button>
            </div>
        </div>
    </div>
</div>
        `;
        document.body.appendChild(this.root);

        this.canvas = this.root.querySelector('#pnb-canvas')!;
        this.ctx = this.canvas.getContext('2d')!;
        this.rabBox = this.root.querySelector('#pnb-rab')!;
        this.statusEl = this.root.querySelector('#pnb-status')!;
        this.presetSelect = this.root.querySelector('#pnb-presets')!;

        this.bindEvents();
        this.loadPresets();
        this.refreshPreviewAndRab();
    }

    private bindEvents() {
        this.root.querySelector('#pnb-close')!.addEventListener('click', () => this.destroy());
        const nameEl = this.root.querySelector('#pnb-name') as HTMLInputElement;
        const wEl = this.root.querySelector('#pnb-w') as HTMLInputElement;
        const hEl = this.root.querySelector('#pnb-h') as HTMLInputElement;
        const wallEl = this.root.querySelector('#pnb-wall') as HTMLSelectElement;
        const roofEl = this.root.querySelector('#pnb-roof') as HTMLSelectElement;

        const sync = () => {
            this.bp.name = nameEl.value.trim() || 'Rumah Perantau';
            this.bp.width = parseInt(wEl.value, 10);
            this.bp.height = parseInt(hEl.value, 10);
            this.bp.door_x = Math.floor(this.bp.width / 2);
            this.bp.windows = [[1, 2], [Math.max(1, this.bp.width - 2), 2]];
            this.bp.wall_material = wallEl.value;
            this.bp.roof_style = roofEl.value;
            const orns: string[] = [];
            if ((this.root.querySelector('#pnb-orn-flower') as HTMLInputElement).checked) orns.push('flower_box');
            if ((this.root.querySelector('#pnb-orn-lantern') as HTMLInputElement).checked) orns.push('lantern');
            if ((this.root.querySelector('#pnb-orn-chimney') as HTMLInputElement).checked) orns.push('chimney');
            this.bp.ornaments = orns;
            this.root.querySelector('#pnb-w-val')!.textContent = String(this.bp.width);
            this.root.querySelector('#pnb-h-val')!.textContent = String(this.bp.height);
            this.refreshPreviewAndRab();
        };

        nameEl.addEventListener('input', sync);
        wEl.addEventListener('input', sync);
        hEl.addEventListener('input', sync);
        wallEl.addEventListener('change', sync);
        roofEl.addEventListener('change', sync);
        this.root.querySelector('#pnb-orn-flower')!.addEventListener('change', sync);
        this.root.querySelector('#pnb-orn-lantern')!.addEventListener('change', sync);
        this.root.querySelector('#pnb-orn-chimney')!.addEventListener('change', sync);

        this.root.querySelectorAll('.pnb-swatch').forEach((el) => {
            el.addEventListener('click', () => {
                this.bp.roof_color = (el as HTMLElement).dataset.c || '#b84a39';
                this.refreshPreviewAndRab();
            });
        });

        this.presetSelect.addEventListener('change', () => {
            const found = this.savedBlueprints.find((b) => b.blueprint_id === this.presetSelect.value);
            if (!found) return;
            this.bp = { ...found, windows: [...found.windows], ornaments: [...found.ornaments] };
            nameEl.value = this.bp.name;
            wEl.value = String(this.bp.width);
            hEl.value = String(this.bp.height);
            wallEl.value = this.bp.wall_material;
            roofEl.value = this.bp.roof_style;
            (this.root.querySelector('#pnb-orn-flower') as HTMLInputElement).checked = this.bp.ornaments.includes('flower_box');
            (this.root.querySelector('#pnb-orn-lantern') as HTMLInputElement).checked = this.bp.ornaments.includes('lantern');
            (this.root.querySelector('#pnb-orn-chimney') as HTMLInputElement).checked = this.bp.ornaments.includes('chimney');
            this.root.querySelector('#pnb-w-val')!.textContent = String(this.bp.width);
            this.root.querySelector('#pnb-h-val')!.textContent = String(this.bp.height);
            this.refreshPreviewAndRab();
        });

        this.root.querySelector('#pnb-save')!.addEventListener('click', async () => {
            this.bp.blueprint_id = `bp_${this.bp.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
            try {
                const path = await TauriBridge.saveBlueprint(this.bp);
                SoundFX.playAction('shop');
                this.showStatus(`✅ Cetak biru tersimpan di: ${path}`);
                this.loadPresets();
            } catch (err) {
                this.showStatus(`❌ Gagal menyimpan: ${err}`);
            }
        });

        const triggerBuild = async (mode: 'diy' | 'contractor') => {
            this.bp.blueprint_id = `bp_${this.bp.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
            try {
                await TauriBridge.saveBlueprint(this.bp);
                const buildX = this.playerX - Math.floor(this.bp.width / 2);
                const buildY = this.playerY - this.bp.height - 1;
                const res = mode === 'diy'
                    ? await TauriBridge.startBuildingDiy(this.bp.blueprint_id, buildX, buildY)
                    : await TauriBridge.hireContractorBuilding(this.bp.blueprint_id, buildX, buildY);
                if (!res.success) {
                    this.showStatus(`⚠️ ${res.message}`);
                    return;
                }
                this.onBuiltCb(mode, res);
                this.destroy();
            } catch (err) {
                this.showStatus(`❌ Error: ${err}`);
            }
        };

        this.root.querySelector('#pnb-build-diy')!.addEventListener('click', () => triggerBuild('diy'));
        this.root.querySelector('#pnb-build-con')!.addEventListener('click', () => triggerBuild('contractor'));
    }

    private showStatus(msg: string) {
        this.statusEl.textContent = msg;
        this.statusEl.style.display = 'block';
    }

    private async loadPresets() {
        try {
            this.savedBlueprints = await TauriBridge.listBlueprints();
            this.presetSelect.innerHTML = '';
            for (const b of this.savedBlueprints) {
                const opt = document.createElement('option');
                opt.value = b.blueprint_id;
                opt.textContent = `${b.name} (${b.width}×${b.height})`;
                this.presetSelect.appendChild(opt);
            }
        } catch (err) {
            console.error(err);
        }
    }

    private async refreshPreviewAndRab() {
        this.drawBlueprintCanvas();
        try {
            const rab: BillOfQuantities = await TauriBridge.calculateBlueprintRab(this.bp);
            const intW = Math.min(20, this.bp.width * 2);
            const intH = Math.min(16, this.bp.height * 2);
            this.rabBox.innerHTML = `
                <div style="color:#fde047;font-weight:700;margin-bottom:4px;">📋 RAB Otomatis (Tapak ${this.bp.width}×${this.bp.height} → Interior ${intW}×${intH} petak)</div>
                <div>🪵 Kayu: <b>${rab.wood}</b> • 🪨 Batu: <b>${rab.stone}</b> • ⛏️ Besi: <b>${rab.iron_ore}</b></div>
                <div>🔨 DIY Sendiri: <b>Gratis Koin</b> (Kuras ${Math.round(rab.diy_hunger_cost)} Lapar, selesai ~4 detik)</div>
                <div>👷 Sewa Tukang: <b>${rab.contractor_gold} G</b> (Tanpa kuras Lapar, selesai ${rab.contractor_days} hari)</div>
            `;
        } catch (err) {
            console.error(err);
        }
    }

    private drawBlueprintCanvas() {
        const ctx = this.ctx;
        const cw = this.canvas.width;
        const ch = this.canvas.height;
        ctx.clearRect(0, 0, cw, ch);

        const scale = Math.min(28, Math.floor(Math.min((cw - 50) / this.bp.width, (ch - 50) / this.bp.height)));
        const pw = this.bp.width * scale;
        const ph = this.bp.height * scale;
        const ox = Math.floor((cw - pw) / 2);
        const oy = Math.floor((ch - ph) / 2) + 8;

        const wallColor = this.bp.wall_material === 'stone' ? '#8e95a3' : this.bp.wall_material === 'brick' ? '#a85544' : '#c49563';
        const roofH = Math.floor(ph * 0.48);

        // Walls
        ctx.fillStyle = wallColor;
        ctx.fillRect(ox, oy + roofH, pw, ph - roofH);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(ox, oy + roofH, pw, ph - roofH);

        // Roof
        ctx.fillStyle = this.bp.roof_color;
        ctx.fillRect(ox - 4, oy, pw + 8, roofH + 2);
        ctx.strokeRect(ox - 4, oy, pw + 8, roofH + 2);

        // Door
        const dx = ox + Math.max(1, Math.min(this.bp.width - 2, this.bp.door_x)) * scale;
        ctx.fillStyle = '#5c3317';
        ctx.fillRect(dx + 2, oy + ph - Math.floor(scale * 0.9), scale - 4, Math.floor(scale * 0.9));
        ctx.strokeRect(dx + 2, oy + ph - Math.floor(scale * 0.9), scale - 4, Math.floor(scale * 0.9));

        // Dimension lines
        ctx.fillStyle = '#93c5fd';
        ctx.font = '12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`← ${this.bp.width} petak →`, cw / 2, oy - 10);
        ctx.fillText(`Interior: ${this.bp.width * 2} × ${this.bp.height * 2} petak`, cw / 2, oy + ph + 18);
    }

    destroy() {
        this.root.remove();
        this.styleEl.remove();
        this.onCloseCb();
    }
}
