import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useMoney, useStore } from '@/store';
import { Button, Card, confirm, Hero, HeroStat, heroText, IconBtn, IconTile, ListGroup, ListRow, Row, SectionLabel, styles as ui, T } from '@/ui';
import { colors, fonts } from '@/theme';
import { copyPlan, GROUPS, monthIsCustom, MONTHS_SHORT, starterPlan, summarize, yearSummary } from '@/yearplan';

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
          return (
            <Pressable
              key={m}
              onPress={() => router.push(`/plan/${year}/${m}`)}
              style={({ pressed }) => [
                ui.card,
                {
                  width: '31.5%',
                  borderRadius: 18,
                  paddingVertical: 12,
                  paddingHorizontal: 12,
                },
                isNow && { borderWidth: 2, borderColor: colors.primary },
                pressed && ui.pressed,
              ]}
            >
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12.5, color: colors.muted, letterSpacing: 0.4 }}>{MONTHS_SHORT[m].toUpperCase()}</Text>
                {custom && <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.warning }} />}
              </Row>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{ fontFamily: fonts.title, fontSize: 16, letterSpacing: -0.3, marginTop: 6, color: s.left < 0 ? colors.danger : colors.text }}
              >
                {money(s.left)}
              </Text>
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
      <Card>
        <Line label="Income" value={money(total.gross)} bold />
        {GROUPS.map((g) => {
          const items = perItem.filter((p) => p.group === g.key);
          if (!items.length) return null;
          const sum = items.reduce((a, p) => a + p.total, 0);
          return (
            <View key={g.key} style={{ marginTop: 12 }}>
              <Line label={g.label} value={money(sum)} bold icon={<IconTile icon={g.icon} tint={g.tint} size={24} />} />
              {items.map((p) => (
                <Line key={p.name} label={p.name} value={money(p.total)} indent />
              ))}
              {g.key === 'deduction' && <Line label="Take-home pay" value={money(total.net)} bold color={colors.primaryDark} />}
            </View>
          );
        })}
        <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 12 }} />
        <Line label={total.left < 0 ? 'Short by' : 'Free money'} value={money(Math.abs(total.left))} bold color={total.left < 0 ? colors.danger : colors.success} />
      </Card>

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

function Line({ label, value, bold, indent, color, icon }: { label: string; value: string; bold?: boolean; indent?: boolean; color?: string; icon?: React.ReactNode }) {
  return (
    <Row style={{ justifyContent: 'space-between', paddingVertical: 4, paddingLeft: indent ? 34 : 0 }}>
      <Row style={{ gap: 10, flexShrink: 1 }}>
        {icon}
        <T v={bold ? 'h3' : 'body'} style={[!bold && { color: colors.muted }, color ? { color } : null]}>{label}</T>
      </Row>
      <T v={bold ? 'h3' : 'body'} style={[!bold && { color: colors.muted }, color ? { color } : null]}>{value}</T>
    </Row>
  );
}
