import type { FC } from 'react';

import type { FollowUserResponse } from '@hikka/api';

import { FollowButton } from '@/components/action-buttons';
import AuthorAvatar from '@/components/author-avatar';
import {
    HorizontalCard,
    HorizontalCardContainer,
    HorizontalCardTitle,
} from '@/components/horizontal-card';
import { MDViewer } from '@/components/markdown';

type Props = {
    user: FollowUserResponse;
};

const FollowUserItem: FC<Props> = ({ user }) => {
    return (
        <HorizontalCard>
            <AuthorAvatar user={user} />
            <HorizontalCardContainer>
                <HorizontalCardTitle href={`/u/${user.username}`}>
                    {user.username}
                </HorizontalCardTitle>
                <MDViewer
                    className="prose-inline line-clamp-1 text-muted-foreground text-xs!"
                    preview
                >
                    {user.description}
                </MDViewer>
            </HorizontalCardContainer>
            <FollowButton size="md" user={user} />
        </HorizontalCard>
    );
};

export default FollowUserItem;
