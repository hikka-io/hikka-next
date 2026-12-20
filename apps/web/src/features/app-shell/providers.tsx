import type { FC, PropsWithChildren } from 'react';

import { useMatches } from '@tanstack/react-router';

import { applyDefaultLocale } from '@hikka/core';

import { TooltipProvider } from '@/components/ui/tooltip';
import { EffectsManager } from '@/features/effects';
import ThemeProvider from '@/services/theme-provider';

import UIStylesSyncer from './ui-styles-syncer';
import VisualViewportSyncer from './visual-viewport-syncer';

applyDefaultLocale();

type Props = PropsWithChildren & {
    serverTheme?: 'light' | 'dark' | 'system' | null;
};

const Providers: FC<Props> = ({ children, serverTheme }) => {
    const forcedTheme = useMatches({
        select: (matches) => matches.at(-1)?.staticData.forcedTheme,
    });
    return (
        <ThemeProvider
            forcedTheme={forcedTheme}
            attribute="class"
            defaultTheme={serverTheme ?? 'dark'}
            enableSystem
            disableTransitionOnChange
        >
            <TooltipProvider delay={0}>
                <UIStylesSyncer />
                <VisualViewportSyncer />
                <EffectsManager />
                {children}
            </TooltipProvider>
        </ThemeProvider>
    );
};

export default Providers;
