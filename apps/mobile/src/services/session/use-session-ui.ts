import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import {
    profileUiOptions,
    type UiPreferencesOutput,
    type UiStylesOutput,
} from '@hikka/api';
import { DEFAULT_USER_UI, mergePreferences, mergeStyles } from '@hikka/core';

import { useAuthToken } from '@/features/auth';

type SessionUI = {
    titleLanguage: NonNullable<UiPreferencesOutput['title_language']>;
    nameLanguage: NonNullable<UiPreferencesOutput['name_language']>;
    showNsfw: boolean;
    styles: UiStylesOutput;
    isPending: boolean;
    error: unknown;
    refetch: () => void;
};

const DEFAULTS = DEFAULT_USER_UI.preferences;

/**
 * The viewer's saved UI customization, merged over the defaults. While it loads or after it
 * failed the values are the defaults: a screen that writes preferences must check `isPending`
 * and `error` first, because the write replaces the whole document.
 */
export function useSessionUI(): SessionUI {
    const hasToken = !!useAuthToken();
    const { data, isPending, error, refetch } = useQuery({
        ...profileUiOptions(),
        enabled: hasToken,
    });

    return useMemo(() => {
        const preferences = mergePreferences(DEFAULTS, data?.preferences);

        return {
            titleLanguage: preferences.title_language ?? 'title_ua',
            nameLanguage: preferences.name_language ?? 'name_ua',
            showNsfw: preferences.show_nsfw ?? false,
            styles: mergeStyles(DEFAULT_USER_UI.styles, data?.styles),
            isPending: hasToken && isPending,
            error,
            refetch: () => void refetch(),
        };
    }, [data, hasToken, isPending, error, refetch]);
}
