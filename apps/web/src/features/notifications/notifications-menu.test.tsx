import { act, cloneElement, type ReactElement, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';

import NotificationsMenu from './notifications-menu';

(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

// `_id` lets the real multi-page invalidation recognise the list.
const GROUPS_KEY = [{ _id: 'notificationGroups' }];

const mocks = vi.hoisted(() => ({
    fetchList: vi.fn(),
    markSeen: vi.fn(),
    invalidate: vi.fn(async () => {}),
    content: vi.fn(
        (_props: {
            groups?: { reference: string }[];
            fetchNextPage: () => void;
        }) => null,
    ),
}));

vi.mock('@hikka/api', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@hikka/api')>()),
    notificationGroupsInfiniteOptions: () => ({
        queryKey: GROUPS_KEY,
        queryFn: mocks.fetchList,
    }),
    unseenNotificationsCountOptions: () => ({
        queryKey: ['notifications-count'],
        queryFn: async () => ({ unseen: 2 }),
    }),
    notificationSeenMutation: () => ({ mutationFn: mocks.markSeen }),
}));

vi.mock('@/services/hooks/use-media-query', () => ({
    useIsDesktop: () => true,
}));

vi.mock('@/components/ui/dropdown-menu', () => ({
    DropdownMenu: ({
        children,
        onOpenChange,
    }: {
        children?: ReactNode;
        onOpenChange?: (open: boolean) => void;
    }) => (
        <>
            {children}
            <button
                type="button"
                data-testid="open"
                onClick={() => onOpenChange?.(true)}
            />
            <button
                type="button"
                data-testid="close"
                onClick={() => onOpenChange?.(false)}
            />
        </>
    ),
    DropdownMenuTrigger: ({
        render,
        ...props
    }: {
        render: ReactElement<Record<string, unknown>>;
    }) => cloneElement(render, props),
    DropdownMenuContent: ({ children }: { children?: ReactNode }) => (
        <>{children}</>
    ),
    DropdownMenuSeparator: () => null,
}));

vi.mock('./components/notifications-content', () => ({
    default: mocks.content,
}));

vi.mock('./components/notifications-header', () => ({
    default: ({ onMarkAllSeen }: { onMarkAllSeen: () => void }) => (
        <button type="button" data-testid="mark-all" onClick={onMarkAllSeen} />
    ),
}));

vi.mock('./convert-notification', () => ({
    convertNotification: (n: { reference: string; seen: boolean }) => n,
}));

vi.mock('@/utils/api/invalidate-content-state', async (importOriginal) => ({
    ...(await importOriginal<
        typeof import('@/utils/api/invalidate-content-state')
    >()),
    invalidateNotifications: mocks.invalidate,
}));

const group = (
    reference: string,
    notifications: { reference: string; seen: boolean }[],
) => ({
    reference,
    notification_type: 'follow',
    created: 1_700_000_000,
    count: notifications.length,
    unseen: notifications.filter((n) => !n.seen).length,
    actors: 0,
    targets: 0,
    notifications,
});

const PAGE = {
    list: [
        group('g1', [
            { reference: 'n1', seen: false },
            { reference: 'n2', seen: true },
        ]),
        group('g2', [{ reference: 'n3', seen: false }]),
    ],
    pagination: { page: 1, pages: 1, total: 2 },
};

const teardown: (() => void)[] = [];

afterEach(async () => {
    for (const dispose of teardown.splice(0)) {
        await act(async () => dispose());
    }
    vi.clearAllMocks();
});

async function renderMenu() {
    mocks.fetchList.mockResolvedValue(PAGE);
    mocks.markSeen.mockResolvedValue(undefined);

    const queryClient = new QueryClient({
        defaultOptions: { queries: { staleTime: 60_000, retry: false } },
    });
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);

    await act(async () => {
        root.render(
            <QueryClientProvider client={queryClient}>
                <NotificationsMenu />
            </QueryClientProvider>,
        );
    });

    teardown.push(() => {
        root.unmount();
        container.remove();
    });

    const trigger = container.querySelector('button') as HTMLButtonElement;
    const markAll = container.querySelector(
        '[data-testid="mark-all"]',
    ) as HTMLButtonElement;
    const open = container.querySelector(
        '[data-testid="open"]',
    ) as HTMLButtonElement;
    const close = container.querySelector(
        '[data-testid="close"]',
    ) as HTMLButtonElement;

    return { trigger, markAll, open, close, queryClient };
}

const warm = (trigger: HTMLElement) =>
    act(async () => {
        trigger.focus();
        await new Promise((resolve) => setTimeout(resolve, 20));
    });

describe('NotificationsMenu', () => {
    it('does not fetch the list while the bell is untouched', async () => {
        await renderMenu();

        expect(mocks.fetchList).not.toHaveBeenCalled();
    });

    it('warms the list when the bell receives focus, once while fresh', async () => {
        const { trigger } = await renderMenu();

        await act(async () => {
            trigger.focus();
        });
        await act(async () => {
            trigger.blur();
            trigger.focus();
        });

        expect(mocks.fetchList).toHaveBeenCalledTimes(1);
    });

    it('warms the list when the pointer enters the bell', async () => {
        const { trigger } = await renderMenu();

        await act(async () => {
            trigger.dispatchEvent(
                new MouseEvent('pointerover', { bubbles: true }),
            );
        });

        expect(mocks.fetchList).toHaveBeenCalledTimes(1);
    });

    it('marks everything up to the newest notification in one request', async () => {
        const { trigger, markAll } = await renderMenu();
        await warm(trigger);

        await act(async () => {
            markAll.click();
        });

        expect(mocks.markSeen.mock.calls.map(([vars]) => vars)).toStrictEqual([
            { path: { notification_reference: 'n1' } },
        ]);
        expect(mocks.invalidate).toHaveBeenCalledTimes(1);
    });

    it('still invalidates once when a request fails', async () => {
        const { trigger, markAll } = await renderMenu();
        mocks.markSeen.mockRejectedValue(new Error('boom'));
        await warm(trigger);

        await act(async () => {
            markAll.click();
        });

        expect(mocks.markSeen).toHaveBeenCalledTimes(1);
        expect(mocks.invalidate).toHaveBeenCalledTimes(1);
    });

    describe('reopening', () => {
        const page = (references: string[], number: number, pages = 2) => ({
            list: references.map((r) =>
                group(r, [{ reference: `${r}-1`, seen: true }]),
            ),
            pagination: { page: number, pages, total: pages * 2 },
        });

        // Seeded through `act`, so the menu renders with the cache before it is opened.
        const seed = (
            queryClient: QueryClient,
            pages: ReturnType<typeof page>[],
        ) =>
            act(async () => {
                queryClient.setQueryData(GROUPS_KEY, {
                    pages,
                    pageParams: pages.map((_, i) => i + 1),
                });
                await new Promise((resolve) => setTimeout(resolve, 0));
            });

        const shownReferences = () =>
            mocks.content.mock.lastCall?.[0].groups?.map((g) => g.reference);

        it('refreshes every loaded page, restoring a group that slipped between them', async () => {
            const { open, queryClient } = await renderMenu();
            // D gained a member between loads: it moved from page 2 to page 1 unseen,
            // and B shows up on both pages.
            await seed(queryClient, [page(['A', 'B'], 1), page(['B', 'C'], 2)]);
            mocks.fetchList.mockImplementation(
                async ({ pageParam }: { pageParam: number }) =>
                    pageParam === 1 ? page(['D', 'A'], 1) : page(['B', 'C'], 2),
            );

            await act(async () => {
                open.click();
                await new Promise((resolve) => setTimeout(resolve, 20));
            });

            expect(mocks.fetchList).toHaveBeenCalledTimes(2);
            expect(shownReferences()).toStrictEqual(['D', 'A', 'B', 'C']);
        });

        it('does not let loading more cancel that refresh', async () => {
            const { open, queryClient } = await renderMenu();
            await seed(queryClient, [page(['A', 'B'], 1), page(['B', 'C'], 2)]);
            let release = () => {};
            const pending = new Promise<void>((resolve) => {
                release = resolve;
            });
            mocks.fetchList.mockImplementation(
                async ({ pageParam }: { pageParam: number }) => {
                    await pending;
                    return pageParam === 1
                        ? page(['D', 'A'], 1)
                        : page(['B', 'C'], 2);
                },
            );

            await act(async () => {
                open.click();
            });
            // «Показати ще» while the refresh is still in flight
            await act(async () => {
                mocks.content.mock.lastCall?.[0].fetchNextPage();
            });
            await act(async () => {
                release();
                await new Promise((resolve) => setTimeout(resolve, 20));
            });

            expect(mocks.fetchList).toHaveBeenCalledTimes(2);
            expect(shownReferences()).toStrictEqual(['D', 'A', 'B', 'C']);
        });

        it('drops a pending next page when reopened mid-load', async () => {
            const { open, close, queryClient } = await renderMenu();
            await seed(queryClient, [
                page(['A', 'B'], 1, 3),
                page(['B', 'C'], 2, 3),
            ]);
            let release = () => {};
            const pending = new Promise<void>((resolve) => {
                release = resolve;
            });
            mocks.fetchList.mockImplementation(
                async ({ pageParam }: { pageParam: number }) => {
                    if (pageParam === 3) {
                        await pending;
                        return page(['E'], 3, 3);
                    }
                    if (!moved)
                        return pageParam === 1
                            ? page(['A', 'B'], 1, 3)
                            : page(['C', 'D'], 2, 3);
                    return pageParam === 1
                        ? page(['D', 'A'], 1, 3)
                        : page(['B', 'C'], 2, 3);
                },
            );
            let moved = false;

            await act(async () => {
                open.click();
                await new Promise((resolve) => setTimeout(resolve, 20));
            });
            expect(shownReferences()).toStrictEqual(['A', 'B', 'C', 'D']);
            mocks.fetchList.mockClear();
            // Start page 3; D moves from page 2 to page 1 while it loads, then the menu
            // is closed and reopened before page 3 arrives.
            await act(async () => {
                mocks.content.mock.lastCall?.[0].fetchNextPage();
            });
            moved = true;
            await act(async () => {
                close.click();
            });
            await act(async () => {
                open.click();
            });
            await act(async () => {
                release();
                await new Promise((resolve) => setTimeout(resolve, 20));
            });

            expect(
                mocks.fetchList.mock.calls.map(([{ pageParam }]) => pageParam),
            ).toStrictEqual([3, 1, 2]);
            // Realigned, and page 3 is not stacked on the pre-move pages
            expect(shownReferences()).toStrictEqual(['D', 'A', 'B', 'C']);
        });

        it('leaves a single fresh page alone', async () => {
            const { open, queryClient } = await renderMenu();
            await seed(queryClient, [page(['A', 'B'], 1)]);

            await act(async () => {
                open.click();
                await new Promise((resolve) => setTimeout(resolve, 20));
            });

            expect(mocks.fetchList).not.toHaveBeenCalled();
        });
    });
});
