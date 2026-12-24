// The map's picture per lesson (M-MAP, W5; plan terms-and-nav.md §9.5 "The idle picture per lesson", V §12 with the
// merge pass's leak check): the Up next lesson's question, never its answer. Since D-0055 each is a real 3D render
// (art/map.ts) placed as an image by its subject's box, with the level labels as HTML text over it. Pure: strings and
// lists only. tests/mo-flow checks the list of objects each picture is rendered from (`mapScene`) against the answers
// its lesson asks first (T-LEAK, §9.14): no 1s label on L2, no filled H2 before L3, no half-filled π2p before L8, no
// filled O2 before L10, no configuration before L11.
import { esc } from '../../../kit/html'
import { mapArt, SCENES, type ArtSize, type SceneObject } from '../art/map'
import type { LessonId } from '../flow'
import { LINEUP } from './model'

/** L14's pairs that show: a pair once the lesson that works it is finished. */
const shownPairs = (finished: readonly string[]) => LINEUP.filter((_, i) => finished.includes(i < 2 ? 'L4' : i < 4 ? 'L7' : i < 7 ? 'L8' : 'L9')).map((p) => p.key)
const cellsOf = (objects: readonly SceneObject[], finished: readonly string[]) => {
  const shown = shownPairs(finished)
  return objects.filter((o) => o.kind === 'cell' && shown.includes(o.pair ?? ''))
}

/** The objects a student sees in the picture: the render's list, with only the finished pairs' cells filled on L14. */
export function mapScene(id: LessonId, finished: readonly string[] = []): SceneObject[] {
  const all = SCENES[id]?.objects ?? []
  if (id !== 'L14') return all
  const shown = shownPairs(finished)
  return all.filter((o) => o.kind === 'cell' || o.pair === undefined || shown.includes(o.pair))
}

const pct = (n: number) => `${(n * 100).toFixed(3)}%`
/** A clip that keeps the cells: one outline that goes round each from the image's corner and back. */
function clipOf(cells: readonly SceneObject[]): string {
  const at = (x: number, y: number) => `${pct(x)} ${pct(y)}`
  const round = cells.flatMap((c) => {
    const [l, t, r, b] = [c.x - c.w! / 2, c.y - c.h! / 2, c.x + c.w! / 2, c.y + c.h! / 2]
    return [at(l, t), at(r, t), at(r, b), at(l, b), at(l, t), '0% 0%']
  })
  return `polygon(0% 0%, ${round.join(', ')})`
}

/** What the picture draws, as one key: a change of it is a change of picture. */
export const pictureKey = (id: LessonId, finished: readonly string[], size: ArtSize): string => [id, size, ...(id === 'L14' ? shownPairs(finished) : [])].join(' ')

/** The Up next lesson's picture, as HTML for the map's stage. `finished`: the saved ids (L14 shows only the pairs whose
 *  lessons the student has finished). `.mo-mp` is the subject's box, and the image reaches past it by its shadow. The
 *  image has no words a screen reader needs: the map's rows say what is Up next. */
export function mapPicture(id: LessonId, finished: readonly string[] = [], size: ArtSize = 'desk'): string {
  const s = SCENES[id]
  if (!s) return ''
  const [w, h] = s.size[size] as [number, number]
  const [l, t, r, b] = s.box[size] as [number, number, number, number]
  const img = (art: Parameters<typeof mapArt>[0], style = '') => `<img class="mo-mp-img" src="${esc(mapArt(art, size))}" width="${w}" height="${h}" alt="" decoding="sync" draggable="false"${style && ` style="${style}"`}>`
  let images: string
  if (id === 'L14') {
    const all = s.objects.filter((o) => o.kind === 'cell')
    const cells = cellsOf(s.objects, finished)
    if (cells.length === all.length) images = img('L14')
    else images = img('L14-empty') + (cells.length ? img('L14', `clip-path:${clipOf(cells)}`) : '')
  } else images = img(id as Parameters<typeof mapArt>[0])
  // L0's labels stand left of their rows, L3's under their levels (redesign mockup, 2026-12-24)
  const labels = Object.entries(s.labels[size]).map(([name, [x, y]]) => `<span class="mo-mp-lb" data-level="${esc(name)}" style="left:${pct(x!)};top:${pct(y!)}">${esc(name.split('-')[0]!)}</span>`).join('')
  const box = `--mp-ar:${(((r - l) * w) / ((b - t) * h)).toFixed(4)};--mp-w:${pct(1 / (r - l))};--mp-l:${pct(-l / (r - l))};--mp-t:${pct(-t / (b - t))};--mp-h:${pct(1 / (b - t))}`
  return `<div class="mo-mp" data-lesson="${id}" data-labels="${labels ? (id === 'L0' ? 'left' : 'under') : 'none'}" style="${box}"><div class="mo-mp-pic" aria-hidden="true">${images}${labels}</div></div>`
}
