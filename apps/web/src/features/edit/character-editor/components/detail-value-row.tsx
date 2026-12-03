import { type FC, useState } from 'react';

import {
    Clapperboard,
    ExternalLink,
    Eye,
    EyeOff,
    Link2,
    Trash2,
    Unlink,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/utils/cn';
import { getUrlHost } from '@/utils/url';

import type { DetailEntry } from '../../edit-forms/params/edit-param-utils';
import {
    type LabelContentType,
    useContentLabel,
} from '../hooks/use-content-label';
import { INLINE_FIELD } from './inline-field';
import LinkModal from './link-modal';
import SuggestInput from './suggest-input';

type Props = {
    entry: DetailEntry;
    /** Name of the value, used by screen readers. */
    label: string;
    placeholder?: string;
    suggestions?: string[];
    isInvalid?: boolean;
    autoFocusTarget?: boolean;
    /** Only extra values can be hidden one by one. */
    canBeSpoiler?: boolean;
    /** The whole detail is hidden, so is every value. */
    isDetailSpoiler?: boolean;
    onChange: (changes: Partial<DetailEntry>) => void;
    onPickTitle: () => void;
    /** The only value can't be removed. */
    onRemove?: () => void;
};

type SpoilerButtonProps = {
    label: string;
    spoiler: boolean;
    isDetailSpoiler: boolean;
    onChange: (spoiler: boolean) => void;
};

/** Hides one value, for example an age after a time skip. */
const SpoilerButton: FC<SpoilerButtonProps> = ({
    label,
    spoiler,
    isDetailSpoiler,
    onChange,
}) => {
    let Icon = Eye;
    let title = 'Значення не спойлер';

    if (spoiler) {
        Icon = EyeOff;
        title = 'Значення під спойлером';
    }

    if (isDetailSpoiler) {
        Icon = EyeOff;
        title = 'Усе поле під спойлером';
    }

    let variant: 'secondary' | 'ghost' = 'ghost';

    if (spoiler && !isDetailSpoiler) {
        variant = 'secondary';
    }

    return (
        <Button
            size="icon-sm"
            variant={variant}
            title={title}
            className="shrink-0 text-muted-foreground"
            aria-label={`Спойлер: ${label}`}
            aria-pressed={spoiler || isDetailSpoiler}
            disabled={isDetailSpoiler}
            onClick={() => onChange(!spoiler)}
        >
            <Icon className="size-4" />
        </Button>
    );
};

const TitleName: FC<{ slug: string; content_type: LabelContentType }> = ({
    slug,
    content_type,
}) => {
    const { title } = useContentLabel(slug, content_type);

    return <span className="truncate">{title}</span>;
};

/** One value of the detail and its link: to the title or to another site. */
const DetailValueRow: FC<Props> = ({
    entry,
    label,
    placeholder = 'Значення',
    suggestions,
    isInvalid,
    autoFocusTarget,
    canBeSpoiler,
    isDetailSpoiler,
    onChange,
    onPickTitle,
    onRemove,
}) => {
    const [linkOpen, setLinkOpen] = useState(false);

    const hasLink = Boolean(entry.content || entry.url);
    const LinkIcon = entry.content ? Link2 : ExternalLink;

    const openLink = () => setLinkOpen(true);

    return (
        <div
            data-detail-value
            data-editor-block={`value-${entry.id}`}
            className="flex min-w-0 flex-wrap items-center gap-1"
        >
            <div className="min-w-32 flex-1">
                <SuggestInput
                    className={cn(INLINE_FIELD, 'font-medium')}
                    placeholder={placeholder}
                    aria-label={label}
                    aria-invalid={isInvalid}
                    maxLength={255}
                    data-block-focus={autoFocusTarget ? true : undefined}
                    value={entry.value}
                    suggestions={suggestions}
                    onChange={(value) => onChange({ value })}
                />
            </div>
            <div className="flex min-w-0 max-w-full items-center">
                {hasLink ? (
                    <>
                        <Button
                            size="sm"
                            variant="outline"
                            className="min-w-0 max-w-48 shrink font-normal"
                            aria-label={`Змінити посилання: ${label}`}
                            onClick={entry.content ? onPickTitle : openLink}
                        >
                            <LinkIcon className="size-4 shrink-0 text-muted-foreground" />
                            {entry.content ? (
                                <TitleName
                                    slug={entry.content.slug}
                                    content_type={entry.content.content_type}
                                />
                            ) : (
                                <span className="truncate">
                                    {getUrlHost(entry.url ?? '')}
                                </span>
                            )}
                        </Button>
                        <Button
                            size="icon-sm"
                            variant="ghost"
                            title="Прибрати посилання"
                            className="shrink-0 text-muted-foreground"
                            aria-label={`Прибрати посилання: ${label}`}
                            onClick={() =>
                                onChange({ content: null, url: null })
                            }
                        >
                            <Unlink className="size-4" />
                        </Button>
                    </>
                ) : (
                    // Not modal, otherwise it conflicts with the opened windows
                    <DropdownMenu modal={false}>
                        <DropdownMenuTrigger
                            render={
                                <Button
                                    size="icon-sm"
                                    variant="ghost"
                                    title="Додати посилання"
                                    className="text-muted-foreground"
                                    aria-label={`Додати посилання: ${label}`}
                                />
                            }
                        >
                            <Link2 className="size-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52">
                            <DropdownMenuItem onClick={onPickTitle}>
                                <Clapperboard className="size-4" />
                                Знайти на Hikka
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={openLink}>
                                <ExternalLink className="size-4" />
                                Додати зовнішнє посилання
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}
                {canBeSpoiler && (
                    <SpoilerButton
                        label={label}
                        spoiler={Boolean(entry.spoiler)}
                        isDetailSpoiler={Boolean(isDetailSpoiler)}
                        onChange={(spoiler) => onChange({ spoiler })}
                    />
                )}
                {onRemove && (
                    <Button
                        size="icon-sm"
                        variant="ghost"
                        title="Видалити значення"
                        className="shrink-0 text-muted-foreground"
                        aria-label={`Видалити значення: ${label}`}
                        onClick={onRemove}
                    >
                        <Trash2 className="size-4" />
                    </Button>
                )}
            </div>
            <LinkModal
                open={linkOpen}
                url={entry.url ?? ''}
                onSave={(url) => onChange({ url, content: null })}
                onClose={() => setLinkOpen(false)}
            />
        </div>
    );
};

export default DetailValueRow;
