import type { ReactNode } from 'react';

import type {
    NotificationGroup as CoreNotificationGroup,
    NotificationItem,
} from '@hikka/core';

export type Notification = NotificationItem & {
    typeIcon: ReactNode;
};

export type NotificationGroup = CoreNotificationGroup<Notification>;
