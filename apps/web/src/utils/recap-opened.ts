import { RECAP_NAME } from '@hikka/core';

const KEY = `hikka:${RECAP_NAME}:opened`;

const listeners = new Set<() => void>();
let cache: ReadonlySet<string> | undefined;

function load(): ReadonlySet<string> {
    try {
        const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
        return new Set(Array.isArray(stored) ? stored.map(String) : []);
    } catch {
        return new Set();
    }
}

function onStorage(event: StorageEvent) {
    if (event.key !== KEY && event.key !== null) return;
    cache = undefined;
    for (const listener of listeners) listener();
}

export function isRecapOpened(username: string) {
    cache ??= load();
    return cache.has(username.toLowerCase());
}

export function markRecapOpened(username: string) {
    if (isRecapOpened(username)) return;
    cache = new Set([...(cache ?? []), username.toLowerCase()]);
    try {
        localStorage.setItem(KEY, JSON.stringify([...cache]));
    } catch {
        // Without storage the ring stays seen until the page reloads.
    }
    for (const listener of listeners) listener();
}

export function subscribeRecapOpened(listener: () => void) {
    if (!listeners.size) window.addEventListener('storage', onStorage);
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
        if (!listeners.size) window.removeEventListener('storage', onStorage);
    };
}
