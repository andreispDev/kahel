import { View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Card, Header, IconTile, Row, Screen, T } from '@/ui';
import { colors } from '@/theme';
import { TOOLS } from '@/tools/registry';

export default function Tools() {
  return (
    <Screen>
      <Header title="Tools" subtitle="LITTLE HELPERS · ALL OFFLINE" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
        {TOOLS.map((t) => (
          <Card key={t.key} style={{ width: '48.3%', minHeight: 136, justifyContent: 'space-between' }} onPress={() => router.push(`/tool/${t.key}`)}>
            <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <IconTile icon={t.icon} tint={t.tint} size={46} />
              <Ionicons name="arrow-forward" size={16} color={colors.chevron} />
            </Row>
            <View style={{ marginTop: 14 }}>
              <T v="h3">{t.name}</T>
              <T v="small" style={{ color: colors.muted }}>{t.desc}</T>
            </View>
          </Card>
        ))}
      </View>
    </Screen>
  );
}
