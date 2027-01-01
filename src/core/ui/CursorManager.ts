import { isMobileDevice } from '../utils/Platform';

/**
 * CursorManager — Custom Cozy Pixel-Art Mouse Cursors for Pinenova.
 * Automatically disabled on Android / Mobile touchscreens so finger tapping is clean with zero cursor!
 * Zero-allocation O(1) dirty-checked cursor switching across WebGL canvas & DOM HUD.
 */
export type WorldCursorKind =
    | 'default'
    | 'pointer'
    | 'talk'
    | 'harvest'
    | 'tool_ok'
    | 'tool_bad'
    | 'combat';

function svgCursor(svgInner: string, hotX: number, hotY: number, fallback: string = 'auto'): string {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28" shape-rendering="crispEdges">${svgInner}</svg>`;
    return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}") ${hotX} ${hotY}, ${fallback}`;
}

// Shared warm wood-and-gold fantasy pixel arrow base (hotspot 2,2)
const BASE_ARROW = `
<path d="M2 2h3v2h2v2h2v2h2v2h2v2h2v3h-5v2h2v4h-3v-4H7v2H5v2H2V2z" fill="#261308"/>
<path d="M3 3h2v2h2v2h2v2h2v2h2v2H9v2h2v4h-1v-4H7v-1H5v2H3V3z" fill="#f6c453"/>
<path d="M3 3h1v12H3V3zm1 1h1v2h2v2h2v2h2v2H8v1H5V4z" fill="#fef3c7"/>
<rect x="8" y="15" width="2" height="4" fill="#9a5b25"/>
`;

const CURSORS: Record<WorldCursorKind, string> = {
    default: svgCursor(BASE_ARROW, 2, 2, 'default'),

    pointer: svgCursor(
        `
        <path d="M7 2h4v6h7v2h2v8h-2v4H8v-2H6v-4H4v-5h3V2z" fill="#261308"/>
        <path d="M8 3h2v7h7v2h1v6h-1v3H9v-2H7v-4H5v-3h3V3z" fill="#fde68a"/>
        <rect x="8" y="3" width="1" height="7" fill="#fffbeb"/>
        <rect x="11" y="9" width="1" height="4" fill="#d97706"/>
        <rect x="14" y="9" width="1" height="4" fill="#d97706"/>
        <rect x="8" y="19" width="9" height="2" fill="#f59e0b"/>
        `,
        8,
        2,
        'pointer'
    ),

    talk: svgCursor(
        BASE_ARROW +
            `
            <rect x="14" y="14" width="13" height="10" fill="#261308"/>
            <rect x="15" y="15" width="11" height="8" fill="#fffbeb"/>
            <rect x="16" y="24" width="3" height="2" fill="#261308"/>
            <rect x="17" y="23" width="2" height="2" fill="#fffbeb"/>
            <rect x="17" y="18" width="2" height="2" fill="#d97706"/>
            <rect x="20" y="18" width="2" height="2" fill="#d97706"/>
            <rect x="23" y="18" width="2" height="2" fill="#d97706"/>
            `,
        2,
        2,
        'pointer'
    ),

    harvest: svgCursor(
        BASE_ARROW +
            `
            <rect x="15" y="14" width="11" height="11" fill="#261308"/>
            <rect x="16" y="15" width="9" height="9" fill="#166534"/>
            <rect x="17" y="16" width="7" height="7" fill="#4ade80"/>
            <rect x="19" y="17" width="3" height="5" fill="#fef08a"/>
            <rect x="18" y="18" width="5" height="3" fill="#fef08a"/>
            `,
        2,
        2,
        'pointer'
    ),

    tool_ok: svgCursor(
        BASE_ARROW +
            `
            <rect x="15" y="15" width="11" height="11" fill="#14532d"/>
            <rect x="16" y="16" width="9" height="9" fill="#22c55e"/>
            <rect x="19" y="17" width="3" height="7" fill="#ffffff"/>
            <rect x="17" y="19" width="7" height="3" fill="#ffffff"/>
            `,
        2,
        2,
        'crosshair'
    ),

    tool_bad: svgCursor(
        BASE_ARROW +
            `
            <rect x="15" y="15" width="11" height="11" fill="#450a0a"/>
            <rect x="16" y="16" width="9" height="9" fill="#ef4444"/>
            <rect x="17" y="17" width="2" height="2" fill="#ffffff"/>
            <rect x="22" y="17" width="2" height="2" fill="#ffffff"/>
            <rect x="19" y="19" width="3" height="3" fill="#ffffff"/>
            <rect x="17" y="22" width="2" height="2" fill="#ffffff"/>
            <rect x="22" y="22" width="2" height="2" fill="#ffffff"/>
            `,
        2,
        2,
        'not-allowed'
    ),

    combat: svgCursor(
        `
        <rect x="12" y="2" width="4" height="6" fill="#261308"/>
        <rect x="12" y="20" width="4" height="6" fill="#261308"/>
        <rect x="2" y="12" width="6" height="4" fill="#261308"/>
        <rect x="20" y="12" width="6" height="4" fill="#261308"/>
        <rect x="13" y="3" width="2" height="4" fill="#f87171"/>
        <rect x="13" y="21" width="2" height="4" fill="#f87171"/>
        <rect x="3" y="13" width="4" height="2" fill="#f87171"/>
        <rect x="21" y="13" width="4" height="2" fill="#f87171"/>
        <rect x="11" y="11" width="6" height="6" fill="#261308"/>
        <rect x="12" y="12" width="4" height="4" fill="#fde047"/>
        `,
        14,
        14,
        'crosshair'
    ),
};

export class CursorManager {
    private static initialized = false;
    private static currentKind: WorldCursorKind = 'default';
    private static styleEl: HTMLStyleElement | null = null;

    static init() {
        if (this.initialized) return;
        this.initialized = true;
        if (isMobileDevice()) return; // Mobile touchscreens never show a mouse cursor!

        const style = document.createElement('style');
        style.id = 'pinenova-custom-cursors';
        style.textContent = `
            html, body, #game-container, #game-container canvas, #pinenova-hud {
                cursor: ${CURSORS.default};
            }
            button, .pn-btn, .pn-tab-btn, .pn-slot, .pn-slot-expand, .pn-minimap-box, a, [role="button"], select, label,
            #game-container canvas[style*="pointer"] {
                cursor: ${CURSORS.pointer} !important;
            }
        `;
        document.head.appendChild(style);
        this.styleEl = style;
    }

    static setWorldCursor(kind: WorldCursorKind) {
        if (isMobileDevice()) return;
        if (!this.initialized) this.init();
        if (kind === this.currentKind) return;
        this.currentKind = kind;
        const container = document.getElementById('game-container');
        const canvas = container?.querySelector('canvas') as HTMLCanvasElement | null;
        const cssVal = CURSORS[kind] || CURSORS.default;
        if (container) container.style.cursor = cssVal;
        if (canvas) canvas.style.cursor = cssVal;
        void this.styleEl;
    }
}
