import { isNotFound, notFound, redirect } from '@tanstack/react-router';

import {
    API_LIMITS,
    type Client,
    type CommentContentTypeEnum,
    type CommentResponse,
    type CommentsFilterArgs,
    type CommentTypeEnum,
    getCommentsListInfiniteOptions,
    getCommentsUserInfiniteOptions,
    paginationPageParam,
    threadInfiniteOptions,
} from '@hikka/api';
import { type CommentOrder, getCommentSort } from '@hikka/core';

import {
    type ContentInfoType,
    contentInfoOptions,
} from '@/utils/api/content-queries';
import { ensureOr404 } from '@/utils/api/ensure-or-404';
import type { LoaderContext } from '@/utils/api/loader-prefetch';

export const THREAD_PAGE_SIZE = API_LIMITS.pageSize.max;
export const COMMENT_PREVIEW_SIZE = 3;

type CommentListFilters = {
    commentType?: CommentTypeEnum;
    sort?: string;
    order?: CommentOrder;
};

export function commentThreadOptions(reference: string, client?: Client) {
    return {
        ...threadInfiniteOptions({
            path: { comment_reference: reference },
            query: { flat: true, size: THREAD_PAGE_SIZE },
            client,
        }),
        ...paginationPageParam(),
    };
}

export function commentListOptions(
    content_type: CommentContentTypeEnum,
    slug: string,
    {
        commentType = 'all',
        sort,
        order,
        verdict,
        preview = false,
    }: CommentListFilters & {
        verdict?: CommentsFilterArgs['recommended'];
        preview?: boolean;
    } = {},
    client?: Client,
) {
    return {
        ...getCommentsListInfiniteOptions({
            path: { content_type, slug },
            body: {
                comment_type: commentType,
                sort: getCommentSort(sort, order),
                // `undefined`, never `null`: null keys apart from the unfiltered list.
                recommended:
                    commentType === 'review'
                        ? (verdict ?? undefined)
                        : undefined,
            },
            query: preview ? { size: COMMENT_PREVIEW_SIZE } : undefined,
            client,
        }),
        ...paginationPageParam(),
    };
}

export function userCommentListOptions(
    username: string,
    {
        commentType = 'all',
        sort,
        order,
        firstLevelOnly,
    }: CommentListFilters & { firstLevelOnly?: boolean } = {},
    client?: Client,
) {
    return {
        ...getCommentsUserInfiniteOptions({
            path: { username },
            body: {
                comment_type: commentType,
                sort: getCommentSort(sort, order),
                first_level_only: firstLevelOnly || undefined,
            },
            client,
        }),
        ...paginationPageParam(),
    };
}

// Notifications and copied links name a container only by its id; its comments name the owner.
const containerOwner = (comments: CommentResponse[] | undefined) =>
    (
        comments?.[0]?.preview as
            | { container_data?: { username?: string } }
            | undefined
    )?.container_data?.username;

/** A thread is fetched by its comment alone, so a link can pair it with content it was not written under. */
export function isCommentOf(
    { content_type, preview }: CommentResponse,
    type: string,
    slug: string,
) {
    return content_type === type && (preview.slug ?? slug) === slug;
}

/** Containers have no comments page of their own: the discussion is part of the recap. */
export async function redirectToContainer(
    slug: string,
    reference: string | undefined,
    { queryClient, apiClient }: LoaderContext,
): Promise<never> {
    const data = await ensureOr404<{
        pages: ({ list: CommentResponse[] } | object)[];
    }>(() =>
        reference
            ? queryClient.ensureInfiniteQueryData(
                  commentThreadOptions(reference, apiClient),
              )
            : queryClient.ensureInfiniteQueryData(
                  commentListOptions('container', slug, {}, apiClient),
              ),
    );
    const page = data.pages[0];
    const list = page && 'list' in page ? page.list : [];
    if (list[0] && !isCommentOf(list[0], 'container', slug)) throw notFound();
    const username = containerOwner(list);
    if (!username) throw redirect({ to: '/' });

    throw redirect({
        to: '/recap/2026/$username',
        params: { username },
        search: { comment: reference },
        hash: 'discussion',
    });
}

export function loadCommentsContent(
    type: ContentInfoType,
    slug: string,
    { queryClient, apiClient }: LoaderContext,
) {
    return ensureOr404(() =>
        queryClient.ensureQueryData(contentInfoOptions(type, slug, apiClient)),
    );
}

/**
 * The thread's root comment for the page title and head. A missing comment, or
 * one written under other content, is a 404; any other failure (hidden,
 * malformed reference) leaves the page to the list.
 */
export async function loadCommentThread(
    reference: string,
    type: string,
    slug: string,
    { queryClient, apiClient }: LoaderContext,
) {
    const thread = await ensureOr404(() =>
        queryClient.ensureInfiniteQueryData(
            commentThreadOptions(reference, apiClient),
        ),
    ).catch((error: unknown) => {
        if (isNotFound(error)) throw error;
        return undefined;
    });
    const page = thread?.pages[0];

    const comment =
        page && 'list' in page
            ? page.list.find((item) => item.reference === reference)
            : undefined;
    if (comment && !isCommentOf(comment, type, slug)) throw notFound();

    return comment;
}
