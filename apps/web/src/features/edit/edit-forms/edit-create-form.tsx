import { type FC, Fragment, useState } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import {
    type CharacterInfoResponse,
    ContentTypeEnum,
    createEditMutation,
    type EditContentTypeEnum,
} from '@hikka/api';

import { useAppForm } from '@/components/form/use-app-form';
import { Button } from '@/components/ui/button';
import Spinner from '@/components/ui/spinner';
import { invalidateEdits } from '@/utils/api/invalidate-content-state';
import { useRouter } from '@/utils/navigation';

import CharacterEditor from '../character-editor/character-editor';
import type { EditMainContent } from '../types';
import AutoButton from './components/auto-button';
import EditDescription from './components/edit-description';
import EditFormFields from './components/edit-form-fields';
import {
    getCreateEditBody,
    getEditFormDefaults,
    getEditGroups,
    getEditParams,
    hasEditChanges,
    hasUploadsInProgress,
    isNativeTitleMissing,
    NO_CHANGES_MESSAGE,
} from './utils/edit-param-utils';

type Props = {
    slug: string;
    content_type: EditContentTypeEnum;
    mode?: 'view' | 'edit';
    content: EditMainContent;
};

const EditForm: FC<Props> = ({
    slug,
    content_type,
    content,
    mode = 'edit',
}) => {
    const router = useRouter();
    const queryClient = useQueryClient();

    const params = getEditParams(content_type)!;
    const groups = getEditGroups(content_type)!;
    const [defaultValues] = useState(() =>
        getEditFormDefaults(content, params, false),
    );
    const nativeTitleMissing = isNativeTitleMissing(content_type, content);

    const onDismiss = (editId: number) => {
        form.reset();
        router.push(`/edit/${editId}`);
    };

    const mutationAddEdit = useMutation({
        ...createEditMutation(),
        onSuccess: (data) => {
            invalidateEdits(queryClient);
            onDismiss(data.edit_id);
        },
    });

    const form = useAppForm({
        defaultValues,
        onSubmitInvalid: () => toast.error('Перевірте поля з помилками'),
        onSubmit: async ({ value }) => {
            if (hasUploadsInProgress(params, value)) {
                toast.error('Дочекайтеся завантаження зображень');
                return;
            }

            const changes = getCreateEditBody(params, value, defaultValues);

            if (!hasEditChanges(changes)) {
                toast.error(NO_CHANGES_MESSAGE);
                return;
            }

            mutationAddEdit.mutate({
                path: {
                    content_type: content_type,
                    slug: slug,
                },
                body: {
                    ...changes,
                    auto: (value as any).auto || false,
                    description: (value as any).description,
                },
            });
        },
    });

    const actions = mode === 'edit' && (
        <div className="flex items-center gap-2">
            <Button
                disabled={mutationAddEdit.isPending}
                type="submit"
                className="w-fit"
            >
                {mutationAddEdit.isPending && <Spinner />}
                Створити
            </Button>
            <AutoButton />
        </div>
    );

    return (
        <form.AppForm>
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    form.handleSubmit();
                }}
                className="flex flex-col gap-6"
            >
                {content_type === ContentTypeEnum.CHARACTER ? (
                    <CharacterEditor
                        character={content as CharacterInfoResponse}
                        nativeTitleMissing={nativeTitleMissing}
                    >
                        <EditDescription
                            mode="edit"
                            className="-mx-4 rounded-none border-x-0 md:mx-0 md:rounded-lg md:border-x"
                        />
                        {actions}
                    </CharacterEditor>
                ) : (
                    <Fragment>
                        <EditFormFields
                            params={params}
                            groups={groups}
                            mode={mode}
                            nativeTitleMissing={nativeTitleMissing}
                            bleed
                        />
                        {actions}
                    </Fragment>
                )}
            </form>
        </form.AppForm>
    );
};

export default EditForm;
