import { Pressable, ScrollView, Share, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useStore } from '@/store';
import { Card, Chip, confirm, Field, Hero, IconTile, ListGroup, ListRow, NavBar, Row, Screen, SectionLabel, T } from '@/ui';
import { colors, fonts } from '@/theme';
import { BREED_KEYS, BREEDS, DogAvatar } from '@/components/DogAvatar';
import { haptic } from '@/ui';

const currencies = ['₱', '$', '€', '£', '¥', '₩', '₹', 'RM', 'S$'];

export default function Settings() {
  const { state, update, reset } = useStore();
  const setProfile = (p: Partial<typeof state.profile>) => update((s) => ({ ...s, profile: { ...s.profile, ...p } }));
  const avatar = state.profile.avatar ?? 'shiba';
  const n = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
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
          title="Export backup"
          subtitle="Share a text copy of everything"
          tile={<IconTile icon="share" tint="blue" size={36} />}
          onPress={() => Share.share({ message: JSON.stringify(state) })}
        />
        <ListRow
          title="Reset everything"
          titleStyle={{ color: colors.danger }}
          tile={<IconTile icon="trash" tint="red" size={36} />}
          onPress={() => confirm('Reset all data?', 'All notes, lists, budgets and tools will be erased. This can’t be undone.', reset, 'Reset')}
        />
      </ListGroup>

      <T v="small" style={{ textAlign: 'center', marginTop: 24 }}>Kahel 1.0</T>
    </Screen>
  );
}
