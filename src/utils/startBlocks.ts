import type { BlockDefinition } from '../types';

/**
 * Whether the canvas may hold only one block of this definition: a start (event) block without parameters. A start block
 * with parameters is placed once per value, e.g. a hook of `TakingAction` for "Draw Card" and another for "Play Card".
 */
export function isSingleInstance(def: BlockDefinition): boolean {
  return def.blockType === 'start' && def.params.length === 0;
}
