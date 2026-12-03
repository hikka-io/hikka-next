import type { FC } from 'react';

import { useTextForm } from '@/components/form/use-text-form';
import { Button } from '@/components/ui/button';
import {
    ResponsiveModal,
    ResponsiveModalContent,
    ResponsiveModalFooter,
} from '@/components/ui/responsive-modal';
import { z } from '@/utils/i18n/zod';

import {
    isLinkUrl,
    normalizeUrl,
} from '../../edit-forms/utils/edit-param-utils';

type FormProps = {
    url: string;
    onSave: (url: string) => void;
    onClose: () => void;
};

type Props = FormProps & {
    open: boolean;
};

const schema = z.object({
    url: z.string().refine(isLinkUrl, {
        message: 'Адреса повинна починатися з http:// або https://',
    }),
});

const LinkForm: FC<FormProps> = ({ url, onSave, onClose }) => {
    const form = useTextForm({
        defaultValues: { url },
        validators: { onSubmit: schema },
        onSubmit: ({ value }) => {
            onSave(normalizeUrl(value.url));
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
                            label="Адреса посилання"
                            placeholder="https://"
                            className="flex-1"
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

const LinkModal: FC<Props> = ({ open, ...props }) => (
    <ResponsiveModal
        open={open}
        onOpenChange={(next) => !next && props.onClose()}
    >
        <ResponsiveModalContent className="md:max-w-xl" title="Посилання">
            <LinkForm {...props} />
        </ResponsiveModalContent>
    </ResponsiveModal>
);

export default LinkModal;
