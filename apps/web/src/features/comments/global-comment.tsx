import type { FC } from 'react';

import { ArrowBigUp } from 'lucide-react';

import type { CommentResponse } from '@hikka/api';
import { CONTENT_TYPES, contentPath, recapReference } from '@hikka/core';

import {
    HorizontalCard,
    HorizontalCardContainer,
    HorizontalCardDescription,
    HorizontalCardTitle,
} from '@/components/horizontal-card';
import { MDViewer } from '@/components/markdown';
import RelativeTime from '@/components/relative-time';
import { Badge } from '@/components/ui/badge';
import { StatItem } from '@/components/ui/stat-item';
import UserAvatarLink from '@/components/user-avatar-link';
import { Link } from '@/utils/navigation';

type Props = {
    comment: CommentResponse;
    href: string;
};

const GlobalComment: FC<Props> = ({ comment, href }) => {
    // `preview` is an opaque record on CommentResponse; narrow it.
    const contentType = comment.content_type;
    const preview = comment.preview as { slug?: string; title?: string };
    const recap = recapReference(preview);

    return (
        <div className="flex size-full flex-col items-start gap-4">
            <HorizontalCard className="w-full gap-3">
                <UserAvatarLink story user={comment.author} />
                <HorizontalCardContainer className="gap-1">
                    <HorizontalCardTitle href={`/u/${comment.author.username}`}>
                        {comment.author.username}
                    </HorizontalCardTitle>
                    <HorizontalCardDescription>
                        <RelativeTime value={comment.created} />
                    </HorizontalCardDescription>
                </HorizontalCardContainer>
                {comment.vote_score > 0 && (
                    <div className="flex flex-1 justify-end self-start">
                        <StatItem size="sm" className="text-success-foreground">
                            <ArrowBigUp className="size-5! fill-success-foreground" />
                            {comment.vote_score}
                        </StatItem>
                    </div>
                )}
            </HorizontalCard>

            <Link to={href} className="w-full flex-1 hover:underline">
                <MDViewer
                    className="wrap-break-word line-clamp-2 text-sm"
                    preview
                    spoilerVariant="box"
                >
                    {comment.text}
                </MDViewer>
            </Link>
            <div className="flex w-full items-center gap-2">
                <Badge variant="secondary" className="shrink-0">
                    {recap?.typeLabel ?? CONTENT_TYPES[contentType].title_ua}
                </Badge>
                <Link
                    to={
                        recap?.to ??
                        contentPath(contentType, preview.slug ?? '')
                    }
                    className="flex items-center gap-1 text-primary-foreground hover:underline"
                >
                    <small className="line-clamp-1">
                        {contentType === 'edit'
                            ? `#${preview.slug}`
                            : (recap?.title ?? preview.title)}
                    </small>
                </Link>
            </div>
        </div>
    );
};

export default GlobalComment;
