import { stitch } from './cloth';
import {
    clamp,
    days,
    percent,
    quantity,
    scoreDifference,
    signed,
    uk,
} from './format';
import type { Persona } from './types';

type Trait = Persona['traits'][number];

export const traits = {
    critic: {
        label: 'Різниця оцінок',
        name: 'Вибагливий критик',
        color: '#ff9c99',
        description:
            'Порівнюємо щонайменше 10 оцінок зі списку із середніми оцінками спільноти. Якщо оцінки в списку загалом нижчі, тип називається «Вибагливий критик», а якщо вищі, то «Щедрий критик».',
    },
    gems: {
        label: 'Рідкісні знахідки',
        name: 'Шукач перлин',
        color: '#65efbe',
        description:
            'Кількість завершених тайтлів з оцінкою від 8, які входять у 10% найрідше доданих до списків. Аніме, манґу й ранобе порівнюємо окремо.',
    },
    maker: {
        label: 'Внесок у Hikka',
        name: 'Майстер правок',
        color: '#ffd566',
        description:
            'За кожну прийняту правку й кожне додавання авторської колекції до улюбленого нараховуємо по балу. Якщо додавань більше, тип називається «Куратор колекцій». Потрібні хоча б 3 прийняті правки або публічна колекція.',
    },
    night: {
        label: 'Зміни вночі',
        name: 'Нічна сова',
        color: '#578bfa',
        description:
            'Частка змін у списках із 22:00 до 04:00 за Києвом. Враховуємо цю рису, якщо за рік було щонайменше 50 змін.',
    },
    voice: {
        label: 'Баланс голосів',
        name: 'Голос спільноти',
        color: '#f47aae',
        description:
            'Від кількості голосів «за» під коментарями віднімаємо голоси «проти». Риса з’являється, коли різниця сягає 10.',
    },
    marathon: {
        label: 'Серія оновлень',
        name: 'Марафонець',
        color: '#d691f7',
        description:
            'Скільки днів поспіль у списках були зміни. Беремо найдовшу серію за рік.',
    },
    breadth: {
        label: 'Жанри й формати',
        name: 'Дослідник жанрів',
        color: '#eee',
        description:
            'За кожен жанр завершених тайтлів нараховуємо один бал. За кожен додатковий формат (аніме, манґа чи ранобе) додаємо ще два бали.',
    },
};

export function traitName(data: Persona, key: Trait['key'] | null) {
    if (!key) return 'Власний ритм';
    const trait = data.traits.find((t) => t.key === key);
    if (trait?.key === 'critic' && trait.value > 0) return 'Щедрий критик';
    if (trait?.key === 'maker' && (trait.favourites ?? 0) > (trait.edits ?? 0))
        return 'Куратор колекцій';
    return traits[key].name;
}

export function traitValue({ key, value }: Trait) {
    if (key === 'night') return percent(value);
    if (key === 'critic' || key === 'voice') return signed(value);
    if (key === 'marathon') return days(value);
    return uk(value);
}

export function traitDescription({ key, value, edits, favourites }: Trait) {
    switch (key) {
        case 'critic':
            return scoreDifference(value);
        case 'gems':
            return `Завершено ${quantity(value, 'рідкісний тайтл', 'рідкісні тайтли', 'рідкісних тайтлів')} з оцінкою 8 або вище.`;
        case 'maker':
            return (
                [
                    edits
                        ? `Прийнято ${quantity(edits, 'правку', 'правки', 'правок')}.`
                        : '',
                    favourites
                        ? `Колекції додали до улюбленого ${quantity(favourites, 'раз', 'рази', 'разів')}.`
                        : '',
                ]
                    .filter(Boolean)
                    .join(' ') ||
                'Сума прийнятих правок і додавань колекцій до улюбленого.'
            );
        case 'night':
            return `${percent(value)} змін у списках припадає на час із 22:00 до 04:00 за Києвом.`;
        case 'voice':
            return `Під коментарями на ${uk(value)} більше голосів «за», ніж «проти».`;
        case 'marathon':
            return `Найдовша серія оновлень у списках тривала ${days(value)} поспіль.`;
        case 'breadth':
            return `${quantity(value, 'бал', 'бали', 'балів')} за різноманітність жанрів і форматів серед завершених тайтлів.`;
    }
}

function topPercent(percentile: number) {
    const top = (1 - percentile) * 100;
    return top >= 1 ? Math.round(top) : Math.max(0.01, top);
}

export const rankLabel = (percentile: number) =>
    percentile >= 0.6 ? `топ ${uk(topPercent(percentile))}%` : '—';

export function rankExplanation({ key, percentile }: Trait) {
    if (percentile < 0.6)
        return 'Риска означає, що результат за межами топ 40% учасників із цією рисою.';
    const top = topPercent(percentile);
    const comparison =
        key === 'critic'
            ? 'відхилення від середньої менше'
            : 'результат нижчий';
    return `Топ ${uk(top)}% означає, що приблизно у ${uk(100 - top)}% учасників із цією рисою ${comparison}.`;
}

export function traitExplanation(row: Trait) {
    // The counts alone don't explain what qualifies or how points are earned.
    if (row.key === 'breadth' || row.key === 'gems')
        return traits[row.key].description;
    if (row.key === 'critic')
        return `${traitDescription(row)} Для рейтингу враховуємо різницю в обидва боки.`;
    return traitDescription(row);
}

export const rarityLabel = (rarity: number) =>
    rarity < 0.0001 ? 'менш ніж 0,01%' : percent(rarity);

// The logo spans just under two and a half stitches. Leave the middle
// three cells clear even in shapes whose diagonals approach the centre.
export const logoSize = 2.4;

function distance(type: Persona['type'], x: number, y: number) {
    const cross = (a: number, b: number) => (a ** 0.6 + b ** 0.6) ** (1 / 0.6);
    switch (type) {
        case 'maker':
            return x;
        case 'night':
            return cross(x, y);
        case 'voice':
            return Math.hypot(x, y);
        case 'marathon':
            return x + Math.max(0, y - 2) * 2.4;
        case 'breadth':
            return Math.max(
                x,
                (Math.hypot(x, y) *
                    (1 - 0.15 * Math.cos(8 * Math.atan2(y, x)))) /
                    0.85,
            );
        case 'gems':
            return Math.max(
                x,
                cross((x + y) / Math.SQRT2, (x - y) / Math.SQRT2) * 0.75,
            );
        default:
            return x + y;
    }
}

// Each trait contributes two rings. Stitches at the same position in each
// octant advance together so even small scroll steps preserve the symmetry.
export function ornament<T extends Pick<Trait, 'key' | 'percentile'>>(data: {
    type: Persona['type'];
    traits: T[];
}) {
    const rows = [...data.traits].sort((a, b) => b.percentile - a.percentile);
    const radius = 2 * rows.length + 2;
    const rings = rows.map((row) => ({
        row,
        ...traits[row.key],
        cells: [] as { x: number; y: number; position: number }[],
        dots: [] as { x: number; y: number }[],
    }));
    for (let i = -radius; i <= radius; i++) {
        for (let j = -radius; j <= radius; j++) {
            const x = Math.max(Math.abs(i), Math.abs(j));
            const y = Math.min(Math.abs(i), Math.abs(j));
            if (x < 2) continue;
            const ring = Math.round(distance(data.type, x, y)) - 3;
            const index = Math.floor(ring / 2);
            const layer = rings[index];
            if (!layer) continue;
            const angle = Math.atan2(y, x) / (Math.PI / 4);
            const position =
                data.type === 'gems'
                    ? 1 - angle
                    : data.type === 'breadth'
                      ? 1 - Math.abs(2 * angle - 1)
                      : angle;
            const motif = [
                true,
                ring % 2 === 0 || y % 2 === 0,
                (ring + y) % 2 === 0,
                ring % 2 === 1 || y % 3 !== 1,
            ];
            const fill = clamp((layer.row.percentile - 0.3) / 0.62, 0.14, 1);
            if (position > fill || (position > 0 && !motif[index % 4]))
                layer.dots.push({ x: i, y: j });
            else layer.cells.push({ x: i, y: j, position });
        }
    }
    for (const { cells } of rings)
        cells.sort((a, b) => a.position - b.position);
    return { rings, side: 2 * (radius + 1) };
}

// Shared between the live chapter and the downloaded card. Never draw the
// whole grid up front, since even the empty dots would give away the type.
export function drawOrnament(
    ctx: CanvasRenderingContext2D,
    model: ReturnType<typeof ornament>,
    width: number,
    progress = 1,
) {
    const step = width / model.side;
    ctx.save();
    ctx.translate(width / 2, width / 2);
    for (const [index, { cells, dots, color }] of model.rings.entries()) {
        const amount = clamp(progress * model.rings.length - index);
        if (!amount) break;
        ctx.fillStyle = `rgba(255,255,255,${0.2 * amount})`;
        ctx.beginPath();
        for (const { x, y } of dots) {
            ctx.moveTo(x * step, y * step);
            ctx.arc(x * step, y * step, step * 0.07, 0, Math.PI * 2);
        }
        ctx.fill();
        for (let i = 0; i < cells.length; ) {
            let end = i + 1;
            while (
                end < cells.length &&
                cells[end].position === cells[i].position
            )
                end++;
            const fraction = clamp((cells.length * amount - i) / (end - i));
            if (!fraction) break;
            for (; i < end; i++)
                stitch(
                    ctx,
                    cells[i].x * step,
                    cells[i].y * step,
                    step,
                    color,
                    fraction,
                );
        }
    }
    ctx.restore();
}
