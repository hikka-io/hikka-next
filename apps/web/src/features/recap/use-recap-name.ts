import { useCallback } from 'react';

import { useSessionUI } from '@/services/session';

import { name } from './format';
import type { Content } from './types';

// Labels in chart arrays and accessible names need the same language
// preferences as titles rendered by the cards.
export function useRecapName() {
    const {
        preferences: { title_language, name_language },
    } = useSessionUI();
    return useCallback(
        (item: Content) => name(item, title_language, name_language),
        [title_language, name_language],
    );
}
