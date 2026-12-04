import { useEffect, useRef, useState } from 'react';
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputKeyPressEvent,
  type TextStyle,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { uid, useStore } from '@/store';
import { Checkbox, confirm, haptic, IconBtn, Row, Screen, T } from '@/ui';
import { colors, fonts, pastels, shadow } from '@/theme';
import { addPhoto, deletePhoto } from '@/photos';
import { blockFont, blocksToBody, getBlocks, isListType, listNumbers, noteIsEmpty } from '@/noteblocks';
import { DrawingCanvas, DrawingView } from '@/components/Drawing';
import type { Block, BlockType, Note, Stroke } from '@/types';

type MciName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];
type Sel = { start: number; end: number };

/** No browser focus ring / Android underline on the writing area. */
const plain: TextStyle = Platform.OS === 'web' ? ({ outlineStyle: 'none', outlineWidth: 0 } as unknown as TextStyle) : {};
// Enter ends the line (we then start a new block) instead of inserting "\n".
// (On web, Enter is caught in onKeyPress instead.)
const submitProps = (Platform.OS === 'web' ? {} : { submitBehavior: 'submit' }) as object;

export default function NoteEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, update } = useStore();
  const [viewer, setViewer] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [palette, setPalette] = useState(false);
  const [draw, setDraw] = useState<{ blockId?: string } | null>(null);
  const [kbOpen, setKbOpen] = useState(false);
  const [, rerender] = useState(0);

  const refs = useRef(new Map<string, TextInputInstance>());
  const sels = useRef<Record<string, Sel>>({});
  const pending = useRef<{ id: string; pos?: number } | null>(null);
  const autoFocused = useRef(false);

  // "/note/new" creates a note then swaps the route to its real id.
  useEffect(() => {
    if (id !== 'new') return;
    const n: Note = {
      id: uid(),
      title: '',
      body: '',
      blocks: [{ id: uid(), type: 'text', text: '' }],
      photos: [],
      color: '#FFFFFF',
      pinned: false,
      updatedAt: Date.now(),
    };
    update((s) => ({ ...s, notes: [n, ...s.notes] }));
    router.replace(`/note/${n.id}`);
  }, [id, update]);

  // Throw away blank notes when leaving.
  useEffect(() => {
    if (id === 'new') return;
    return () => update((s) => ({ ...s, notes: s.notes.filter((n) => n.id !== id || !noteIsEmpty(n)) }));
  }, [id, update]);

  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', () => setKbOpen(true));
    const b = Keyboard.addListener('keyboardDidHide', () => setKbOpen(false));
    return () => { a.remove(); b.remove(); };
  }, []);

  const note = state.notes.find((n) => n.id === id);
  const blocks = note ? getBlocks(note) : [];

  // Move the cursor to a block after it has rendered.
  useEffect(() => {
    if (note && !autoFocused.current) {
      autoFocused.current = true;
      if (noteIsEmpty(note) && blocks[0]) pending.current = { id: blocks[0].id, pos: 0 };
    }
    const f = pending.current;
    const input = f && refs.current.get(f.id);
    if (!f || !input) return;
    pending.current = null;
    input.focus();
    if (f.pos != null) {
      const pos = f.pos;
      setTimeout(() => {
        const r = input as unknown as { setSelection?: (a: number, b: number) => void; setSelectionRange?: (a: number, b: number) => void };
        if (r.setSelection) r.setSelection(pos, pos);
        else r.setSelectionRange?.(pos, pos);
      }, 0);
    }
  });

  if (!note) return <Screen><T>Loading…</T></Screen>;

  const nums = listNumbers(blocks);
  const focusBlock = (bid: string, pos?: number) => {
    pending.current = { id: bid, pos };
    rerender((t) => t + 1);
  };

  const patch = (p: Partial<Note>) =>
    update((s) => ({ ...s, notes: s.notes.map((n) => (n.id === id ? { ...n, ...p, updatedAt: Date.now() } : n)) }));

  const setBlocks = (fn: (b: Block[]) => Block[]) =>
    update((s) => ({
      ...s,
      notes: s.notes.map((n) => {
        if (n.id !== id) return n;
        const next = fn(getBlocks(n));
        return { ...n, blocks: next, body: blocksToBody(next), updatedAt: Date.now() };
      }),
    }));

  const setBlock = (bid: string, p: Partial<Block>) => setBlocks((bs) => bs.map((b) => (b.id === bid ? { ...b, ...p } : b)));

  /* ---------- typing ---------- */
  // Where the cursor is in a block (the browser knows it best; on phones we track it).
  const caret = (b: Block): Sel => {
    const el = refs.current.get(b.id) as unknown as { selectionStart?: number; selectionEnd?: number } | undefined;
    if (Platform.OS === 'web' && el && typeof el.selectionStart === 'number') return { start: el.selectionStart, end: el.selectionEnd ?? el.selectionStart };
    return sels.current[b.id] ?? { start: b.text.length, end: b.text.length };
  };

  const changeText = (b: Block, text: string) => {
    if (!text.includes('\n')) return setBlock(b.id, { text });
    // Pasted several lines: one block per line, keeping the list type.
    const [first, ...rest] = text.split('\n');
    const extra: Block[] = rest.map((t) => ({ id: uid(), type: isListType(b.type) ? b.type : 'text', text: t }));
    setBlocks((bs) => {
      const j = bs.findIndex((x) => x.id === b.id);
      const copy = [...bs];
      copy[j] = { ...copy[j], text: first };
      copy.splice(j + 1, 0, ...extra);
      return copy;
    });
    focusBlock(extra[extra.length - 1].id);
  };

  const submit = (b: Block) => {
    // Enter on an empty list item leaves the list (like Word).
    if (isListType(b.type) && !b.text) {
      setBlock(b.id, { type: 'text' });
      return focusBlock(b.id, 0);
    }
    const s = caret(b);
    const nb: Block = {
      id: uid(),
      type: isListType(b.type) ? b.type : 'text',
      text: b.text.slice(s.end),
      ...(b.type !== 'heading' && { bold: b.bold, italic: b.italic, underline: b.underline }),
    };
    setBlocks((bs) => {
      const j = bs.findIndex((x) => x.id === b.id);
      const copy = [...bs];
      copy[j] = { ...copy[j], text: b.text.slice(0, s.start) };
      copy.splice(j + 1, 0, nb);
      return copy;
    });
    focusBlock(nb.id, 0);
  };

  const keyPress = (b: Block, i: number, e: TextInputKeyPressEvent) => {
    const ev = e as unknown as { preventDefault?: () => void; nativeEvent: { key: string; shiftKey?: boolean } };
    if (Platform.OS === 'web' && ev.nativeEvent.key === 'Enter' && !ev.nativeEvent.shiftKey) {
      ev.preventDefault?.();
      return submit(b);
    }
    if (e.nativeEvent.key !== 'Backspace') return;
    const s = caret(b);
    if (s.start !== 0 || s.end !== 0) return;
    // Backspace at the start: first drop the list style, then join with the line above.
    if (b.type !== 'text') {
      (e as unknown as { preventDefault?: () => void }).preventDefault?.();
      setBlock(b.id, { type: 'text' });
      return focusBlock(b.id, 0);
    }
    const prev = blocks[i - 1];
    if (!prev || prev.type === 'drawing') return;
    (e as unknown as { preventDefault?: () => void }).preventDefault?.();
    setBlocks((bs) => bs.filter((x) => x.id !== b.id).map((x) => (x.id === prev.id ? { ...x, text: x.text + b.text } : x)));
    focusBlock(prev.id, prev.text.length);
  };

  /* ---------- toolbar ---------- */
  const active = blocks.find((b) => b.id === activeId && b.type !== 'drawing');

  const toggleType = (t: BlockType) => {
    haptic.tap();
    if (!active) {
      const nb: Block = { id: uid(), type: t, text: '' };
      setBlocks((bs) => [...bs, nb]);
      return focusBlock(nb.id);
    }
    setBlock(active.id, { type: active.type === t ? 'text' : t });
    focusBlock(active.id);
  };

  const toggleStyle = (k: 'bold' | 'italic' | 'underline') => {
    haptic.tap();
    if (!active) {
      const nb: Block = { id: uid(), type: 'text', text: '', [k]: true };
      setBlocks((bs) => [...bs, nb]);
      return focusBlock(nb.id);
    }
    setBlock(active.id, { [k]: !active[k] });
    focusBlock(active.id);
  };

  const attach = async (src: 'library' | 'camera') => {
    const uri = await addPhoto(src);
    if (uri) update((s) => ({ ...s, notes: s.notes.map((n) => (n.id === id ? { ...n, photos: [...n.photos, uri], updatedAt: Date.now() } : n)) }));
  };

  const saveDrawing = (d: { strokes: Stroke[]; w: number; h: number }) => {
    const editing = draw?.blockId;
    if (editing) return setBlock(editing, d);
    const nb: Block = { id: uid(), type: 'drawing', text: '', ...d };
    const after: Block = { id: uid(), type: 'text', text: '' };
    setBlocks((bs) => {
      const j = active ? bs.findIndex((x) => x.id === active.id) : bs.length - 1;
      const copy = [...bs];
      // Keep a line to type on after the drawing.
      const needsLine = j === copy.length - 1;
      copy.splice(j + 1, 0, nb, ...(needsLine ? [after] : []));
      return copy;
    });
  };

  const removeDrawing = (bid: string) =>
    confirm('Delete drawing?', 'This drawing will be removed from the note.', () => setBlocks((bs) => bs.filter((b) => b.id !== bid)), 'Delete');

  const tapBelow = () => {
    const last = blocks[blocks.length - 1];
    if (last && last.type !== 'drawing' && !last.text) return focusBlock(last.id, 0);
    const nb: Block = { id: uid(), type: 'text', text: '' };
    if (last && last.type !== 'drawing') return focusBlock(last.id, last.text.length);
    setBlocks((bs) => [...bs, nb]);
    focusBlock(nb.id);
  };

  const removePhoto = (uri: string) =>
    confirm('Remove photo?', 'This photo will be removed from the note.', () => {
      deletePhoto(uri);
      patch({ photos: note.photos.filter((p) => p !== uri) });
      setViewer(null);
    }, 'Remove');

  const del = () =>
    confirm('Delete note?', 'This can’t be undone.', () => {
      note.photos.forEach(deletePhoto);
      update((s) => ({ ...s, notes: s.notes.filter((n) => n.id !== id) }));
      router.back();
    });

  const editingDrawing = draw?.blockId ? blocks.find((b) => b.id === draw.blockId) : null;
  const onlyEmpty = blocks.length === 1 && blocks[0].type === 'text' && !blocks[0].text;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1, backgroundColor: note.color === '#FFFFFF' ? colors.bg : note.color }}
    >
      <Screen edges={['top', 'bottom']} scroll={false}>
        <Row style={{ marginBottom: 6 }}>
          <IconBtn name="chevron-back" onPress={() => router.back()} bg="#ffffffcc" />
          <View style={{ flex: 1 }} />
          <IconBtn name={note.pinned ? 'pin' : 'pin-outline'} color={note.pinned ? colors.primary : colors.text} onPress={() => patch({ pinned: !note.pinned })} bg="#ffffffcc" />
          <IconBtn name="trash-outline" onPress={del} color={colors.danger} bg="#ffffffcc" />
        </Row>

        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingBottom: 16 }}>
          <TextInput
            value={note.title}
            onChangeText={(title) => patch({ title })}
            placeholder="Title"
            placeholderTextColor={colors.placeholder}
            returnKeyType="next"
            onSubmitEditing={() => blocks[0] && focusBlock(blocks[0].id, 0)}
            {...submitProps}
            underlineColorAndroid="transparent"
            style={[{ fontFamily: fonts.title, fontSize: 24, letterSpacing: -0.5, color: colors.text, paddingVertical: 6 }, plain]}
          />
          <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginBottom: 10 }}>
            Edited {new Date(note.updatedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
          </Text>

          {note.photos.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }} contentContainerStyle={{ gap: 10 }}>
              {note.photos.map((p) => (
                <Pressable key={p} onPress={() => setViewer(p)} onLongPress={() => removePhoto(p)}>
                  <Image source={{ uri: p }} style={{ width: 140, height: 140, borderRadius: 18 }} />
                </Pressable>
              ))}
            </ScrollView>
          )}

          {blocks.map((b, i) => {
            if (b.type === 'drawing') {
              return (
                <Pressable
                  key={b.id}
                  onPress={() => setDraw({ blockId: b.id })}
                  onLongPress={() => removeDrawing(b.id)}
                  style={{ marginVertical: 8, backgroundColor: '#fff', borderRadius: 20, overflow: 'hidden', padding: 6, ...shadow }}
                >
                  <DrawingView strokes={b.strokes ?? []} w={b.w ?? 300} h={b.h ?? 300} height={220} />
                  <Row style={{ position: 'absolute', top: 8, right: 8, gap: 6 }}>
                    <MiniBtn icon="pencil" onPress={() => setDraw({ blockId: b.id })} />
                    <MiniBtn icon="trash-can-outline" color={colors.danger} onPress={() => removeDrawing(b.id)} />
                  </Row>
                </Pressable>
              );
            }
            const heading = b.type === 'heading';
            const done = b.type === 'check' && b.checked;
            const deco = [b.underline && 'underline', done && 'line-through'].filter(Boolean).join(' ') as TextStyle['textDecorationLine'];
            return (
              <View key={b.id} style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: heading && i > 0 ? 8 : 0 }}>
                {b.type === 'check' && (
                  <View style={{ paddingTop: 3.5, marginRight: 10 }}>
                    <Checkbox checked={!!b.checked} onPress={() => setBlock(b.id, { checked: !b.checked })} />
                  </View>
                )}
                {b.type === 'bullet' && (
                  <View style={{ width: 22, height: 31, alignItems: 'center', justifyContent: 'center' }}>
                    <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.primary }} />
                  </View>
                )}
                {b.type === 'number' && (
                  <Text style={{ minWidth: 24, paddingTop: 4, lineHeight: 23, fontFamily: fonts.title, fontSize: 14.5, color: colors.primary }}>{nums[i]}.</Text>
                )}
                <TextInput
                  ref={(r) => { if (r) refs.current.set(b.id, r); else refs.current.delete(b.id); }}
                  value={b.text}
                  onChangeText={(t) => changeText(b, t)}
                  onFocus={() => { setActiveId(b.id); setPalette(false); }}
                  onSelectionChange={(e) => { sels.current[b.id] = e.nativeEvent.selection; }}
                  onSubmitEditing={() => submit(b)}
                  onKeyPress={(e) => keyPress(b, i, e)}
                  {...submitProps}
                  multiline
                  scrollEnabled={false}
                  underlineColorAndroid="transparent"
                  placeholder={onlyEmpty ? 'Start writing…' : b.type === 'check' ? 'To-do' : isListType(b.type) ? 'List item' : heading ? 'Heading' : ''}
                  placeholderTextColor={colors.placeholder}
                  style={[
                    {
                      flex: 1,
                      paddingVertical: 4,
                      paddingHorizontal: 0,
                      textAlignVertical: 'top',
                      fontFamily: blockFont(b),
                      fontSize: heading ? 20 : 15.5,
                      lineHeight: heading ? 27 : 23,
                      color: done ? colors.muted : colors.text,
                      textDecorationLine: deco || 'none',
                    },
                    plain,
                  ]}
                />
              </View>
            );
          })}

          {/* Tap the empty space to keep writing */}
          <Pressable onPress={tapBelow} style={{ flex: 1, minHeight: 120 }} />
        </ScrollView>

        {/* Note colour */}
        {palette && (
          <Row style={{ justifyContent: 'space-between', paddingVertical: 10 }}>
            {pastels.map((c) => (
              <Pressable
                key={c}
                onPress={() => { haptic.tap(); patch({ color: c }); }}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: c,
                  borderWidth: note.color === c ? 3 : 1,
                  borderColor: note.color === c ? colors.primary : 'rgba(0,0,0,0.08)',
                }}
              />
            ))}
          </Row>
        )}

        {/* Format toolbar */}
        <Row style={{ gap: 0, paddingTop: 6 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerStyle={{ alignItems: 'center', gap: 2 }}>
            <Tool icon="format-header-1" label="Heading" on={active?.type === 'heading'} onPress={() => toggleType('heading')} />
            <Tool icon="format-bold" label="Bold" on={!!active?.bold} onPress={() => toggleStyle('bold')} />
            <Tool icon="format-italic" label="Italic" on={!!active?.italic} onPress={() => toggleStyle('italic')} />
            <Tool icon="format-underline" label="Underline" on={!!active?.underline} onPress={() => toggleStyle('underline')} />
            <Divider />
            <Tool icon="checkbox-marked-outline" label="Checklist" on={active?.type === 'check'} onPress={() => toggleType('check')} />
            <Tool icon="format-list-bulleted" label="Bullets" on={active?.type === 'bullet'} onPress={() => toggleType('bullet')} />
            <Tool icon="format-list-numbered" label="Numbers" on={active?.type === 'number'} onPress={() => toggleType('number')} />
            <Divider />
            <Tool icon="draw" label="Draw" onPress={() => { Keyboard.dismiss(); setDraw({}); }} />
            <Tool icon="image-outline" label="Photo" onPress={() => attach('library')} />
            <Tool icon="camera-outline" label="Camera" onPress={() => attach('camera')} />
            <Tool icon="palette-outline" label="Colour" on={palette} onPress={() => { Keyboard.dismiss(); setPalette((p) => !p); }} />
          </ScrollView>
          {kbOpen && Platform.OS !== 'web' && (
            <Tool icon="keyboard-close" label="Hide keyboard" onPress={() => Keyboard.dismiss()} />
          )}
        </Row>
      </Screen>

      <DrawingCanvas
        visible={!!draw}
        initial={editingDrawing ? { strokes: editingDrawing.strokes ?? [], w: editingDrawing.w ?? 300, h: editingDrawing.h ?? 300 } : null}
        onSave={saveDrawing}
        onClose={() => setDraw(null)}
      />

      <Modal visible={!!viewer} transparent animationType="fade" onRequestClose={() => setViewer(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center' }}>
          {viewer ? <Image source={{ uri: viewer }} style={{ width: '100%', height: '75%' }} resizeMode="contain" /> : null}
          <Row style={{ position: 'absolute', top: 50, right: 20 }}>
            <IconBtn name="trash-outline" color="#fff" bg="#ffffff22" onPress={() => viewer && removePhoto(viewer)} />
            <IconBtn name="close" color="#fff" bg="#ffffff22" onPress={() => setViewer(null)} />
          </Row>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

function Tool({ icon, label, on, onPress }: { icon: MciName; label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={label}
      accessibilityState={{ selected: !!on }}
      hitSlop={4}
      style={({ pressed }) => ({
        width: 42,
        height: 42,
        borderRadius: 13,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: on ? colors.primaryTint : pressed ? 'rgba(0,0,0,0.05)' : 'transparent',
      })}
    >
      <MaterialCommunityIcons name={icon} size={23} color={on ? colors.primary : colors.text} />
    </Pressable>
  );
}

const Divider = () => <View style={{ width: 1, height: 22, backgroundColor: 'rgba(0,0,0,0.1)', marginHorizontal: 6 }} />;

function MiniBtn({ icon, color = colors.text, onPress }: { icon: MciName; color?: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center', ...shadow }}
    >
      <MaterialCommunityIcons name={icon} size={17} color={color} />
    </Pressable>
  );
}
