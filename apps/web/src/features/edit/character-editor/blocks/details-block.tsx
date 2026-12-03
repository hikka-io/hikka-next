import type { FC } from 'react';

import { arrayMove, verticalListSortingStrategy } from '@dnd-kit/sortable';

import { useFormContext } from '@/components/form/form-context';

import {
    type DetailEntry,
    type DetailValue,
    getFilledEntries,
} from '../../edit-forms/utils/edit-param-utils';
import BlockSection from '../components/block-section';
import DetailRow from '../components/detail-row';
import SortableList from '../components/sortable-list';

const getEntryKey = ({ value, content, url }: DetailEntry) =>
    JSON.stringify([value.trim(), content?.content_type, content?.slug, url]);

const hasDuplicates = (detail: DetailValue) => {
    const keys = getFilledEntries(detail).map(getEntryKey);

    return new Set(keys).size !== keys.length;
};

const validate = (details: DetailValue[] = []) => {
    const filled = details.filter(
        (detail) => getFilledEntries(detail).length > 0,
    );
    const keys = filled.map((detail) => detail.key.trim().toLowerCase());

    if (keys.includes('')) {
        return 'Кожне поле повинне мати назву';
    }

    if (new Set(keys).size !== keys.length) {
        return 'Назви полів не можуть повторюватися';
    }

    const isValueMissing = details.some(({ values }) =>
        values.some(
            ({ value, content, url }) =>
                (content || url) && value.trim() === '',
        ),
    );

    if (isValueMissing) {
        return 'Вкажіть значення для кожного доданого тайтлу чи посилання';
    }

    if (filled.some(hasDuplicates)) {
        return 'Значення одного поля не можуть повторюватися';
    }
};

type Props = {
    onPickTitle: (detailId: string, valueId: string) => void;
};

const DetailsBlock: FC<Props> = ({ onPickTitle }) => {
    const form = useFormContext() as any;

    return (
        <form.Field
            name="details"
            validators={{
                onSubmit: ({ value }: { value?: DetailValue[] }) =>
                    validate(value),
            }}
            children={(field: any) => {
                const details = (field.state.value as DetailValue[]) ?? [];

                if (details.length === 0) return null;

                return (
                    <BlockSection
                        id="details"
                        title="Деталі"
                        error={field.state.meta.errors[0]}
                    >
                        <SortableList
                            id="character-details"
                            items={details.map(({ id }) => id)}
                            strategy={verticalListSortingStrategy}
                            onMove={(from, to) =>
                                field.handleChange(arrayMove(details, from, to))
                            }
                        >
                            <div className="flex flex-col gap-1">
                                {details.map((detail) => (
                                    <DetailRow
                                        key={detail.id}
                                        detail={detail}
                                        showErrors={Boolean(
                                            field.state.meta.errors[0],
                                        )}
                                        onPickTitle={(valueId) =>
                                            onPickTitle(detail.id, valueId)
                                        }
                                        usedKeys={details.map(({ key }) => key)}
                                        onChange={(changes) =>
                                            field.handleChange(
                                                details.map((entry) =>
                                                    entry.id === detail.id
                                                        ? {
                                                              ...entry,
                                                              ...changes,
                                                          }
                                                        : entry,
                                                ),
                                            )
                                        }
                                        onRemove={() =>
                                            field.handleChange(
                                                details.filter(
                                                    ({ id }) =>
                                                        id !== detail.id,
                                                ),
                                            )
                                        }
                                    />
                                ))}
                            </div>
                        </SortableList>
                    </BlockSection>
                );
            }}
        />
    );
};

export default DetailsBlock;
