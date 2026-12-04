import { router } from 'expo-router';
import { showActions } from './actionChannel';
import { uid } from './store';
import { confirm } from './ui';
import type { AppState, BuyList, Note } from './types';

type Update = (fn: (s: AppState) => AppState) => void;

/** Long-press menu for a note card (Notes tab and Home). */
export function noteActions(n: Note, update: Update) {
  showActions({
    title: n.title || 'Untitled note',
    subtitle: 'Note',
    actions: [
      { label: 'Open', icon: 'open-outline', onPress: () => router.push(`/note/${n.id}`) },
      {
        label: n.pinned ? 'Unpin' : 'Pin to top',
        icon: n.pinned ? 'pin-outline' : 'pin',
        onPress: () => update((s) => ({ ...s, notes: s.notes.map((x) => (x.id === n.id ? { ...x, pinned: !x.pinned } : x)) })),
      },
      {
        label: 'Duplicate',
        icon: 'copy-outline',
        onPress: () =>
          update((s) => ({
            ...s,
            notes: [{ ...n, id: uid(), title: n.title ? `${n.title} (copy)` : '', pinned: false, updatedAt: Date.now() }, ...s.notes],
          })),
      },
      {
        label: 'Delete',
        icon: 'trash-outline',
        danger: true,
        onPress: () =>
          confirm('Delete note?', 'This can’t be undone.', () => update((s) => ({ ...s, notes: s.notes.filter((x) => x.id !== n.id) }))),
      },
    ],
  });
}

/** Long-press menu for a buy list (Lists tab and Home). */
export function listActions(l: BuyList, update: Update) {
  showActions({
    title: l.title,
    subtitle: `Buy list · ${l.items.length} ${l.items.length === 1 ? 'item' : 'items'}`,
    actions: [
      { label: 'Open', icon: 'open-outline', onPress: () => router.push(`/list/${l.id}`) },
      {
        label: 'Duplicate',
        icon: 'copy-outline',
        onPress: () =>
          update((s) => ({
            ...s,
            lists: [
              ...s.lists,
              { ...l, id: uid(), title: `${l.title} (copy)`, createdAt: Date.now(), items: l.items.map((i) => ({ ...i, id: uid(), bought: false })) },
            ],
          })),
      },
      {
        label: 'Untick everything',
        icon: 'refresh',
        onPress: () => update((s) => ({ ...s, lists: s.lists.map((x) => (x.id === l.id ? { ...x, items: x.items.map((i) => ({ ...i, bought: false })) } : x)) })),
      },
      {
        label: 'Delete',
        icon: 'trash-outline',
        danger: true,
        onPress: () =>
          confirm('Delete list?', `“${l.title}” and all its items will be deleted.`, () =>
            update((s) => ({ ...s, lists: s.lists.filter((x) => x.id !== l.id) }))),
      },
    ],
  });
}
