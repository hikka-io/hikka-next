/**
 * Width of the poster cards in the rows of the character page on mobile.
 *
 * A row of cards scrolls when the cards don't fit, then each card has its
 * minimum width (7rem). A row with fewer cards fits and its cards are
 * stretched. Below 33rem four cards don't fit, so all rows get the width
 * that the full rows have. From 33rem all rows fit four cards and already
 * have the same width.
 */
export const MOBILE_CARD_WIDTH = 'max-[33rem]:[--grid-max:7rem]';
