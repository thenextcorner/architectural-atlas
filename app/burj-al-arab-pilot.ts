import type {Part} from './atlas';

/** Burj Al Arab pilot: Floors and Tour modes, mirroring the
 * Colosseum, Empire State, Burj Khalifa and El Castillo pilots.
 *
 * Layer names and tour stops use only facts already in
 * stories/burj-al-arab.json. The poster's layer list is the brief
 * for what the layers should be, not a source of facts: the poster
 * calls the hotel '7-star' where the story says it is officially
 * 5-star deluxe and the seven-star label was never used by the
 * hotel, so no poster figure enters the Atlas.
 *
 * Burj Al Arab is a sail-shaped hotel on an artificial island, not
 * a tower and not a pyramid, so the layers are vertical strata of
 * the sail and its island, not floors: the island and its piles,
 * the podium and ground floor, the lower suites, the sail with the
 * mid suites, the upper suites, and the crown with the mast. The
 * assignment is by system first, then by the part's centre height,
 * so it holds on both variants (Detailed has separate facade, mast
 * and structure systems; Simple folds them into one sail system
 * and the suites into two towers plus a spine).
 * Layer 0, Island and foundations: the island system, everything
 * at or below the plaza, the 230 piles and the private bridge.
 * The Gulf water is not a layer: it is 6.7 units wide against the
 * island's 1.4, so in Floors mode it would read as a huge empty
 * slab around a small stack, and it stays hidden there (see
 * burjAlArabFloorsHiddenParts). The scene's own ground disc is
 * the stage.
 * Layer 1, Podium and entrance: the podium system and the
 * ground-floor rooms, everything with centre height below 0.19:
 * the lobby and arrival court, the Al Mahara aquarium and its
 * submarine corridor, the other ground-floor restaurants, the
 * atrium floor and the service rooms.
 * Layer 2, Lower suites: the lower suite bands, the lower atrium
 * gallery and the water spiels, centre height 0.19 to 0.55.
 * Layer 3, The sail and mid suites: the mid suite bands, the
 * atrium columns and galleries, and the sail itself, centre
 * height 0.55 to 0.98. The twelve sail panels span the whole
 * accommodation height, so they land here by centre height and
 * read as the structural front through the gaps when the slices
 * separate, the way the Burj Khalifa curtain walls do.
 * Layer 4, Upper suites: the upper suite bands, the Royal Suite
 * and the mast base frame, centre height 0.98 to 1.42.
 * Layer 5, Crown and mast: the crown terraces, the accommodation
 * roof, Al Muntaha and the Skyview Bar, the helipad, and the mast
 * to the full 321 m, centre height above 1.42. */
export interface PilotLayer {
  name: string;
  label: string;
  hotspotPart: string;
  /** Optional story-verbatim text for the Floors panel, used when no
   * hotspot matches the layer. See app/pilot.ts. */
  text?: string;
}

export const BURJ_AL_ARAB_LAYERS: PilotLayer[] = [
  {name: 'Island and foundations', label: 'ISLAND AND FOUNDATIONS', hotspotPart: 'Island pile field'},
  {name: 'Podium and entrance', label: 'PODIUM AND ENTRANCE', hotspotPart: 'Al Mahara aquarium'},
  {name: 'Lower suites', label: 'LOWER SUITES', hotspotPart: '', text: 'Two wings spread in a V to form a vast mast, with the space between enclosed as a 180 m tall atrium.'},
  {name: 'The sail and mid suites', label: 'THE SAIL AND MID SUITES', hotspotPart: 'Sail fabric panel 01'},
  {name: 'Upper suites', label: 'UPPER SUITES', hotspotPart: 'Royal Suite'},
  {name: 'Crown and mast', label: 'CROWN AND MAST', hotspotPart: 'Mast crown'},
];

/** Tour stops in narrative order: arrive by the private bridge,
 * read the island foundations, out to the helipad, then the steel
 * mast. Each name matches a hotspot in stories/burj-al-arab.json,
 * so the stop text is the hotspot text.
 * The Al Mahara aquarium and the Royal Suite stay as hotspot dots
 * in Explode mode; they are not stops: both are small interior
 * boxes (the aquarium behind 18 cm acrylic glass inside the
 * ground floor, the suite inside the spine) that would read as red
 * blocks under the uniform highlight, the El Castillo lesson.
 * Cut 2026-12-02 (deployment d9a10f94 live check, 19:10-19:12 CET):
 * the tour was 8 stops and 5 passed live. Dropped: the dhow sail
 * (orange read after the fix round, but the pale sail plane still
 * filled the lower half of the view and the tower base sat at or
 * behind the card); the atrium (core beige, only thin orange edge
 * struts, sail plane 55 percent of the view, base completely
 * hidden); the biggest truss (a single thin orange bar, not a full
 * truss lattice, framing failed). The dropped stops stay as story
 * hotspots and hotspot dots; only the tour list changes. Known and
 * accepted: the sail-plane foreground still fills the lower half
 * of the view at the kept upper stops (Al Muntaha, helipad, mast)
 * and the tower base sits behind the card there; Dennis chose the
 * cut over a round-2 framing fix.
 * Cut 2026-12-02 (deployment 59d69e67 live check, 21:26-21:27 CET):
 * Al Muntaha dropped after two camera attempts failed live. From
 * the front the restaurant face sits nearly flush with the sail
 * curve (x -0.49 against -0.50) and foreshortens into a small
 * recessed block, and from the starboard side it still reads as
 * a flat orange panel with no depth to convey the 27 m cantilever,
 * the mast truss crossing in front of it. It stays as a story
 * hotspot and hotspot dot; only the tour list changes. */
export const BURJ_AL_ARAB_TOUR: string[] = [
  'Private bridge deck',
  'Island pile field',
  'Helipad deck',
  'Mast crown',
];

export const BURJ_AL_ARAB_FLOOR_GAP = 0.28;

/** The gap matches the Burj Khalifa's 0.28: the model is 2.487
 * tall with a 1.4-unit island, so the Floors camera sits far
 * back and a narrower gap would crowd the layer labels. The
 * stack grows to 3.887 at full separation, which the square-root
 * pull-back still fits. */

/** Layer tops for the floor-label anchors and the contact-disc
 * receivers. The bulk top of each layer, measured from the
 * Detailed model: the max top of the layer's parts EXCLUDING the
 * tall spanning parts that cross several layers (the sail panels
 * and seams, the atrium columns, the exoskeleton frames, the
 * concrete spine, the service core, the biggest truss, the lift
 * cores, the suite balconies, the wing end caps and the mast base
 * frame). With them included the Mid top would be the sail top
 * (1.53) and the labels would crowd. The other layers' tops are
 * their parts' max tops: Island and foundations 0.088, Podium and
 * entrance 0.183, Lower suites 0.523, Mid suites 0.972, Upper
 * suites 1.443, Crown and mast 2.487. */
export const BURJ_AL_ARAB_LAYER_TOPS = [0.088, 0.183, 0.523, 0.972, 1.443, 2.487];

export function burjAlArabLayer(p: Part): number {
  if (p.system === 'island') return 0;
  if (p.system === 'podium') return 1;
  const cy = (p.bounds[0][1] + p.bounds[1][1]) / 2;
  if (cy < 0.19) return 1;
  // The Lower/Mid boundary is 0.56, not 0.55: the Simple variant's
  // marble pillars sit at centre height 0.551, and at 0.55 they fell
  // into the Mid layer, leaving the Lower suites layer with no part
  // at all in Simple, so its in-canvas label never rendered (the
  // label hides when no part in the layer is visible). No Detailed
  // part has a centre in 0.55 to 0.56 (the Detailed columns sit at
  // 0.595), so the Detailed layers are unchanged.
  if (cy < 0.56) return 2;
  if (cy < 0.98) return 3;
  if (cy < 1.42) return 4;
  return 5;
}

/** Systems hidden for a tour stop, so an interior subject reads.
 * Only the sail ever hides as a system. The atrium stop hides
 * the facade and the suites: the sail is the front wall of the
 * atrium void, and the suite wings are its side walls, but the
 * wings' front faces (x -0.37) stand in front of the columns
 * (x -0.218 to 0.173) and the columns' z range overlaps the
 * wings', so from any front camera the wings occlude the
 * columns entirely (a grey-ramp render at the atrium stop
 * showed no column part as the front surface, only suites and
 * spine). The wings must go for the columns to read; the spine
 * stays as the back wall. The truss stop hides the facade too:
 * the truss is a tall frame inside the port wing, and the sail
 * is the first thing between it and any front camera. The sail
 * stop hides the suites: the suite wings' flat front faces sit
 * just behind the curved sail, and from a tour camera they win
 * the visible surface across the centre and lower tower even
 * though the sail panels are geometrically in front (a live
 * grey-ramp render showed the tower face as suites and spine,
 * not facade, and the highlight texture held the full facade
 * system). With the wings gone the sail is the front surface
 * and reads orange. The shell otherwise stays solid at every
 * stop: hiding whole systems is what broke the Burj Khalifa deck
 * stops, and no stop here needs a band of the building removed.
 * The mast, helipad, Al Muntaha, bridge and foundations stops
 * hide no system: their subjects stand outside the shell or
 * below it. */
export function burjAlArabConcealedSystems(stopPart: string): string[] {
  const lower = stopPart.toLowerCase();
  if (lower === 'atrium floor') return ['facade', 'suites'];
  if (lower === 'biggest truss') return ['facade'];
  if (lower === 'sail fabric panel 01') return ['suites'];
  return [];
}

/** Named parts hidden for a tour stop. Almost none: hiding is
 * what broke the Burj Khalifa deck stops, and the shell stays
 * solid. The exceptions are all about a subject that is buried
 * inside or below another part, the way the El Castillo inner
 * temple stops hid the chamber boxes. The bridge stop hides the
 * Gulf water: the water plane is 6.7 units wide against the
 * island's 1.4, so from any low camera it fills the frame as a
 * huge blue disc and the thin bridge deck reads as a line on it;
 * with the water gone the island and the bridge read on the
 * scene's ground disc. The foundations stop hides the island
 * platform, the top plaza, the retaining wall and the breakwater
 * boulders, and the Gulf water too: the pile field is inset
 * behind them (the platform is 1.12 wide against the piles'
 * 0.72), so from any side camera the platform edge and the
 * boulders cover the piles entirely, and the water plane at y 0
 * occludes the piles below it (they run to y -0.30) from any
 * camera above the waterline. With them gone the pile block
 * reads under the building, the basement raft still bridging
 * the 0.015 gap to the podium above it, and the honeycomb armor
 * and plug slab stay as context. The truss stop hides the port
 * wing in front of the truss: the port suites, the port
 * balconies, the port exoskeleton frame and the wing end caps
 * (one part spanning both wings at the front end). From the
 * front-port diagonal the port suites sit in front of the truss
 * in both x and z, and the end caps close the front, so the
 * truss reads only as a cutaway with the port side opened. The
 * starboard wing, the spine and the mast stay, so the building
 * keeps its shape. */
export function burjAlArabConcealedParts(stopPart: string): string[] {
  const lower = stopPart.toLowerCase();
  if (lower === 'private bridge deck') return ['Gulf water', 'Sea surface'];
  if (lower === 'island pile field') return ['Island platform', 'Island top plaza', 'Island retaining wall', 'Island breakwater boulders', 'Gulf water', 'Sea surface'];
  if (lower === 'biggest truss') return ['Port lower suites', 'Port mid suites', 'Port upper suites', 'Port suite balconies', 'Port exoskeleton frame', 'Wing end caps'];
  return [];
}

/** Named parts hidden in Floors mode. The Gulf water (Detailed)
 * and the Sea surface (Simple) are ground, not a layer of the
 * building, and the Detailed water plane is 6.7 units wide
 * against the island's 1.4: in Floors mode it read as a huge
 * empty slab around a small stack. The scene's own ground disc
 * is the stage. The private bridge stays: it is a thin arm off
 * the island layer and reads as the bridge to the mainland. */
export function burjAlArabFloorsHiddenParts(): string[] {
  return ['Gulf water', 'Sea surface'];
}

/** Named parts ghosted for a tour stop. None. Ghosting does not
 * work in this scene: the per-part flag never reaches the shader
 * (see burjKhalifaGhostedParts). The shell stays solid at every
 * stop. */
export function burjAlArabGhostedParts(stopPart: string): string[] {
  return [];
}
