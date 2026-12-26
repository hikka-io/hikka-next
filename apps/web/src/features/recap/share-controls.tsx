import { useId } from 'react';

import {
    useIsMutating,
    useMutation,
    useQueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';

import {
    getDigestPrivacyQueryKey,
    updateDigestPrivacyMutation,
} from '@hikka/api';
import { MUTATION_META_SKIP_ERROR_TOAST, RECAP_NAME } from '@hikka/core';

import { Switch } from '@/components/ui/switch';
import { writeDigestPrivacy } from '@/utils/api/invalidate-content-state';

import { recapDigestPath } from './queries';

export async function copyRecapLink() {
    try {
        await navigator.clipboard.writeText(
            location.origin + location.pathname,
        );
        toast.success('Посилання скопійовано.');
    } catch {
        toast.error('Скопіюй адресу сторінки з браузера.');
    }
}

export function RecapVisibility({
    username,
    hiddenDigest,
    cover = false,
}: {
    username: string;
    hiddenDigest: boolean;
    cover?: boolean;
}) {
    const id = useId();
    const client = useQueryClient();
    const path = { name: RECAP_NAME };
    const mutationKey = getDigestPrivacyQueryKey({ path });
    // The cover and the card gallery edit the same setting.
    const pending = useIsMutating({ mutationKey }) > 0;
    const privacy = useMutation({
        ...updateDigestPrivacyMutation(),
        mutationKey,
        meta: MUTATION_META_SKIP_ERROR_TOAST,
        onSuccess: async (result) => {
            await writeDigestPrivacy(client, recapDigestPath(username), result);
            toast.success(
                result.private
                    ? 'Підсумки бачиш лише ти.'
                    : 'Підсумки доступні всім за посиланням і в профілі.',
                { id: 'recap-visibility' },
            );
        },
        onError: () =>
            toast.error('Не вдалося змінити видимість. Спробуй ще раз.', {
                id: 'recap-visibility',
            }),
    });
    return (
        <label
            htmlFor={id}
            className="inline-flex min-h-11 cursor-pointer items-center gap-3 text-pretty text-sm"
        >
            <Switch
                id={id}
                aria-labelledby={`${id}-label`}
                aria-describedby={`${id}-hint`}
                checked={!hiddenDigest}
                disabled={pending}
                onCheckedChange={(checked) =>
                    privacy.mutate({ path, body: { private: !checked } })
                }
            />
            <span className="flex flex-col gap-0.5">
                <span
                    id={`${id}-label`}
                    className="font-medium text-foreground"
                >
                    {cover ? 'Показувати всім' : 'Зробити підсумки публічними'}
                </span>
                <small
                    id={`${id}-hint`}
                    className={
                        cover ? 'sr-only' : 'text-muted-foreground text-xs'
                    }
                >
                    Через посилання, профіль і аватар у дописах
                </small>
            </span>
        </label>
    );
}
