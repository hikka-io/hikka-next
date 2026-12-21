import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const MAX_RECENT_ICONS = 7;

export interface RecentIconsState {
    /** Names of the icons, the last picked one is first. */
    names: string[];
}

export interface RecentIconsActions {
    addIcon: (name: string) => void;
}

export type RecentIconsStore = RecentIconsState & RecentIconsActions;

export const useRecentIconsStore = create<RecentIconsStore>()(
    persist(
        (set) => ({
            names: [],
            addIcon: (name) =>
                set((state) => {
                    const others = state.names.filter(
                        (recent) => recent !== name,
                    );

                    return {
                        names: [name, ...others].slice(0, MAX_RECENT_ICONS),
                    };
                }),
        }),
        {
            name: 'recent-icons', // localStorage key
            merge: (persistedState, currentState) => {
                const persisted = persistedState as Partial<RecentIconsState>;
                let names: string[] = [];

                if (Array.isArray(persisted?.names)) {
                    names = persisted.names.filter(
                        (name) => typeof name === 'string',
                    );
                }

                return {
                    ...currentState,
                    names: names.slice(0, MAX_RECENT_ICONS),
                };
            },
        },
    ),
);
