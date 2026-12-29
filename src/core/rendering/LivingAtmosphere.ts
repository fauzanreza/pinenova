import * as Phaser from 'phaser';
import { EntityData } from '../utils/TauriBridge';
import { SoundFX } from '../utils/SoundFX';

interface Firefly {
    dot: Phaser.GameObjects.Arc;
    glow: Phaser.GameObjects.Arc;
    x: number;
    y: number;
    vx: number;
    vy: number;
    phase: number;
}

interface CloudShadow {
    rect: Phaser.GameObjects.Ellipse;
    speed: number;
}

interface WildBird {
    body: Phaser.GameObjects.Triangle;
    x: number;
    y: number;
    flying: boolean;
    vx: number;
    vy: number;
    perchTimer: number;
}

interface WaterFish {
    body: Phaser.GameObjects.Ellipse;
    homeX: number;
    homeY: number;
    phase: number;
    radius: number;
}

interface LightPoint {
    x: number;
    y: number;
    kind: 'fire' | 'window' | 'lamp';
}

/**
 * LivingAtmosphere — Object-Pooled 60 FPS Dynamic Lighting, Fireflies, Cloud Shadows,
 * Morning Mist, Chimney Smoke, Orbiting Moths, Scattering Birds, Pollinating Bees,
 * Water Fish Silhouettes, Rain Ripples & Storm Lightning!
 */
export class LivingAtmosphere {
    private scene: Phaser.Scene;
    private tileSize: number;

    private lightGfx: Phaser.GameObjects.Graphics;
    private haloPool: Phaser.GameObjects.Image[] = [];
    private mistOverlay: Phaser.GameObjects.Rectangle;
    private lightningOverlay: Phaser.GameObjects.Rectangle;
    private clouds: CloudShadow[] = [];
    private fireflies: Firefly[] = [];
    private birds: WildBird[] = [];
    private fishes: WaterFish[] = [];
    private bees: Array<{ dot: Phaser.GameObjects.Arc; phase: number; homeX: number; homeY: number }> = [];

    private cachedLights: LightPoint[] = [];
    private cachedWaterTiles: Array<{ x: number; y: number }> = [];
    private cachedFlowerTiles: Array<{ x: number; y: number }> = [];
    private scanTimer = 0;
    private smokeTimer = 0;
    private rippleTimer = 0;
    private seasonParticleTimer = 0;
    private lastDawnDay = 0;
    private lightningTimer = 6000;
    private elapsed = 0;

    constructor(scene: Phaser.Scene, tileSize: number, startPxX: number, startPxY: number) {
        this.scene = scene;
        this.tileSize = tileSize;

        // 1. Generate smooth radial gradient halo texture once (zero hard-edge banding!) + object-pooled ADD images
        LivingAtmosphere.ensureSoftHaloTexture(scene);
        this.lightGfx = scene.add.graphics().setDepth(9022).setBlendMode(Phaser.BlendModes.ADD);
        for (let i = 0; i < 28; i++) {
            const img = scene.add
                .image(startPxX, startPxY, 'soft_light_halo')
                .setDepth(9020)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setVisible(false);
            this.haloPool.push(img);
        }

        // 2. Soft morning mist overlay (camera-locked)
        this.mistOverlay = scene.add
            .rectangle(scene.scale.width / 2, scene.scale.height / 2, scene.scale.width * 2, scene.scale.height * 2, 0xfff5e4, 0)
            .setOrigin(0.5)
            .setScrollFactor(0)
            .setDepth(8940);

        // 3. Storm lightning flash overlay
        this.lightningOverlay = scene.add
            .rectangle(scene.scale.width / 2, scene.scale.height / 2, scene.scale.width * 2, scene.scale.height * 2, 0xeef6ff, 0)
            .setOrigin(0.5)
            .setScrollFactor(0)
            .setDepth(9250);

        // 4. Pooled drifting daytime cloud shadows
        for (let i = 0; i < 4; i++) {
            const c = scene.add
                .ellipse(
                    startPxX + Phaser.Math.Between(-260, 260),
                    startPxY + Phaser.Math.Between(-180, 180),
                    Phaser.Math.Between(110, 190),
                    Phaser.Math.Between(50, 85),
                    0x102030,
                    0.07
                )
                .setDepth(8850);
            this.clouds.push({ rect: c, speed: 7 + i * 2.2 });
        }

        // 5. Pooled glowing night fireflies (Kunang-Kunang!)
        for (let i = 0; i < 22; i++) {
            const fx = startPxX + Phaser.Math.Between(-220, 220);
            const fy = startPxY + Phaser.Math.Between(-160, 160);
            const glow = scene.add.circle(fx, fy, 5, 0xbef264, 0).setDepth(9040).setBlendMode(Phaser.BlendModes.ADD);
            const dot = scene.add.circle(fx, fy, 1.3, 0xfef08a, 0).setDepth(9041);
            this.fireflies.push({
                dot,
                glow,
                x: fx,
                y: fy,
                vx: Phaser.Math.FloatBetween(-10, 10),
                vy: Phaser.Math.FloatBetween(-8, 8),
                phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
            });
        }

        // 6. Pooled wild perching/scattering birds
        const birdColors = [0x92400e, 0x3b82f6, 0xd97706, 0x64748b, 0xe11d48];
        for (let i = 0; i < 5; i++) {
            const bx = startPxX + Phaser.Math.Between(-190, 190);
            const by = startPxY + Phaser.Math.Between(-140, 140);
            const body = scene.add
                .triangle(bx, by, 0, 4, 4, 0, 8, 4, birdColors[i % birdColors.length], 0.92)
                .setDepth(8600);
            this.birds.push({
                body,
                x: bx,
                y: by,
                flying: false,
                vx: 0,
                vy: 0,
                perchTimer: Phaser.Math.Between(2000, 6000),
            });
        }

        // 7. Pooled swimming water fish silhouettes
        for (let i = 0; i < 6; i++) {
            const body = scene.add.ellipse(startPxX, startPxY, 7, 3, 0x0c2d48, 0).setDepth(120);
            this.fishes.push({
                body,
                homeX: startPxX,
                homeY: startPxY,
                phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
                radius: Phaser.Math.Between(5, 11),
            });
        }

        // 8. Pooled pollinating bees around wildflowers
        for (let i = 0; i < 6; i++) {
            const dot = scene.add.circle(startPxX, startPxY, 1.4, 0xfacc15, 0).setDepth(8700);
            this.bees.push({
                dot,
                phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
                homeX: startPxX,
                homeY: startPxY,
            });
        }
    }

    /** Creates a silky-smooth 128x128 radial gradient texture once for soft night lighting. */
    static ensureSoftHaloTexture(scene: Phaser.Scene) {
        if (scene.textures.exists('soft_light_halo')) return;
        const size = 128;
        const canvasTex = scene.textures.createCanvas('soft_light_halo', size, size);
        if (!canvasTex) return;
        const ctx = canvasTex.getContext();
        const half = size / 2;
        const grad = ctx.createRadialGradient(half, half, 1, half, half, half);
        grad.addColorStop(0.0, 'rgba(255, 240, 195, 0.72)');
        grad.addColorStop(0.25, 'rgba(255, 205, 120, 0.42)');
        grad.addColorStop(0.55, 'rgba(255, 165, 75, 0.15)');
        grad.addColorStop(0.82, 'rgba(255, 140, 50, 0.03)');
        grad.addColorStop(1.0, 'rgba(255, 130, 40, 0.0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);
        canvasTex.refresh();
    }

    /** Computes smooth 0..1 night-light intensity: 0 during daytime (07:00..17:15), smooth ramp at dusk & dawn! */
    static getNightLightFactor(hour: number): number {
        if (hour >= 7.0 && hour < 17.25) return 0.0;
        if (hour >= 17.25 && hour < 19.5) return (hour - 17.25) / 2.25;
        if (hour >= 5.25 && hour < 7.0) return 1.0 - (hour - 5.25) / 1.75;
        return 1.0;
    }

    /** Computes the 4-season cycle (7 in-game days per season): Semi -> Panas -> Gugur -> Dingin! */
    static getSeason(day: number): 'spring' | 'summer' | 'autumn' | 'winter' {
        const idx = Math.floor((Math.max(1, day) - 1) / 7) % 4;
        return (['spring', 'summer', 'autumn', 'winter'] as const)[idx];
    }

    /** Computes rich, cinema-grade sky tint color & alpha for the day/night overlay. */
    static getSkyTint(hour: number, weather: string, day: number = 1): { color: number; alpha: number } {
        let color = 0x142048;
        let alpha = 0;
        if (hour >= 5.0 && hour < 7.5) {
            // Dawn: Indigo -> Golden Rose Mist
            const t = (hour - 5.0) / 2.5;
            color = t < 0.5 ? 0x2a2356 : 0xffb36b;
            alpha = t < 0.5 ? 0.35 * (1 - t * 2) + 0.14 : 0.14 * (1 - (t - 0.5) * 2);
        } else if (hour >= 16.5 && hour < 19.2) {
            // Golden Hour & Pink Twilight
            const t = (hour - 16.5) / 2.7;
            color = t < 0.55 ? 0xff7b3a : 0x3b1f5e;
            alpha = t < 0.55 ? t * 0.28 : 0.15 + (t - 0.55) * 0.55;
        } else if (hour >= 19.2 || hour < 5.0) {
            // Deep Starry Midnight
            color = 0x0d1638;
            alpha = 0.46;
        } else {
            // Subtle seasonal daytime atmosphere
            const s = LivingAtmosphere.getSeason(day);
            if (s === 'autumn') {
                color = 0xd97706;
                alpha = 0.06;
            } else if (s === 'winter') {
                color = 0x93c5fd;
                alpha = 0.08;
            }
        }
        if (weather === 'rain') {
            alpha = Math.max(alpha, 0.16);
        } else if (weather === 'storm') {
            color = 0x0f1a33;
            alpha = Math.max(alpha, 0.30);
        }
        return { color, alpha };
    }

    update(
        delta: number,
        hour: number,
        day: number,
        weather: string,
        playerPxX: number,
        playerPxY: number,
        playerGridX: number,
        playerGridY: number,
        nearbyEntities: EntityData[],
        getTileAt: (gx: number, gy: number) => number
    ) {
        const dt = delta / 1000;
        this.elapsed += dt;
        const cam = this.scene.cameras.main;
        const cx = cam.midPoint.x;
        const cy = cam.midPoint.y;

        const isNight = hour >= 18.2 || hour < 5.5;
        const isDuskOrNight = hour >= 17.5 || hour < 6.0;
        const isMorningMist = hour >= 5.2 && hour <= 8.2;
        const isSunnyDay = hour >= 8.0 && hour <= 16.5 && weather !== 'rain' && weather !== 'storm';

        // 1. Periodic O(1) scan of nearby lights, water & flowers (only once every 400ms!)
        this.scanTimer -= delta;
        if (this.scanTimer <= 0) {
            this.scanTimer = 400;
            this.cachedLights = [];
            this.cachedFlowerTiles = [];
            for (const e of nearbyEntities) {
                const d = e.definition_id;
                const ex = e.x * this.tileSize + 16;
                const ey = e.y * this.tileSize + 16;
                if (d.includes('torch') || d.includes('campfire')) {
                    this.cachedLights.push({ x: ex, y: ey - 6, kind: 'fire' });
                } else if (d.includes('lamp')) {
                    this.cachedLights.push({ x: ex, y: ey - 16, kind: 'lamp' });
                } else if (
                    d.includes('house') ||
                    d.includes('cottage') ||
                    d.includes('shop') ||
                    d.includes('clinic') ||
                    d.includes('city_') ||
                    d.includes('cafe')
                ) {
                    this.cachedLights.push({ x: ex, y: ey - 10, kind: 'window' });
                } else if (d.includes('flower')) {
                    this.cachedFlowerTiles.push({ x: ex, y: ey });
                }
            }

            this.cachedWaterTiles = [];
            for (let dy = -7; dy <= 7; dy += 2) {
                for (let dx = -9; dx <= 9; dx += 2) {
                    const gx = playerGridX + dx;
                    const gy = playerGridY + dy;
                    const t = getTileAt(gx, gy);
                    if (t === 1 || t === 5) {
                        this.cachedWaterTiles.push({ x: gx * this.tileSize + 16, y: gy * this.tileSize + 16 });
                    }
                }
            }
            // Feed spatial ambient soundscape!
            SoundFX.updateAmbientState(hour, weather, this.cachedWaterTiles.length > 0, false);
        }

        // 2. Morning Mist Overlay
        const wantMist = isMorningMist ? 0.09 * Math.sin(((hour - 5.2) / 3.0) * Math.PI) : 0;
        this.mistOverlay.setAlpha(wantMist);

        // 3. Drifting Daytime Cloud Shadows
        for (const cl of this.clouds) {
            cl.rect.setVisible(isSunnyDay);
            if (!isSunnyDay) continue;
            cl.rect.x += cl.speed * dt;
            if (cl.rect.x > cx + 320) {
                cl.rect.x = cx - 320;
                cl.rect.y = cy + Phaser.Math.Between(-180, 180);
            }
        }

        // 4. Soft Radial-Gradient Warm Light Halos (OFF in daytime, silky-smooth glow at dusk/night!)
        this.lightGfx.clear();
        const nightFactor = LivingAtmosphere.getNightLightFactor(hour);
        let usedHalos = 0;
        for (let i = 0; i < this.cachedLights.length && usedHalos < this.haloPool.length; i++) {
            const lp = this.cachedLights[i];
            // Windows & lamps are 100% OFF during daytime; fires have only a whisper of warmth (0.04) by day
            const baseAlpha =
                lp.kind === 'fire'
                    ? 0.04 + nightFactor * 0.36
                    : nightFactor * (lp.kind === 'lamp' ? 0.34 : 0.28);
            if (baseAlpha < 0.02) continue;

            const flick = 1.0 + (lp.kind === 'fire' ? 0.05 : 0.02) * Math.sin(this.elapsed * (lp.kind === 'fire' ? 7.5 : 2.2) + i * 1.7);
            const diameter = (lp.kind === 'fire' ? 116 : lp.kind === 'lamp' ? 104 : 84) * flick;
            const tint = lp.kind === 'fire' ? 0xffa858 : 0xffe29a;

            const halo = this.haloPool[usedHalos++];
            halo.setPosition(lp.x, lp.y)
                .setDisplaySize(diameter, diameter)
                .setTint(tint)
                .setAlpha(baseAlpha)
                .setVisible(true);

            // Tiny orbiting moths around streetlamps at night!
            if (lp.kind === 'lamp' && nightFactor > 0.6) {
                const ang = this.elapsed * 3.2 + i * 2.1;
                const mx = lp.x + Math.cos(ang) * 11;
                const my = lp.y + Math.sin(ang * 1.4) * 7;
                this.lightGfx.fillStyle(0xfffbeb, 0.72 * nightFactor);
                this.lightGfx.fillCircle(mx, my, 1.1);
            }
        }
        for (let k = usedHalos; k < this.haloPool.length; k++) {
            this.haloPool[k].setVisible(false);
        }

        // 5. Chimney Smoke Puffs & Fire Embers (once every 650ms)
        this.smokeTimer -= delta;
        if (this.smokeTimer <= 0 && this.cachedLights.length > 0) {
            this.smokeTimer = 650;
            for (let i = 0; i < Math.min(6, this.cachedLights.length); i++) {
                const lp = this.cachedLights[i];
                if (lp.kind === 'window' && isDuskOrNight && Math.random() < 0.45) {
                    // Cozy chimney smoke puff rising from house roof!
                    const puff = this.scene.add.circle(lp.x + 12, lp.y - 36, 3, 0xe2e8f0, 0.35).setDepth(8900);
                    this.scene.tweens.add({
                        targets: puff,
                        x: puff.x + Phaser.Math.Between(8, 18),
                        y: puff.y - 28,
                        scale: 2.3,
                        alpha: 0,
                        duration: 2100,
                        onComplete: () => puff.destroy(),
                    });
                } else if (lp.kind === 'fire' && Math.random() < 0.6) {
                    // Rising glowing campfire/torch ember!
                    const ember = this.scene.add.circle(lp.x + Phaser.Math.Between(-4, 4), lp.y, 1.3, 0xfbbf24, 0.95).setDepth(9030);
                    this.scene.tweens.add({
                        targets: ember,
                        x: ember.x + Phaser.Math.Between(-8, 8),
                        y: ember.y - Phaser.Math.Between(18, 30),
                        alpha: 0,
                        duration: 950,
                        onComplete: () => ember.destroy(),
                    });
                }
            }
        }

        // 6. Night Fireflies (Kunang-Kunang!)
        const showFireflies = isNight && weather !== 'storm';
        for (const ff of this.fireflies) {
            if (!showFireflies) {
                ff.dot.setAlpha(0);
                ff.glow.setAlpha(0);
                continue;
            }
            ff.x += ff.vx * dt;
            ff.y += (ff.vy + Math.sin(this.elapsed * 2 + ff.phase) * 6) * dt;
            if (Math.abs(ff.x - cx) > 250 || Math.abs(ff.y - cy) > 190) {
                ff.x = cx + Phaser.Math.Between(-210, 210);
                ff.y = cy + Phaser.Math.Between(-150, 150);
            }
            const pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(this.elapsed * 2.6 + ff.phase), 2);
            ff.dot.setPosition(ff.x, ff.y).setAlpha(pulse);
            ff.glow.setPosition(ff.x, ff.y).setAlpha(pulse * 0.35);
        }

        // 7. Perching & Scattering Wild Birds (daytime only!)
        const showBirds = !isNight && weather !== 'storm';
        for (const b of this.birds) {
            b.body.setVisible(showBirds);
            if (!showBirds) continue;
            const distPlayer = Math.hypot(b.x - playerPxX, b.y - playerPxY);
            if (!b.flying && distPlayer < 72) {
                // Startled! Scatter upward into the sky!
                b.flying = true;
                b.vx = (b.x >= playerPxX ? 1 : -1) * Phaser.Math.Between(55, 85);
                b.vy = -Phaser.Math.Between(55, 80);
                SoundFX.playBirdChirp();
            }
            if (b.flying) {
                b.x += b.vx * dt;
                b.y += b.vy * dt;
                b.body.setScale(1, 0.7 + 0.4 * Math.sin(this.elapsed * 24));
                if (Math.abs(b.x - cx) > 260 || Math.abs(b.y - cy) > 210) {
                    b.flying = false;
                    b.x = cx + Phaser.Math.Between(-190, 190);
                    b.y = cy + Phaser.Math.Between(-140, 140);
                    b.body.setScale(1, 1);
                }
            } else {
                b.perchTimer -= delta;
                if (b.perchTimer <= 0) {
                    b.perchTimer = Phaser.Math.Between(2200, 5000);
                    b.x += Phaser.Math.Between(-6, 6);
                }
            }
            b.body.setPosition(b.x, b.y);
        }

        // 8. Water Fish Silhouettes & Water/Rain Ripples
        for (let i = 0; i < this.fishes.length; i++) {
            const f = this.fishes[i];
            if (i < this.cachedWaterTiles.length) {
                const wt = this.cachedWaterTiles[i];
                f.homeX = wt.x;
                f.homeY = wt.y;
                const ang = this.elapsed * 0.9 + f.phase;
                f.body
                    .setPosition(f.homeX + Math.cos(ang) * f.radius, f.homeY + Math.sin(ang * 0.7) * (f.radius * 0.5))
                    .setAngle(Phaser.Math.RadToDeg(ang) + 90)
                    .setAlpha(0.32);
            } else {
                f.body.setAlpha(0);
            }
        }

        this.rippleTimer -= delta;
        if (this.rippleTimer <= 0) {
            this.rippleTimer = weather === 'rain' || weather === 'storm' ? 240 : 1200;
            if (this.cachedWaterTiles.length > 0) {
                const wt = this.cachedWaterTiles[Phaser.Math.Between(0, this.cachedWaterTiles.length - 1)];
                const ring = this.scene.add.circle(wt.x + Phaser.Math.Between(-8, 8), wt.y + Phaser.Math.Between(-8, 8), 2, 0xe0f2fe, 0)
                    .setStrokeStyle(1, 0xe0f2fe, 0.55)
                    .setDepth(130);
                this.scene.tweens.add({
                    targets: ring,
                    scale: 3.6,
                    alpha: 0,
                    duration: 750,
                    onComplete: () => ring.destroy(),
                });
            }
        }

        // 9. Pollinating Bees hovering between nearby wildflowers (daytime!)
        const showBees = isSunnyDay && this.cachedFlowerTiles.length > 0;
        for (let i = 0; i < this.bees.length; i++) {
            const bee = this.bees[i];
            if (!showBees) {
                bee.dot.setAlpha(0);
                continue;
            }
            const fl = this.cachedFlowerTiles[i % this.cachedFlowerTiles.length];
            const ang = this.elapsed * 3.4 + bee.phase;
            bee.dot
                .setPosition(fl.x + Math.cos(ang) * 9, fl.y - 4 + Math.sin(ang * 1.6) * 5)
                .setAlpha(0.95);
        }

        // 10. Natural 06:00 Dawn Rooster Crow + Seasonal Particles (Autumn Falling Leaves / Winter Snow / Spring Petals)!
        if (hour >= 6.0 && hour < 6.4 && day !== this.lastDawnDay) {
            this.lastDawnDay = day;
            SoundFX.playRoosterCrow();
        }
        const season = LivingAtmosphere.getSeason(day);
        this.seasonParticleTimer -= delta;
        if (this.seasonParticleTimer <= 0 && (season === 'autumn' || season === 'winter' || (season === 'spring' && isSunnyDay))) {
            this.seasonParticleTimer = season === 'winter' ? 140 : 280;
            const px = cx + Phaser.Math.Between(-210, 210);
            const py = cy - 130;
            if (season === 'winter') {
                const flake = this.scene.add.circle(px, py, Phaser.Math.FloatBetween(1.1, 2.0), 0xf8fafc, 0.85).setDepth(9080);
                this.scene.tweens.add({
                    targets: flake,
                    x: px + Phaser.Math.Between(-35, 35),
                    y: py + 240,
                    alpha: 0,
                    duration: 3200,
                    onComplete: () => flake.destroy(),
                });
            } else if (season === 'autumn') {
                const col = [0xea580c, 0xd97706, 0xdc2626, 0xf59e0b][Phaser.Math.Between(0, 3)];
                const leaf = this.scene.add.rectangle(px, py, 3, 2, col, 0.88).setDepth(9080);
                this.scene.tweens.add({
                    targets: leaf,
                    x: px + Phaser.Math.Between(-65, 55),
                    y: py + 220,
                    angle: Phaser.Math.Between(120, 320),
                    alpha: 0,
                    duration: 2800,
                    onComplete: () => leaf.destroy(),
                });
            } else {
                const petal = this.scene.add.rectangle(px, py, 2.5, 2, 0xfbcfe8, 0.8).setDepth(9080);
                this.scene.tweens.add({
                    targets: petal,
                    x: px + Phaser.Math.Between(-45, 55),
                    y: py + 210,
                    angle: Phaser.Math.Between(90, 240),
                    alpha: 0,
                    duration: 2600,
                    onComplete: () => petal.destroy(),
                });
            }
        }

        // 11. Storm Lightning Flash + Distant Thunder Rumble!
        if (weather === 'storm') {
            this.lightningTimer -= delta;
            if (this.lightningTimer <= 0) {
                this.lightningTimer = Phaser.Math.Between(9000, 17000);
                this.lightningOverlay.setAlpha(0.5);
                this.scene.tweens.add({
                    targets: this.lightningOverlay,
                    alpha: 0,
                    duration: 280,
                });
                this.scene.time.delayedCall(650, () => SoundFX.playThunder());
            }
        }
    }

    destroy() {
        this.lightGfx.destroy();
        for (const h of this.haloPool) h.destroy();
        this.mistOverlay.destroy();
        this.lightningOverlay.destroy();
        for (const c of this.clouds) c.rect.destroy();
        for (const f of this.fireflies) {
            f.dot.destroy();
            f.glow.destroy();
        }
        for (const b of this.birds) b.body.destroy();
        for (const f of this.fishes) f.body.destroy();
        for (const b of this.bees) b.dot.destroy();
    }
}
