import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { BlockDefinition, PlacedBlock } from '../../src/types';
import type { CanvasState, Command } from '../../src/commands/types';
import { loadInlinePackage, unloadPackage } from '../../src/blockRegistry';
import { applyCommand } from '../../src/commands/apply';
import { invertCommand } from '../../src/commands/invert';
import { closeMouth } from '../../src/commands/build';
import {
  BLOCK_H, CHIP_H, MOUTH_DIVIDER_H, MOUTH_FOOTER_CHIPS_H, MOUTH_FOOTER_H, MOUTH_MIN_H,
  getBlockHeight, getBlockWidth, getMouthChips, getMouthCloseButton, getMouthDropTargets, getMouthPositions, mouthKey,
  optionalMouthsHoldingChains, withOpenedMouths,
} from '../../src/utils/blockLayout';
import { block, comparable } from '../commands/helpers';

// If(Condition, Then, Else?) as cardcq/logic has it; Write is a plain command for the chains.
const ifDef: BlockDefinition = {
  id: 'If', name: 'If', blockType: 'command', category: 'c', color: '#000',
  params: [
    { name: 'Condition', type: 'boolean' },
    { name: 'Then', type: 'command' },
    { name: 'Else', type: 'command', optional: true },
  ],
};
// Both mouths optional, so the first can be a chip while the second is open.
const perhapsDef: BlockDefinition = {
  id: 'Perhaps', name: 'Perhaps', blockType: 'command', category: 'c', color: '#000',
  params: [
    { name: 'First', type: 'command', optional: true },
    { name: 'Second', type: 'command', optional: true },
  ],
};
const writeDef: BlockDefinition = { id: 'Write', name: 'Write', blockType: 'command', category: 'c', color: '#000', params: [] };
const PACKAGE = 'optional-mouths-test';

beforeAll(() => {
  loadInlinePackage({ id: PACKAGE, name: PACKAGE, description: '', url: '', builtIn: true }, [ifDef, perhapsDef, writeDef]);
});
afterAll(() => unloadPackage(PACKAGE));

const emptySlot = () => ({ textValue: null, queryBlockId: null, commandBlockId: null });

/** An If at (0, 0); `elseHead` is the first block of its Else chain, if any. */
function ifBlock(elseHead: string | null = null): PlacedBlock {
  return block('if', {
    definitionId: 'If',
    paramSlots: [emptySlot(), emptySlot(), { ...emptySlot(), commandBlockId: elseHead }],
  });
}

const write = (id: string, fields: Partial<PlacedBlock> = {}): PlacedBlock => block(id, { definitionId: 'Write', ...fields });

const blocksOf = (...blocks: PlacedBlock[]) => new Map(blocks.map(b => [b.instanceId, b]));

describe('an optional mouth that holds nothing', () => {
  it('is a chip on the bottom bar, not a mouth: the block is shorter, its bar taller', () => {
    const mouths = getMouthPositions(ifDef);
    expect(mouths.map(m => m.name)).toEqual(['Then']);
    const [chip] = getMouthChips(ifDef);
    expect(chip).toMatchObject({ index: 2, name: 'Else', h: CHIP_H });
    const footerY = mouths[0].y + mouths[0].h;
    expect(chip.y).toBe(footerY + (MOUTH_FOOTER_CHIPS_H - CHIP_H) / 2);
    expect(getBlockHeight(ifDef)).toBe(footerY + MOUTH_FOOTER_CHIPS_H);
  });

  it('makes the block wide enough for its chip', () => {
    const [chip] = getMouthChips(ifDef);
    expect(getBlockWidth(ifDef)).toBeGreaterThanOrEqual(chip.x + chip.w);
  });

  it('opens as an empty mouth under its divider when the view marks it opened', () => {
    const view = withOpenedMouths(blocksOf(ifBlock()), new Set([mouthKey('if', 2)]));
    const slots = view.get('if')!.paramSlots;
    expect(getMouthChips(ifDef, slots, view)).toEqual([]);
    const [then, otherwise] = getMouthPositions(ifDef, slots, view);
    expect(otherwise).toMatchObject({ name: 'Else', optional: true, dividerY: then.y + then.h, h: MOUTH_MIN_H });
    expect(getBlockHeight(ifDef, slots, view)).toBe(otherwise.y + otherwise.h + MOUTH_FOOTER_H);
    expect(getBlockHeight(ifDef, slots, view)).toBeGreaterThan(getBlockHeight(ifDef));
  });

  it('is a place a command can be dropped into, as the top of an open mouth is', () => {
    const targets = getMouthDropTargets(ifDef);
    const [chip] = getMouthChips(ifDef);
    expect(targets).toContainEqual({ slot: 1, x: getMouthPositions(ifDef)[0].x, y: getMouthPositions(ifDef)[0].y });
    expect(targets).toContainEqual({ slot: 2, x: chip.x, y: chip.y });
  });

  it('keeps a later open mouth under a divider with its name, when it is the first one', () => {
    const blocks = blocksOf(
      block('p', { definitionId: 'Perhaps', paramSlots: [emptySlot(), { ...emptySlot(), commandBlockId: 'w' }] }),
      write('w', { embeddedInBlockId: 'p', embeddedSlotIndex: 1 }),
    );
    const slots = blocks.get('p')!.paramSlots;
    const [second] = getMouthPositions(perhapsDef, slots, blocks);
    expect(second).toMatchObject({ name: 'Second', dividerY: BLOCK_H, y: BLOCK_H + MOUTH_DIVIDER_H });
    expect(getMouthChips(perhapsDef, slots, blocks).map(c => c.name)).toEqual(['First']);
  });

  it('has a divider bar for its name and its × also when it is the block\'s first mouth', () => {
    const view = withOpenedMouths(blocksOf(block('p', { definitionId: 'Perhaps', slots: 2 })), new Set([mouthKey('p', 0)]));
    const slots = view.get('p')!.paramSlots;
    const [first] = getMouthPositions(perhapsDef, slots, view);
    expect(first).toMatchObject({ name: 'First', dividerY: BLOCK_H, y: BLOCK_H + MOUTH_DIVIDER_H });
    const w = getBlockWidth(perhapsDef, slots, view);
    const close = getMouthCloseButton(first, w);
    expect(close.y).toBe(BLOCK_H + MOUTH_DIVIDER_H / 2);
    expect(close.x).toBeLessThan(w);
  });

  it('may all be chips: the block is then its header and the bar with the chips', () => {
    expect(getMouthPositions(perhapsDef)).toEqual([]);
    expect(getMouthChips(perhapsDef).map(c => c.name)).toEqual(['First', 'Second']);
    expect(getBlockHeight(perhapsDef)).toBe(BLOCK_H + MOUTH_FOOTER_CHIPS_H);
  });
});

describe('an optional mouth that holds a chain', () => {
  const blocks = blocksOf(ifBlock('w'), write('w', { embeddedInBlockId: 'if', embeddedSlotIndex: 2 }));

  it('is open, also without being opened in the view (another user\'s canvas, a reload)', () => {
    const slots = blocks.get('if')!.paramSlots;
    expect(getMouthPositions(ifDef, slots, blocks).map(m => m.name)).toEqual(['Then', 'Else']);
    expect(getMouthChips(ifDef, slots, blocks)).toEqual([]);
  });

  it('is listed to stay open in the view when its chain is taken out', () => {
    expect(optionalMouthsHoldingChains(blocks)).toEqual([mouthKey('if', 2)]);
    expect(optionalMouthsHoldingChains(blocksOf(ifBlock()))).toEqual([]);
  });
});

describe('withOpenedMouths', () => {
  it('changes nothing without opened mouths, or for a mouth holding a chain', () => {
    const plain = blocksOf(ifBlock());
    expect(withOpenedMouths(plain, new Set())).toBe(plain);
    const holding = blocksOf(ifBlock('w'), write('w', { embeddedInBlockId: 'if', embeddedSlotIndex: 2 }));
    expect(withOpenedMouths(holding, new Set([mouthKey('if', 2)]))).toBe(holding);
  });

  it('marks only the view: the canvas blocks are not changed', () => {
    const canvas = blocksOf(ifBlock());
    const view = withOpenedMouths(canvas, new Set([mouthKey('if', 2), mouthKey('gone', 1)]));
    expect(view.get('if')!.paramSlots[2]).toMatchObject({ opened: true });
    expect(canvas.get('if')!.paramSlots[2]).not.toHaveProperty('opened');
  });
});

describe('closeMouth', () => {
  const state = (blocks: PlacedBlock[]): CanvasState => ({ blocks: blocksOf(...blocks), dependencies: [] });

  it('builds nothing for an empty mouth: closing it only changes the view', () => {
    expect(closeMouth(state([ifBlock()]), 'if', 2, { x: 200, y: 0 })).toBeNull();
  });

  it('takes the chain out beside the block, and undoing it puts the chain back in the mouth', () => {
    const before = state([
      ifBlock('w1'),
      write('w1', { embeddedInBlockId: 'if', embeddedSlotIndex: 2, nextBlockId: 'w2' }),
      write('w2', { parentBlockId: 'w1' }),
    ]);
    const command: Command = closeMouth(before, 'if', 2, { x: 200, y: 10 })!;
    expect(command).toMatchObject({ type: 'Detach', id: 'w1', to: { x: 200, y: 10 } });

    const after = applyCommand(before, command);
    expect(after.blocks.get('if')!.paramSlots[2].commandBlockId).toBeNull();
    expect(after.blocks.get('w1')).toMatchObject({ embeddedInBlockId: null, x: 200, y: 10, nextBlockId: 'w2' });

    const undone = applyCommand(after, invertCommand(command));
    expect(comparable(undone)).toEqual(comparable(before));
    expect(undone.blocks.get('if')!.paramSlots[2].commandBlockId).toBe('w1');
  });
});
