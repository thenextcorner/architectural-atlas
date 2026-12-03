import type {Part} from './atlas';

/** Golden Gate Bridge pilot: Floors and Tour modes, mirroring the
 * Colosseum, Empire State, Burj Khalifa, El Castillo and Burj Al
 * Arab pilots.
 *
 * Layer names and tour stops use only facts already in
 * stories/golden-gate.json. The poster's layer list is the brief
 * for what the layers should be, not a source of facts: the
 * poster note flags only that some figures are approximate, and
 * no poster figure enters the Atlas.
 *
 * A suspension bridge is not a tower and not a pyramid, so the
 * layers are structural systems, not floors: the foundations,
 * anchorages and approaches at the ground, the deck and roadway,
 * the stiffening truss and its bracing, the two Art Deco towers,
 * and the main cables with their suspenders. The assignment is by
 * system, so it holds on both variants (Detailed has separate
 * cable-bands and roadway-markings systems; Simple folds them
 * into the main-cables and deck systems).
 * Layer 0, Foundations, anchorages and approaches: the tower
 * piers and fender, the anchorages, the Fort Point arch and
 * approach viaducts, and the toll plaza. All of it sits at
 * ground level, so it stays at the bottom of the stack.
 * Layer 1, Deck and roadway: the roadway decks, the walkways
 * and railings, the roadway markings, and the maintenance
 * traveler cabs that ride under the deck.
 * Layer 2, Stiffening truss and bracing: the side trusses, the
 * floor beams, and the lateral and diagonal bracing retrofitted
 * in 1953 to 1954.
 * Layer 3, The towers: both Art Deco towers, north and south.
 * They span the full height of the model (y 0.007 to 0.210),
 * so they land here by system, not by centre height, the way
 * the Burj Al Arab sail panels land in the Mid layer.
 * Layer 4, Main cables and suspenders: the two main cables,
 * the cable bands, and the suspender ropes. The cables drape
 * from the anchorages over the towers, so they too land here
 * by system. */
export interface PilotLayer {
  name: string;
  label: string;
  hotspotPart: string;
  /** Optional story-verbatim text for the Floors panel, used when no
   * hotspot matches the layer. See app/pilot.ts. */
  text?: string;
}

export const GOLDEN_GATE_LAYERS: PilotLayer[] = [
  {name: 'Foundations, anchorages and approaches', label: 'FOUNDATIONS AND ANCHORAGES', hotspotPart: 'South anchorage main block'},
  {name: 'Deck and roadway', label: 'DECK AND ROADWAY', hotspotPart: 'Art Deco light standards, suspended span'},
  {name: 'Stiffening truss and bracing', label: 'STIFFENING TRUSS AND BRACING', hotspotPart: 'Lateral bracing retrofit, south half'},
  {name: 'The towers', label: 'THE TOWERS', hotspotPart: 'South tower west leg, lower tier section'},
  {name: 'Main cables and suspenders', label: 'MAIN CABLES AND SUSPENDERS', hotspotPart: 'East main span cable'},
];

/** Tour stops in narrative order: the towers first (the subject
 * of the postcard), then the cables that hold the deck, then the
 * Art Deco details, the fender, the Fort Point arch, the
 * anchorage, and the light standards. Each name matches a
 * hotspot in stories/golden-gate.json, so the stop text is the
 * hotspot text.
 * Three hotspots stay as hotspot dots in Explode mode; they are
 * not stops, all model-fidelity limits of the same kind as the
 * El Castillo serpent heads and the Burj Al Arab atrium:
 * the foghorns are a 0.003-unit part at the south tower base
 * and would read as a red speck; the 1953 to 1954 retrofit is
 * a flat plane at exactly y 0.070 under the deck and would read
 * as an orange sheet, not as bracing; the movable median barrier
 * is a 0.001-thick hairline down the middle of the roadway and
 * would read as a one-pixel line at any framing that shows the
 * deck. */
export const GOLDEN_GATE_TOUR: string[] = [
  'South tower west leg, lower tier section',
  'East main span cable',
  'South tower chevron ornament, level 1',
  'South tower fender, base ring',
  'Fort Point arch, east rib',
  'South anchorage main block',
  'Art Deco light standards, suspended span',
];

export const GOLDEN_GATE_FLOOR_GAP = 0.28;

/** The gap matches the Burj Khalifa's and Burj Al Arab's 0.28:
 * the layers are thin (the deck is 0.003 thick, the truss
 * 0.006), so a narrower gap would crowd the layer labels, and
 * the stack grows to 0.208 plus 4 times 0.28 at full separation,
 * which still fits the wide viewport. */

/** Layer tops for the floor-label anchors and the contact-disc
 * receivers. The max top of each layer's parts: Foundations,
 * anchorages and approaches 0.094 (the Fort Point approach
 * viaduct deck), Deck and roadway 0.077, Stiffening truss and
 * bracing 0.076, The towers 0.210, Main cables and suspenders
 * 0.208. Explicit tops are needed because the computed tops
 * would be out of order: the approaches top out above the deck
 * and the truss, so the labels would swap without them. The
 * labels ride their lifted layers, so at full separation they
 * sit at 0.094, 0.357, 0.636, 1.05 and 1.328. */
export const GOLDEN_GATE_LAYER_TOPS = [0.094, 0.077, 0.076, 0.210, 0.208];

export function goldenGateLayer(p: Part): number {
  if (p.system === 'tower-piers' || p.system === 'anchorages' || p.system === 'fort-point' || p.system === 'toll-plaza') return 0;
  if (p.system === 'deck' || p.system === 'roadway-markings' || p.system === 'maintenance-access') return 1;
  if (p.system === 'stiffening-truss') return 2;
  if (p.system === 'north-tower' || p.system === 'south-tower') return 3;
  if (p.system === 'main-cables' || p.system === 'cable-bands' || p.system === 'suspenders') return 4;
  return 0;
}

/** Systems hidden for a tour stop, so an interior subject reads.
 * None: every Golden Gate stop is an exterior subject, and the
 * shell stays solid at every stop. Hiding whole systems is what
 * broke the Burj Khalifa deck stops. */
export function goldenGateConcealedSystems(stopPart: string): string[] {
  return [];
}

/** Named parts hidden for a tour stop. None: no Golden Gate
 * subject is buried inside or below another part, and there is
 * no water plane in this model to swallow a low frame (the
 * Burj Al Arab bridge and foundations stops hid the Gulf water
 * for exactly that reason; the Golden Gate has no water part). */
export function goldenGateConcealedParts(stopPart: string): string[] {
  return [];
}

/** Named parts hidden in Floors mode. None: there is no ground
 * or water part in this model, and every system is a layer of
 * the bridge. */
export function goldenGateFloorsHiddenParts(): string[] {
  return [];
}

/** Named parts ghosted for a tour stop. None. Ghosting does not
 * work in this scene: the per-part flag never reaches the shader
 * (see burjKhalifaGhostedParts). The shell stays solid at every
 * stop. */
export function goldenGateGhostedParts(stopPart: string): string[] {
  return [];
}
