import { type FC, Fragment, useState } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import {
    type CharacterInfoResponse,
    ContentTypeEnum,
    createEditMutation,
    type EditContentTypeEnum,
    EditStatusEnum,
} from '@hikka/api';

import { SubmitButton, useAppForm } from '@/components/form';
import { invalidateEdits } from '@/utils/api/invalidate-content-state';
import { useRouter } from '@/utils/navigation';

import CharacterEditor from '../character-editor/character-editor';
import type { EditMainContent } from '../types';
import { useRefreshEditedContent } from '../use-refresh-edited-content';
import AutoButton from './components/auto-button';
import EditDescription from './components/edit-description';
import EditFormFields from './edit-form-fields';
import {
    getCreateEditBody,
    getEditFormDefaults,
    getEditGroups,
    getEditParams,
    hasEditChanges,
    hasUploadsInProgress,
    isNativeTitleMissing,
    NO_CHANGES_MESSAGE,
} from './params/edit-param-utils';

type Props = {
    slug: string;
    content_type: EditContentTypeEnum;
    mode?: 'view' | 'edit';
    content: EditMainContent;
};

const EditCreateForm: FC<Props> = ({
    slug,
    content_type,
    content,
    mode = 'edit',
}) => {
    const router = useRouter();
    const queryClient = useQueryClient();
    const refreshEditedContent = useRefreshEditedContent();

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
            if (data.status === EditStatusEnum.ACCEPTED) {
                refreshEditedContent(slug);
            }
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
            <SubmitButton loading={mutationAddEdit.isPending} className="w-fit">
                Створити
            </SubmitButton>
            <AutoButton />
        </div>
    );

    return (
        <form.AppForm>
            <form.Form className="flex flex-col gap-6">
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
            </form.Form>
        </form.AppForm>
    );
};

export default EditCreateForm;
