import { lazy, Suspense, useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { ArrowRight, X } from 'lucide-react';

import Block from '@/components/ui/block';
import BlockFooter from '@/components/ui/block-footer';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import { Header, HeaderTitle } from '@/components/ui/header';
import { Link } from '@/utils/navigation';

import CardStack from './card-stack';
import GallerySkeleton from './gallery-skeleton';
import { isRecapUnavailable, recapOptions } from './queries';
import RecapLink from './recap-link';
import { StitchBand, StitchedYear } from './stitches';
import { useCardNavigation } from './use-card-navigation';
import './card-gallery.css';

const CardGallery = lazy(() => import('./card-gallery'));

export default function ProfileBanner({
    username,
    owner,
    canPreview,
}: {
    username: string;
    owner: boolean;
    canPreview: boolean;
}) {
    const [open, setOpen] = useState(false);
    const [position, setPosition] = useState(0);
    const [canNavigate, setCanNavigate] = useState(false);
    const navigation = useCardNavigation((delta) =>
        setPosition((value) => value + delta),
    );
    // Opening the gallery is the only action here that needs the full story.
    const { data, error } = useQuery({
        ...recapOptions(username),
        enabled: open && canPreview,
    });
    if (data && data.private !== false)
        return owner ? (
            <RecapLink
                username={username}
                hiddenDigest
                className="md:max-lg:order-2"
            />
        ) : null;
    return (
        <Block
            variant="card"
            id="profile-recap"
            className="lg:col-start-2 lg:row-start-1"
        >
            <Header>
                <HeaderTitle>
                    {owner ? 'Твої підсумки' : 'Підсумки року'}
                </HeaderTitle>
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
                    open={open && canPreview}
                    onOpenChange={(next) => {
                        if (next) setPosition(0);
                        setOpen(next);
                    }}
                >
                    <CardStack
                        story={
                            canPreview ? undefined : `/recap/2026/${username}`
                        }
                    />
                    <DialogContent
                        {...(canNavigate && navigation)}
                        showCloseButton={false}
                        overlayClassName="bg-black/80 supports-backdrop-filter:backdrop-blur-md"
                        className="dark pointer-events-none top-1/2 max-h-[calc(100dvh-1rem)] w-full max-w-5xl -translate-y-1/2 gap-0 bg-transparent p-0 text-foreground ring-0 md:max-w-5xl"
                    >
                        <DialogTitle className="sr-only">
                            Картки підсумків 2026
                        </DialogTitle>
                        <DialogDescription className="sr-only">
                            Рік на Hikka у профілі @{username}
                        </DialogDescription>
                        <DialogClose
                            render={
                                <Button
                                    className="pointer-events-auto absolute top-0 right-4 z-10"
                                    size="icon-md"
                                    variant="outline"
                                />
                            }
                            aria-label="Закрити"
                        >
                            <X aria-hidden />
                        </DialogClose>
                        <Suspense fallback={<GallerySkeleton />}>
                            <CardGallery
                                position={position}
                                select={setPosition}
                                onNavigationChange={setCanNavigate}
                                username={username}
                                owner={owner}
                                digest={data}
                                error={isRecapUnavailable(error, !!data)}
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
