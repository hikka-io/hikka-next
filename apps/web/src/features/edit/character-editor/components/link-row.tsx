import type { FC } from 'react';

import { Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import {
    isLinkUrl,
    type LinkValue,
} from '../../edit-forms/params/edit-param-utils';

type Props = {
    link: LinkValue;
    showErrors: boolean;
    onChange: (changes: Partial<LinkValue>) => void;
    onRemove: () => void;
};

const LinkRow: FC<Props> = ({ link, showErrors, onChange, onRemove }) => (
    <div
        data-editor-block={`link-${link.id}`}
        className="flex items-start gap-2"
    >
        <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-[2fr_3fr]">
            <Input
                placeholder="Назва посилання"
                aria-label="Назва посилання"
                aria-invalid={showErrors && link.text.trim() === ''}
                maxLength={255}
                value={link.text}
                onChange={(e) => onChange({ text: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            />
            <Input
                type="url"
                placeholder="https://"
                aria-label="Адреса посилання"
                aria-invalid={showErrors && !isLinkUrl(link.url)}
                value={link.url}
                onChange={(e) => onChange({ url: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            />
        </div>
        <Button
            size="icon-md"
            variant="ghost"
            title="Видалити"
            aria-label={`Видалити посилання: ${link.text || 'нове'}`}
            onClick={onRemove}
        >
            <Trash2 className="size-4" />
        </Button>
    </div>
);

export default LinkRow;
