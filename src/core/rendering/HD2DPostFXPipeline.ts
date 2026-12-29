import * as Phaser from 'phaser';

const HD2D_FRAG_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform sampler2D uMainSampler;
uniform vec2 uResolution;
uniform vec4 uCamWorldView; // (worldView.x, worldView.y, worldView.width, worldView.height) — 100% world-locked!
uniform float uTime;
uniform float uDofStrength;
uniform float uBloomStrength;
uniform float uVignette;
uniform float uNightMix;
uniform float uDuskMix;
uniform float uDawnMix;
uniform float uRainMix;
uniform float uCloudCover;

varying vec2 outTexCoord;

// Ultra-fast 3-octave billowing cumulus cloud noise (zero extra texture fetches, O(1) GPU!)
float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

float smoothNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float cloudField(vec2 p) {
    float n1 = smoothNoise(p);
    float n2 = smoothNoise(p * 2.20 + vec2(4.7, -2.3));
    float n3 = smoothNoise(p * 4.60 + vec2(-1.9, 6.1));
    return n1 * 0.57 + n2 * 0.29 + n3 * 0.14;
}

void main() {
    vec2 uv = outTexCoord;
    vec2 texel = 1.0 / max(uResolution, vec2(1.0));

    // Exact 1:1 world-pixel coordinate of this fragment (WebGL Y-flipped to match Phaser world Y)
    vec2 worldPx = uCamWorldView.xy + vec2(uv.x, 1.0 - uv.y) * uCamWorldView.zw;

    // Ultra-fast 5-tap kernel (locked 60 FPS on low-end GPUs!)
    float topBlur = smoothstep(0.25, 0.0, uv.y);
    float botBlur = smoothstep(0.78, 1.0, uv.y);
    float dofMask = max(topBlur, botBlur) * uDofStrength;

    float rad = mix(2.2, 5.0, dofMask);
    vec2 d1 = vec2(rad, rad) * texel;
    vec2 d2 = vec2(rad, -rad) * texel;

    vec4 base = texture2D(uMainSampler, uv);
    vec3 s1 = texture2D(uMainSampler, clamp(uv + d1, 0.001, 0.999)).rgb;
    vec3 s2 = texture2D(uMainSampler, clamp(uv - d1, 0.001, 0.999)).rgb;
    vec3 s3 = texture2D(uMainSampler, clamp(uv + d2, 0.001, 0.999)).rgb;
    vec3 s4 = texture2D(uMainSampler, clamp(uv - d2, 0.001, 0.999)).rgb;
    vec3 blurCol = (s1 + s2 + s3 + s4) * 0.25;

    // 1. Optical Tilt-Shift Miniature Blur
    vec3 col = mix(base.rgb, mix(base.rgb, blurCol, 0.76), dofMask);

    // 2. Clean Photographic Soft Glow Bloom
    vec3 brightGlow = max(blurCol - mix(0.62, 0.48, uDuskMix + uNightMix * 0.7), 0.0);
    vec3 glowTint = mix(vec3(0.99, 1.02, 0.94), vec3(1.10, 0.86, 0.56), uDuskMix);
    glowTint = mix(glowTint, vec3(0.74, 0.92, 1.15), uNightMix * 0.65);
    col += brightGlow * glowTint * uBloomStrength;

    // 3. WEATHER-DRIVEN SPACIOUS CLOUD SHADOWS (bright sunny days stay wide open & bright!)
    float daylight = 1.0 - uNightMix;
    float inSunGap = 1.0;
    if (daylight > 0.02) {
        // Balanced cloud spacing (0.00205) so clouds are clearly present while keeping wide sunlit clearings
        vec2 cloudPos = worldPx * 0.00205 + vec2(-uTime * 0.048, uTime * 0.015);
        float cVal = cloudField(cloudPos);

        // Weather-driven coverage (+25% fuller clouds on clear days, still bright & airy!)
        float threshold = mix(0.525, 0.30, clamp(uCloudCover, 0.0, 1.0));
        float inCloud = smoothstep(threshold - 0.068, threshold + 0.068, cVal);
        inSunGap = 1.0 - inCloud;

        // Soft, airy cloud shade (never makes midday look like afternoon/evening!)
        vec3 dayCloudShade = vec3(0.66, 0.76, 0.73);
        vec3 dawnCloudShade = vec3(0.64, 0.72, 0.82);
        vec3 duskCloudShade = vec3(0.58, 0.56, 0.76);
        vec3 cloudShadowTint = mix(dayCloudShade, dawnCloudShade, uDawnMix);
        cloudShadowTint = mix(cloudShadowTint, duskCloudShade, uDuskMix);
        float shadeOpacity = mix(0.54, 0.72, clamp(uCloudCover, 0.0, 1.0));
        col = mix(col, col * cloudShadowTint, inCloud * shadeOpacity * daylight);

        // Bright sunlit meadow warmth in wide open clearings (crisp noon, rose-gold dawn, honey sunset)
        float sunStrength = (1.0 - uRainMix * 0.88) * daylight;
        vec3 daySunMult = vec3(1.06, 1.09, 0.90);
        vec3 dawnSunMult = vec3(1.08, 1.01, 0.92);
        vec3 duskSunMult = vec3(1.14, 0.92, 0.66);
        vec3 sunMult = mix(daySunMult, dawnSunMult, uDawnMix);
        sunMult = mix(sunMult, duskSunMult, uDuskMix);

        vec3 daySunLift = vec3(0.020, 0.026, 0.004);
        vec3 dawnSunLift = vec3(0.026, 0.016, 0.012);
        vec3 duskSunLift = vec3(0.030, 0.016, 0.004);
        vec3 sunLift = mix(daySunLift, dawnSunLift, uDawnMix);
        sunLift = mix(sunLift, duskSunLift, uDuskMix);
        col = mix(col, col * sunMult + sunLift, inSunGap * 0.72 * sunStrength);
    } else {
        // Subtle moonlit cloud dapple at night
        vec2 nightCloudPos = worldPx * 0.0020 + vec2(-uTime * 0.036, uTime * 0.012);
        float nc = smoothstep(0.50, 0.64, cloudField(nightCloudPos));
        col *= mix(1.04, 0.88, nc);
    }

    // 4. Time-of-Day & Weather Aerial Horizon Mist (early sunrise rose, crisp noon sky, golden sunset haze, rainy mist)
    float horizonMask = smoothstep(mix(0.30, 0.44, max(uDawnMix, max(uDuskMix, uRainMix))), 0.0, uv.y);
    vec3 dayHorizon = vec3(0.84, 0.93, 0.99);    // Crisp sunlit sky blue
    vec3 dawnHorizon = vec3(0.98, 0.84, 0.80);   // Warm peach-rose sunrise mist
    vec3 duskHorizon = vec3(0.98, 0.69, 0.44);   // Rich amber-apricot sunset glow
    vec3 nightHorizon = vec3(0.19, 0.35, 0.65);  // Serene moonlit Prussian-cobalt
    vec3 rainHorizon = vec3(0.68, 0.78, 0.84);   // Cool rainy valley fog

    vec3 horizonCol = dayHorizon;
    horizonCol = mix(horizonCol, dawnHorizon, uDawnMix);
    horizonCol = mix(horizonCol, duskHorizon, uDuskMix);
    horizonCol = mix(horizonCol, nightHorizon, uNightMix);
    horizonCol = mix(horizonCol, rainHorizon, uRainMix * 0.75);
    float horizonAlpha = mix(0.11, 0.24, max(uDawnMix * 0.85, max(uDuskMix, uNightMix)));
    horizonAlpha = max(horizonAlpha, uRainMix * 0.20);
    col = mix(col, horizonCol, horizonMask * horizonAlpha);

    // 5. 100% WORLD-LOCKED Sunbeams falling onto fixed ground & buildings inside sunlit clearings!
    float rayMask = (1.0 - uNightMix) * (1.0 - uRainMix * 0.88);
    if (rayMask > 0.02) {
        float worldDiag = (worldPx.x * 0.76 + worldPx.y * 0.54) * 0.022;
        float r1 = pow(0.5 + 0.5 * sin(worldDiag), 5.0);
        float r2 = pow(0.5 + 0.5 * sin(worldDiag * 1.68 + 1.9), 6.0);
        float clearing = smoothstep(0.45, 0.66, smoothNoise(worldPx * 0.0024 + vec2(-uTime * 0.015, 0.0)));
        float shafts = (r1 * 0.65 + r2 * 0.35) * inSunGap * clearing;
        vec3 noonBeam = vec3(0.98, 1.00, 0.90);
        vec3 warmBeam = vec3(1.00, 0.78, 0.48);
        vec3 beamCol = mix(noonBeam, warmBeam, clamp(uDuskMix + uDawnMix * 0.55, 0.0, 1.0));
        col += beamCol * shafts * (0.1045 + uDuskMix * 0.0855 + uDawnMix * 0.057) * rayMask;
    }

    // 6. Natural Photographic Time-of-Day Color Harmony
    float luma = dot(col, vec3(0.299, 0.587, 0.114));

    // Midday: lush verdant greens + crisp sky-tinted shadows + bright sunlit spring highlights (never orange/sore!)
    vec3 meadowDay = mix(col * vec3(0.92, 0.99, 0.98), col * vec3(1.02, 1.04, 0.96), smoothstep(0.18, 0.84, luma));
    col = mix(col, meadowDay, 0.58 * (1.0 - uNightMix) * (1.0 - uDuskMix));

    // Dawn: cool morning dew + delicate sunrise rim
    if (uDawnMix > 0.01) {
        vec3 dawnGrade = mix(col * vec3(0.88, 0.96, 1.05), col * vec3(1.05, 0.99, 0.93), smoothstep(0.2, 0.8, luma));
        col = mix(col, dawnGrade, uDawnMix * 0.58);
    }

    // Golden Hour Sunset: warm honey-gold highlights + deep teal-violet evening shadows
    if (uDuskMix > 0.01) {
        vec3 duskShadow = vec3(0.48, 0.46, 0.66);
        vec3 duskWarm = vec3(1.00, 0.74, 0.45);
        vec3 duskCol = mix(col * mix(vec3(1.0), duskShadow, 0.48), col * mix(vec3(1.0), duskWarm, 0.56), smoothstep(0.18, 0.78, luma));
        col = mix(col, duskCol, uDuskMix * 0.76);
    }

    // Moonlit Night: serene emerald-cobalt (#223D6B, max 42% MULTIPLY — warm lights pop vividly!)
    if (uNightMix > 0.01) {
        vec3 moonCobalt = mix(vec3(0.14, 0.26, 0.45), vec3(0.23, 0.41, 0.67), smoothstep(0.15, 0.85, luma));
        col = mix(col, col * moonCobalt, min(0.42, uNightMix * 0.42));
    }

    // Rain: lush wet rainwater-emerald & misty blue-slate (#6E92A6)
    if (uRainMix > 0.01) {
        vec3 rainCol = vec3(0.46, 0.63, 0.70);
        col = mix(col, col * mix(vec3(1.0), rainCol, 0.42), uRainMix * 0.42);
    }

    // Cinematic illustration contrast & warm/cool depth separation
    float sLuma = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(vec3(sLuma), col, mix(1.13, 0.98, uRainMix));
    col = (col - 0.5) * 1.09 + 0.5;

    // 7. Soft Cinematic Vignette
    vec2 cUv = (uv - 0.5) * vec2(1.12, 1.04);
    float vig = 1.0 - smoothstep(0.45, 0.90, length(cUv)) * uVignette;
    col *= vig;

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), base.a);
}
`;

/**
 * HD2DPostFXPipeline — Photographic Meadow HD-2D Single-Pass Shader (60 FPS O(1)).
 * Matches the luminous sunlit chartreuse-green vs deep emerald cloud-shade contrast
 * of real countryside aerial photography, adapted seamlessly across Dawn, Day, Sunset, Night & Rain.
 */
export class HD2DPostFXPipeline extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
    public dofStrength = 0.76;
    public bloomStrength = 0.30;
    public vignette = 0.19;
    public nightMix = 0.0;
    public duskMix = 0.0;
    public dawnMix = 0.0;
    public rainMix = 0.0;
    public cloudCover = 0.42;
    public camViewX = 0.0;
    public camViewY = 0.0;
    public camViewW = 800.0;
    public camViewH = 600.0;

    constructor(game: Phaser.Game) {
        super({
            game,
            name: 'HD2DPostFX',
            fragShader: HD2D_FRAG_SHADER,
        });
    }

    onPreRender(): void {
        this.set2f('uResolution', this.renderer.width, this.renderer.height);
        this.set4f('uCamWorldView', this.camViewX, this.camViewY, this.camViewW, this.camViewH);
        this.set1f('uTime', this.game.loop.time * 0.001);
        this.set1f('uDofStrength', this.dofStrength);
        this.set1f('uBloomStrength', this.bloomStrength);
        this.set1f('uVignette', this.vignette);
        this.set1f('uNightMix', this.nightMix);
        this.set1f('uDuskMix', this.duskMix);
        this.set1f('uDawnMix', this.dawnMix);
        this.set1f('uRainMix', this.rainMix);
        this.set1f('uCloudCover', this.cloudCover);
    }
}
