import type { FC } from 'react';

import type {
    ArticleCategoryEnum,
    ContentTypeEnum,
    FollowUserResponse,
    ReviewResponse,
} from '@hikka/api';

import AuthorMetaRow from '@/components/author-meta-row';
import ContentRefChip from '@/components/content-ref-chip';

import FeedItemMenu from './feed-item-menu';
import FeedTypeChip from './feed-type-chip';

type Reference = {
    contentType?: ContentTypeEnum;
    slug?: string;
    title?: string;
    typeLabel?: string;
    to?: string;
};

type Props = {
    author: FollowUserResponse;
    dataType: 'comment' | 'article' | 'collection';
    created: number;
    review?: ReviewResponse | null;
    category?: ArticleCategoryEnum | null;
    reference?: Reference;
    shareUrl: string;
};

const FeedItemHeader: FC<Props> = ({
    author,
    dataType,
    created,
    review,
    category,
    reference,
    shareUrl,
}) => {
    const hasReference = reference?.contentType && reference?.slug;

    return (
        <div className="relative flex min-w-0 flex-col gap-3 pr-9">
            <AuthorMetaRow username={author.username} created={created} />
            <div className="flex flex-col items-start gap-2 overflow-hidden sm:flex-row sm:items-center">
                <FeedTypeChip
                    dataType={dataType}
                    review={review}
                    category={category}
                />
                {hasReference && (
                    <ContentRefChip
                        contentType={reference.contentType}
                        slug={reference.slug}
                        title={reference.title}
                        typeLabel={reference.typeLabel}
                        to={reference.to}
                    />
                )}
            </div>
            <div className="absolute top-0 right-0">
                <FeedItemMenu author={author} shareUrl={shareUrl} />
            </div>
        </div>
    );
};

export default FeedItemHeader;
