import type {Part} from './atlas';

/** El Castillo pilot: Floors and Tour modes, mirroring the Colosseum,
 * Empire State and Burj Khalifa pilots.
 *
 * Layer names and tour stops use only facts already in
 * stories/el-castillo.json. The poster's layer list is the brief for
 * what the layers should be, not a source of facts: the poster reads
 * 24 m against 30 m in the story (24 m of pyramid plus 6 m of summit
 * temple), starts in the 8th century while the visible pyramid dates
 * to about 900 to 1000 CE, and presents the 365-step count as fact
 * where the story calls it a possible reading, so no poster figure
 * enters the Atlas.
 *
 * El Castillo is a stepped pyramid, not a tower, so the layers are
 * terraces, not floors: the ground and the cenote below it, the base
 * and plaza, three bands of terraces, and the summit temple. The
 * assignment is by system first, then by the part's centre height,
 * so it holds on both variants (Detailed has separate terrace shells
 * and decks; Simple folds them into one terraces system and the
 * serpent sculpture into the balustrades).
 * Layer 0, Cenote and bedrock: the limestone bedrock and the water
 * filled cenote below it, everything below ground.
 * Layer 1, Basal plinth: the 55.3 m square plinth the pyramid stands
 * on. The plaza paving and the north causeway are not a layer of the
 * building: the paving is 3.3 times wider than the pyramid, so in
 * Floors mode it reads as huge empty slabs around a small stack, and
 * it stays hidden there (see elCastilloFloorsHiddenParts). The scene's
 * own ground disc is the stage.
 * Layer 2, Lower terraces: terraces I to III, the lower stair
 * flights, the lower balustrade ramps and the serpent heads.
 * Layer 3, Middle terraces: terraces IV to VI, the middle flights,
 * the plumed serpent bodies and the equinox shadow band.
 * Layer 4, Upper terraces: terraces VII to IX and the upper flights.
 * Layer 5, Summit temple: the Temple of Kukulcan, the summit floor
 * plate and the 365th step capstone.
 * The inner substructure (the buried earlier pyramid and its temple)
 * is assigned by centre height like the Burj and Empire State spine
 * parts: it stays buried inside the terrace cores when the layers
 * separate, which is honest, a vertical slice cannot reveal a temple
 * sealed inside the pyramid. It is a Tour subject instead, where the
 * outer shell hides and the inner pyramid stands revealed. It cannot
 * be its own top layer: it is 1.7 units tall starting at ground level,
 * so no uniform gap lifts it clear of the summit temple without
 * interleaving the two. */
export interface PilotLayer {
  name: string;
  label: string;
  hotspotPart: string;
  /** Optional story-verbatim text for the Floors panel, used when no
   * hotspot matches the layer. See app/pilot.ts. */
  text?: string;
}

export const EL_CASTILLO_LAYERS: PilotLayer[] = [
  {name: 'Cenote and bedrock', label: 'CENOTE AND BEDROCK', hotspotPart: 'Cenote water body'},
  {name: 'Basal plinth', label: 'BASAL PLINTH', hotspotPart: '', text: 'The visible pyramid is 24 m high plus a 6 m summit temple, 30 m total, on a 55.3 m square base of nine square terraces, with stairways up all four sides.'},
  {name: 'Lower terraces', label: 'LOWER TERRACES', hotspotPart: 'Lower flight, north stair'},
  {name: 'Middle terraces', label: 'MIDDLE TERRACES', hotspotPart: 'Equinox shadow band'},
  {name: 'Upper terraces', label: 'UPPER TERRACES', hotspotPart: '', text: 'The stairways, the terraces, and the summit temple together make the pyramid itself a count of the solar year.'},
  {name: 'Summit temple', label: 'SUMMIT TEMPLE', hotspotPart: 'North wall, west of doorway'},
];

/** Tour stops, cut to the stops that read (Dec 2026). The tour was
 * nine stops; two camera fix rounds failed the live check, and the
 * limit is the model, not the cameras: small subjects read as red
 * blocks under the uniform highlight. The cut keeps the three stops
 * whose subject reads as the named thing, in narrative order: climb
 * the 91 steps, stand before the summit temple, end below the
 * pyramid at the cenote. The bone rows were cut in a second pass:
 * they read as two flat red bars floating with no back wall, the
 * camera sitting inside the model, so they did not meet the cut
 * bar either.
 * Dropped: the serpent heads (tiny red blobs, no snout, eyes or
 * fangs in all three live checks); the equinox shadow band (the
 * markers are rectangles while the card says seven triangles, and
 * the band is one slab); the 365th step capstone (reads as a broad
 * multi-tier surface, not one distinct step); the Chac Mool (a weak
 * first-check pass, then failed twice with the identical camera, so
 * the pass was lenient, not the camera); the Red Jaguar (reads as a
 * generic blocky animal, not a jaguar); the bone rows (two flat red
 * bars floating, no back wall, camera inside the model). Each name
 * matches a hotspot in stories/el-castillo.json, so the stop text
 * is the hotspot text. The dropped stops stay as story hotspots
 * and hotspot dots; only the tour list changes. The azimuth
 * sightline stays as a hotspot dot in Explode mode; it is a flat
 * ground line, not a stop. */
export const EL_CASTILLO_TOUR: string[] = [
  'Lower flight, north stair',
  'North wall, west of doorway',
  'Cenote water body',
];

export const EL_CASTILLO_FLOOR_GAP = 0.5;

/** Layer tops for the floor-label anchors and the contact-disc
 * receivers. The bulk top of each layer, measured from the Detailed
 * model: the max top of the layer's parts EXCLUDING the tall spanning
 * parts that cross several layers (the balustrade ramps, the plumed
 * serpent bodies, the equinox shadow band, the stair spine cores and
 * the inner-substructure spine parts) and the astronomy markers
 * (the equinox sun path arc tops out at 3.85 and is hidden in Floors
 * mode). With them included the Lower top would be the ramp top
 * (1.063) and the Middle top the serpent body top (1.77), and the
 * labels would crowd. The other layers' tops are their parts' max
 * tops: Base and plaza 0.0696, Lower terraces 0.6864, Middle
 * terraces 1.3032, Upper terraces 1.92, Summit temple 2.404.
 * Layer 0 anchors to the bedrock BOTTOM (-0.392), not its top (0):
 * the foundation and the plinth are both flat and adjacent, so at
 * the top the two label chips sat 0.45 units apart and overlapped.
 * The bottom anchor clears the plinth chip. The side effect is the
 * layer-1 contact disc sits under the ground disc instead of on it;
 * the real shadow map still grounds the plinth. */
export const EL_CASTILLO_LAYER_TOPS = [-0.392, 0.0696, 0.6864, 1.3032, 1.92, 2.404];

export function elCastilloLayer(p: Part): number {
  if (p.system === 'foundation-hydrology') return 0;
  if (p.system === 'astronomy-and-orientation') return 0;
  if (p.system === 'summit-temple') return 5;
  if (p.name === 'Summit floor plate' || p.name === 'Summit platform slab' || p.name === 'Final step capstone (the 365th step)') return 5;
  if (p.system === 'base-platforms') return 1;
  const cy = (p.bounds[0][1] + p.bounds[1][1]) / 2;
  if (cy < 0.6864) return 2;
  if (cy < 1.3032) return 3;
  if (cy < 1.92) return 4;
  return 5;
}

/** Systems hidden for a tour stop, so an interior subject reads. The
 * three inner-temple stops hide the whole outer pyramid (terrace
 * shells and decks, stairways, balustrades, serpent sculpture and
 * the summit temple), leaving the buried inner pyramid standing on
 * the plaza with its temple on top: a temple over a temple, the way
 * the Empire State lobby stops hide the tower envelope so the room
 * reads. The exterior stops hide the inner-substructure system as
 * well: the orange inner pyramid shows through the open north
 * stairwell and across the temple's lower and side edges, dominating
 * the centre of the steps frame and cutting the temple into a
 * cutaway block, and it is fully buried inside the outer pyramid
 * (its rings top out at 1.36 against the outer pyramid's 2.4, and
 * its widest ring is 1.29 half-width against the base's 2.2), so
 * hiding it leaves the outer shell solid with no visible gap; the
 * only part outside the base is the small tunnel portal frame at
 * ground level, which is invisible in the wide exterior framing.
 * The cenote stop does not hide it: the water is the subject there
 * and the live check did not flag the inner pyramid in that frame.
 * Every stop except the cenote also hides the foundation (bedrock,
 * limestone cap, cenote water and shaft): the scene does not
 * occlude below-ground parts, so the 4.8 m bedrock slab renders on
 * top of the inner pyramid and the subjects from the steep tour
 * cameras, and fills the foreground as a blue table at the exterior
 * stops. The bedrock is below the plaza surface, so hiding it leaves
 * the pyramid standing on the tan plaza, which is what a visitor
 * sees. The cenote stop hides no system: the water is the subject
 * there, and the bedrock and cap hide as named parts instead. Every
 * stop also hides the astronomy-and-orientation system: the azimuth
 * sightline is a long flat slab at ground level that slices
 * diagonally across the model in every tour frame, and the equinox
 * sun path arc sweeps across the top of the frame; both are About
 * items, not tour subjects, and the tour card carries the astronomy.
 * The azimuth sightline stays as a hotspot dot in Explode mode. The
 * equinox stop also hides the inner-substructure system: the inner
 * pyramid, seen through the open north stairwell from the west north
 * west, sits in front of the shadow band in screen space and covers
 * it (proved by turning the systems back on one at a time: the band
 * reads with every other system on, and vanishes the moment the
 * inner pyramid returns). The band is the subject there, and the
 * inner pyramid is not. */
export function elCastilloConcealedSystems(stopPart: string): string[] {
  const lower = stopPart.toLowerCase();
  if (lower === 'cenote water body') return ['astronomy-and-orientation'];
  if (lower === 'equinox shadow band') return ['foundation-hydrology', 'astronomy-and-orientation', 'inner-substructure'];
  if (lower === 'chacmool figure, torso and head' || lower === 'red jaguar throne, body' || lower === 'bone rows, south chamber back wall') {
    return ['terrace-shells', 'terrace-decks', 'grand-stairways', 'balustrades', 'serpent-sculpture', 'summit-temple', 'foundation-hydrology', 'astronomy-and-orientation'];
  }
  return ['foundation-hydrology', 'astronomy-and-orientation', 'inner-substructure'];
}

/** The cenote water and its shaft: the parts below ground that the
 * scene does not occlude. The ground disc, the limestone cap and the
 * bedrock are flat and thin, and the water body, the shaft shells,
 * the water plane and the rim ring render on top of them from every
 * camera, so at any stop except the cenote itself they read as a
 * blue tank under the pyramid and hide the subject (at the capstone
 * stop the water filled the whole frame). They hide at every other
 * stop; the bedrock and the cap stay as the ground. At the cenote
 * stop they are the subject and stay, and the shaft, bedrock and
 * cap hide instead so the sightline reaches the water. The last
 * three names are the Simple variant's (one shaft, a water surface,
 * a rim); the Detailed and Today variants use the first five. */
export const EL_CASTILLO_CENOTE_PARTS = ['Cenote shaft, north half', 'Cenote shaft, south half', 'Cenote water body', 'Cenote water plane', 'Cenote rim ring', 'Cenote shaft', 'Cenote water surface', 'Cenote rim'];

/** Named parts hidden for a tour stop. The inner-temple stops hide
 * the lids above the subject: the summit floor plate and the 365th
 * step capstone sit directly above the inner temple roof, and the
 * roof slab caps the room itself. Each stop also hides its own
 * chamber box: the chambers are solid boxes in the model, so the
 * Chac Mool sits inside the Hall of Offerings box, the jaguar
 * inside the Chamber of Sacrifices box, and the bone rows inside
 * the Hall of Offerings box. The wall ring stays: it is a real ring
 * of four walls, and from the steep top-down camera it frames the
 * room instead of blocking it, the way the Empire State lobby stops
 * kept the marble walls. The cenote stop hides the two shaft halves:
 * they are open shells wrapping the water body, so the water reads
 * only with them gone; the bedrock blocks and the limestone cap hide
 * too, because the sightline from the camera above the plaza crosses
 * them on its way down to the water. The rim ring stays and frames
 * the cavity's mouth. Every other stop hides the cenote water and
 * shaft (see EL_CASTILLO_CENOTE_PARTS): underground, it is not the
 * subject there, and the scene does not occlude it. The equinox
 * stop also hides the west plumed serpent body: the tube weaves
 * across the shadow band's face and covers it, and the band is the
 * subject there. The jaguar and bone stops also hide the tunnel
 * shaft: the long diagonal shaft crosses the interior frame and is
 * not the subject. Round 2: the serpent heads stop hides both
 * plumed serpent bodies, because the green tube hangs down in front
 * of the northwest head and covers it. The equinox stop hides both
 * west balustrade ramps as well as both serpent bodies: the band's
 * west face sits flush with (a hair inside) the ramp's west face,
 * so the ramp covers it and no orange reads, and the east body
 * crosses the frame; with the ramps gone the band reads as a free
 * orange ribbon where the shadows fall. The jaguar stop hides the
 * inner temple wall ring too: the ring is the wall that forces any
 * outside camera above 50 degrees, from where the jaguar reads as
 * a slab; with the ring gone the camera drops to about 27 degrees
 * from the south east and the jaguar reads in profile. Round 6:
 * the Chac Mool stop hides the wall ring too, for the same reason:
 * the ring's north wall (1.65 tall at z -0.26) blocks any eye-level
 * camera from the north, and the close interior shot needs to sit
 * at the figure's height, about 1.5, from the north east. Round 6b:
 * the capstone stop hides both serpent bodies, the green tube
 * crosses the summit frame and is not the subject; the Chac Mool
 * stop hides the tunnel shaft, the diagonal slab fills the close
 * interior frame; the bone rows stop hides the wall ring too, so
 * the camera can drop to about 20 degrees and the rows fill the
 * frame instead of the pyramid slopes. */
export function elCastilloConcealedParts(stopPart: string): string[] {
  const lower = stopPart.toLowerCase();
  if (lower === 'serpent head, northwest base: cranium') return ['Plumed serpent body, west balustrade', 'Plumed serpent body, east balustrade', ...EL_CASTILLO_CENOTE_PARTS];
  if (lower === 'final step capstone (the 365th step)') return ['Plumed serpent body, west balustrade', 'Plumed serpent body, east balustrade', ...EL_CASTILLO_CENOTE_PARTS];
  if (lower === 'equinox shadow band') return ['West balustrade, north stair, lower ramp', 'West balustrade, north stair, upper ramp', 'Plumed serpent body, west balustrade', 'Plumed serpent body, east balustrade', ...EL_CASTILLO_CENOTE_PARTS];
  if (lower === 'chacmool figure, torso and head') return ['Summit floor plate', 'Final step capstone (the 365th step)', 'Inner temple roof slab', 'North chamber, inner temple (Hall of Offerings)', 'Inner temple wall ring', 'Tunnel shaft', ...EL_CASTILLO_CENOTE_PARTS];
  if (lower === 'red jaguar throne, body') return ['Summit floor plate', 'Final step capstone (the 365th step)', 'Inner temple roof slab', 'South chamber, inner temple (Chamber of Sacrifices)', 'Inner temple wall ring', 'Tunnel shaft', ...EL_CASTILLO_CENOTE_PARTS];
  if (lower === 'bone rows, south chamber back wall') return ['Summit floor plate', 'Final step capstone (the 365th step)', 'Inner temple roof slab', 'North chamber, inner temple (Hall of Offerings)', 'Inner temple wall ring', 'Tunnel shaft', ...EL_CASTILLO_CENOTE_PARTS];
  if (lower === 'cenote water body') return ['Cenote shaft, north half', 'Cenote shaft, south half', 'Bedrock block, northeast quadrant', 'Bedrock block, northwest quadrant', 'Bedrock block, southeast quadrant', 'Bedrock block, southwest quadrant', 'Limestone cap sheet'];
  return [...EL_CASTILLO_CENOTE_PARTS];
}

/** Named parts hidden in Floors mode. The plaza paving and the north
 * causeway are ground, not a layer of the building, and the Detailed
 * paving is 3.3 times wider than the pyramid: in Floors mode it read
 * as huge empty slabs around a small stack, and the layer-1 label
 * anchored at the paving's far edge. The plinth stays and carries the
 * layer. The Simple variant's single 'Plaza floor' part is hidden
 * the same way. The scene's own ground disc is the stage. The
 * cenote water and shaft hide too: in Floors mode the foundation
 * layer is a slab with the water body and the shaft shells hanging
 * 1.2 units below it, and they read as a blue water tank in front
 * of the pyramid. The bedrock and the limestone cap stay as the
 * foundation slab; the cenote is a Tour subject (stop 9), not a
 * Floors layer. The balustrade ramps hide by system (see pilot.ts):
 * the sloped parapets read as a stray dark diagonal bar crossing
 * the lower-terraces stairway at full separation; the terraces and
 * the stairs still read without them. The stair spine cores hide
 * too: each spine is a tall diagonal slab spanning the whole stair,
 * assigned to one layer by its centre height, so at full separation
 * it sticks out of its plate and reads as a stray dark diagonal bar
 * crossing the lower-terraces stairway; the treads still read as
 * the stair without it. */
export function elCastilloFloorsHiddenParts(): string[] {
  return ['Plaza paving, northeast quarter', 'Plaza paving, northwest quarter', 'Plaza paving, southeast quarter', 'Plaza paving, southwest quarter', 'North approach causeway', 'Plaza floor', 'Stair spine core, north stair', 'Stair spine core, east stair', 'Stair spine core, south stair', 'Stair spine core, west stair', ...EL_CASTILLO_CENOTE_PARTS];
}

/** Named parts ghosted for a tour stop. None. Ghosting does not work
 * in this scene: the per-part flag never reaches the shader (see
 * burjKhalifaGhostedParts). The shell stays solid at every stop. */
export function elCastilloGhostedParts(stopPart: string): string[] {
  return [];
}
