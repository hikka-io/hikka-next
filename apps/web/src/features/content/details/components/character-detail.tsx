import { type FC, Fragment } from 'react';

import type { CharacterInfoDetailResponse } from '@hikka/api';

import ExternalTextLink from '@/components/external-text-link';
import { Label } from '@/components/ui/label';
import SpoilerText from '@/features/entities/characters/spoiler-text';
import {
    getDetailEntries,
    getDetailIcon,
    isDetailSpoiler,
} from '@/utils/constants/character';
import { Link } from '@/utils/navigation';

import DetailItem from './detail-item';

type Props = {
    detail: CharacterInfoDetailResponse;
};

const CharacterDetail: FC<Props> = ({ detail }) => {
    const Icon = getDetailIcon(detail);
    const icon = <Icon className="size-4 shrink-0" />;
    const isSpoiler = isDetailSpoiler(detail);
    const entries = getDetailEntries(detail);

    if (entries.length === 1 && !detail.content && !detail.url) {
        return (
            <DetailItem icon={icon} title={detail.key}>
                {isSpoiler ? (
                    <SpoilerText>{detail.value}</SpoilerText>
                ) : (
                    <p className="min-w-0 cursor-text select-auto break-words font-medium text-sm leading-tight">
                        {detail.value}
                    </p>
                )}
            </DetailItem>
        );
    }

    const values = entries.map(({ value, content, url, spoiler }) => {
        const key = `${value}-${content?.content_type}-${content?.slug}-${url}`;
        const line = (
            <span className="block cursor-text select-auto break-words font-medium text-sm">
                {value}
                {content && (
                    <>
                        {' · '}
                        <Link
                            to={`/${content.content_type}/${content.slug}`}
                            className="font-normal text-muted-foreground hover:underline"
                        >
                            {content.title_ua ||
                                content.title_en ||
                                content.title_original}
                        </Link>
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
            </span>
        );

        // A value may be hidden alone, for example an age after a time skip
        if (spoiler && !isSpoiler) {
            return <SpoilerText key={key}>{line}</SpoilerText>;
        }

        return <Fragment key={key}>{line}</Fragment>;
    });

    return (
        <div className="flex flex-col gap-2" data-detail-list>
            <div className="flex items-center gap-3 text-muted-foreground">
                {icon}
                <Label className="line-clamp-2 flex-1">{detail.key}</Label>
            </div>
            <div className="flex min-w-0 flex-col gap-1 pl-7">
                {isSpoiler ? <SpoilerText>{values}</SpoilerText> : values}
            </div>
        </div>
    );
};

export default CharacterDetail;
