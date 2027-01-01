import * as Phaser from 'phaser';
import { getSelectedSkinId } from '../ui/SkinMenuUI';
import { NpcState, PlacedBuilding, TauriBridge } from '../utils/TauriBridge';
import { SoundFX } from '../utils/SoundFX';
import { MobileControls } from '../ui/MobileControls';
import { isMobileDevice } from '../utils/Platform';

/**
 * InteriorScene — Stardew Valley / Terraria TARDIS Interior Scene!
 * - Village cottages open a cozy pre-furnished 10x8 room.
 * - Custom Blueprint buildings open a 2x EXPANDED TARDIS empty room (e.g. 6x5 -> 12x10!)
 *   where players can freely place furniture (Bed, Lamp, Table, Fireplace, Bookshelf)
 *   to satisfy Terraria-style Habitability (Kasur + Lampu + Meja) and attract new settlers!
 */
interface IndoorNpcActor {
    data: NpcState;
    sprite: Phaser.GameObjects.Sprite;
    label: Phaser.GameObjects.Text;
    gx: number;
    gy: number;
    moveTimer: number;
    isMoving: boolean;
    bubble?: Phaser.GameObjects.Container;
    bubbleTimer?: Phaser.Time.TimerEvent;
}

export class InteriorScene extends Phaser.Scene {
    private playerSprite!: Phaser.GameObjects.Sprite;
    private skinKey: string = 'skin_farmer';
    private houseName: string = 'Rumah Warga';
    private customBuilding: PlacedBuilding | null = null;
    private indoorNpcs: NpcState[] = [];
    private indoorActors: IndoorNpcActor[] = [];
    private babies: NpcState[] = [];
    private babySpriteObj: Phaser.GameObjects.Image | null = null;
    private babyLabelObj: Phaser.GameObjects.Text | null = null;
    private carryingBaby: boolean = false;

    private readonly TILE = 32;
    private roomW = 10;
    private roomH = 8;

    private gridX = 5;
    private gridY = 6;
    private moveCooldown = 0;
    private isMoving = false;
    private moveKeys!: Record<string, Phaser.Input.Keyboard.Key>;
    private interactKey!: Phaser.Input.Keyboard.Key;

    private furnitureSprites: Phaser.GameObjects.GameObject[] = [];
    private hintBox!: HTMLDivElement;
    private decorBar: HTMLDivElement | null = null;
    private indoorMenuEl: HTMLDivElement | null = null;
    private toastBox!: HTMLDivElement;
    private toastTimer: number | null = null;
    private isExiting = false;

    constructor() {
        super({ key: 'InteriorScene' });
    }

    init(data: { houseName?: string; building?: PlacedBuilding; indoorNpcs?: NpcState[]; babies?: NpcState[] }) {
        this.customBuilding = data?.building || null;
        this.indoorNpcs = data?.indoorNpcs || [];
        this.babies = data?.babies || [];
        this.babySpriteObj = null;
        this.babyLabelObj = null;
        this.carryingBaby = this.babies.length > 0 && this.babies[0].in_crib === false;
        this.houseName = data?.building?.name || data?.houseName || 'Rumah Warga';
        this.roomW = this.customBuilding ? Math.max(8, Math.min(20, this.customBuilding.interior_w)) : 10;
        this.roomH = this.customBuilding ? Math.max(8, Math.min(16, this.customBuilding.interior_h)) : 8;
        this.gridX = Math.floor(this.roomW / 2);
        this.gridY = this.roomH - 2;
        this.isMoving = false;
        this.isExiting = false;
    }

    create() {
        this.cameras.main.setBackgroundColor('#08080c');
        this.cameras.main.fadeIn(220, 0, 0, 0);

        const chosen = getSelectedSkinId();
        this.skinKey = this.textures.exists(chosen) ? chosen : 'player_sprite';

        const roomPxW = this.roomW * this.TILE;
        const roomPxH = this.roomH * this.TILE;
        const ox = -roomPxW / 2;
        const oy = -roomPxH / 2;

        // 1. Cozy Wooden Floor + Top Timber Wall
        for (let y = 0; y < this.roomH; y++) {
            for (let x = 0; x < this.roomW; x++) {
                const px = ox + x * this.TILE;
                const py = oy + y * this.TILE;
                const key = y === 0 ? 'terrain_wall' : 'terrain_floor';
                this.add.image(px, py, key).setOrigin(0, 0).setDepth(-100);
            }
        }

        const border = this.add.graphics();
        border.lineStyle(4, 0x2b180c, 1);
        border.strokeRect(ox - 2, oy - 2, roomPxW + 4, roomPxH + 4);
        border.setDepth(500);

        // Welcome exit mat at bottom center
        const exitX = Math.floor(this.roomW / 2);
        const exitMat = this.add.rectangle(
            ox + exitX * this.TILE + 16,
            oy + (this.roomH - 1) * this.TILE + 22,
            30,
            14,
            0xd49a52
        );
        exitMat.setStrokeStyle(2, 0x4b2d18);
        exitMat.setDepth(-40);

        // 2. Render Furniture (pre-furnished for village cottages, OR player-decorated for custom TARDIS buildings!)
        if (!this.customBuilding) {
            const rug = this.add.rectangle(ox + 5 * this.TILE, oy + 4.3 * this.TILE, 96, 56, 0x9c3238, 0.9);
            rug.setStrokeStyle(3, 0xe8c468).setDepth(-50);
            this.add.image(ox + 1.5 * this.TILE, oy + 2.4 * this.TILE, 'interior_bed').setOrigin(0.5, 1).setDepth(20);
            this.add.image(ox + 5 * this.TILE, oy + 1.8 * this.TILE, 'interior_fireplace').setOrigin(0.5, 1).setDepth(20);
            this.add.image(ox + 8.3 * this.TILE, oy + 1.8 * this.TILE, 'interior_bookshelf').setOrigin(0.5, 1).setDepth(20);
            this.add.image(ox + 7.5 * this.TILE, oy + 4.8 * this.TILE, 'interior_table').setOrigin(0.5, 1).setDepth(40);
        } else {
            this.renderCustomFurniture();
        }

        // 2.2. Automatic Wooden Baby Crib when the player has a newborn baby!
        if (this.babies.length > 0) {
            const baby = this.babies[0];
            const cribX = ox + 2.8 * this.TILE;
            const cribY = oy + 2.4 * this.TILE;
            const cribImg = this.add.image(cribX, cribY, 'interior_crib').setOrigin(0.5, 1).setDepth(22);
            cribImg.setInteractive({ useHandCursor: true });
            cribImg.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
                ptr.event.stopPropagation();
                this.toggleCarryBaby();
            });

            this.babySpriteObj = this.add.image(cribX, cribY - 18, 'baby_sprite').setOrigin(0.5, 0.5).setScale(0.75).setDepth(26);
            this.babyLabelObj = this.add.text(cribX, cribY - 38, `👶 ${baby.name}`, {
                fontSize: '12px',
                fontFamily: '"Pixelify Sans", monospace',
                color: '#fde68a',
                stroke: '#1c1008',
                strokeThickness: 3,
                resolution: 4,
            }).setOrigin(0.5, 1).setScale(0.54).setDepth(65);
        }

        // 2.5. Render live, wandering & interactive NPCs who are currently at home inside this house!
        this.indoorActors = [];
        this.indoorNpcs.forEach((npc, idx) => {
            const spKey = this.textures.exists(npc.sprite_key) ? npc.sprite_key : 'npc_maya';
            const ngx = Math.min(this.roomW - 2, 3 + idx * 2);
            const ngy = 3;
            const nx = ox + ngx * this.TILE + 16;
            const ny = oy + ngy * this.TILE + 28;
            const sp = this.add.sprite(nx, ny, spKey, 0).setOrigin(0.5, 0.92).setDepth(ngy * 10);
            sp.setInteractive({ useHandCursor: true });
            const tag = npc.spouse_id === 'player' ? `♥ ${npc.name} (Pasanganmu)` : `${npc.name} (Di Rumah)`;
            const lbl = this.add.text(nx, ny - 44, tag, {
                fontSize: '13px',
                fontFamily: '"Pixelify Sans", monospace',
                color: npc.spouse_id === 'player' ? '#f9a8d4' : '#ffe39b',
                stroke: '#1c1008',
                strokeThickness: 3,
                resolution: 4,
            }).setOrigin(0.5, 1).setScale(0.56).setDepth(ngy * 10 + 5);

            const actor: IndoorNpcActor = {
                data: npc,
                sprite: sp,
                label: lbl,
                gx: ngx,
                gy: ngy,
                moveTimer: 1600 + idx * 900,
                isMoving: false,
            };
            sp.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
                ptr.event.stopPropagation();
                this.openIndoorNpcMenu(actor);
            });
            this.indoorActors.push(actor);
        });

        this.add.text(0, oy - 16, `🏠 ${this.houseName} (${this.roomW}×${this.roomH})`, {
            fontSize: '11px',
            fontFamily: '"Pixelify Sans", monospace',
            color: '#ffe39b',
            stroke: '#000000',
            strokeThickness: 2,
        }).setOrigin(0.5, 1).setDepth(600);

        // 3. Player inside the room
        this.playerSprite = this.add.sprite(
            ox + this.gridX * this.TILE + 16,
            oy + this.gridY * this.TILE + 32,
            this.skinKey,
            12
        ).setOrigin(0.5, 0.92).setDepth(this.gridY * 10);

        const applyInteriorZoom = (w: number, h: number) => {
            const baseZoom = isMobileDevice() ? 1.5 : this.roomW > 12 ? 2.0 : 2.5;
            const fitH = (h - 44) / (roomPxH + 28);
            const fitW = (w - 44) / (roomPxW + 28);
            this.cameras.main.setZoom(Math.max(0.85, Math.min(baseZoom, fitH, fitW)));
            this.cameras.main.centerOn(0, 0);
        };
        applyInteriorZoom(this.cameras.main.width, this.cameras.main.height);
        this.cameras.main.roundPixels = true;

        const onResize = (gs: Phaser.Structs.Size) => applyInteriorZoom(gs.width, gs.height);
        this.scale.on('resize', onResize);

        this.createDomHints();
        if (isMobileDevice() && this.hintBox) {
            this.hintBox.style.display = 'none';
        }
        if (this.customBuilding) {
            this.createDecorBar();
        }

        // Keep Mobile Controls active inside houses (walk, interact, and exit cleanly!)
        const bindInteriorMobile = () => {
            MobileControls.setContext('interior', {
                onPrimaryAction: () => this.handleInteract(),
                onSecondaryAction: () => this.exitToOverworld(),
                onPause: () => {
                    if (this.indoorMenuEl) this.closeIndoorNpcMenu();
                    else this.exitToOverworld();
                },
            });
        };
        bindInteriorMobile();

        exitMat.setInteractive({ useHandCursor: true });
        exitMat.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
            ptr.event.stopPropagation();
            this.exitToOverworld();
        });

        this.input.mouse?.disableContextMenu();
        this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
            if (pointer.rightButtonDown()) this.handleInteract();
        });

        if (this.input.keyboard) {
            const kc = Phaser.Input.Keyboard.KeyCodes;
            this.moveKeys = {
                w: this.input.keyboard.addKey(kc.W),
                s: this.input.keyboard.addKey(kc.S),
                a: this.input.keyboard.addKey(kc.A),
                d: this.input.keyboard.addKey(kc.D),
                up: this.input.keyboard.addKey(kc.UP),
                down: this.input.keyboard.addKey(kc.DOWN),
                left: this.input.keyboard.addKey(kc.LEFT),
                right: this.input.keyboard.addKey(kc.RIGHT),
            };
            this.interactKey = this.input.keyboard.addKey(kc.F);
            this.input.keyboard.on('keydown-E', () => this.handleInteract());
            this.input.keyboard.on('keydown-P', () => this.handleInteract());
            this.input.keyboard.on('keydown-ESC', () => {
                if (this.indoorMenuEl) {
                    this.closeIndoorNpcMenu();
                } else {
                    this.exitToOverworld();
                }
            });
        }

        this.events.on(Phaser.Scenes.Events.RESUME, () => {
            this.isMoving = false;
            this.moveCooldown = 0;
            this.closeIndoorNpcMenu();
            this.input.keyboard?.resetKeys();
            if (document.activeElement instanceof HTMLElement) {
                document.activeElement.blur();
            }
        });

        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.scale.off('resize', onResize);
            if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
            this.closeIndoorNpcMenu();
            this.hintBox?.remove();
            this.decorBar?.remove();
            this.toastBox?.remove();
        });

        this.updateContextHint();
    }

    private renderCustomFurniture() {
        for (const s of this.furnitureSprites) s.destroy();
        this.furnitureSprites = [];
        if (!this.customBuilding) return;

        const ox = -(this.roomW * this.TILE) / 2;
        const oy = -(this.roomH * this.TILE) / 2;
        const texMap: Record<string, string> = {
            bed: 'interior_bed',
            fireplace: 'interior_fireplace',
            bookshelf: 'interior_bookshelf',
            table: 'interior_table',
            lamp: 'prop_lamp',
            chair: 'prop_fence',
        };

        for (const f of this.customBuilding.interior_furniture) {
            const key = texMap[f.kind] || 'interior_table';
            const img = this.add
                .image(ox + f.x * this.TILE + 16, oy + f.y * this.TILE + 28, key)
                .setOrigin(0.5, 1)
                .setDepth(f.y * 10 - 2);
            this.furnitureSprites.push(img);
        }
    }

    private createDecorBar() {
        this.decorBar = document.createElement('div');
        this.decorBar.style.cssText = `
            position:fixed; top:16px; left:50%; transform:translateX(-50%); z-index:720;
            background:linear-gradient(180deg,#5c3a21 0%,#442916 100%);
            border:3px solid #ffd35c; border-radius:8px; padding:8px 14px;
            font-family:"Pixelify Sans",monospace; color:#fff6e5;
            display:flex; align-items:center; gap:8px; flex-wrap:wrap;
        `;
        document.body.appendChild(this.decorBar);
        this.refreshDecorBar();
    }

    private refreshDecorBar() {
        if (!this.decorBar || !this.customBuilding) return;
        const hab = this.customBuilding.is_habitable;
        const statusHtml = hab
            ? `<span style="color:#86efac;font-weight:700;">✅ LAYAK HUNI (Warga Pindah!)</span>`
            : `<span style="color:#fde047;">🏡 Pasang Kasur + Lampu + Meja agar Layak Huni</span>`;

        this.decorBar.innerHTML = `<div style="font-size:13px;margin-right:6px;">${statusHtml}</div>`;
        const items: Array<{ kind: string; label: string }> = [
            { kind: 'bed', label: '🛏️ Kasur' },
            { kind: 'lamp', label: '🕯️ Lampu' },
            { kind: 'table', label: '🪑 Meja' },
            { kind: 'fireplace', label: '🔥 Perapian' },
            { kind: 'bookshelf', label: '📚 Rak Buku' },
        ];
        for (const it of items) {
            const btn = document.createElement('button');
            btn.textContent = it.label;
            btn.style.cssText = `
                background:#764c29; border:2px solid #2b180c; color:#fff6e5;
                font-family:"Pixelify Sans",monospace; font-size:12px; font-weight:700;
                padding:4px 9px; border-radius:5px; cursor:pointer;
            `;
            btn.addEventListener('click', async () => {
                if (!this.customBuilding) return;
                const px = Math.max(1, Math.min(this.roomW - 2, this.gridX));
                const py = Math.max(1, Math.min(this.roomH - 2, this.gridY - 1));
                const res = await TauriBridge.placeInteriorFurniture(this.customBuilding.building_id, it.kind, px, py);
                if (res.success && res.building) {
                    SoundFX.playAction('place');
                    this.customBuilding = res.building;
                    this.renderCustomFurniture();
                    this.refreshDecorBar();
                    this.showToast(res.message, 4200);
                }
            });
            this.decorBar.appendChild(btn);
        }
    }

    private createDomHints() {
        this.hintBox = document.createElement('div');
        this.hintBox.style.cssText = `
            position:fixed; bottom:18px; right:18px; z-index:700;
            background:linear-gradient(180deg,#5c3a21 0%,#442916 100%);
            border:3px solid #2b180c; box-shadow:inset 0 0 0 2px #8c5a34,0 4px 12px rgba(0,0,0,0.55);
            border-radius:6px; padding:8px 12px; font-family:"Pixelify Sans",monospace;
            color:#fff6e5; font-size:13px; pointer-events:none;
        `;
        document.body.appendChild(this.hintBox);

        this.toastBox = document.createElement('div');
        this.toastBox.style.cssText = `
            position:fixed; bottom:90px; left:50%; transform:translateX(-50%); z-index:700;
            background:linear-gradient(180deg,#5c3a21 0%,#442916 100%);
            border:3px solid #2b180c; border-radius:6px; padding:8px 16px;
            font-family:"Pixelify Sans",monospace; color:#ffe6a8; font-size:14px;
            opacity:0; transition:opacity 0.2s ease; pointer-events:none;
        `;
        document.body.appendChild(this.toastBox);
    }

    private showToast(msg: string, ms = 3200) {
        this.toastBox.textContent = msg;
        this.toastBox.style.opacity = '1';
        if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
        this.toastTimer = window.setTimeout(() => {
            this.toastBox.style.opacity = '0';
        }, ms);
    }

    private isBlocked(gx: number, gy: number): boolean {
        if (gx < 1 || gx >= this.roomW - 1 || gy < 1 || gy >= this.roomH) return true;
        if (!this.customBuilding) {
            if (gx === 1 && (gy === 1 || gy === 2)) return true;
            if ((gx === 4 || gx === 5) && gy === 1) return true;
            if (gx === 8 && gy === 1) return true;
            if ((gx === 7 || gx === 8) && gy === 4) return true;
        }
        return false;
    }

    private findNearbyIndoorActor(): IndoorNpcActor | undefined {
        return this.indoorActors.find(
            (a) => Math.abs(this.gridX - a.gx) <= 2 && Math.abs(this.gridY - a.gy) <= 2
        );
    }

    private closeIndoorNpcMenu() {
        if (this.indoorMenuEl) {
            this.indoorMenuEl.remove();
            this.indoorMenuEl = null;
        }
    }

    private launchIndoorRomance(kind: 'hug' | 'kiss' | 'woohoo' | 'romantic_dinner', npc: NpcState) {
        this.closeIndoorNpcMenu();
        this.cameras.main.fadeOut(180, 0, 0, 0);
        this.time.delayedCall(190, () => {
            this.scene.pause();
            this.scene.launch('RomanceScene', {
                kind,
                partnerName: npc.name,
                partnerSprite: npc.sprite_key || 'npc_maya',
                returnScene: 'InteriorScene',
            });
            this.cameras.main.resetFX();
        });
    }

    /** Displays a crisp Stardew-style speech bubble directly above an indoor NPC's head! */
    private showIndoorSpeechBubble(actor: IndoorNpcActor, rawMessage: string, durationMs: number = 4200) {
        if (actor.bubbleTimer) {
            actor.bubbleTimer.remove(false);
            actor.bubbleTimer = undefined;
        }
        if (actor.bubble) {
            actor.bubble.destroy();
            actor.bubble = undefined;
        }

        const cleanText = rawMessage.replace(/^[^:]+:\s*/, '').replace(/^"(.*)"$/, '$1');
        const padX = 7;
        const padY = 5;
        const textObj = this.add.text(0, 0, cleanText, {
            fontSize: '14px',
            fontFamily: '"Pixelify Sans", monospace',
            color: '#2b180c',
            align: 'center',
            wordWrap: { width: 210, useAdvancedWrap: true },
            resolution: 4,
        }).setOrigin(0.5, 1).setScale(0.55);

        const bw = Math.max(44, textObj.displayWidth + padX * 2);
        const bh = textObj.displayHeight + padY * 2;
        const tailH = 5;

        const gfx = this.add.graphics();
        gfx.fillStyle(0xfff8e7, 0.96);
        gfx.lineStyle(1.5, 0x3b2313, 1);
        gfx.fillRoundedRect(-bw / 2, -bh - tailH, bw, bh, 4);
        gfx.strokeRoundedRect(-bw / 2, -bh - tailH, bw, bh, 4);

        gfx.fillStyle(0xfff8e7, 0.96);
        gfx.fillTriangle(-4, -tailH - 1, 4, -tailH - 1, 0, 0);
        gfx.lineStyle(1.5, 0x3b2313, 1);
        gfx.beginPath();
        gfx.moveTo(-4, -tailH);
        gfx.lineTo(0, 0);
        gfx.lineTo(4, -tailH);
        gfx.strokePath();

        textObj.setPosition(0, -tailH - padY);

        const bubble = this.add.container(actor.sprite.x, actor.sprite.y - 54, [gfx, textObj]);
        bubble.setDepth(9500);
        bubble.setScale(0.7);
        bubble.setAlpha(0);
        actor.bubble = bubble;

        this.tweens.add({
            targets: bubble,
            scale: 1,
            alpha: 1,
            duration: 140,
            ease: 'Back.easeOut',
        });

        actor.bubbleTimer = this.time.delayedCall(durationMs, () => {
            if (!actor.bubble) return;
            const targetBubble = actor.bubble;
            this.tweens.add({
                targets: targetBubble,
                alpha: 0,
                duration: 200,
                onComplete: () => {
                    targetBubble.destroy();
                    if (actor.bubble === targetBubble) actor.bubble = undefined;
                },
            });
        });
    }

    private openIndoorNpcMenu(actor: IndoorNpcActor) {
        this.closeIndoorNpcMenu();
        const npc = actor.data;
        const cam = this.cameras.main;
        const sx = Math.max(20, Math.min(window.innerWidth - 260, (actor.sprite.x - cam.worldView.x) * cam.zoom + 24));
        const sy = Math.max(20, Math.min(window.innerHeight - 320, (actor.sprite.y - cam.worldView.y) * cam.zoom - 60));

        const menu = document.createElement('div');
        menu.style.cssText = `
            position:fixed; left:${sx}px; top:${sy}px; z-index:760; min-width:220px;
            background:linear-gradient(180deg,#5c3a21 0%,#3c2313 100%);
            border:3px solid #ffd35c; border-radius:8px; padding:10px;
            box-shadow:0 8px 24px rgba(0,0,0,0.65); font-family:"Pixelify Sans",monospace;
            color:#fff6e5; display:flex; flex-direction:column; gap:6px;
        `;

        const hearts = Math.min(10, Math.floor((npc.relationship_points || 0) / 100));
        const header = document.createElement('div');
        header.style.cssText = 'display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #8c5a34;padding-bottom:5px;margin-bottom:2px;font-size:14px;font-weight:700;';
        header.innerHTML = `<span>${npc.name} <small style="color:#ff85b3;">(${hearts}♥)</small></span><span style="font-size:11px;color:#fde68a;">${npc.relationship_status}</span>`;
        menu.appendChild(header);

        const addBtn = (label: string, bg: string, onClick: () => void) => {
            const b = document.createElement('button');
            b.textContent = label;
            b.style.cssText = `
                background:${bg}; border:2px solid #2b180c; color:#fff6e5;
                font-family:"Pixelify Sans",monospace; font-size:13px; font-weight:700;
                padding:6px 10px; border-radius:5px; cursor:pointer; text-align:left;
            `;
            b.addEventListener('click', () => {
                this.closeIndoorNpcMenu();
                onClick();
            });
            menu.appendChild(b);
        };

        const isPartner = npc.relationship_status === 'Pacar' || npc.relationship_status === 'Pasangan';
        const showIndoorTopics = () => {
            menu.innerHTML = '';
            const tHead = document.createElement('div');
            tHead.style.cssText = header.style.cssText;
            tHead.innerHTML = `<span>💬 Topik — ${npc.name}</span>`;
            menu.appendChild(tHead);

            const addTopic = (label: string, topic: string, bg: string) => {
                addBtn(label, bg, async () => {
                    const res = await TauriBridge.talkWithTopic(npc.entity_id, topic);
                    if (res.success) SoundFX.playAction('till');
                    this.showIndoorSpeechBubble(actor, res.message, 4600);
                });
            };
            addTopic('☀️ Tanya Kabar & Aktivitas', 'kabar', '#764c29');
            addTopic('😄 Bercanda', 'bercanda', '#764c29');
            addTopic('✨ Puji & Apresiasi', 'puji', '#2f7a38');
            addTopic('🗞️ Kabar Desa & Pasar', 'gosip', '#764c29');
            if (isPartner) {
                addTopic('💞 Curhat Mendalam (Deep Talk)', 'deeptalk', '#be185d');
                addTopic('🌹 Rayu Romantis (Flirt)', 'flirt', '#9d174d');
                addTopic('🤝 Masa Depan / Minta Maaf', 'repair', '#15803d');
            }
            const backBtn = document.createElement('button');
            backBtn.textContent = '← Kembali';
            backBtn.style.cssText = 'background:#475569;border:2px solid #2b180c;color:#fff6e5;font-family:"Pixelify Sans",monospace;font-size:12px;font-weight:700;padding:5px 10px;border-radius:5px;cursor:pointer;text-align:left;';
            backBtn.addEventListener('click', () => this.openIndoorNpcMenu(actor));
            menu.appendChild(backBtn);
        };

        const talkBtn = document.createElement('button');
        talkBtn.textContent = '💬 Ngobrol (Pilih Topik) ▸';
        talkBtn.style.cssText = 'background:#764c29;border:2px solid #2b180c;color:#fff6e5;font-family:"Pixelify Sans",monospace;font-size:13px;font-weight:700;padding:6px 10px;border-radius:5px;cursor:pointer;text-align:left;';
        talkBtn.addEventListener('click', showIndoorTopics);
        menu.appendChild(talkBtn);

        addBtn('🤗 Peluk', '#6d4c41', async () => {
            const res = await TauriBridge.hugNpc(npc.entity_id);
            this.showIndoorSpeechBubble(actor, res.success ? 'Mmm~ pelukanmu selalu bikin hangat, sayang 🤗♥' : res.message, 3800);
            if (res.success) this.launchIndoorRomance('hug', npc);
        });

        if (npc.relationship_status === 'Pacar' || npc.relationship_status === 'Pasangan') {
            addBtn('💋 Cium', '#be185d', async () => {
                const res = await TauriBridge.kissNpc(npc.entity_id);
                this.showIndoorSpeechBubble(actor, res.success ? 'Muah~ ♥ Aku sayang banget sama kamu 💋' : res.message, 3800);
                if (res.success) this.launchIndoorRomance('kiss', npc);
            });
            if (!npc.polygamy_consent) {
                addBtn('💬 Diskusikan Poligami', '#475569', async () => {
                    const res = await TauriBridge.discussPolygamy(npc.entity_id);
                    if (res.success) {
                        SoundFX.playAction('gift');
                        npc.polygamy_consent = true;
                    }
                    this.showIndoorSpeechBubble(actor, res.message, 5200);
                });
            }
        }

        if (npc.spouse_id === 'player') {
            addBtn('🍵 Dirawat & Sup Hangat (Sembuh/HP 100%)', '#15803d', async () => {
                const res = await TauriBridge.spouseCareAtHome();
                if (res.success) SoundFX.playAction('eat');
                this.showIndoorSpeechBubble(actor, res.message, 4600);
            });
            addBtn('🔥 Bercinta / Seks (18+)', '#881337', async () => {
                const res = await TauriBridge.intimateWithSpouse(npc.entity_id, 'woohoo');
                this.showIndoorSpeechBubble(actor, res.message, 4200);
                if (res.success) this.launchIndoorRomance('woohoo', npc);
            });
            addBtn('🕯️ Kencan Lilin', '#9d174d', async () => {
                const res = await TauriBridge.intimateWithSpouse(npc.entity_id, 'romantic_dinner');
                this.showIndoorSpeechBubble(actor, res.message, 4200);
                if (res.success) this.launchIndoorRomance('romantic_dinner', npc);
            });
        }

        addBtn('🤝 Gandeng Jalan Keluar', '#2f7a38', async () => {
            const res = await TauriBridge.toggleFollowPlayer(npc.entity_id);
            if (res.success) SoundFX.playAction('gift');
            this.showIndoorSpeechBubble(actor, res.message, 3400);
        });

        addBtn('✖ Tutup', '#442916', () => {});

        document.body.appendChild(menu);
        this.indoorMenuEl = menu;
    }

    private updateIndoorNpcs(delta: number) {
        if (this.indoorMenuEl) return;
        const ox = -(this.roomW * this.TILE) / 2;
        const oy = -(this.roomH * this.TILE) / 2;

        for (const actor of this.indoorActors) {
            if (actor.isMoving) continue;

            // Face player politely when nearby
            const dist = Math.abs(this.gridX - actor.gx) + Math.abs(this.gridY - actor.gy);
            if (dist <= 2) {
                const dx = this.gridX - actor.gx;
                const dy = this.gridY - actor.gy;
                const frame = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 8 : 4) : dy > 0 ? 0 : 12;
                actor.sprite.setFrame(frame);
                continue;
            }

            actor.moveTimer -= delta;
            if (actor.moveTimer > 0) continue;
            actor.moveTimer = Phaser.Math.Between(2000, 4200);

            const dirs: Array<{ dx: number; dy: number; dir: string; idle: number }> = [
                { dx: 1, dy: 0, dir: 'east', idle: 8 },
                { dx: -1, dy: 0, dir: 'west', idle: 4 },
                { dx: 0, dy: 1, dir: 'south', idle: 0 },
                { dx: 0, dy: -1, dir: 'north', idle: 12 },
            ];
            const pick = dirs[Phaser.Math.Between(0, dirs.length - 1)];
            const nx = actor.gx + pick.dx;
            const ny = actor.gy + pick.dy;
            if (
                nx < 1 ||
                nx > this.roomW - 2 ||
                ny < 1 ||
                ny > this.roomH - 2 ||
                this.isBlocked(nx, ny) ||
                (nx === this.gridX && ny === this.gridY) ||
                this.indoorActors.some((other) => other !== actor && other.gx === nx && other.gy === ny)
            ) {
                continue;
            }

            actor.gx = nx;
            actor.gy = ny;
            actor.isMoving = true;
            const spKey = this.textures.exists(actor.data.sprite_key) ? actor.data.sprite_key : 'npc_maya';
            const animKey = `${spKey}_walk_${pick.dir}`;
            if (this.anims.exists(animKey)) {
                actor.sprite.play(animKey, true);
            }
            const tx = ox + nx * this.TILE + 16;
            const ty = oy + ny * this.TILE + 28;
            this.tweens.add({
                targets: actor.sprite,
                x: tx,
                y: ty,
                duration: 280,
                ease: 'Linear',
                onUpdate: () => {
                    actor.label.setPosition(actor.sprite.x, actor.sprite.y - 44);
                    if (actor.bubble) {
                        actor.bubble.setPosition(actor.sprite.x, actor.sprite.y - 54);
                    }
                },
                onComplete: () => {
                    actor.isMoving = false;
                    actor.sprite.stop();
                    actor.sprite.setFrame(pick.idle);
                    actor.sprite.setDepth(actor.gy * 10);
                    actor.label.setDepth(actor.gy * 10 + 5);
                },
            });
        }
    }

    private isNearBabyCrib(): boolean {
        return this.babies.length > 0 && this.gridX >= 2 && this.gridX <= 4 && this.gridY <= 3;
    }

    private async toggleCarryBaby() {
        if (this.babies.length === 0) return;
        const baby = this.babies[0];
        const nextInCrib = this.carryingBaby; // if carrying -> put back in crib (true); if in crib -> pick up (false)
        try {
            const res = await TauriBridge.toggleBabyCrib(baby.entity_id, nextInCrib);
            if (res.success) {
                SoundFX.playAction('gift');
                this.carryingBaby = !nextInCrib;
                baby.in_crib = nextInCrib;
                this.syncBabyPosition();
                this.showToast(res.message, 3800);
                this.updateContextHint();
            }
        } catch (err) {
            console.error(err);
        }
    }

    private syncBabyPosition() {
        if (!this.babySpriteObj || !this.babyLabelObj) return;
        const ox = -(this.roomW * this.TILE) / 2;
        const oy = -(this.roomH * this.TILE) / 2;
        if (this.carryingBaby && this.playerSprite) {
            this.babySpriteObj.setPosition(this.playerSprite.x + 8, this.playerSprite.y - 16);
            this.babySpriteObj.setDepth(this.playerSprite.depth + 3);
            this.babyLabelObj.setPosition(this.playerSprite.x + 8, this.playerSprite.y - 34);
            this.babyLabelObj.setDepth(this.playerSprite.depth + 4);
        } else {
            const cribX = ox + 2.8 * this.TILE;
            const cribY = oy + 2.4 * this.TILE;
            this.babySpriteObj.setPosition(cribX, cribY - 18);
            this.babySpriteObj.setDepth(26);
            this.babyLabelObj.setPosition(cribX, cribY - 38);
            this.babyLabelObj.setDepth(65);
        }
    }

    private updateContextHint() {
        const lines: string[] = [];
        const exitX = Math.floor(this.roomW / 2);
        const nearExit = Math.abs(this.gridX - exitX) <= 1 && this.gridY >= this.roomH - 2;
        const nearActor = this.findNearbyIndoorActor();

        if (this.isNearBabyCrib()) {
            const bName = this.babies[0].name;
            lines.push(
                this.carryingBaby
                    ? `🛏️ [Klik Kanan / P / F] Tidurkan ${bName} kembali di Boks Bayi`
                    : `🤱 [Klik Kanan / P / F] Gendong Bayi ${bName}`
            );
        } else if (this.carryingBaby && this.babies.length > 0) {
            lines.push(`🤱 Sedang menggendong ${this.babies[0].name} (Dekati Boks Bayi untuk menidurkan)`);
        }

        if (nearActor) {
            lines.push(`✨ [Klik Kanan / P / F] Menu Interaksi ${nearActor.data.name}`);
        }

        if (!this.customBuilding) {
            if (this.gridX <= 2 && this.gridY <= 3) lines.push('🛏️ [Klik Kanan / F] Tidur & Simpan Game (Auto-Save)');
            if (this.gridX >= 3 && this.gridX <= 6 && this.gridY <= 2) lines.push('🔥 [Klik Kanan / F] Hangatkan diri di Perapian');
            if (this.gridX >= 7 && this.gridY <= 2) lines.push('📚 [Klik Kanan / F] Baca Buku Resep Desa');
        } else {
            const hasBed = this.customBuilding.interior_furniture.some((f) => f.kind === 'bed');
            if (hasBed) lines.push('🛏️ [Klik Kanan / F] Tidur & Simpan Game (Auto-Save)');
            lines.push('🪑 Klik tombol perabot di atas untuk mendekorasi ruangan!');
        }
        if (nearExit) lines.push('🚪 [Jalan ke Keset / ESC] Keluar ke Dunia Luar');
        if (lines.length === 0) lines.push('🏠 [WASD] Jalan • [ESC] Keluar');

        this.hintBox.innerHTML = lines.join('<br/>');
    }

    private async handleInteract() {
        if (this.isExiting) return;

        // 0. Pick up / lay down newborn baby at the crib!
        if (this.isNearBabyCrib()) {
            await this.toggleCarryBaby();
            return;
        }

        // 1. Open full Interactive Menu for spouse / family living inside the house!
        const nearActor = this.findNearbyIndoorActor();
        if (nearActor) {
            this.openIndoorNpcMenu(nearActor);
            return;
        }
        const canSleep = this.customBuilding
            ? this.customBuilding.interior_furniture.some((f) => f.kind === 'bed')
            : this.gridX <= 2 && this.gridY <= 3;

        if (canSleep) {
            try {
                const res = await TauriBridge.sleepUntilMorning();
                SoundFX.playAction('eat');
                this.cameras.main.fadeOut(280, 0, 0, 0);
                this.time.delayedCall(320, () => {
                    this.cameras.main.fadeIn(350, 0, 0, 0);
                    this.showToast(res.message, 4600);
                });
            } catch (err) {
                console.error(err);
            }
            return;
        }
        if (!this.customBuilding && this.gridX >= 3 && this.gridX <= 6 && this.gridY <= 2) {
            this.showToast('🔥 Perapian terasa hangat dan nyaman sekali!');
            return;
        }
        if (!this.customBuilding && this.gridX >= 7 && this.gridY <= 2) {
            this.showToast('📚 "Tips Perantau: Rancang rumah dengan [B], lengkapi Kasur + Lampu + Meja agar warga pindah & pangkatmu naik!"', 4500);
        }
    }

    private exitToOverworld() {
        if (this.isExiting) return;
        this.isExiting = true;
        this.cameras.main.fadeOut(180, 0, 0, 0);
        this.time.delayedCall(190, () => {
            this.scene.resume('WorldScene');
            this.scene.stop();
        });
    }

    update(_time: number, delta: number) {
        if (this.isExiting || !this.moveKeys) return;

        this.updateIndoorNpcs(delta);
        if (this.carryingBaby) this.syncBabyPosition();

        if (this.indoorMenuEl) return;

        if (Phaser.Input.Keyboard.JustDown(this.interactKey)) {
            this.handleInteract();
        }

        this.moveCooldown = Math.max(0, this.moveCooldown - delta);
        if (this.moveCooldown > 0 || this.isMoving) return;

        let dx = 0;
        let dy = 0;
        let dir = '';
        if (this.moveKeys.w.isDown || this.moveKeys.up.isDown || MobileControls.activeDirs.has('north')) { dy = -1; dir = 'north'; }
        else if (this.moveKeys.s.isDown || this.moveKeys.down.isDown || MobileControls.activeDirs.has('south')) { dy = 1; dir = 'south'; }
        else if (this.moveKeys.a.isDown || this.moveKeys.left.isDown || MobileControls.activeDirs.has('west')) { dx = -1; dir = 'west'; }
        else if (this.moveKeys.d.isDown || this.moveKeys.right.isDown || MobileControls.activeDirs.has('east')) { dx = 1; dir = 'east'; }

        if (!dir) return;

        const nx = this.gridX + dx;
        const ny = this.gridY + dy;
        const exitX = Math.floor(this.roomW / 2);

        if (nx === exitX && ny === this.roomH - 1) {
            this.exitToOverworld();
            return;
        }

        const idleFrame = dir === 'south' ? 0 : dir === 'west' ? 4 : dir === 'east' ? 8 : 12;
        if (this.isBlocked(nx, ny)) {
            this.playerSprite.setFrame(idleFrame);
            this.moveCooldown = 120;
            this.updateContextHint();
            return;
        }

        this.gridX = nx;
        this.gridY = ny;
        this.isMoving = true;
        this.moveCooldown = 155;

        const ox = -(this.roomW * this.TILE) / 2;
        const oy = -(this.roomH * this.TILE) / 2;
        const animKey = `${this.skinKey}_walk_${dir}`;
        if (this.anims.exists(animKey)) {
            this.playerSprite.play(animKey, true);
        }

        this.tweens.add({
            targets: this.playerSprite,
            x: ox + nx * this.TILE + 16,
            y: oy + ny * this.TILE + 32,
            duration: 155,
            ease: 'Linear',
            onComplete: () => {
                this.isMoving = false;
                this.playerSprite.setDepth(this.gridY * 10);
                this.playerSprite.stop();
                this.playerSprite.setFrame(idleFrame);
                this.updateContextHint();
            },
        });
    }
}
