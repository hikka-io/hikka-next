import { Images, Link2, MessageCircle, Share2 } from 'lucide-react';

import {
    COMMENT_FORMS,
    formatCompactNumber,
    formatNumber,
    getDeclensionWord,
} from '@hikka/core';

import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLinkItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { copyRecapLink, RecapVisibility } from './share-controls';
import { useChapterLinks } from './use-progress';

type Props = {
    username: string;
    owner: boolean;
    hiddenDigest: boolean;
    comments?: number;
};

export default function CoverActions({
    username,
    owner,
    hiddenDigest,
    comments,
}: Props) {
    const { openChapter, onOpenChange, finalFocus } = useChapterLinks();
    const collapsible =
        owner && comments !== undefined ? 'hero-label' : undefined;
    const commentLabel = comments
        ? getDeclensionWord(comments, COMMENT_FORMS)
        : 'Обговорити';
    const discussion = comments !== undefined && (
        <Button
            variant={owner ? 'outline' : 'default'}
            render={<a href="#discussion" />}
            onClick={(event) => openChapter(event, 'discussion')}
            aria-label={
                comments
                    ? `${formatNumber(comments)} ${commentLabel}`
                    : commentLabel
            }
        >
            <MessageCircle aria-hidden />
            {comments > 0 && (
                <span className="tabular-nums">
                    {formatCompactNumber(comments)}
                </span>
            )}
            <span className={collapsible}>{commentLabel}</span>
        </Button>
    );
    return (
        <div className="hero-actions">
            {owner ? (
                <RecapVisibility
                    username={username}
                    hiddenDigest={hiddenDigest}
                    cover
                />
            ) : (
                discussion
            )}
            {hiddenDigest ? (
                <Button
                    variant="outline"
                    render={<a href="#share" />}
                    onClick={(event) => openChapter(event, 'share')}
                    aria-label="Картки для поширення"
                >
                    <Images aria-hidden />
                    <span className={collapsible}>Картки</span>
                </Button>
            ) : (
                <DropdownMenu modal={false} onOpenChange={onOpenChange}>
                    <DropdownMenuTrigger
                        aria-label="Поділитися"
                        render={
                            <Button
                                variant={
                                    owner || !discussion ? 'default' : 'outline'
                                }
                            />
                        }
                    >
                        <Share2 aria-hidden />
                        <span className={collapsible}>Поділитися</span>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                        className="dark w-56"
                        side="top"
                        sideOffset={8}
                        align="end"
                        finalFocus={finalFocus}
                    >
                        <DropdownMenuItem
                            onClick={copyRecapLink}
                            className="min-h-10"
                        >
                            <Link2 aria-hidden />
                            Копіювати посилання
                        </DropdownMenuItem>
                        <DropdownMenuLinkItem
                            href="#share"
                            closeOnClick
                            className="min-h-10"
                            onClick={(event) => openChapter(event, 'share')}
                        >
                            <Images aria-hidden />
                            Перейти до карток
                        </DropdownMenuLinkItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            )}
            {owner && discussion}
            <span className="cue" aria-hidden />
        </div>
    );
}
