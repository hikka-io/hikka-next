import type { FC } from 'react';

import ListParam from '../../edit-forms/components/params/list-param';
import BlockSection from '../components/block-section';

type Props = {
    slug: string;
    title: string;
    placeholder: string;
    onRemove: () => void;
};

const ListBlock: FC<Props> = ({ slug, title, placeholder, onRemove }) => (
    <BlockSection id={slug} title={title} onRemove={onRemove}>
        <ListParam
            mode="edit"
            param={{ slug, title: 'Додати імʼя', placeholder, type: 'list' }}
        />
    </BlockSection>
);

export default ListBlock;
