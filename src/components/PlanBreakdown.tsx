import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Card, IconTile, Row } from '@/ui';
import { colors, fonts, tints } from '@/theme';
import { GROUPS } from '@/yearplan';
import { AnimatedDog } from './WelcomeBanner';
import { BREEDS, type Breed } from './DogAvatar';

export type BreakdownGroup = (typeof GROUPS)[number] & { items: { name: string; total: number }[]; sum: number };

/** Build the groups for PlanBreakdown from any list of plan lines (skips empty groups and zero items). */
export const breakdownGroups = (lines: { name: string; group: string; amount: number }[]): BreakdownGroup[] =>
  GROUPS.map((g) => {
    const items = lines.filter((l) => l.group === g.key && l.amount !== 0).map((l) => ({ name: l.name, total: l.amount }));
    return { ...g, items, sum: items.reduce((a, p) => a + p.total, 0) };
  }).filter((g) => g.items.length);

export function PlanBreakdown({
  breed,
  kicker,
  gross,
  net,
  left,
  groups,
  money,
}: {
  breed?: Breed;
  /** e.g. "year report" or "math · March" — shown after the pup's name */
  kicker: string;
  gross: number;
  net: number;
  left: number;
  groups: BreakdownGroup[];
  money: (n: number) => string;
}) {
  const short = left < 0;
  const base = Math.max(gross, 1);
  const segs = [...groups.map((g) => ({ key: g.key, value: g.sum, color: tints[g.tint][1] })), ...(left > 0 ? [{ key: 'free', value: left, color: colors.success }] : [])];
  const name = (BREEDS[breed ?? 'shiba'] ?? BREEDS.shiba).name;
  const pct = (n: number) => `${Math.round((n / base) * 100)}%`;

  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      {/* Header with the pup */}
      <View style={wy.head}>
        <LinearGradient colors={['#FFF1E6', '#FFFFFF']} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
        <View style={[wy.blob, { right: -24, top: -34, width: 150, height: 150 }]} />
        <View style={{ flex: 1, paddingVertical: 18 }}>
          <Text style={wy.kicker}>{`${name}'s ${kicker}`.toUpperCase()}</Text>
          <Text style={wy.big} numberOfLines={1} adjustsFontSizeToFit>{money(gross)}</Text>
          <Text style={wy.sub}>Income · {money(net)} take-home</Text>
          <View style={[wy.pill, { backgroundColor: short ? colors.dangerSoft : colors.successSoft }]}>
            <Ionicons name={short ? 'alert-circle' : 'sparkles'} size={13} color={short ? colors.danger : colors.success} />
            <Text style={[wy.pillText, { color: short ? colors.danger : colors.success }]}>
              {short ? `Short by ${money(-left)}` : `${money(left)} free money`}
            </Text>
          </View>
        </View>
        <AnimatedDog breed={breed} size={92} />
      </View>

      {/* Stacked bar */}
      <View style={{ paddingHorizontal: 16, paddingTop: 14 }}>
        <View style={wy.bar}>
          {segs.map((sg) => (
            <View key={sg.key} style={{ flex: Math.max(sg.value, 0), backgroundColor: sg.color }} />
          ))}
        </View>
      </View>

      {/* Groups */}
      <View style={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 8 }}>
        {groups.map((g, gi) => (
          <View key={g.key} style={[wy.group, gi > 0 && wy.divider]}>
            <Row style={{ gap: 10 }}>
              <IconTile icon={g.icon} tint={g.tint} size={30} />
              <View style={{ flex: 1 }}>
                <Text style={wy.gLabel}>{g.label}</Text>
                <Text style={wy.gPct}>{pct(g.sum)} of income</Text>
              </View>
              <Text style={wy.gSum}>{money(g.sum)}</Text>
            </Row>
            <View style={wy.items}>
              {g.items.map((p) => (
                <Row key={p.name} style={{ justifyContent: 'space-between', paddingVertical: 2.5 }}>
                  <Text style={wy.item} numberOfLines={1}>{p.name}</Text>
                  <Text style={wy.itemVal}>{money(p.total)}</Text>
                </Row>
              ))}
            </View>
            {g.key === 'deduction' && (
              <Row style={wy.takeHome}>
                <Text style={wy.takeHomeText}>Take-home pay</Text>
                <Text style={wy.takeHomeText}>{money(net)}</Text>
              </Row>
            )}
          </View>
        ))}
      </View>

      {/* Footer */}
      <Row style={[wy.footer, { backgroundColor: short ? colors.dangerSoft : colors.successSoft }]}>
        <Text style={[wy.footText, { color: short ? colors.danger : colors.success }]}>{short ? 'Short by' : 'Free money'}</Text>
        <Text style={[wy.footVal, { color: short ? colors.danger : colors.success }]}>{money(Math.abs(left))}</Text>
      </Row>
    </Card>
  );
}

const wy = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'flex-end', paddingLeft: 16, paddingRight: 10, overflow: 'hidden' },
  blob: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(255,106,31,0.08)' },
  kicker: { fontFamily: fonts.bodyBold, fontSize: 10.5, letterSpacing: 0.6, color: colors.primaryDark },
  big: { fontFamily: fonts.titleBold, fontSize: 26, letterSpacing: -0.7, color: colors.text, marginTop: 6 },
  sub: { fontFamily: fonts.body, fontSize: 12.5, color: colors.muted, marginTop: 2 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, marginTop: 10 },
  pillText: { fontFamily: fonts.bodyBold, fontSize: 12 },
  bar: { flexDirection: 'row', height: 10, borderRadius: 999, overflow: 'hidden', gap: 2, backgroundColor: colors.fill },
  group: { paddingVertical: 12 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  gLabel: { fontFamily: fonts.titleMedium, fontSize: 14.5, color: colors.text },
  gPct: { fontFamily: fonts.body, fontSize: 11.5, color: colors.muted, marginTop: 1 },
  gSum: { fontFamily: fonts.title, fontSize: 14.5, color: colors.text },
  items: { marginTop: 6, marginLeft: 40 },
  item: { fontFamily: fonts.body, fontSize: 13, color: colors.label2, flexShrink: 1 },
  itemVal: { fontFamily: fonts.body, fontSize: 13, color: colors.label2 },
  takeHome: { justifyContent: 'space-between', marginTop: 8, marginLeft: 40, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  takeHomeText: { fontFamily: fonts.title, fontSize: 13.5, color: colors.primaryDark },
  footer: { justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14 },
  footText: { fontFamily: fonts.titleMedium, fontSize: 14.5 },
  footVal: { fontFamily: fonts.titleBold, fontSize: 17, letterSpacing: -0.3 },
});
