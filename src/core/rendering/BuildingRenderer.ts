import * as Phaser from 'phaser';
import { PlacedBuilding } from '../utils/TauriBridge';
import { DepthManager } from './DepthManager';
import { SoundFX } from '../utils/SoundFX';

/**
 * BuildingRenderer — Layered Composite RenderTexture Baker & Dual Construction Animator.
 *
 * - Bakes each custom `blueprint_id` (walls, roof, door, windows, ornaments) into ONE
 *   cached Phaser texture so hundreds of custom buildings draw at 60 FPS with minimal draw calls!
 * - Renders Contractor 3-phase construction (0: Stakes & Rope, 1: 9-Slice Scaffolding + Builder NPC, 2: Baked Building).
 * - Plays 3.5s DIY animated build sequence (player orbits site + cartoon dust puffs + hammer SFX + squash-and-stretch pop!).
 */
export class BuildingRenderer {
    private scene: Phaser.Scene;
    private tileSize: number;
    private rendered = new Map<string, Phaser.GameObjects.Container>();
    private dataMap = new Map<string, PlacedBuilding>();

    constructor(scene: Phaser.Scene, tileSize: number) {
        this.scene = scene;
        this.tileSize = tileSize;
    }

    /** Ensures a single baked composite texture exists for this blueprint configuration. */
    private ensureBakedTexture(b: PlacedBuilding): string {
        const key = `bp_baked_${b.blueprint_id}_${b.width}x${b.height}_${b.wall_material}_${b.roof_style}_${b.roof_color.replace('#', '')}`;
        if (this.scene.textures.exists(key)) return key;

        const pw = b.width * this.tileSize;
        const ph = b.height * this.tileSize;
        const rt = this.scene.make.renderTexture({ width: pw, height: ph + 16 }, false);
        const gfx = this.scene.make.graphics({ x: 0, y: 0 }, false);

        // Ground shadow
        gfx.fillStyle(0x000000, 0.24);
        gfx.fillRoundedRect(4, ph + 4, pw - 8, 10, 4);

        // Wall body color based on material
        const wallColor = b.wall_material === 'stone' ? 0x8e95a3 : b.wall_material === 'brick' ? 0xa85544 : 0xc49563;
        const wallShade = b.wall_material === 'stone' ? 0x676e7d : b.wall_material === 'brick' ? 0x7c3b2e : 0x91683e;
        const roofHex = parseInt(b.roof_color.replace('#', ''), 16) || 0xb84a39;

        const roofH = Math.floor(ph * 0.48);
        const wallY = roofH + 6;
        const wallH = ph - roofH + 2;

        // Walls
        gfx.fillStyle(wallColor, 1);
        gfx.fillRect(4, wallY, pw - 8, wallH);
        gfx.lineStyle(2, 0x2b180c, 1);
        gfx.strokeRect(4, wallY, pw - 8, wallH);
        // Horizontal plank/brick lines
        gfx.lineStyle(1, wallShade, 0.55);
        for (let yy = wallY + 8; yy < wallY + wallH - 2; yy += 8) {
            gfx.lineBetween(5, yy, pw - 5, yy);
        }

        // Roof (gable / flat / pagoda)
        gfx.fillStyle(roofHex, 1);
        if (b.roof_style === 'pagoda') {
            gfx.fillRoundedRect(0, 12, pw, roofH - 4, 6);
            gfx.fillRoundedRect(8, 2, pw - 16, 16, 5);
        } else if (b.roof_style === 'flat') {
            gfx.fillRect(2, 10, pw - 4, roofH);
        } else {
            gfx.fillRoundedRect(2, 6, pw - 4, roofH + 4, 8);
        }
        gfx.lineStyle(2, 0x241309, 1);
        gfx.strokeRoundedRect(2, 6, pw - 4, roofH + 4, 6);

        // Chimney ornament
        if (b.ornaments.includes('chimney')) {
            gfx.fillStyle(0x6e473b, 1);
            gfx.fillRect(pw - 24, 0, 14, 22);
            gfx.lineStyle(2, 0x241309, 1);
            gfx.strokeRect(pw - 24, 0, 14, 22);
        }

        // Front Door at `door_x`
        const dx = Math.max(1, Math.min(b.width - 2, b.door_x)) * this.tileSize;
        gfx.fillStyle(0x5c3317, 1);
        gfx.fillRoundedRect(dx + 4, wallY + wallH - 28, 24, 28, 3);
        gfx.lineStyle(2, 0x241309, 1);
        gfx.strokeRoundedRect(dx + 4, wallY + wallH - 28, 24, 28, 3);
        gfx.fillStyle(0xffd35c, 1);
        gfx.fillCircle(dx + 22, wallY + wallH - 14, 2.5); // brass doorknob

        // Warm lit windows
        const winPositions = b.windows.length > 0 ? b.windows : [[1, 2], [Math.max(1, b.width - 2), 2]];
        for (const [wx] of winPositions) {
            const wpx = Math.max(0, Math.min(b.width - 1, wx)) * this.tileSize + 6;
            if (Math.abs(wpx - (dx + 4)) < 22) continue;
            gfx.fillStyle(0xffe699, 0.95);
            gfx.fillRect(wpx, wallY + 8, 18, 16);
            gfx.lineStyle(2, 0x3b2313, 1);
            gfx.strokeRect(wpx, wallY + 8, 18, 16);
            gfx.lineBetween(wpx + 9, wallY + 8, wpx + 9, wallY + 24);
            gfx.lineBetween(wpx, wallY + 16, wpx + 18, wallY + 16);
            if (b.ornaments.includes('flower_box')) {
                gfx.fillStyle(0x6b3e1f, 1);
                gfx.fillRect(wpx - 1, wallY + 24, 20, 5);
                gfx.fillStyle(0xf472b6, 1);
                gfx.fillCircle(wpx + 4, wallY + 23, 2.5);
                gfx.fillStyle(0xfde047, 1);
                gfx.fillCircle(wpx + 13, wallY + 23, 2.5);
            }
        }

        // Warm lantern ornament next to door
        if (b.ornaments.includes('lantern')) {
            gfx.fillStyle(0xffd35c, 0.95);
            gfx.fillCircle(dx - 2, wallY + wallH - 22, 4);
        }

        rt.draw(gfx, 0, 0);
        rt.saveTexture(key);
        gfx.destroy();
        rt.destroy();
        return key;
    }

    /** Renders or updates all placed buildings cleanly on the overworld. */
    syncBuildings(buildings: PlacedBuilding[]) {
        const keepIds = new Set<string>();
        for (const b of buildings) {
            keepIds.add(b.building_id);
            this.dataMap.set(b.building_id, b);
            this.renderSingle(b);
        }
        for (const [id, cont] of this.rendered.entries()) {
            if (!keepIds.has(id)) {
                cont.destroy(true);
                this.rendered.delete(id);
                this.dataMap.delete(id);
            }
        }
    }

    renderSingle(b: PlacedBuilding, popAnimate = false) {
        const prev = this.rendered.get(b.building_id);
        if (prev) prev.destroy(true);

        const px = b.x * this.tileSize;
        const py = b.y * this.tileSize;
        const pw = b.width * this.tileSize;
        const ph = b.height * this.tileSize;
        const container = this.scene.add.container(px, py);
        container.setDepth(DepthManager.getEntityDepth(b.y + b.height - 1));

        if (b.phase === 0) {
            // Phase 0: Stakes & Yellow Construction Rope
            const g = this.scene.add.graphics();
            g.lineStyle(2, 0xfacc15, 0.9);
            g.strokeRect(4, 4, pw - 8, ph - 8);
            g.fillStyle(0x7c4a24, 1);
            for (const [sx, sy] of [[2, 2], [pw - 8, 2], [2, ph - 8], [pw - 8, ph - 8]]) {
                g.fillRect(sx, sy, 6, 10);
            }
            const lbl = this.scene.add.text(pw / 2, ph / 2, `🚧 Patok Proyek\n(${b.days_remaining} hari)`, {
                fontSize: '8px', fontFamily: '"Pixelify Sans", monospace', color: '#fef08a', stroke: '#1c1008', strokeThickness: 2, align: 'center',
            }).setOrigin(0.5);
            container.add([g, lbl]);
        } else if (b.phase === 1) {
            // Phase 1: 9-Slice Scaffolding & Blue Tarp + Builder NPC working!
            const g = this.scene.add.graphics();
            g.fillStyle(0x2563eb, 0.55);
            g.fillRoundedRect(4, 8, pw - 8, ph - 12, 4);
            g.lineStyle(3, 0xb47b43, 1);
            g.strokeRect(2, 4, pw - 4, ph - 8);
            for (let xx = 16; xx < pw - 8; xx += 24) g.lineBetween(xx, 4, xx, ph - 4);
            for (let yy = 16; yy < ph - 8; yy += 20) g.lineBetween(2, yy, pw - 2, yy);
            const lbl = this.scene.add.text(pw / 2, -6, `👷 Tukang Bekerja (${b.days_remaining} hari lagi)`, {
                fontSize: '8px', fontFamily: '"Pixelify Sans", monospace', color: '#fde047', stroke: '#1c1008', strokeThickness: 2,
            }).setOrigin(0.5, 1);
            container.add([g, lbl]);
            if (this.scene.textures.exists('npc_bram')) {
                const worker = this.scene.add.sprite(pw / 2, ph - 4, 'npc_bram', 0).setOrigin(0.5, 1);
                this.scene.tweens.add({ targets: worker, y: ph - 8, duration: 320, yoyo: true, repeat: -1 });
                container.add(worker);
            }
        } else {
            // Phase 2: Completed Layered Composite Baked Building!
            const texKey = this.ensureBakedTexture(b);
            const img = this.scene.add.image(pw / 2, ph, texKey).setOrigin(0.5, 1);
            const tag = b.is_habitable ? `🏡 ${b.name} ✅` : `🏠 ${b.name}`;
            const lbl = this.scene.add.text(pw / 2, -8, tag, {
                fontSize: '8px', fontFamily: '"Pixelify Sans", monospace', color: b.is_habitable ? '#86efac' : '#ffe39b', stroke: '#1c1008', strokeThickness: 2,
            }).setOrigin(0.5, 1);
            container.add([img, lbl]);

            if (popAnimate) {
                img.setScale(1.18, 0.72);
                this.scene.tweens.add({
                    targets: img,
                    scaleX: 1,
                    scaleY: 1,
                    duration: 380,
                    ease: 'Back.easeOut',
                });
            }
        }

        this.rendered.set(b.building_id, container);
        this.dataMap.set(b.building_id, b);
    }

    /** 3.5-second DIY Construction Animation: dust clouds, wood chips, hammer SFX, & squash-and-stretch pop! */
    playDiyBuildAnimation(b: PlacedBuilding, onComplete: () => void) {
        const cx = (b.x + b.width / 2) * this.tileSize;
        const cy = (b.y + b.height / 2) * this.tileSize;

        // Show temporary construction site outline during DIY build
        this.renderSingle({ ...b, phase: 1, days_remaining: 0 });

        let step = 0;
        const timer = this.scene.time.addEvent({
            delay: 420,
            repeat: 6,
            callback: () => {
                step++;
                SoundFX.playAction('hammer');
                this.scene.cameras.main.shake(90, 0.0025);
                // Cartoon dust clouds & wood chips!
                for (let i = 0; i < 6; i++) {
                    const rx = cx + Phaser.Math.Between(-b.width * 12, b.width * 12);
                    const ry = cy + Phaser.Math.Between(-b.height * 10, b.height * 10);
                    const puff = this.scene.add.circle(rx, ry, Phaser.Math.Between(5, 11), i % 2 === 0 ? 0xfef3c7 : 0xc8884e, 0.85).setDepth(9200);
                    this.scene.tweens.add({
                        targets: puff,
                        y: ry - Phaser.Math.Between(12, 26),
                        scale: 1.6,
                        alpha: 0,
                        duration: 420,
                        onComplete: () => puff.destroy(),
                    });
                }
                if (step >= 7) {
                    timer.remove(false);
                    SoundFX.playAction('complete');
                    this.renderSingle(b, true);
                    onComplete();
                }
            },
        });
    }

    /** Checks if player is standing at the front door of any completed custom building! */
    findAdjacentBuildingDoor(px: number, py: number, tx: number, ty: number): PlacedBuilding | undefined {
        for (const b of this.dataMap.values()) {
            if (b.phase < 2) continue;
            const doorX = b.x + Math.max(1, Math.min(b.width - 2, b.door_x));
            const doorY = b.y + b.height - 1;
            const nearDoor =
                (Math.abs(px - doorX) <= 1 && Math.abs(py - (doorY + 1)) <= 1) ||
                (Math.abs(tx - doorX) <= 1 && Math.abs(ty - doorY) <= 1);
            if (nearDoor) return b;
        }
        return undefined;
    }

    clearAll() {
        for (const c of this.rendered.values()) c.destroy(true);
        this.rendered.clear();
        this.dataMap.clear();
    }
}
