import React, { Children, isValidElement, useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
  ViewStyle,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import {
  colors,
  fonts,
  glow,
  gradients,
  radius,
  shadow,
  shadowLg,
  Tint,
  tints,
} from "./theme";
import { ICONS, resolveIcon } from "./icons";
import { confirmChannel } from "./confirmChannel";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";

export type IconName = React.ComponentProps<typeof Ionicons>["name"];

/** Floating tab bar: its height and its gap above the bottom safe area. */
export const TAB_BAR_HEIGHT = 60;
export const TAB_BAR_GAP = 10;

/* ---------- Haptics ---------- */
export const haptic = {
  tap: () => {
    if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
  },
  impact: () => {
    if (Platform.OS !== "web")
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
  success: () => {
    if (Platform.OS !== "web")
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
  },
};

/* ---------- Text ---------- */
type Variant = "h1" | "h2" | "h3" | "body" | "small" | "label" | "big";
const variants: Record<Variant, TextStyle> = {
  big: { fontFamily: fonts.titleBold, fontSize: 30, color: colors.text, letterSpacing: -0.8 },
  h1: { fontFamily: fonts.title, fontSize: 27, color: colors.text, letterSpacing: -0.7 },
  h2: { fontFamily: fonts.title, fontSize: 17.5, color: colors.text, letterSpacing: -0.3 },
  h3: { fontFamily: fonts.titleMedium, fontSize: 15, color: colors.text, letterSpacing: -0.15 },
  body: { fontFamily: fonts.body, fontSize: 14.5, color: colors.text, lineHeight: 20 },
  small: { fontFamily: fonts.body, fontSize: 12.5, color: colors.muted, lineHeight: 17 },
  label: { fontFamily: fonts.bodyBold, fontSize: 11, color: colors.muted, letterSpacing: 0.6, textTransform: "uppercase" },
};

export function T({
  v = "body",
  style,
  children,
  numberOfLines,
}: {
  v?: Variant;
  style?: StyleProp<TextStyle>;
  children: React.ReactNode;
  numberOfLines?: number;
}) {
  return (
    <Text style={[variants[v], style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
}

/** Real background blur where the platform supports it from styles (web). */
export const glassWeb = (Platform.OS === "web"
  ? { backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)" }
  : {}) as ViewStyle;

/* ---------- Layout ---------- */
export function Screen({
  children,
  scroll = true,
  edges = ["top"],
  footer,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  edges?: ("top" | "bottom")[];
  footer?: React.ReactNode;
}) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={edges}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={{
            padding: 18,
            paddingBottom: TAB_BAR_HEIGHT + 120,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {Children.map(children, (c, i) =>
            isValidElement(c) ? <Rise delay={Math.min(i, 8) * 45}>{c}</Rise> : c,
          )}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, padding: 18 }}>{children}</View>
      )}
      {footer}
    </SafeAreaView>
  );
}

const nativeDriver = Platform.OS !== "web";

/** Fades and floats its content up into place when it first appears. */
export function Rise({
  children,
  delay = 0,
  distance = 14,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  distance?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.spring(v, {
      toValue: 1,
      delay,
      damping: 20,
      stiffness: 170,
      mass: 0.9,
      useNativeDriver: nativeDriver,
    }).start();
  }, [v, delay]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: v.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1, 1] }),
          transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** iOS-style large title with a small eyebrow line above it. */
export function Header({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "flex-end",
        marginBottom: 20,
        marginTop: 4,
        gap: 12,
      }}
    >
      <View style={{ flex: 1 }}>
        {subtitle ? (
          <T
            v="small"
            style={{
              fontFamily: fonts.bodyBold,
              color: colors.muted,
              marginBottom: 2,
            }}
          >
            {subtitle}
          </T>
        ) : null}
        <T v="h1">{title}</T>
      </View>
      {right}
    </View>
  );
}

/** Top bar for pushed screens: back button, centred title, optional right side. */
export function NavBar({
  title,
  subtitle,
  onBack,
  right,
  backIcon = "chevron-back",
}: {
  title: string;
  subtitle?: string;
  onBack: () => void;
  right?: React.ReactNode;
  backIcon?: IconName;
}) {
  return (
    <Row style={{ marginBottom: 16 }}>
      <IconBtn name={backIcon} onPress={onBack} />
      <View style={{ flex: 1, alignItems: "center" }}>
        {subtitle ? (
          <T v="small" style={{ fontFamily: fonts.bodyBold }}>
            {subtitle}
          </T>
        ) : null}
        <T v="h2" numberOfLines={1}>
          {title}
        </T>
      </View>
      {right ?? <View style={{ width: 38 }} />}
    </Row>
  );
}

export function Row({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[{ flexDirection: "row", alignItems: "center", gap: 10 }, style]}
    >
      {children}
    </View>
  );
}

export function Card({
  children,
  style,
  onPress,
  onLongPress,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  onLongPress?: () => void;
}) {
  const base = [styles.card, style];
  if (!onPress && !onLongPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      onLongPress={() => {
        if (onLongPress) {
          haptic.impact();
          onLongPress();
        }
      }}
      style={({ pressed }) => [base, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}

/** Glossy diagonal highlight laid over gradients so they look lit from above. */
export function Sheen({
  radius: r = 0,
  strength = 1,
}: {
  radius?: number;
  strength?: number;
}) {
  return (
    <LinearGradient
      pointerEvents="none"
      colors={gradients.sheen}
      locations={[0, 0.45, 0.7]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0.4, y: 1 }}
      style={[StyleSheet.absoluteFill, { borderRadius: r, opacity: strength }]}
    />
  );
}

/**
 * One soft light in the top-right corner of a Hero (orange on espresso, white on coloured cards).
 * Drawn at the card's measured size with a per-instance gradient id, so it renders the same on
 * Android, iOS and web (no % coordinates, no id clashes between cards on different tabs).
 */
function HeroGlow({ dark }: { dark: boolean }) {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const c = dark ? "#FF7A2E" : "#FFFFFF";
  const r = box ? Math.max(box.w, box.h) * 0.85 : 0;
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {box && (
        <Svg width={box.w} height={box.h}>
          <Defs>
            <RadialGradient id={`g${uid}`} cx={box.w} cy={0} r={r} fx={box.w} fy={0} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor={c} stopOpacity={dark ? 0.42 : 0.3} />
              <Stop offset="0.45" stopColor={c} stopOpacity={dark ? 0.14 : 0.1} />
              <Stop offset="1" stopColor={c} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x={0} y={0} width={box.w} height={box.h} fill={`url(#g${uid})`} />
        </Svg>
      )}
    </View>
  );
}

/** Big gradient card for balances and totals. Default: espresso with a warm orange glow. */
export function Hero({
  children,
  colors: stops = gradients.hero,
  style,
  onPress,
}: {
  children: React.ReactNode;
  colors?: readonly [string, string, ...string[]];
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  const dark = stops === gradients.hero;
  const body = (
    <LinearGradient
      colors={stops}
      start={{ x: 0, y: 0 }}
      end={dark ? { x: 0.3, y: 1 } : { x: 1, y: 1 }}
      style={[styles.hero, style]}
    >
      <HeroGlow dark={dark} />
      {!dark && <Sheen radius={radius.xl} strength={0.7} />}
      <View style={[styles.heroRing, dark && { borderColor: "rgba(255,255,255,0.08)" }]} pointerEvents="none" />
      {children}
    </LinearGradient>
  );
  const wrapStyle = [{ borderRadius: radius.xl }, shadowLg];
  if (!onPress) return <View style={wrapStyle}>{body}</View>;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [wrapStyle, pressed && styles.pressed]}
    >
      {body}
    </Pressable>
  );
}

/** Small label + value pair used inside Hero cards. */
export function HeroStat({
  label,
  value,
  align = "left",
}: {
  label: string;
  value: string;
  align?: "left" | "right" | "center";
}) {
  // Frosted-glass chip; `align` is kept for older callers but chips read best left-aligned.
  void align;
  return (
    <View style={[styles.glassChip, glassWeb]}>
      <Text style={styles.heroLabel} numberOfLines={1}>{label}</Text>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{
          fontFamily: fonts.title,
          color: "#fff",
          fontSize: 14.5,
          letterSpacing: -0.2,
        }}
      >
        {value}
      </Text>
    </View>
  );
}
export const heroText = {
  label: {
    fontFamily: fonts.bodyBold,
    color: "rgba(255,255,255,0.78)",
    fontSize: 12.5,
  } as TextStyle,
  amount: {
    fontFamily: fonts.titleBold,
    color: "#fff",
    fontSize: 34,
    letterSpacing: -1,
    marginTop: 2,
  } as TextStyle,
};

/* ---------- Icons ---------- */

/** iOS-Settings style icon: gradient squircle with a white glyph. Accepts saved icon values or emojis. */
export function IconTile({
  value,
  icon,
  tint = "orange",
  size = 40,
  style,
}: {
  value?: string;
  icon?: IconName;
  tint?: Tint;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const r = Math.round(size * 0.3);
  let glyph: IconName | null = icon ?? null;
  let t: Tint = tint;
  let emoji: string | null = null;
  if (value !== undefined) {
    const res = resolveIcon(value);
    if (res.kind === "ion") {
      glyph = res.icon;
      t = res.tint;
    } else emoji = res.text;
  }
  if (emoji) {
    return (
      <View
        style={[
          {
            width: size,
            height: size,
            borderRadius: r,
            backgroundColor: colors.fill,
            alignItems: "center",
            justifyContent: "center",
          },
          style,
        ]}
      >
        <Text style={{ fontSize: size * 0.52 }}>{emoji}</Text>
      </View>
    );
  }
  return (
    <LinearGradient
      colors={tints[t] as unknown as [string, string]}
      start={{ x: 0.2, y: 0 }}
      end={{ x: 0.8, y: 1 }}
      style={[
        {
          width: size,
          height: size,
          borderRadius: r,
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        },
        style,
      ]}
    >
      <Sheen radius={r} strength={0.8} />
      <Ionicons name={glyph ?? "ellipse"} size={size * 0.54} color="#fff" />
    </LinearGradient>
  );
}

/** Grid of icon tiles to choose from (values saved as "ion:<key>"). */
export function IconPicker({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 10,
        marginBottom: 18,
      }}
    >
      {options.map((k) => {
        const v = `ion:${k}`;
        const on = v === value;
        return (
          <Pressable
            key={k}
            onPress={() => {
              haptic.tap();
              onChange(v);
            }}
            style={{
              padding: 3,
              borderRadius: 17,
              borderWidth: 2.5,
              borderColor: on ? colors.primary : "transparent",
            }}
          >
            <IconTile icon={ICONS[k].icon} tint={ICONS[k].tint} size={42} />
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------- Grouped lists (iOS inset grouped) ---------- */
export function SectionLabel({
  title,
  action,
  style,
}: {
  title: string;
  action?: { label: string; onPress: () => void };
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Row
      style={[
        {
          justifyContent: "space-between",
          marginTop: 26,
          marginBottom: 10,
          paddingHorizontal: 4,
        },
        style,
      ]}
    >
      <T v="h2">{title}</T>
      {action ? (
        <Pressable onPress={action.onPress} hitSlop={10}>
          <Text
            style={{
              fontFamily: fonts.title,
              fontSize: 14,
              color: colors.primary,
            }}
          >
            {action.label}
          </Text>
        </Pressable>
      ) : null}
    </Row>
  );
}

export function ListGroup({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={[styles.card, { padding: 0, overflow: "hidden" }, style]}>
      {items.map((child, i) =>
        React.isValidElement(child)
          ? React.cloneElement(
              child as React.ReactElement<{ divider?: boolean }>,
              { divider: i > 0 },
            )
          : child,
      )}
    </View>
  );
}

export function ListRow({
  title,
  subtitle,
  value,
  valueColor,
  tile,
  onPress,
  onLongPress,
  chevron = !!onPress,
  divider,
  titleStyle,
  right,
  children,
}: {
  title: string;
  subtitle?: React.ReactNode;
  value?: string;
  valueColor?: string;
  tile?: React.ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  chevron?: boolean;
  divider?: boolean;
  titleStyle?: StyleProp<TextStyle>;
  right?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      onLongPress={
        onLongPress
          ? () => {
              haptic.impact();
              onLongPress();
            }
          : undefined
      }
      disabled={!onPress && !onLongPress}
      style={({ pressed }) => [
        { backgroundColor: pressed ? colors.fill : "transparent" },
      ]}
    >
      <Row style={{ paddingVertical: 12, paddingHorizontal: 14, gap: 12 }}>
        {tile}
        <View style={{ flex: 1, minHeight: 34, justifyContent: "center" }}>
          <T
            v="body"
            style={[{ fontFamily: fonts.titleMedium, fontSize: 14.5 }, titleStyle]}
            numberOfLines={1}
          >
            {title}
          </T>
          {typeof subtitle === "string" ? (
            <T v="small" numberOfLines={2}>
              {subtitle}
            </T>
          ) : (
            subtitle
          )}
          {children}
        </View>
        {right}
        {value !== undefined ? (
          <Text
            numberOfLines={1}
            style={{
              fontFamily: fonts.title,
              fontSize: 15,
              color: valueColor ?? colors.text,
              letterSpacing: -0.2,
              textAlign: "right",
              // Same width on every row, so progress bars underneath line up.
              minWidth: children ? 84 : undefined,
            }}
          >
            {value}
          </Text>
        ) : null}
        {chevron ? (
          <Ionicons name="chevron-forward" size={16} color={colors.chevron} />
        ) : null}
      </Row>
      {divider ? (
        <View
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            left: tile ? 66 : 14,
            height: StyleSheet.hairlineWidth,
            backgroundColor: colors.hairline,
          }}
        />
      ) : null}
    </Pressable>
  );
}

/* ---------- Controls ---------- */
export function Button({
  title,
  onPress,
  icon,
  variant = "primary",
  style,
  small,
}: {
  title: string;
  onPress: () => void;
  icon?: IconName;
  variant?: "primary" | "soft" | "ghost" | "danger" | "dark";
  style?: StyleProp<ViewStyle>;
  small?: boolean;
}) {
  const h = small ? 40 : 52;
  const padX = small ? 12 : 18;
  const r = small ? 12 : 16;
  const fg = {
    primary: "#fff",
    dark: "#fff",
    soft: colors.primaryDark,
    ghost: colors.primaryDark,
    danger: colors.danger,
  }[variant];
  const content = (
    <>
      {icon ? <Ionicons name={icon} size={small ? 16 : 19} color={fg} /> : null}
      <Text
        numberOfLines={1}
        style={{
          fontFamily: fonts.title,
          fontSize: small ? 13.5 : 15.5,
          color: fg,
          letterSpacing: -0.1,
          flexShrink: 1,
        }}
      >
        {title}
      </Text>
    </>
  );
  const press = () => {
    haptic.tap();
    onPress();
  };

  if (variant === "primary" || variant === "dark") {
    const stops = variant === "primary" ? gradients.primary : gradients.dark;
    return (
      <Pressable
        onPress={press}
        style={({ pressed }) => [
          { borderRadius: r },
          variant === "primary" && glow(),
          pressed && styles.pressed,
          style,
        ]}
      >
        <LinearGradient
          colors={stops}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.btn, { height: h, borderRadius: r, paddingHorizontal: padX }]}
        >
          <Sheen radius={r} />
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: r,
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.28)",
              },
            ]}
          />
          {content}
        </LinearGradient>
      </Pressable>
    );
  }
  const bg = {
    soft: colors.primaryTint,
    ghost: "transparent",
    danger: colors.dangerSoft,
  }[variant];
  return (
    <Pressable
      onPress={press}
      style={({ pressed }) => [
        styles.btn,
        { height: h, borderRadius: r, backgroundColor: bg, paddingHorizontal: padX },
        pressed && styles.pressed,
        style,
      ]}
    >
      {content}
    </Pressable>
  );
}

/** Round icon button (glassy white). */
export function IconBtn({
  name,
  onPress,
  color = colors.text,
  bg = "#fff",
  size = 19,
}: {
  name: IconName;
  onPress: () => void;
  color?: string;
  bg?: string;
  size?: number;
}) {
  return (
    <Pressable
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      hitSlop={8}
      style={({ pressed }) => [
        styles.iconBtn,
        bg === "#fff"
          ? [styles.iconGlass, glassWeb]
          : { backgroundColor: bg },
        pressed && styles.pressed,
      ]}
    >
      <Ionicons name={name} size={size} color={color} />
    </Pressable>
  );
}

/** Floating + button. Pass `aboveTabs` on tab screens so it clears the floating tab bar. */
export function Fab({
  onPress,
  icon = "add",
  aboveTabs,
}: {
  onPress: () => void;
  icon?: IconName;
  aboveTabs?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const bottom = aboveTabs
    ? TAB_BAR_HEIGHT + TAB_BAR_GAP + Math.max(insets.bottom, 8) + 14
    : insets.bottom + 20;
  return (
    <Pressable
      onPress={() => {
        haptic.impact();
        onPress();
      }}
      style={({ pressed }) => [
        styles.fab,
        { bottom },
        glow(),
        pressed && { transform: [{ scale: 0.92 }] },
      ]}
    >
      <LinearGradient
        colors={gradients.primary}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: 30 }]}
      />
      <Sheen radius={30} />
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            borderRadius: 30,
            borderWidth: 1,
            borderColor: "rgba(255,255,255,0.35)",
          },
        ]}
      />
      <Ionicons name={icon} size={30} color={colors.white} />
    </Pressable>
  );
}

export function Field({
  label,
  style,
  onFocus,
  onBlur,
  ...props
}: TextInputProps & { label?: string }) {
  const [focused, setFocused] = React.useState(false);
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? (
        <T v="label" style={{ marginBottom: 7, marginLeft: 4 }}>
          {label}
        </T>
      ) : null}
      <TextInput
        placeholderTextColor={colors.muted}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          focused && styles.inputFocus,
          props.multiline && { minHeight: 80, textAlignVertical: "top" },
          style,
        ]}
        {...props}
      />
    </View>
  );
}

/** iOS-style search field. */
export function SearchField({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (s: string) => void;
  placeholder: string;
}) {
  return (
    <Row
      style={{
        backgroundColor: colors.control,
        borderRadius: 12,
        paddingHorizontal: 10,
        height: 40,
        gap: 6,
        marginBottom: 14,
      }}
    >
      <Ionicons name="search" size={17} color={colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        style={{
          flex: 1,
          fontSize: 15,
          color: colors.text,
          fontFamily: fonts.body,
          paddingVertical: 0,
        }}
      />
      {value ? (
        <Ionicons
          name="close-circle"
          size={17}
          color={colors.muted}
          onPress={() => onChangeText("")}
        />
      ) : null}
    </Row>
  );
}

/** Round check like iOS Reminders. */
/** Little bounce when a checkbox is ticked. */
function CheckPop({ checked, children }: { checked: boolean; children: React.ReactNode }) {
  const [v] = useState(() => new Animated.Value(1));
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    v.setValue(checked ? 0.6 : 0.85);
    Animated.spring(v, { toValue: 1, damping: 8, stiffness: 320, useNativeDriver: nativeDriver }).start();
  }, [checked, v]);
  return <Animated.View style={{ transform: [{ scale: v }] }}>{children}</Animated.View>;
}

export function Checkbox({
  checked,
  onPress,
}: {
  checked: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      hitSlop={10}
    >
      <CheckPop checked={checked}>
      {checked ? (
        <LinearGradient
          colors={gradients.success}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.check}
        >
          <Ionicons name="checkmark" size={16} color="#fff" />
        </LinearGradient>
      ) : (
        <View
          style={[styles.check, { borderWidth: 2, borderColor: colors.chevron }]}
        />
      )}
      </CheckPop>
    </Pressable>
  );
}

export function Progress({
  value,
  color,
  height = 8,
  light,
}: {
  value: number;
  color?: string;
  height?: number;
  light?: boolean;
}) {
  const pct = Math.max(0, Math.min(1, isFinite(value) ? value : 0));
  const stops: readonly [string, string, ...string[]] = light
    ? ["#FFC08F", "#FF6A1F"]
    : color === colors.danger
      ? gradients.danger
      : color === colors.success
        ? gradients.success
        : gradients.primary;
  return (
    <View
      style={{
        height,
        borderRadius: height,
        backgroundColor: light ? "rgba(255,255,255,0.16)" : colors.fill,
        overflow: "hidden",
      }}
    >
      {pct > 0 && (
        <LinearGradient
          colors={stops}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{
            width: `${Math.max(pct * 100, 4)}%`,
            height: "100%",
            borderRadius: height,
          }}
        />
      )}
    </View>
  );
}

export function Chip({
  label,
  active,
  onPress,
  icon,
  tile,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
  icon?: IconName;
  tile?: string;
}) {
  const inner = (
    <>
      {tile ? (
        <IconTile value={tile} size={22} style={{ marginLeft: -6 }} />
      ) : null}
      {icon ? (
        <Ionicons
          name={icon}
          size={15}
          color={active ? "#fff" : colors.label2}
        />
      ) : null}
      <Text
        style={{
          fontFamily: fonts.titleMedium,
          fontSize: 13,
          color: active ? "#fff" : colors.label2,
        }}
      >
        {label}
      </Text>
    </>
  );
  return (
    <Pressable
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={({ pressed }) => [
        { borderRadius: radius.pill },
        pressed && styles.pressed,
      ]}
    >
      {active ? (
        <LinearGradient
          colors={gradients.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.chip}
        >
          <Sheen radius={radius.pill} strength={0.6} />
          {inner}
        </LinearGradient>
      ) : (
        <View
          style={[
            styles.chip,
            {
              backgroundColor: "#fff",
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: colors.hairline,
            },
          ]}
        >
          {inner}
        </View>
      )}
    </Pressable>
  );
}

/** iOS segmented control. */
export function Segment<K extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: K; label: string; icon?: IconName }[];
  value: K;
  onChange: (k: K) => void;
}) {
  const [w, setW] = useState(0);
  const idx = Math.max(0, options.findIndex((o) => o.key === value));
  const [x] = useState(() => new Animated.Value(idx));
  useEffect(() => {
    Animated.spring(x, { toValue: idx, damping: 20, stiffness: 240, mass: 0.8, useNativeDriver: Platform.OS !== "web" }).start();
  }, [idx, x]);
  const itemW = w ? (w - 6) / options.length : 0;
  return (
    <View
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={{
        flexDirection: "row",
        backgroundColor: colors.control,
        borderRadius: 13,
        padding: 3,
        marginBottom: 18,
      }}
    >
      {itemW > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              top: 3,
              bottom: 3,
              left: 3,
              width: itemW,
              borderRadius: 10,
              backgroundColor: "#fff",
              transform: [{ translateX: Animated.multiply(x, itemW) }],
            },
            shadow,
          ]}
        />
      )}
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => {
              haptic.tap();
              onChange(o.key);
            }}
            style={[
              {
                flex: 1,
                flexDirection: "row",
                gap: 6,
                paddingVertical: 9,
                borderRadius: 10,
                alignItems: "center",
                justifyContent: "center",
              },
              on && !itemW && { backgroundColor: "#fff" },
            ]}
          >
            {o.icon ? (
              <Ionicons
                name={o.icon}
                size={16}
                color={on ? colors.primary : colors.muted}
              />
            ) : null}
            <Text
              style={{
                fontFamily: fonts.title,
                fontSize: 13.5,
                color: on ? colors.text : colors.muted,
              }}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Empty({
  icon = "sparkles",
  tint = "orange",
  title,
  hint,
}: {
  icon?: IconName;
  tint?: Tint;
  title: string;
  hint?: string;
  emoji?: string;
}) {
  return (
    <View
      style={{
        alignItems: "center",
        paddingVertical: 44,
        paddingHorizontal: 24,
        gap: 8,
      }}
    >
      <IconTile icon={icon} tint={tint} size={64} style={{ marginBottom: 6 }} />
      <T v="h3">{title}</T>
      {hint ? (
        <T v="small" style={{ textAlign: "center" }}>
          {hint}
        </T>
      ) : null}
    </View>
  );
}

/** Bottom sheet: the backdrop fades, the sheet slides. */
export function Sheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = React.useState(visible);
  const [anim] = useState(() => new Animated.Value(0));
  // Keep showing the last content while the sheet animates out
  // (callers often clear their draft state the moment they close it).
  const last = React.useRef({ title, children });
  if (visible) last.current = { title, children };

  React.useEffect(() => {
    const native = Platform.OS !== "web";
    if (visible) {
      setMounted(true);
      Animated.timing(anim, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.exp),
        useNativeDriver: native,
      }).start();
    } else {
      Animated.timing(anim, {
        toValue: 0,
        duration: 200,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: native,
      }).start(({ finished }) => {
        if (finished) setMounted(false);
      });
    }
  }, [visible, anim]);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [Dimensions.get("window").height, 0],
  });

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <Animated.View
        style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: anim }]}
      >
        <Pressable style={{ flex: 1 }} onPress={onClose} />
      </Animated.View>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1, justifyContent: "flex-end" }}
        pointerEvents="box-none"
      >
        <Animated.View
          style={[
            styles.sheet,
            {
              paddingBottom: insets.bottom + 20,
              maxHeight: "90%",
              transform: [{ translateY }],
            },
          ]}
        >
          <View style={styles.grabber} />
          <Row style={{ marginBottom: 18 }}>
            <T v="h2" style={{ flex: 1, fontSize: 18 }}>
              {last.current.title}
            </T>
            <Pressable onPress={onClose} hitSlop={10} style={styles.sheetClose}>
              <Ionicons name="close" size={18} color={colors.label2} />
            </Pressable>
          </Row>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            style={{ flexGrow: 0 }}
            showsVerticalScrollIndicator={false}
          >
            {last.current.children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Cross-platform yes/no confirm (Alert buttons don't work on web). */
export function confirm(
  title: string,
  message: string,
  onYes: () => void,
  yesLabel = "Delete",
) {
  // Styled Kahel sheet (see components/ConfirmHost); system dialog only as a fallback.
  if (confirmChannel.open({ title, message, onYes, yesLabel })) return;
  if (Platform.OS === "web") {
    if (globalThis.confirm?.(`${title}\n\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: "Cancel", style: "cancel" },
    { text: yesLabel, style: "destructive", onPress: onYes },
  ]);
}

export const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    ...shadow,
  },
  pressed: { opacity: 0.88, transform: [{ scale: 0.975 }] },
  hero: { borderRadius: radius.xl, padding: 22, overflow: "hidden" },
  heroRing: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
  },
  heroLabel: {
    fontFamily: fonts.body,
    color: "rgba(255,255,255,0.68)",
    fontSize: 11.5,
    marginBottom: 2,
  },
  blob: { position: "absolute", borderRadius: 999, overflow: "hidden" },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 18,
    overflow: "hidden",
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  iconGlass: {
    backgroundColor: "rgba(255,255,255,0.72)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(30,22,16,0.08)",
  },
  glassChip: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 9,
    paddingHorizontal: 11,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.16)",
  },
  fab: {
    position: "absolute",
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    backgroundColor: colors.fill,
    borderRadius: radius.md,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.text,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  inputFocus: { borderColor: colors.primary, backgroundColor: "#fff" },
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    height: 36,
    borderRadius: radius.pill,
    overflow: "hidden",
  },
  backdrop: { backgroundColor: "rgba(30,18,10,0.4)" },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 20,
    paddingTop: 10,
  },
  sheetClose: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  grabber: {
    alignSelf: "center",
    width: 38,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.chevron,
    marginBottom: 14,
  },
});
