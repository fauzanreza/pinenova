import {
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
    onPause?: () => void;
    onMineTorch?: () => void;
    onMineBomb?: () => void;
}

/**
 * MobileControls — Minimalist Minecraft-Bedrock-style translucent gray touch GUI for Android/iOS.
 * - Top-Center compact translucent gray bar: Pause [⏸], Tas [🎒], Peta [🗺️] (or Obor/Bom in Mine).
 * - Bottom-Left clean translucent Joystick OR 4-Way D-Pad (switched inside Settings!).
 * - Bottom-Right compact translucent Action buttons (Primary + Secondary).
 * - Zero overhead on Desktop (never mounts unless `isMobileDevice()` is true).
 */
export class MobileControls {
    public static activeDirs: Set<'north' | 'south' | 'east' | 'west'> = new Set();
    public static holdingPrimary: boolean = false;

    private static instance: MobileControls | null = null;
    private root!: HTMLDivElement;
    private styleEl!: HTMLStyleElement;
    private topBar!: HTMLDivElement;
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
        this.syncControlStyle();
        this.unsubSettings = onMobileSettingsChange(() => this.syncControlStyle());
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

/* Minecraft-Bedrock-style Top-Center Translucent Gray Bar */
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
    height: 30px;
    min-width: 34px;
    padding: 0 9px;
    border-radius: 6px;
    background: rgba(34, 38, 46, 0.52);
    border: 1.5px solid rgba(255, 255, 255, 0.28);
    color: rgba(255, 255, 255, 0.92);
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
    background: rgba(255, 255, 255, 0.28);
    transform: scale(0.94);
}

/* Bottom-Left Minimal Translucent Movement Pad */
.pn-mob-left {
    position: fixed;
    left: max(12px, env(safe-area-inset-left, 12px));
    bottom: max(12px, env(safe-area-inset-bottom, 12px));
    pointer-events: none;
}
.pn-joy-base {
    pointer-events: auto;
    position: relative;
    width: 104px;
    height: 104px;
    border-radius: 50%;
    background: rgba(34, 38, 46, 0.36);
    border: 2px solid rgba(255, 255, 255, 0.28);
    touch-action: none;
}
.pn-joy-knob {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    transform: translate(-50%, -50%);
    background: rgba(226, 232, 240, 0.62);
    border: 2px solid rgba(255, 255, 255, 0.45);
    pointer-events: none;
}
.pn-dpad-grid {
    pointer-events: auto;
    display: grid;
    grid-template-columns: repeat(3, 38px);
    grid-template-rows: repeat(3, 38px);
    gap: 3px;
    touch-action: none;
}
.pn-dpad-btn {
    background: rgba(34, 38, 46, 0.46);
    border: 1.5px solid rgba(255, 255, 255, 0.30);
    border-radius: 7px;
    color: rgba(255, 255, 255, 0.88);
    font-size: 15px;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
}
.pn-dpad-btn.active {
    background: rgba(255, 255, 255, 0.32);
    border-color: rgba(255, 255, 255, 0.72);
    transform: scale(0.93);
}
.pn-dpad-center {
    border-radius: 50%;
    background: rgba(34, 38, 46, 0.26);
    border: 1px solid rgba(255, 255, 255, 0.16);
    pointer-events: none;
}

/* Bottom-Right Minimal Translucent Gray Action Buttons */
.pn-mob-right {
    position: fixed;
    right: max(12px, env(safe-area-inset-right, 12px));
    bottom: max(14px, env(safe-area-inset-bottom, 14px));
    display: flex;
    align-items: flex-end;
    gap: 8px;
    pointer-events: none;
}
.pn-mob-act-btn {
    pointer-events: auto;
    border-radius: 50%;
    background: rgba(34, 38, 46, 0.48);
    border: 2px solid rgba(255, 255, 255, 0.34);
    color: rgba(255, 255, 255, 0.94);
    font-family: "Pixelify Sans", monospace;
    font-weight: 700;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    touch-action: none;
}
.pn-mob-act-btn:active {
    background: rgba(255, 255, 255, 0.28);
    transform: scale(0.92);
}
.pn-mob-act-primary {
    width: 58px;
    height: 58px;
    font-size: 21px;
}
.pn-mob-act-secondary {
    width: 48px;
    height: 48px;
    font-size: 18px;
}
.pn-mob-act-lbl {
    font-size: 8.5px;
    margin-top: -1px;
    opacity: 0.9;
}
        `;
        document.head.appendChild(this.styleEl);
    }

    private buildDom() {
        this.root = document.createElement('div');
        this.root.id = 'pn-mobile-root';

        // Top-Center Minecraft-style translucent gray bar
        this.topBar = document.createElement('div');
        this.topBar.className = 'pn-mob-top-bar';
        this.root.appendChild(this.topBar);

        // Bottom-Left: Joystick / D-Pad (clean, no clutter!)
        const left = document.createElement('div');
        left.className = 'pn-mob-left';

        this.joyWrap = document.createElement('div');
        this.joyWrap.className = 'pn-joy-base';
        this.joyKnob = document.createElement('div');
        this.joyKnob.className = 'pn-joy-knob';
        this.joyWrap.appendChild(this.joyKnob);
        left.appendChild(this.joyWrap);

        this.dpadWrap = document.createElement('div');
        this.dpadWrap.className = 'pn-dpad-grid';
        this.dpadWrap.innerHTML = `
            <div></div><div class="pn-dpad-btn" data-dir="north">▲</div><div></div>
            <div class="pn-dpad-btn" data-dir="west">◀</div><div class="pn-dpad-center"></div><div class="pn-dpad-btn" data-dir="east">▶</div>
            <div></div><div class="pn-dpad-btn" data-dir="south">▼</div><div></div>
        `;
        left.appendChild(this.dpadWrap);

        // Bottom-Right: Compact translucent gray action buttons
        const right = document.createElement('div');
        right.className = 'pn-mob-right';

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

        right.appendChild(this.secondaryBtn);
        right.appendChild(this.primaryBtn);

        this.root.appendChild(left);
        this.root.appendChild(right);
        document.body.appendChild(this.root);
    }

    private syncControlStyle() {
        const style = getMobileControlStyle();
        this.joyWrap.style.display = style === 'joystick' ? 'block' : 'none';
        this.dpadWrap.style.display = style === 'dpad' ? 'grid' : 'none';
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
            this.topBar.appendChild(this.mkTopBtn('🚪 Keluar', () => this.callbacks?.onPause?.()));
            this.primaryBtn.innerHTML = '<span>💬</span><span class="pn-mob-act-lbl">Aksi</span>';
            this.secondaryBtn.innerHTML = '<span>🚪</span><span class="pn-mob-act-lbl">Keluar</span>';
        } else {
            this.topBar.appendChild(this.mkTopBtn('⏸', () => this.callbacks?.onPause?.()));
            this.topBar.appendChild(this.mkTopBtn('🎒', () => this.callbacks?.onOpenBag?.()));
            this.topBar.appendChild(this.mkTopBtn('🗺️', () => this.callbacks?.onToggleMap?.()));
            this.primaryBtn.innerHTML = '<span>⛏️</span><span class="pn-mob-act-lbl">Alat</span>';
            this.secondaryBtn.innerHTML = '<span>💬</span><span class="pn-mob-act-lbl">Aksi</span>';
        }
    }

    private bindJoystick() {
        const maxR = 36;
        const deadZone = 11;

        const updateFromEvent = (e: PointerEvent) => {
            const rect = this.joyWrap.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            let dx = e.clientX - cx;
            let dy = e.clientY - cy;
            const dist = Math.hypot(dx, dy);
            if (dist > maxR) {
                dx = (dx / dist) * maxR;
                dy = (dy / dist) * maxR;
            }
            this.joyKnob.style.transform = `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px))`;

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
            if (Math.hypot(rx, ry) >= 10) {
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
