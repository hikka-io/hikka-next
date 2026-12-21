import type { FC } from 'react';

import { Label } from '@/components/ui/label';
import { CHARACTER_ROLES } from '@/utils/constants/character';

import type { RelationValue } from '../../edit-forms/params/edit-param-utils';
import { useContentLabel } from '../hooks/use-content-label';
import ContentLabel from './content-label';
import ItemActions from './item-actions';
import SuggestInput from './suggest-input';

type Props = {
    relation: RelationValue;
    /** Name of the character which is being edited. */
    characterName: string;
    showErrors: boolean;
    onChange: (changes: Partial<RelationValue>) => void;
    onRemove: () => void;
};

const RelationRow: FC<Props> = ({
    relation,
    characterName,
    showErrors,
    onChange,
    onRemove,
}) => {
    const { title } = useContentLabel(relation.slug, 'character');

    const roles = [
        {
            field: 'related_role' as const,
            label: `Ким «${title}» є для «${characterName}»`,
        },
        {
            field: 'character_role' as const,
            label: `Ким «${characterName}» є для «${title}»`,
        },
    ];

    return (
        <div
            data-editor-block={`relation-${relation.id}`}
            className="surface-inset flex flex-col gap-3 rounded-md border border-border p-3"
        >
            <div className="flex items-center gap-2">
                <ContentLabel
                    slug={relation.slug}
                    content_type="character"
                    className="min-w-0 flex-1"
                />
                <ItemActions
                    label={title}
                    spoiler={relation.spoiler}
                    onSpoilerChange={(spoiler) => onChange({ spoiler })}
                    onRemove={onRemove}
                />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {roles.map(({ field, label }) => (
                    <div
                        key={field}
                        className="flex min-w-0 flex-col justify-end gap-2"
                    >
                        <Label className="break-words text-muted-foreground">
                            {label}
                        </Label>
                        <SuggestInput
                            placeholder="Друг, сестра, наставник..."
                            aria-label={label}
                            aria-invalid={
                                showErrors && relation[field].trim() === ''
                            }
                            maxLength={255}
                            value={relation[field]}
                            suggestions={CHARACTER_ROLES}
                            onChange={(value) => onChange({ [field]: value })}
                        />
                    </div>
                ))}
            </div>
        </div>
    );
};

export default RelationRow;
