import type { FC } from 'react';

import { EyeOff } from 'lucide-react';

import ExternalTextLink from '@/components/external-text-link';
import {
    getDetailEntries,
    getDetailIcon,
    isDetailSpoiler,
} from '@/utils/constants/character';
import { Link } from '@/utils/navigation';

import { useContentLabel } from '../character-editor/hooks/use-content-label';
import type { CharacterDetailArgs, CharacterDetailValueArgs } from '../types';

type ContentProps = {
    content: NonNullable<CharacterDetailValueArgs['content']>;
};

const TitleLink: FC<ContentProps> = ({ content }) => {
    const { title, href } = useContentLabel(content.slug, content.content_type);

    return (
        <Link
            to={href}
            target="_blank"
            className="break-words text-muted-foreground hover:underline"
        >
            {title}
        </Link>
    );
};

/** Values are always shown to the reviewer, the icon marks a hidden one. */
const ValueSpoilerIcon: FC = () => (
    <span
        title="Під спойлером"
        data-value-spoiler
        className="ml-1.5 inline-flex align-middle text-muted-foreground"
    >
        <EyeOff aria-hidden className="size-3.5" />
        <span className="sr-only">Під спойлером</span>
    </span>
);

/** Values of the detail with their titles. */
const DetailValue: FC<{ detail?: CharacterDetailArgs | null }> = ({
    detail,
}) => {
    if (!detail) return null;

    const Icon = getDetailIcon(detail);
    const isSpoiler = isDetailSpoiler(detail);

    const values = getDetailEntries(detail).map((entry) => {
        const { value, content, url, spoiler } = entry;
        const key = `${value}-${content?.content_type}-${content?.slug}-${url}`;

        // A whole hidden detail is marked once, in the corner of the row
        const isValueSpoiler = Boolean(spoiler) && !isSpoiler;

        return (
            <span
                key={key}
                className="block whitespace-pre-wrap break-words text-sm"
            >
                {value}
                {content && (
                    <>
                        {' · '}
                        <TitleLink content={content} />
                    </>
                )}
                {url && (
                    <>
                        {' · '}
                        <ExternalTextLink
                            url={url}
                            className="font-normal text-muted-foreground"
                        />
                    </>
                )}
                {isValueSpoiler && <ValueSpoilerIcon />}
            </span>
        );
    });

    return (
        <div className="flex min-w-0 gap-2">
            <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="flex min-w-0 flex-col gap-1">{values}</div>
        </div>
    );
};

export default DetailValue;
