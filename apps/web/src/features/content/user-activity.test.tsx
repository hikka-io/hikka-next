import { renderToStaticMarkup } from 'react-dom/server';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
    ContentTypeEnum,
    HistoryTypeEnum,
    type WatchResponse,
} from '@hikka/api';

import { listEntryOptions } from '@/utils/api/content-queries';

import ContentUserActivity from './user-activity';

const SLUG = 'some-slug';

const mocks = vi.hoisted(() => ({
    user: undefined as { username: string } | undefined,
    visible: false,
    historyCalls: [] as unknown[][],
    historyResult: {
        data: undefined,
        list: undefined,
        hasNextPage: false,
        isFetchingNextPage: false,
        isPending: false,
        isError: false,
        fetchNextPage: vi.fn(),
    } as Record<string, unknown>,
}));

vi.mock('@/services/session', () => ({
    useSession: () => ({ user: mocks.user }),
}));

vi.mock('@/services/hooks/use-visible-once', () => ({
    useVisibleOnce: () => ({ ref: () => {}, visible: mocks.visible }),
}));

vi.mock('@/utils/navigation', () => ({
    useParams: () => ({ slug: SLUG }),
}));

vi.mock('@/utils/api/use-infinite-list', () => ({
    useInfiniteList: (...args: unknown[]) => {
        mocks.historyCalls.push(args);
        return mocks.historyResult;
    },
}));

const WATCH_ENTRY = {
    reference: 'w1',
    note: null,
    created: 1700000000,
    updated: 1700500000,
    status: 'completed',
    rewatches: 0,
    duration: 0,
    episodes: 12,
    score: 9,
    start_date: 1700100000,
    end_date: 1700500000,
    anime: { slug: SLUG },
} as unknown as WatchResponse;

const createClient = (entry?: WatchResponse | null) => {
    const client = new QueryClient();
    if (entry !== undefined) {
        client.setQueryData(
            listEntryOptions(ContentTypeEnum.ANIME, SLUG).queryKey,
            entry as unknown as WatchResponse,
        );
    }
    return client;
};

beforeEach(() => {
    mocks.user = undefined;
    mocks.visible = false;
    mocks.historyCalls = [];
    mocks.historyResult = {
        data: undefined,
        list: undefined,
        hasNextPage: false,
        isFetchingNextPage: false,
        isPending: false,
        isError: false,
        fetchNextPage: vi.fn(),
    };
});

describe('ContentUserActivity', () => {
    it('renders nothing and queries no history when logged out', () => {
        const html = renderToStaticMarkup(
            <QueryClientProvider client={createClient(WATCH_ENTRY)}>
                <ContentUserActivity content_type={ContentTypeEnum.ANIME} />
            </QueryClientProvider>,
        );

        expect(html).toBe('');
        expect(mocks.historyCalls).toHaveLength(0);
    });

    it('renders nothing and queries no history when the title is untracked', () => {
        mocks.user = { username: 'viewer' };
        mocks.visible = true;

        const html = renderToStaticMarkup(
            <QueryClientProvider client={createClient(null)}>
                <ContentUserActivity content_type={ContentTypeEnum.ANIME} />
            </QueryClientProvider>,
        );

        expect(html).toBe('');
        expect(mocks.historyCalls).toHaveLength(0);
    });

    it('defers the user history query until the block is visible', () => {
        mocks.user = { username: 'viewer' };
        mocks.visible = false;

        renderToStaticMarkup(
            <QueryClientProvider client={createClient(WATCH_ENTRY)}>
                <ContentUserActivity content_type={ContentTypeEnum.ANIME} />
            </QueryClientProvider>,
        );

        expect(mocks.historyCalls).toHaveLength(1);
        expect(mocks.historyCalls[0][1]).toEqual({ enabled: false });
    });

    it('renders status milestones from user history', () => {
        mocks.user = { username: 'viewer' };
        mocks.visible = true;
        mocks.historyResult = {
            ...mocks.historyResult,
            list: [
                {
                    reference: 'h2',
                    history_type: HistoryTypeEnum.WATCH,
                    created: 1700500000,
                    updated: 1700500000,
                    user: { reference: 'u1', username: 'viewer' },
                    content: { slug: SLUG },
                    data: {
                        before: { status: 'watching' },
                        after: { status: 'completed' },
                    },
                },
                {
                    reference: 'h1',
                    history_type: HistoryTypeEnum.WATCH,
                    created: 1700000000,
                    updated: 1700000000,
                    user: { reference: 'u1', username: 'viewer' },
                    content: { slug: SLUG },
                    data: {
                        before: { status: null },
                        after: { status: 'planned' },
                        new_watch: true,
                    },
                },
            ],
        };

        const html = renderToStaticMarkup(
            <QueryClientProvider client={createClient(WATCH_ENTRY)}>
                <ContentUserActivity content_type={ContentTypeEnum.ANIME} />
            </QueryClientProvider>,
        );

        expect(html).toContain('Власна активність');
        expect(html).toContain('Додано у заплановане');
        expect(html).toContain('Початок перегляду');
        expect(html).toContain('Завершено');
    });
});
