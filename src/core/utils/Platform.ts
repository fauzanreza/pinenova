/**
 * Platform — Auto-detects Android / iOS / Touch-First devices and manages
 * mobile control preferences (`joystick` vs `dpad`) persistently.
 */
export type MobileControlStyle = 'joystick' | 'dpad';

const KEY_CTRL_STYLE = 'pinenova_mobile_ctrl_style';
const KEY_FORCE_TOUCH = 'pinenova_force_touch_ui';

const listeners: Set<() => void> = new Set();

export function isMobileDevice(): boolean {
    if (typeof window === 'undefined') return false;
    try {
        if (localStorage.getItem(KEY_FORCE_TOUCH) === '1') return true;
        if (localStorage.getItem(KEY_FORCE_TOUCH) === '0') return false;
    } catch {
        // ignore storage restrictions
    }
    const ua = navigator.userAgent || '';
    if (/Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i.test(ua)) {
        return true;
    }
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const hasTouch = (navigator.maxTouchPoints || 0) > 0;
    return !!(coarse && hasTouch);
}

export function getMobileControlStyle(): MobileControlStyle {
    try {
        const v = localStorage.getItem(KEY_CTRL_STYLE);
        if (v === 'dpad' || v === 'joystick') return v;
    } catch {
        // ignore
    }
    return 'joystick';
}

export function setMobileControlStyle(style: MobileControlStyle) {
    try {
        localStorage.setItem(KEY_CTRL_STYLE, style);
    } catch {
        // ignore
    }
    for (const cb of listeners) cb();
}

export function toggleMobileControlStyle(): MobileControlStyle {
    const next: MobileControlStyle = getMobileControlStyle() === 'joystick' ? 'dpad' : 'joystick';
    setMobileControlStyle(next);
    return next;
}

export function onMobileSettingsChange(cb: () => void): () => void {
    listeners.add(cb);
    return () => listeners.delete(cb);
}
