import { useQuery } from '@tanstack/react-query';

import type { DigestResponse } from '@hikka/api';

import { recapOptions } from './queries';
import { recapSchema } from './types';

export function selectRecap(digest: DigestResponse) {
    return {
        updated: digest.updated,
        private: digest.private,
        container: digest.container,
        summary: recapSchema.safeParse(digest.data),
    };
}

export function useRecap(username: string) {
    return useQuery({
        ...recapOptions(username),
        select: selectRecap,
    });
}
