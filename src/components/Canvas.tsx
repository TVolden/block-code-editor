import React, { forwardRef } from 'react';
import type { PlacedBlock } from '../types';
import { BlockRenderer } from './BlockRenderer';
import { useTheme } from '../ThemeContext';

interface Props {
  blocks: Map<string, PlacedBlock>;
  draggingIds: Set<string>;
  /** Blocks changed by actions still waiting for the host's confirmation: drawn provisionally. */
  provisionalIds?: Set<string>;
  onBlockPointerDown: (e: React.PointerEvent, id: string) => void;
  onBlockClick: (id: string) => void;
  onSocketClick: (blockId: string, slotIndex: number) => void;
  editingSocket?: { blockId: string; slotIndex: number } | null;
  /** The text of the socket being typed into, on every keystroke. */
  onSocketInput?: (blockId: string, slotIndex: number, text: string) => void;
  onSocketCommit?: (blockId: string, slotIndex: number, value: string) => void;
  onSocketCancelEdit?: () => void;
  /** The `×` of an added optional parameter: leave it out again. */
  onParamRemove?: (blockId: string, slotIndex: number) => void;
  /** The `+ name` chip of an optional mouth: open it. */
  onMouthOpen?: (blockId: string, slotIndex: number) => void;
  /** The `×` of an open optional mouth: close it, taking out any chain it holds. */
  onMouthClose?: (blockId: string, slotIndex: number) => void;
  onOutputDrag: (e: React.PointerEvent, defId: string) => void;
  /** Drawn over the blocks (e.g. other users' cursors). */
  overlay?: React.ReactNode;
}

const Canvas = forwardRef<SVGSVGElement, Props>(
  ({ blocks, draggingIds, provisionalIds, onBlockPointerDown, onBlockClick, onSocketClick,
     editingSocket, onSocketInput, onSocketCommit, onSocketCancelEdit, onParamRemove, onMouthOpen, onMouthClose,
     onOutputDrag, overlay }, ref) => {
    const theme = useTheme();
    // Only roots: each draws the blocks chained under it, embedded in its sockets and held in its mouths.
    const rootBlocks = [...blocks.values()].filter(b => !b.embeddedInBlockId && !b.parentBlockId);

    return (
      <svg
        ref={ref}
        style={{ flex: 1, background: theme.canvasBg, display: 'block' }}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) e.preventDefault();
        }}
      >
        <defs>
          <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse">
            <circle cx="14" cy="14" r="0.7" fill={theme.gridDot} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />

        {rootBlocks.map((block) => (
          <BlockRenderer
            key={block.instanceId}
            block={block}
            allBlocks={blocks}
            onPointerDown={onBlockPointerDown}
            onBlockClick={onBlockClick}
            onSocketClick={onSocketClick}
            draggingIds={draggingIds}
            provisionalIds={provisionalIds}
            editingSocket={editingSocket}
            onSocketInput={onSocketInput}
            onSocketCommit={onSocketCommit}
            onSocketCancelEdit={onSocketCancelEdit}
            onParamRemove={onParamRemove}
            onMouthOpen={onMouthOpen}
            onMouthClose={onMouthClose}
            onOutputDrag={onOutputDrag}
          />
        ))}
        {overlay}
      </svg>
    );
  }
);

Canvas.displayName = 'Canvas';
export default Canvas;
