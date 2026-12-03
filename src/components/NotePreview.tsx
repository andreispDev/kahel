import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { blockFont, getBlocks, listNumbers } from '@/noteblocks';
import { colors, fonts } from '@/theme';
import type { Note } from '@/types';
import { DrawingView } from './Drawing';

/** A few lines of a note as it looks inside: checkboxes, bullets, numbers and a drawing thumbnail. */
export function NotePreview({ note, lines = 5, drawing = true }: { note: Note; lines?: number; drawing?: boolean }) {
  const blocks = getBlocks(note);
  const nums = listNumbers(blocks);
  const sketch = drawing && !note.photos.length ? blocks.find((b) => b.type === 'drawing' && b.strokes?.length) : undefined;
  const rows = blocks
    .map((b, i) => ({ b, n: nums[i] }))
    .filter(({ b }) => b.type !== 'drawing' && b.text.trim())
    .slice(0, lines);

  if (!rows.length && !sketch) return null;
  return (
    <View style={{ marginTop: 6, gap: 3 }}>
      {sketch && (
        <View style={{ backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: 12, padding: 4, marginBottom: 4 }}>
          <DrawingView strokes={sketch.strokes ?? []} w={sketch.w ?? 300} h={sketch.h ?? 300} height={80} />
        </View>
      )}
      {rows.map(({ b, n }) => {
        const done = b.type === 'check' && b.checked;
        return (
          <View key={b.id} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 5 }}>
            {b.type === 'check' && (
              <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={14} color={done ? colors.success : colors.muted} style={{ marginTop: 2 }} />
            )}
            {b.type === 'bullet' && <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: colors.primary, marginTop: 7 }} />}
            {b.type === 'number' && <Text style={{ fontFamily: fonts.title, fontSize: 12.5, color: colors.primary, lineHeight: 18 }}>{n}.</Text>}
            <Text
              numberOfLines={2}
              style={{
                flex: 1,
                fontSize: b.type === 'heading' ? 14 : 13,
                lineHeight: 18,
                fontFamily: b.type === 'heading' ? fonts.title : blockFont(b) === fonts.bodyRegular ? fonts.body : blockFont(b),
                color: done ? colors.muted : colors.label2,
                textDecorationLine: done ? 'line-through' : 'none',
              }}
            >
              {b.text}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
