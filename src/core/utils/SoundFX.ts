/**
 * SoundFX — Lightweight procedural 16-bit retro Web Audio synthesizer.
 * Zero external audio files needed — crisp cozy Stardew/Minecraft sound feedback!
 */
export class SoundFX {
    private static ctx: AudioContext | null = null;

    private static getCtx(): AudioContext | null {
        try {
            if (!this.ctx) {
                const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
                if (AudioCtx) this.ctx = new AudioCtx();
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            return this.ctx;
        } catch {
            return null;
        }
    }

    private static tone(freq: number, endFreq: number, dur: number, type: OscillatorType = 'triangle', gainVal = 0.08, delay = 0) {
        const ctx = this.getCtx();
        if (!ctx) return;
        // Subtle organic pitch jitter (0.94..1.06x) for crisp, non-repetitive game feel!
        const jitter = 0.94 + Math.random() * 0.12;
        const now = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq * jitter, now);
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq * jitter), now + dur);
        gain.gain.setValueAtTime(gainVal, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur);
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
}
