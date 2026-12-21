import type { FC } from 'react';

import { useFormContext } from '@/components/form/form-context';
import { Input } from '@/components/ui/input';
import { cn } from '@/utils/cn';

import { INLINE_FIELD } from '../components/inline-field';

const NAMES = [
    {
        slug: 'name_ua',
        placeholder: 'Імʼя українською',
        className: 'h-12 font-bold font-display text-2xl',
    },
    { slug: 'name_en', placeholder: 'Імʼя англійською' },
    {
        slug: 'name_ja',
        placeholder: 'Імʼя японською',
        className: 'text-muted-foreground',
    },
];

const NamesBlock: FC = () => {
    const form = useFormContext() as any;

    return (
        <div data-editor-block="names" className="-mx-2 flex flex-col">
            {NAMES.map(({ slug, placeholder, className }) => (
                <form.Field
                    key={slug}
                    name={slug}
                    children={(field: any) => (
                        <Input
                            className={cn(INLINE_FIELD, className)}
                            placeholder={placeholder}
                            aria-label={placeholder}
                            maxLength={255}
                            value={(field.state.value as string | null) ?? ''}
                            onChange={(e) => field.handleChange(e.target.value)}
                            onKeyDown={(e) =>
                                e.key === 'Enter' && e.preventDefault()
                            }
                        />
                    )}
                />
            ))}
        </div>
    );
};

export default NamesBlock;
