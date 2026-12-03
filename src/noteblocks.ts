import type { Block, BlockType, Note } from './types';
import { fonts } from './theme';

/** Older notes only have a plain body; turn its lines into blocks (ids are stable per index). */
export function bodyToBlocks(body: string): Block[] {
  const lines = body.split('\n');
  const blocks = lines.map((line, i): Block => {
    const id = `b${i}`;
    let m: RegExpMatchArray | null;
    if ((m = line.match(/^(?:☑|- \[x\])\s?(.*)$/i))) return { id, type: 'check', text: m[1], checked: true };
    if ((m = line.match(/^(?:☐|- \[ \])\s?(.*)$/))) return { id, type: 'check', text: m[1], checked: false };
    if ((m = line.match(/^(?:•|-|\*)\s(.*)$/))) return { id, type: 'bullet', text: m[1] };
    if ((m = line.match(/^\d+[.)]\s(.*)$/))) return { id, type: 'number', text: m[1] };
    return { id, type: 'text', text: line };
  });
  return blocks.length ? blocks : [{ id: 'b0', type: 'text', text: '' }];
}

export const getBlocks = (n: Note): Block[] => n.blocks ?? bodyToBlocks(n.body);

/** Plain-text copy, used for search and as a fallback. */
export function blocksToBody(blocks: Block[]): string {
  let num = 0;
  return blocks
    .filter((b) => b.type !== 'drawing')
    .map((b) => {
      num = b.type === 'number' ? num + 1 : 0;
      if (b.type === 'check') return `${b.checked ? '☑' : '☐'} ${b.text}`;
      if (b.type === 'bullet') return `• ${b.text}`;
      if (b.type === 'number') return `${num}. ${b.text}`;
      return b.text;
    })
    .join('\n')
    .trim();
}

/** Number shown before each numbered block (restarts after any other block). */
export function listNumbers(blocks: Block[]): number[] {
  let n = 0;
  return blocks.map((b) => (n = b.type === 'number' ? n + 1 : 0));
}

export const noteIsEmpty = (n: Note) =>
  !n.title.trim() && !n.photos.length && !getBlocks(n).some((b) => b.text.trim() || b.type === 'drawing');

export const isListType = (t: BlockType) => t === 'check' || t === 'bullet' || t === 'number';

export function blockFont(b: Pick<Block, 'type' | 'bold' | 'italic'>) {
  if (b.type === 'heading') return fonts.titleBold;
  if (b.bold && b.italic) return fonts.bodyBoldItalic;
  if (b.bold) return fonts.bodyBold;
  if (b.italic) return fonts.bodyItalic;
  return fonts.bodyRegular;
}
