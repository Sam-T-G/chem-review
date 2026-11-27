// One module on the home screen. The whole card is the link into the module.
// A card reads its saved ids through the registry's optional functions: which picture it shows, how many are
// finished, the next line and the button word. A Lewis card has none of them and looks as it always has.
import { Link, useFocusEffect } from 'expo-router'
import { useCallback, useRef, useState } from 'react'
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native'
import Animated, { Easing, FadeInDown, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'

import type { ModuleInfo } from '@/modules/registry'
import { color, font, radius, space } from '@/theme/tokens'

import { MoleculeMark } from './MoleculeMark'
import { MoMark } from './MoMark'

// The meter's curves as the MO plan gives them (C-practice terms-and-nav.md §9.2): `move` for the fill and
// `spring` for the number, the same numbers as the CSS curves in the Lewis styles. They move to the motion
// tokens in src/theme/tokens.ts when the kit's motion wave adds them (K-MOTION).
const MOVE = Easing.bezier(0.65, 0, 0.35, 1)
const SPRING = Easing.bezier(0.34, 1.56, 0.64, 1)

// on the web a transform on a piece of text inside a line needs it to be an inline block
const inline = Platform.OS === 'web' ? ({ display: 'inline-block' } as object) : null

const counted = (word: string, done: number, total: number) => (done > 0 ? `${done} of ${total} ${word} finished` : `${total} ${word}`)

/** A meter whose fill slides to the new share when the count rises while the home screen is away (a module
 *  was open), then the number pops and the next line changes. The first count read is drawn at once. */
function MovingMeter({ done, total, word, next, ready }: { done: number; total: number; word: string; next: string | null; ready: boolean }) {
  const reduced = useReducedMotion()
  const [drawn, setDrawn] = useState({ done, next })
  const [line, setLine] = useState(next)
  const settled = useRef(ready)
  const share = useSharedValue(Math.min(1, done / total))
  const track = useSharedValue(0)
  const pop = useSharedValue(1)

  const land = useCallback(
    (count: number, text: string | null) => {
      setDrawn({ done: count, next: text })
      pop.set(0.7)
      pop.set(withTiming(1, { duration: 360, easing: SPRING }))
      setTimeout(() => setLine(text), 120)
    },
    [pop],
  )
  const jump = useCallback(
    (count: number, text: string | null) => {
      share.set(Math.min(1, count / total))
      setDrawn({ done: count, next: text })
      setLine(text)
    },
    [share, total],
  )
  useFocusEffect(
    useCallback(() => {
      if (!ready) return
      if (!settled.current) {
        // the first read of the saved list: draw it as it is
        settled.current = true
        jump(done, next)
        return
      }
      if (done === drawn.done && next === drawn.next) return
      if (reduced || done < drawn.done) {
        jump(done, next)
        return
      }
      share.set(
        withTiming(Math.min(1, done / total), { duration: 600, easing: MOVE }, (finished) => {
          if (finished) scheduleOnRN(land, done, next)
        }),
      )
    }, [ready, done, next, drawn, reduced, total, share, land, jump]),
  )

  // the fill is as wide as the track and slides in from the left, so its round end keeps its shape
  const fill = useAnimatedStyle(() => ({ opacity: track.get() > 0 ? 1 : 0, transform: [{ translateX: (share.get() - 1) * track.get() }] }))
  const number = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }] }))
  const onLayout = (e: LayoutChangeEvent) => track.set(e.nativeEvent.layout.width)
  const text = counted(word, drawn.done, total)
  const [count, ...rest] = text.split(' ')

  return (
    <View style={styles.meter}>
      <View style={styles.track} onLayout={onLayout}>
        <Animated.View style={[styles.fill, styles.slide, fill]} />
      </View>
      <Text style={styles.progress}>
        {drawn.done > 0 ? (
          <>
            <Animated.Text style={[styles.progress, inline, number]}>{count}</Animated.Text> {rest.join(' ')}
          </>
        ) : (
          text
        )}
      </Text>
      {line && (
        <Animated.Text key={line} style={styles.next} entering={FadeInDown.springify().damping(20).stiffness(170)} exiting={FadeOut.duration(120)}>
          {line}
        </Animated.Text>
      )}
    </View>
  )
}

export function ModuleCard({ info, ids, ready = true, order = 0 }: { info: ModuleInfo; ids: readonly string[]; ready?: boolean; order?: number }) {
  const pressed = useSharedValue(0)
  // the card sits on a darker edge and sinks onto it while it is pressed
  const squeeze = useAnimatedStyle(() => ({ transform: [{ translateY: 5 * pressed.get() }, { scale: 1 - 0.012 * pressed.get() }] }))
  const done = info.finished ? info.finished(ids) : ids.length
  const share = Math.min(1, done / info.problems)
  const progress = counted(info.problemWord, done, info.problems)
  const next = info.next ? info.next(ids) : null
  const mark = info.mark ? info.mark(ids) : 'water'
  const label = `${info.title}. ${info.summary} ${progress}.${next ? ` ${next.replace(/\.?$/, '.')}` : ''}`

  // phones: drawing and title on one line, then the text, then a full-width button.
  // wider screens: drawing, text and button side by side.
  const wide = useWindowDimensions().width >= 640
  const meter = info.next ? (
    <MovingMeter done={done} total={info.problems} word={info.problemWord} next={next} ready={ready} />
  ) : (
    <View style={styles.meter}>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${share * 100}%` }]} />
      </View>
      <Text style={styles.progress}>{progress}</Text>
    </View>
  )
  const open = (
    <View style={[styles.open, !wide && styles.openFull]}>
      <Text style={styles.openText}>{info.action ? info.action(ids) : 'Open'}</Text>
    </View>
  )
  const picture = (size?: number) => (mark === 'water' ? <MoleculeMark size={size} /> : <MoMark mark={mark} size={size} />)

  // Link hands its props to the Pressable, and it can only merge a plain style object (an array
  // breaks on the web), so the animated style lives on the view inside.
  return (
    // the cards rise into place once, one after another, when the home screen first shows
    <Animated.View entering={FadeInDown.delay(80 * order).springify().damping(20).stiffness(170)}>
      <Link href={info.route} asChild>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={label}
          onPressIn={() => pressed.set(withSpring(1, { damping: 18, stiffness: 420 }))}
          onPressOut={() => pressed.set(withSpring(0, { damping: 11, stiffness: 260 }))}
          style={styles.hit}>
          {wide ? (
            <Animated.View style={[styles.card, styles.row, squeeze]}>
              {picture()}
              <View style={styles.body}>
                <Text style={styles.title}>{info.title}</Text>
                <Text style={styles.summary}>{info.summary}</Text>
                {meter}
              </View>
              {open}
            </Animated.View>
          ) : (
            <Animated.View style={[styles.card, styles.column, squeeze]}>
              <View style={styles.lead}>
                {picture(76)}
                <Text style={[styles.title, styles.titleNarrow]}>{info.title}</Text>
              </View>
              <Text style={styles.summary}>{info.summary}</Text>
              {meter}
              {open}
            </Animated.View>
          )}
        </Pressable>
      </Link>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  hit: { borderRadius: radius.l },
  card: {
    padding: space.l,
    borderRadius: radius.l,
    backgroundColor: color.paper,
    boxShadow: `0 6px 0 ${color.paperLip}, 0 22px 34px -18px rgba(74, 58, 140, 0.55)`,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.l, paddingHorizontal: space.xl },
  column: { gap: space.m, padding: space.xl - 4 },
  lead: { flexDirection: 'row', alignItems: 'center', gap: space.l },
  body: { flex: 1, gap: 6 },
  title: { fontFamily: font.display, fontSize: 24, lineHeight: 29, color: color.ink },
  summary: { fontFamily: font.semi, fontSize: 16, lineHeight: 23, color: color.ink2 },
  meter: { marginTop: 6, gap: 6 },
  track: { height: 10, borderRadius: 5, backgroundColor: color.tint2, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5, backgroundColor: color.mintDeep },
  progress: { fontFamily: font.extra, fontSize: 13.5, color: color.ink2 },
  slide: { position: 'absolute', left: 0, top: 0, width: '100%' },
  next: { fontFamily: font.semi, fontSize: 15, lineHeight: 21, color: color.ink },
  titleNarrow: { flex: 1 },
  open: { minHeight: 48, marginBottom: 4, paddingHorizontal: 26, borderRadius: radius.pill, backgroundColor: color.grapeDeep, boxShadow: `0 4px 0 ${color.grapeLip}`, alignItems: 'center', justifyContent: 'center' },
  openFull: { marginTop: space.xs, minHeight: 52 },
  openText: { fontFamily: font.display, fontSize: 18, color: '#ffffff' },
})
