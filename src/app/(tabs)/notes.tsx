import { useState } from 'react';
import { Image, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '@/store';
import { Card, Chip, Empty, Fab, Header, Row, Screen, SearchField, T } from '@/ui';
import { colors, fonts } from '@/theme';
import { shortDate } from '@/calc';
import { NotePreview } from '@/components/NotePreview';
import { noteActions } from '@/itemActions';

export default function Notes() {
  const { state, update } = useStore();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'pinned' | 'photos'>('all');

  const notes = [...state.notes]
    .filter((n) => (filter === 'pinned' ? n.pinned : filter === 'photos' ? n.photos.length > 0 : true))
    .filter((n) => (n.title + ' ' + n.body).toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);

  // Two-column masonry: alternate notes between columns.
  const cols: (typeof notes)[] = [[], []];
  notes.forEach((n, i) => cols[i % 2].push(n));

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <Header title="Notes" subtitle={`${state.notes.length} ${state.notes.length === 1 ? 'NOTE' : 'NOTES'} · ON THIS PHONE`} />
        <SearchField value={q} onChangeText={setQ} placeholder="Search" />
        <Row style={{ marginBottom: 18 }}>
          <Chip label="All" active={filter === 'all'} onPress={() => setFilter('all')} />
          <Chip label="Pinned" icon="pin" active={filter === 'pinned'} onPress={() => setFilter('pinned')} />
          <Chip label="Photos" icon="images" active={filter === 'photos'} onPress={() => setFilter('photos')} />
        </Row>

        {notes.length === 0 ? (
          <Empty icon="document-text" tint="amber" title="No notes here" hint="Tap the + button to write your first note." />
        ) : (
          <Row style={{ alignItems: 'flex-start', gap: 12 }}>
            {cols.map((col, ci) => (
              <View key={ci} style={{ flex: 1, gap: 12 }}>
                {col.map((n) => (
                  <Card key={n.id} style={{ backgroundColor: n.color, padding: 12 }} onPress={() => router.push(`/note/${n.id}`)} onLongPress={() => noteActions(n, update)}>
                    {n.photos[0] ? (
                      <Image source={{ uri: n.photos[0] }} style={{ width: '100%', height: 120, borderRadius: 14, marginBottom: 10 }} />
                    ) : null}
                    <Row style={{ gap: 4, alignItems: 'flex-start' }}>
                      <T v="h3" style={{ flex: 1 }} numberOfLines={2}>{n.title || 'Untitled'}</T>
                      {n.pinned ? <Ionicons name="pin" size={13} color={colors.primary} style={{ marginTop: 3 }} /> : null}
                    </Row>
                    <NotePreview note={n} lines={5} />
                    <Row style={{ marginTop: 10, justifyContent: 'space-between' }}>
                      <Text style={{ fontSize: 11.5, fontFamily: fonts.bodyBold, color: colors.muted }}>{shortDate(n.updatedAt)}</Text>
                      {n.photos.length > 1 ? (
                        <Row style={{ gap: 3 }}>
                          <Ionicons name="images-outline" size={12} color={colors.muted} />
                          <Text style={{ fontSize: 11.5, fontFamily: fonts.bodyBold, color: colors.muted }}>{n.photos.length}</Text>
                        </Row>
                      ) : null}
                    </Row>
                  </Card>
                ))}
              </View>
            ))}
          </Row>
        )}
      </Screen>
      <Fab aboveTabs onPress={() => router.push('/note/new')} />
    </View>
  );
}
