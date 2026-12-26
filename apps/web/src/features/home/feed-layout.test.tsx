import { renderToStaticMarkup } from 'react-dom/server';

import { describe, expect, it, vi } from 'vitest';

import type { UiFeedWidget } from '@hikka/api';

import FeedLayout from './feed-layout';
import { groupBySide } from './layout';

const mocks = vi.hoisted(() => ({
    widgets: [] as UiFeedWidget[],
    user: undefined as { username: string } | undefined,
}));

vi.mock('@/services/session', () => ({
    useSession: () => ({ user: mocks.user }),
}));
vi.mock('./use-feed-layout', () => ({
    useFeedLayout: () => groupBySide(mocks.widgets),
}));
vi.mock('@/features/recap', () => ({
    RecapPreview: ({
        username,
        placement,
    }: {
        username: string;
        placement: string;
    }) => <a href={`/recap/2026/${username}`}>{placement}</a>,
}));
vi.mock('./widgets/registry', () => ({
    ALL_WIDGET_SLUGS: ['profile', 'tracker', 'feed', 'history'],
    WIDGET_REGISTRY: Object.fromEntries(
        ['profile', 'tracker', 'feed', 'history'].map((slug) => [
            slug,
            {
                icon: () => null,
                title: slug,
                component: () => <span>{slug}</span>,
            },
        ]),
    ),
}));

const tracker: UiFeedWidget = { side: 'left', slug: 'tracker', order: 1 };
const feed: UiFeedWidget = { side: 'center', slug: 'feed', order: 1 };
const history: UiFeedWidget = { side: 'right', slug: 'history', order: 1 };
const profile: UiFeedWidget = { side: 'left', slug: 'profile', order: 2 };

function render(widgets: UiFeedWidget[], loggedIn = true) {
    mocks.widgets = widgets;
    mocks.user = loggedIn ? { username: 'reader' } : undefined;
    return new DOMParser().parseFromString(
        renderToStaticMarkup(<FeedLayout />),
        'text/html',
    );
}

describe('home recap placement', () => {
    it.each(
        [
            [tracker, feed, history],
            [tracker, feed],
            [feed, history],
            [tracker, history],
            [feed],
            [tracker],
            [history],
            [],
        ].map((widgets) => ({
            sides: widgets.map((w) => w.side).join(', ') || 'none',
            widgets,
        })),
    )(
        'keeps one recap beside layout controls without a profile widget ($sides)',
        ({ widgets }) => {
            const doc = render(widgets);
            const links = doc.querySelectorAll('a[href="/recap/2026/reader"]');
            expect(links).toHaveLength(1);
            expect(links[0].parentElement?.id).toBe('feed-left');
            expect(links[0].textContent).toBe('home');
            expect(Boolean(doc.querySelector('#feed'))).toBe(
                widgets.includes(feed),
            );
        },
    );

    it('keeps the recap outside the selected mobile panel', () => {
        const doc = render([tracker, profile, feed, history]);
        expect(doc.querySelector('[role="tabpanel"]')?.id).toBe(
            'widget-panel-tracker',
        );
        expect(doc.querySelectorAll('a')).toHaveLength(1);
        expect(doc.querySelector('[role="tabpanel"] a')).toBeNull();
    });

    it('keeps anonymous visitors out of personal recaps', () => {
        expect(render([profile, feed], false).querySelector('a')).toBeNull();
    });
});
