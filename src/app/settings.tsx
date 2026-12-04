import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '@/store';
import { Card, Chip, confirm, Field, Hero, IconTile, ListGroup, ListRow, NavBar, Row, Screen, SectionLabel, T } from '@/ui';
import { colors, fonts } from '@/theme';
import { BREED_KEYS, BREEDS, DogAvatar } from '@/components/DogAvatar';
import { haptic } from '@/ui';
import { describe, exportBackup, pickBackup } from '@/backup';

const currencies = ['₱', '$', '€', '£', '¥', '₩', '₹', 'RM', 'S$'];

export default function Settings() {
  const { state, update, reset, restore } = useStore();
  const [note, setNote] = useState<{ text: string; ok: boolean } | null>(null);
  const setProfile = (p: Partial<typeof state.profile>) => update((s) => ({ ...s, profile: { ...s.profile, ...p } }));
  const avatar = state.profile.avatar ?? 'shiba';
  const n = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
  const doExport = async () => {
    setNote(null);
    try {
      const ok = await exportBackup(state);
      if (!ok) setNote({ ok: false, text: 'Sharing isn’t available on this device.' });
    } catch {
      setNote({ ok: false, text: 'Couldn’t create the backup file. Please try again.' });
    }
  };

  const doRestore = async () => {
    setNote(null);
    const res = await pickBackup().catch(() => ({ ok: false as const, reason: 'invalid' as const }));
    if (!res.ok) {
      if (res.reason === 'invalid') setNote({ ok: false, text: 'That file isn’t a Kahel backup.' });
      return;
    }
    const when = res.exportedAt ? ` from ${new Date(res.exportedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}` : '';
    confirm(
      'Restore this backup?',
      `Backup${when}: ${describe(res.data)}. Everything now on this phone will be replaced.`,
      () => {
        restore(res.data);
        haptic.success();
        setNote({ ok: true, text: `Restored ${describe(res.data)}.` });
      },
      'Restore',
    );
  };

  const counts = `${n(state.notes.length, 'note')} · ${n(state.lists.length, 'list')} · ${n(state.yearPlans.length, 'year plan')}`;

  return (
    <Screen edges={['top', 'bottom']}>
      <NavBar title="Settings" onBack={() => router.back()} />

      {/* Profile */}
      <Hero style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 }}>
        <DogAvatar breed={avatar} size={64} ring />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.title, fontSize: 18, color: '#fff' }}>{state.profile.name || 'Your Kahel'}</Text>
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: 'rgba(255,255,255,0.8)' }}>{counts}</Text>
        </View>
      </Hero>

      <SectionLabel title="Your buddy" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ paddingHorizontal: 18, gap: 12, paddingBottom: 4 }}>
        {BREED_KEYS.map((k) => {
          const on = avatar === k;
          return (
            <Pressable
              key={k}
              onPress={() => { haptic.tap(); setProfile({ avatar: k }); }}
              accessibilityLabel={BREEDS[k].name}
              accessibilityState={{ selected: on }}
              style={({ pressed }) => [{ alignItems: 'center', gap: 6 }, pressed && { transform: [{ scale: 0.94 }] }]}
            >
              <View style={{ padding: 3, borderRadius: 40, borderWidth: 2.5, borderColor: on ? colors.primary : 'transparent' }}>
                <DogAvatar breed={k} size={62} />
              </View>
              <Text style={{ fontFamily: on ? fonts.bodyBold : fonts.body, fontSize: 12.5, color: on ? colors.primaryDark : colors.label2 }}>{BREEDS[k].name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <SectionLabel title="Profile" />
      <Card>
        <Field label="Your name" value={state.profile.name} onChangeText={(name) => setProfile({ name })} placeholder="What should we call you?" />
        <T v="label" style={{ marginBottom: 10, marginLeft: 4 }}>Currency</T>
        <Row style={{ flexWrap: 'wrap', gap: 8 }}>
          {currencies.map((c) => (
            <Chip key={c} label={c} active={state.profile.currency === c} onPress={() => setProfile({ currency: c })} />
          ))}
        </Row>
      </Card>

      <SectionLabel title="Your data" />
      <ListGroup>
        <ListRow
          title="Stored on this phone"
          subtitle="No account and no internet needed"
          tile={<IconTile icon="lock-closed" tint="green" size={36} />}
          chevron={false}
        />
        <ListRow
          title="Back up to a file"
          subtitle="Save it to Drive, Files, Messenger…"
          tile={<IconTile icon="cloud-upload" tint="blue" size={36} />}
          onPress={doExport}
        />
        <ListRow
          title="Restore from backup"
          subtitle="Bring back your notes, lists and budget"
          tile={<IconTile icon="cloud-download" tint="orange" size={36} />}
          onPress={doRestore}
        />
        <ListRow
          title="Reset everything"
          titleStyle={{ color: colors.danger }}
          tile={<IconTile icon="trash" tint="red" size={36} />}
          onPress={() => confirm('Reset all data?', 'All notes, lists, budgets and tools will be erased. This can’t be undone.', reset, 'Reset')}
        />
      </ListGroup>

      {note && (
        <Row style={{ marginTop: 12, padding: 12, borderRadius: 14, backgroundColor: note.ok ? colors.successSoft : colors.dangerSoft }}>
          <Ionicons name={note.ok ? 'checkmark-circle' : 'alert-circle'} size={18} color={note.ok ? colors.success : colors.danger} />
          <T v="small" style={{ flex: 1, color: colors.text }}>{note.text}</T>
        </Row>
      )}
      <T v="small" style={{ textAlign: 'center', marginTop: 12, paddingHorizontal: 12 }}>
        Photos inside notes stay on this phone and aren’t included in backups.
      </T>

      <T v="small" style={{ textAlign: 'center', marginTop: 24 }}>Kahel 1.0</T>
    </Screen>
  );
}
