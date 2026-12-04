import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStore, useMoney } from '@/store';
import { Card, Header, Hero, HeroStat, heroText, IconName, IconTile, ListGroup, ListRow, Progress, Row, Screen, SectionLabel, T } from '@/ui';
import { colors, fonts, shadow, Tint } from '@/theme';
import { DogAvatar } from '@/components/DogAvatar';
import { greeting, listTotals, monthTotals } from '@/calc';
import { yearSummary } from '@/yearplan';
import { NotePreview } from '@/components/NotePreview';
import { WelcomeBanner } from '@/components/WelcomeBanner';
import { listActions, noteActions } from '@/itemActions';

export default function Home() {
  const { state, update } = useStore();
  const money = useMoney();
  const now = new Date();
  const { spent, extraIncome, list } = monthTotals(state.budget.txns, now.getFullYear(), now.getMonth());
  const income = state.budget.income + extraIncome;
  const left = income - spent;
  const todaySpent = list
    .filter((t) => t.kind === 'expense' && new Date(t.date).toDateString() === now.toDateString())
    .reduce((a, t) => a + t.amount, 0);
  const notes = [...state.notes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt).slice(0, 4);
  const openTodos = state.todos.filter((t) => !t.done).length;
  const plan =
    state.yearPlans.find((p) => p.year === now.getFullYear()) ??
    [...state.yearPlans].sort((a, b) => a.year - b.year).find((p) => p.year > now.getFullYear());
  const monthName = now.toLocaleDateString('en-US', { month: 'long' });
  const tips = [
    income > 0 && left >= 0 ? `You still have ${money(left)} to spend this month. Nice pacing!` : null,
    income > 0 && left < 0 ? `We're ${money(-left)} over this month. Let's go easy for a few days.` : null,
    todaySpent === 0 ? 'No spending yet today. Treat yourself to a walk instead?' : `You've spent ${money(todaySpent)} today.`,
    openTodos > 0 ? `${openTodos} ${openTodos === 1 ? 'thing' : 'things'} left on your lists. You've got this!` : null,
    plan ? `Your ${plan.year} plan is ready. Peek at it anytime.` : 'Plan your year so every peso has a job.',
    'Jot a quick note so you never forget a thing.',
  ].filter((t): t is string => !!t);

  return (
    <Screen>
      <Header
        subtitle={now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).toUpperCase()}
        title={`${greeting()}${state.profile.name ? `, ${state.profile.name}` : ''}`}
        right={
          <Pressable
            onPress={() => router.push('/settings')}
            accessibilityLabel="Profile and settings"
            style={({ pressed }) => [{ borderRadius: 26, ...shadow }, pressed && { transform: [{ scale: 0.94 }] }]}
          >
            <DogAvatar breed={state.profile.avatar} size={48} ring />
          </Pressable>
        }
      />

      <WelcomeBanner breed={state.profile.avatar} tips={tips} />

      <Hero onPress={() => router.push('/budget')}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={heroText.label}>Left to spend · {monthName}</Text>
          <Ionicons name="arrow-forward-circle" size={22} color="rgba(255,255,255,0.85)" />
        </Row>
        <Text style={heroText.amount} numberOfLines={1} adjustsFontSizeToFit>{money(left)}</Text>
        <View style={{ marginTop: 14, marginBottom: 16 }}>
          <Progress value={income ? spent / income : 0} light height={6} />
        </View>
        <Row style={{ justifyContent: 'space-between' }}>
          <HeroStat label="Income" value={money(income)} />
          <HeroStat label="Spent" value={money(spent)} align="center" />
          <HeroStat label="Today" value={money(todaySpent)} align="right" />
        </Row>
      </Hero>

      {/* Quick actions */}
      <Card style={{ marginTop: 16, paddingVertical: 14, paddingHorizontal: 8, flexDirection: 'row', justifyContent: 'space-around' }}>
        <Quick icon="create" tint="amber" label="Note" onPress={() => router.push('/note/new')} />
        <Quick icon="bag-handle" tint="purple" label="Buy list" onPress={() => router.push({ pathname: '/lists', params: { create: '1' } })} />
        <Quick icon="arrow-down" tint="red" label="Expense" onPress={() => router.push({ pathname: '/budget', params: { add: 'expense' } })} />
        <Quick icon="calendar" tint="blue" label="Year plan" onPress={() => router.push({ pathname: '/budget', params: { view: 'year' } })} />
      </Card>

      {/* Buy lists */}
      <SectionLabel title="Buy lists" action={{ label: 'See all', onPress: () => router.push('/lists') }} />
      {state.lists.length === 0 ? (
        <Card><T v="small">No lists yet. Tap “Buy list” above to start one.</T></Card>
      ) : (
        <ListGroup>
          {state.lists.slice(0, 3).map((l) => {
            const t = listTotals(l);
            const over = t.left < 0;
            return (
              <ListRow
                key={l.id}
                onLongPress={() => listActions(l, update)}
                title={l.title}
                subtitle={`${t.done} of ${l.items.length} bought · ${money(t.total)} of ${money(l.budget)}`}
                tile={<IconTile value={l.emoji} size={38} />}
                value={money(t.left)}
                valueColor={over ? colors.danger : colors.success}
                onPress={() => router.push(`/list/${l.id}`)}
              >
                <View style={{ marginTop: 8 }}>
                  <Progress value={l.budget ? t.total / l.budget : 0} color={over ? colors.danger : undefined} height={5} />
                </View>
              </ListRow>
            );
          })}
        </ListGroup>
      )}

      {/* Planning */}
      <SectionLabel title="Planning" />
      <ListGroup>
        <ListRow
          title="To-do"
          subtitle={openTodos ? `${openTodos} thing${openTodos > 1 ? 's' : ''} left to do` : 'All done for now'}
          tile={<IconTile icon="checkmark-done" tint="green" size={38} />}
          onPress={() => router.push('/tool/todo')}
        />
        {plan ? (
          <ListRow
            title={`${plan.year} plan`}
            subtitle={`Take-home ${money(yearSummary(plan).total.net)} for the year`}
            tile={<IconTile icon="calendar" tint="blue" size={38} />}
            onPress={() => router.push({ pathname: '/budget', params: { view: 'year' } })}
          />
        ) : (
          <ListRow
            title="Plan your year"
            subtitle="Set your usual month once, see the whole year"
            tile={<IconTile icon="calendar" tint="blue" size={38} />}
            onPress={() => router.push({ pathname: '/budget', params: { view: 'year' } })}
          />
        )}
      </ListGroup>

      {/* Notes */}
      <SectionLabel title="Notes" action={{ label: 'See all', onPress: () => router.push('/notes') }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
        {notes.map((n) => (
          <Card key={n.id} style={{ width: '48.3%', backgroundColor: n.color, minHeight: 112 }} onPress={() => router.push(`/note/${n.id}`)} onLongPress={() => noteActions(n, update)}>
            <Row style={{ gap: 5, alignItems: 'flex-start' }}>
              <T v="h3" numberOfLines={2} style={{ flex: 1 }}>{n.title || 'Untitled'}</T>
              {n.pinned ? <Ionicons name="pin" size={13} color={colors.primary} style={{ marginTop: 3 }} /> : null}
            </Row>
            <NotePreview note={n} lines={3} />
          </Card>
        ))}
      </View>
    </Screen>
  );
}

function Quick({ icon, tint, label, onPress }: { icon: IconName; tint: Tint; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ alignItems: 'center', gap: 8, flex: 1 }, pressed && { opacity: 0.7, transform: [{ scale: 0.95 }] }]}>
      <IconTile icon={icon} tint={tint} size={50} />
      <Text style={{ fontFamily: fonts.titleMedium, fontSize: 12.5, color: colors.label2 }}>{label}</Text>
    </Pressable>
  );
}
