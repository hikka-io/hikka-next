import type { FC } from 'react';

import type { CharacterInfoRelationResponse } from '@hikka/api';

import { useFormContext } from '@/components/form/form-context';

import type { RelationValue } from '../../edit-forms/params/edit-param-utils';
import BlockSection from '../components/block-section';
import ContentLabel from '../components/content-label';
import RelationRow from '../components/relation-row';

type Props = {
    characterName: string;
    /** Relations set on other characters, they can be changed only there. */
    derived: CharacterInfoRelationResponse[];
};

const validate = (relations: RelationValue[] = []) => {
    const keys = relations.map(
        ({ slug, related_role }) => `${slug}/${related_role.trim()}`,
    );

    if (
        relations.some(
            ({ related_role, character_role }) =>
                related_role.trim() === '' || character_role.trim() === '',
        )
    ) {
        return 'Вкажіть, ким персонажі є одне для одного';
    }

    if (new Set(keys).size !== keys.length) {
        return 'Звʼязки не можуть повторюватися';
    }
};

const RelationsBlock: FC<Props> = ({ characterName, derived }) => {
    const form = useFormContext() as any;

    return (
        <form.Field
            name="relations"
            validators={{
                onSubmit: ({ value }: { value?: RelationValue[] }) =>
                    validate(value),
            }}
            children={(field: any) => {
                const relations = (field.state.value as RelationValue[]) ?? [];
                const error = field.state.meta.errors[0];

                if (relations.length === 0 && derived.length === 0) return null;

                return (
                    <BlockSection id="relations" title="Звʼязки" error={error}>
                        {relations.map((relation) => (
                            <RelationRow
                                key={relation.id}
                                relation={relation}
                                characterName={characterName}
                                showErrors={Boolean(error)}
                                onChange={(changes) =>
                                    field.handleChange(
                                        relations.map((entry) =>
                                            entry.id === relation.id
                                                ? { ...entry, ...changes }
                                                : entry,
                                        ),
                                    )
                                }
                                onRemove={() =>
                                    field.handleChange(
                                        relations.filter(
                                            ({ id }) => id !== relation.id,
                                        ),
                                    )
                                }
                            />
                        ))}
                        {derived.map((relation) => (
                            <ContentLabel
                                key={`${relation.character.slug}-${relation.related_role}`}
                                slug={relation.character.slug}
                                content_type="character"
                                className="px-3"
                            >
                                <span className="break-words text-muted-foreground text-xs">
                                    {relation.related_role} · редагується на
                                    сторінці цього персонажа
                                </span>
                            </ContentLabel>
                        ))}
                    </BlockSection>
                );
            }}
        />
    );
};

export default RelationsBlock;
