import type { FC } from 'react';

import { useFormContext } from '@/components/form/form-context';

import {
    isLinkUrl,
    type LinkValue,
    normalizeUrl,
} from '../../edit-forms/params/edit-param-utils';
import BlockSection from '../components/block-section';
import LinkRow from '../components/link-row';

const validate = (links: LinkValue[] = []) => {
    // Links that were added but never filled in are skipped
    const filled = links.filter(({ text, url }) => text.trim() || url.trim());
    const urls = filled.map(({ url }) => normalizeUrl(url));

    if (filled.some(({ text }) => text.trim() === '')) {
        return 'Кожне посилання повинне мати назву';
    }

    if (!filled.every(({ url }) => isLinkUrl(url))) {
        return 'Адреса повинна починатися з http:// або https:// і бути коротшою за 2048 символів';
    }

    if (new Set(urls).size !== urls.length) {
        return 'Посилання не можуть повторюватися';
    }
};

const LinksBlock: FC = () => {
    const form = useFormContext() as any;

    return (
        <form.Field
            name="external"
            validators={{
                onSubmit: ({ value }: { value?: LinkValue[] }) =>
                    validate(value),
            }}
            children={(field: any) => {
                const links = (field.state.value as LinkValue[]) ?? [];
                const error = field.state.meta.errors[0];

                if (links.length === 0) return null;

                return (
                    <BlockSection id="external" title="Примітки" error={error}>
                        {links.map((link) => (
                            <LinkRow
                                key={link.id}
                                link={link}
                                showErrors={Boolean(error)}
                                onChange={(changes) =>
                                    field.handleChange(
                                        links.map((entry) =>
                                            entry.id === link.id
                                                ? { ...entry, ...changes }
                                                : entry,
                                        ),
                                    )
                                }
                                onRemove={() =>
                                    field.handleChange(
                                        links.filter(
                                            ({ id }) => id !== link.id,
                                        ),
                                    )
                                }
                            />
                        ))}
                    </BlockSection>
                );
            }}
        />
    );
};

export default LinksBlock;
