import { hasFeaturedComment } from './format';
import type { Recap } from './types';

export const cardNames = {
    summary: 'Підсумок',
    persona: 'Тип року',
    year: 'Полотно',
    comment: 'Коментар року',
    scores: 'Оцінки',
};
export type Card = keyof typeof cardNames;
export const cardMint = '#65efbe';

export function recapCards(data: Recap) {
    const cards: Card[] = ['summary'];
    if (data.persona?.traits.length) cards.push('persona');
    if (data.activity?.days) cards.push('year');
    if (hasFeaturedComment(data.community)) cards.push('comment');
    if (data.scores?.compared) cards.push('scores');
    return cards;
}
