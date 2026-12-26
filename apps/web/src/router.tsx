import { MutationCache, QueryClient } from '@tanstack/react-query';
import { createRouter as createTanStackRouter } from '@tanstack/react-router';
import { setupRouterSsrQueryIntegration } from '@tanstack/react-router-ssr-query';
import { toast } from 'sonner';

import {
    configureBrowserClient,
    createRequestClient,
    getBrowserClient,
    profileOptions,
    profileUiOptions,
} from '@hikka/api';
import { shouldSkipGlobalErrorToast } from '@hikka/core';

import { ErrorPage } from '@/features/app-shell';
import { getInternalApiUrl, PUBLIC_API_URL } from '@/utils/api/base-url';
import { getClientIpFn } from '@/utils/api/client-ip';
import type { LoaderContext } from '@/utils/api/loader-prefetch';
import {
    applyQueryDefaults,
    QUERY_CLIENT_DEFAULTS,
} from '@/utils/api/query-defaults';
import { getAuthTokenFn } from '@/utils/cookies';
import { isServer } from '@/utils/is-server';

import { routeTree } from './routeTree.gen';

export type RouterContext = LoaderContext;

export async function createRouter() {
    const queryClient = new QueryClient({
        mutationCache: new MutationCache({
            onError: (error, _variables, _context, mutation) => {
                if (shouldSkipGlobalErrorToast(mutation.meta)) return;
                toast.error(error.message);
            },
        }),
        defaultOptions: { queries: QUERY_CLIENT_DEFAULTS },
    });
    applyQueryDefaults(queryClient);

    // In the browser this is an RPC that crawlers may skip; a rejection here blanks the whole page.
    const authToken = isServer()
        ? await getAuthTokenFn()
        : await getAuthTokenFn().catch(() => null);
    const clientIp = isServer() ? await getClientIpFn() : null;

    configureBrowserClient({
        baseUrl: PUBLIC_API_URL,
        authToken: isServer() ? undefined : (authToken ?? undefined),
    });

    const apiClient = isServer()
        ? createRequestClient({
              baseUrl: PUBLIC_API_URL,
              internalBaseUrl: getInternalApiUrl(),
              authToken: authToken ?? undefined,
              clientIp: clientIp ?? undefined,
          })
        : getBrowserClient();

    const router = createTanStackRouter({
        routeTree,
        context: { queryClient, apiClient },
        defaultPreload: false,
        defaultErrorComponent: ErrorPage,
        scrollRestoration: true,
        defaultStaleTime: Infinity,
    });

    setupRouterSsrQueryIntegration({
        router,
        queryClient,
        wrapQueryClient: true,
    });

    if (isServer() && authToken) {
        await Promise.all([
            queryClient.prefetchQuery(profileOptions({ client: apiClient })),
            queryClient.prefetchQuery(profileUiOptions({ client: apiClient })),
        ]);
    }

    return router;
}

export function getRouter() {
    return createRouter();
}

declare module '@tanstack/react-router' {
    interface Register {
        router: ReturnType<typeof createRouter>;
    }

    interface StaticDataRouteOption {
        /** Use a fixed palette for this route, including dialogs and other portals. */
        forcedTheme?: 'dark' | 'light';
        /** Screens that render no mobile page header, so it reserves no space. */
        headerless?: boolean;
        /** Phone screens that hide the tab bar and footer to give the page the whole screen. */
        immersive?: boolean;
    }

    interface HistoryState {
        /** The entry the franchise graph overlay pushed when it opened. */
        graphOverlay?: boolean;
    }
}
