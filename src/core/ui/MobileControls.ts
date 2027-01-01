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

/** Crisp monochrome SVG icons styled to match Pinenova's earthy wood-and-parchment theme (Minecraft Bedrock minimalism). */
const ICONS = {
    pause: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>`,
    bag: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7V6a4 4 0 0 1 8 0v1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><rect x="5" y="7" width="14" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 12h14M10 12v2.5h4V12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    map: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5L9.5 4.5L14.5 6.5L20 4.5V17.5L14.5 19.5L9.5 17.5L4 19.5V6.5Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M9.5 4.5V17.5M14.5 6.5V19.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`,
    horse: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 5l2 2-1.5 2.5L19 13v6h-2.2v-4.2h-5.6V19H9v-5.5l-2.5 1.2L5 12.8l3.2-2.6L11 9.5l3.5-3.5L17 5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><circle cx="15.8" cy="7.5" r="0.9" fill="currentColor"/></svg>`,
    torch: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5c2.2 2.2 3.2 4 3.2 5.6a3.2 3.2 0 1 1-6.4 0c0-1.6 1-3.4 3.2-5.6z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M10.2 13h3.6l-.8 7.5h-2l-.8-7.5z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>`,
    bomb: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="14" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M14.8 9.2l2.4-2.4M17 4.5l1.5 1M19.5 7l1 .8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>`,
    tool: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5c2.2.8 4 2.6 4.8 4.8l-2 1.2c-.6-1.4-1.8-2.6-3.2-3.2l.4-2.8z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M14.6 9.4L5.8 18.2a1.3 1.3 0 0 0 1.8 1.8l8.8-8.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 6.2l3.8 3.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    interact: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v6A2.5 2.5 0 0 1 16.5 15H11l-4 3.5V15h-.5A2.5 2.5 0 0 1 5 12.5v-6z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="9.5" cy="9.5" r="1.1" fill="currentColor"/><circle cx="12" cy="9.5" r="1.1" fill="currentColor"/><circle cx="14.5" cy="9.5" r="1.1" fill="currentColor"/></svg>`,
    ladder: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4v16M16 4v16M8 8h8M8 12h8M8 16h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    door: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 20V5a1.5 1.5 0 0 1 1.5-1.5h7A1.5 1.5 0 0 1 16 5v15M4 20h16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><circle cx="13" cy="12" r="1.1" fill="currentColor"/></svg>`,
    sprint: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 7l5 5-5 5M13 7l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    up: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7l6.5 8.5h-13L12 7z" fill="currentColor"/></svg>`,
    down: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 17l-6.5-8.5h13L12 17z" fill="currentColor"/></svg>`,
    left: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 12l8.5-6.5v13L7 12z" fill="currentColor"/></svg>`,
    right: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 12l-8.5 6.5v-13L17 12z" fill="currentColor"/></svg>`,
};

/**
 * MobileControls — Ultra-clean, minimalist Minecraft Bedrock-inspired touch controls for Android/iOS.
 * - Pure icon-only monochrome SVG glyphs matched to Pinenova's warm wood-and-parchment palette.
 * - Translucent semi-transparent silhouettes so the HD-2D world stays open and unobstructed.
 * - Adjustable controller scale (`75%`–`165%`, default `125%`) + Joystick ↔ D-Pad switch in Settings.
 * - Zero overhead on Desktop (never mounts unless `isMobileDevice()` is true).
 */
export class MobileControls {
    public static activeDirs: Set<'north' | 'south' | 'east' | 'west'> = new Set();
    public static holdingPrimary: boolean = false;
    public static sprintToggled: boolean = false;
    public static joySprint: boolean = false;

    public static isSprinting(): boolean {
        return this.sprintToggled || this.joySprint;
    }

    private static instance: MobileControls | null = null;
    private root!: HTMLDivElement;
    private styleEl!: HTMLStyleElement;
    private topBar!: HTMLDivElement;
    private leftWrap!: HTMLDivElement;
    private rightWrap!: HTMLDivElement;
    private joyWrap!: HTMLDivElement;
    private joyKnob!: HTMLDivElement;
    private joySprintBtn!: HTMLButtonElement;
    private dpadWrap!: HTMLDivElement;
    private dpadCenterBtn!: HTMLButtonElement;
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
}

/* Minimalist Translucent Top-Center Utility Bar (Minecraft Bedrock Style) */
.pn-mob-top-bar {
    position: fixed;
    top: max(6px, env(safe-area-inset-top, 6px));
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 5px;
    pointer-events: none;
}
.pn-mob-top-btn {
    pointer-events: auto;
    width: 34px;
    height: 30px;
    padding: 0;
    border-radius: 6px;
    background: rgba(44, 29, 17, 0.44);
    border: 1.5px solid rgba(226, 195, 146, 0.42);
    backdrop-filter: blur(2px);
    -webkit-backdrop-filter: blur(2px);
    color: rgba(248, 237, 218, 0.86);
    display: flex;
    align-items: center;
    justify-content: center;
    touch-action: none;
    transition: background 0.08s ease, border-color 0.08s ease, transform 0.08s ease;
}
.pn-mob-top-btn svg {
    width: 17px;
    height: 17px;
    filter: drop-shadow(0 1px 1px rgba(0,0,0,0.45));
}
.pn-mob-top-btn:active,
.pn-mob-top-btn.sprint-on {
    background: rgba(112, 74, 40, 0.76);
    border-color: rgba(253, 230, 138, 0.88);
    color: #fff8e7;
    transform: scale(0.93);
}
.pn-mob-top-btn.sprint-on {
    transform: none;
}

/* Bottom-Left Translucent Movement Pad (scalable from Settings!) */
.pn-mob-left {
    position: fixed;
    left: max(14px, env(safe-area-inset-left, 14px));
    bottom: max(14px, env(safe-area-inset-bottom, 14px));
    transform-origin: bottom left;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 7px;
    pointer-events: none;
}
.pn-joy-sprint-btn {
    pointer-events: auto;
    width: 38px;
    height: 26px;
    border-radius: 7px;
    background: rgba(44, 29, 17, 0.42);
    border: 1.5px solid rgba(226, 195, 146, 0.40);
    backdrop-filter: blur(1.5px);
    -webkit-backdrop-filter: blur(1.5px);
    color: rgba(248, 237, 218, 0.78);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    touch-action: none;
    transition: background 0.08s ease, border-color 0.08s ease, transform 0.08s ease;
}
.pn-joy-sprint-btn svg {
    width: 16px;
    height: 16px;
}
.pn-joy-sprint-btn.sprint-on {
    background: rgba(126, 84, 44, 0.78);
    border-color: rgba(253, 230, 138, 0.90);
    color: #fff8e7;
}
.pn-joy-base {
    pointer-events: auto;
    position: relative;
    width: 112px;
    height: 112px;
    border-radius: 50%;
    background: rgba(44, 29, 17, 0.32);
    border: 1.5px solid rgba(226, 195, 146, 0.42);
    backdrop-filter: blur(1.5px);
    -webkit-backdrop-filter: blur(1.5px);
    touch-action: none;
}
.pn-joy-knob {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 42px;
    height: 42px;
    border-radius: 50%;
    transform: translate(-50%, -50%);
    background: rgba(245, 232, 208, 0.46);
    border: 1.5px solid rgba(253, 230, 138, 0.62);
    box-shadow: 0 2px 6px rgba(0,0,0,0.28);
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
    background: rgba(44, 29, 17, 0.42);
    border: 1.5px solid rgba(226, 195, 146, 0.40);
    border-radius: 7px;
    color: rgba(248, 237, 218, 0.80);
    display: flex;
    align-items: center;
    justify-content: center;
    backdrop-filter: blur(1.5px);
    -webkit-backdrop-filter: blur(1.5px);
    pointer-events: none;
}
.pn-dpad-btn svg {
    width: 18px;
    height: 18px;
    filter: drop-shadow(0 1px 1px rgba(0,0,0,0.4));
}
.pn-dpad-btn.active {
    background: rgba(126, 84, 44, 0.74);
    border-color: rgba(253, 230, 138, 0.86);
    color: #fff8e7;
    transform: scale(0.93);
}
.pn-dpad-center {
    pointer-events: auto;
    border-radius: 7px;
    background: rgba(44, 29, 17, 0.34);
    border: 1.5px solid rgba(226, 195, 146, 0.36);
    color: rgba(248, 237, 218, 0.74);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    touch-action: none;
    transition: background 0.08s ease, border-color 0.08s ease;
}
.pn-dpad-center svg {
    width: 16px;
    height: 16px;
}
.pn-dpad-center.sprint-on {
    background: rgba(126, 84, 44, 0.80);
    border-color: rgba(253, 230, 138, 0.92);
    color: #fff8e7;
}

/* Bottom-Right Minimalist Icon-Only Action Buttons (scalable from Settings!) */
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
    background: rgba(44, 29, 17, 0.46);
    border: 1.5px solid rgba(226, 195, 146, 0.46);
    backdrop-filter: blur(2px);
    -webkit-backdrop-filter: blur(2px);
    color: rgba(248, 237, 218, 0.88);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    touch-action: none;
    transition: background 0.08s ease, border-color 0.08s ease, transform 0.08s ease;
}
.pn-mob-act-btn svg {
    filter: drop-shadow(0 1px 1.5px rgba(0,0,0,0.45));
}
.pn-mob-act-btn:active {
    background: rgba(126, 84, 44, 0.78);
    border-color: rgba(253, 230, 138, 0.90);
    color: #fff8e7;
    transform: scale(0.92);
}
.pn-mob-act-primary {
    width: 58px;
    height: 58px;
}
.pn-mob-act-primary svg {
    width: 26px;
    height: 26px;
}
.pn-mob-act-secondary {
    width: 48px;
    height: 48px;
}
.pn-mob-act-secondary svg {
    width: 21px;
    height: 21px;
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

        this.joySprintBtn = document.createElement('button');
        this.joySprintBtn.className = 'pn-joy-sprint-btn';
        this.joySprintBtn.setAttribute('aria-label', 'Toggle Sprint');
        this.joySprintBtn.innerHTML = ICONS.sprint;
        this.joySprintBtn.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.toggleSprint();
        });
        this.leftWrap.appendChild(this.joySprintBtn);

        this.joyWrap = document.createElement('div');
        this.joyWrap.className = 'pn-joy-base';
        this.joyKnob = document.createElement('div');
        this.joyKnob.className = 'pn-joy-knob';
        this.joyWrap.appendChild(this.joyKnob);
        this.leftWrap.appendChild(this.joyWrap);

        this.dpadWrap = document.createElement('div');
        this.dpadWrap.className = 'pn-dpad-grid';
        this.dpadWrap.innerHTML = `
            <div></div><div class="pn-dpad-btn" data-dir="north">${ICONS.up}</div><div></div>
            <div class="pn-dpad-btn" data-dir="west">${ICONS.left}</div><button class="pn-dpad-center" type="button" aria-label="Toggle Sprint">${ICONS.sprint}</button><div class="pn-dpad-btn" data-dir="east">${ICONS.right}</div>
            <div></div><div class="pn-dpad-btn" data-dir="south">${ICONS.down}</div><div></div>
        `;
        this.dpadCenterBtn = this.dpadWrap.querySelector('.pn-dpad-center') as HTMLButtonElement;
        this.dpadCenterBtn.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.toggleSprint();
        });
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

    private toggleSprint() {
        MobileControls.sprintToggled = !MobileControls.sprintToggled;
        this.joySprintBtn?.classList.toggle('sprint-on', MobileControls.sprintToggled);
        this.dpadCenterBtn?.classList.toggle('sprint-on', MobileControls.sprintToggled);
    }

    private syncControlStyleAndScale() {
        const style = getMobileControlStyle();
        const scale = getMobileControlScale();
        this.joyWrap.style.display = style === 'joystick' ? 'block' : 'none';
        this.joySprintBtn.style.display = style === 'joystick' ? 'flex' : 'none';
        this.dpadWrap.style.display = style === 'dpad' ? 'grid' : 'none';
        this.leftWrap.style.transform = `scale(${scale})`;
        this.rightWrap.style.transform = `scale(${Math.min(1.4, Math.max(0.85, scale * 0.94))})`;
        MobileControls.activeDirs.clear();
    }

    private mkTopBtn(svgIcon: string, ariaLabel: string, fn: () => void): HTMLButtonElement {
        const b = document.createElement('button');
        b.className = 'pn-mob-top-btn';
        b.setAttribute('aria-label', ariaLabel);
        b.innerHTML = svgIcon;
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
            this.topBar.appendChild(this.mkTopBtn(ICONS.pause, 'Pause', () => this.callbacks?.onPause?.()));
            this.topBar.appendChild(this.mkTopBtn(ICONS.torch, 'Torch', () => this.callbacks?.onMineTorch?.()));
            this.topBar.appendChild(this.mkTopBtn(ICONS.bomb, 'Bomb', () => this.callbacks?.onMineBomb?.()));
            this.primaryBtn.innerHTML = ICONS.tool;
            this.primaryBtn.setAttribute('aria-label', 'Mine');
            this.secondaryBtn.innerHTML = ICONS.ladder;
            this.secondaryBtn.setAttribute('aria-label', 'Descend');
        } else if (this.context === 'interior') {
            // Keep top-center completely clear so house title is never overlapped!
            this.primaryBtn.innerHTML = ICONS.interact;
            this.primaryBtn.setAttribute('aria-label', 'Interact');
            this.secondaryBtn.innerHTML = ICONS.door;
            this.secondaryBtn.setAttribute('aria-label', 'Exit');
        } else {
            // Ultra-minimalist top bar: ONLY Pause! (Map = tap minimap, Bag = tap hotbar •••, Sprint = above Joystick / D-Pad center)
            this.topBar.appendChild(this.mkTopBtn(ICONS.pause, 'Pause', () => this.callbacks?.onPause?.()));
            this.primaryBtn.innerHTML = ICONS.tool;
            this.primaryBtn.setAttribute('aria-label', 'Use Tool');
            this.secondaryBtn.innerHTML = ICONS.interact;
            this.secondaryBtn.setAttribute('aria-label', 'Interact');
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
            // Push Joystick >= 74% toward outer rim to Run smoothly; keep inside to Walk gently!
            MobileControls.joySprint = dist >= maxR * 0.74;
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
            MobileControls.joySprint = false;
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
