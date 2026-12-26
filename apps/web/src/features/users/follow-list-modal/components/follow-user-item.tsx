import type { FC } from 'react';

import type { FollowUserResponse } from '@hikka/api';

import { FollowButton } from '@/components/action-buttons';
import {
    HorizontalCard,
    HorizontalCardContainer,
    HorizontalCardTitle,
} from '@/components/horizontal-card';
import { MDViewer } from '@/components/markdown';
import UserAvatarLink from '@/components/user-avatar-link';

type Props = {
    user: FollowUserResponse;
};

const FollowUserItem: FC<Props> = ({ user }) => {
    return (
        <HorizontalCard>
            <UserAvatarLink user={user} size="lg" />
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
