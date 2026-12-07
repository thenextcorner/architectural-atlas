import type {Part} from './atlas';

/** Rijksmuseum pilot: Floors and Tour modes, mirroring the
 * Colosseum, Empire State, Burj Khalifa, El Castillo, Burj Al
 * Arab and Golden Gate pilots.
 *
 * Layer names and tour stops use only facts already in
 * stories/rijksmuseum.json. The ChatGPT Rijksmuseum image is a
 * static AI infographic with unverified facts and is never a
 * source: nothing from it enters the Atlas.
 *
 * The museum is a real building with real floors, so the layers
 * are its six floors, assigned by the floor id every part
 * carries (basement, ground, first, second, third, roof), which
 * holds on both variants. The layers are thin (the floor slabs
 * are 0.008 thick, the floor contents 0.08 to 0.17 tall), so the
 * gap matches the Burj Khalifa's, Burj Al Arab's and Golden
 * Gate's 0.28: a narrower gap would crowd the layer labels.
 * Layer 0, Basement: the foundation, the passage floor and the
 * museum garden. It stays at the bottom of the stack.
 * Layer 1, Ground floor: the facades, the passage, the atrium
 * courts, the entrances and the wings. The twin tower shafts
 * are ground-floor parts and top out at 0.48, so they span
 * several layers the way the Empire State's central core does.
 * Layer 2, First floor: the lower stone band, the tile
 * pictures and the first floor slab.
 * Layer 3, Second floor: the Gallery of Honour, the Night
 * Watch hall, the Great Hall, the stained glass and the
 * second floor slab.
 * Layer 4, Third floor: the upper stone band, the facade
 * sculptures and the library tower, which rises to 0.528.
 * Layer 5, Roof and towers: the roof sections, gables,
 * dormers, chimneys, skylights, tower belfries and spires. */
export interface PilotLayer {
  name: string;
  label: string;
  hotspotPart: string;
  /** Optional story-verbatim text for the Floors panel, used when no
   * hotspot matches the layer. See app/pilot.ts. */
  text?: string;
}

export const RIJKSMUSEUM_LAYERS: PilotLayer[] = [
  {name: 'Basement', label: 'BASEMENT', hotspotPart: ''},
  {name: 'Ground floor', label: 'GROUND FLOOR', hotspotPart: 'Passage vault'},
  {name: 'First floor', label: 'FIRST FLOOR', hotspotPart: ''},
  {name: 'Second floor', label: 'SECOND FLOOR', hotspotPart: 'Gallery of Honour'},
  {name: 'Third floor', label: 'THIRD FLOOR', hotspotPart: 'Library tower'},
  {name: 'Roof and towers', label: 'ROOF AND TOWERS', hotspotPart: 'West twin tower spire'},
];

/** Tour stops in narrative order: the tunnel first (the public
 * route through the building), then inside to the Gallery of
 * Honour and the Night Watch hall. Cut to these three stops in
 * Dec 2026: the tour was eight stops, and the live check after
 * the cameras and highlights fix round passed only these three,
 * so the other five were cut and stay as hotspot dots, the
 * El Castillo and Burj Al Arab pattern. Each name matches a
 * hotspot in stories/rijksmuseum.json, so the stop text is the
 * hotspot text. The removed stops are in git history (the
 * eight-stop tour is commit 5b13fbd).
 * Nine hotspots stay as hotspot dots in Explode mode; they are
 * not stops. Five are the cut tour stops (the bays, the twin
 * towers, the gables, the Asian pavilion, the library tower).
 * Four never were stops, all model-fidelity limits of the same
 * kind as the El Castillo serpent heads and the Golden Gate
 * foghorns: the stained glass windows are 0.038-wide flat
 * panels on the north facade and would read as small orange
 * rectangles, not as glass; the west atrium floor is a flat
 * plate at ground level inside the west square, covered by the
 * atrium skylight, and would read as an orange sheet, not as a
 * court; the Great Hall is the twin of the Night Watch hall
 * (the same 0.192 by 0.08 by 0.16 box at the other end of the
 * gallery) and would repeat the Night Watch stop; the gallery
 * skylight is a 0.006-thick strip on the roof and would read
 * as an orange line. */
export const RIJKSMUSEUM_TOUR: string[] = [
  'Passage vault',
  'Gallery of Honour',
  'Night Watch hall',
];

export const RIJKSMUSEUM_FLOOR_GAP = 0.28;

/** Layer tops for the floor-label anchors and the contact-disc
 * receivers. The computed tops would be out of order: the ground
 * layer tops out at 0.48 (the twin tower shafts) while the first
 * layer tops out at 0.208 and the second at 0.288, so the labels
 * would swap. The tops are the floor-slab tops instead: the
 * basement 0.006 (the foundation top), the ground 0.088 (the
 * first floor slab top), the first 0.16 (the second floor slab
 * top), the second 0.248 (the third floor slab top), the third
 * 0.35 (the facade sculptures top; the library tower spans to
 * 0.528 the way the Empire State core spans its layers), the
 * roof 0.736 (the central spire tip). At full separation the
 * labels sit at 0.006, 0.368, 0.72, 1.088, 1.47 and 2.136. */
export const RIJKSMUSEUM_LAYER_TOPS = [0.006, 0.088, 0.16, 0.248, 0.35, 0.736];

export function rijksmuseumLayer(p: Part): number {
  if (p.floor === 'basement') return 0;
  if (p.floor === 'ground') return 1;
  if (p.floor === 'first') return 2;
  if (p.floor === 'second') return 3;
  if (p.floor === 'third') return 4;
  if (p.floor === 'roof') return 5;
  return 0;
}

/** Systems hidden for a tour stop, so an interior subject reads.
 * The Gallery of Honour and the Night Watch hall sit on the
 * second floor inside the building envelope. The facades are a
 * solid shell around them and the roofs system holds the roof
 * slabs plus four solid blocks that fill the ground-floor
 * interior up to y 0.096, so from any outside camera the
 * interior reads as brick and roof. Hiding both systems opens
 * the building like a dollhouse: the slabs stay, so the hall
 * still sits on its floor with the gallery running to it, and
 * the towers stay and frame the view. The exterior stops hide
 * nothing: every exterior subject is on the outside of the
 * shell. */
export function rijksmuseumConcealedSystems(stopPart: string): string[] {
  const lower = stopPart.toLowerCase();
  if (lower === 'gallery of honour' || lower === 'night watch hall') return ['facades', 'roofs'];
  return [];
}

/** Named parts hidden for a tour stop. The interior stops hide
 * the third floor slab: it sits at y 0.24 to 0.248 directly
 * above the Gallery of Honour (top 0.176) and the Night Watch
 * hall (top 0.24), and from any elevated camera the full-width
 * plate covers both subjects. The second floor slab stays at
 * the interior stops: it is the floor the subjects sit on.
 * The passage stop hides the four parts that fill the tunnel
 * mouth and cross the arch: the main entrance block (x -0.08
 * to 0.08, y 0 to 0.112) stands in the opening in front of
 * the arch face, and the first floor slab (y 0.08 to 0.088),
 * the lower stone band (y 0.088 to 0.0992) and the second
 * floor slab (y 0.152 to 0.16) are full-width cream plates
 * that cross the mouth, the second at the arch mid-height
 * where the piers meet the curve. It also hides the Gallery
 * of Honour: the gallery box (x -1.12 to 1.12, y 0.16 to
 * 0.176) spans the full width exactly at the springing line
 * and draws across the arch, cutting the crown off from the
 * lower arch. Identified Dec 2026 by system elimination in
 * the probe: toggling Interiors off removes the band and
 * leaves the arch whole, while Facades, Atriums and Floor
 * plates off leave it in place. The atrium colonnade posts
 * are a separate element: they flank the arch and do not
 * cross it, so they stay. The arch, the vault, the facade
 * bays and the upper stone band stay. The cut bay stop used
 * to hide the passage south arch; that branch went with the
 * Dec 2026 cut to three stops and is in git history. */
export function rijksmuseumConcealedParts(stopPart: string): string[] {
  const lower = stopPart.toLowerCase();
  if (lower === 'passage vault') return ['Main entrance (south)', 'First floor slab', 'Second floor slab', 'Lower stone band', 'Gallery of Honour'];
  if (lower === 'gallery of honour' || lower === 'night watch hall') return ['Third floor slab'];
  return [];
}

/** Named parts hidden in Floors mode. None: there is no ground
 * or water part in this model, and every system is a layer of
 * the building. The museum garden is a basement-floor plate in
 * front of the building, not a layer of it, but it reads as the
 * forecourt at the bottom of the stack, so it stays. */
export function rijksmuseumFloorsHiddenParts(): string[] {
  return [];
}

/** Named parts ghosted for a tour stop. None. Ghosting does not
 * work in this scene: the per-part flag never reaches the shader
 * (see burjKhalifaGhostedParts). The shell stays solid at every
 * stop. */
export function rijksmuseumGhostedParts(stopPart: string): string[] {
  return [];
}
