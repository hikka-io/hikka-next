import type { NameLanguage, TitleLanguage } from '@hikka/core';

import wordmark from '/public/logo-dark.svg?raw';
import iconSvg from '/public/logo-icon.svg?raw';
import { type Card, cardMint } from './card-list';
import { field, stitch } from './cloth';
import {
    completed,
    name as contentName,
    day,
    dayOfYear,
    days,
    gap,
    hours,
    monthly,
    months,
    quantity,
    scoreSeries,
    signed,
    sum,
    titles,
    uk,
} from './format';
import {
    drawOrnament,
    logoSize,
    ornament,
    rankLabel,
    rarityLabel,
    traitName,
    traits,
} from './ornament';
import { stitchRows, threads } from './stitch-pattern';
import type { Content, Recap } from './types';

const svgUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
const brand = svgUrl(wordmark);
const mark = svgUrl(iconSvg);

const font = (size: number, weight = 600) =>
    `${weight} ${size}px "Geist Variable",sans-serif`;

// Break long, unspaced titles at grapheme boundaries so emoji stay intact.
function wrap(ctx: CanvasRenderingContext2D, value: string, width: number) {
    const lines: string[] = [];
    let line = '';
    for (const word of value.trim().split(/\s+/)) {
        const next = line ? `${line} ${word}` : word;
        if (ctx.measureText(next).width <= width) {
            line = next;
            continue;
        }
        if (line) lines.push(line);
        line = word;
        if (ctx.measureText(word).width <= width) continue;
        line = '';
        const graphemes = new Intl.Segmenter('uk', { granularity: 'grapheme' });
        for (const { segment } of graphemes.segment(word)) {
            if (line && ctx.measureText(line + segment).width > width) {
                lines.push(line);
                line = '';
            }
            line += segment;
        }
    }
    if (line) lines.push(line);
    return lines;
}

async function load(src?: string | null) {
    if (!src) return;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.src = src.startsWith('https://cdn.hikka.io/content/')
        ? `/api/recap-poster?path=${encodeURIComponent(new URL(src).pathname)}`
        : src;
    try {
        await image.decode();
        return image;
    } catch {
        return undefined;
    }
}

export async function drawCard(
    canvas: HTMLCanvasElement,
    card: Card,
    data: Recap,
    username: string,
    {
        title_language,
        updated,
        name_language,
        owner,
        upvote,
        thumbnail = false,
        preview = false,
        signal,
    }: {
        updated: number;
        title_language?: TitleLanguage;
        name_language?: NameLanguage;
        owner: boolean;
        upvote?: string;
        thumbnail?: boolean;
        preview?: boolean;
        signal?: AbortSignal;
    },
) {
    const name = (item: Content) =>
        contentName(item, title_language, name_language);
    const winner = data.title_of_year,
        comment = data.community?.comment;
    const [logo, icon, poster] = await Promise.all([
        load(brand),
        load(card === 'comment' ? upvote : card === 'year' ? undefined : mark),
        load(
            preview
                ? null
                : card === 'summary'
                  ? winner?.title.image
                  : card === 'comment'
                    ? comment?.content?.image
                    : null,
        ),
        document.fonts.ready,
    ]);
    // The user may have switched cards or profiles while the poster decoded.
    if (signal?.aborted) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    const w = 1080,
        h = card === 'scores' ? 1350 : 1920;
    const scale = thumbnail ? 0.2 : 1;
    canvas.width = w * scale;
    canvas.height = h * scale;
    ctx.scale(scale, scale);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    const pink = '#f47aae',
        violet = '#d691f7',
        mint = cardMint,
        rose = '#ff9c99',
        muted = '#a1a1aa';
    const palette =
        card === 'year' || card === 'comment'
            ? ['#4a1630', '#86244f', '#c0397a', '#e65f9c', '#f59cc2', '#ffd4e6']
            : undefined;
    const text = (
        value: string,
        x: number,
        y: number,
        size: number,
        color = '#fafafa',
        width = 920,
        align: CanvasTextAlign = 'left',
        weight = 600,
    ) => {
        ctx.font = font(size, weight);
        const measured = ctx.measureText(value).width;
        if (measured > width)
            ctx.font = font((size * width) / measured, weight);
        ctx.textAlign = align;
        ctx.fillStyle = color;
        // maxWidth also covers subpixel differences after font-size rounding.
        ctx.fillText(value, x, y, width);
        return Math.min(width, ctx.measureText(value).width);
    };
    const block = (
        value: string,
        x: number,
        centerY: number,
        width: number,
        height: number,
        size: number,
        color = '#fff',
        align: CanvasTextAlign = 'left',
        weight = 500,
    ) => {
        const linesAt = (px: number) => {
            ctx.font = font(px, weight);
            return wrap(ctx, value, width);
        };
        let lines = linesAt(size);
        // A full comment can be 2,048 characters. Find the largest legible
        // size without measuring the whole paragraph at every intermediate px.
        if (lines.length * size * 1.16 > height) {
            let low = 1;
            let high = size - 1;
            while (low < high) {
                const mid = Math.ceil((low + high) / 2);
                if (linesAt(mid).length * mid * 1.16 <= height) low = mid;
                else high = mid - 1;
            }
            size = low;
            lines = linesAt(size);
        }
        const lineHeight = size * 1.16;
        const top = centerY - (lines.length * lineHeight) / 2;
        lines.forEach((line, i) => {
            text(
                line,
                x,
                top + size * 0.91 + i * lineHeight,
                size,
                color,
                width,
                align,
                weight,
            );
        });
        return { top, bottom: top + lines.length * lineHeight };
    };
    const divider = (y: number) => {
        ctx.fillStyle = '#303036';
        ctx.fillRect(80, y, 920, 2);
    };
    const cover = (
        image: HTMLImageElement,
        x: number,
        y: number,
        width: number,
        height: number,
    ) => {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x, y, width, height, 14);
        ctx.clip();
        const scale = Math.max(
            width / image.naturalWidth,
            height / image.naturalHeight,
        );
        const sw = image.naturalWidth * scale,
            sh = image.naturalHeight * scale;
        ctx.drawImage(
            image,
            x + (width - sw) / 2,
            y + (height - sh) / 2,
            sw,
            sh,
        );
        ctx.restore();
    };
    ctx.save();
    ctx.translate(w, 390);
    ctx.rotate(Math.PI);
    field(ctx, w, 390, false, 1200, undefined, palette);
    ctx.restore();
    ctx.save();
    const borderHeight = card === 'scores' ? 145 : 195;
    ctx.translate(0, h - borderHeight);
    field(ctx, w, borderHeight, false, 2300, undefined, palette);
    ctx.restore();
    ctx.save();
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 18 * scale;
    if (logo) ctx.drawImage(logo, 80, 80, 200, 60);
    text('2026', 1000, 130, 46, '#fff', 200, 'right');
    text(`@${username}`, 80, h - 74, 38, '#fff', 680);
    text('hikka.io', 1000, h - 74, 38, '#fff', 220, 'right');
    ctx.restore();

    const stats = [
        hours(sum(monthly(data))),
        titles(completed(data)),
        `${days(data.activity?.active_days ?? 0)} зі змінами`,
        `${days(data.activity?.streak?.length ?? 0)} поспіль`,
    ];
    const statistic = (
        label: string,
        x: number,
        y: number,
        width: number,
        align: CanvasTextAlign = 'left',
    ) => {
        const [value, ...unit] = label.split(' ');
        text(value, x, y, 82, '#fff', width, align);
        text(unit.join(' '), x, y + 48, 34, muted, width, align, 450);
    };
    if (card === 'summary') {
        if (poster) cover(poster, 378, 202, 324, 462);
        else {
            // Echo the stitched profile banner without downloading a cover.
            stitchRows.forEach((row, y) => {
                for (let x = 0; x < 15; x++) {
                    const thread = threads[row[x]];
                    if (!thread) continue;
                    const dy = (y - 6) * 23;
                    const dx = 138 + x * 23;
                    const size = x > 11 ? (16 - x) * 4 : 21;
                    stitch(ctx, 540 - dx, 432 + dy, size, thread);
                    stitch(ctx, 540 + dx, 432 + dy, size, thread);
                }
            });
            if (icon) ctx.drawImage(icon, 442, 334, 196, 196);
        }
        block(
            winner
                ? name(winner.title)
                : owner
                  ? 'Мій рік на Hikka'
                  : 'Рік на Hikka',
            540,
            762,
            920,
            140,
            58,
            '#fff',
            'center',
            600,
        );
        text(
            winner
                ? `Тайтл року з оцінкою ${winner.score}/10`
                : 'Підсумки 2026',
            540,
            879,
            38,
            violet,
            920,
            'center',
            500,
        );
        const best =
            data.scores?.points
                .filter((p) => p.title)
                .sort((a, b) => b.user - a.user || gap(b) - gap(a))
                .slice(0, 5)
                .map((p) => (p.title ? name(p.title) : '')) ?? [];
        const genres =
            data.taste?.genres
                .slice(0, 5)
                .map((g) => g.name_ua || g.name_en || g.slug) ?? [];
        [best, genres].forEach((list, i) => {
            if (!list.length) return;
            const x = i && best.length ? 662 : 80;
            const width = !i && genres.length ? 546 : 1000 - x;
            text(
                i ? 'Жанри' : 'Найвищі оцінки',
                x,
                958,
                34,
                muted,
                width,
                'left',
                500,
            );
            list.forEach((label, j) => {
                const y = 1020 + j * 88;
                text(String(j + 1), x, y + 12, 34, violet);
                block(label, x + 42, y, width - 42, 80, 34);
            });
        });
        divider(1446);
        stats.forEach((label, i) => {
            statistic(
                label,
                80 + (i % 2) * 480,
                1545 + Math.floor(i / 2) * 151,
                440,
            );
        });
    } else if (card === 'persona' && data.persona) {
        const { persona } = data;
        text(owner ? 'Мій тип року' : 'Тип року', 80, 310, 38, violet);
        text(
            traitName(persona, persona.type),
            80,
            428,
            106,
            persona.type ? traits[persona.type].color : '#fff',
        );
        if (persona.suffix)
            text(
                `× ${traitName(persona, persona.suffix)}`,
                80,
                510,
                70,
                traits[persona.suffix].color,
            );
        const model = ornament(persona);
        ctx.save();
        const side = 840;
        ctx.translate((w - side) / 2, 570);
        drawOrnament(ctx, model, side);
        const width = (side * logoSize) / model.side;
        if (icon)
            ctx.drawImage(
                icon,
                (side - width) / 2,
                (side - width) / 2,
                width,
                width,
            );
        ctx.restore();
        if (persona.badges.length) {
            const { badges } = persona;
            const rows = badges.length > 2 ? 2 : 1;
            const columns = Math.ceil(badges.length / rows);
            const top = rows === 1 ? 1450 : 1418;
            const start =
                104 +
                text(
                    badges.length === 1 ? 'Відзнака' : 'Відзнаки',
                    80,
                    top + 41,
                    32,
                    muted,
                    220,
                    'left',
                    500,
                );
            for (let row = 0; row < rows; row++) {
                const group = badges.slice(row * columns, (row + 1) * columns);
                const y = top + row * 72;
                let x = start;
                ctx.font = font(32, 500);
                const labels = group.map((key) => traitName(persona, key));
                const measured = sum(
                    labels.map((label) => ctx.measureText(label).width),
                );
                const available =
                    1000 -
                    start -
                    labels.length * 32 -
                    (labels.length - 1) * 12;
                const size = Math.min(
                    32,
                    Math.floor((32 * available) / measured),
                );
                labels.forEach((label, i) => {
                    ctx.font = font(size, 500);
                    const width = ctx.measureText(label).width + 32;
                    ctx.fillStyle = '#18181b';
                    ctx.beginPath();
                    ctx.roundRect(x, y, width, 60, 14);
                    ctx.fill();
                    text(
                        label,
                        x + 16,
                        y + 30 + size * 0.34,
                        size,
                        traits[group[i]].color,
                        width - 32,
                        'left',
                        500,
                    );
                    x += width + 12;
                });
            }
        }
        text(
            `${persona.suffix ? 'Таке поєднання' : 'Такий тип'} мають ${rarityLabel(persona.rarity)} учасників.`,
            80,
            1590,
            38,
            muted,
            920,
            'left',
            450,
        );
        const strongest = model.rings
            .filter(({ row }) => row.percentile >= 0.6)
            .slice(0, 3);
        strongest.forEach(({ row, label, color }, i) => {
            const left = 80 + i * 312;
            stitch(ctx, left + 12, 1678, 28, color);
            text(label, left + 42, 1689, 30, '#fff', 250, 'left', 500);
            text(
                rankLabel(row.percentile),
                left + 42,
                1736,
                32,
                muted,
                250,
                'left',
                450,
            );
        });
    } else if (card === 'year') {
        text(
            `${days(data.activity?.active_days ?? 0)} із ${dayOfYear(updated)}`,
            80,
            380,
            128,
        );
        text('з оновленнями у списках', 80, 450, 44, pink, 920, 'left', 500);
        data.activity?.days?.forEach((v, i) => {
            const week = Math.floor((i + 3) / 7),
                x = 280 + (((i + 3) % 7) + (week >= 27 ? 8 : 0)) * 37,
                y = 540 + (week % 27) * 37;
            if (v)
                stitch(
                    ctx,
                    x,
                    y,
                    37,
                    ['#773257', '#984673', '#b34c84', '#da639c', pink][
                        Math.min(4, Math.floor((v - 1) / 2))
                    ],
                );
            else {
                ctx.fillStyle = '#444';
                ctx.fillRect(x - 2, y - 2, 4, 4);
            }
        });
        months.forEach((month, i) => {
            const week = Math.floor(
                ((Date.UTC(2026, i, 1) - Date.UTC(2026, 0, 1)) / 86400000 + 3) /
                    7,
            );
            text(
                month,
                week < 27 ? 145 : 860,
                550 + (week % 27) * 37,
                28,
                '#aaa',
            );
        });
        divider(1580);
        statistic(stats[1], 80, 1680, 300);
        statistic(stats[0], 540, 1680, 300, 'center');
        statistic(stats[3], 1000, 1680, 300, 'right');
    } else if (card === 'comment' && comment) {
        text(owner ? 'Мій коментар року' : 'Коментар року', 80, 330, 42, pink);
        const { top, bottom } = block(comment.text, 80, 885, 920, 860, 92);
        text('«', 80, top - 16, 140, pink);
        const sourceY = bottom + 54;
        if (poster) cover(poster, 80, sourceY, 84, 120);
        const x = poster ? 192 : 80;
        if (comment.content)
            block(
                name(comment.content),
                x,
                sourceY + 39,
                1000 - x,
                90,
                38,
                pink,
                'left',
                600,
            );
        text(
            `${day(comment.created)} 2026`,
            x,
            sourceY + 122,
            32,
            muted,
            1000 - x,
            'left',
            450,
        );
        divider(1520);
        if (icon) ctx.drawImage(icon, 64, 1580, 128, 128);
        const countX = icon ? 202 : 80;
        const valueWidth = text(
            uk(comment.votes),
            countX,
            1696,
            140,
            mint,
            590 - countX,
        );
        const labelX = countX + valueWidth + 32;
        text(
            'Баланс голосів',
            labelX,
            comment.replies ? 1642 : 1677,
            38,
            muted,
            1000 - labelX,
            'left',
            500,
        );
        if (comment.replies)
            text(
                quantity(
                    comment.replies,
                    'відповідь',
                    'відповіді',
                    'відповідей',
                ),
                labelX,
                1696,
                38,
                muted,
                1000 - labelX,
                'left',
                500,
            );
    } else if (card === 'scores' && data.scores) {
        const { sorted: points, low, offset } = scoreSeries(data.scores.points);
        const mean =
            data.scores.mean_gap ??
            sum(points.map(gap)) / Math.max(1, points.length);
        const tone = mean < 0 ? rose : mean > 0 ? mint : violet;
        text(owner ? 'Мої оцінки' : 'Оцінки за рік', 80, 305, 38, tone);
        text(
            mean === 0
                ? 'На рівні спільноти'
                : mean < 0
                  ? 'Вибагливий критик'
                  : 'Щедрий критик',
            80,
            410,
            92,
        );
        const valueWidth = text(signed(mean), 80, 612, 186, tone, 532);
        const labelX = 116 + valueWidth;
        text(
            'Середня різниця',
            labelX,
            542,
            40,
            muted,
            1000 - labelX,
            'left',
            450,
        );
        text(
            'зі спільнотою',
            labelX,
            598,
            40,
            muted,
            1000 - labelX,
            'left',
            450,
        );
        const y = (value: number) => 690 + 375 * offset(value);
        for (let score = 10; score >= low; score--) {
            ctx.strokeStyle = '#35353a';
            ctx.lineWidth = 2;
            ctx.setLineDash([7, 9]);
            ctx.beginPath();
            ctx.moveTo(135, y(score));
            ctx.lineTo(1000, y(score));
            ctx.stroke();
            text(String(score), 80, y(score) + 10, 28, muted, 44, 'left', 500);
        }
        ctx.setLineDash([]);
        for (const [i, p] of points.entries()) {
            const x = 135 + (865 * (i + 0.5)) / points.length;
            const color = gap(p) > 0 ? mint : gap(p) < 0 ? rose : muted;
            const start = y(p.community),
                end = y(p.user);
            ctx.strokeStyle = color;
            ctx.lineWidth = Math.min(4, 640 / points.length);
            ctx.beginPath();
            ctx.moveTo(x, start);
            ctx.lineTo(x, end);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(x, start, 5, 0, 2 * Math.PI);
            ctx.fillStyle = '#000';
            ctx.fill();
            ctx.strokeStyle = muted;
            ctx.stroke();
            if (p.user === 10 && icon) {
                const size = Math.min(32, 810 / points.length);
                ctx.drawImage(icon, x - size / 2, end - size / 2, size, size);
            } else {
                ctx.fillStyle = color;
                ctx.beginPath();
                ctx.arc(
                    x,
                    end,
                    Math.min(8, 370 / points.length),
                    0,
                    2 * Math.PI,
                );
                ctx.fill();
            }
        }
        const below = points.filter((p) => gap(p) < 0).length;
        const above = points.filter((p) => gap(p) > 0).length;
        text(uk(below), 80, 1142, 56, rose, 440);
        text('Нижче за середню', 80, 1188, 32, muted, 440, 'left', 500);
        text(uk(above), 1000, 1142, 56, mint, 440, 'right');
        text('Вище за середню', 1000, 1188, 32, muted, 440, 'right', 500);
    }
}
