import type { FC } from 'react';

import MDViewer from '@/components/markdown/viewer/md-viewer';
import SpoilerText from '@/features/entities/characters/spoiler-text';
import {
    FIRST_TITLE_TYPES,
    type FirstTitleField,
} from '@/utils/constants/character';

import ContentLabel from '../character-editor/components/content-label';
import type { FirstTitleValue } from '../edit-forms/utils/edit-param-utils';

type Props = {
    field: string;
    value: unknown;
};

const SPOILER_FIELDS = ['spoiler_names'];

const formatValue = (value: unknown): string =>
    Array.isArray(value) ? value.join(', ') : String(value);

const DiffValue: FC<Props> = ({ field, value }) => {
    const isEmpty =
        value === null ||
        value === undefined ||
        value === '' ||
        (Array.isArray(value) && value.length === 0);

    if (isEmpty) {
        return <p className="text-muted-foreground text-sm">Не вказано</p>;
    }

    if (field in FIRST_TITLE_TYPES) {
        const title = value as FirstTitleValue;

        return (
            <ContentLabel
                slug={title.slug}
                content_type={FIRST_TITLE_TYPES[field as FirstTitleField]}
            >
                {title.appearance_note && (
                    <span className="break-words text-muted-foreground text-xs">
                        {title.appearance_note}
                    </span>
                )}
            </ContentLabel>
        );
    }

    if (field === 'description_ua') {
        return <MDViewer>{value as string}</MDViewer>;
    }

    if (SPOILER_FIELDS.includes(field)) {
        return <SpoilerText>{formatValue(value)}</SpoilerText>;
    }

    return (
        <p className="whitespace-pre-wrap break-words text-sm">
            {formatValue(value)}
        </p>
    );
};

export default DiffValue;
