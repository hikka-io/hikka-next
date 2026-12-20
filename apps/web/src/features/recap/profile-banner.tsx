import { lazy, Suspense, useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';

import Block from '@/components/ui/block';
import BlockFooter from '@/components/ui/block-footer';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import { Header, HeaderTitle } from '@/components/ui/header';
import { Link } from '@/utils/navigation';

import CardStack from './card-stack';
import { recapOptions } from './queries';
import RecapLink from './recap-link';
import { StitchBand, StitchedYear } from './stitches';
import { useCardNavigation } from './use-card-navigation';

const CardGallery = lazy(() => import('./card-gallery'));

export default function ProfileBanner({
    username,
    owner,
}: {
    username: string;
    owner: boolean;
}) {
    const [open, setOpen] = useState(false);
    const [position, setPosition] = useState(0);
    const navigation = useCardNavigation((delta) =>
        setPosition((value) => value + delta),
    );
    // Opening the gallery is the only action here that needs the full story.
    const { data, isError } = useQuery({
        ...recapOptions(username),
        enabled: open,
    });
    if (data && data.private !== false)
        return owner ? (
            <RecapLink
                username={username}
                hiddenDigest
                className="order-2 lg:order-0"
            />
        ) : null;
    return (
        <Block
            variant="card"
            id="profile-recap"
            className="order-2 lg:order-0 lg:col-start-2 lg:row-start-1"
        >
            <Header>
                <HeaderTitle>Підсумки року</HeaderTitle>
            </Header>
            <div className="@container relative flex min-h-31 flex-1 items-center justify-between gap-2 md:max-lg:flex-col-reverse md:max-lg:justify-center md:max-lg:gap-5">
                <StitchBand className="absolute top-1/2 -right-4 -z-10 w-3/5 -translate-y-1/2 opacity-50 md:max-lg:top-2/5 md:max-lg:right-0 md:max-lg:w-full" />
                <div className="flex min-w-0 flex-1 flex-col items-start gap-3 md:max-lg:w-full md:max-lg:flex-none md:max-lg:flex-row md:max-lg:items-center md:max-lg:justify-center md:max-lg:gap-6">
                    <StitchedYear className="w-full max-w-28" />
                    <span className="text-muted-foreground text-sm">
                        Рік на Hikka
                    </span>
                </div>
                <Dialog
                    open={open}
                    onOpenChange={(next) => {
                        if (next) setPosition(0);
                        setOpen(next);
                    }}
                >
                    <CardStack />
                    <DialogContent
                        {...navigation}
                        className="top-1/2 max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-3xl -translate-y-1/2 gap-0 overflow-hidden rounded-xl p-0 md:max-w-3xl"
                    >
                        <DialogTitle className="sr-only">
                            Картки підсумків 2026
                        </DialogTitle>
                        <DialogDescription className="sr-only">
                            Рік на Hikka у профілі @{username}
                        </DialogDescription>
                        <Suspense
                            fallback={
                                <div
                                    role="status"
                                    className="flex h-[70dvh] items-center justify-center text-muted-foreground"
                                >
                                    Завантаження карток…
                                </div>
                            }
                        >
                            <CardGallery
                                position={position}
                                select={setPosition}
                                username={username}
                                owner={owner}
                                digest={data}
                                error={isError}
                            />
                        </Suspense>
                    </DialogContent>
                </Dialog>
            </div>
            <BlockFooter className="mt-auto overflow-hidden p-0">
                <Link
                    to={`/recap/2026/${username}`}
                    className="group flex min-h-11 w-full items-center justify-between gap-2 px-4 py-3 font-medium text-primary-foreground text-sm transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                >
                    <span>
                        Переглянути підсумки{' '}
                        <span className="sr-only">2026</span>
                    </span>
                    <ArrowRight
                        aria-hidden
                        className="size-4 shrink-0 transition-transform motion-safe:group-hover:translate-x-0.5"
                    />
                </Link>
            </BlockFooter>
        </Block>
    );
}
