import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import {
    characterInfoOptions,
    type EditResponse,
    EditStatusEnum,
} from '@hikka/api';

import { buildDiff } from './build-diff';

/** Diff of the character edit, finished edits don't need the character. */
export const useEditDiff = (edit: EditResponse) => {
    const isPending = edit.status === EditStatusEnum.PENDING;

    const {
        data: character,
        isLoading,
        isError,
    } = useQuery({
        ...characterInfoOptions({ path: { slug: edit.content.slug } }),
        enabled: isPending,
        // The character may have been changed by another edit
        staleTime: 0,
    });

    const diff = useMemo(() => buildDiff(edit, character), [edit, character]);

    return {
        diff,
        isLoading,
        /** Changes are compared with the version the author has started from. */
        isOutdated: isPending && isError && !character,
    };
};
