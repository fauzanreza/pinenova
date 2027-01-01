import {
    getMobileControlStyle,
    isMobileDevice,
    onMobileSettingsChange,
    toggleMobileControlStyle,
} from '../utils/Platform';

export type MobileSceneContext = 'world' | 'mine' | 'hidden';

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
 * MobileControls — Auto-detected, multi-touch ergonomic controller for Android / iOS.
 * - Supports instant switching between Virtual Analog Joystick and 4-Way D-Pad (persisted).
 * - Multi-touch safe: walk with left thumb while tapping objects/NPCs or action buttons with right thumb!
 * - Zero overhead on Desktop (never mounts unless `isMobileDevice()` is true).
 */
export class MobileControls {
    /** Live directional input read by WorldScene & MineScene in O(1) */
    public static activeDirs: Set<'north' | 'south' | 'east' | 'west'> = new Set();
    /** True while player is holding the Primary Action button (enables continuous mining!) */
    public static holdingPrimary: boolean = false;

    private static instance: MobileControls | null = null;
    private root!: HTMLDivElement;
    private styleEl!: HTMLStyleElement;
    private joyWrap!: HTMLDivElement;
    private joyKnob!: HTMLDivElement;
    private dpadWrap!: HTMLDivElement;
    private switchBtn!: HTMLButtonElement;
    private rightCluster!: HTMLDivElement;
    private primaryBtn!: HTMLButtonElement;
    private secondaryBtn!: HTMLButtonElement;
    private extraBtnA!: HTMLButtonElement;
    private extraBtnB!: HTMLButtonElement;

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
.pn-mob-left {
    position: fixed;
    left: max(14px, env(safe-area-inset-left, 14px));
    bottom: max(16px, env(safe-area-inset-bottom, 16px));
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    pointer-events: none;
}
.pn-mob-switch {
    pointer-events: auto;
    background: rgba(42, 26, 15, 0.78);
    border: 2px solid #d4a359;
    border-radius: 999px;
    color: #fde68a;
    font-family: "Pixelify Sans", monospace;
    font-size: 11px;
    font-weight: 700;
    padding: 3px 10px;
    box-shadow: 0 3px 10px rgba(0,0,0,0.45);
    touch-action: none;
}
.pn-mob-switch:active { transform: scale(0.94); }

/* Virtual Analog Joystick */
.pn-joy-base {
    pointer-events: auto;
    position: relative;
    width: 122px;
    height: 122px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(58, 36, 20, 0.42) 0%, rgba(28, 17, 10, 0.68) 100%);
    border: 2.5px solid rgba(234, 179, 8, 0.62);
    box-shadow: 0 6px 20px rgba(0,0,0,0.48), inset 0 0 14px rgba(0,0,0,0.35);
    touch-action: none;
}
.pn-joy-knob {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    transform: translate(-50%, -50%);
    background: radial-gradient(circle at 35% 30%, #fef08a 0%, #d97706 68%, #78350f 100%);
    border: 2.5px solid #2b160a;
    box-shadow: 0 4px 12px rgba(0,0,0,0.55);
    pointer-events: none;
}

/* Classic 4-Way D-Pad */
.pn-dpad-grid {
    pointer-events: auto;
    display: grid;
    grid-template-columns: repeat(3, 44px);
    grid-template-rows: repeat(3, 44px);
    gap: 3px;
    touch-action: none;
}
.pn-dpad-btn {
    background: rgba(42, 26, 15, 0.72);
    border: 2px solid rgba(234, 179, 8, 0.65);
    border-radius: 10px;
    color: #fef3c7;
    font-size: 18px;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 4px 10px rgba(0,0,0,0.42);
    pointer-events: none;
}
.pn-dpad-btn.active {
    background: rgba(217, 119, 6, 0.85);
    border-color: #fef08a;
    transform: scale(0.93);
}
.pn-dpad-center {
    border-radius: 50%;
    background: rgba(28, 17, 10, 0.52);
    border: 2px solid rgba(212, 163, 89, 0.35);
    pointer-events: none;
}

/* Right Action Cluster */
.pn-mob-right {
    position: fixed;
    right: max(14px, env(safe-area-inset-right, 14px));
    bottom: max(16px, env(safe-area-inset-bottom, 16px));
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 10px;
    pointer-events: none;
}
.pn-mob-mini-row {
    display: flex;
    gap: 7px;
    pointer-events: none;
}
.pn-mob-mini-btn {
    pointer-events: auto;
    width: 40px;
    height: 40px;
    border-radius: 11px;
    background: rgba(34, 22, 14, 0.78);
    border: 2px solid #d4a359;
    color: #fef3c7;
    font-size: 17px;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 4px 12px rgba(0,0,0,0.45);
    touch-action: none;
}
.pn-mob-mini-btn:active { transform: scale(0.92); background: rgba(180, 83, 9, 0.85); }

.pn-mob-act-row {
    display: flex;
    align-items: flex-end;
    gap: 10px;
    pointer-events: none;
}
.pn-mob-act-btn {
    pointer-events: auto;
    border-radius: 50%;
    border: 2.5px solid #fef08a;
    color: #fff;
    font-family: "Pixelify Sans", monospace;
    font-weight: 700;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    box-shadow: 0 6px 16px rgba(0,0,0,0.52);
    touch-action: none;
}
.pn-mob-act-btn:active { transform: scale(0.92); }
.pn-mob-act-primary {
    width: 68px;
    height: 68px;
    font-size: 24px;
    background: radial-gradient(circle at 30% 25%, #f59e0b 0%, #b45309 80%);
}
.pn-mob-act-secondary {
    width: 56px;
    height: 56px;
    font-size: 20px;
    background: radial-gradient(circle at 30% 25%, #38bdf8 0%, #0369a1 85%);
}
.pn-mob-act-lbl {
    font-size: 9px;
    margin-top: -2px;
    text-shadow: 1px 1px 0 #000;
}
        `;
        document.head.appendChild(this.styleEl);
    }

    private buildDom() {
        this.root = document.createElement('div');
        this.root.id = 'pn-mobile-root';

        // Left side: Switch pill + Joystick / D-Pad
        const left = document.createElement('div');
        left.className = 'pn-mob-left';

        this.switchBtn = document.createElement('button');
        this.switchBtn.className = 'pn-mob-switch';
        this.switchBtn.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleMobileControlStyle();
        });
        left.appendChild(this.switchBtn);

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

        // Right side: Mini utilities + Primary & Secondary action buttons
        this.rightCluster = document.createElement('div');
        this.rightCluster.className = 'pn-mob-right';

        const miniRow = document.createElement('div');
        miniRow.className = 'pn-mob-mini-row';

        this.extraBtnA = document.createElement('button');
        this.extraBtnA.className = 'pn-mob-mini-btn';
        this.extraBtnA.textContent = '🗺️';
        this.extraBtnA.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (this.context === 'mine') this.callbacks?.onMineTorch?.();
            else this.callbacks?.onToggleMap?.();
        });

        this.extraBtnB = document.createElement('button');
        this.extraBtnB.className = 'pn-mob-mini-btn';
        this.extraBtnB.textContent = '🎒';
        this.extraBtnB.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (this.context === 'mine') this.callbacks?.onMineBomb?.();
            else this.callbacks?.onOpenBag?.();
        });

        const pauseBtn = document.createElement('button');
        pauseBtn.className = 'pn-mob-mini-btn';
        pauseBtn.textContent = '⏸';
        pauseBtn.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.callbacks?.onPause?.();
        });

        miniRow.appendChild(this.extraBtnA);
        miniRow.appendChild(this.extraBtnB);
        miniRow.appendChild(pauseBtn);
        this.rightCluster.appendChild(miniRow);

        const actRow = document.createElement('div');
        actRow.className = 'pn-mob-act-row';

        this.secondaryBtn = document.createElement('button');
        this.secondaryBtn.className = 'pn-mob-act-btn pn-mob-act-secondary';
        this.secondaryBtn.innerHTML = '<span>💬</span><span class="pn-mob-act-lbl">Aksi</span>';
        this.secondaryBtn.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.callbacks?.onSecondaryAction();
        });

        this.primaryBtn = document.createElement('button');
        this.primaryBtn.className = 'pn-mob-act-btn pn-mob-act-primary';
        this.primaryBtn.innerHTML = '<span>⛏️</span><span class="pn-mob-act-lbl">Alat</span>';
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

        actRow.appendChild(this.secondaryBtn);
        actRow.appendChild(this.primaryBtn);
        this.rightCluster.appendChild(actRow);

        this.root.appendChild(left);
        this.root.appendChild(this.rightCluster);
        document.body.appendChild(this.root);
    }

    private syncControlStyle() {
        const style = getMobileControlStyle();
        this.joyWrap.style.display = style === 'joystick' ? 'block' : 'none';
        this.dpadWrap.style.display = style === 'dpad' ? 'grid' : 'none';
        this.switchBtn.textContent = style === 'joystick' ? '🕹️ Joystick ⇄' : '✚ Panah ⇄';
        MobileControls.activeDirs.clear();
    }

    private syncContextUI() {
        if (this.context === 'hidden') {
            this.root.style.display = 'none';
            return;
        }
        this.root.style.display = 'block';
        if (this.context === 'mine') {
            this.primaryBtn.innerHTML = '<span>⛏️</span><span class="pn-mob-act-lbl">Gali</span>';
            this.secondaryBtn.innerHTML = '<span>🕳️</span><span class="pn-mob-act-lbl">Turun</span>';
            this.extraBtnA.textContent = '🔥';
            this.extraBtnB.textContent = '💣';
        } else {
            this.primaryBtn.innerHTML = '<span>⛏️</span><span class="pn-mob-act-lbl">Alat</span>';
            this.secondaryBtn.innerHTML = '<span>💬</span><span class="pn-mob-act-lbl">Interaksi</span>';
            this.extraBtnA.textContent = '🗺️';
            this.extraBtnB.textContent = '🎒';
        }
    }

    private bindJoystick() {
        const maxR = 42;
        const deadZone = 13;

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
            try {
                this.joyWrap.setPointerCapture(e.pointerId);
            } catch {
                // ignore
            }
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
            if (Math.hypot(rx, ry) >= 12) {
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
            try {
                this.dpadWrap.setPointerCapture(e.pointerId);
            } catch {
                // ignore
            }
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
