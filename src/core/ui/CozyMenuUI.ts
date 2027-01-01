import * as Phaser from 'phaser';

export type CozyButtonVariant = 'wood' | 'pine' | 'slate' | 'amber' | 'crimson' | 'parchment';

interface Palette {
    fill: number;
    fillTop: number;
    fillBottom: number;
    border: number;
    hoverBorder: number;
    text: string;
    shadow: string;
}

const PALETTES: Record<CozyButtonVariant, Palette> = {
    wood: {
        fill: 0x7c502c,
        fillTop: 0x9c6a3d,
        fillBottom: 0x523118,
        border: 0xd4a359,
        hoverBorder: 0xfef08a,
        text: '#fff7e8',
        shadow: '#2b1608',
    },
    pine: {
        fill: 0x3b7a3e,
        fillTop: 0x549c52,
        fillBottom: 0x265229,
        border: 0xb7d98c,
        hoverBorder: 0xfef08a,
        text: '#f6ffef',
        shadow: '#152e16',
    },
    slate: {
        fill: 0x3c638a,
        fillTop: 0x5482b0,
        fillBottom: 0x274361,
        border: 0xa8c9e8,
        hoverBorder: 0xfef08a,
        text: '#f2f8ff',
        shadow: '#142436',
    },
    amber: {
        fill: 0xa86b24,
        fillTop: 0xc98734,
        fillBottom: 0x734614,
        border: 0xf5d07a,
        hoverBorder: 0xfff7c2,
        text: '#fffaf0',
        shadow: '#381e06',
    },
    crimson: {
        fill: 0x8f342e,
        fillTop: 0xb3473e,
        fillBottom: 0x5e1e1a,
        border: 0xe39e8f,
        hoverBorder: 0xfef08a,
        text: '#fff5f2',
        shadow: '#2e0c0a',
    },
    parchment: {
        fill: 0xe8d5b2,
        fillTop: 0xf5e8ce,
        fillBottom: 0xcab286,
        border: 0x8f6236,
        hoverBorder: 0xd4a359,
        text: '#3b2210',
        shadow: '#f8eedb',
    },
};

export interface CozyButtonHandle {
    container: Phaser.GameObjects.Container;
    labelText: Phaser.GameObjects.Text;
    setLabel: (text: string) => void;
}

/**
 * CozyMenuUI — Handcrafted Pinenova Cedar-Wood, Brass-Rivet & Parchment UI Kit.
 * Gives every menu (Main Menu, Pause, Settings, Help, Create/Load World) a cohesive,
 * warm indie-RPG identity with beveled planks, subtle wood grain, and tactile hover/press states.
 */
export class CozyMenuUI {
    /**
     * Draws a layered wooden/parchment RPG panel with carved bevel, subtle grain, and 4 antique brass corner rivets.
     */
    static createWoodPanel(
        scene: Phaser.Scene,
        x: number,
        y: number,
        width: number,
        height: number,
        opts: { style?: 'walnut' | 'parchment'; radius?: number; alpha?: number } = {}
    ): Phaser.GameObjects.Graphics {
        const style = opts.style ?? 'walnut';
        const r = opts.radius ?? 14;
        const alpha = opts.alpha ?? 0.96;
        const g = scene.add.graphics();
        const lx = x - width / 2;
        const ty = y - height / 2;

        // Soft drop shadow
        g.fillStyle(0x120904, 0.55);
        g.fillRoundedRect(lx + 4, ty + 6, width, height, r + 1);

        // Outer dark cedar trim
        g.fillStyle(0x2e190b, alpha);
        g.fillRoundedRect(lx - 3, ty - 3, width + 6, height + 6, r + 2);

        // Warm cedar mid-frame
        g.fillStyle(0x7c4f28, alpha);
        g.fillRoundedRect(lx, ty, width, height, r);

        // Top frame highlight bevel
        g.lineStyle(2, 0xd9a864, 0.85);
        g.strokeRoundedRect(lx + 1, ty + 1, width - 2, height - 2, r - 1);

        // Inner cavity
        const pad = 8;
        const innerFill = style === 'parchment' ? 0xf2e3c6 : 0x3b2313;
        const innerBorder = style === 'parchment' ? 0xa37544 : 0x5c391e;
        g.fillStyle(innerFill, alpha);
        g.fillRoundedRect(lx + pad, ty + pad, width - pad * 2, height - pad * 2, Math.max(4, r - 4));
        g.lineStyle(2, innerBorder, 0.9);
        g.strokeRoundedRect(lx + pad, ty + pad, width - pad * 2, height - pad * 2, Math.max(4, r - 4));

        // Subtle horizontal wood/parchment lines
        const lineColor = style === 'parchment' ? 0xd9c298 : 0x2b170b;
        g.lineStyle(1, lineColor, 0.22);
        for (let py = ty + pad + 18; py < ty + height - pad - 10; py += 22) {
            g.beginPath();
            g.moveTo(lx + pad + 8, py);
            g.lineTo(lx + width - pad - 8, py);
            g.strokePath();
        }

        // 4 Antique brass corner rivets
        const inset = 13;
        const corners = [
            [lx + inset, ty + inset],
            [lx + width - inset, ty + inset],
            [lx + inset, ty + height - inset],
            [lx + width - inset, ty + height - inset],
        ];
        for (const [cx, cy] of corners) {
            g.fillStyle(0x2b1608, 0.9);
            g.fillCircle(cx + 0.5, cy + 1, 3.6);
            g.fillStyle(0xe5b769, 1);
            g.fillCircle(cx, cy, 3.1);
            g.fillStyle(0xfff4cc, 0.9);
            g.fillCircle(cx - 0.8, cy - 0.8, 1.1);
        }

        return g;
    }

    /**
     * Creates a tactile, beveled wooden plaque button with hover lift, press depth, and corner rivets.
     */
    static createButton(
        scene: Phaser.Scene,
        x: number,
        y: number,
        label: string,
        opts: {
            width?: number;
            height?: number;
            fontSize?: string;
            variant?: CozyButtonVariant;
            onClick: () => void;
        }
    ): CozyButtonHandle {
        const w = opts.width ?? 320;
        const h = opts.height ?? 48;
        const fontSize = opts.fontSize ?? '22px';
        const pal = PALETTES[opts.variant ?? 'wood'];
        const r = Math.min(12, Math.round(h * 0.24));

        const container = scene.add.container(x, y);
        const gfx = scene.add.graphics();

        const drawState = (hovered: boolean, pressed: boolean) => {
            gfx.clear();
            const dy = pressed ? 2 : 0;

            // Ground shadow
            if (!pressed) {
                gfx.fillStyle(0x140a04, 0.52);
                gfx.fillRoundedRect(-w / 2 + 2, -h / 2 + 4, w, h, r);
            }

            // Outer dark outline
            gfx.fillStyle(0x241308, 1);
            gfx.fillRoundedRect(-w / 2 - 2, -h / 2 - 2 + dy, w + 4, h + 4, r + 1);

            // Base body
            gfx.fillStyle(pal.fill, 1);
            gfx.fillRoundedRect(-w / 2, -h / 2 + dy, w, h, r);

            // Upper warm bevel highlight band
            gfx.fillStyle(pal.fillTop, hovered ? 0.9 : 0.65);
            gfx.fillRoundedRect(-w / 2 + 2, -h / 2 + 2 + dy, w - 4, Math.max(8, h * 0.36), Math.max(3, r - 2));

            // Lower carved shadow band
            gfx.fillStyle(pal.fillBottom, 0.72);
            gfx.fillRoundedRect(-w / 2 + 2, h / 2 - Math.max(7, h * 0.22) + dy, w - 4, Math.max(6, h * 0.2), Math.max(3, r - 3));

            // Crisp gold/trim border
            gfx.lineStyle(hovered ? 2.5 : 1.8, hovered ? pal.hoverBorder : pal.border, hovered ? 1 : 0.85);
            gfx.strokeRoundedRect(-w / 2 + 1, -h / 2 + 1 + dy, w - 2, h - 2, r - 1);

            // Tiny side rivets (for wider plaques)
            if (w >= 110) {
                const rx = w / 2 - 11;
                for (const sx of [-rx, rx]) {
                    gfx.fillStyle(0x241308, 0.85);
                    gfx.fillCircle(sx, dy + 0.8, 2.3);
                    gfx.fillStyle(hovered ? 0xfef08a : pal.border, 0.95);
                    gfx.fillCircle(sx, dy, 1.8);
                }
            }
        };

        drawState(false, false);

        const labelText = scene.add
            .text(0, -1, label, {
                fontSize,
                fontFamily: '"Pixelify Sans", monospace',
                color: pal.text,
                fontStyle: 'bold',
                shadow: {
                    offsetX: 0,
                    offsetY: 2,
                    color: pal.shadow,
                    blur: 0,
                    fill: true,
                },
            })
            .setOrigin(0.5);

        const hit = scene.add.rectangle(0, 0, w, h, 0x000000, 0).setInteractive({ useHandCursor: true });

        let isOver = false;
        hit.on('pointerover', () => {
            isOver = true;
            drawState(true, false);
            scene.tweens.add({
                targets: container,
                scaleX: 1.025,
                scaleY: 1.025,
                duration: 90,
                ease: 'Quad.easeOut',
            });
        });
        hit.on('pointerout', () => {
            isOver = false;
            drawState(false, false);
            labelText.setY(-1);
            scene.tweens.add({
                targets: container,
                scaleX: 1,
                scaleY: 1,
                duration: 90,
                ease: 'Quad.easeOut',
            });
        });
        hit.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
            ptr.event.stopPropagation();
            drawState(true, true);
            labelText.setY(1);
            opts.onClick();
        });
        hit.on('pointerup', () => {
            drawState(isOver, false);
            labelText.setY(-1);
        });

        container.add([gfx, hit, labelText]);

        return {
            container,
            labelText,
            setLabel: (t: string) => labelText.setText(t),
        };
    }

    /**
     * Draws a carved header ribbon / divider banner inside a wood panel.
     */
    static createSectionHeader(
        scene: Phaser.Scene,
        x: number,
        y: number,
        title: string,
        width = 280,
        fontSize = '26px'
    ): Phaser.GameObjects.Container {
        const c = scene.add.container(x, y);
        const g = scene.add.graphics();

        g.fillStyle(0x2b1608, 0.9);
        g.fillRoundedRect(-width / 2, -20, width, 40, 10);
        g.lineStyle(2, 0xd9a864, 0.9);
        g.strokeRoundedRect(-width / 2, -20, width, 40, 10);

        const txt = scene.add
            .text(0, 0, title, {
                fontSize,
                fontFamily: '"Pixelify Sans", monospace',
                color: '#fde68a',
                fontStyle: 'bold',
                shadow: { offsetX: 0, offsetY: 2, color: '#1c0e05', blur: 0, fill: true },
            })
            .setOrigin(0.5);

        c.add([g, txt]);
        return c;
    }
}
