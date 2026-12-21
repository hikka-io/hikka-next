import { useEffect } from 'react';

import {
    type InfiniteData,
    type UseInfiniteQueryOptions,
    useInfiniteQuery,
} from '@tanstack/react-query';
import { useInView } from 'react-intersection-observer';

import { paginationPageParam } from '@hikka/api';

interface PaginatedPage {
    list: unknown[];
    pagination: { page: number; pages: number };
}

/**
 * Wraps a generated `xxxInfiniteOptions(...)` result with Hikka's page/pages
 * pagination strategy, flattens pages into `list`, and exposes an
 * intersection-observer `ref` that auto-loads the next page when scrolled into
 * view.
 *
 * The error / query-key / page-param type arguments are loosened to `any` so
 * any per-operation generated options object is accepted; the page type `TPage`
 * is preserved so `list` stays correctly typed at the call site.
 */
export function useInfiniteList<TPage extends PaginatedPage>(
    infiniteOptions: UseInfiniteQueryOptions<
        TPage,
        // biome-ignore lint/suspicious/noExplicitAny: hey-api option types vary per operation
        any,
        InfiniteData<TPage>,
        // biome-ignore lint/suspicious/noExplicitAny: generated query-key type is operation-specific
        any,
        // biome-ignore lint/suspicious/noExplicitAny: page-param is `number | object` in generated options
        any
    >,
    extra?: { enabled?: boolean; initialPageParam?: number },
) {
    const { ref, inView } = useInView();

    const pageParam = paginationPageParam<TPage>();

    // biome-ignore lint/suspicious/noExplicitAny: bridging generated options into the strict overload
    const options = infiniteOptions as any;

    const query = useInfiniteQuery<
        TPage,
        Error,
        InfiniteData<TPage>,
        // biome-ignore lint/suspicious/noExplicitAny: query-key type bridged from generated options
        any,
        number
    >({
        // Page/pages fallback for raw generated options (queryFn + queryKey
        // only). `paginatedInfiniteOptions`-wrapped options override these with
        // a page-scoped key and their own getNextPageParam/initialPageParam.
        ...pageParam,
        ...options,
        initialPageParam:
            extra?.initialPageParam ??
            options.initialPageParam ??
            pageParam.initialPageParam,
        enabled: extra?.enabled,
    });

    const list = query.data?.pages.flatMap((page) => page.list) as
        | TPage['list']
        | undefined;
    const pagination = query.data?.pages.at(-1)?.pagination as
        | TPage['pagination']
        | undefined;

    // Waits out a refetch, including one paused offline (`isFetching` is false then):
    // starting the next page would cancel it and append to stale pages.
    useEffect(() => {
        if (inView && query.hasNextPage && query.fetchStatus === 'idle') {
            query.fetchNextPage({ cancelRefetch: false });
        }
    }, [inView, query.hasNextPage, query.fetchStatus, query.fetchNextPage]);

    return { ...query, list, pagination, ref };
}
