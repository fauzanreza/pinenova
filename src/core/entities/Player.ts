import * as Phaser from 'phaser';
import { DepthManager } from '../rendering/DepthManager';
import { LivingAtmosphere } from '../rendering/LivingAtmosphere';
import { attachHD2DEntity, HD2DEntityHandle } from '../rendering/HD2DSpritePipeline';
import { getSelectedSkinId } from '../ui/SkinMenuUI';
import { SoundFX } from '../utils/SoundFX';
import { VehicleState } from '../utils/TauriBridge';

/**
 * Player entity — Stardew-style 4-direction animated character with
 * customizable Minecraft-style Skins, synchronized linear tweening,
 * and juicy in-world tool swing / eat / harvest animations.
 */
export class Player {
    private sprite: Phaser.GameObjects.Sprite;
    private skinKey: string;
    private tileSize: number;
    private scene: Phaser.Scene;
    private moveTween: Phaser.Tweens.Tween | null = null;
    private idleTimer: Phaser.Time.TimerEvent | null = null;
    private activeToolSprite: Phaser.GameObjects.Image | null = null;

    private targetGridX: number;
    private targetGridY: number;
    private currentDirection: string = 'south';
    private stepDurationMs = 155;
    private mountSprite: Phaser.GameObjects.Sprite | null = null;
    private headlightHalo: Phaser.GameObjects.Image | null = null;
    private mountedKind: string | null = null;
    private basePxX: number;
    private basePxY: number;
    private destPxX: number;
    private destPxY: number;
    private isGliding = false;
    private idleGraceMs = 0;
    private hd2dHandle: HD2DEntityHandle | null = null;

    constructor(scene: Phaser.Scene, gridX: number, gridY: number, tileSize: number) {
        this.scene = scene;
        this.tileSize = tileSize;
        this.targetGridX = gridX;
        this.targetGridY = gridY;

        const chosen = getSelectedSkinId();
        this.skinKey = scene.textures.exists(chosen) ? chosen : 'player_sprite';

        const px = gridX * tileSize + tileSize / 2;
        const py = gridY * tileSize + tileSize;
        this.basePxX = px;
        this.basePxY = py;
        this.destPxX = px;
        this.destPxY = py;

        this.sprite = scene.add.sprite(px, py, this.skinKey, 0);
        this.sprite.setOrigin(0.5, 0.92);
        this.sprite.setDepth(DepthManager.getEntityDepth(gridY));

        this.hd2dHandle = attachHD2DEntity(scene, this.sprite, {
            castShadow: true,
            contactShadow: true,
            contactWidth: 16,
            contactHeight: 6,
            shadowOffsetY: -2,
        });

        this.ensureAnimations();
    }

    /** Updates player's cinematic deep-indigo silhouette cast shadow & tight contact AO. */
    updateHD2D(hour: number, weather: string) {
        if (!this.hd2dHandle) return;
        const isNight = hour >= 19.2 || hour < 5.3;
        const isGolden = hour >= 16.0;
        const sunDelta = Phaser.Math.Clamp((hour - 12.2) / 6.2, -1, 1);
        const tint = isGolden ? 0x322048 : 0x1e2b42;
        const alpha = isNight || weather === 'storm' ? 0 : weather === 'rain' ? 0.24 : isGolden ? 0.48 : 0.44;
        const contactAlpha = isNight ? 0.34 : weather === 'rain' ? 0.40 : 0.56;
        this.hd2dHandle.update(sunDelta, alpha, tint, contactAlpha);
    }

    private ensureAnimations() {
        const defs: Array<{ key: string; start: number; end: number }> = [
            { key: `${this.skinKey}_walk_south`, start: 0, end: 3 },
            { key: `${this.skinKey}_walk_west`, start: 4, end: 7 },
            { key: `${this.skinKey}_walk_east`, start: 8, end: 11 },
            { key: `${this.skinKey}_walk_north`, start: 12, end: 15 },
        ];

        for (const def of defs) {
            if (!this.scene.anims.exists(def.key)) {
                this.scene.anims.create({
                    key: def.key,
                    frames: this.scene.anims.generateFrameNumbers(this.skinKey, {
                        start: def.start,
                        end: def.end,
                    }),
                    frameRate: 11,
                    repeat: -1,
                });
            }
        }
    }

    /**
     * Plays a Stardew-style work animation:
     * - Character lunges/bounces slightly toward the target
     * - Swings the actual equipped pixel-art tool in a smooth arc (or pops food icon when eating)
     */
    playWorkAnimation(itemId: string, actionKind: string) {
        // 1. Snappy character lunge / squash-and-stretch
        let lungeX = 0;
        let lungeY = 0;
        switch (this.currentDirection) {
            case 'north': lungeY = -4; break;
            case 'south': lungeY = 4; break;
            case 'east': lungeX = 4; break;
            case 'west': lungeX = -4; break;
        }

        if (!this.moveTween || !this.moveTween.isPlaying()) {
            const baseX = this.sprite.x;
            const baseY = this.sprite.y;
            this.scene.tweens.add({
                targets: this.sprite,
                x: baseX + lungeX,
                y: baseY + lungeY,
                scaleY: 0.92,
                scaleX: 1.07,
                duration: 80,
                yoyo: true,
                ease: 'Quad.easeOut',
                onComplete: () => {
                    this.sprite.setScale(1, 1);
                },
            });
        }

        // 2. Render swinging tool / eating food sprite in-world
        const texKey = `item_${itemId}`;
        if (!itemId || !this.scene.textures.exists(texKey)) return;

        if (this.activeToolSprite) {
            this.activeToolSprite.destroy();
            this.activeToolSprite = null;
        }

        if (actionKind === 'eat') {
            // Pop food up toward farmer's mouth & shrink away
            const food = this.scene.add.image(this.sprite.x, this.sprite.y - 26, texKey);
            food.setScale(0.65);
            food.setDepth(this.sprite.depth + 20);
            this.activeToolSprite = food;
            this.scene.tweens.add({
                targets: food,
                y: this.sprite.y - 36,
                scale: 0.2,
                alpha: 0,
                duration: 320,
                ease: 'Back.easeIn',
                onComplete: () => {
                    food.destroy();
                    if (this.activeToolSprite === food) this.activeToolSprite = null;
                },
            });
            return;
        }

        // Tool swing arc positioned in front of the character
        let offsetX = 0;
        let offsetY = -18;
        let startAngle = -65;
        let endAngle = 55;
        let flipX = false;

        switch (this.currentDirection) {
            case 'east':
                offsetX = 12;
                offsetY = -18;
                startAngle = -55;
                endAngle = 70;
                break;
            case 'west':
                offsetX = -12;
                offsetY = -18;
                startAngle = 55;
                endAngle = -70;
                flipX = true;
                break;
            case 'south':
                offsetX = 6;
                offsetY = -12;
                startAngle = -30;
                endAngle = 95;
                break;
            case 'north':
                offsetX = 6;
                offsetY = -28;
                startAngle = -110;
                endAngle = 15;
                break;
        }

        const tool = this.scene.add.image(this.sprite.x + offsetX, this.sprite.y + offsetY, texKey);
        tool.setOrigin(0.25, 0.85);
        tool.setScale(0.85);
        tool.setFlipX(flipX);
        tool.setAngle(startAngle);
        tool.setDepth(this.currentDirection === 'north' ? this.sprite.depth - 1 : this.sprite.depth + 20);
        this.activeToolSprite = tool;

        this.scene.tweens.add({
            targets: tool,
            angle: endAngle,
            duration: 180,
            ease: 'Cubic.easeOut',
            onComplete: () => {
                this.scene.tweens.add({
                    targets: tool,
                    alpha: 0,
                    duration: 80,
                    onComplete: () => {
                        tool.destroy();
                        if (this.activeToolSprite === tool) this.activeToolSprite = null;
                    },
                });
            },
        });
    }

    /** Syncs unified mounted steed / vehicle visual (Horse, Motorbike, or Car) & nighttime headlights! */
    syncMountedVehicle(vehicle: VehicleState | null | undefined, hour: number = 12) {
        const wantKind = vehicle?.kind || null;
        this.stepDurationMs = vehicle?.effective_move_delay_ms
            ? Math.max(42, Math.min(210, vehicle.effective_move_delay_ms))
            : 155;

        if (!wantKind) {
            if (this.mountSprite) {
                this.mountSprite.destroy();
                this.mountSprite = null;
            }
            if (this.headlightHalo) {
                this.headlightHalo.destroy();
                this.headlightHalo = null;
            }
            if (this.mountedKind !== null) {
                this.mountedKind = null;
                this.sprite.setPosition(this.basePxX, this.basePxY);
            }
            return;
        }

        if (wantKind === 'boat') {
            this.ensureBoatTexture();
        }

        const texKey =
            wantKind === 'car' ? 'vehicle_car' :
            wantKind === 'motorbike' ? 'vehicle_motorbike' :
            wantKind === 'boat' ? 'vehicle_boat' :
            'mount_horse';

        if (this.mountedKind !== wantKind || !this.mountSprite) {
            this.mountSprite?.destroy();
            this.mountedKind = wantKind;
            this.mountSprite = this.scene.add
                .sprite(this.basePxX, this.basePxY + 2, texKey, 0)
                .setOrigin(0.5, wantKind === 'car' ? 0.85 : wantKind === 'horse' ? 0.88 : wantKind === 'boat' ? 0.72 : 0.92);
            if (wantKind === 'motorbike' || wantKind === 'car') {
                LivingAtmosphere.ensureSoftHaloTexture(this.scene);
                this.headlightHalo?.destroy();
                this.headlightHalo = this.scene.add
                    .image(this.basePxX, this.basePxY, 'soft_light_halo')
                    .setDisplaySize(wantKind === 'car' ? 145 : 115, wantKind === 'car' ? 145 : 115)
                    .setTint(0xfff3b0)
                    .setBlendMode(Phaser.BlendModes.ADD)
                    .setDepth(9025)
                    .setVisible(false);
            } else {
                this.headlightHalo?.destroy();
                this.headlightHalo = null;
            }
        }

        this.syncMountTransform(hour);
    }

    private ensureBoatTexture() {
        if (this.scene.textures.exists('vehicle_boat')) return;
        // 4-frame 40x32 pixel-art wooden boat/raft (0=south, 1=west, 2=east, 3=north)
        const canvasTex = this.scene.textures.createCanvas('vehicle_boat_raw', 160, 32);
        if (!canvasTex) return;
        const ctx = canvasTex.getContext();
        ctx.imageSmoothingEnabled = false;

        const drawBoatFrame = (fx: number, horizontal: boolean) => {
            const ox = fx * 40;
            const px = (x: number, y: number, w: number, h: number, c: string) => {
                ctx.fillStyle = c;
                ctx.fillRect(ox + x, y, w, h);
            };
            if (horizontal) {
                // Soft water shadow
                px(4, 23, 32, 4, 'rgba(18, 62, 82, 0.45)');
                // Hull outline
                px(5, 13, 30, 11, '#3b210e');
                px(3, 15, 34, 7, '#3b210e');
                // Cedar planks
                px(6, 14, 28, 9, '#9c6434');
                px(4, 16, 32, 5, '#b87a42');
                // Inner deck & wooden seat
                px(8, 16, 24, 5, '#73441e');
                px(17, 15, 6, 7, '#cfa062');
                // Foam rim
                px(6, 23, 28, 1, 'rgba(204, 248, 255, 0.75)');
            } else {
                // Vertical (south / north) wooden boat
                px(9, 25, 22, 4, 'rgba(18, 62, 82, 0.45)');
                px(10, 6, 20, 20, '#3b210e');
                px(12, 4, 16, 24, '#3b210e');
                px(11, 7, 18, 18, '#9c6434');
                px(13, 5, 14, 22, '#b87a42');
                px(13, 9, 14, 14, '#73441e');
                px(12, 14, 16, 4, '#cfa062');
                px(11, 25, 18, 1, 'rgba(204, 248, 255, 0.75)');
            }
        };
        drawBoatFrame(0, false);
        drawBoatFrame(1, true);
        drawBoatFrame(2, true);
        drawBoatFrame(3, false);
        canvasTex.refresh();
        const img = canvasTex.getSourceImage() as HTMLCanvasElement;
        this.scene.textures.addSpriteSheet('vehicle_boat', img as any, { frameWidth: 40, frameHeight: 32 });
    }

    private getRiderLift(): number {
        if (!this.mountedKind) return 0;
        if (this.mountedKind === 'car') return -5;
        if (this.mountedKind === 'boat') return -4;
        if (this.mountedKind === 'horse') {
            return this.currentDirection === 'south' ? -14 : -11;
        }
        return -8;
    }

    private syncMountTransform(hour: number = 12) {
        if (!this.mountSprite || !this.mountedKind) return;
        const riderLift = this.getRiderLift();
        this.sprite.y = this.basePxY + riderLift;
        this.sprite.x = this.basePxX;
        this.mountSprite.setPosition(this.basePxX, this.basePxY + 2);

        const currentGridY = (this.basePxY - this.tileSize) / this.tileSize;
        const baseDepth = DepthManager.getEntityDepth(currentGridY);
        // When riding south on a horse, the horse's head/neck are in the foreground (in front of rider's legs!)
        const mountInFront =
            (this.mountedKind === 'horse' && this.currentDirection === 'south') ||
            (this.mountedKind === 'car' && this.currentDirection === 'north');
        this.mountSprite.setDepth(mountInFront ? baseDepth + 1 : baseDepth - 1);
        this.sprite.setDepth(baseDepth);

        this.mountSprite.setFlipX(false);
        if (this.mountedKind === 'horse') {
            const dIdx = this.currentDirection === 'south' ? 0 : this.currentDirection === 'west' ? 1 : this.currentDirection === 'east' ? 2 : 3;
            const horseKey = `mount_horse_gait_${this.currentDirection}`;
            if (!this.scene.anims.exists(horseKey)) {
                this.scene.anims.create({
                    key: horseKey,
                    frames: this.scene.anims.generateFrameNumbers('mount_horse', { start: dIdx * 4, end: dIdx * 4 + 3 }),
                    frameRate: 12,
                    repeat: -1,
                });
            }
            if (this.isGliding || this.idleGraceMs > 0) {
                // Gallop cycle speeds up with the horse's actual velocity
                this.mountSprite.anims.timeScale = Phaser.Math.Clamp(155 / Math.max(60, this.stepDurationMs), 0.8, 2.0);
                if (this.mountSprite.anims.currentAnim?.key !== horseKey || !this.mountSprite.anims.isPlaying) {
                    this.mountSprite.play(horseKey, true);
                }
            } else {
                this.mountSprite.stop();
                this.mountSprite.setFrame(dIdx * 4);
            }
        } else {
            const dirFrame =
                this.currentDirection === 'south' ? 0 :
                this.currentDirection === 'west' ? 1 :
                this.currentDirection === 'east' ? 2 : 3;
            this.mountSprite.setFrame(dirFrame);
        }

        if (this.headlightHalo) {
            const nf = LivingAtmosphere.getNightLightFactor(hour);
            if (nf > 0.05) {
                const fwd =
                    this.currentDirection === 'east' ? [34, -8] :
                    this.currentDirection === 'west' ? [-34, -8] :
                    this.currentDirection === 'north' ? [0, -34] : [0, 26];
                this.headlightHalo
                    .setPosition(this.basePxX + fwd[0], this.basePxY + fwd[1])
                    .setAlpha(nf * 0.46)
                    .setVisible(true);
            } else {
                this.headlightHalo.setVisible(false);
            }
        }
    }

    private emitVehicleTrail() {
        if (!this.mountedKind) return;
        SoundFX.playVehicleStep(this.mountedKind);
        const isMotor = this.mountedKind === 'motorbike' || this.mountedKind === 'car';
        const isBoat = this.mountedKind === 'boat';
        const back =
            this.currentDirection === 'east' ? [-14, -3] :
            this.currentDirection === 'west' ? [14, -3] :
            this.currentDirection === 'north' ? [0, 8] : [0, -14];
        const col = isBoat ? 0xc4f6ff : isMotor ? 0xcbd5e1 : 0xd6b88d;
        const puff = this.scene.add
            .circle(this.basePxX + back[0], this.basePxY + back[1], isBoat ? 3.2 : isMotor ? 2.4 : 2.0, col, isBoat ? 0.55 : isMotor ? 0.42 : 0.36)
            .setDepth(this.sprite.depth - 2);
        this.scene.tweens.add({
            targets: puff,
            x: puff.x + back[0] * 0.5 + Phaser.Math.Between(-4, 4),
            y: puff.y - Phaser.Math.Between(5, 11),
            scale: 2.1,
            alpha: 0,
            duration: 460,
            onComplete: () => puff.destroy(),
        });
    }

    updateFromState(gridX: number, gridY: number, direction: string, hour: number = 12) {
        const gridChanged = gridX !== this.targetGridX || gridY !== this.targetGridY;
        const dirChanged = direction !== this.currentDirection;

        this.currentDirection = direction;

        if (!gridChanged) {
            if (dirChanged && (!this.moveTween || !this.moveTween.isPlaying())) {
                this.sprite.stop();
                this.sprite.setFrame(this.getIdleFrame(direction));
                this.syncMountTransform(hour);
            }
            return;
        }

        const prevGridX = this.targetGridX;
        const prevGridY = this.targetGridY;
        this.targetGridX = gridX;
        this.targetGridY = gridY;

        const targetPx = gridX * this.tileSize + this.tileSize / 2;
        const targetPy = gridY * this.tileSize + this.tileSize;

        if (this.idleTimer) {
            this.idleTimer.remove(false);
            this.idleTimer = null;
        }

        const tileDist = Math.abs(gridX - prevGridX) + Math.abs(gridY - prevGridY);
        if (tileDist > 2) {
            this.isGliding = false;
            this.idleGraceMs = 0;
            this.basePxX = targetPx;
            this.basePxY = targetPy;
            this.destPxX = targetPx;
            this.destPxY = targetPy;
            const riderLift = this.mountedKind ? (this.mountedKind === 'car' ? -5 : -8) : 0;
            this.sprite.setPosition(targetPx, targetPy + riderLift);
            this.sprite.setDepth(DepthManager.getEntityDepth(gridY));
            this.sprite.stop();
            this.sprite.setFrame(this.getIdleFrame(direction));
            this.syncMountTransform(hour);
            return;
        }

        // Smooth continuous 60 FPS velocity glide (eliminates stop-go tween jitter between IPC steps!)
        this.destPxX = targetPx;
        this.destPxY = targetPy;
        this.isGliding = true;
        // Scale grace window with current step duration so slow walking NEVER flickers to idle between tiles!
        this.idleGraceMs = Math.max(180, this.stepDurationMs * 1.05);

        if (!this.mountedKind) {
            const animKey = this.getWalkAnimKey(direction);
            // Match leg stride cadence cleanly to slow Stardew walking (down to 0.42x) vs brisk running (up to 1.48x)!
            const targetTimeScale = Phaser.Math.Clamp(155 / Math.max(95, this.stepDurationMs), 0.42, 1.48);
            this.sprite.anims.timeScale = targetTimeScale;
            if (this.sprite.anims.currentAnim?.key !== animKey || !this.sprite.anims.isPlaying) {
                this.sprite.play(animKey, true);
            }
        } else {
            this.sprite.stop();
            this.sprite.setFrame(this.getIdleFrame(direction));
            this.emitVehicleTrail();
        }
    }

    /** Syncs visual 60 FPS glide speed 1:1 with the active step delay (Walk / Run / Mount) to eliminate micro-stops! */
    setStepDuration(ms: number) {
        this.stepDurationMs = Math.max(42, ms);
    }

    /** Called every frame at 60 FPS from WorldScene.update() for silky-smooth continuous walking! */
    updateMovement(delta: number, hour: number = 12) {
        const riderLift = this.getRiderLift();

        if (this.isGliding) {
            const dx = this.destPxX - this.basePxX;
            const dy = this.destPxY - this.basePxY;
            const dist = Math.hypot(dx, dy);
            // Match exact stepDurationMs (1.005x) so sprite arrives seamlessly right as the next step begins — 0ms pause!
            const speedPxPerMs = (this.tileSize / Math.max(42, this.stepDurationMs)) * 1.005;
            const maxStep = speedPxPerMs * Math.min(delta, 40);

            if (dist <= maxStep || dist < 0.25) {
                this.basePxX = this.destPxX;
                this.basePxY = this.destPxY;
                this.isGliding = false;
            } else {
                this.basePxX += (dx / dist) * maxStep;
                this.basePxY += (dy / dist) * maxStep;
            }

            this.sprite.setPosition(this.basePxX, this.basePxY + riderLift);
            const currentGridY = (this.basePxY - this.tileSize) / this.tileSize;
            this.sprite.setDepth(DepthManager.getEntityDepth(currentGridY));
            this.syncMountTransform(hour);
        } else if (this.idleGraceMs > 0) {
            this.idleGraceMs -= delta;
            if (this.idleGraceMs <= 0) {
                this.idleGraceMs = 0;
                this.sprite.stop();
                this.sprite.setFrame(this.getIdleFrame(this.currentDirection));
                this.syncMountTransform(hour);
            }
        }
    }

    private getWalkAnimKey(direction: string): string {
        switch (direction) {
            case 'north': return `${this.skinKey}_walk_north`;
            case 'south': return `${this.skinKey}_walk_south`;
            case 'east': return `${this.skinKey}_walk_east`;
            case 'west': return `${this.skinKey}_walk_west`;
            default: return `${this.skinKey}_walk_south`;
        }
    }

    private getIdleFrame(direction: string): number {
        switch (direction) {
            case 'south': return 0;
            case 'west': return 4;
            case 'east': return 8;
            case 'north': return 12;
            default: return 0;
        }
    }

    getSprite(): Phaser.GameObjects.Sprite {
        return this.sprite;
    }
}
