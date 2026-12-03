export type SecondaryTitleLanguage = 'title_ua' | 'title_en' | 'title_ja';

const SECONDARY_PRIORITY: SecondaryTitleLanguage[] = [
    'title_ja',
    'title_en',
    'title_ua',
];

/** Anime stores the original title as `title_ja`, manga and novels as `title_original`. */
const readTitle = (
    record: Record<string, unknown>,
    key: SecondaryTitleLanguage,
): string => {
    const value =
        key === 'title_ja'
            ? (record.title_ja ?? record.title_original)
            : record[key];
    return typeof value === 'string' ? value.trim() : '';
};

const sameTitle = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/**
 * The line shown under the main title. Starts from the preferred language and
 * falls back through the others when the content has no such title. Titles
 * that repeat the main one are skipped, so the line is hidden rather than
 * duplicated.
 */
export function getSecondaryTitle(
    item: Record<string, unknown> | object | null | undefined,
    mainTitle: string,
    language: SecondaryTitleLanguage = 'title_ja',
): string | null {
    if (!item) return null;
    const record = item as Record<string, unknown>;
    const main = mainTitle.trim();

    const keys = [
        language,
        ...SECONDARY_PRIORITY.filter((key) => key !== language),
    ];
    for (const key of keys) {
        const title = readTitle(record, key);
        if (title && !sameTitle(title, main)) return title;
    }
    return null;
}
