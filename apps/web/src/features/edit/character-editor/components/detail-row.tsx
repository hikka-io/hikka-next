import type { FC } from 'react';

import { useSortable } from '@dnd-kit/react/sortable';
import { uniqueId } from 'lodash-es';
import { Plus } from 'lucide-react';

import IconPicker from '@/components/icon-picker';
import MaterialSymbolsDragIndicator from '@/components/icons/material-symbols/MaterialSymbolsDragIndicator';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/cn';
import {
    CHARACTER_DETAILS,
    getDetailIcon,
    getDetailSuggestion,
    isDetailSpoiler,
    MAX_DETAIL_VALUES,
} from '@/utils/constants/character';
import {
    DEFAULT_DETAIL_ICON,
    DETAIL_ICONS,
} from '@/utils/constants/detail-icons';

import type {
    DetailEntry,
    DetailValue,
} from '../../edit-forms/params/edit-param-utils';
import { focusBlock } from '../utils';
import DetailValueRow from './detail-value-row';
import { INLINE_FIELD } from './inline-field';
import ItemActions from './item-actions';
import SuggestInput from './suggest-input';

type Props = {
    detail: DetailValue;
    index: number;
    usedKeys: string[];
    showErrors: boolean;
    onPickTitle: (valueId: string) => void;
    onChange: (changes: Partial<DetailValue>) => void;
    onRemove: () => void;
};

const DetailRow: FC<Props> = ({
    detail,
    index,
    usedKeys,
    showErrors,
    onPickTitle,
    onChange,
    onRemove,
}) => {
    const { ref, handleRef, isDragging } = useSortable({
        id: detail.id,
        index,
        group: 'character-details',
    });

    const Icon = getDetailIcon(detail);
    const suggestion = getDetailSuggestion(detail.key);
    const label = detail.key || 'нове поле';

    const isKeyMissing =
        detail.key.trim() === '' &&
        detail.values.some(({ value }) => value.trim() !== '');

    const changeEntry = (id: string, changes: Partial<DetailEntry>) =>
        onChange({
            values: detail.values.map((entry) =>
                entry.id === id ? { ...entry, ...changes } : entry,
            ),
        });

    const removeEntry = (id: string) => {
        const values = detail.values.filter((entry) => entry.id !== id);

        // The first value is stored in the detail, it can't be hidden alone
        if (values.length > 0) {
            values[0] = { ...values[0], spoiler: false };
        }

        onChange({ values });
    };

    const addEntry = () => {
        const id = uniqueId('new-value-');

        onChange({ values: [...detail.values, { id, value: '' }] });
        focusBlock(`value-${id}`);
    };

    const keys = CHARACTER_DETAILS.map(({ key }) => key).filter(
        (key) => key === detail.key || !usedKeys.includes(key),
    );

    return (
        <div
            ref={ref}
            data-editor-block={`detail-${detail.id}`}
            className={cn(
                'flex items-start gap-1 sm:gap-2',
                isDragging && 'opacity-50',
            )}
        >
            <Button
                size="icon-xs"
                variant="ghost"
                aria-label={`Перемістити: ${label}`}
                className="mt-1.5 shrink-0 touch-none text-muted-foreground"
                ref={handleRef}
            >
                <MaterialSymbolsDragIndicator className="size-4" />
            </Button>
            {suggestion ? (
                <span className="mt-1.5 flex size-6 shrink-0 items-center justify-center">
                    <Icon className="size-4 text-muted-foreground" />
                </span>
            ) : (
                <IconPicker
                    icons={DETAIL_ICONS}
                    value={detail.icon ?? DEFAULT_DETAIL_ICON}
                    label={`Іконка: ${label}`}
                    className="mt-1.5"
                    onChange={(icon) => onChange({ icon })}
                />
            )}
            <div className="grid min-w-0 flex-1 grid-cols-1 sm:grid-cols-[2fr_3fr] sm:gap-2">
                <SuggestInput
                    className={`${INLINE_FIELD} text-muted-foreground`}
                    placeholder="Назва поля"
                    aria-label="Назва поля"
                    aria-invalid={isKeyMissing}
                    maxLength={255}
                    data-block-focus={detail.key ? undefined : true}
                    value={detail.key}
                    suggestions={keys}
                    onChange={(key) => onChange({ key })}
                />
                <div className="flex min-w-0 flex-col gap-1">
                    {detail.values.map((entry, index) => (
                        <DetailValueRow
                            key={entry.id}
                            entry={entry}
                            label={
                                index === 0
                                    ? `Значення: ${label}`
                                    : `Значення ${index + 1}: ${label}`
                            }
                            placeholder={suggestion?.placeholder}
                            suggestions={suggestion?.values}
                            isInvalid={
                                showErrors &&
                                Boolean(entry.content || entry.url) &&
                                entry.value.trim() === ''
                            }
                            autoFocusTarget={index > 0 || Boolean(detail.key)}
                            canBeSpoiler={index > 0}
                            isDetailSpoiler={isDetailSpoiler(detail)}
                            onChange={(changes) =>
                                changeEntry(entry.id, changes)
                            }
                            onPickTitle={() => onPickTitle(entry.id)}
                            onRemove={
                                detail.values.length > 1
                                    ? () => removeEntry(entry.id)
                                    : undefined
                            }
                        />
                    ))}
                    <Button
                        size="sm"
                        variant="ghost"
                        className="self-start font-normal text-muted-foreground"
                        aria-label={`Додати значення: ${label}`}
                        disabled={detail.values.length >= MAX_DETAIL_VALUES}
                        onClick={addEntry}
                    >
                        <Plus className="size-4" />
                        Значення
                    </Button>
                </div>
            </div>
            <ItemActions
                label={label}
                className="mt-0.5"
                spoiler={isDetailSpoiler(detail)}
                spoilerLocked={suggestion?.alwaysSpoiler}
                onSpoilerChange={(spoiler) => onChange({ spoiler })}
                onRemove={onRemove}
            />
        </div>
    );
};

export default DetailRow;
