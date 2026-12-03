import type { FC } from 'react';

import { Trash2 } from 'lucide-react';

import { useFormContext } from '@/components/form/form-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/utils/cn';
import {
    FIRST_TITLE_PLACEHOLDERS,
    FIRST_TITLE_TYPES,
    type FirstTitleField,
} from '@/utils/constants/character';
import { CONTENT_TYPES } from '@/utils/constants/common';

import type { FirstTitleValue } from '../../edit-forms/utils/edit-param-utils';
import BlockSection from '../components/block-section';
import ContentLabel from '../components/content-label';
import { INLINE_FIELD } from '../components/inline-field';

type Props = {
    /** Fields which have a title, in the order they are shown. */
    fields: FirstTitleField[];
    onReplace: (field: FirstTitleField) => void;
};

const FirstAppearanceBlock: FC<Props> = ({ fields, onReplace }) => {
    const form = useFormContext() as any;

    if (fields.length === 0) return null;

    return (
        <BlockSection id="first" title="Перша поява">
            {fields.map((name) => (
                <form.Field
                    key={name}
                    name={name}
                    children={(field: any) => {
                        const title = field.state.value as FirstTitleValue;
                        const type = FIRST_TITLE_TYPES[name];
                        const typeTitle = CONTENT_TYPES[type].title_ua;

                        if (!title) return null;

                        return (
                            <div
                                data-editor-block={name}
                                className="flex items-center gap-2"
                            >
                                <ContentLabel
                                    slug={title.slug}
                                    content_type={type}
                                    className="min-w-0 flex-1"
                                >
                                    <span className="text-muted-foreground text-xs">
                                        {typeTitle}
                                    </span>
                                    <Input
                                        data-block-focus
                                        className={cn(INLINE_FIELD, '-mx-2')}
                                        placeholder={
                                            FIRST_TITLE_PLACEHOLDERS[name]
                                        }
                                        aria-label={`${typeTitle}: опис першої появи`}
                                        maxLength={255}
                                        value={title.appearance_note ?? ''}
                                        onChange={(e) =>
                                            field.handleChange({
                                                ...title,
                                                appearance_note: e.target.value,
                                            })
                                        }
                                        onKeyDown={(e) =>
                                            e.key === 'Enter' &&
                                            e.preventDefault()
                                        }
                                    />
                                </ContentLabel>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => onReplace(name)}
                                >
                                    Змінити
                                </Button>
                                <Button
                                    size="icon-sm"
                                    variant="ghost"
                                    aria-label={`Видалити: ${typeTitle}`}
                                    onClick={() => field.handleChange(null)}
                                >
                                    <Trash2 className="size-4" />
                                </Button>
                            </div>
                        );
                    }}
                />
            ))}
        </BlockSection>
    );
};

export default FirstAppearanceBlock;
