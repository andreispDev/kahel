import { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '@/theme';
import { haptic, TAB_BAR_GAP, TAB_BAR_HEIGHT, type IconName } from '@/ui';

const native = Platform.OS !== 'web';
type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

const tabs: { name: string; title: string; icon: IconName; iconOn: IconName }[] = [
  { name: 'index', title: 'Home', icon: 'home-outline', iconOn: 'home' },
  { name: 'notes', title: 'Notes', icon: 'document-text-outline', iconOn: 'document-text' },
  { name: 'lists', title: 'Lists', icon: 'bag-handle-outline', iconOn: 'bag-handle' },
  { name: 'budget', title: 'Budget', icon: 'wallet-outline', iconOn: 'wallet' },
  { name: 'tools', title: 'Tools', icon: 'apps-outline', iconOn: 'apps' },
];

/** Frosted-glass background. */
function GlassBackground() {
  return (
    <View style={[StyleSheet.absoluteFill, { borderRadius: 28, overflow: 'hidden' }]}>
      {Platform.OS === 'ios' ? (
        <BlurView tint="systemChromeMaterialLight" intensity={90} style={StyleSheet.absoluteFill} />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,255,255,0.95)' }]} />
      )}
      <View style={[StyleSheet.absoluteFill, { borderRadius: 28, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(60,35,15,0.10)' }]} />
    </View>
  );
}

/** Floating tab bar with a pill that glides to the selected tab. */
function GlassTabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const itemW = width / state.routes.length;
  const x = useRef(new Animated.Value(0)).current;
  const placed = useRef(false);

  useEffect(() => {
    if (!itemW) return;
    const to = state.index * itemW;
    if (!placed.current) {
      x.setValue(to);
      placed.current = true;
    } else {
      Animated.spring(x, { toValue: to, useNativeDriver: native, damping: 18, stiffness: 220, mass: 0.8 }).start();
    }
  }, [state.index, itemW, x]);

  return (
    <View
      style={[
        styles.bar,
        { bottom: Math.max(insets.bottom, 8) + TAB_BAR_GAP },
        Platform.OS === 'web' && ({ boxShadow: '0 10px 30px rgba(90,50,20,0.16)' } as object),
      ]}
    >
      <GlassBackground />
      <View style={{ flex: 1, flexDirection: 'row' }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {itemW > 0 && (
          <Animated.View pointerEvents="none" style={[styles.pill, { width: itemW - 12, transform: [{ translateX: x }] }]} />
        )}
        {state.routes.map((route, i) => {
          const meta = tabs.find((t) => t.name === route.name) ?? tabs[0];
          const focused = state.index === i;
          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) {
              haptic.tap();
              navigateToTab(route.key);
            }
          };
          return <TabItem key={route.key} title={meta.title} icon={focused ? meta.iconOn : meta.icon} focused={focused} onPress={onPress} />;
        })}
      </View>
    </View>
  );
}

function TabItem({ title, icon, focused, onPress }: { title: string; icon: IconName; focused: boolean; onPress: () => void }) {
  const s = useRef(new Animated.Value(focused ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(s, { toValue: focused ? 1 : 0, useNativeDriver: native, damping: 12, stiffness: 260 }).start();
  }, [focused, s]);
  const scale = s.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] });
  const lift = s.interpolate({ inputRange: [0, 1], outputRange: [0, -1.5] });
  const color = focused ? colors.primary : '#A8978A';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={title}
      style={styles.item}
    >
      <Animated.View style={{ transform: [{ translateY: lift }, { scale }] }}>
        <Ionicons name={icon} size={22} color={color} />
      </Animated.View>
      <Animated.Text numberOfLines={1} style={[styles.label, { color }]}>{title}</Animated.Text>
    </Pressable>
  );
}

/**
 * Swipe left/right anywhere on a tab to go to the next/previous tab.
 * The page follows your finger a little, then the tab switch animation takes over.
 */
function TabSwipe({ name, go, children }: { name: string; go: (name: string) => void; children: React.ReactNode }) {
  const index = tabs.findIndex((t) => t.name === name);
  const dx = useRef(new Animated.Value(0)).current;
  const nav = useRef({ index, go });
  nav.current = { index, go };

  const responder = useRef(
    PanResponder.create({
      // Only claim clearly horizontal swipes, so scrolling up/down still works.
      onMoveShouldSetPanResponder: (_, g) => {
        if (Math.abs(g.dx) < 16 || Math.abs(g.dx) < Math.abs(g.dy) * 1.8) return false;
        const next = nav.current.index + (g.dx < 0 ? 1 : -1);
        return next >= 0 && next < tabs.length;
      },
      onPanResponderTerminationRequest: () => true,
      onPanResponderMove: (_, g) => dx.setValue(g.dx * 0.35),
      onPanResponderRelease: (_, g) => {
        const next = nav.current.index + (g.dx < 0 ? 1 : -1);
        const far = Math.abs(g.dx) > 70 || Math.abs(g.vx) > 0.45;
        if (far && next >= 0 && next < tabs.length) {
          haptic.tap();
          nav.current.go(tabs[next].name);
          Animated.timing(dx, { toValue: 0, duration: 220, useNativeDriver: native }).start();
        } else {
          Animated.spring(dx, { toValue: 0, damping: 16, stiffness: 220, useNativeDriver: native }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(dx, { toValue: 0, damping: 16, stiffness: 220, useNativeDriver: native }).start();
      },
    }),
  ).current;

  return (
    <Animated.View
      {...responder.panHandlers}
      style={{
        flex: 1,
        transform: [{ translateX: dx }],
        opacity: dx.interpolate({ inputRange: [-120, 0, 120], outputRange: [0.75, 1, 0.75], extrapolate: 'clamp' }),
      }}
    >
      {children}
    </Animated.View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <GlassTabBar {...props} />}
      screenLayout={({ route, navigation, children }) => (
        <TabSwipe name={route.name} go={(n) => (navigation as { navigate: (n: string) => void }).navigate(n)}>
          {children}
        </TabSwipe>
      )}
      screenOptions={{
        headerShown: false,
        animation: 'shift', // screens glide sideways when switching tabs
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      {tabs.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title }} />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 16,
    right: 16,
    height: TAB_BAR_HEIGHT,
    borderRadius: 28,
    padding: 6,
    elevation: 10,
    shadowColor: '#5A3214',
    shadowOpacity: 0.14,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
  },
  pill: {
    position: 'absolute',
    left: 6,
    top: 0,
    bottom: 0,
    borderRadius: 22,
    backgroundColor: colors.primaryTint,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontFamily: fonts.titleMedium, fontSize: 11, lineHeight: 14 },
});
