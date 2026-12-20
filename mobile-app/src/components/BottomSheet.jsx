import React, { useEffect, useRef } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Animated,
  useWindowDimensions,
  Platform,
  AccessibilityInfo,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import {
  floating,
  floatingShadow,
  radius,
  spacing,
  USE_NATIVE_DRIVER,
  NAV_TOTAL_BOTTOM,
  DOCKED_SHEET_TOP_GAP,
  dockedSheetBelowHeaderPadding,
} from '../theme/layout';

/** Visible peek height when staff picks a point on the map (content + grabber). */
export const MAP_PICK_PEEK_HEIGHT = 120;

function isDockedVariant(variant) {
  return variant === 'tall' || variant === 'full' || variant === 'mapPick';
}

function sheetHeightForVariant(variant, winH, insets) {
  const bottomPad = NAV_TOTAL_BOTTOM + insets.bottom;
  const mapStripTop = 44 + insets.top;
  const headerOnly = DOCKED_SHEET_TOP_GAP + insets.top;

  switch (variant) {
    case 'full':
      return Math.max(320, winH - headerOnly - bottomPad);
    case 'tall':
      return Math.max(280, winH - mapStripTop - bottomPad);
    case 'mapPick':
      return MAP_PICK_PEEK_HEIGHT;
    case 'compact':
      return Math.min(winH * 0.34, 248);
    case 'normal':
    default:
      return winH * 0.62;
  }
}

export default function BottomSheet({
  children,
  variant = 'normal',
  banner = null,
  contentKey,
  scroll = true,
  style,
}) {
  const insets = useSafeAreaInsets();
  const { height: winH } = useWindowDimensions();
  const docked = isDockedVariant(variant);
  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(docked ? 48 : 24)).current;
  const heightAnim = useRef(new Animated.Value(sheetHeightForVariant(variant, winH, insets))).current;

  useEffect(() => {
    if (!docked) return undefined;
    const nextH = sheetHeightForVariant(variant, winH, insets);
    Animated.spring(heightAnim, {
      toValue: nextH,
      damping: 26,
      stiffness: 320,
      mass: 0.85,
      useNativeDriver: false,
    }).start();
    return undefined;
  }, [docked, heightAnim, variant, winH, insets.bottom, insets.top]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      const reduce = await AccessibilityInfo.isReduceMotionEnabled();
      if (cancelled) return;
      if (reduce) {
        fade.setValue(1);
        slide.setValue(0);
        return;
      }
      if (docked) {
        fade.setValue(1);
        slide.setValue(32);
        Animated.timing(slide, {
          toValue: 0,
          duration: 360,
          useNativeDriver: USE_NATIVE_DRIVER,
        }).start();
        return;
      }
      fade.setValue(0);
      slide.setValue(24);
      Animated.parallel([
        Animated.timing(fade, { toValue: 1, duration: 280, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(slide, { toValue: 0, duration: 280, useNativeDriver: USE_NATIVE_DRIVER }),
      ]).start();
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [contentKey, docked, fade, slide]);

  const bottomPad = floating.sheetBottom + insets.bottom;

  const floatingSheetStyle =
    variant === 'compact'
      ? {
          bottom: bottomPad,
          maxHeight: Math.min(winH * 0.34, 248),
        }
      : {
          bottom: bottomPad,
          maxHeight: winH * 0.62,
        };

  const dockedBottom = NAV_TOTAL_BOTTOM + insets.bottom;
  const dockedHeaderPad =
    docked && variant !== 'mapPick' ? dockedSheetBelowHeaderPadding(insets) : 0;

  const sheetLayoutStyle = docked
    ? {
        left: 0,
        right: 0,
        bottom: dockedBottom,
        height: heightAnim,
        maxHeight: undefined,
        borderTopLeftRadius: radius.sheet,
        borderTopRightRadius: radius.sheet,
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: 0,
      }
    : floatingSheetStyle;

  const body = scroll ? (
    <ScrollView
      style={docked ? styles.scrollFlex : undefined}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.scrollContent,
        docked ? { paddingTop: dockedHeaderPad } : null,
      ]}
    >
      {banner}
      {children}
    </ScrollView>
  ) : (
    <View
      style={[
        styles.scrollContent,
        styles.scrollFill,
        docked && styles.scrollFlex,
        docked ? { paddingTop: dockedHeaderPad } : null,
      ]}
    >
      {banner}
      {children}
    </View>
  );

  return (
    <Animated.View
      style={[
        styles.sheet,
        docked ? styles.sheetDocked : styles.sheetFloating,
        !docked && floatingShadow(false),
        sheetLayoutStyle,
        { opacity: fade, transform: [{ translateY: slide }] },
        style,
      ]}
    >
      <View style={styles.grabber} />
      {body}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    backgroundColor: colors.card,
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.screen,
    paddingBottom: spacing.screen,
    overflow: 'hidden',
    zIndex: 800,
  },
  sheetFloating: {
    left: floating.edgeH,
    right: floating.edgeH,
    borderRadius: radius.sheet,
    ...Platform.select({ web: { maxHeight: '62vh' }, default: {} }),
  },
  sheetDocked: {
    ...Platform.select({
      ios: {
        shadowColor: '#0f1f19',
        shadowOpacity: 0.12,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: -6 },
      },
      android: { elevation: 16 },
      web: {
        boxShadow: '0 -8px 32px rgba(15, 31, 25, 0.12)',
      },
      default: {},
    }),
  },
  grabber: {
    width: 38,
    height: 4,
    borderRadius: radius.grabber,
    backgroundColor: colors.line,
    alignSelf: 'center',
    marginBottom: spacing.xl,
  },
  scrollFlex: {
    flex: 1,
    minHeight: 0,
  },
  scrollContent: {
    paddingBottom: spacing.md,
    flexGrow: 1,
  },
  scrollFill: {
    flex: 1,
  },
});