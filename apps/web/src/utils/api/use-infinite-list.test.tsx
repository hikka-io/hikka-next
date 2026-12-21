import { act } from 'react';
import { createRoot } from 'react-dom/client';

import {
    onlineManager,
    QueryClient,
    QueryClientProvider,
} from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { paginationPageParam } from '@hikka/api';

import { useInfiniteList } from './use-infinite-list';

(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const view = vi.hoisted(() => ({ inView: false }));

vi.mock('react-intersection-observer', () => ({
    useInView: () => ({ ref: () => {}, inView: view.inView }),
}));

const KEY = ['list'];
const page = (number: number) => ({
    list: [number],
    pagination: { page: number, pages: 3 },
});

const tick = () => new Promise((resolve) => setTimeout(resolve, 20));

const teardown: (() => void)[] = [];

afterEach(async () => {
    for (const dispose of teardown.splice(0)) {
        await act(async () => dispose());
    }
    onlineManager.setOnline(true);
    view.inView = false;
});

describe('useInfiniteList auto-load', () => {
    it('waits out a refetch paused offline instead of cancelling it', async () => {
        const queryFn = vi.fn(async ({ pageParam }: { pageParam: number }) =>
            page(pageParam),
        );
        const queryClient = new QueryClient({
            defaultOptions: { queries: { staleTime: 60_000, retry: false } },
        });
        queryClient.setQueryData(KEY, {
            pages: [page(1), page(2)],
            pageParams: [1, 2],
        });

        let result: ReturnType<typeof useInfiniteList> | undefined;
        const Probe = () => {
            result = useInfiniteList({
                ...paginationPageParam<ReturnType<typeof page>>(),
                queryKey: KEY,
                queryFn,
            });
            return null;
        };

        const container = document.createElement('div');
        const root = createRoot(container);
        const render = () =>
            act(async () => {
                root.render(
                    <QueryClientProvider client={queryClient}>
                        <Probe />
                    </QueryClientProvider>,
                );
            });
        teardown.push(() => root.unmount());
        await render();

        // A refetch of both pages starts offline, so it pauses with `isFetching: false`
        onlineManager.setOnline(false);
        await act(async () => {
            void result?.refetch();
            await tick();
        });
        expect(result?.fetchStatus).toBe('paused');

        // The load-more sentinel scrolls into view meanwhile
        view.inView = true;
        await render();
        expect(queryFn).not.toHaveBeenCalled();

        await act(async () => {
            onlineManager.setOnline(true);
            await tick();
        });

        // The refetch resumes first; the next page follows once it is done
        expect(queryFn.mock.calls.map(([{ pageParam }]) => pageParam)).toEqual([
            1, 2, 3,
        ]);
    });
});
