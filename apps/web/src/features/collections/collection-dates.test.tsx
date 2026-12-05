import { renderToStaticMarkup } from 'react-dom/server';

import { describe, expect, it } from 'vitest';

import { formatTimestamp } from '@hikka/core';

import CollectionDates from './collection-dates';

const DAY = 24 * 60 * 60;
const NOW_SEC = 1796400000;
const NOW_MS = NOW_SEC * 1000;

describe('CollectionDates', () => {
    it('renders only the created date when the collection has not been updated', () => {
        const created = NOW_SEC - 10 * DAY;
        const html = renderToStaticMarkup(
            <CollectionDates
                created={created}
                updated={created}
                now={NOW_MS}
            />,
        );

        expect(html).toContain('Створено:');
        expect(html).toContain(formatTimestamp(created, NOW_MS).label);
        expect(html).not.toContain('Оновлено:');
        expect(html.match(/<time\b/g)).toHaveLength(1);
    });

    it('renders only the created date when created and updated format to the same day label', () => {
        const created = NOW_SEC - 10 * DAY;
        const updated = created + 60 * 30;
        const html = renderToStaticMarkup(
            <CollectionDates
                created={created}
                updated={updated}
                now={NOW_MS}
            />,
        );

        expect(html).toContain('Створено:');
        expect(html).not.toContain('Оновлено:');
        expect(html.match(/<time\b/g)).toHaveLength(1);
    });

    it('renders both created and updated dates with icons when they differ', () => {
        const created = NOW_SEC - 15 * DAY;
        const updated = NOW_SEC - 2 * DAY;
        const html = renderToStaticMarkup(
            <CollectionDates
                created={created}
                updated={updated}
                now={NOW_MS}
            />,
        );

        expect(html).toContain('Створено:');
        expect(html).toContain(formatTimestamp(created, NOW_MS).label);
        expect(html).toContain('Оновлено:');
        expect(html).toContain(formatTimestamp(updated, NOW_MS).label);
        expect(html.match(/<time\b/g)).toHaveLength(2);
        expect(html.match(/<svg\b/g)).toHaveLength(2);
    });

    it('renders both dates when created and updated differ within the last 24 hours', () => {
        const created = NOW_SEC - 5 * 3600;
        const updated = NOW_SEC - 3600;
        const html = renderToStaticMarkup(
            <CollectionDates
                created={created}
                updated={updated}
                now={NOW_MS}
            />,
        );

        expect(html).toContain('Створено:');
        expect(html).toContain('Оновлено:');
        expect(html.match(/<time\b/g)).toHaveLength(2);
    });
});
