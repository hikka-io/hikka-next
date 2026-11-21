import { useMutation, useQueryClient } from '@tanstack/react-query';

import { notificationGroupSeenMutation } from '@hikka/api';

import { invalidateNotifications } from '@/utils/api/invalidate-content-state';

import type { NotificationGroup } from './types';

/**
 * Marks one group as seen. Unlike the per-notification endpoint, which also flips every
 * older notification, this leaves other groups untouched.
 */
export const useMarkGroupSeen = ({ reference, unseen }: NotificationGroup) => {
    const queryClient = useQueryClient();
    const { mutate } = useMutation({
        ...notificationGroupSeenMutation(),
        onSuccess: () => invalidateNotifications(queryClient),
    });

    return () => {
        if (unseen === 0) return;
        mutate({ path: { group_reference: reference } });
    };
};
