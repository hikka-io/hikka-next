import type { FC } from 'react';

import type { Value } from 'platejs';

import { useFormContext } from '@/components/form/form-context';
import { ArticlePlateEditor } from '@/components/plate/editor/plate-editor';

import BlockSection from '../components/block-section';

type Props = {
    onRemove: () => void;
};

const DescriptionBlock: FC<Props> = ({ onRemove }) => {
    const form = useFormContext() as any;

    return (
        <BlockSection id="article" title="Опис" onRemove={onRemove}>
            <form.Field
                name="article"
                children={(field: any) => {
                    const value = field.state.value as Value;

                    return (
                        <ArticlePlateEditor
                            value={value.length > 0 ? value : undefined}
                            onValueChange={field.handleChange}
                            className="min-h-44"
                            placeholder="Введіть опис персонажа"
                            modalTitle="Опис"
                            modalButtonTitle="Додати опис"
                            modalEditButtonTitle="Редагувати опис"
                        />
                    );
                }}
            />
        </BlockSection>
    );
};

export default DescriptionBlock;
