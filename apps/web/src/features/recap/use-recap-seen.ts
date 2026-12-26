import { useEffect, useSyncExternalStore } from 'react';

import { RECAP_NAME } from '@hikka/core';

const key = (reference: string) => `hikka:${RECAP_NAME}:seen:${reference}`;

export function useMarkRecapSeen(reference?: string, section?: string) {
    // The carousel starts rendering well before the reader actually reaches it.
    useEffect(() => {
        if (!reference || section !== 'share') return;
        try {
            localStorage.setItem(key(reference), '1');
        } catch {
            // Storage is optional. Keep the spoiler-free link when unavailable.
        }
    }, [reference, section]);
}

function subscribe(onChange: () => void) {
    window.addEventListener('storage', onChange);
    return () => window.removeEventListener('storage', onChange);
}

export function useRecapSeen(reference?: string) {
    return useSyncExternalStore(
        subscribe,
        () => {
            if (!reference) return false;
            try {
                return localStorage.getItem(key(reference)) === '1';
            } catch {
                return false;
            }
        },
        () => false,
    );
}
