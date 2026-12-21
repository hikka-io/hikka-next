import { type FC, useState } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import {
    type CharacterInfoResponse,
    ContentTypeEnum,
    createEditMutation,
    type EditContentTypeEnum,
    EditStatusEnum,
} from '@hikka/api';

import { useAppForm } from '@/components/form';
import MaterialSymbolsCheckRounded from '@/components/icons/material-symbols/MaterialSymbolsCheckRounded';
import MaterialSymbolsEditRounded from '@/components/icons/material-symbols/MaterialSymbolsEditRounded';
import { Button } from '@/components/ui/button';
import {
    ResponsiveModal,
    ResponsiveModalContent,
    ResponsiveModalFooter,
} from '@/components/ui/responsive-modal';
import Spinner from '@/components/ui/spinner';
import { invalidateEdits } from '@/utils/api/invalidate-content-state';

import CharacterEditor from '../character-editor/character-editor';
import EditDescription from '../edit-forms/components/edit-description';
import EditFormFields from '../edit-forms/edit-form-fields';
import {
    getCreateEditBody,
    getEditFormDefaults,
    getEditGroups,
    getEditParams,
    hasEditChanges,
    hasUploadsInProgress,
    isNativeTitleMissing,
    NO_CHANGES_MESSAGE,
} from '../edit-forms/params/edit-param-utils';
import type { EditMainContent } from '../types';
import { useContentBySlug } from '../use-content-by-slug';
import { useRefreshEditedContent } from '../use-refresh-edited-content';

type Props = {
    slug: string;
    content_type: EditContentTypeEnum;
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

type FormProps = {
    slug: string;
    content_type: EditContentTypeEnum;
    content: EditMainContent;
    onSuccess: () => void;
};

const QuickEditForm: FC<FormProps> = ({
    slug,
    content_type,
    content,
    onSuccess,
}) => {
    const queryClient = useQueryClient();
    const refreshEditedContent = useRefreshEditedContent();
    const [pendingAuto, setPendingAuto] = useState<boolean | null>(null);

    const params = getEditParams(content_type)!;
    const groups = getEditGroups(content_type)!;
    const [defaultValues] = useState(() =>
        getEditFormDefaults(content, params, true),
    );
    const nativeTitleMissing = isNativeTitleMissing(content_type, content);

    const mutation = useMutation({
        ...createEditMutation(),
        onSuccess: (data) => {
            const accepted = data.status === EditStatusEnum.ACCEPTED;

            invalidateEdits(queryClient);
            if (accepted) {
                refreshEditedContent(slug);
            }

            toast.success(
                accepted ? 'Правку створено та прийнято' : 'Правку створено',
            );
            onSuccess();
        },
        onError: () => setPendingAuto(null),
    });

    const form = useAppForm({
        defaultValues,
        onSubmitInvalid: () => {
            setPendingAuto(null);
            toast.error('Перевірте поля з помилками');
        },
        onSubmit: async ({ value }) => {
            if (hasUploadsInProgress(params, value)) {
                toast.error('Дочекайтеся завантаження зображень');
                setPendingAuto(null);
                return;
            }

            const changes = getCreateEditBody(params, value, defaultValues);

            if (!hasEditChanges(changes)) {
                toast.error(NO_CHANGES_MESSAGE);
                setPendingAuto(null);
                return;
            }

            mutation.mutate({
                path: { content_type, slug },
                body: {
                    ...changes,
                    auto: value.auto || false,
                    description: value.description,
                },
            });
        },
    });

    const submitWith = (auto: boolean) => {
        setPendingAuto(auto);
        form.setFieldValue('auto', auto);
        form.handleSubmit();
    };

    return (
        <form.AppForm>
            <form
                className="contents"
                onSubmit={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    submitWith(true);
                }}
            >
                <div className="-m-4 flex flex-1 flex-col gap-6 overflow-y-scroll p-4 [--plate-sticky-top:-1rem]">
                    {content_type === ContentTypeEnum.CHARACTER ? (
                        <CharacterEditor
                            character={content as CharacterInfoResponse}
                            nativeTitleMissing={nativeTitleMissing}
                            compact
                        >
                            <EditDescription
                                mode="edit"
                                className="-mx-4 rounded-none border-x-0 md:mx-0 md:rounded-lg md:border-x"
                            />
                        </CharacterEditor>
                    ) : (
                        <EditFormFields
                            params={params}
                            groups={groups}
                            mode="edit"
                            nativeTitleMissing={nativeTitleMissing}
                            defaultOpen
                            bleed
                        />
                    )}
                </div>
                <ResponsiveModalFooter>
                    <Button
                        type="button"
                        variant="outline"
                        size="md"
                        disabled={mutation.isPending}
                        onClick={() => submitWith(false)}
                    >
                        {pendingAuto === false ? (
                            <Spinner />
                        ) : (
                            <MaterialSymbolsEditRounded className="size-4" />
                        )}
                        Створити
                    </Button>
                    <Button
                        type="button"
                        size="md"
                        disabled={mutation.isPending}
                        onClick={() => submitWith(true)}
                    >
                        {pendingAuto === true ? (
                            <Spinner />
                        ) : (
                            <MaterialSymbolsCheckRounded className="size-4" />
                        )}
                        Прийняти
                    </Button>
                </ResponsiveModalFooter>
            </form>
        </form.AppForm>
    );
};

const QuickEditModalBody: FC<Omit<Props, 'open'>> = ({
    slug,
    content_type,
    onOpenChange,
}) => {
    const content = useContentBySlug(content_type, slug);

    return (
        <div
            className="contents"
            data-slug={slug}
            data-content-type={content_type}
        >
            {content ? (
                <QuickEditForm
                    slug={slug}
                    content_type={content_type}
                    content={content}
                    onSuccess={() => onOpenChange(false)}
                />
            ) : (
                <div className="flex min-h-40 flex-1 items-center justify-center">
                    <Spinner />
                </div>
            )}
        </div>
    );
};

const QuickEditModal: FC<Props> = ({
    slug,
    content_type,
    open,
    onOpenChange,
}) => {
    return (
        <ResponsiveModal
            open={open}
            onOpenChange={onOpenChange}
            mobile="page"
            disablePointerDismissal
        >
            <ResponsiveModalContent
                className="md:max-w-2xl"
                title="Швидка правка"
            >
                <QuickEditModalBody
                    slug={slug}
                    content_type={content_type}
                    onOpenChange={onOpenChange}
                />
            </ResponsiveModalContent>
        </ResponsiveModal>
    );
};

export default QuickEditModal;
