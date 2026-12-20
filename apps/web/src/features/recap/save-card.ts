import { toast } from 'sonner';

import type { Card } from './card-list';

export function saveCard(
    canvas: HTMLCanvasElement | null | undefined,
    selected: Card,
) {
    canvas?.toBlob(async (blob) => {
        if (!blob) {
            toast.error('Не вдалося зберегти картку.');
            return;
        }
        const filename = `hikka-2026-${selected}.png`;
        const file = new File([blob], filename, { type: 'image/png' });
        if (
            matchMedia('(pointer:coarse)').matches &&
            navigator.canShare?.({ files: [file] })
        ) {
            try {
                await navigator.share({
                    files: [file],
                    title: 'Підсумки 2026 на Hikka',
                });
                return;
            } catch (error) {
                if (
                    error instanceof DOMException &&
                    error.name === 'AbortError'
                )
                    return;
            }
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
    });
}
