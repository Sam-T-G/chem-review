// The MO module's card picture: H2's 1s diagram made of plain views, drawn the way MoleculeMark draws water
// (a 104 x 104 box scaled as one piece). Spec: the MO plan's C-practice terms-and-nav.md §9.2.
// It shows lesson 3's question before its answer: two hydrogen atoms and their two electrons waiting in a
// bank (`mo-bank`); then two empty levels between the atoms once lesson 2 is finished (`mo-bars`); then both
// electrons on the lower level once lesson 3 is finished (`mo-filled`). The levels have no labels, so the
// picture never says which level is which. The swap between states is not animated.
import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'

import type { CardMark } from '@/modules/registry'
import { color } from '@/theme/tokens'

import { Atom } from './Atom'

const SIZE = 104
const H = { r: 13, y: 60, left: 16.4, right: 87.6 }
const BAR = { x0: 37, x1: 67, low: 74, high: 40, thick: 3.4, lip: 2.7 }
const BANK = { cx: 52, cy: 92, w: 30, h: 18 }
// the electrons of a pair stand 4.8 px either side of the middle; on a level the tails cross the bar
const PAIR = 4.8
const ON_BAR = BAR.low - BAR.thick / 2 + 4.1 - 7.5

/** One dashed line from (x0, y0) to (x1, y1): 4 px dashes with 3 px gaps. */
function Dashes({ x0, y0, x1, y1 }: { x0: number; y0: number; x1: number; y1: number }) {
  const len = Math.hypot(x1 - x0, y1 - y0)
  const angle = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI
  const dashes = Math.floor((len + 3) / 7)
  return (
    <View style={[styles.line, { left: (x0 + x1) / 2 - len / 2, top: (y0 + y1) / 2 - 0.7, width: len, transform: [{ rotate: `${angle}deg` }] }]}>
      {Array.from({ length: dashes }, (_, i) => (
        <View key={i} style={[styles.dash, { left: i * 7 }]} />
      ))}
    </View>
  )
}

/** A line from a hydrogen's edge to the end of a level. */
function Link({ side, y }: { side: 'left' | 'right'; y: number }) {
  const cx = side === 'left' ? H.left : H.right
  const ex = side === 'left' ? BAR.x0 : BAR.x1
  const d = Math.hypot(ex - cx, y - H.y)
  return <Dashes x0={cx + ((ex - cx) / d) * H.r} y0={H.y + ((y - H.y) / d) * H.r} x1={ex} y1={y} />
}

function Level({ y }: { y: number }) {
  return (
    <>
      <View style={[styles.bar, styles.lip, { top: y - BAR.thick / 2 + BAR.lip }]} />
      <View style={[styles.bar, { top: y - BAR.thick / 2 }]} />
    </>
  )
}

/** An electron: a full-headed arrow, 15 px tall, butter with an ink outline, pointing up or down. */
function Electron({ x, y, down }: { x: number; y: number; down?: boolean }) {
  return (
    <View style={[styles.arrow, { left: x - 4.8, top: y - 8.2 }, down && styles.down]}>
      <View style={[styles.tri, styles.headOut]} />
      <View style={[styles.shaftOut]} />
      <View style={[styles.shaftIn]} />
      <View style={[styles.tri, styles.headIn]} />
    </View>
  )
}

export function MoMark({ mark, size = SIZE }: { mark: Exclude<CardMark, 'water'>; size?: number }) {
  const reduced = useReducedMotion()
  const bob = useSharedValue(0.5)
  // nothing for the atoms to look at on the card: their eyes rest in the middle
  const gaze = { x: useSharedValue(0), y: useSharedValue(0), on: useSharedValue(0) }
  useEffect(() => {
    if (reduced) return
    bob.set(0)
    bob.set(withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), -1, true))
  }, [bob, reduced])
  // the two electrons move together, 2 px up and down on a 3.2 s loop
  const float = useAnimatedStyle(() => ({ transform: [{ translateY: (bob.get() - 0.5) * 2 }] }))

  const filled = mark === 'mo-filled'
  const bars = mark !== 'mo-bank'
  const y = filled ? ON_BAR : BANK.cy
  return (
    <View style={{ width: size, height: size }} accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden>
      <View style={[styles.box, { transform: [{ scale: size / SIZE }], transformOrigin: 'top left' }]}>
        {bars && (
          <>
            <Link side="left" y={BAR.low} />
            <Link side="left" y={BAR.high} />
            <Link side="right" y={BAR.low} />
            <Link side="right" y={BAR.high} />
            <Level y={BAR.high} />
            <Level y={BAR.low} />
          </>
        )}
        {!filled && <View style={styles.bank} />}
        <Atom el="H" size={2 * H.r} x={H.left} y={H.y} gaze={gaze} order={1} />
        <Atom el="H" size={2 * H.r} x={H.right} y={H.y} gaze={gaze} order={3} />
        <Animated.View style={[StyleSheet.absoluteFill, float]}>
          <Electron x={BANK.cx - PAIR} y={y} />
          <Electron x={BANK.cx + PAIR} y={y} down />
        </Animated.View>
      </View>
    </View>
  )
}

// The arrow is drawn pointing up in a 9.6 x 16.4 box: an ink head and shaft, with a butter head and shaft
// inside them 1.4 px in from every edge.
const styles = StyleSheet.create({
  box: { width: SIZE, height: SIZE, borderRadius: 28, backgroundColor: color.mint, boxShadow: `0 4px 0 ${color.mintLip}` },
  line: { position: 'absolute', height: 1.4, opacity: 0.8 },
  dash: { position: 'absolute', top: 0, width: 4, height: 1.4, backgroundColor: color.ink2 },
  bar: { position: 'absolute', left: BAR.x0, width: BAR.x1 - BAR.x0, height: BAR.thick, borderRadius: BAR.thick / 2, backgroundColor: color.ink },
  lip: { backgroundColor: color.mintLip },
  bank: { position: 'absolute', left: BANK.cx - BANK.w / 2, top: BANK.cy - BANK.h / 2, width: BANK.w, height: BANK.h, borderRadius: 6, backgroundColor: color.tint2 },
  arrow: { position: 'absolute', width: 9.6, height: 16.4 },
  down: { transform: [{ rotate: '180deg' }] },
  tri: { position: 'absolute', width: 0, height: 0, borderStyle: 'solid', borderLeftColor: 'transparent', borderRightColor: 'transparent' },
  headOut: { left: 0, top: 0, borderLeftWidth: 4.8, borderRightWidth: 4.8, borderBottomWidth: 7.6, borderBottomColor: color.ink },
  headIn: { left: 2.55, top: 2.6, borderLeftWidth: 2.25, borderRightWidth: 2.25, borderBottomWidth: 3.6, borderBottomColor: color.butter },
  shaftOut: { position: 'absolute', left: 2.75, top: 6.6, width: 4.1, height: 9.8, borderRadius: 1, backgroundColor: color.ink },
  shaftIn: { position: 'absolute', left: 4.15, top: 6.1, width: 1.3, height: 8.9, backgroundColor: color.butter },
})
