import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Empty, IconTile, NavBar, Screen } from '@/ui';
import { TOOLS } from '@/tools/registry';
import { Calculator, Converter, Discount, SplitBill } from '@/tools/simple';
import { Countdowns, Counters, Goals, Todos } from '@/tools/saved';

const map: Record<string, () => React.JSX.Element> = {
  calculator: Calculator,
  split: SplitBill,
  discount: Discount,
  convert: Converter,
  todo: Todos,
  goals: Goals,
  counter: Counters,
  days: Countdowns,
};

export default function ToolScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const meta = TOOLS.find((t) => t.key === name);
  const Comp = map[name ?? ''];
  return (
    <View style={{ flex: 1 }}>
      <Screen edges={['top', 'bottom']}>
        <NavBar
          title={meta?.name ?? 'Tool'}
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/tools'))}
          right={meta ? <IconTile icon={meta.icon} tint={meta.tint} size={38} /> : undefined}
        />
        {Comp ? <Comp /> : <Empty icon="construct" tint="gray" title="Tool not found" />}
      </Screen>
    </View>
  );
}
