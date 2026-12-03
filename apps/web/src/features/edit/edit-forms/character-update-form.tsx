import { type FC, useState } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import {
    type CharacterInfoResponse,
    type EditResponse,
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

import CharacterEditor from '../character-editor/character-editor';
import { useContentBySlug } from '../hooks/use-content-by-slug';
import AutoButton from './components/auto-button';
import EditDescription from './components/edit-description';
import {
    getCreateEditBody,
    getEditFormDefaults,
    getEditParams,
    hasUploadsInProgress,
    isNativeTitleMissing,
} from './utils/edit-param-utils';

type Props = {
    edit: EditResponse;
};

type FormProps = Props & {
    character: CharacterInfoResponse;
};

const getProposedFields = (edit: EditResponse) =>
    Object.keys(edit.after).map((field) =>
        field === 'description_ua' ? 'article' : field,
    );

const UpdateForm: FC<FormProps> = ({ edit, character }) => {
    const router = useRouter();
    const queryClient = useQueryClient();

    const params = getEditParams(edit.content_type);
    const [initialValues] = useState(() =>
        getEditFormDefaults(character, params, false),
    );
    const [defaultValues] = useState(() => ({
        ...getEditFormDefaults(character, params, false, edit.after),
        description: edit.description || '',
    }));

    const mutation = useMutation({
        ...updateEditMutation(),
        onSuccess: () => {
            invalidateEditDetail(queryClient, edit.edit_id);
            invalidateEdits(queryClient);
            form.reset();
            router.push(`/edit/${edit.edit_id}`);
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

            mutation.mutate({
                path: { edit_id: edit.edit_id },
                body: {
                    ...getCreateEditBody(
                        params,
                        value,
                        initialValues,
                        getProposedFields(edit),
                    ),
                    description: value.description,
                    auto: value.auto || false,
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
            >
                <CharacterEditor
                    character={character}
                    nativeTitleMissing={isNativeTitleMissing(
                        edit.content_type,
                        character,
                    )}
                >
                    <EditDescription
                        mode="edit"
                        className="-mx-4 rounded-none border-x-0 md:mx-0 md:rounded-lg md:border-x"
                    />
                    <div className="flex items-center gap-2">
                        <Button
                            disabled={mutation.isPending}
                            type="submit"
                            className="w-fit"
                        >
                            {mutation.isPending && <Spinner />}
                            Оновити
                        </Button>
                        <AutoButton />
                    </div>
                </CharacterEditor>
            </form>
        </form.AppForm>
    );
};

const CharacterUpdateForm: FC<Props> = ({ edit }) => {
    const character = useContentBySlug(
        edit.content_type,
        edit.content.slug as string,
    ) as CharacterInfoResponse | undefined;

    if (!character) {
        return <Spinner />;
    }

    return <UpdateForm edit={edit} character={character} />;
};

export default CharacterUpdateForm;
