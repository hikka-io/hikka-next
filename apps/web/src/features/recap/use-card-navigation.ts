import { type KeyboardEvent, type TouchEvent, useRef } from 'react';

export function useCardNavigation(step: (delta: number) => void) {
    const touch = useRef<{ x: number; y: number } | undefined>(undefined);
    return {
        onTouchStart(e: TouchEvent) {
            const t = e.touches[0];
            touch.current =
                e.touches.length === 1
                    ? { x: t.clientX, y: t.clientY }
                    : undefined;
        },
        onTouchCancel() {
            touch.current = undefined;
        },
        onTouchEnd(e: TouchEvent) {
            if (!touch.current) return;
            const dx = e.changedTouches[0].clientX - touch.current.x;
            const dy = e.changedTouches[0].clientY - touch.current.y;
            if (Math.abs(dx) > Math.max(45, Math.abs(dy))) step(-Math.sign(dx));
            touch.current = undefined;
        },
        onKeyDown(e: KeyboardEvent) {
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
            e.preventDefault();
            step(e.key === 'ArrowLeft' ? -1 : 1);
        },
    };
}
