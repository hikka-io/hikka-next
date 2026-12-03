import { type FC, useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import {
    ContentTypeEnum,
    getEditOptions,
    updateEditMutation,
} from '@hikka/api';

import { useAppForm } from '@/components/form/use-app-form';
import { Button } from '@/components/ui/button';
import Spinner from '@/components/ui/spinner';
import {
    invalidateEditDetail,
    invalidateEdits,
} from '@/utils/api/invalidate-content-state';
import { useRouter } from '@/utils/navigation';

import EditDiff from '../edit-diff/edit-diff';
import CharacterUpdateForm from './character-update-form';
import AutoButton from './components/auto-button';
import EditFormFields from './components/edit-form-fields';
import {
    getEditGroups,
    getEditParams,
    getParamValues,
    getUpdateEditBody,
    hasUploadsInProgress,
    isNativeTitleMissing,
} from './utils/edit-param-utils';

type Props = {
    mode?: 'view' | 'edit' | 'update';
    editId: string;
};

const EditForm: FC<Props> = ({ editId, mode = 'view' }) => {
    const { data: edit } = useQuery(
        getEditOptions({ path: { edit_id: Number(editId) } }),
    );

    const router = useRouter();
    const queryClient = useQueryClient();

    const params = getEditParams(edit!.content_type, Object.keys(edit!.after))!;

    const groups = getEditGroups(edit!.content_type)!;
    const [defaultValues] = useState(
        () =>
            ({
                ...getParamValues(params, edit!.after),
                description: edit!.description || '',
                auto: false,
            }) as Record<string, unknown> & {
                description: string;
                auto: boolean;
            },
    );
    const showDiff =
        mode === 'view' && edit!.content_type === ContentTypeEnum.CHARACTER;
    const nativeTitleMissing = isNativeTitleMissing(
        edit!.content_type,
        edit!.content,
    );

    const onDismiss = async () => {
        form.reset();

        router.push(`/edit/${editId}`);
    };

    const mutationUpdateEdit = useMutation({
        ...updateEditMutation(),
        onSuccess: () => {
            invalidateEditDetail(queryClient, Number(editId));
            invalidateEdits(queryClient);
            onDismiss();
        },
    });

    const form = useAppForm({
        defaultValues,
        onSubmit: async ({ value }) => {
            if (hasUploadsInProgress(params, value)) {
                toast.error('Дочекайтеся завантаження зображень');
                return;
            }

            mutationUpdateEdit.mutate({
                path: { edit_id: edit!.edit_id },
                body: {
                    ...getUpdateEditBody(params, value),
                    description: (value as any).description,

                    auto: (value as any).auto || false,
                },
            });
        },
    });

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
                {showDiff && <EditDiff edit={edit!} />}
                <EditFormFields
                    params={showDiff ? {} : params}
                    groups={groups}
                    mode={mode}
                    nativeTitleMissing={nativeTitleMissing}
                    bleed
                />
                {(mode === 'edit' || mode === 'update') && (
                    <div className="flex w-full flex-col gap-4">
                        <div className="flex items-center gap-2">
                            <Button
                                disabled={mutationUpdateEdit.isPending}
                                type="submit"
                                className="w-fit"
                            >
                                {mutationUpdateEdit.isPending && <Spinner />}
                                Оновити
                            </Button>
                            <AutoButton />
                        </div>
                    </div>
                )}
            </form>
        </form.AppForm>
    );
};

const EditView: FC<Props> = ({ editId, mode = 'view' }) => {
    const { data: edit } = useQuery(
        getEditOptions({ path: { edit_id: Number(editId) } }),
    );

    if (mode !== 'view' && edit?.content_type === ContentTypeEnum.CHARACTER) {
        return <CharacterUpdateForm edit={edit} />;
    }

    return <EditForm editId={editId} mode={mode} />;
};

export default EditView;
