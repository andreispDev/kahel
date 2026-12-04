import { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, shadowLg } from '@/theme';

const PILL = 50;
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

/** Frosted-glass background: real blur on iPhone and web, soft translucent white on Android. */
function GlassBackground() {
  return (
    <View style={[StyleSheet.absoluteFill, { borderRadius: 30, overflow: 'hidden' }]}>
      {Platform.OS === 'ios' ? (
        <BlurView tint="systemChromeMaterialLight" intensity={80} style={StyleSheet.absoluteFill} />
      ) : (
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: Platform.OS === 'web' ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.94)' },
            Platform.OS === 'web' && ({ backdropFilter: 'blur(24px) saturate(180%)', WebkitBackdropFilter: 'blur(24px) saturate(180%)' } as object),
          ]}
        />
      )}
      {/* top highlight + hairline edge, like light catching glass */}
      <View style={[StyleSheet.absoluteFill, { borderRadius: 30, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(30,20,12,0.10)' }]} />
      <View style={{ position: 'absolute', top: 0, left: 20, right: 20, height: 1, backgroundColor: 'rgba(255,255,255,0.9)' }} />
    </View>
  );
}

/** Floating tab bar with a pill that glides to the selected tab. */
function GlassTabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const itemW = width / state.routes.length;
  const [x] = useState(() => new Animated.Value(0));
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
        shadowLg,
      ]}
    >
      <GlassBackground />
      <View style={{ flex: 1, flexDirection: 'row' }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {itemW > 0 && (
          <Animated.View pointerEvents="none" style={[styles.pill, { left: (itemW - PILL) / 2, transform: [{ translateX: x }] }]} />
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
  const [s] = useState(() => new Animated.Value(focused ? 1 : 0));
  useEffect(() => {
    Animated.spring(s, { toValue: focused ? 1 : 0, useNativeDriver: native, damping: 12, stiffness: 260 }).start();
  }, [focused, s]);
  const scale = s.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });
  const color = focused ? colors.primary : '#8F867E';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={title}
      style={styles.item}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Ionicons name={icon} size={23} color={color} />
      </Animated.View>
    </Pressable>
  );
}

/**
 * Swipe left/right anywhere on a tab to go to the next/previous tab.
 * The page follows your finger a little, then the tab switch animation takes over.
 */
function TabSwipe({ name, go, children }: { name: string; go: (name: string) => void; children: React.ReactNode }) {
  const index = tabs.findIndex((t) => t.name === name);
  const [dx] = useState(() => new Animated.Value(0));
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
    left: 22,
    right: 22,
    height: TAB_BAR_HEIGHT,
    borderRadius: 30,
    padding: 5,
  },
  pill: {
    position: 'absolute',
    top: 2,
    bottom: 2,
    width: PILL,
    borderRadius: 18,
    backgroundColor: colors.primaryTint,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
