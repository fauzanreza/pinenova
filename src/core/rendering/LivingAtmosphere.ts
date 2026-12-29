import * as Phaser from 'phaser';
import { EntityData } from '../utils/TauriBridge';
import { SoundFX } from '../utils/SoundFX';
import { HD2DPostFXPipeline } from './HD2DPostFXPipeline';
import { HD2DSpritePipeline } from './HD2DSpritePipeline';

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
    private haloContainer: Phaser.GameObjects.Container;
    private haloPool: Phaser.GameObjects.Image[] = [];
    private hd2dFx: HD2DPostFXPipeline | null = null;
    private shadowGfx: Phaser.GameObjects.Graphics;
    private reflectionGfx: Phaser.GameObjects.Graphics;
    private godRays: Phaser.GameObjects.Image[] = [];
    private pollenMotes: Array<{ dot: Phaser.GameObjects.Arc; x: number; y: number; vx: number; vy: number; phase: number }> = [];
    private sunwashOverlay: Phaser.GameObjects.Rectangle;
    private mistOverlay: Phaser.GameObjects.Rectangle;
    private lightningOverlay: Phaser.GameObjects.Rectangle;
    private clouds: CloudShadow[] = [];
    private fireflies: Firefly[] = [];
    private birds: WildBird[] = [];
    private fishes: WaterFish[] = [];
    private bees: Array<{ dot: Phaser.GameObjects.Arc; phase: number; homeX: number; homeY: number }> = [];

    private cachedLights: LightPoint[] = [];
    private cachedShadowCasters: Array<{ x: number; y: number; rx: number; ry: number; tall: boolean; gx: number; gy: number }> = [];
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

        // 1. HD-2D Dynamic Sun-Skewed Shadows & Wavy Water Reflections layers
        this.shadowGfx = scene.add.graphics().setDepth(-460);
        this.reflectionGfx = scene.add.graphics().setDepth(118);

        // 2. Smooth radial gradient halo texture + Light Container with WebGL Bloom Post-FX!
        LivingAtmosphere.ensureSoftHaloTexture(scene);
        LivingAtmosphere.ensureGodRayTexture(scene);
        this.haloContainer = scene.add.container(0, 0).setDepth(9020);
        this.lightGfx = scene.add.graphics().setDepth(9022).setBlendMode(Phaser.BlendModes.ADD);
        for (let i = 0; i < 28; i++) {
            const img = scene.add
                .image(startPxX, startPxY, 'soft_light_halo')
                .setBlendMode(Phaser.BlendModes.ADD)
                .setVisible(false);
            this.haloPool.push(img);
            this.haloContainer.add(img);
        }

        // Safe WebGL Post-FX: Single-Pass Ultra-Fast 5-Tap Dreamy HD-2D Shader (ZERO extra FBO bloom passes!)
        try {
            if (scene.game.renderer.type === Phaser.WEBGL) {
                const renderer = scene.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
                if (renderer.pipelines && !renderer.pipelines.has('HD2DPostFX')) {
                    renderer.pipelines.addPostPipeline('HD2DPostFX', HD2DPostFXPipeline);
                }
                scene.cameras.main.setPostPipeline('HD2DPostFX');
                const pipe = scene.cameras.main.getPostPipeline('HD2DPostFX');
                this.hd2dFx = (Array.isArray(pipe) ? pipe[0] : pipe) as HD2DPostFXPipeline;
            }
        } catch {
            // Graceful fallback if GPU/driver lacks postFX pipeline support
        }

        // 3. Diagonal HD-2D God Rays (ADD blend) + Slow Floating Pollen/Dust Motes
        for (let i = 0; i < 4; i++) {
            const ray = scene.add
                .image(startPxX + (i - 1.5) * 110, startPxY - 40, 'soft_god_ray')
                .setAngle(-26)
                .setScale(1.3 + (i % 2) * 0.4, 1.7)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setDepth(8960)
                .setAlpha(0);
            this.godRays.push(ray);
        }
        for (let i = 0; i < 14; i++) {
            const mx = startPxX + Phaser.Math.Between(-210, 210);
            const my = startPxY + Phaser.Math.Between(-150, 150);
            const dot = scene.add.circle(mx, my, Phaser.Math.FloatBetween(0.9, 1.5), 0xfff3c4, 0).setDepth(8955).setBlendMode(Phaser.BlendModes.ADD);
            this.pollenMotes.push({
                dot,
                x: mx,
                y: my,
                vx: Phaser.Math.FloatBetween(3, 8),
                vy: Phaser.Math.FloatBetween(-3, 3),
                phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
            });
        }

        // 4. Warm Daytime Additive Sunwash + Soft Morning Mist overlays (camera-locked)
        this.sunwashOverlay = scene.add
            .rectangle(scene.scale.width / 2, scene.scale.height / 2, scene.scale.width * 2, scene.scale.height * 2, 0xfff2cc, 0)
            .setOrigin(0.5)
            .setScrollFactor(0)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(8935);

        this.mistOverlay = scene.add
            .rectangle(scene.scale.width / 2, scene.scale.height / 2, scene.scale.width * 2, scene.scale.height * 2, 0xfce7f3, 0)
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

    /** Creates a soft diagonal sunbeam texture ('soft_god_ray') once for morning & golden-hour God Rays! */
    static ensureGodRayTexture(scene: Phaser.Scene) {
        if (scene.textures.exists('soft_god_ray')) return;
        const w = 72;
        const h = 260;
        const canvasTex = scene.textures.createCanvas('soft_god_ray', w, h);
        if (!canvasTex) return;
        const ctx = canvasTex.getContext();
        const hGrad = ctx.createLinearGradient(0, 0, w, 0);
        hGrad.addColorStop(0.0, 'rgba(255, 232, 170, 0.0)');
        hGrad.addColorStop(0.5, 'rgba(255, 235, 180, 0.28)');
        hGrad.addColorStop(1.0, 'rgba(255, 232, 170, 0.0)');
        ctx.fillStyle = hGrad;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'destination-in';
        const vGrad = ctx.createLinearGradient(0, 0, 0, h);
        vGrad.addColorStop(0.0, 'rgba(255,255,255,0.0)');
        vGrad.addColorStop(0.25, 'rgba(255,255,255,0.95)');
        vGrad.addColorStop(0.85, 'rgba(255,255,255,0.35)');
        vGrad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
        ctx.fillStyle = vGrad;
        ctx.fillRect(0, 0, w, h);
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

    /** Vibrant HD-2D Color Grading: Day 100% Bright -> Golden Hour (#FFB86C/#9E7BB5) -> Vibrant Cobalt Night (#233B6E, NEVER black!) -> Rain (#76B4D6)! */
    static getSkyTint(hour: number, weather: string, day: number = 1): { color: number; alpha: number } {
        let color = 0x233b6e;
        let alpha = 0;
        if (hour >= 5.0 && hour < 7.6) {
            const t = (hour - 5.0) / 2.6;
            color = t < 0.45 ? 0x5c8aff : 0xffc6a8;
            alpha = t < 0.45 ? 0.20 * (1 - t * 1.6) + 0.06 : 0.08 * (1 - (t - 0.45) / 0.55);
        } else if (hour >= 16.2 && hour < 19.3) {
            const t = (hour - 16.2) / 3.1;
            color = t < 0.58 ? 0xffb86c : 0x9e7bb5;
            alpha = t < 0.58 ? t * 0.22 : 0.14 + (t - 0.58) * 0.26;
        } else if (hour >= 19.3 || hour < 5.0) {
            // Vibrant Cobalt Night (#233B6E) — combined with shader Cobalt multiply stays cleanly <= 42%, never black!
            color = 0x233b6e;
            alpha = 0.24;
        } else {
            // Daytime: 100% bright vibrant!
            const s = LivingAtmosphere.getSeason(day);
            if (s === 'autumn') {
                color = 0xffb86c;
                alpha = 0.04;
            } else if (s === 'winter') {
                color = 0x93c5fd;
                alpha = 0.05;
            }
        }
        if (weather === 'rain') {
            color = 0x76b4d6;
            alpha = Math.max(alpha, 0.14);
        } else if (weather === 'storm') {
            color = 0x233b6e;
            alpha = Math.max(alpha, 0.24);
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
            this.cachedShadowCasters = [];
            for (const e of nearbyEntities) {
                // Viewport cull: only process lights/shadows/flowers actually visible near camera (O(1) bounded!)
                if (Math.abs(e.x - playerGridX) > 13 || Math.abs(e.y - playerGridY) > 9) continue;
                const d = e.definition_id;
                const ex = e.x * this.tileSize + 16;
                const ey = e.y * this.tileSize + 16;
                const canAddShadow = this.cachedShadowCasters.length < 40;
                if (d.includes('torch') || d.includes('campfire')) {
                    this.cachedLights.push({ x: ex, y: ey - 6, kind: 'fire' });
                } else if (d.includes('lamp')) {
                    this.cachedLights.push({ x: ex, y: ey - 16, kind: 'lamp' });
                    if (canAddShadow) this.cachedShadowCasters.push({ x: ex, y: ey + 12, rx: 6, ry: 3, tall: true, gx: e.x, gy: e.y });
                } else if (
                    d.includes('house') ||
                    d.includes('cottage') ||
                    d.includes('shop') ||
                    d.includes('clinic') ||
                    d.includes('city_') ||
                    d.includes('cafe')
                ) {
                    this.cachedLights.push({ x: ex, y: ey - 10, kind: 'window' });
                    if (canAddShadow) this.cachedShadowCasters.push({ x: ex - 10, y: ey + 12, rx: 38, ry: 12, tall: true, gx: e.x, gy: e.y });
                } else if (d.includes('tree')) {
                    if (canAddShadow) {
                        const giant = d.includes('giant');
                        this.cachedShadowCasters.push({
                            x: giant ? ex + 16 : ex,
                            y: ey + 12,
                            rx: giant ? 22 : 13,
                            ry: giant ? 8 : 5,
                            tall: true,
                            gx: e.x,
                            gy: e.y,
                        });
                    }
                } else if (d.includes('rock') || d.includes('iron')) {
                    if (canAddShadow) this.cachedShadowCasters.push({ x: ex, y: ey + 11, rx: 10, ry: 4, tall: false, gx: e.x, gy: e.y });
                } else if (d.includes('fence')) {
                    if (canAddShadow) this.cachedShadowCasters.push({ x: ex, y: ey + 12, rx: 11, ry: 3.5, tall: false, gx: e.x, gy: e.y });
                } else if (d.includes('flower')) {
                    if (this.cachedFlowerTiles.length < 16) this.cachedFlowerTiles.push({ x: ex, y: ey });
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

        // 2. Drive Custom Vibrant HD-2D WebGL Post-FX & Shared Sprite Pipeline Uniforms
        if (this.hd2dFx) {
            const dawnMix = hour >= 5.0 && hour <= 7.8 ? Math.sin(((hour - 5.0) / 2.8) * Math.PI) : 0;
            const duskMix = hour >= 16.0 && hour <= 19.4 ? Math.sin(((hour - 16.0) / 3.4) * Math.PI) : 0;
            const nightMix = LivingAtmosphere.getNightLightFactor(hour);
            this.hd2dFx.dawnMix = dawnMix;
            this.hd2dFx.duskMix = duskMix;
            this.hd2dFx.nightMix = nightMix;
            this.hd2dFx.rainMix = weather === 'rain' || weather === 'storm' ? 1.0 : 0.0;
            this.hd2dFx.bloomStrength = 0.34 + duskMix * 0.22 + nightMix * 0.28;
            this.hd2dFx.dofStrength = 0.78;
            this.hd2dFx.vignette = 0.21 + nightMix * 0.12;
            const wv = cam.worldView;
            this.hd2dFx.camViewX = wv.x;
            this.hd2dFx.camViewY = wv.y;
            this.hd2dFx.camViewW = Math.max(1, wv.width);
            this.hd2dFx.camViewH = Math.max(1, wv.height);

            // Natural weather-driven sky cloud-cover cycle (clear days stay mostly bright & open!)
            const skyWave = 0.5 + 0.5 * Math.sin(hour * 0.65 + day * 1.9);
            const targetCloudCover =
                weather === 'storm'
                    ? 0.95
                    : weather === 'rain'
                      ? 0.84
                      : weather === 'cloudy'
                        ? 0.52 + skyWave * 0.14
                        : weather === 'breeze'
                          ? 0.12 + skyWave * 0.14
                          : 0.08 + skyWave * 0.16;
            this.hd2dFx.cloudCover += (targetCloudCover - this.hd2dFx.cloudCover) * Math.min(1, dt * 1.2);
        }
        if (this.scene.game.renderer.type === Phaser.WEBGL) {
            const renderer = this.scene.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
            const spPipe = renderer.pipelines?.get('HD2DSprite') as HD2DSpritePipeline | undefined;
            spPipe?.syncEnvironment(hour, weather);
        }

        // Dynamic Time-of-Day & Weather Ambient Mist:
        // - Early morning sunrise (05:00-08:15): soft peach-blue morning dew mist that lifts with the sun
        // - Late afternoon sunset (16:15-19:15): warm golden-apricot evening haze
        // - Rain / Storm: cool valley mist overlay
        const isSunsetHaze = hour >= 16.25 && hour <= 19.2;
        const isRainHaze = weather === 'rain' || weather === 'storm';
        let wantMist = 0;
        let mistColor = 0xe0f2fe;
        if (isRainHaze) {
            wantMist = weather === 'storm' ? 0.12 : 0.08;
            mistColor = 0xb8d4e8;
        } else if (isMorningMist) {
            wantMist = 0.10 * Math.sin(((hour - 5.2) / 3.0) * Math.PI);
            mistColor = hour < 6.5 ? 0xfce7f3 : 0xe0f2fe;
        } else if (isSunsetHaze) {
            wantMist = 0.07 * Math.sin(((hour - 16.25) / 2.95) * Math.PI);
            mistColor = 0xffedd5;
        }
        this.mistOverlay.setFillStyle(mistColor);
        this.mistOverlay.setAlpha(wantMist);
        // Disable yellow sunwash overlay when HD2D shader is active so midday stays pure crisp 6500K daylight (not afternoon yellow!)
        this.sunwashOverlay.setAlpha(this.hd2dFx ? 0 : isSunnyDay ? 0.015 : 0);

        const isRayWindow = weather !== 'rain' && weather !== 'storm' && ((hour >= 5.5 && hour <= 10.2) || (hour >= 15.8 && hour <= 19.0));
        const rayPeak = isRayWindow
            ? hour < 12
                ? Math.sin(((hour - 5.5) / 4.7) * Math.PI)
                : Math.sin(((hour - 15.8) / 3.2) * Math.PI)
            : 0;
        // Crisp clean white-sky sunbeams in morning/day, warm golden-amber ONLY at late afternoon/sunset!
        const rayTint = hour >= 15.8 ? 0xffb36b : hour < 7.2 ? 0xffe8c2 : 0xf0f9ff;
        // Anchor each sunbeam to a FIXED world coordinate (tall trees/buildings or fixed 320px world grid landmarks — ZERO camera following!)
        const tallAnchors = this.cachedShadowCasters.filter((s) => s.tall && ((s.gx * 7 + s.gy * 13) & 3) === 0);
        const baseCellX = Math.floor(cx / 320) * 320;
        const baseCellY = Math.floor(cy / 280) * 280;
        for (let i = 0; i < this.godRays.length; i++) {
            const ray = this.godRays[i];
            if (rayPeak <= 0.01) {
                ray.setAlpha(0);
                continue;
            }
            let wx: number;
            let wy: number;
            if (i < tallAnchors.length) {
                // Falls directly onto a specific tree canopy or building roof in the world!
                wx = tallAnchors[i].x;
                wy = tallAnchors[i].y - 54;
            } else {
                // Fixed deterministic world-grid meadow clearing coordinate!
                const cellX = baseCellX + ((i % 2) * 320 - 160);
                const cellY = baseCellY + (Math.floor(i / 2) * 280 - 140);
                const h = Math.abs(Math.imul(cellX, 374761) ^ Math.imul(cellY, 668265));
                wx = cellX + (h % 140) - 70;
                wy = cellY + ((h >>> 8) % 110) - 55;
            }
            const shimmer = 0.85 + 0.15 * Math.sin(this.elapsed * 0.8 + wx * 0.02);
            ray.setPosition(wx, wy)
                .setTint(rayTint)
                .setAlpha(rayPeak * 0.18 * shimmer);
        }

        const showPollen = !isNight && weather !== 'rain' && weather !== 'storm';
        for (const pm of this.pollenMotes) {
            if (!showPollen) {
                pm.dot.setAlpha(0);
                continue;
            }
            pm.x += pm.vx * dt;
            pm.y += (pm.vy + Math.sin(this.elapsed * 1.4 + pm.phase) * 3.5) * dt;
            if (Math.abs(pm.x - cx) > 230 || Math.abs(pm.y - cy) > 175) {
                pm.x = cx + Phaser.Math.Between(-210, 210);
                pm.y = cy + Phaser.Math.Between(-150, 150);
            }
            const pAlpha = 0.22 + 0.30 * (0.5 + 0.5 * Math.sin(this.elapsed * 2.0 + pm.phase));
            pm.dot.setPosition(pm.x, pm.y).setAlpha(pAlpha);
        }

        // 2.5. Grounded Contact Ambient Occlusion + Crisp Sun-Angle Skewed Shadows & Wavy Water Reflections!
        this.shadowGfx.clear();
        this.reflectionGfx.clear();
        if (!isNight && weather !== 'storm') {
            // Sun moves East -> West (hour 6..18.5): shadows lean West in morning, compact at noon, stretch East with deep indigo/purple tint at dusk!
            const sunDelta = Phaser.Math.Clamp((hour - 12.2) / 6.2, -1, 1);
            const skewX = sunDelta * 22;
            const stretchX = 1.12 + Math.abs(sunDelta) * 0.72;
            const isGolden = hour >= 16.0;
            const shadowCol = isGolden ? 0x322048 : 0x1e2b42; // Rich painterly deep indigo-slate (deep plum at golden hour)
            const castAlpha = weather === 'rain' ? 0.17 : isGolden ? 0.36 : 0.32;
            const aoAlpha = weather === 'rain' ? 0.26 : 0.41;

            for (const sc of this.cachedShadowCasters) {
                // Deep grounded Contact AO directly beneath base so nothing ever floats
                this.shadowGfx.fillStyle(0x141d2e, aoAlpha);
                if (sc.rx >= 30) {
                    this.shadowGfx.fillRoundedRect(sc.x - sc.rx * 0.96, sc.y - 6, sc.rx * 1.92, 14, 4);
                } else {
                    this.shadowGfx.fillEllipse(sc.x, sc.y + 1, sc.rx * 1.72, sc.ry * 1.62);
                }

                // Crisp Cinematic Diagonal Cast Shadow skewed by sun hour
                this.shadowGfx.fillStyle(shadowCol, castAlpha);
                const off = sc.tall ? skewX : skewX * 0.58;
                if (sc.rx >= 30) {
                    const bx = sc.x - sc.rx * 0.94;
                    const bw = sc.rx * 1.88;
                    const sy = sc.y + 2;
                    const dy = 17 + Math.abs(sunDelta) * 10;
                    this.shadowGfx.beginPath();
                    this.shadowGfx.moveTo(bx, sy);
                    this.shadowGfx.lineTo(bx + bw, sy);
                    this.shadowGfx.lineTo(bx + bw + off * 1.38, sy + dy);
                    this.shadowGfx.lineTo(bx + off * 1.38, sy + dy);
                    this.shadowGfx.closePath();
                    this.shadowGfx.fillPath();
                } else {
                    const w = sc.rx * 2 * (sc.tall ? stretchX : 1.24);
                    this.shadowGfx.fillEllipse(sc.x + off, sc.y + 3, w, sc.ry * 2.25);
                }

                // Wavy inverted reflection if a shoreline tree stands right above water!
                if (sc.tall && sc.rx <= 24) {
                    const belowTile = getTileAt(sc.gx, sc.gy + 1);
                    if (belowTile === 1 || belowTile === 5) {
                        const wave = Math.sin(this.elapsed * 3.6 + sc.gx) * 2.5;
                        this.reflectionGfx.fillStyle(0x28748a, 0.22);
                        this.reflectionGfx.fillEllipse(sc.x + wave, sc.y + 15, sc.rx * 1.5, 16);
                    }
                }
            }
        }
        const tileBelowPlayer = getTileAt(playerGridX, playerGridY + 1);
        if (tileBelowPlayer === 1 || tileBelowPlayer === 5) {
            const pWave = Math.sin(this.elapsed * 4.2) * 2.2;
            this.reflectionGfx.fillStyle(0x28748a, 0.22);
            this.reflectionGfx.fillEllipse(playerPxX + pWave, playerPxY + 13, 13, 17);
        }
        // Sparkling turquoise water highlights (#C4F6FF) & star-glints!
        for (let i = 0; i < Math.min(12, this.cachedWaterTiles.length); i++) {
            const wt = this.cachedWaterTiles[i];
            const sh = 0.5 + 0.5 * Math.sin(this.elapsed * 3.2 + i * 1.9);
            if (sh > 0.58) {
                const col = isNight ? 0x7ce8ff : hour >= 16.0 ? 0xffe082 : 0xc4f6ff;
                const sx = wt.x - 4 + Math.sin(this.elapsed * 2 + i) * 6;
                const sy = wt.y - 2 + Math.cos(this.elapsed * 1.6 + i) * 3;
                const a = (sh - 0.58) * 1.85;
                this.reflectionGfx.fillStyle(col, Math.min(0.95, a));
                this.reflectionGfx.fillRect(sx, sy, 5, 1.4);
                if (sh > 0.86) {
                    // Crisp 4-point HD-2D water sparkle glint
                    this.reflectionGfx.fillRect(sx + 2, sy - 2, 1.2, 5.4);
                }
            }
        }

        // 3. Drifting Daytime Cloud Shadows (Canvas fallback only — WebGL uses organic world-anchored GPU cloud shadows!)
        const showFallbackClouds = isSunnyDay && !this.hd2dFx;
        for (const cl of this.clouds) {
            cl.rect.setVisible(showFallbackClouds);
            if (!showFallbackClouds) continue;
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

            // Night-only warm glowing house windows & door lantern (#FFE082) — 100% OFF by day!
            if (lp.kind === 'window' && nightFactor > 0.05) {
                this.lightGfx.fillStyle(0xffe082, nightFactor * 0.72);
                // Left & right window panes + brass door lantern glow
                this.lightGfx.fillRoundedRect(lp.x - 36, lp.y - 16, 15, 15, 2);
                this.lightGfx.fillRoundedRect(lp.x + 22, lp.y - 16, 15, 15, 2);
                this.lightGfx.fillCircle(lp.x + 15, lp.y - 6, 3.5);
            }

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
        try {
            this.scene.cameras?.main?.removePostPipeline('HD2DPostFX');
        } catch {
            // ignore
        }
        this.hd2dFx = null;
        this.lightGfx.destroy();
        this.shadowGfx.destroy();
        this.reflectionGfx.destroy();
        this.haloContainer.destroy();
        for (const r of this.godRays) r.destroy();
        for (const p of this.pollenMotes) p.dot.destroy();
        this.sunwashOverlay.destroy();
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
