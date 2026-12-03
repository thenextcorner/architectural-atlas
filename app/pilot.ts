import type {Part} from './atlas';
import {COLOSSEUM_LAYERS, COLOSSEUM_TOUR, colosseumLayer, FLOOR_GAP} from './colosseum-pilot';
import {EMPIRE_STATE_LAYERS, EMPIRE_STATE_TOUR, empireStateLayer, EMPIRE_STATE_FLOOR_GAP, EMPIRE_STATE_LAYER_TOPS, empireStateConcealedSystems, empireStateConcealedParts} from './empire-state-pilot';
import {BURJ_KHALIFA_LAYERS, BURJ_KHALIFA_TOUR, burjKhalifaLayer, BURJ_KHALIFA_FLOOR_GAP, BURJ_KHALIFA_LAYER_TOPS, burjKhalifaConcealedSystems, burjKhalifaConcealedParts, burjKhalifaGhostedParts} from './burj-khalifa-pilot';
import {EL_CASTILLO_LAYERS, EL_CASTILLO_TOUR, elCastilloLayer, EL_CASTILLO_FLOOR_GAP, EL_CASTILLO_LAYER_TOPS, elCastilloConcealedSystems, elCastilloConcealedParts, elCastilloGhostedParts, elCastilloFloorsHiddenParts} from './el-castillo-pilot';
import {BURJ_AL_ARAB_LAYERS, BURJ_AL_ARAB_TOUR, burjAlArabLayer, BURJ_AL_ARAB_FLOOR_GAP, BURJ_AL_ARAB_LAYER_TOPS, burjAlArabConcealedSystems, burjAlArabConcealedParts, burjAlArabGhostedParts, burjAlArabFloorsHiddenParts} from './burj-al-arab-pilot';
import {GOLDEN_GATE_LAYERS, GOLDEN_GATE_TOUR, goldenGateLayer, GOLDEN_GATE_FLOOR_GAP, GOLDEN_GATE_LAYER_TOPS, goldenGateConcealedSystems, goldenGateConcealedParts, goldenGateGhostedParts, goldenGateFloorsHiddenParts} from './golden-gate-pilot';
import {RIJKSMUSEUM_LAYERS, RIJKSMUSEUM_TOUR, rijksmuseumLayer, RIJKSMUSEUM_FLOOR_GAP, RIJKSMUSEUM_LAYER_TOPS, rijksmuseumConcealedSystems, rijksmuseumConcealedParts, rijksmuseumGhostedParts, rijksmuseumFloorsHiddenParts} from './rijksmuseum-pilot';

/** A building with Floors and Tour modes. The Colosseum was the first
 * pilot; the Empire State Building is the second; the Burj Khalifa is
 * the third; El Castillo is the fourth; Burj Al Arab is the fifth; the
 * Golden Gate Bridge is the sixth; the Rijksmuseum is the seventh.
 * Every other building has no pilot and keeps Explode only. */
export interface PilotLayer {
  name: string;
  label: string;
  hotspotPart: string;
  /** Optional story-verbatim text for the Floors panel, used when no
   * hotspot matches the layer (Burj Khalifa Lower wings: the Armani
   * Hotel has no hotspot of its own). Never invented: the text must
   * come verbatim from the building's story. */
  text?: string;
}

export interface Pilot {
  slug: string;
  layers: PilotLayer[];
  tour: string[];
  floorGap: number;
  layerOf(p: Part): number;
  /** Systems that are not a floor and stay hidden in Floors mode. */
  floorsHiddenSystems: string[];
  /** Optional named parts that are not a floor and stay hidden in
   * Floors mode. El Castillo hides the plaza paving and the north
   * causeway there: the paving is ground, not a layer of the
   * building, and at 3.3 times the pyramid's width it read as huge
   * empty slabs around a small stack. */
  floorsHiddenParts?: string[];
  /** Systems hidden for a tour stop, so an interior subject reads. */
  concealedSystems(stopPart: string): string[];
  /** Named parts hidden for a tour stop. */
  concealedParts(stopPart: string): string[];
  /** Named parts ghosted for a tour stop: they render as a translucent
   * shell instead of being hidden, so the building stays one
   * continuous stack and the subject still reads through the shell.
   * Currently unused: ghosting was tried for the Burj deck stops and
   * the per-part flag never reached the shader (see
   * burjKhalifaGhostedParts), so every pilot returns empty and the
   * shell stays solid. The hook stays for a future attempt. */
  ghostedParts(stopPart: string): string[];
  /** Optional explicit layer tops (model units, one per layer, lowest to
   * highest). When present the scene uses these for the floor-label
   * anchors and the contact-disc receivers instead of the max part top
   * per layer. Needed when tall spine parts span several layers: the
   * Empire State's central utility core and high-zone elevator bank are
   * centred in the Mid-floors band but top out at 2.063, so the computed
   * Mid top would sit above the Upper top and the labels would swap.
   * The Colosseum has no spanning parts and omits this. */
  layerTops?: number[];
  /** Optional Floors-mode aim offset override (world units): the base
   * offset and the extra offset at full separation. Defaults to the
   * Colosseum values (0.28 base, 0.38 slope). The Empire State stack is
   * taller and the camera farther, so the same offset lifts it fewer
   * pixels and the Foundations label lands on the caption pill. */
  floorsAim?: {base: number; slope: number};
  /** Optional Floors-mode bottom reserve override (pixels, desktop).
   * Defaults to 430. The Empire State stack is a tall thin needle, so
   * fitting it into the Colosseum reserve leaves it small; 320 gives
   * the stack about a third more height while the aim offset keeps the
   * Foundations label clear of the caption pill. */
  floorsReservedH?: number;
  /** Optional Floors-mode camera pull-back curve: maps the separation
   * amount (0 to 1) to the fit extent (0 to 1) that lerps the camera
   * from the assembled distance to the full-stack distance. Defaults to
   * the Colosseum curve, (amount - 0.3) / 0.7, which only starts pulling
   * back at 0.3. The Empire State stack is tall, so at mid separation
   * the camera has barely pulled back while the stack has already grown
   * most of its height: the Spire label clips off the top and the
   * Foundations label lands on the caption pill. The square root pulls
   * back from the start, so the stack fits at every separation. The
   * Colosseum omits this and keeps its curve. */
  floorsExtent?: (amount: number) => number;
}

const COLOSSEUM_PILOT: Pilot = {
  slug: 'colosseum',
  layers: COLOSSEUM_LAYERS,
  tour: COLOSSEUM_TOUR,
  floorGap: FLOOR_GAP,
  layerOf: colosseumLayer,
  floorsHiddenSystems: ['ruin', 'materials'],
  concealedSystems: () => [],
  concealedParts: () => [],
  ghostedParts: () => [],
};

const EMPIRE_STATE_PILOT: Pilot = {
  slug: 'empire-state',
  layers: EMPIRE_STATE_LAYERS,
  tour: EMPIRE_STATE_TOUR,
  floorGap: EMPIRE_STATE_FLOOR_GAP,
  layerOf: empireStateLayer,
  floorsHiddenSystems: [],
  concealedSystems: empireStateConcealedSystems,
  concealedParts: empireStateConcealedParts,
  ghostedParts: () => [],
  layerTops: EMPIRE_STATE_LAYER_TOPS,
  floorsAim: {base: 0.28, slope: 0.7},
  floorsReservedH: 320,
  floorsExtent: (a) => Math.sqrt(Math.max(0, Math.min(1, a))),
};

const BURJ_KHALIFA_PILOT: Pilot = {
  slug: 'burj-khalifa',
  layers: BURJ_KHALIFA_LAYERS,
  tour: BURJ_KHALIFA_TOUR,
  floorGap: BURJ_KHALIFA_FLOOR_GAP,
  layerOf: burjKhalifaLayer,
  floorsHiddenSystems: [],
  concealedSystems: burjKhalifaConcealedSystems,
  concealedParts: burjKhalifaConcealedParts,
  ghostedParts: burjKhalifaGhostedParts,
  layerTops: BURJ_KHALIFA_LAYER_TOPS,
  floorsAim: {base: 0.28, slope: 0.7},
  floorsReservedH: 320,
  floorsExtent: (a) => Math.sqrt(Math.max(0, Math.min(1, a))),
};

const EL_CASTILLO_PILOT: Pilot = {
  slug: 'el-castillo',
  layers: EL_CASTILLO_LAYERS,
  tour: EL_CASTILLO_TOUR,
  floorGap: EL_CASTILLO_FLOOR_GAP,
  layerOf: elCastilloLayer,
  floorsHiddenSystems: ['astronomy-and-orientation', 'balustrades'],
  floorsHiddenParts: elCastilloFloorsHiddenParts(),
  concealedSystems: elCastilloConcealedSystems,
  concealedParts: elCastilloConcealedParts,
  ghostedParts: elCastilloGhostedParts,
  layerTops: EL_CASTILLO_LAYER_TOPS,
};

const BURJ_AL_ARAB_PILOT: Pilot = {
  slug: 'burj-al-arab',
  layers: BURJ_AL_ARAB_LAYERS,
  tour: BURJ_AL_ARAB_TOUR,
  floorGap: BURJ_AL_ARAB_FLOOR_GAP,
  layerOf: burjAlArabLayer,
  floorsHiddenSystems: [],
  floorsHiddenParts: burjAlArabFloorsHiddenParts(),
  concealedSystems: burjAlArabConcealedSystems,
  concealedParts: burjAlArabConcealedParts,
  ghostedParts: burjAlArabGhostedParts,
  layerTops: BURJ_AL_ARAB_LAYER_TOPS,
  floorsAim: {base: 0.28, slope: 0.7},
  floorsReservedH: 320,
  floorsExtent: (a) => Math.sqrt(Math.max(0, Math.min(1, a))),
};

const GOLDEN_GATE_PILOT: Pilot = {
  slug: 'golden-gate',
  layers: GOLDEN_GATE_LAYERS,
  tour: GOLDEN_GATE_TOUR,
  floorGap: GOLDEN_GATE_FLOOR_GAP,
  layerOf: goldenGateLayer,
  floorsHiddenSystems: [],
  floorsHiddenParts: goldenGateFloorsHiddenParts(),
  concealedSystems: goldenGateConcealedSystems,
  concealedParts: goldenGateConcealedParts,
  ghostedParts: goldenGateGhostedParts,
  layerTops: GOLDEN_GATE_LAYER_TOPS,
  floorsAim: {base: 0.05, slope: 0.3},
  floorsReservedH: 320,
  floorsExtent: (a) => Math.sqrt(Math.max(0, Math.min(1, a))),
};

const RIJKSMUSEUM_PILOT: Pilot = {
  slug: 'rijksmuseum',
  layers: RIJKSMUSEUM_LAYERS,
  tour: RIJKSMUSEUM_TOUR,
  floorGap: RIJKSMUSEUM_FLOOR_GAP,
  layerOf: rijksmuseumLayer,
  floorsHiddenSystems: [],
  floorsHiddenParts: rijksmuseumFloorsHiddenParts(),
  concealedSystems: rijksmuseumConcealedSystems,
  concealedParts: rijksmuseumConcealedParts,
  ghostedParts: rijksmuseumGhostedParts,
  layerTops: RIJKSMUSEUM_LAYER_TOPS,
  floorsAim: {base: 0.05, slope: 0.3},
  floorsReservedH: 320,
  floorsExtent: (a) => Math.sqrt(Math.max(0, Math.min(1, a))),
};

const PILOTS: Record<string, Pilot> = {
  colosseum: COLOSSEUM_PILOT,
  'empire-state': EMPIRE_STATE_PILOT,
  'burj-khalifa': BURJ_KHALIFA_PILOT,
  'el-castillo': EL_CASTILLO_PILOT,
  'burj-al-arab': BURJ_AL_ARAB_PILOT,
  'golden-gate': GOLDEN_GATE_PILOT,
  rijksmuseum: RIJKSMUSEUM_PILOT,
};

export function getPilot(slug: string): Pilot | null {
  return PILOTS[slug] ?? null;
}
