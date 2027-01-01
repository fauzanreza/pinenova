import {
    getMobileControlScale,
    getMobileControlStyle,
    isMobileDevice,
    onMobileSettingsChange,
} from '../utils/Platform';

export type MobileSceneContext = 'world' | 'mine' | 'interior' | 'hidden';

export interface MobileActionCallbacks {
    onPrimaryAction: () => void;
    onSecondaryAction: () => void;
    onOpenBag?: () => void;
    onToggleMap?: () => void;
    onToggleMount?: () => void;
    onPause?: () => void;
    onMineTorch?: () => void;
    onMineBomb?: () => void;
}

/**
 * MobileControls — Cozy Wood-and-Gold Pinenova-themed multi-touch controller for Android/iOS.
 * - Matches the exact warm wooden HUD, minimap, and hotbar theme.
 * - Adjustable controller scale (`75%`–`165%`, default `125%` = +25% larger & comfortable!).
 * - Switchable Joystick ↔ 4-Way D-Pad inside Settings.
 * - Zero overhead on Desktop (never mounts unless `isMobileDevice()` is true).
 */
export class MobileControls {
    public static activeDirs: Set<'north' | 'south' | 'east' | 'west'> = new Set();
    public static holdingPrimary: boolean = false;

    private static instance: MobileControls | null = null;
    private root!: HTMLDivElement;
    private styleEl!: HTMLStyleElement;
    private topBar!: HTMLDivElement;
    private leftWrap!: HTMLDivElement;
    private rightWrap!: HTMLDivElement;
    private joyWrap!: HTMLDivElement;
    private joyKnob!: HTMLDivElement;
    private dpadWrap!: HTMLDivElement;
    private primaryBtn!: HTMLButtonElement;
    private secondaryBtn!: HTMLButtonElement;

    private context: MobileSceneContext = 'hidden';
    private callbacks: MobileActionCallbacks | null = null;
    private joyPointerId: number | null = null;
    private dpadPointerId: number | null = null;
    private unsubSettings: (() => void) | null = null;

    static ensureMounted(): MobileControls | null {
        if (!isMobileDevice()) return null;
        if (!this.instance) {
            this.instance = new MobileControls();
        }
        return this.instance;
    }

    static setContext(ctx: MobileSceneContext, callbacks: MobileActionCallbacks | null) {
        const inst = this.ensureMounted();
        if (!inst) return;
        MobileControls.activeDirs.clear();
        MobileControls.holdingPrimary = false;
        inst.context = ctx;
        inst.callbacks = callbacks;
        inst.syncContextUI();
    }

    static setModalHidden(hidden: boolean) {
        if (!this.instance) return;
        if (hidden) {
            MobileControls.activeDirs.clear();
            MobileControls.holdingPrimary = false;
        }
        this.instance.root.style.display = hidden || this.instance.context === 'hidden' ? 'none' : 'block';
    }

    static destroy() {
        if (!this.instance) return;
        MobileControls.activeDirs.clear();
        MobileControls.holdingPrimary = false;
        if (this.instance.unsubSettings) this.instance.unsubSettings();
        this.instance.root.remove();
        this.instance.styleEl.remove();
        this.instance = null;
    }

    private constructor() {
        this.injectStyles();
        this.buildDom();
        this.bindJoystick();
        this.bindDpad();
        this.syncControlStyleAndScale();
        this.unsubSettings = onMobileSettingsChange(() => this.syncControlStyleAndScale());
    }

    private injectStyles() {
        this.styleEl = document.createElement('style');
        this.styleEl.id = 'pn-mobile-controls-css';
        this.styleEl.textContent = `
#pn-mobile-root {
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 690;
    user-select: none;
    -webkit-user-select: none;
    touch-action: none;
    display: none;
    font-family: "Pixelify Sans", monospace;
}

/* Unified Pinenova Cozy Wood-and-Gold Top-Center Utility Bar */
.pn-mob-top-bar {
    position: fixed;
    top: max(6px, env(safe-area-inset-top, 6px));
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 6px;
    pointer-events: none;
}
.pn-mob-top-btn {
    pointer-events: auto;
    height: 32px;
    min-width: 36px;
    padding: 0 9px;
    border-radius: 7px;
    background: linear-gradient(180deg, rgba(92, 58, 33, 0.78) 0%, rgba(56, 34, 18, 0.84) 100%);
    border: 2px solid #c99a5b;
    box-shadow: 0 3px 10px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255, 227, 155, 0.35);
    color: #fff5e6;
    font-family: "Pixelify Sans", monospace;
    font-size: 13px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    touch-action: none;
}
.pn-mob-top-btn:active {
    background: linear-gradient(180deg, rgba(146, 94, 48, 0.92) 0%, rgba(92, 58, 33, 0.94) 100%);
    border-color: #fde68a;
    transform: scale(0.94);
}

/* Bottom-Left Cozy Wood-and-Gold Movement Pad (scalable from Settings!) */
.pn-mob-left {
    position: fixed;
    left: max(14px, env(safe-area-inset-left, 14px));
    bottom: max(14px, env(safe-area-inset-bottom, 14px));
    transform-origin: bottom left;
    pointer-events: none;
}
.pn-joy-base {
    pointer-events: auto;
    position: relative;
    width: 112px;
    height: 112px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(92, 58, 33, 0.44) 0%, rgba(42, 24, 12, 0.72) 100%);
    border: 2.5px solid rgba(212, 163, 89, 0.78);
    box-shadow: 0 6px 18px rgba(0,0,0,0.45), inset 0 0 12px rgba(24, 12, 6, 0.45);
    touch-action: none;
}
.pn-joy-knob {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    transform: translate(-50%, -50%);
    background: radial-gradient(circle at 35% 30%, #fef08a 0%, #c98a3c 68%, #6e3f19 100%);
    border: 2.5px solid #2b160a;
    box-shadow: 0 4px 10px rgba(0,0,0,0.52);
    pointer-events: none;
}
.pn-dpad-grid {
    pointer-events: auto;
    display: grid;
    grid-template-columns: repeat(3, 42px);
    grid-template-rows: repeat(3, 42px);
    gap: 3px;
    touch-action: none;
}
.pn-dpad-btn {
    background: linear-gradient(180deg, rgba(92, 58, 33, 0.74) 0%, rgba(56, 34, 18, 0.82) 100%);
    border: 2px solid rgba(212, 163, 89, 0.8);
    border-radius: 8px;
    color: #fff5e6;
    font-size: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 3px 8px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255, 227, 155, 0.3);
    pointer-events: none;
}
.pn-dpad-btn.active {
    background: linear-gradient(180deg, rgba(180, 118, 48, 0.92) 0%, rgba(120, 72, 28, 0.95) 100%);
    border-color: #fef08a;
    transform: scale(0.93);
}
.pn-dpad-center {
    border-radius: 50%;
    background: rgba(42, 24, 12, 0.56);
    border: 1.5px solid rgba(212, 163, 89, 0.45);
    pointer-events: none;
}

/* Bottom-Right Cozy Wood-and-Gold Action Buttons (scalable from Settings!) */
.pn-mob-right {
    position: fixed;
    right: max(14px, env(safe-area-inset-right, 14px));
    bottom: max(14px, env(safe-area-inset-bottom, 14px));
    transform-origin: bottom right;
    display: flex;
    align-items: flex-end;
    gap: 9px;
    pointer-events: none;
}
.pn-mob-act-btn {
    pointer-events: auto;
    border-radius: 50%;
    background: linear-gradient(180deg, rgba(98, 62, 34, 0.80) 0%, rgba(56, 34, 18, 0.88) 100%);
    border: 2.5px solid #d4a359;
    box-shadow: 0 5px 14px rgba(0,0,0,0.48), inset 0 1.5px 0 rgba(255, 227, 155, 0.42);
    color: #fff5e6;
    font-family: "Pixelify Sans", monospace;
    font-weight: 700;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    touch-action: none;
}
.pn-mob-act-btn:active {
    background: linear-gradient(180deg, rgba(168, 108, 42, 0.94) 0%, rgba(108, 64, 24, 0.96) 100%);
    border-color: #fef08a;
    transform: scale(0.92);
}
.pn-mob-act-primary {
    width: 60px;
    height: 60px;
    font-size: 22px;
}
.pn-mob-act-secondary {
    width: 50px;
    height: 50px;
    font-size: 18px;
}
.pn-mob-act-lbl {
    font-size: 8.5px;
    margin-top: -1px;
    color: #fde68a;
    text-shadow: 1px 1px 0 #1c0f06;
}
        `;
        document.head.appendChild(this.styleEl);
    }

    private buildDom() {
        this.root = document.createElement('div');
        this.root.id = 'pn-mobile-root';

        this.topBar = document.createElement('div');
        this.topBar.className = 'pn-mob-top-bar';
        this.root.appendChild(this.topBar);

        this.leftWrap = document.createElement('div');
        this.leftWrap.className = 'pn-mob-left';

        this.joyWrap = document.createElement('div');
        this.joyWrap.className = 'pn-joy-base';
        this.joyKnob = document.createElement('div');
        this.joyKnob.className = 'pn-joy-knob';
        this.joyWrap.appendChild(this.joyKnob);
        this.leftWrap.appendChild(this.joyWrap);

        this.dpadWrap = document.createElement('div');
        this.dpadWrap.className = 'pn-dpad-grid';
        this.dpadWrap.innerHTML = `
            <div></div><div class="pn-dpad-btn" data-dir="north">▲</div><div></div>
            <div class="pn-dpad-btn" data-dir="west">◀</div><div class="pn-dpad-center"></div><div class="pn-dpad-btn" data-dir="east">▶</div>
            <div></div><div class="pn-dpad-btn" data-dir="south">▼</div><div></div>
        `;
        this.leftWrap.appendChild(this.dpadWrap);

        this.rightWrap = document.createElement('div');
        this.rightWrap.className = 'pn-mob-right';

        this.secondaryBtn = document.createElement('button');
        this.secondaryBtn.className = 'pn-mob-act-btn pn-mob-act-secondary';
        this.secondaryBtn.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.callbacks?.onSecondaryAction();
        });

        this.primaryBtn = document.createElement('button');
        this.primaryBtn.className = 'pn-mob-act-btn pn-mob-act-primary';
        this.primaryBtn.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            MobileControls.holdingPrimary = true;
            this.callbacks?.onPrimaryAction();
        });
        const releasePrimary = () => {
            MobileControls.holdingPrimary = false;
        };
        this.primaryBtn.addEventListener('pointerup', releasePrimary);
        this.primaryBtn.addEventListener('pointercancel', releasePrimary);
        this.primaryBtn.addEventListener('pointerleave', releasePrimary);

        this.rightWrap.appendChild(this.secondaryBtn);
        this.rightWrap.appendChild(this.primaryBtn);

        this.root.appendChild(this.leftWrap);
        this.root.appendChild(this.rightWrap);
        document.body.appendChild(this.root);
    }

    private syncControlStyleAndScale() {
        const style = getMobileControlStyle();
        const scale = getMobileControlScale();
        this.joyWrap.style.display = style === 'joystick' ? 'block' : 'none';
        this.dpadWrap.style.display = style === 'dpad' ? 'grid' : 'none';
        this.leftWrap.style.transform = `scale(${scale})`;
        this.rightWrap.style.transform = `scale(${Math.min(1.4, Math.max(0.85, scale * 0.94))})`;
        MobileControls.activeDirs.clear();
    }

    private mkTopBtn(label: string, fn: () => void): HTMLButtonElement {
        const b = document.createElement('button');
        b.className = 'pn-mob-top-btn';
        b.textContent = label;
        b.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            fn();
        });
        return b;
    }

    private syncContextUI() {
        if (this.context === 'hidden') {
            this.root.style.display = 'none';
            return;
        }
        this.root.style.display = 'block';
        this.topBar.innerHTML = '';

        if (this.context === 'mine') {
            this.topBar.appendChild(this.mkTopBtn('⏸', () => this.callbacks?.onPause?.()));
            this.topBar.appendChild(this.mkTopBtn('🎒', () => this.callbacks?.onOpenBag?.()));
            this.topBar.appendChild(this.mkTopBtn('🔥', () => this.callbacks?.onMineTorch?.()));
            this.topBar.appendChild(this.mkTopBtn('💣', () => this.callbacks?.onMineBomb?.()));
            this.primaryBtn.innerHTML = '<span>⛏️</span><span class="pn-mob-act-lbl">Gali</span>';
            this.secondaryBtn.innerHTML = '<span>🕳️</span><span class="pn-mob-act-lbl">Turun</span>';
        } else if (this.context === 'interior') {
            // Keep top-center completely clear so house title is never overlapped!
            this.primaryBtn.innerHTML = '<span>💬</span><span class="pn-mob-act-lbl">Aksi</span>';
            this.secondaryBtn.innerHTML = '<span>🚪</span><span class="pn-mob-act-lbl">Keluar</span>';
        } else {
            this.topBar.appendChild(this.mkTopBtn('⏸', () => this.callbacks?.onPause?.()));
            this.topBar.appendChild(this.mkTopBtn('🎒', () => this.callbacks?.onOpenBag?.()));
            this.topBar.appendChild(this.mkTopBtn('🗺️', () => this.callbacks?.onToggleMap?.()));
            this.topBar.appendChild(this.mkTopBtn('🐎', () => this.callbacks?.onToggleMount?.()));
            this.primaryBtn.innerHTML = '<span>⛏️</span><span class="pn-mob-act-lbl">Alat</span>';
            this.secondaryBtn.innerHTML = '<span>💬</span><span class="pn-mob-act-lbl">Aksi</span>';
        }
    }

    private bindJoystick() {
        const updateFromEvent = (e: PointerEvent) => {
            const rect = this.joyWrap.getBoundingClientRect();
            const scale = getMobileControlScale();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const maxR = rect.width * 0.34;
            const deadZone = rect.width * 0.12;
            let dx = e.clientX - cx;
            let dy = e.clientY - cy;
            const dist = Math.hypot(dx, dy);
            if (dist > maxR) {
                dx = (dx / dist) * maxR;
                dy = (dy / dist) * maxR;
            }
            // Divide by CSS scale so knob stays strictly inside the scaled ring!
            this.joyKnob.style.transform = `translate(calc(-50% + ${(dx / scale).toFixed(1)}px), calc(-50% + ${(dy / scale).toFixed(1)}px))`;

            MobileControls.activeDirs.clear();
            if (dist >= deadZone) {
                if (dy < -deadZone * 0.7) MobileControls.activeDirs.add('north');
                else if (dy > deadZone * 0.7) MobileControls.activeDirs.add('south');
                if (dx < -deadZone * 0.7) MobileControls.activeDirs.add('west');
                else if (dx > deadZone * 0.7) MobileControls.activeDirs.add('east');
            }
        };

        const resetJoy = () => {
            this.joyPointerId = null;
            this.joyKnob.style.transform = 'translate(-50%, -50%)';
            MobileControls.activeDirs.clear();
        };

        this.joyWrap.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.joyPointerId = e.pointerId;
            try { this.joyWrap.setPointerCapture(e.pointerId); } catch {}
            updateFromEvent(e);
        });
        this.joyWrap.addEventListener('pointermove', (e) => {
            if (e.pointerId !== this.joyPointerId) return;
            e.preventDefault();
            updateFromEvent(e);
        });
        this.joyWrap.addEventListener('pointerup', (e) => {
            if (e.pointerId === this.joyPointerId) resetJoy();
        });
        this.joyWrap.addEventListener('pointercancel', (e) => {
            if (e.pointerId === this.joyPointerId) resetJoy();
        });
    }

    private bindDpad() {
        const updateDpad = (e: PointerEvent) => {
            const rect = this.dpadWrap.getBoundingClientRect();
            const rx = e.clientX - rect.left - rect.width / 2;
            const ry = e.clientY - rect.top - rect.height / 2;
            MobileControls.activeDirs.clear();
            if (Math.hypot(rx, ry) >= rect.width * 0.08) {
                if (Math.abs(rx) > Math.abs(ry) * 1.45) {
                    MobileControls.activeDirs.add(rx > 0 ? 'east' : 'west');
                } else if (Math.abs(ry) > Math.abs(rx) * 1.45) {
                    MobileControls.activeDirs.add(ry > 0 ? 'south' : 'north');
                } else {
                    MobileControls.activeDirs.add(rx > 0 ? 'east' : 'west');
                    MobileControls.activeDirs.add(ry > 0 ? 'south' : 'north');
                }
            }
            this.dpadWrap.querySelectorAll('.pn-dpad-btn').forEach((el) => {
                const dir = (el as HTMLElement).dataset.dir as 'north' | 'south' | 'east' | 'west';
                el.classList.toggle('active', MobileControls.activeDirs.has(dir));
            });
        };

        const resetDpad = () => {
            this.dpadPointerId = null;
            MobileControls.activeDirs.clear();
            this.dpadWrap.querySelectorAll('.pn-dpad-btn').forEach((el) => el.classList.remove('active'));
        };

        this.dpadWrap.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.dpadPointerId = e.pointerId;
            try { this.dpadWrap.setPointerCapture(e.pointerId); } catch {}
            updateDpad(e);
        });
        this.dpadWrap.addEventListener('pointermove', (e) => {
            if (e.pointerId !== this.dpadPointerId) return;
            e.preventDefault();
            updateDpad(e);
        });
        this.dpadWrap.addEventListener('pointerup', (e) => {
            if (e.pointerId === this.dpadPointerId) resetDpad();
        });
        this.dpadWrap.addEventListener('pointercancel', (e) => {
            if (e.pointerId === this.dpadPointerId) resetDpad();
        });
    }
}
