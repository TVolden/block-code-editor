import { describe, expect, it } from 'vitest';
import type { BlockDefinition } from '../../src/types';
import { isSingleInstance } from '../../src/utils/startBlocks';

const block = (blockType: BlockDefinition['blockType'], params: BlockDefinition['params'] = []): BlockDefinition => ({
  id: 'B', name: 'B', blockType, category: 'c', color: '#000', params,
});

describe('start blocks', () => {
  it('without parameters allow one instance', () => {
    expect(isSingleInstance(block('start'))).toBe(true);
  });

  it('with parameters allow any number, one per value', () => {
    expect(isSingleInstance(block('start', [{ name: 'Action', type: 'string', optional: true }]))).toBe(false);
  });

  it('are the only blocks limited', () => {
    expect(isSingleInstance(block('command'))).toBe(false);
    expect(isSingleInstance(block('query'))).toBe(false);
  });
});
