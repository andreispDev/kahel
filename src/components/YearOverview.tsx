import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useMoney, useStore } from '@/store';
import { Button, Card, confirm, Hero, HeroStat, heroText, IconBtn, IconTile, ListGroup, ListRow, Row, SectionLabel, styles as ui, T } from '@/ui';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts, gradients, glow } from '@/theme';
import Svg, { Path } from 'react-native-svg';
import { PlanBreakdown } from './PlanBreakdown';

import { copyPlan, GROUPS, monthIsCustom, MONTHS_SHORT, starterPlan, summarize, yearSummary } from '@/yearplan';

const BLOB = 'M62 8 C82 6 98 22 96 44 C94 64 98 82 80 94 C62 106 34 98 20 84 C6 70 4 48 16 32 C28 16 42 10 62 8 Z';

/** Year plan overview: the whole year at a glance, tap a month to tweak it. */
export function YearOverview() {
  const { state, update } = useStore();
  const money = useMoney();
  const now = new Date();
  const plans = state.yearPlans;
  const [year, setYear] = useState(() => {
    const y = now.getFullYear();
    if (!plans.some((p) => p.year === y) && plans.some((p) => p.year === y + 1)) return y + 1;
    return y;
  });

  const plan = plans.find((p) => p.year === year);
  const prev = [...plans].filter((p) => p.year < year).sort((a, b) => b.year - a.year)[0];

  const create = (kind: 'sample' | 'copy') => {
    const p = kind === 'copy' && prev ? copyPlan(prev, year) : starterPlan(year);
    update((s) => ({ ...s, yearPlans: [...s.yearPlans.filter((x) => x.year !== year), p] }));
  };

  const yearSwitcher = (
    <Row style={{ justifyContent: 'space-between', marginBottom: 14 }}>
      <IconBtn name="chevron-back" onPress={() => setYear(year - 1)} />
      <T v="h2">My {year}</T>
      <IconBtn name="chevron-forward" onPress={() => setYear(year + 1)} />
    </Row>
  );

  if (!plan) {
    return (
      <View>
        {yearSwitcher}
        <Card style={{ alignItems: 'center', gap: 8, paddingVertical: 28 }}>
          <IconTile icon="calendar" tint="blue" size={64} style={{ marginBottom: 6 }} />
          <T v="h3">No plan for {year} yet</T>
          <T v="small" style={{ textAlign: 'center', marginBottom: 8 }}>
            Set up your usual month once. Kahel copies it to all 12 months and adds up the whole year for you.
          </T>
          {prev && <Button title={`Copy my ${prev.year} plan`} icon="copy-outline" onPress={() => create('copy')} style={{ alignSelf: 'stretch' }} />}
          <Button title="Start with an example" icon="sparkles" variant={prev ? 'soft' : 'primary'} onPress={() => create('sample')} style={{ alignSelf: 'stretch' }} />
        </Card>
      </View>
    );
  }

  const { total, months, perItem } = yearSummary(plan);
  const usual = summarize(plan.income, plan.lines);

  return (
    <View>
      {yearSwitcher}

      {/* Year totals */}
      <Hero>
        <Text style={heroText.label}>Take-home pay in {year}</Text>
        <Text style={heroText.amount} numberOfLines={1} adjustsFontSizeToFit>{money(total.net)}</Text>
        <Text style={{ fontFamily: fonts.body, color: 'rgba(255,255,255,0.8)', fontSize: 13 }}>
          {money(total.gross)} income − {money(total.deductions)} deductions
        </Text>
        <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.45)', marginVertical: 16 }} />
        <Row style={{ justifyContent: 'space-between' }}>
          <HeroStat label="Savings" value={money(total.savings)} />
          <HeroStat label="Spending" value={money(total.spending)} align="center" />
          <HeroStat label={total.left < 0 ? 'Short by' : 'Free money'} value={money(Math.abs(total.left))} align="right" />
        </Row>
      </Hero>

      {/* Usual month */}
      <ListGroup style={{ marginTop: 16 }}>
        <ListRow
          title="Usual month"
          subtitle={`${money(plan.income)} income · ${money(usual.left)} free · used in every month`}
          tile={<IconTile icon="repeat" tint="orange" size={40} />}
          onPress={() => router.push(`/plan/${year}/all`)}
        />
      </ListGroup>

      {/* Months */}
      <SectionLabel title="Months" />
      <T v="small" style={{ marginTop: -4, marginBottom: 12, marginLeft: 4 }}>Money left after savings, bills, budget & wants. Tap a month to change it.</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
        {months.map((s, m) => {
          const custom = monthIsCustom(plan, m);
          const isNow = year === now.getFullYear() && m === now.getMonth();
          const short = s.left < 0;
          return (
            <Pressable
              key={m}
              onPress={() => router.push(`/plan/${year}/${m}`)}
              accessibilityLabel={`${MONTHS_SHORT[m]}: ${money(s.left)} left`}
              style={({ pressed }) => [ui.card, mt.tile, isNow && glow(colors.primary), pressed && ui.pressed]}
            >
              {isNow && <LinearGradient colors={gradients.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />}
              {/* organic blob tucked into the top-right corner */}
              <Svg width={52} height={52} viewBox="0 0 100 100" style={mt.blob} pointerEvents="none">
                <Path d={BLOB} fill={isNow ? 'rgba(255,255,255,0.2)' : short ? colors.dangerSoft : colors.primarySoft} opacity={isNow ? 1 : 0.75} />
              </Svg>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={[mt.month, isNow && { color: 'rgba(255,255,255,0.85)' }]}>{isNow ? 'NOW' : MONTHS_SHORT[m].toUpperCase()}</Text>
                {custom && <View style={[mt.dot, isNow && { backgroundColor: '#fff' }]} />}
              </Row>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[mt.value, { color: isNow ? '#fff' : short ? colors.danger : colors.text }]}
              >
                {money(s.left)}
              </Text>
              {isNow && <Text style={mt.nowSub}>{MONTHS_SHORT[m]}</Text>}
            </Pressable>
          );
        })}
      </View>
      <Row style={{ marginTop: 10, gap: 6, marginLeft: 4 }}>
        <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.warning }} />
        <T v="small">Different from your usual month</T>
      </Row>

      {/* Whole-year breakdown */}
      <SectionLabel title="Whole year" />
      <PlanBreakdown
        breed={state.profile.avatar}
        kicker="year report"
        gross={total.gross}
        net={total.net}
        left={total.left}
        groups={GROUPS.map((g) => {
          const items = perItem.filter((p) => p.group === g.key);
          return { ...g, items, sum: items.reduce((a, p) => a + p.total, 0) };
        }).filter((g) => g.items.length)}
        money={money}
      />

      <Button
        title={`Delete ${year} plan`}
        variant="ghost"
        icon="trash-outline"
        style={{ marginTop: 12 }}
        onPress={() => confirm(`Delete ${year} plan?`, 'The usual month and every month change will be deleted.', () =>
          update((s) => ({ ...s, yearPlans: s.yearPlans.filter((p) => p.id !== plan.id) })))}
      />
    </View>
  );
}

const mt = StyleSheet.create({
  tile: { width: '31.5%', borderRadius: 18, paddingVertical: 12, paddingHorizontal: 12, overflow: 'hidden', minHeight: 68 },
  blob: { position: 'absolute', right: -16, top: -18, transform: [{ rotate: '160deg' }] },
  month: { fontFamily: fonts.bodyBold, fontSize: 11.5, color: colors.muted, letterSpacing: 0.5 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.warning },
  value: { fontFamily: fonts.title, fontSize: 15.5, letterSpacing: -0.3, marginTop: 6 },
  nowSub: { position: 'absolute', right: 10, top: 11, fontFamily: fonts.bodyBold, fontSize: 11.5, color: 'rgba(255,255,255,0.85)' },
});
