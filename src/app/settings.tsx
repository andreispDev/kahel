import { Share, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useStore } from '@/store';
import { Card, Chip, confirm, Field, Hero, IconTile, ListGroup, ListRow, NavBar, Row, Screen, SectionLabel, T } from '@/ui';
import { colors, fonts } from '@/theme';

const currencies = ['₱', '$', '€', '£', '¥', '₩', '₹', 'RM', 'S$'];

export default function Settings() {
  const { state, update, reset } = useStore();
  const setProfile = (p: Partial<typeof state.profile>) => update((s) => ({ ...s, profile: { ...s.profile, ...p } }));
  const initial = (state.profile.name.trim()[0] ?? 'K').toUpperCase();
  const counts = `${state.notes.length} notes · ${state.lists.length} lists · ${state.yearPlans.length} year plans`;

  return (
    <Screen edges={['top', 'bottom']}>
      <NavBar title="Settings" onBack={() => router.back()} />

      {/* Profile */}
      <Hero style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 }}>
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.25)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.titleBold, fontSize: 24, color: '#fff' }}>{initial}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.title, fontSize: 20, color: '#fff' }}>{state.profile.name || 'Your Kahel'}</Text>
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: 'rgba(255,255,255,0.8)' }}>{counts}</Text>
        </View>
      </Hero>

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
