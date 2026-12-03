import type { FC } from 'react';

import { useTextForm } from '@/components/form/use-text-form';
import { Button } from '@/components/ui/button';
import {
    ResponsiveModal,
    ResponsiveModalContent,
    ResponsiveModalFooter,
} from '@/components/ui/responsive-modal';
import { z } from '@/utils/i18n/zod';
import { getYouTubeUrl } from '@/utils/youtube';

type FormProps = {
    /** Addresses which are already in the gallery. */
    usedUrls: string[];
    onAdd: (url: string) => void;
    onClose: () => void;
};

type Props = FormProps & {
    open: boolean;
};

const VideoForm: FC<FormProps> = ({ usedUrls, onAdd, onClose }) => {
    const form = useTextForm({
        defaultValues: { url: '' },
        validators: {
            onSubmit: z.object({
                url: z
                    .string()
                    .refine((url) => getYouTubeUrl(url.trim()) !== null, {
                        message: 'Невірне посилання на YouTube',
                    })
                    .refine(
                        (url) =>
                            !usedUrls.includes(getYouTubeUrl(url.trim()) ?? ''),
                        { message: 'Це відео вже додано' },
                    ),
            }),
        },
        onSubmit: ({ value }) => {
            const url = getYouTubeUrl(value.url.trim());

            if (url) onAdd(url);
            onClose();
        },
    });

    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                // The modal is inside of the edit form
                e.stopPropagation();
                form.handleSubmit();
            }}
            className="contents"
        >
            <div className="-m-4 flex flex-1 flex-col gap-6 overflow-y-auto p-4">
                <form.AppField
                    name="url"
                    children={(field) => (
                        <field.TextField
                            label="Посилання на відео"
                            placeholder="Введіть посилання"
                            className="flex-1"
                            description="Підтримуються посилання на YouTube"
                        />
                    )}
                />
            </div>
            <ResponsiveModalFooter>
                <Button
                    onClick={onClose}
                    type="button"
                    variant="outline"
                    size="md"
                >
                    Скасувати
                </Button>
                <Button type="submit" size="md">
                    Прийняти
                </Button>
            </ResponsiveModalFooter>
        </form>
    );
};

const VideoModal: FC<Props> = ({ open, ...props }) => (
    <ResponsiveModal
        open={open}
        onOpenChange={(next) => !next && props.onClose()}
    >
        <ResponsiveModalContent className="md:max-w-xl" title="Додати відео">
            <VideoForm {...props} />
        </ResponsiveModalContent>
    </ResponsiveModal>
);

export default VideoModal;
