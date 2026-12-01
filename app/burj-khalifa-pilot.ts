import type {Part} from './atlas';

/** Burj Khalifa pilot: Floors and Tour modes, mirroring the Colosseum
 * and Empire State pilots.
 *
 * Layer names and tour stops use only facts already in
 * stories/burj-khalifa.json. The poster's layer list (Spire, Upper
 * Mechanical Levels, Observation Decks, Residential Levels, Hotel
 * Floors, Office Floors, Y-Shaped Floor Plates, Buttressed Core
 * Structural System, Podium, Deep Foundation Piles) is the brief for
 * what the layers should be, not a source of facts: the poster reads
 * 828 m against 829.8 m in the story and the spire about 200 m
 * against 242.5 m in the story, so no poster figure enters the Atlas.
 *
 * Layers are vertical strata. The assignment is by system first, then
 * by the part's centre height, so it holds on both variants (Detailed
 * has separate wing tiers; Simple folds the wings into three massing
 * blocks and the crown into the massing).
 * Layer 0, Foundations: everything below ground.
 * Layer 1, Podium and lake: the podium block and the lake and fountain.
 * Layer 2, Lower wings: wing tiers up to 0.45, the Armani Hotel.
 * Layer 3, Mid wings: wing tiers 0.45 to 0.9, the residences.
 * Layer 4, Upper wings: wing tiers 0.9 to 1.5, the corporate floors,
 * At.mosphere and At the Top.
 * Layer 5, Crown and spire: the core crown, At the Top SKY, The Lounge,
 * and the spire, above 1.5.
 * The tall internal parts (curtain walls, elevator shafts, the
 * residential block) are assigned by centre height like everything
 * else. They read as the structural spine through the gaps when the
 * slices separate. */
export interface PilotLayer {
  name: string;
  label: string;
  hotspotPart: string;
  /** Optional story-verbatim text for the Floors panel, used when no
   * hotspot matches the layer. See app/pilot.ts. */
  text?: string;
}

export const BURJ_KHALIFA_LAYERS: PilotLayer[] = [
  {name: 'Foundations', label: 'FOUNDATIONS', hotspotPart: 'Piled raft foundation'},
  {name: 'Podium and lake', label: 'PODIUM AND LAKE', hotspotPart: 'Burj Khalifa Lake'},
  {name: 'Lower wings', label: 'LOWER WINGS', hotspotPart: '', text: 'The 304-room Armani Hotel, on floors 1 to 8 and 38 to 39, opened on 27 April 2010.'},
  {name: 'Mid wings', label: 'MID WINGS', hotspotPart: 'Curtain wall, wing A'},
  {name: 'Upper wings', label: 'UPPER WINGS', hotspotPart: 'Observation deck, level 124'},
  {name: 'Crown and spire', label: 'CROWN AND SPIRE', hotspotPart: 'Pinnacle pipe'},
];

/** Tour stops in narrative order: arrive at the lake and fountain,
 * read the 27 setbacks on wing A, read the glass cladding, rise to
 * At.mosphere on the 122nd floor, At the Top on the 124th, At the
 * Top SKY on the 148th, then the spire. Each name matches a hotspot
 * in stories/burj-khalifa.json, so the stop text is the hotspot text.
 * The foundation, The Lounge and the elevators stay as hotspot dots
 * in Explode mode; they are not stops. */
export const BURJ_KHALIFA_TOUR: string[] = [
  'Burj Khalifa Lake',
  'Wing A setback terraces',
  'Curtain wall, wing A',
  'At.mosphere restaurant',
  'Observation deck, level 124',
  'At the Top SKY, level 148',
  'Pinnacle pipe',
];

export const BURJ_KHALIFA_FLOOR_GAP = 0.28;

/** The gap is wider than the Empire State's 0.2: the lake makes the
 * model 1.3 units wide, so the Floors camera sits farther back and
 * the 0.27 gap between the Foundations and Podium labels (0.07 plus
 * one gap) renders as about 20 px, and the two label chips overlap.
 * At 0.28 the gap is 0.35 and the chips clear each other. The stack
 * grows to 3.81 at full separation, which the square-root pull-back
 * still fits. */

/** Layer tops for the floor-label anchors and the contact-disc
 * receivers. The bulk top of each layer, measured from the Detailed
 * model: the max top of the layer's parts EXCLUDING the tall spine
 * parts that span several layers (curtain walls, tubular fins,
 * spandrel bands, the central core curtain wall, elevator shafts,
 * the double-deck observation elevators, the service elevators, the
 * egress stairs, the residential apartments block and the core
 * middle chunk). With them included the Mid top (1.13) sits above
 * the Upper top's wing bulk and the labels crowd. The other layers'
 * tops are their parts' max tops: Lower 0.49, Upper 1.507, Crown
 * and spire 2.407, Podium and lake 0.07, Foundations 0. */
export const BURJ_KHALIFA_LAYER_TOPS = [0, 0.07, 0.49, 0.942, 1.507, 2.407];

export function burjKhalifaLayer(p: Part): number {
  if (p.system === 'foundations') return 0;
  if (p.system === 'lake') return 1;
  if (p.system === 'spire') return 5;
  const cy = (p.bounds[0][1] + p.bounds[1][1]) / 2;
  if (cy < 0) return 0;
  if (p.system === 'podium') return 1;
  if (cy < 0.07) return 1;
  if (cy < 0.45) return 2;
  if (cy < 0.9) return 3;
  if (cy < 1.5) return 4;
  return 5;
}

/** Systems hidden for a tour stop. None: hiding a whole system was the
 * bug that broke the deck stops. The three deck slabs sit inside the
 * core, and the core IS the tower above the wings (the wings end at
 * 1.093): hiding 'core', 'cladding' and 'elevators' gutted the whole
 * band from the wing tops to the spire base, so the crown and spire
 * read as floating assemblies and the slabs as discs in mid-air. The
 * live scene state proved the tower was never displaced (explode 0,
 * every part offset 0 at all seven stops); the separation was the void
 * the hiding left. The hiding is per part now, in
 * burjKhalifaConcealedParts below: only the parts that block the
 * steep top-down sightline to the slab go, and the rest of the tower
 * (core below the slab, core crown, crown cladding, spire) stays, so
 * the slab reads as one plate in an intact tower. */
export function burjKhalifaConcealedSystems(stopPart: string): string[] {
  return [];
}

/** Named parts hidden for a tour stop. Almost none: hiding is what
 * broke the deck stops. The one exception is the three thin
 * horizontal lids directly above the At.mosphere slab at stop 4
 * (the sky lobby and the two decks above it). They sit 0.002 to
 * 0.02 above the slab with nearly the same footprint, so from the
 * 50-degree camera they cover the slab's top face. Hiding them does
 * not break the tower: they are thin plates, not the vertical shell,
 * and the solid core and curtain wall bridge the band around them,
 * so the silhouette stays continuous and the disc sits on the solid
 * shaft below it. The vertical shell is never hidden: that is the
 * gap. Corporate offices stays solid: the At.mosphere disc now
 * sticks out beyond it (see the generator), so it does not cover
 * the disc's top face. */
export function burjKhalifaConcealedParts(stopPart: string): string[] {
  const lower = stopPart.toLowerCase();
  if (lower === 'at.mosphere restaurant') return ['Level 123 sky lobby', 'Observation deck, level 124', 'Observation deck, level 125'];
  if (lower === 'observation deck, level 124') return ['Observation deck, level 125'];
  return [];
}

/** Named parts ghosted for a tour stop. None. Ghosting was the
 * round-5 approach: render the shell around the deck slab
 * translucent instead of hiding it, so the tower stays continuous
 * and the slab reads through it. It does not work in this scene.
 * The per-part ghost flag was tried four ways (a separate ghost
 * texture, the green channel of the selection texture, the green
 * channel of the highlight texture, and the W channel of the
 * part-state texture with 2 for ghosted), and in every case the
 * data was confirmed in the JavaScript array yet sampled as zero
 * in the shader, while the equivalent mechanisms for the highlight
 * (R channel) and visibility (W 0/1) work. A hardcoded partGhost
 * in the vertex shader did make the parts vanish, so the shader
 * injection itself is sound; the data-driven flag never arrives.
 * The fix instead is geometric: the shell stays solid (so the
 * tower is continuous, no gap) and the At.mosphere slab carries a
 * protruding disc like the level 124 and SKY decks, whose top face
 * sticks out beyond the shell and reads as a disc. See
 * scripts/generate-burj-khalifa.mjs. The ghost infrastructure in
 * app/scene.tsx is dormant while this returns empty. */
export function burjKhalifaGhostedParts(stopPart: string): string[] {
  return [];
}
