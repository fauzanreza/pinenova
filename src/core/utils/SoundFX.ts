/**
 * SoundFX — Lightweight procedural 16-bit retro Web Audio synthesizer.
 * Zero external audio files needed — crisp cozy Stardew/Minecraft sound feedback!
 */
export type UISoundKind =
    | 'hover'
    | 'click'
    | 'tab'
    | 'slot'
    | 'open'
    | 'close'
    | 'slider'
    | 'disabled'
    | 'type';

export class SoundFX {
    private static ctx: AudioContext | null = null;
    private static dryBus: GainNode | null = null;
    private static reverbBus: GainNode | null = null;
    private static globalUiInstalled = false;
    private static lastHoverAt = 0;
    private static lastSliderAt = 0;

    private static getCtx(): AudioContext | null {
        try {
            if (!this.ctx) {
                const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
                if (AudioCtx) {
                    const ctx = new AudioCtx();
                    this.ctx = ctx;

                    // Master compressor so strong, punchy UI chimes cut cleanly above BGM without ever clipping!
                    const comp = ctx.createDynamicsCompressor();
                    comp.threshold.setValueAtTime(-10, ctx.currentTime);
                    comp.knee.setValueAtTime(12, ctx.currentTime);
                    comp.ratio.setValueAtTime(4, ctx.currentTime);
                    comp.attack.setValueAtTime(0.003, ctx.currentTime);
                    comp.release.setValueAtTime(0.18, ctx.currentTime);
                    comp.connect(ctx.destination);

                    const dry = ctx.createGain();
                    dry.gain.setValueAtTime(1.0, ctx.currentTime);
                    dry.connect(comp);
                    this.dryBus = dry;

                    // Persistent O(1) Warm Acoustic Hall Reverb / Echo Network (Stardew-style resonant tail!)
                    const revIn = ctx.createGain();
                    revIn.gain.setValueAtTime(0.62, ctx.currentTime);

                    const lp = ctx.createBiquadFilter();
                    lp.type = 'lowpass';
                    lp.frequency.setValueAtTime(2500, ctx.currentTime);

                    const d1 = ctx.createDelay(0.5);
                    d1.delayTime.setValueAtTime(0.062, ctx.currentTime);
                    const g1 = ctx.createGain();
                    g1.gain.setValueAtTime(0.46, ctx.currentTime);

                    const d2 = ctx.createDelay(0.5);
                    d2.delayTime.setValueAtTime(0.138, ctx.currentTime);
                    const g2 = ctx.createGain();
                    g2.gain.setValueAtTime(0.34, ctx.currentTime);

                    const d3 = ctx.createDelay(0.5);
                    d3.delayTime.setValueAtTime(0.235, ctx.currentTime);
                    const fb = ctx.createGain();
                    fb.gain.setValueAtTime(0.34, ctx.currentTime);
                    const g3 = ctx.createGain();
                    g3.gain.setValueAtTime(0.24, ctx.currentTime);

                    revIn.connect(lp);
                    lp.connect(d1);
                    d1.connect(g1);
                    g1.connect(comp);

                    lp.connect(d2);
                    d2.connect(g2);
                    g2.connect(comp);

                    lp.connect(d3);
                    d3.connect(g3);
                    g3.connect(comp);
                    // Smooth decaying feedback echo loop
                    d2.connect(fb);
                    fb.connect(lp);

                    this.reverbBus = revIn;
                }
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            return this.ctx;
        } catch {
            return null;
        }
    }

    private static tone(
        freq: number,
        endFreq: number,
        dur: number,
        type: OscillatorType = 'triangle',
        gainVal = 0.08,
        delay = 0,
        jitterAmt = 0.12,
        reverbSend = 0.0
    ) {
        const ctx = this.getCtx();
        if (!ctx) return;
        const jitter = jitterAmt > 0 ? (1 - jitterAmt * 0.5) + Math.random() * jitterAmt : 1.0;
        const now = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq * jitter, now);
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq * jitter), now + dur);
        gain.gain.setValueAtTime(0.0008, now);
        gain.gain.linearRampToValueAtTime(gainVal, now + Math.min(0.005, dur * 0.18));
        gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
        osc.connect(gain);
        gain.connect(this.dryBus || ctx.destination);
        if (reverbSend > 0 && this.reverbBus) {
            const send = ctx.createGain();
            send.gain.setValueAtTime(reverbSend, now);
            gain.connect(send);
            send.connect(this.reverbBus);
        }
        osc.start(now);
        osc.stop(now + dur + 0.01);
    }

    /**
     * Loud, Long, Resonant & Echoed Stardew-Valley-inspired UI Sound Palette
     * — cuts clearly above background music with warm hollow-wood + bell harmonic sustain & acoustic echo!
     */
    static playUI(kind: UISoundKind) {
        const nowMs = performance.now();
        switch (kind) {
            case 'hover': {
                if (nowMs - this.lastHoverAt < 45) return;
                this.lastHoverAt = nowMs;
                // Warm resonant marimba hover chime
                this.tone(523, 659, 0.15, 'triangle', 0.22, 0, 0.03, 0.75);
                this.tone(1046, 1174, 0.17, 'sine', 0.11, 0.008, 0.03, 0.85);
                break;
            }
            case 'click': {
                // Iconic loud hollow-wood + resonant chime pop with lush echo tail (~0.55s total!)
                this.tone(294, 440, 0.24, 'triangle', 0.38, 0, 0.04, 0.85);
                this.tone(587, 659, 0.34, 'sine', 0.32, 0.016, 0.03, 1.0);
                this.tone(1174, 1318, 0.38, 'sine', 0.17, 0.028, 0.03, 1.0);
                break;
            }
            case 'tab': {
                // Two-step resonant wooden page chime
                this.tone(523, 587, 0.24, 'triangle', 0.32, 0, 0.03, 0.9);
                this.tone(784, 880, 0.34, 'sine', 0.28, 0.048, 0.03, 1.0);
                break;
            }
            case 'slot': {
                // Crisp resonant hotbar / inventory slot selection pop
                this.tone(349, 523, 0.21, 'triangle', 0.34, 0, 0.04, 0.85);
                this.tone(698, 880, 0.27, 'sine', 0.22, 0.014, 0.03, 0.95);
                break;
            }
            case 'open': {
                // Rich 3-note ascending Stardew menu-open chime arpeggio with deep hall echo!
                this.tone(523, 530, 0.28, 'triangle', 0.32, 0.0, 0.01, 0.95);
                this.tone(659, 668, 0.30, 'triangle', 0.32, 0.055, 0.01, 1.0);
                this.tone(784, 1046, 0.44, 'sine', 0.34, 0.11, 0.01, 1.1);
                break;
            }
            case 'close': {
                // Rich 3-note descending warm wooden close cadence with echo!
                this.tone(784, 740, 0.24, 'triangle', 0.30, 0.0, 0.01, 0.9);
                this.tone(659, 587, 0.26, 'triangle', 0.30, 0.055, 0.01, 0.95);
                this.tone(523, 392, 0.38, 'sine', 0.32, 0.11, 0.01, 1.05);
                break;
            }
            case 'slider': {
                if (nowMs - this.lastSliderAt < 58) return;
                this.lastSliderAt = nowMs;
                this.tone(587, 680, 0.14, 'triangle', 0.24, 0, 0.03, 0.7);
                break;
            }
            case 'type': {
                this.tone(440, 554, 0.15, 'triangle', 0.25, 0, 0.06, 0.7);
                break;
            }
            case 'disabled': {
                // Deep, resonant hollow wooden double-knock
                this.tone(220, 146, 0.22, 'triangle', 0.36, 0, 0.02, 0.75);
                this.tone(165, 110, 0.28, 'triangle', 0.34, 0.075, 0.02, 0.85);
                break;
            }
        }
    }

    /**
     * Installs O(1) click-only DOM UI sound effects exclusively for front-menu overlays
     * (`#pn-mod-menu` and `#pn-skin-menu`). Gameplay HUD (`#pinenova-hud`) stays completely silent!
     */
    static installGlobalUISounds() {
        if (this.globalUiInstalled) return;
        this.globalUiInstalled = true;

        const MENU_ROOT_SELECTOR = '#pn-mod-menu, #pn-skin-menu';
        const INTERACTIVE_SELECTOR =
            'button, .pnm-btn, .pnm-tab, .pns-btn, .pns-card, label, a, [role="button"], select';

        document.addEventListener(
            'pointerdown',
            (e: PointerEvent) => {
                if (e.button !== 0) return;
                const rawTarget = e.target as Element | null;
                if (!rawTarget?.closest?.(MENU_ROOT_SELECTOR)) return;

                const el = rawTarget.closest(INTERACTIVE_SELECTOR) as HTMLElement | null;
                if (!el) return;

                if ((el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true') {
                    this.playUI('disabled');
                    return;
                }
                if (el.classList.contains('pnm-tab')) {
                    this.playUI('tab');
                    return;
                }
                const idLow = (el.id || '').toLowerCase();
                const txt = (el.textContent || '').trim().toLowerCase();
                if (
                    idLow.includes('close') ||
                    idLow.includes('cancel') ||
                    txt.startsWith('✕') ||
                    txt.includes('tutup') ||
                    txt.includes('selesai') ||
                    txt === 'batal'
                ) {
                    this.playUI('close');
                    return;
                }
                this.playUI('click');
            },
            true
        );
    }

    /**
     * Attaches Stardew-style click sounds ONLY on button clicks
     * to front/pause Phaser Canvas Menu Scenes (MainMenu, CreateWorld, LoadWorld, PauseMenu).
     * Uses DOM capture `pointerdown` + `hitTestPointer` BEFORE Phaser dispatches object handlers,
     * so buttons that immediately `destroy()` overlays or switch scenes still reliably play sound!
     */
    static attachPhaserMenuSounds(scene: { input: any; events: any; game?: any; sys?: any }) {
        if (!scene?.input) return;
        const canvas: HTMLCanvasElement | undefined = scene.game?.canvas;
        if (!canvas) return;

        const onCanvasPointerDown = (e: PointerEvent) => {
            if (e.button !== 0) return;
            if (scene.sys && typeof scene.sys.isActive === 'function' && !scene.sys.isActive()) return;
            const rect = canvas.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) return;
            const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
            const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
            const hits: any[] = scene.input.hitTestPointer({ x, y }) || [];
            if (hits.length === 0) return;

            const go = hits.find((obj: any) => obj?.input && obj.input.cursor === 'pointer');
            if (!go) return;

            let label = '';
            if (typeof go.text === 'string') {
                label = go.text.trim().toLowerCase();
            } else if (go.parentContainer?.list) {
                const txtChild = go.parentContainer.list.find((c: any) => typeof c?.text === 'string');
                if (txtChild) label = txtChild.text.trim().toLowerCase();
            }
            if (
                label.includes('cancel') ||
                label.includes('back') ||
                label.includes('close') ||
                label.includes('exit') ||
                label.includes('quit')
            ) {
                this.playUI('close');
            } else if (label === '<' || label === '>' || label.includes('[ - ]') || label.includes('[ + ]')) {
                this.playUI('tab');
            } else {
                this.playUI('click');
            }
        };

        canvas.addEventListener('pointerdown', onCanvasPointerDown, true);

        scene.events?.once?.('shutdown', () => {
            canvas.removeEventListener('pointerdown', onCanvasPointerDown, true);
        });
    }

    static playAction(kind: string) {
        switch (kind) {
            case 'chop':
                this.tone(170, 75, 0.09, 'square', 0.07);
                this.tone(120, 60, 0.08, 'triangle', 0.06, 0.05);
                break;
            case 'mine':
                this.tone(820, 420, 0.08, 'square', 0.05);
                this.tone(1240, 620, 0.07, 'triangle', 0.05, 0.04);
                break;
            case 'till':
            case 'plant':
            case 'harvest':
                this.tone(260, 380, 0.08, 'triangle', 0.06);
                break;
            case 'water':
                this.tone(420, 680, 0.11, 'sine', 0.06);
                this.tone(560, 820, 0.09, 'sine', 0.05, 0.06);
                break;
            case 'fish':
                this.tone(360, 520, 0.10, 'sine', 0.07);
                this.tone(520, 780, 0.12, 'triangle', 0.07, 0.09);
                this.tone(780, 1040, 0.15, 'triangle', 0.07, 0.18);
                break;
            case 'chest':
            case 'shop':
                this.tone(587, 587, 0.08, 'triangle', 0.07);
                this.tone(880, 880, 0.10, 'triangle', 0.07, 0.08);
                this.tone(1174, 1320, 0.18, 'triangle', 0.08, 0.16);
                break;
            case 'eat':
                this.tone(320, 460, 0.07, 'sine', 0.07);
                this.tone(440, 620, 0.09, 'sine', 0.06, 0.07);
                break;
            case 'combat':
                this.tone(420, 110, 0.11, 'sawtooth', 0.06);
                this.tone(220, 80, 0.09, 'square', 0.05, 0.06);
                break;
            case 'gift':
                this.tone(523, 659, 0.10, 'sine', 0.07);
                this.tone(659, 784, 0.14, 'sine', 0.07, 0.09);
                break;
            case 'hug':
                this.tone(392, 440, 0.14, 'sine', 0.07);
                this.tone(493, 587, 0.18, 'triangle', 0.07, 0.08);
                break;
            case 'kiss':
                this.tone(587, 740, 0.11, 'sine', 0.07);
                this.tone(740, 880, 0.12, 'sine', 0.07, 0.08);
                this.tone(880, 1174, 0.22, 'triangle', 0.08, 0.16);
                break;
            case 'dating':
                this.tone(523, 659, 0.12, 'sine', 0.08);
                this.tone(659, 784, 0.12, 'sine', 0.08, 0.10);
                this.tone(784, 1046, 0.24, 'triangle', 0.09, 0.20);
                break;
            case 'wedding':
                // Joyful Stardew-style Wedding Bell Fanfare!
                this.tone(523, 523, 0.18, 'triangle', 0.09, 0.00);
                this.tone(659, 659, 0.18, 'triangle', 0.09, 0.18);
                this.tone(784, 784, 0.20, 'triangle', 0.09, 0.36);
                this.tone(1046, 1046, 0.35, 'sine', 0.10, 0.56);
                this.tone(784, 784, 0.16, 'triangle', 0.08, 0.92);
                this.tone(1046, 1318, 0.50, 'sine', 0.10, 1.08);
                break;
            case 'hammer':
                this.tone(240, 95, 0.07, 'square', 0.07);
                this.tone(180, 70, 0.06, 'triangle', 0.05, 0.06);
                break;
            case 'complete':
                this.tone(523, 523, 0.10, 'triangle', 0.08, 0.0);
                this.tone(659, 659, 0.10, 'triangle', 0.08, 0.09);
                this.tone(784, 1046, 0.24, 'sine', 0.09, 0.18);
                break;
            default:
                this.tone(240, 160, 0.05, 'triangle', 0.04);
                break;
        }
    }

    private static lastAmbientPulse = 0;

    /** Soft melodic wild bird chirp (daytime / startled birds!). */
    static playBirdChirp() {
        const base = 1650 + Math.random() * 550;
        this.tone(base, base * 1.28, 0.06, 'sine', 0.025, 0);
        this.tone(base * 1.15, base * 1.45, 0.07, 'sine', 0.022, 0.07);
    }

    /** Gentle rural morning rooster crow at 06:00 dawn! */
    static playRoosterCrow() {
        this.tone(580, 740, 0.14, 'triangle', 0.028, 0.0);
        this.tone(740, 860, 0.16, 'triangle', 0.030, 0.15);
        this.tone(860, 620, 0.28, 'sine', 0.026, 0.32);
    }

    /** Crisp procedural hoof clip-clop (horse) or warm engine thrum (motorbike/car)! */
    static playVehicleStep(kind: string) {
        if (kind === 'horse') {
            this.tone(210, 140, 0.035, 'triangle', 0.028, 0.0);
            this.tone(260, 170, 0.035, 'triangle', 0.024, 0.055);
        } else if (kind === 'motorbike') {
            const p = 95 + Math.random() * 18;
            this.tone(p, p * 1.12, 0.055, 'sawtooth', 0.016, 0.0);
        } else {
            const p = 68 + Math.random() * 12;
            this.tone(p, p * 1.08, 0.06, 'triangle', 0.018, 0.0);
        }
    }

    /** Deep atmospheric distant thunder rumble synced with storm lightning! */
    static playThunder() {
        const ctx = this.getCtx();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(75, now);
        osc.frequency.exponentialRampToValueAtTime(32, now + 0.9);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.06, now + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.1);
    }

    /** Procedural zero-bloat Living Soundscape (birds by day, crickets & owls by night, gentle rain/water pulse). */
    static updateAmbientState(hour: number, weather: string, nearWater: boolean, indoors: boolean) {
        const nowMs = performance.now();
        if (nowMs - this.lastAmbientPulse < 2600) return;
        this.lastAmbientPulse = nowMs;

        const isNight = hour >= 19.5 || hour < 5.0;
        const isRain = weather === 'rain' || weather === 'storm';
        const volMult = indoors ? 0.35 : 1.0;

        if (isRain) {
            // Soft rain patter shimmer (automatically muffled indoors!)
            const freq = indoors ? 260 : 520 + Math.random() * 180;
            this.tone(freq, freq * 0.85, 0.14, 'triangle', 0.014 * volMult, 0);
        } else if (isNight) {
            // Gentle night cricket trill or distant owl hoot
            if (Math.random() < 0.65) {
                const f = 3100 + Math.random() * 220;
                this.tone(f, f + 90, 0.04, 'sine', 0.011 * volMult, 0);
                this.tone(f, f + 90, 0.04, 'sine', 0.011 * volMult, 0.07);
                this.tone(f, f + 90, 0.04, 'sine', 0.010 * volMult, 0.14);
            } else if (Math.random() < 0.28) {
                // Distant owl hoot
                this.tone(420, 360, 0.22, 'sine', 0.016 * volMult, 0);
                this.tone(390, 330, 0.28, 'sine', 0.014 * volMult, 0.28);
            }
        } else if (!indoors && Math.random() < 0.42) {
            // Peaceful daytime bird song
            this.playBirdChirp();
        }

        if (nearWater && !indoors && Math.random() < 0.5) {
            // Subtle spatial water stream bubble
            const wf = 620 + Math.random() * 240;
            this.tone(wf, wf * 1.18, 0.09, 'sine', 0.010, 0);
        }
    }

    /** Warm 16-bit cozy chime for the Zan's Studio intro splash screen. */
    static playStudioJingle() {
        // Gentle C5 -> E5 -> G5 -> C6 music-box arpeggio with warm hall reverb
        this.tone(523.25, 523.25, 0.24, 'triangle', 0.09, 0.0, 0, 0.55);
        this.tone(659.25, 659.25, 0.26, 'triangle', 0.09, 0.11, 0, 0.6);
        this.tone(783.99, 783.99, 0.30, 'triangle', 0.09, 0.22, 0, 0.65);
        this.tone(1046.5, 1046.5, 0.52, 'sine', 0.08, 0.34, 0, 0.8);
    }
}
