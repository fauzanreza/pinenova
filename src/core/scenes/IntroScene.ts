import * as Phaser from 'phaser';
import { getSelectedSkinId } from '../ui/SkinMenuUI';
import { SoundFX } from '../utils/SoundFX';

interface IntroChapter {
    title: string;
    speaker: string;
    lines: string[];
    stage:
        | 'city_rain'
        | 'journey'
        | 'welcome'
        | 'ranch'
        | 'wild_horizon'
        | 'wild_camp'
        | 'city_sketch'
        | 'city_boulevard'
        | 'city_home';
}

const VILLAGE_CHAPTERS: IntroChapter[] = [
    {
        title: 'Babak I — Kota yang Tak Pernah Tidur',
        speaker: 'Narasi',
        lines: [
            'Bertahun-tahun berlalu di kota besar yang bising dan serba terburu-buru...',
            'Di balik jendela hujan malam itu, kamu sadar: hidupmu terus berjalan, namun hatimu mulai lupa bagaimana rasanya pulang.',
            'Hingga sepucuk kabar lama mengingatkanmu pada sebuah lembah tenang di ujung jalan setapak — Lembah Pinus.',
        ],
        stage: 'city_rain',
    },
    {
        title: 'Babak II — Langkah Seorang Perantau',
        speaker: 'Narasi',
        lines: [
            'Pagi itu, dengan sedikit bekal dan segenggam keberanian, kamu memutuskan merantau.',
            'Meninggalkan hiruk-pikuk kota demi memulai hidup dari awal, membangun sesuatu dengan tanganmu sendiri.',
        ],
        stage: 'journey',
    },
    {
        title: 'Babak III — Sambutan Hangat Kepala Desa',
        speaker: 'Kakek Oren (Kepala Desa)',
        lines: [
            '"Selamat datang di Lembah Pinus, nak! Wajahmu tampak lelah menempuh perjalanan jauh..."',
            '"Jangan khawatir. Di desa ini, siapa pun yang mau bekerja dengan jujur akan selalu menemukan keluarga."',
            '"Ikutlah denganku sebentar. Ada seseorang yang sudah lama menantikan kehadiran teman baru di sebelah barat desa."',
        ],
        stage: 'welcome',
    },
    {
        title: 'Babak IV — Gubuk Sederhana, Kuda Surya & Kakek Darma',
        speaker: 'Kakek Darma (Peternak Tua)',
        lines: [
            '"Ini Kakek Darma," kata Kakek Oren pelan. "Beliau sudah puluhan tahun mengurus peternakan ini sendirian."',
            '"Kini tenaganya tak lagi sekuat dulu... gubuk di sisi barat pagar ini dan ladang di depannya mulai terbengkalai."',
            'Kakek Darma tersenyum hangat: "Kalau kamu berkenan tinggal di gubuk sebelah dan menemani kakek serta kuda tua ini — Surya — gubuk itu milikmu, nak."',
            '"Dari gubuk sederhana ini, langkah barumu dimulai. Berjuanglah, bangun impianmu, dan jadikan Lembah Pinus rumah yang tak terlupakan."',
        ],
        stage: 'ranch',
    },
];

const CITY_CHAPTERS: IntroChapter[] = [
    {
        title: 'Babak I — Mimpi di Atas Kertas Sketsa',
        speaker: 'Narasi',
        lines: [
            'Sejak kecil, buku sketsamu selalu penuh dengan gambar jalanan bunga, lampu taman yang hangat, dan tetangga yang saling menyapa.',
            'Kamu selalu percaya: kota yang indah bukan dibangun dari menara beton yang dingin, melainkan dari kehangatan hati warganya.',
        ],
        stage: 'city_sketch',
    },
    {
        title: 'Babak II — Surat Panggilan dari Kota Pinenova',
        speaker: 'Wali Kota Ardi',
        lines: [
            'Suatu pagi, sepucuk surat berstempel Balai Kota Pinenova tiba di mejamu.',
            '"Kota Pinenova yang dulu ramai kini perlahan meredup... banyak anak muda pergi merantau, meninggalkan boulevard yang sepi."',
            '"Kami mendengar tentang semangatmu. Datanglah ke Kota Pinenova — jadilah perancang masa depan kota ini!"',
        ],
        stage: 'journey',
    },
    {
        title: 'Babak III — Sambutan di Grand Boulevard',
        speaker: 'Wali Kota Ardi',
        lines: [
            '"Selamat datang di Kota Pinenova, nak! Lihatlah boulevard batu dan alun-alun tua ini..."',
            '"Warga kami — Maya di kafenya, Bram di bengkelnya, dan Ibu Ratna di Koperasi Pusat — semuanya menaruh harapan besar padamu."',
            '"Mulailah dari hal kecil, dengarkan kisah warga, lalu rancang bangunan-bangunan baru dengan Cetak Biru [B]!"',
        ],
        stage: 'city_boulevard',
    },
    {
        title: 'Babak IV — Rumah Pertamamu di Jantung Kota',
        speaker: 'Wali Kota Ardi',
        lines: [
            '"Ini kunci Rumah Kota di sudut barat laut boulevard — hadiah dari seluruh warga untuk awal barumu di sini."',
            '"Jadilah tetangga yang hangat, bangun usahamu, temukan cinta sejatimu, dan nyalakan kembali cahaya Kota Pinenova!"',
        ],
        stage: 'city_home',
    },
];

const WILDERNESS_CHAPTERS: IntroChapter[] = [
    {
        title: 'Babak I — Panggilan Alam Bebas',
        speaker: 'Narasi',
        lines: [
            'Tidak ada peta warisan. Tidak ada desa yang menunggu. Tidak ada jalan yang sudah disiapkan orang lain.',
            'Hanya ransel tua, kapak kayu, dan keberanian untuk membuktikan bahwa dari tanah kosong pun sebuah keajaiban bisa lahir.',
        ],
        stage: 'wild_horizon',
    },
    {
        title: 'Babak II — Langkah Pertama di Rimba Perawan',
        speaker: 'Narasi',
        lines: [
            'Angin pegunungan menyapa lembut di antara pinus raksasa dan padang bunga liar yang belum pernah terjamah.',
            'Di kejauhan, kawanan kuda liar dan kelinci berlarian bebas — alam ini luas tanpa batas, menunggumu menuliskan sejarahmu sendiri.',
        ],
        stage: 'journey',
    },
    {
        title: 'Babak III — Api Unggun Pertama di Bawah Bintang',
        speaker: 'Narasi',
        lines: [
            'Malam pertama di alam liar mungkin sunyi, tapi percikan api unggun ini adalah tanda bahwa kamu tidak pernah menyerah.',
            'Setiap kayu yang kamu tebang, setiap batu yang kamu tambang, dan setiap dinding yang kamu dirikan akan menjadi fondasi rumahmu sendiri.',
        ],
        stage: 'wild_camp',
    },
    {
        title: 'Babak IV — Bangun Peradabanmu dari Nol!',
        speaker: 'Suara Hatimu',
        lines: [
            'Buka Cetak Biru Arsitek [B] kapan saja untuk membangun rumah pertamamu. Pasang Kasur, Lampu, dan Meja di dalamnya...',
            'Perlahan, para perantau lain akan datang menetap, membentuk desamu sendiri, hingga kelak kamu berdiri sebagai Walikota dari kota ciptaanmu!',
        ],
        stage: 'wild_camp',
    },
];

/**
 * IntroScene — Stardew Valley-style heartfelt pixel-art opening cutscene
 * tailored to the chosen World Structure ("Village", "City", or "None" Wilderness)!
 */
export class IntroScene extends Phaser.Scene {
    private chapters: IntroChapter[] = VILLAGE_CHAPTERS;
    private chapterIdx = 0;
    private lineIdx = 0;
    private stageContainer!: Phaser.GameObjects.Container;
    private chapterTitleEl!: Phaser.GameObjects.Text;
    private speakerEl!: Phaser.GameObjects.Text;
    private dialogEl!: Phaser.GameObjects.Text;
    private promptEl!: Phaser.GameObjects.Text;
    private isFinishing = false;

    constructor() {
        super({ key: 'IntroScene' });
    }

    init() {
        const mode = String(this.registry.get('introStructureType') || 'Village').toLowerCase();
        if (mode === 'city') {
            this.chapters = CITY_CHAPTERS;
        } else if (mode === 'none') {
            this.chapters = WILDERNESS_CHAPTERS;
        } else {
            this.chapters = VILLAGE_CHAPTERS;
        }
        this.chapterIdx = 0;
        this.lineIdx = 0;
        this.isFinishing = false;
    }

    create() {
        const w = this.scale.width;
        const h = this.scale.height;
        const cx = w / 2;

        this.cameras.main.setBackgroundColor('#090b12');
        this.stageContainer = this.add.container(0, 0).setDepth(5);

        // Top chapter header
        this.chapterTitleEl = this.add.text(cx, 36, '', {
            fontSize: '18px',
            fontFamily: '"Pixelify Sans", monospace',
            color: '#ffe39b',
            fontStyle: 'bold',
            stroke: '#140c08',
            strokeThickness: 3,
        }).setOrigin(0.5).setDepth(50);

        // Skip button top-right
        const skipBtn = this.add.text(w - 24, 24, 'Lewati [ESC] ⏭️', {
            fontSize: '13px',
            fontFamily: '"Pixelify Sans", monospace',
            color: '#e2d5c3',
            backgroundColor: '#2b180c',
            padding: { x: 10, y: 5 },
        }).setOrigin(1, 0).setDepth(60).setInteractive({ useHandCursor: true });
        skipBtn.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
            pointer.event.stopPropagation();
            this.finishIntro();
        });

        // Bottom cozy Stardew storybook dialogue box
        const boxW = Math.min(w - 48, 780);
        const boxH = 148;
        const boxY = h - boxH / 2 - 22;

        this.add.rectangle(cx, boxY, boxW, boxH, 0x3b2313, 0.96)
            .setStrokeStyle(4, 0xffd35c)
            .setDepth(45);

        this.speakerEl = this.add.text(cx - boxW / 2 + 22, boxY - boxH / 2 + 16, '', {
            fontSize: '15px',
            fontFamily: '"Pixelify Sans", monospace',
            color: '#ffd35c',
            fontStyle: 'bold',
        }).setDepth(50);

        this.dialogEl = this.add.text(cx - boxW / 2 + 22, boxY - boxH / 2 + 44, '', {
            fontSize: '16px',
            fontFamily: '"Pixelify Sans", monospace',
            color: '#fff6e5',
            wordWrap: { width: boxW - 44, useAdvancedWrap: true },
            lineSpacing: 6,
        }).setDepth(50);

        this.promptEl = this.add.text(cx + boxW / 2 - 20, boxY + boxH / 2 - 14, 'Klik / Spasi untuk lanjut ▸', {
            fontSize: '12px',
            fontFamily: '"Pixelify Sans", monospace',
            color: '#f3d7a8',
        }).setOrigin(1, 1).setDepth(50);

        this.tweens.add({
            targets: this.promptEl,
            alpha: 0.45,
            duration: 650,
            yoyo: true,
            repeat: -1,
        });

        // Controls
        this.input.on('pointerdown', () => this.advanceLine());
        this.input.keyboard?.on('keydown-SPACE', () => this.advanceLine());
        this.input.keyboard?.on('keydown-ENTER', () => this.advanceLine());
        this.input.keyboard?.on('keydown-ESC', () => this.finishIntro());

        this.renderChapter();
    }

    private advanceLine() {
        if (this.isFinishing) return;
        SoundFX.playAction('till');
        const ch = this.chapters[this.chapterIdx];
        if (this.lineIdx + 1 < ch.lines.length) {
            this.lineIdx++;
            this.dialogEl.setText(ch.lines[this.lineIdx]);
        } else if (this.chapterIdx + 1 < this.chapters.length) {
            this.chapterIdx++;
            this.lineIdx = 0;
            this.cameras.main.fadeIn(350, 0, 0, 0);
            this.renderChapter();
        } else {
            this.finishIntro();
        }
    }

    private renderChapter() {
        const ch = this.chapters[this.chapterIdx];
        this.chapterTitleEl.setText(ch.title);
        this.speakerEl.setText(ch.speaker);
        this.dialogEl.setText(ch.lines[this.lineIdx]);

        this.stageContainer.removeAll(true);

        const w = this.scale.width;
        const h = this.scale.height;
        const cx = w / 2;
        const cy = Math.floor((h - 170) / 2) + 20;
        const sw = Math.min(w - 60, 680);
        const sh = Math.min(h - 240, 340);

        const skinId = getSelectedSkinId();
        const playerKey = this.textures.exists(skinId) ? skinId : 'player_sprite';

        // Stage frame
        const frame = this.add.graphics();
        frame.lineStyle(3, 0x8c5a34, 1);
        frame.strokeRoundedRect(cx - sw / 2 - 3, cy - sh / 2 - 3, sw + 6, sh + 6, 10);
        this.stageContainer.add(frame);

        if (ch.stage === 'city_rain') {
            // Rainy city skyline at night + warm window glow
            const bg = this.add.rectangle(cx, cy, sw, sh, 0x101828);
            this.stageContainer.add(bg);
            const sky = this.add.graphics();
            sky.fillStyle(0x1b2842, 1);
            for (let i = -3; i <= 3; i++) {
                const bh = 80 + ((Math.abs(i) * 37) % 90);
                sky.fillRect(cx + i * 82 - 32, cy + sh / 2 - bh, 64, bh);
                sky.fillStyle(0xfef08a, 0.35);
                for (let wy = cy + sh / 2 - bh + 12; wy < cy + sh / 2 - 14; wy += 18) {
                    sky.fillRect(cx + i * 82 - 20, wy, 10, 10);
                    sky.fillRect(cx + i * 82 + 8, wy, 10, 10);
                }
                sky.fillStyle(0x1b2842, 1);
            }
            this.stageContainer.add(sky);

            // Soft drifting rain streaks
            for (let i = 0; i < 24; i++) {
                const rx = cx + Phaser.Math.Between(-sw / 2 + 10, sw / 2 - 10);
                const ry = cy + Phaser.Math.Between(-sh / 2 + 10, sh / 2 - 10);
                const drop = this.add.rectangle(rx, ry, 2, 12, 0x93c5fd, 0.45).setAngle(14);
                this.stageContainer.add(drop);
                this.tweens.add({ targets: drop, y: ry + 40, alpha: 0.1, duration: 700, repeat: -1 });
            }

            // Warm glowing letter from Lembah Pinus
            const letter = this.add.text(cx, cy, '✉️', { fontSize: '48px' }).setOrigin(0.5);
            this.tweens.add({ targets: letter, y: cy - 8, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
            this.stageContainer.add(letter);
        } else if (ch.stage === 'journey') {
            // Golden dawn over pine valley road + player walking!
            const sky = this.add.rectangle(cx, cy - sh / 4, sw, sh / 2, 0xf2a65a);
            const meadow = this.add.rectangle(cx, cy + sh / 4, sw, sh / 2, 0x5d9c49);
            const road = this.add.rectangle(cx, cy + sh / 4 + 14, sw, 42, 0xc49c6e);
            const sun = this.add.circle(cx + 150, cy - 65, 34, 0xffe680, 0.9);
            this.stageContainer.add([sky, meadow, road, sun]);

            for (const tx of [-230, -130, -20, 110, 220]) {
                if (this.textures.exists('tree_pine')) {
                    this.stageContainer.add(this.add.image(cx + tx, cy - 8, 'tree_pine').setScale(1.3));
                }
            }
            const walker = this.add.sprite(cx - 190, cy + sh / 4 + 12, playerKey, 8).setScale(2.0);
            this.stageContainer.add(walker);
            this.tweens.add({
                targets: walker,
                x: cx + 170,
                duration: 5000,
                ease: 'Linear',
                repeat: -1,
            });
            this.tweens.add({
                targets: walker,
                y: cy + sh / 4 + 8,
                duration: 240,
                yoyo: true,
                repeat: -1,
            });
        } else if (ch.stage === 'welcome') {
            // Village plaza with Kakek Oren greeting the player warmly!
            const meadow = this.add.rectangle(cx, cy, sw, sh, 0x5c9648);
            const plaza = this.add.rectangle(cx, cy + 20, 240, 140, 0xc4a272).setStrokeStyle(3, 0x8c6d46);
            this.stageContainer.add([meadow, plaza]);

            if (this.textures.exists('prop_well')) {
                this.stageContainer.add(this.add.image(cx, cy - 28, 'prop_well').setScale(1.5));
            }
            if (this.textures.exists('tree_cherry')) {
                this.stageContainer.add(this.add.image(cx - 210, cy - 25, 'tree_cherry').setScale(1.4));
                this.stageContainer.add(this.add.image(cx + 210, cy - 25, 'tree_cherry').setScale(1.4));
            }

            const p = this.add.sprite(cx - 56, cy + 36, playerKey, 8).setScale(2.1);
            const oren = this.add.sprite(cx + 56, cy + 36, this.textures.exists('npc_oren') ? 'npc_oren' : playerKey, 4).setScale(2.1);
            const wave = this.add.text(cx + 56, cy - 22, '👋 Selamat datang!', {
                fontSize: '12px', fontFamily: '"Pixelify Sans", monospace', color: '#ffe39b', backgroundColor: '#2b180c', padding: { x: 6, y: 3 },
            }).setOrigin(0.5);
            this.tweens.add({ targets: oren, y: cy + 31, duration: 420, yoyo: true, repeat: -1 });
            this.stageContainer.add([p, oren, wave]);
        } else if (ch.stage === 'city_sketch') {
            // Architect's warm blueprint desk with glowing city sketch!
            const bg = this.add.rectangle(cx, cy, sw, sh, 0x0f2744);
            const grid = this.add.graphics();
            grid.lineStyle(1, 0x3b82f6, 0.35);
            for (let gx = cx - sw / 2; gx <= cx + sw / 2; gx += 24) {
                grid.lineBetween(gx, cy - sh / 2, gx, cy + sh / 2);
            }
            for (let gy = cy - sh / 2; gy <= cy + sh / 2; gy += 24) {
                grid.lineBetween(cx - sw / 2, gy, cx + sw / 2, gy);
            }
            const icon = this.add.text(cx, cy - 12, '📐🏙️✨', { fontSize: '52px' }).setOrigin(0.5);
            const sub = this.add.text(cx, cy + 54, 'Cetak Biru Kota Impianmu', {
                fontSize: '15px', fontFamily: '"Pixelify Sans", monospace', color: '#bae6fd',
            }).setOrigin(0.5);
            this.tweens.add({ targets: icon, y: cy - 20, duration: 1000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
            this.stageContainer.add([bg, grid, icon, sub]);
        } else if (ch.stage === 'city_boulevard' || ch.stage === 'city_home') {
            // Grand Boulevard of Kota Pinenova with Asphalt, Sidewalk, City Townhouse, Cafe, & Marble Fountain!
            const meadow = this.add.rectangle(cx, cy, sw, sh, 0x5c9648);
            const swH = this.add.rectangle(cx, cy + 36, sw, 68, 0xcbd5e1);
            const blvdH = this.add.rectangle(cx, cy + 36, sw, 34, 0x3a3e46);
            const blvdV = this.add.rectangle(cx, cy, 42, sh, 0x3a3e46);
            this.stageContainer.add([meadow, swH, blvdH, blvdV]);

            if (this.textures.exists('city_townhouse')) {
                this.stageContainer.add(this.add.image(cx - 175, cy - 22, 'city_townhouse').setScale(1.0));
            }
            if (this.textures.exists('city_cafe')) {
                this.stageContainer.add(this.add.image(cx + 175, cy - 22, 'city_cafe').setScale(1.0));
            }
            if (this.textures.exists('city_fountain')) {
                this.stageContainer.add(this.add.image(cx, cy - 26, 'city_fountain').setScale(1.15));
            }
            const p = this.add.sprite(cx - 48, cy + 34, playerKey, 8).setScale(2.0);
            const mayor = this.add.sprite(cx + 48, cy + 34, this.textures.exists('npc_oren') ? 'npc_oren' : playerKey, 4).setScale(2.0);
            const lbl1 = this.add.text(cx - 175, cy - 88, '🏙️ Rumah Kota (Rumahmu)', {
                fontSize: '11px', fontFamily: '"Pixelify Sans", monospace', color: '#86efac', backgroundColor: '#1e293b', padding: { x: 5, y: 2 },
            }).setOrigin(0.5);
            const lbl2 = this.add.text(cx + 175, cy - 88, '☕ Kafe & Toko Bunga Maya', {
                fontSize: '11px', fontFamily: '"Pixelify Sans", monospace', color: '#fde68a', backgroundColor: '#1e293b', padding: { x: 5, y: 2 },
            }).setOrigin(0.5);
            this.tweens.add({ targets: mayor, y: cy + 30, duration: 480, yoyo: true, repeat: -1 });
            this.stageContainer.add([p, mayor, lbl1, lbl2]);
            if (ch.stage === 'city_home') SoundFX.playAction('complete');
        } else if (ch.stage === 'wild_horizon') {
            // Untouched sunlit wilderness horizon with giant pines & wild horse!
            const sky = this.add.rectangle(cx, cy - sh / 4, sw, sh / 2, 0x60a5fa);
            const meadow = this.add.rectangle(cx, cy + sh / 4, sw, sh / 2, 0x4d8c3e);
            const sun = this.add.circle(cx - 140, cy - 65, 32, 0xfef08a, 0.95);
            this.stageContainer.add([sky, meadow, sun]);
            for (const tx of [-220, -110, 40, 175, 250]) {
                if (this.textures.exists('tree_pine')) {
                    this.stageContainer.add(this.add.image(cx + tx, cy - 6, 'tree_pine').setScale(1.4));
                }
            }
            if (this.textures.exists('animal_horse')) {
                const h = this.add.sprite(cx + 95, cy + 44, 'animal_horse', 0).setScale(0.9);
                this.tweens.add({ targets: h, x: cx + 120, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
                this.stageContainer.add(h);
            }
            const p = this.add.sprite(cx - 70, cy + 44, playerKey, 8).setScale(2.0);
            this.stageContainer.add(p);
        } else if (ch.stage === 'wild_camp') {
            // Starry wilderness night around the pioneer's first campfire!
            const sky = this.add.rectangle(cx, cy, sw, sh, 0x0e172a);
            const ground = this.add.rectangle(cx, cy + sh / 4 + 16, sw, sh / 2 - 16, 0x264428);
            this.stageContainer.add([sky, ground]);
            for (let i = 0; i < 26; i++) {
                const sx = cx + Phaser.Math.Between(-sw / 2 + 12, sw / 2 - 12);
                const sy = cy + Phaser.Math.Between(-sh / 2 + 12, cy - 20 - cy + 10);
                const star = this.add.circle(sx, sy, 1.5, 0xfef9c3, 0.85);
                this.stageContainer.add(star);
            }
            const glow = this.add.circle(cx + 36, cy + 40, 48, 0xf97316, 0.25);
            this.tweens.add({ targets: glow, scale: 1.18, alpha: 0.38, duration: 500, yoyo: true, repeat: -1 });
            this.stageContainer.add(glow);
            if (this.textures.exists('prop_campfire')) {
                this.stageContainer.add(this.add.image(cx + 36, cy + 44, 'prop_campfire').setScale(2.0));
            }
            const p = this.add.sprite(cx - 42, cy + 42, playerKey, 8).setScale(2.0);
            const lbl = this.add.text(cx, cy - 68, '🔥 Perintis Alam Liar — Mulai dari Nol!', {
                fontSize: '14px', fontFamily: '"Pixelify Sans", monospace', color: '#fde68a', backgroundColor: '#1c1008cc', padding: { x: 8, y: 4 },
            }).setOrigin(0.5);
            this.stageContainer.add([p, lbl]);
            SoundFX.playAction('complete');
        } else {
            // Babak IV (Village) — Fenced Ranch Compound: Gubuk Perantau + Horse Surya + Rumah Kakek Darma!
            const meadow = this.add.rectangle(cx, cy, sw, sh, 0x5b9447);
            const fenceGfx = this.add.graphics();
            fenceGfx.lineStyle(4, 0x6b3e1f, 1);
            fenceGfx.strokeRect(cx - 240, cy - 95, 480, 195);
            const dirt = this.add.rectangle(cx - 125, cy + 50, 110, 48, 0x9c6c42);
            this.stageContainer.add([meadow, fenceGfx, dirt]);

            if (this.textures.exists('house_cabin_straw')) {
                this.stageContainer.add(this.add.image(cx - 125, cy - 18, 'house_cabin_straw').setScale(1.05));
            } else if (this.textures.exists('house_green')) {
                this.stageContainer.add(this.add.image(cx - 125, cy - 18, 'house_green').setScale(1.05));
            }
            if (this.textures.exists('house_red')) {
                this.stageContainer.add(this.add.image(cx + 125, cy - 18, 'house_red').setScale(1.05));
            }
            if (this.textures.exists('animal_horse')) {
                const horse = this.add.sprite(cx - 55, cy + 48, 'animal_horse', 0).setScale(0.95);
                this.tweens.add({ targets: horse, y: cy + 44, duration: 520, yoyo: true, repeat: -1 });
                this.stageContainer.add(horse);
            }

            const p = this.add.sprite(cx - 8, cy + 56, playerKey, 8).setScale(1.9);
            const darma = this.add.sprite(cx + 76, cy + 56, this.textures.exists('npc_oren') ? 'npc_oren' : playerKey, 4).setScale(1.9);
            const lbl1 = this.add.text(cx - 125, cy - 84, '🏡 Gubuk Perantau (Rumahmu)', {
                fontSize: '11px', fontFamily: '"Pixelify Sans", monospace', color: '#86efac', backgroundColor: '#1c1008', padding: { x: 5, y: 2 },
            }).setOrigin(0.5);
            const lbl2 = this.add.text(cx + 125, cy - 84, '🏠 Rumah Kakek Darma', {
                fontSize: '11px', fontFamily: '"Pixelify Sans", monospace', color: '#ffe39b', backgroundColor: '#1c1008', padding: { x: 5, y: 2 },
            }).setOrigin(0.5);
            const lbl3 = this.add.text(cx - 55, cy + 82, '🐴 Surya', {
                fontSize: '11px', fontFamily: '"Pixelify Sans", monospace', color: '#fde047',
            }).setOrigin(0.5);

            this.stageContainer.add([p, darma, lbl1, lbl2, lbl3]);
            SoundFX.playAction('complete');
        }
    }

    private finishIntro() {
        if (this.isFinishing) return;
        this.isFinishing = true;
        this.cameras.main.fadeOut(450, 0, 0, 0);
        this.time.delayedCall(470, () => {
            this.scene.start('WorldScene');
        });
    }
}
