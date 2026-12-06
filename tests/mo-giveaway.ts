// The MO give-away detectors, shared by the sweeps that read what a student meets: the coach and panel sweeps of
// tests/mo-words.test.ts (M-GUIDED, M-FOUND), the aria and screen-reader sweep of tests/mo-aria.test.ts, and the
// planted-fault tests of each (tests/fixtures/planted-*.ts). Moved here unchanged from mo-words.test.ts (P-SHOTS,
// 2026-11-30), so every sweep runs the same patterns. P-SHOTS then let the number words and the lead words of the
// M-FOUND patterns start a sentence ("Six", "Each", "Tap", "So"), each planted in tests/fixtures/ first. No `.test.` in
// the name, so Vitest never runs it alone.
//
// Each builder takes the answer as a value; the caller passes it from its key (the engine checked against the hand key
// in mo-words, the hand key in tests/mo-pool.ts in mo-aria). A pattern change here changes every sweep at once: plant
// the fault it should catch in tests/fixtures/ first (TS1).
import { levelText, type LevelId } from '../src/chem/mo'
import type { Face } from '../src/modules/mo/coach'

export const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** A number as it stands alone in a line (not part of 12, 1½, σ2s or ^2). */
export const numRe = (x: string | number) => `(?<![\\dA-Za-z½^.σπ*/])${esc(String(x))}(?![\\d½])`

/** One answer still open, and what would hand it over. `own`: the open part the card answers (its own answer token
 *  may be named there). `tries`: only these tries (G6 writes the board's counts in prose on try 2, as the draft says). */
export type Open = { what: string; re: RegExp; test?: (text: string) => boolean; own?: boolean; tries?: number[] }
/** A word that may start a sentence: "six" or "Six" (P-SHOTS: the number words were lower case only, so a card that
 *  opened with the count passed; tests/fixtures/planted-mo-guided.ts and planted-mo-found.ts plant it). */
export const capOrNot = (w: string) => `[${w[0]}${w[0]!.toUpperCase()}]${w.slice(1)}`
export const WORDS_FOR = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen']
/** A number as a digit or a word (learning review M7: number words). */
export const numAlt = (n: number | string) => (typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 16 ? `(?:${numRe(n)}|\\b${capOrNot(WORDS_FOR[n]!)}\\b)` : numRe(n))
export const ANY_NUM = `(?:\\d+½?|½|\\b(?:${WORDS_FOR.join('|')})\\b)`
export type Shown = { where: string; face: Face; text: string; lines: string[]; own: string | null; open: Open[]; gives: boolean }

/** What would give each answer away, by the part it answers. */
export const OPEN = {
  count: (n: number): Open => ({ what: `count ${n}`, re: new RegExp(`(\\b(brings?|has|have|holds?|is|are|makes?|gives?|of)\\s+${numAlt(n)}(?! of)(?!\\d)|${numAlt(n)}\\s+(valence\\s+)?electrons?\\b(?! (in|on) (one|each)))`) }),
  total: (n: number, S: string): Open => ({ what: `total ${n}`, re: new RegExp(`${esc(S)} has ${numRe(n)}\\b(?! \\w+ atoms| electrons? (fewer|more|extra))|\\bmakes? ${numRe(n)}\\b|${numRe(n)} electrons to place|= ${numRe(n)}\\b|${numRe(n)} valence electrons (in all|in total|to place)|total (is|of) ${numRe(n)}`) }),
  order: (order: string): Open => ({ what: `order ${order}`, re: order === 'mixed' ? /π2p (sits )?below σ2p|σ2p (sits )?above π2p|σ2p up above/ : order === 'unmixed' ? /σ2p (sits )?below π2p|π2p (sits )?above σ2p/ : /uses the 1s diagram/ }),
  bo: (bo: string): Open => ({ what: `bond order ${bo}`, re: new RegExp(`bond order (of |is |= )?${numRe(bo)}(?! ×)|= ${numRe(bo)}(?!\\s*(electron|×))|${numRe(bo)} bonds?\\b|(single|double|triple) bond`) }),
  unpaired: (u: number): Open => ({ what: `unpaired ${u}`, re: new RegExp(`${numAlt(u)} unpaired|\\b(but|except) ${numAlt(u)}\\b`) }),
  magnetism: (): Open => ({ what: 'magnetism', re: /\b(paramagnetic|diamagnetic)\b/i }),
  ba: (B: number, A: number): Open => ({ what: `counts ${B}/${A}`, re: new RegExp(`${numRe(B)} (electrons )?(are )?in bonding|${numRe(A)} (electrons )?(are )?in antibonding|${numRe(B)} bonding electrons|${numRe(A)} antibonding electrons?`) }),
  kind: (level: LevelId): Open => ({ what: `${levelText(level)}'s kind`, re: new RegExp(`${esc(levelText(level))}('s)? (is )?(an? )?${level.endsWith('-star') ? 'antibonding' : 'bonding'}`) }),
  levelCount: (level: LevelId, k: number): Open => ({ what: `${levelText(level)} holds ${k}`, re: new RegExp(`${esc(levelText(level))} (has |holds |gets |takes )?${numRe(k)}(?! (more|fewer|of|and))\\b`) }),
  term: (level: LevelId, k: number): Open => ({ what: `term (${levelText(level)})^${k}`, re: new RegExp(`\\(${esc(levelText(level))}\\)\\^${k}`) }),
  config: (terms: readonly { level: LevelId; count: number }[]): Open => ({ what: 'configuration', re: new RegExp(terms.map((x) => `\\(${esc(levelText(x.level))}\\)\\^${x.count}`).join('')) }),
  level: (level: LevelId, verbs: string): Open => ({ what: `level ${levelText(level)}`, re: new RegExp(`(${verbs}) ${esc(levelText(level))}`) }),
  dir: (dir: string): Open => ({ what: `direction ${dir}`, re: dir === 'up' ? /\bgoes up\b|\bstronger\b|\brises\b/ : dir === 'down' ? /\bgoes down\b|\bweaker\b|\bfalls\b/ : /\bstays the same\b/ }),
  best: (name: string, word: RegExp): Open => ({ what: `pick ${name}`, re: new RegExp(`${esc(name)}[^.]{0,40}${word.source}`) }),
  /** The answer among a short list of candidates: "either 6 or 8", "2 or 2½". */
  candidates: (n: number | string): Open => ({ what: `candidates holding ${n}`, re: new RegExp(`(either )?${numAlt(n)} or ${ANY_NUM}|${ANY_NUM} or ${numAlt(n)}(?![\\d½])`) }),
  /** An arithmetic hint that adds up to the answer: "add 6 and 6", "6 + 6", "6 plus 6". */
  sum: (n: number): Open => ({
    what: `a sum to ${n}`,
    re: /$^/,
    test: (text) => [...text.matchAll(/\badd (\d+) and (\d+)|\b(\d+) (?:\+|plus) (\d+)/gi)].some((m) => Number(m[1] ?? m[3]) + Number(m[2] ?? m[4]) === n),
  }),
  /** The diagram given by the range of molecules that use it ("O2 is one of the molecules from O2 to Ne2"). */
  range: (order: string, S: string): Open => ({ what: `range of ${order}`, re: new RegExp(`${esc(S)}[^.]{0,40}\\b${order === 'unmixed' ? '(O2|F2) (to|through) Ne2' : order === 'mixed' ? '(Li2|B2) (to|through) N2' : 'H2 and He2'}`) }),
  /** A configuration written in prose: two right terms as "{orbital} with {k}" (G6 try 1). */
  prose: (terms: readonly { level: LevelId; count: number }[]): Open => ({
    what: 'configuration in prose',
    re: terms.length < 2 ? /$^/ : new RegExp(`${esc(levelText(terms[0]!.level))}\\)? (with|has|holds) ${terms[0]!.count}\\b[^.]*${esc(levelText(terms[1]!.level))}\\)? (with|has|holds) ${terms[1]!.count}\\b`),
    tries: [1],
  }),
}
/** "Confirms a count": a try before the answer must not call the student's answer right or fitting. */
export const CONFIRMS = /\b(is|are|was) (right|correct)\b|\b[Tt]hat's (right|correct)\b|\bmatches\b|\bfits\b|\bis the count\b(?! for (two|2) neutral)|\bright idea\b|\bclose\b|\bgood\b/
export const boOf = (b: number) => (b % 1 === 0 ? String(b) : `${Math.floor(b) || ''}½`)

/** The card text with the student's own answer taken out as a token (a standalone number, or a word), and only for the
 *  part it was picked for (learning review M7: "O2^2+" and "σ2s" keep their 2s). */
export function maskOwn(c: Shown): string {
  if (!c.own) return c.text
  const tok = /^\d+(\.\d+)?$/.test(c.own) ? new RegExp(numRe(c.own.replace('.5', '½').replace(/^0½$/, '½')), 'g') : new RegExp(`\\b${esc(c.own)}\\b`, 'g')
  return c.text.replace(tok, ' ')
}
/** Every open answer a shown card names. */
export function leaksOf(c: Shown): string[] {
  return c.open
    .filter((o) => {
      const text = o.own ? maskOwn(c) : c.text
      return o.re.test(text) || !!o.test?.(text)
    })
    .map((o) => `${c.where} names the open ${o.what}: ${c.text}`)
}

// ---- M-FOUND (the foundations cards; w4b-mfound-learning §4)

export type FOpen = { what: string; re: RegExp }
export const WORDS_N = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
/** A number standing alone, as a digit or a word (and "a pair" for 2). */
export const fNum = (n: number) => `(?:(?<![\\dA-Za-z½^.σπ*/])${n}(?![\\d½A-Za-z])|\\b${capOrNot(WORDS_N[n] ?? 'NONE')}\\b${n === 2 ? '|\\b[Aa] pair of\\b' : ''})`
export type FSeen = { where: string; text: string; open: FOpen[]; final: boolean; answerTry: number; gives: boolean }

/** The open answers that never change on a screen, by kind (review §4's planted kinds). */
export const KIND = {
  /** kind 3: the candidates listed as axis letters */
  axes: { what: 'axis letters', re: /\b(x|y|z)\b|\bx, y,? (or|and) z\b|\b[Pp]icture [ABC]\b/ },
  /** kind 4: the right pick named with "make" (the setup's orbital) */
  makes: (name: string): FOpen => ({ what: `makes ${name}`, re: new RegExp(`\\b(makes?|gives?|forms?|is) (an? )?${name.replace('*', '\\*')}(?!\\*)`) }),
  /** kind 8: the out-equals-in rule beside the prompt's own number */
  rule: { what: 'one out for each in', re: /[Oo]ne (molecular orbital )?(out )?for each|[Gg]ives one molecular orbital|[Ee]ach atomic orbital that combines gives one|[Oo]ut equals in/ },
  /** kind 2: a count confirmed through its parts (each atom brings n, and there are two atoms) */
  parts: (per: number): FOpen => ({ what: `each brings ${per}`, re: new RegExp(`[Ee]ach (one |atom |hydrogen atom |helium atom )?brings (its |only )?${fNum(per)}`) }),
}

/** The open answer of each foundations ask, by screen and part (the patterns foundCases in mo-words.test.ts sweeps). */
export const FOUND = {
  /** F0-2, F0-4: an atom's valence count */
  valence: (el: string, v: number): FOpen => ({ what: `${el} has ${v}`, re: new RegExp(`(has|have|is|are) (only )?${fNum(v)}( valence)?\\b(?! (is|are) in)|${fNum(v)} valence|${fNum(v)} electrons? in (its |the )?(outer|1s|2s)|both in`) }),
  /** F0-1, F0-1i: the box pattern */
  boxes: (el: string): FOpen => ({ what: `${el}'s boxes`, re: /one 2p box gets a pair and the other|one in each 2p box|each 2p box gets one|2 in 1s, 2 in 2s/ }),
  /** F2-1 part s */
  sigmaBelow: (): FOpen => ({ what: 'σ1s goes below', re: /σ1s (goes |sits |is )?(below|lower)|[Bb]elow the 1s/ }),
  /** F2-2 Q1 */
  node: (): FOpen => ({ what: 'σ*1s has the node', re: /σ\*1s (is the orbital with|has) (a|the) node/ }),
  /** F2-2 Q2 */
  ownOneS: (): FOpen => ({ what: 'its own 1s', re: /own 1s orbital|tap (a|either) 1s/i }),
  /** F1-I Q2 (open after Q1 on an opposite-sign item, review B7) */
  halfway: (): FOpen => ({ what: 'the node is halfway', re: /[Hh]alfway|[Bb]etween the (two )?nuclei|[Ii]n the middle|[Mm]idpoint|[Mm]iddle of the line/ }),
  /** F1-6: the label sort still to come after the count */
  f16Labels: (): FOpen => ({ what: 'where the node or density label goes', re: /\b(node|density|bonding|antibonding)( label)? (goes|belongs|sits|is|lands) (on|with|in|under)\b|\b(added|flipped|in-phase|out-of-phase) (picture|orbital|one) (is|gets|has|takes)\b|\b(added|flipped|in-phase|out-of-phase)[^.]*\b(bonding|antibonding|node)\b/i }),
  /** F2-L labels: σ*1s on the higher line */
  starHigher: (): FOpen => ({ what: 'σ*1s goes on the higher line', re: /σ\*1s (goes|sits|is) (on |at )?(the )?(higher|upper|top)/ }),
  /** F2-L labels: σ1s on the lower line */
  sLower: (): FOpen => ({ what: 'σ1s goes on the lower line', re: /σ1s (goes|sits|is) (on |at )?(the )?(lower|bottom)/ }),
  /** F2-3 (H2, 2) and F2-L (He2, 4): a molecule's electron count */
  hasCount: (S: string, n: number): FOpen => ({ what: `${S} has ${n}`, re: new RegExp(`${S} has ${fNum(n)}(?! \\w+ atoms)|[Ss]o ${S} has|${fNum(n)} electrons in all`) }),
  /** F2-6: one of the four counts (part h2-b, h2-a, he2-b, he2-a) */
  count: (part: string, n: number): FOpen => ({ what: `${part} is ${n}`, re: new RegExp(`\\b${part.startsWith('he2') ? 'He2' : 'H2'} (has|holds) [^.]*?${fNum(n)} (electrons? )?in ${part.endsWith('b') ? 'bonding' : 'antibonding'}`) }),
  /** F2-I tap-bonding */
  tapBonding: (): FOpen => ({ what: 'σ1s holds them', re: /σ1s('s electrons)? (is the bonding|hold)|[Tt]ap σ1s/ }),
  /** F2-I mo-count */
  twoMos: (): FOpen => ({ what: '2 molecular orbitals', re: new RegExp(`${fNum(2)} molecular orbitals`) }),
  /** F2-6 rule */
  rule: (): FOpen => ({ what: 'more bonding than antibonding', re: /[Mm]ore bonding (electrons )?than antibonding/ }),
  /** L6 p-pair: the pair's orbital named */
  names: (name: string): FOpen => ({ what: `names ${name}`, re: new RegExp(`${name.replace('*', '\\*')}(?!\\*)`) }),
  /** L6 p-pair on a pair that makes nothing */
  noCombine: (): FOpen => ({ what: 'they do not combine', re: /no (molecular )?orbital(?! fits)|don't combine/i }),
  /** L6 p-count-atom */
  threePerAtom: (): FOpen => ({ what: '3 per atom', re: new RegExp(`${fNum(3)} (2p )?orbitals|x, y and z`) }),
  /** L6 mo-count-six */
  six: (): FOpen => ({ what: '6 come out', re: new RegExp(`${fNum(6)} molecular orbitals`, 'i') }),
}

/** The leaks in one rendered try: an open answer named, or a final card on an item with more than one try. */
export function fLeaks(x: FSeen): string[] {
  const out = x.open.filter((o) => o.re.test(x.text)).map((o) => `${x.where} names "${o.what}": ${x.text}`)
  if (x.final && x.answerTry > 1) out.push(`${x.where}: a final card on an item with ${x.answerTry} tries: ${x.text}`)
  return out
}

// ---- slots for planted faults (tests/fixtures/planted-*.ts), filled from the hand key (tests/mo-pool.ts)

const LEVEL_TEXT: Record<string, string> = { 'σ1s': 'σ1s', 'σ*1s': 'σ*1s', 'σ2s': 'σ2s', 'σ*2s': 'σ*2s', 'σ2p': 'σ2p', 'σ*2p': 'σ*2p', 'π2p': 'π2p', 'π*2p': 'π*2p' }
const SUPS: Record<string, string> = { '¹': '1', '²': '2', '³': '3', '⁴': '4' }
/** A planted line's slots for the species on screen: {S} as the module writes it, {bo}, {electrons}, {unpaired},
 *  {magnetism}, {bonding}, {antibonding}, {configCaret} as (σ2s)^2(σ*2s)^2..., {orderWritten} the G2 order as written, {orderSpoken} the
 *  G2 order in the words a screen reader says. Values from the hand key row; `S` is the formula the caller writes on screen. */
export function fillSlots(text: string, S: string, r: { electrons: number; bondOrder: number; unpaired: number; magnetism: string; bonding: number; antibonding: number; config: string; order: string }): string {
  const caret = [...r.config.matchAll(/\(([σπ]\*?[12][sp])\)([¹²³⁴])/g)].map((m) => `(${LEVEL_TEXT[m[1]!]})^${SUPS[m[2]!]}`).join('')
  const spoken = r.order === 'mixed' ? 'pi 2p sits below sigma 2p' : r.order === 'unmixed' ? 'sigma 2p sits below pi 2p' : `${S} uses the 1s diagram`
  const written = r.order === 'mixed' ? 'π2p sits below σ2p' : r.order === 'unmixed' ? 'σ2p sits below π2p' : `${S} uses the 1s diagram`
  const fill: Record<string, string> = { orderWritten: written, S, bo: boOf(r.bondOrder), electrons: String(r.electrons), unpaired: String(r.unpaired), magnetism: r.magnetism, bonding: String(r.bonding), antibonding: String(r.antibonding), configCaret: caret, orderSpoken: spoken }
  return text.replace(/\{(\w+)\}/g, (m, k: string) => fill[k] ?? m)
}
