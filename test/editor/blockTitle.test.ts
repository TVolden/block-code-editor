import { describe, expect, it } from 'vitest';
import type { BlockDefinition } from '../../src/types';
import { blockTitle, embeddedTitle, outOfScopeTitle } from '../../src/utils/blockLayout';

const getDeck = (description?: string): BlockDefinition => ({
  id: 'GetDeck', name: 'GetDeck', blockType: 'query', returnType: 'Deck', category: 'c', color: '#000', params: [],
  ...(description === undefined ? {} : { description }),
});

describe('block tooltips', () => {
  it('show the name and the description', () => {
    expect(blockTitle(getDeck('A player\'s deck.'))).toBe('GetDeck: A player\'s deck.');
  });

  it('trim the description', () => {
    expect(blockTitle(getDeck('  A player\'s deck.\n'))).toBe('GetDeck: A player\'s deck.');
  });

  it('show only the name without a description, or with a blank one', () => {
    expect(blockTitle(getDeck())).toBe('GetDeck');
    expect(blockTitle(getDeck(''))).toBe('GetDeck');
    expect(blockTitle(getDeck('  \t\n'))).toBe('GetDeck');
  });

  it('show a query in a socket under the parameter it fills', () => {
    expect(embeddedTitle('From: Deck', getDeck('A player\'s deck.'))).toBe('From: Deck\nGetDeck: A player\'s deck.');
    expect(embeddedTitle('From: Deck', getDeck())).toBe('From: Deck\nGetDeck');
  });

  it('name the signal an out-of-scope signal value needs', () => {
    const card: BlockDefinition = {
      id: 'ActivatingCard.Card', name: 'Card', blockType: 'query', returnType: 'Card', category: '$ActivatingCard',
      color: '#000', params: [], description: 'The Card of the ActivatingCard signal being reacted to.',
    };
    expect(outOfScopeTitle(card))
      .toBe('Card: The Card of the ActivatingCard signal being reacted to.\nOnly available under ActivatingCard');
  });
});
