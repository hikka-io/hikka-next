import { getTitle, type NameLanguage, type TitleLanguage } from '@hikka/core';

import type { Content, Point, Recap } from './types';

export const gap = (p: Point) => p.user - (p.community ?? p.user);
export function scoreSeries(points: Point[]) {
    const sorted = points
        .filter((p): p is Point & { community: number } => p.community !== null)
        .sort((a, b) => gap(a) - gap(b));
    const lowest = sorted.reduce(
        (value, point) => Math.min(value, point.user, point.community),
        10,
    );
    const low = Math.max(0, Math.floor(lowest) - 1);
    return { sorted, low, offset: (v: number) => (10 - v) / (10 - low) };
}

export const months = [
    'січ',
    'лют',
    'бер',
    'кві',
    'тра',
    'чер',
    'лип',
    'сер',
    'вер',
    'жов',
    'лис',
    'гру',
];
export const sum = (values: number[]) =>
    values.reduce((total, n) => total + n, 0);
export const clamp = (n: number, min = 0, max = 1) =>
    Math.min(max, Math.max(min, n));
const numberFormatter = new Intl.NumberFormat('uk-UA', {
    maximumFractionDigits: 2,
});
export const uk = (n: number) => numberFormatter.format(n);
export const percent = (value: number) => `${uk(value * 100)}%`;
const dateFormatter = new Intl.DateTimeFormat('uk-UA', {
    day: 'numeric',
    month: 'long',
    timeZone: 'Europe/Kyiv',
});
export const day = (seconds: number) => dateFormatter.format(seconds * 1000);
export const name = (
    item: Content,
    titleLanguage?: TitleLanguage,
    nameLanguage?: NameLanguage,
) => {
    if (item.content_type === 'edit' && item.slug)
        return `правка #${item.slug}`;
    return (
        getTitle(item, titleLanguage, nameLanguage) ||
        item.title ||
        item.slug ||
        'Без назви'
    );
};
const rules = new Intl.PluralRules('uk');
export function quantity(n: number, one: string, few: string, many: string) {
    const rule = rules.select(n);
    return `${uk(n)} ${rule === 'one' ? one : rule === 'few' ? few : many}`;
}
export const scoreSource = ({ native }: Pick<Point, 'native'>) =>
    native === undefined ? 'Спільнота' : native ? 'Hikka' : 'MAL';
export const scoreTitle = (
    p: Point,
    i: number,
    resolveName: (item: Content) => string,
) =>
    [
        p.title ? resolveName(p.title) : `№ ${i + 1}`,
        p.completed_at && day(p.completed_at),
    ]
        .filter(Boolean)
        .join(', ');
export const scoreLabel = (
    p: Point,
    i: number,
    resolveName: (item: Content) => string,
) =>
    [
        scoreTitle(p, i, resolveName),
        `Оцінка ${p.user}`,
        p.community != null && `${scoreSource(p)} ${uk(p.community)}`,
    ]
        .filter(Boolean)
        .join(', ');

export function scoreDifference(value: number) {
    if (!value) return 'Середня оцінка збігається з оцінкою спільноти.';
    const amount = Math.abs(value);
    const points = Number.isInteger(value)
        ? quantity(amount, 'бал', 'бали', 'балів')
        : `${uk(amount)} бала`;
    return `Оцінки в середньому на ${points} ${value < 0 ? 'нижчі' : 'вищі'} за оцінки спільноти.`;
}

export const signed = (value: number) => (value > 0 ? '+' : '') + uk(value);
export const days = (n: number) => quantity(n, 'день', 'дні', 'днів');
export const titles = (n: number) => quantity(n, 'тайтл', 'тайтли', 'тайтлів');
export const hours = (minutes: number) =>
    minutes > 0 && minutes < 60
        ? `${minutes} хв`
        : quantity(Math.round(minutes / 60), 'година', 'години', 'годин');
export const completed = (data: Recap) =>
    sum(Object.values(data.status).map((s) => s.completed));
export function hasFeaturedComment(community: Recap['community']) {
    if (!community?.comment || community.comment.votes < 3) return false;
    return (
        Boolean(community.partners?.length) ||
        (community.follows?.new ?? 0) >= 3 ||
        (community.votes?.given ?? 0) >= 10 ||
        (community.votes?.received ?? 0) >= 5
    );
}
export function monthly(data: Recap) {
    const time = data.time;
    return months.map(
        (_, i) =>
            (time?.anime_by_month?.[i] ?? 0) +
            sum(
                Object.values(time?.reading_by_month ?? {}).map(
                    (row) => row[i],
                ),
            ),
    );
}

export function recapCover(data: Recap) {
    const minutes = sum(monthly(data));
    const stats = [
        data.activity?.active_days && days(data.activity.active_days),
        titles(completed(data)),
        minutes && hours(minutes),
    ].filter((value): value is string => !!value);
    return { minutes, stats };
}

const kyivDate = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Europe/Kyiv',
});

// The digest stores Unix seconds, but calendar cells represent Kyiv civil
// days. Count from midnight in the formatted date, including DST changes.
export function dayOfYear(seconds: number) {
    const date = kyivDate.formatToParts(seconds * 1000);
    const number = (key: string) =>
        Number(date.find((p) => p.type === key)?.value);
    const utc = Date.UTC(number('year'), number('month') - 1, number('day'));
    return clamp((utc - Date.UTC(2026, 0, 1)) / 86400000 + 1, 1, 365);
}

export function monthFills(values: number[], progress: number) {
    let remaining = sum(values) * clamp(progress);
    return values.map((value) => {
        const fill = value ? clamp(remaining / value) : 0;
        remaining -= value;
        return fill;
    });
}

export const duration = (minutes: number) =>
    [
        minutes >= 60 ? `${uk(Math.floor(minutes / 60))} год` : '',
        minutes % 60 || !minutes ? `${minutes % 60} хв` : '',
    ]
        .filter(Boolean)
        .join(' ');

export function yearBins(years: number[]) {
    const counts = new Map<number, number>();
    for (const year of years) counts.set(year, (counts.get(year) ?? 0) + 1);
    const first = Math.min(...years),
        last = Math.max(...years);
    if (!years.length || last - first > 300) return [];
    return Array.from({ length: last - first + 1 }, (_, i) => ({
        year: first + i,
        count: counts.get(first + i) ?? 0,
    }));
}

// Match the tallest column. When several years tie, highlight the busiest
// stretch of up to five calendar years instead of picking an arbitrary peak.
export function releasePeriod(bins: ReturnType<typeof yearBins>) {
    const high = Math.max(...bins.map((bin) => bin.count));
    const peaks = bins.filter((bin) => bin.count === high);
    if (peaks.length === 1) {
        const { year, count } = peaks[0];
        return { start: year, end: year, count, peak: true };
    }
    let best:
        | { start: number; end: number; count: number; peak: boolean }
        | undefined;
    let first = 0;
    let count = 0;
    for (const bin of bins) {
        if (!bin.count) continue;
        count += bin.count;
        while (bin.year - bins[first].year >= 5 || !bins[first].count) {
            count -= bins[first++].count;
        }
        if (!best || count >= best.count)
            best = {
                start: bins[first].year,
                end: bin.year,
                count,
                peak: false,
            };
    }
    return best;
}
