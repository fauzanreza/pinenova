import * as Phaser from 'phaser';

const HD2D_SPRITE_FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform sampler2D uMainSampler[%count%];
uniform vec2 uRimDir;
uniform vec3 uRimColor;
uniform float uRimStrength;
uniform vec3 uGradeTint;
uniform float uGradeMix;

varying vec2 outTexCoord;
varying float outTexId;
varying float outTintEffect;
varying vec4 outTint;

void main() {
    vec4 texture;
    %forloop%

    if (texture.a < 0.05) {
        discard;
    }

    vec4 texel = vec4(outTint.bgr * outTint.a, outTint.a);
    vec4 color = texture * texel;
    if (outTintEffect == 1.0) {
        color.rgb = mix(texture.rgb, outTint.bgr * outTint.a, texture.a);
    } else if (outTintEffect == 2.0) {
        color = texel;
    }

    // Auto 1-pixel Rim Light detection on light-facing silhouette edge
    if (uRimStrength > 0.01) {
        vec2 stepUv = uRimDir * 0.0075;
        vec2 sampleUv = outTexCoord + stepUv;
        float neighborAlpha = 0.0;
        if (sampleUv.x >= 0.0 && sampleUv.x <= 1.0 && sampleUv.y >= 0.0 && sampleUv.y <= 1.0) {
            // Fast check via main sampler 0 when single-bound or smooth edge approximation
            vec4 nTex;
            vec2 saved = outTexCoord;
            neighborAlpha = texture2D(uMainSampler[0], sampleUv).a;
        }
        float isEdge = step(neighborAlpha, 0.25) * step(0.5, texture.a);
        color.rgb = mix(color.rgb, uRimColor, isEdge * uRimStrength);
    }

    // Automatic Palette Harmony Grade (Day 100% vibrant, Dusk Golden, Night Vibrant Cobalt, Rain #76B4D6)
    if (uGradeMix > 0.005) {
        vec3 graded = color.rgb * uGradeTint;
        color.rgb = mix(color.rgb, graded, uGradeMix);
    }

    gl_FragColor = color;
}
`;

/**
 * HD2DSpritePipeline — Single shared MultiPipeline for all sprites
 * (Player, NPCs, Custom 128x192 Skins, Trees, Buildings & JSON Mod Assets).
 * Zero per-object shaders — one shared WebGL pipeline at 60 FPS!
 */
export class HD2DSpritePipeline extends Phaser.Renderer.WebGL.Pipelines.MultiPipeline {
    public rimDirX = -1.0;
    public rimDirY = -0.6;
    public rimColor: [number, number, number] = [1.0, 0.878, 0.51]; // #FFE082 warm gold
    public rimStrength = 0.0;
    public gradeTint: [number, number, number] = [1.0, 1.0, 1.0];
    public gradeMix = 0.0;

    constructor(game: Phaser.Game) {
        super({
            game,
            name: 'HD2DSprite',
            fragShader: HD2D_SPRITE_FRAG,
        });
    }

    onBind(): void {
        super.onBind();
        this.set2f('uRimDir', this.rimDirX, this.rimDirY);
        this.set3f('uRimColor', this.rimColor[0], this.rimColor[1], this.rimColor[2]);
        this.set1f('uRimStrength', this.rimStrength);
        this.set3f('uGradeTint', this.gradeTint[0], this.gradeTint[1], this.gradeTint[2]);
        this.set1f('uGradeMix', this.gradeMix);
    }

    /** Updates global sprite rim-light & palette harmony from time-of-day & weather (called once/frame). */
    public syncEnvironment(hour: number, weather: string): void {
        const isDusk = hour >= 16.0 && hour <= 19.2;
        const isNight = hour > 19.2 || hour < 5.4;
        const isDawn = hour >= 5.4 && hour <= 7.8;

        if (isNight) {
            // Cool cyan rim light (#7CE8FF) + Vibrant Cobalt harmony (#2B5CE6 / #233B6E, max 32% on sprites)
            this.rimColor = [0.486, 0.910, 1.0];
            this.rimStrength = 0.42;
            this.rimDirX = -0.8;
            this.rimDirY = -1.0;
            this.gradeTint = [0.58, 0.72, 1.0];
            this.gradeMix = 0.28;
        } else if (isDusk) {
            // Warm Golden Hour rim light (#FFE082) + #FFB86C warm harmony
            const peak = Math.sin(((hour - 16.0) / 3.2) * Math.PI);
            this.rimColor = [1.0, 0.878, 0.510];
            this.rimStrength = 0.48 * peak;
            this.rimDirX = 1.0;
            this.rimDirY = -0.5;
            this.gradeTint = [1.0, 0.82, 0.62];
            this.gradeMix = 0.24 * peak;
        } else if (isDawn) {
            const peak = Math.sin(((hour - 5.4) / 2.4) * Math.PI);
            this.rimColor = [1.0, 0.878, 0.510];
            this.rimStrength = 0.32 * peak;
            this.rimDirX = -1.0;
            this.rimDirY = -0.5;
            this.gradeTint = [1.0, 0.94, 0.90];
            this.gradeMix = 0.14 * peak;
        } else {
            // Siang (Daytime): 100% bright vibrant! Subtle warm sunlit top rim
            this.rimColor = [1.0, 0.94, 0.72];
            this.rimStrength = 0.12;
            this.rimDirX = -0.7;
            this.rimDirY = -1.0;
            this.gradeTint = [1.0, 1.0, 1.0];
            this.gradeMix = 0.0;
        }

        if (weather === 'rain' || weather === 'storm') {
            // Rain harmony (#76B4D6, 18%)
            this.gradeTint = [0.68, 0.84, 0.94];
            this.gradeMix = Math.max(this.gradeMix, 0.18);
            this.rimStrength *= 0.4;
        }
    }
}

export interface HD2DEntityOptions {
    castShadow?: boolean;
    contactShadow?: boolean;
    contactWidth?: number;
    contactHeight?: number;
    shadowOffsetY?: number;
    enableRimPipeline?: boolean;
}

export interface HD2DEntityHandle {
    castShadow?: Phaser.GameObjects.Image;
    contactShadow?: Phaser.GameObjects.Ellipse;
    update: (sunDelta: number, shadowAlpha: number, tintColor?: number, contactAlpha?: number) => void;
    destroy: () => void;
}

// Object pools for zero-GC shadow reuse across infinite chunk streaming!
const castShadowPool: Phaser.GameObjects.Image[] = [];
const contactShadowPool: Phaser.GameObjects.Ellipse[] = [];

/**
 * attachHD2DEntity(sprite, options) — Unified Auto HD-2D helper for ANY sprite
 * (Player, NPCs, Custom 128x192 Skins, Trees, Buildings & JSON Mod Assets).
 * Adds pooled Dynamic Cast Shadow (#4A6580, alpha 0.30) + soft Contact Shadow
 * + shared HD2DSpritePipeline without modifying original PNG files!
 */
export function attachHD2DEntity(
    scene: Phaser.Scene,
    sprite: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image,
    options: HD2DEntityOptions = {}
): HD2DEntityHandle {
    const {
        castShadow = true,
        contactShadow = true,
        contactWidth = 18,
        contactHeight = 6,
        shadowOffsetY = 0,
        enableRimPipeline = false,
    } = options;

    if (enableRimPipeline && scene.game.renderer.type === Phaser.WEBGL) {
        try {
            const renderer = scene.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
            if (renderer.pipelines && renderer.pipelines.has('HD2DSprite')) {
                sprite.setPipeline('HD2DSprite');
            }
        } catch {
            // Safe fallback
        }
    }

    let castImg: Phaser.GameObjects.Image | undefined;
    if (castShadow) {
        const pooled = castShadowPool.pop();
        if (pooled && pooled.scene === scene) {
            castImg = pooled
                .setTexture(sprite.texture.key, sprite.frame?.name)
                .setPosition(sprite.x, sprite.y + shadowOffsetY)
                .setActive(true)
                .setVisible(true);
        } else {
            castImg = scene.add.image(sprite.x, sprite.y + shadowOffsetY, sprite.texture.key, sprite.frame?.name);
        }
        castImg
            .setOrigin(0.5, 1.0)
            .setTintFill(0x1e2b42)
            .setAlpha(0.44)
            .setScale(sprite.scaleX, -Math.abs(sprite.scaleY) * 0.46)
            .setDepth(-465);
    }

    let contactEll: Phaser.GameObjects.Ellipse | undefined;
    if (contactShadow) {
        const pooled = contactShadowPool.pop();
        if (pooled && pooled.scene === scene) {
            contactEll = pooled
                .setPosition(sprite.x, sprite.y + shadowOffsetY)
                .setSize(contactWidth, contactHeight)
                .setFillStyle(0x162032, 0.54)
                .setActive(true)
                .setVisible(true);
        } else {
            contactEll = scene.add.ellipse(sprite.x, sprite.y + shadowOffsetY, contactWidth, contactHeight, 0x162032, 0.54);
        }
        contactEll.setDepth(-462);
    }

    let lastContactAlpha = -1;
    let lastTintColor = -1;
    let lastPosX = Number.NaN;
    let lastPosY = Number.NaN;
    let lastSunDelta = Number.NaN;
    let lastShadowAlpha = -1;

    const update = (sunDelta: number, shadowAlpha: number, tintColor: number = 0x1e2b42, contactAlpha: number = 0.54) => {
        if (!sprite.active || !sprite.visible) {
            castImg?.setVisible(false);
            contactEll?.setVisible(false);
            return;
        }
        const sx = sprite.x;
        const sy = sprite.y + shadowOffsetY;
        const moved = sx !== lastPosX || sy !== lastPosY;
        const sunChanged = Math.abs(sunDelta - lastSunDelta) > 0.004 || Math.abs(shadowAlpha - lastShadowAlpha) > 0.005;

        if (contactEll) {
            if (!contactEll.visible) contactEll.setVisible(true);
            if (moved) contactEll.setPosition(sx, sy);
            if (Math.abs(contactAlpha - lastContactAlpha) > 0.005) {
                contactEll.setFillStyle(0x162032, contactAlpha);
                lastContactAlpha = contactAlpha;
            }
        }
        if (castImg) {
            const vis = shadowAlpha > 0.02;
            if (castImg.visible !== vis) castImg.setVisible(vis);
            if (vis) {
                const texChanged =
                    castImg.texture.key !== sprite.texture.key || castImg.frame.name !== sprite.frame.name;
                if (texChanged) {
                    castImg.setTexture(sprite.texture.key, sprite.frame?.name);
                }
                if (tintColor !== lastTintColor) {
                    castImg.setTintFill(tintColor);
                    lastTintColor = tintColor;
                }
                if (moved || sunChanged || texChanged) {
                    const skewAngle = Phaser.Math.Clamp(sunDelta * 30, -32, 32);
                    castImg
                        .setPosition(sx + sunDelta * 8, sy)
                        .setAngle(skewAngle)
                        .setFlipX(sprite.flipX)
                        .setScale(sprite.scaleX * (1 + Math.abs(sunDelta) * 0.18), -Math.abs(sprite.scaleY) * 0.46)
                        .setAlpha(shadowAlpha);
                }
            }
        }
        lastPosX = sx;
        lastPosY = sy;
        lastSunDelta = sunDelta;
        lastShadowAlpha = shadowAlpha;
    };

    const destroy = () => {
        if (castImg) {
            if (castShadowPool.length < 256 && castImg.scene) {
                castImg.setVisible(false).setActive(false);
                castShadowPool.push(castImg);
            } else {
                castImg.destroy();
            }
        }
        if (contactEll) {
            if (contactShadowPool.length < 256 && contactEll.scene) {
                contactEll.setVisible(false).setActive(false);
                contactShadowPool.push(contactEll);
            } else {
                contactEll.destroy();
            }
        }
    };

    return { castShadow: castImg, contactShadow: contactEll, update, destroy };
}
