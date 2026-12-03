import { Platform, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '@/theme';
import { haptic, TAB_BAR_GAP, TAB_BAR_HEIGHT, type IconName } from '@/ui';

const tabs: { name: string; title: string; icon: IconName; iconOn: IconName }[] = [
  { name: 'index', title: 'Home', icon: 'home-outline', iconOn: 'home' },
  { name: 'notes', title: 'Notes', icon: 'document-text-outline', iconOn: 'document-text' },
  { name: 'lists', title: 'Lists', icon: 'bag-handle-outline', iconOn: 'bag-handle' },
  { name: 'budget', title: 'Budget', icon: 'wallet-outline', iconOn: 'wallet' },
  { name: 'tools', title: 'Tools', icon: 'apps-outline', iconOn: 'apps' },
];

/** Frosted-glass floating tab bar. */
function GlassBackground() {
  return (
    <View style={[StyleSheet.absoluteFill, { borderRadius: 26, overflow: 'hidden' }]}>
      {Platform.OS === 'ios' ? (
        <BlurView tint="systemChromeMaterialLight" intensity={90} style={StyleSheet.absoluteFill} />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,255,255,0.94)' }]} />
      )}
      <View style={[StyleSheet.absoluteFill, { borderRadius: 26, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(60,35,15,0.10)' }]} />
    </View>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenListeners={{ tabPress: () => haptic.tap() }}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: '#B3A294',
        tabBarLabelStyle: { fontFamily: fonts.titleMedium, fontSize: 11, marginTop: 2 },
        tabBarBackground: () => <GlassBackground />,
        tabBarStyle: {
          position: 'absolute',
          left: 16,
          right: 16,
          bottom: Math.max(insets.bottom, 8) + TAB_BAR_GAP,
          height: TAB_BAR_HEIGHT,
          paddingTop: 8,
          paddingBottom: 8,
          borderRadius: 26,
          borderTopWidth: 0,
          backgroundColor: 'transparent',
          elevation: 10,
          shadowColor: '#5A3214',
          shadowOpacity: 0.14,
          shadowRadius: 24,
          shadowOffset: { width: 0, height: 10 },
        },
        tabBarItemStyle: { paddingTop: 2 },
      }}
    >
      {tabs.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? t.iconOn : t.icon} size={23} color={color as string} />,
          }}
        />
      ))}
    </Tabs>
  );
}
