import {useEffect,useRef} from 'react';
import * as T from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {createExplosionLayout} from './explosion-layout';
import {type Pilot} from './pilot';
import type {PosterCapture} from './colosseum-poster';
import {decodeModelResponse} from './model-download';
import {PointerTap} from './pointer-tap';
import {isDarkStage,type Atlas,type Part,type SceneState} from './atlas';
interface Props {atlas:Atlas;state:SceneState;onSelect:(id:string)=>void;onProgress:(n:number)=>void;onError:(s:string)=>void;hotspots?:{part:string;title:string;text:string}[];captureRef?:{current:(() => PosterCapture | null) | null};pilot?:Pilot|null}
export default function BuildingScene({atlas,state,onSelect,onProgress,onError,hotspots,captureRef,pilot}:Props){
 const host=useRef<HTMLDivElement>(null),latest=useRef(state),select=useRef(onSelect),hotspotRef=useRef(hotspots);
 latest.current=state;select.current=onSelect;hotspotRef.current=hotspots;
 useEffect(()=>{
  const el=host.current!;let disposed=false,frame=0,dirty=true,ready=false,lastView='',lastReset=-1,lastIsolate='',lastFocus='',layoutKey='',amount=0,lastPoster=false,lastScaleFigures=false,lastDiscs=false,lastPlinth=false,lastShadow=false,lastGhost=false;
  // Pilot (Floors and Tour modes): the Colosseum was first, the Empire
  // State Building second. Non-pilot buildings have no pilot and never
  // enter Floors or Tour mode, so the pilot layer helpers below are
  // empty for them and the pilot code paths never run.
  const pilotLayers=pilot?.layers??[];
  const floorGap=pilot?.floorGap??0.38;
  const layerCount=pilotLayers.length;
  const layerOf=(p:Part)=>pilot?pilot.layerOf(p):2;
  let lastState:SceneState|null=null;
  const abort=new AbortController();
  let renderer:T.WebGLRenderer;
  try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});}catch{onError('This browser could not start the 3D viewer. Please try a browser with WebGL enabled.');return;}
  const modelBox=new T.Box3();atlas.parts.forEach(p=>modelBox.union(new T.Box3(new T.Vector3().fromArray(p.bounds[0]),new T.Vector3().fromArray(p.bounds[1]))));
  const modelSize=modelBox.getSize(new T.Vector3()),modelCenter=modelBox.getCenter(new T.Vector3());
  // Dark-stage check lives in atlas.ts now, shared with the viewer, so
  // the page chrome and the canvas always agree on the loaded model.
  // The scene used to add the dark-stage class to the page itself and
  // never remove it, so the dark chrome leaked past a tour that had
  // switched to a light-mass variant. React owns the class now.
  const darkStage=isDarkStage(atlas);
  renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<768?1.5:2));renderer.setClearColor(darkStage?'#33393f':'#f2f3f3');renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  // Poster stage: soft shadows are ready before any light casts them, so
  // toggling the poster stage never needs a renderer rebuild. Local
  // clipping is on so the section cutaway's clip plane always applies.
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.localClippingEnabled=true;
  el.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-label','Interactive architectural model. Drag to orbit, pinch or scroll to zoom, and tap a component to inspect it.');
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.005,100),controls=new OrbitControls(camera,renderer.domElement);
  camera.position.set(1.5,1.2,4);controls.target.set(0,1,0);controls.enableDamping=true;controls.dampingFactor=.085;controls.minDistance=.07;controls.maxDistance=40;controls.maxPolarAngle=Math.PI*.96;controls.addEventListener('change',()=>{dirty=true;});
  const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pmrem.fromScene(room,.04);scene.environment=env.texture;room.dispose();pmrem.dispose();
  scene.add(new T.HemisphereLight(0xffffff,0xa7acb2,1.05));
  const key=new T.DirectionalLight(0xfffaf4,2.3);key.position.set(-2,4,3);
  key.castShadow=false;key.shadow.mapSize.set(2048,2048);
  // Shadow frustum covers the whole model plus its cast shadows; the
  // projection matrix must be updated after changing the bounds, or the
  // defaults (plus/minus 5) stay in effect.
  key.shadow.camera.left=-3;key.shadow.camera.right=3;key.shadow.camera.top=3;key.shadow.camera.bottom=-3;
  key.shadow.camera.near=.5;key.shadow.camera.far=20;key.shadow.bias=-.0004;key.shadow.normalBias=.02;key.shadow.camera.updateProjectionMatrix();
  scene.add(key);
  const rim=new T.DirectionalLight(0xe9f0ff,1.8);rim.position.set(2,2,-3);scene.add(rim);
  const platformRadius=Math.max(.68,Math.max(modelSize.x,modelSize.z)*.62);
  // The ground disc used to be a radius-30 slab that read as a pancake
  // under the model. It is now a modest plinth just wider than the
  // platform, so the model, not the disc, fills the view.
  const ground=new T.Mesh(new T.CircleGeometry(platformRadius*1.15,96),new T.MeshStandardMaterial({color:darkStage?0x454e55:0xd5d9dc,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.019;ground.receiveShadow=true;scene.add(ground);
  const platform=new T.Mesh(new T.CylinderGeometry(platformRadius,platformRadius*1.03,.028,100),new T.MeshStandardMaterial({color:0xeeeeec,metalness:.12,roughness:.67}));platform.position.y=-.016;platform.receiveShadow=true;scene.add(platform);
  const ring=new T.Mesh(new T.RingGeometry(platformRadius*.926,platformRadius*.929,128),new T.MeshBasicMaterial({color:0x8c969f,transparent:true,opacity:.4,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.001;scene.add(ring);
  const innerRing=new T.Mesh(new T.RingGeometry(platformRadius*.809,platformRadius*.81,128),new T.MeshBasicMaterial({color:0xa4aeb8,transparent:true,opacity:.16,side:T.DoubleSide}));innerRing.rotation.x=-Math.PI/2;innerRing.position.y=.001;scene.add(innerRing);
  const width=T.MathUtils.ceilPowerOfTwo(atlas.parts.length),data=new Float32Array(width*4),partTexture=new T.DataTexture(data,width,1,T.RGBAFormat,T.FloatType);partTexture.needsUpdate=true;
  const selectedData=new Uint8Array(width*4),selectionTexture=new T.DataTexture(selectedData,width,1);selectionTexture.needsUpdate=true;
  // Round 7: stop-scoped tour emphasis. A second per-part texture, like
  // the selection texture, but with its own saturated amber and a near
  // full mix, so the highlighted subject reads under the bright studio
  // lights. The selection tint (pale teal, 0.75 mix) washes to almost
  // white: the arena floor stop's focus quadrant renders pale grey, not
  // teal, and a tiny white box on a white podium stays invisible. The
  // viewer sets the ids per tour stop; the texture is cleared whenever
  // the tour moves on or exits, and the poster capture zeroes it.
  const highlightData=new Uint8Array(width*4),highlightTexture=new T.DataTexture(highlightData,width,1);highlightTexture.needsUpdate=true;
  // Burj Khalifa deck stops: ghosting, DISABLED. The parts that would
  // render as a translucent shell instead of being hidden are marked
  // in the W channel of the part-state texture: visible is 1, hidden
  // is 0, ghosted is 2. Hiding the shell gutted the tower and left
  // the crown floating with the deck plate detached in the gap; a
  // ghost was meant to keep the stack continuous while the orange
  // slab still reads through it. It does not work in this scene:
  // the flag was tried four ways (a separate ghost texture, the
  // green channels of the selection and highlight textures, and
  // this W channel) and in every case the data was confirmed in the
  // JavaScript array yet sampled as zero in the shader, while the
  // equivalent mechanisms for the highlight (R channel) and
  // visibility (W 0/1) work. A hardcoded partGhost in the vertex
  // shader did make the parts vanish, so the shader injection is
  // sound; the data-driven flag never arrives. The Burj pilot now
  // returns an empty ghost set, so this code is dormant (W stays 1,
  // partGhost stays 0, materials stay opaque) and the deck stops
  // are fixed geometrically instead: the shell stays solid and the
  // At.mosphere slab carries a protruding disc. The discard test is
  // partVisible < 0.5, so 2 would be safely visible, and the depth
  // material would keep ghosted parts casting solid shadows, if the
  // flag ever worked.
  // Round 7: the amber must stay saturated on a brightly lit white
  // surface. The first amber (0.85, 0.30, 0.05) washed to pale tan on
  // the box canopy, a horizontal white roof under the key light, while
  // the same amber read as gold on the darker hypogeum and the angled
  // wedge steps. A blue probe proved the mechanism works: the box and
  // canopy turned vivid blue, so the texture, shader and part index
  // are all correct and only the colour washes out. Two deeper ambers
  // still washed to pale peach: the bright key light and the tone
  // mapping desaturate any bright warm colour on this roof. This deep
  // orange has low enough luminance to keep its saturation through
  // the light on white and on the dark hypogeum alike.
  const highlightColor=new T.Vector3(0.60,0.10,0.0);
  // Round 8: the diffuse amber still washes to pale peach on a white
  // horizontal roof under the key light, because the lit diffuse runs
  // into the tone-mapping shoulder and desaturates. The fix is a
  // post-tonemapping blend: after the colour is in sRGB, the
  // highlighted fragments are mixed toward a fixed deep orange, so
  // the colour no longer depends on the base colour or the light.
  // The sector vector confines the highlight to one radial wedge:
  // (centre angle, half width, enabled, unused), in model space.
  const highlightSRGB=new T.Vector3(0.80,0.20,0.0);
  const highlightSectorVec=new T.Vector4(0,0,0,0);
  const materials:T.Material[]=[],geometries:T.BufferGeometry[]=[],pickers:(T.Mesh|undefined)[]=[],centers=atlas.parts.map(p=>new T.Vector3().fromArray(p.bounds[0]).add(new T.Vector3().fromArray(p.bounds[1])).multiplyScalar(.5));
  const offsets:T.Vector3[]=[],bounds=atlas.parts.map(p=>new T.Box3(new T.Vector3().fromArray(p.bounds[0]),new T.Vector3().fromArray(p.bounds[1])));
  let packingWidth=1,packingHeight=1;
  const markerPositions=new Float32Array(atlas.parts.length*3),markerGeometry=new T.BufferGeometry();markerGeometry.setAttribute('position',new T.BufferAttribute(markerPositions,3));
  const markerMaterial=new T.PointsMaterial({color:0x64748b,size:5,sizeAttenuation:false,transparent:true,opacity:.72,depthTest:false});
  markerMaterial.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif (distance(gl_PointCoord, vec2(0.5)) > 0.5) discard;');};
  const markers=new T.Points(markerGeometry,markerMaterial);markers.frustumCulled=false;markers.renderOrder=10;markers.visible=false;scene.add(markers);
  const hover=document.createElement('div');hover.className='part-hover';hover.setAttribute('role','tooltip');hover.hidden=true;el.appendChild(hover);
  // Story hotspots: pulsing dots anchored to named parts, opening a small card.
  const hotspotDefs=hotspotRef.current??[];
  const hotspotIdx=hotspotDefs.map(h=>atlas.parts.findIndex(p=>p.name.toLowerCase()===h.part.toLowerCase()||p.id===h.part));
  const hotspotLayer=document.createElement('div');hotspotLayer.className='hotspot-layer';el.appendChild(hotspotLayer);
  const popup=document.createElement('div');popup.className='hotspot-popup';popup.hidden=true;hotspotLayer.appendChild(popup);
  let openHotspot=-1;
  const closeHotspot=()=>{popup.hidden=true;openHotspot=-1;};
  const positionPopup=(btn:HTMLButtonElement)=>{
   const r=btn.getBoundingClientRect(),lr=hotspotLayer.getBoundingClientRect(),pw=Math.min(280,lr.width-16);
   popup.style.width=pw+'px';
   const left=Math.min(Math.max(8,(r.left-lr.left)-pw/2),Math.max(8,lr.width-pw-8));
   let top=(r.top-lr.top)+20;if(top+220>lr.height)top=(r.top-lr.top)-230;
   popup.style.left=left+'px';popup.style.top=Math.max(8,top)+'px';
  };
  const dots=hotspotDefs.map((h,k)=>{
   const b=document.createElement('button');b.type='button';b.className='hotspot-dot';b.setAttribute('aria-label','About '+h.title);b.hidden=true;
   const s=document.createElement('span');b.appendChild(s);
   b.addEventListener('click',ev=>{ev.stopPropagation();
    if(openHotspot===k){closeHotspot();return;}
    openHotspot=k;popup.textContent='';
    const t=document.createElement('div');t.className='hotspot-title';t.textContent=h.title;
    const p=document.createElement('p');p.textContent=h.text;
    const c=document.createElement('button');c.type='button';c.className='hotspot-close';c.setAttribute('aria-label','Close');c.textContent='×';
    c.addEventListener('click',ev2=>{ev2.stopPropagation();closeHotspot();});
    popup.appendChild(t);popup.appendChild(p);popup.appendChild(c);popup.hidden=false;positionPopup(b);});
   hotspotLayer.appendChild(b);return b;
  });
  // Colosseum pilot: floor labels for Floors mode, anchored to the left edge
  // of each layer at its lifted height.
  const floorLabelLayer=document.createElement('div');floorLabelLayer.className='floor-label-layer';el.appendChild(floorLabelLayer);
  const floorLabels=pilotLayers.map(l=>{const d=document.createElement('div');d.className='floor-label';d.textContent=l.label;d.hidden=true;floorLabelLayer.appendChild(d);return d;});
  // Round 4: the leader lines are gone. The floor labels on the model
  // (above) are the layer names now; the lines' dots floated in mid-air
  // in every re-test, and the lines ran off the bottom of the panel.
  // Poster pilot: schematic scale figures on the arena floor, off by
  // default. The arena sand surface sits at sandTop; the figures stand on
  // it, not on the model's origin, so they are never buried inside the
  // arena disc. Dark silhouettes only, no invented detail, drawn a little
  // larger than true scale so they read as people at poster distance.
  const sandTop=Math.max(0,...atlas.parts.filter(p=>/sand surface/i.test(p.name)).map(p=>p.bounds[1][1]));
  // Round 5: the arena label and the two lower contact shadows anchor to
  // the actual surfaces, not to the layer's tallest part. The sand
  // surface's left edge is the arena disc's edge; the travertine
  // pavement is the hypogeum slab's top. Both are computed from the
  // model, so they hold on every variant that has them.
  const sandHalf=Math.max(0,...atlas.parts.filter(p=>/sand surface/i.test(p.name)).map(p=>Math.max(Math.abs(p.bounds[0][0]),Math.abs(p.bounds[1][0]))));
  const pavementTop=Math.max(0,...atlas.parts.filter(p=>/travertine pavement/i.test(p.name)).map(p=>p.bounds[1][1]));
  const figureMaterial=new T.MeshBasicMaterial({color:0x1a2027});
  const figures=new T.Group();
  [[0.32,0.1],[-0.28,0.08],[0.05,-0.22]].forEach(([fx,fz])=>{
   const g=new T.Group();
   const body=new T.Mesh(new T.CapsuleGeometry(0.009,0.028,3,8),figureMaterial);body.position.y=0.023;g.add(body);
   const head=new T.Mesh(new T.SphereGeometry(0.0075,12,8),figureMaterial);head.position.y=0.052;g.add(head);
   g.position.set(fx,0,fz);figures.add(g);
  });
  figures.visible=false;scene.add(figures);
  // Round 4: one soft contact shadow on the top of the layer below each
  // lifted layer, so every floating layer casts a shadow you can see from
  // the default camera. The old discs hung just under their own layer,
  // edge-on to the camera and mostly hidden behind the layer below, so
  // they never read. A shadow on the surface below reads from above: the
  // disc is the caster's footprint, clamped to the receiver's top, and
  // rides the receiver's lift. The discs show in Floors mode, live and
  // in the poster stage, and are hidden for the inset captures.
  // Round 6: the gradient must vary LUMINANCE, not alpha. The old stops
  // were white with a fading alpha, but an alphaMap reads the texture's
  // green channel, which was 255 everywhere, so every disc rendered as
  // a hard-edged uniform disc instead of a soft shadow. White centre to
  // black edge gives the alphaMap the falloff it was meant to have.
  const shadowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d')!;const grad=g.createRadialGradient(64,64,6,64,64,64);grad.addColorStop(0,'rgb(242,242,242)');grad.addColorStop(0.7,'rgb(217,217,217)');grad.addColorStop(0.9,'rgb(115,115,115)');grad.addColorStop(1,'rgb(0,0,0)');g.fillStyle=grad;g.fillRect(0,0,128,128);return new T.CanvasTexture(c);})();
  // Round 6: the seating shadow is a ring, not a disc. A full disc
  // darkens the whole arena floor evenly, so the floor just reads as a
  // darker olive-tan with no band to see. The seating tier is a ring,
  // so its shadow is a ring: the annulus under the seating is dark
  // while the sand in the middle stays lit, and the light/dark edge
  // is what the eye reads as a shadow band. The ring's alphaMap is
  // dark across the ring's span and fades at both edges, so the band
  // has soft edges instead of a hard outline.
  const shadowRingTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d')!;const grad=g.createRadialGradient(64,64,6,64,64,64);grad.addColorStop(0,'rgb(0,0,0)');grad.addColorStop(0.45,'rgb(0,0,0)');grad.addColorStop(0.58,'rgb(235,235,235)');grad.addColorStop(0.88,'rgb(235,235,235)');grad.addColorStop(1,'rgb(0,0,0)');g.fillStyle=grad;g.fillRect(0,0,128,128);return new T.CanvasTexture(c);})();
  const layerFoot=pilotLayers.map((_,li)=>{let rx=0.1,rz=0.1;atlas.parts.forEach(p=>{if(layerOf(p)===li){rx=Math.max(rx,Math.abs(p.bounds[0][0]),Math.abs(p.bounds[1][0]));rz=Math.max(rz,Math.abs(p.bounds[0][2]),Math.abs(p.bounds[1][2]));}});return {x:rx,z:rz};});
  const layerTops=pilot?.layerTops??pilotLayers.map((_,li)=>{let top=-Infinity;atlas.parts.forEach(p=>{if(layerOf(p)===li)top=Math.max(top,p.bounds[1][1]);});return top===-Infinity?modelCenter.y:top;});
  // Round 5: a contact shadow must sit ON the surface below its layer.
  // layerTops is the tallest part in the layer, not the surface below:
  // the arena shadow floated above the pavement (the hypogeum top is
  // the fallen wall, hidden in Floors mode) and the seating shadow
  // floated above the sand (the arena top is the box canopy). The
  // receiver surfaces are the pavement and the sand; the seating top is
  // already the bowl's rim, so it stays.
  // Round 6: the seating shadow's receiver is NOT the sand. The probe
  // showed the sand is buried: the arena floor you see is the white
  // podium ring's top (seating #EDEDED), a solid disc over the gold
  // sand, and a shadow at sand level hides under it, showing only as a
  // thin sliver at the disc's front edge. The receiver is the top of
  // the arena floor itself: the highest top among the arena layer's
  // wide flat parts (podium ring, marble passage, arena wall, and in
  // Detailed the bronze balustrade). The fence, gates and boxes are
  // vertical elements that rise through the shadow, which is correct.
  const arenaFloorTop=pilot?.slug==='colosseum'?Math.max(0,...atlas.parts.filter(p=>{if(layerOf(p)!==1)return false;const b=p.bounds;return Math.max(Math.abs(b[0][0]),Math.abs(b[1][0]))>0.5&&Math.max(Math.abs(b[0][2]),Math.abs(b[1][2]))>0.3;}).map(p=>p.bounds[1][1])):0;
  // Colosseum: a contact shadow must sit ON the surface below its layer,
  // and the receiver surfaces are the pavement and the arena floor
  // itself, not the layer tops. Other pilots use the layer below's top.
  const receiverTop=pilot?.slug==='colosseum'?[pavementTop,arenaFloorTop,layerTops[2]]:layerTops;
  const contactDiscs=pilotLayers.map((_,li)=>{
   // The Colosseum seating shadow (li 2) is a ring: see shadowRingTex above.
   // The other layers keep their full discs.
   const isSeatingShadow=pilot?.slug==='colosseum'&&li===2;
   const d=new T.Mesh(isSeatingShadow?new T.RingGeometry(0.52,1,64):new T.CircleGeometry(1,64),new T.MeshBasicMaterial({color:0x0a0f14,transparent:true,opacity:isSeatingShadow?0.6:0.5,alphaMap:isSeatingShadow?shadowRingTex:shadowTex,depthWrite:false}));
   d.rotation.x=-Math.PI/2;
   // The bottom layer is not lifted: its disc is a contact halo on the
   // platform, just wider than the terrace, at the terrace base. A lifted
   // layer's disc is its own footprint, clamped to the top it lands on,
   // so it never overhangs the receiver's edge and floats in the air.
   const rx=li===0?layerFoot[0].x:Math.min(layerFoot[li].x,layerFoot[li-1].x);
   const rz=li===0?layerFoot[0].z:Math.min(layerFoot[li].z,layerFoot[li-1].z);
   const spread=li===0?1.06:1.03;
   d.scale.set(rx*spread,rz*spread,1);d.renderOrder=3;d.visible=false;scene.add(d);return d;
  });
  type Target={index:number;x:number;y:number;left:number;right:number;top:number;bottom:number};let targets:Target[]=[];
  const projected=new T.Vector3();
  const findTarget=(x:number,y:number,radius:number)=>{
   let best=-1,score=Infinity;
   for(const t of targets){const dx=Math.max(t.left-x,0,x-t.right),dy=Math.max(t.top-y,0,y-t.bottom),distance=Math.hypot(dx,dy);if(distance>radius)continue;const candidate=distance+Math.hypot(t.x-x,t.y-y)*.025;if(candidate<score){score=candidate;best=t.index;}}
   return best;
  };
  const materialCache=new Map<string,T.Material>();
  // Poster stage: a subtle procedural stone variation, driven by world
  // position so no UVs are needed. Off (0) everywhere except the poster
  // stage, so other buildings render exactly as before.
  const stoneNoise={value:0};
  const materialFor=(color:string)=>{
   const cached=materialCache.get(color);if(cached)return cached;
   const m=new T.MeshStandardMaterial({color,metalness:.08,roughness:.53,side:T.DoubleSide,transparent:false,opacity:1,depthWrite:true});
   m.onBeforeCompile=shader=>{
    shader.uniforms.partState={value:partTexture};shader.uniforms.selectionState={value:selectionTexture};shader.uniforms.highlightState={value:highlightTexture};shader.uniforms.highlightColor={value:highlightColor};shader.uniforms.highlightSRGB={value:highlightSRGB};shader.uniforms.highlightSector={value:highlightSectorVec};shader.uniforms.stateWidth={value:width};shader.uniforms.stoneNoise=stoneNoise;
    shader.vertexShader='attribute float partIndex; uniform sampler2D partState; uniform sampler2D selectionState; uniform sampler2D highlightState; uniform float stateWidth; varying float partVisible; varying float partSelected; varying float partHighlight; varying float partGhost; varying vec3 stonePos; varying vec3 vLocalPos;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec2 stateUv = vec2((partIndex + 0.5) / stateWidth, 0.5); vec4 state = texture2D(partState, stateUv); transformed += state.xyz; partVisible = state.w; partSelected = texture2D(selectionState, stateUv).r; partHighlight = texture2D(highlightState, stateUv).r; partGhost = (state.w > 1.5) ? 1.0 : 0.0; stonePos = (modelMatrix * vec4(transformed, 1.0)).xyz; vLocalPos = position;');
    shader.fragmentShader='uniform float stoneNoise; uniform vec3 highlightColor; uniform vec3 highlightSRGB; uniform vec4 highlightSector; varying float partVisible; varying float partSelected; varying float partHighlight; varying float partGhost; varying vec3 stonePos; varying vec3 vLocalPos;\nfloat stoneHash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }\nfloat stoneNoise3(vec3 p){ vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f); float n000 = stoneHash(i); float n100 = stoneHash(i + vec3(1.0,0.0,0.0)); float n010 = stoneHash(i + vec3(0.0,1.0,0.0)); float n110 = stoneHash(i + vec3(1.0,1.0,0.0)); float n001 = stoneHash(i + vec3(0.0,0.0,1.0)); float n101 = stoneHash(i + vec3(1.0,0.0,1.0)); float n011 = stoneHash(i + vec3(0.0,1.0,1.0)); float n111 = stoneHash(i + vec3(1.0,1.0,1.0)); return mix(mix(mix(n000,n100,f.x),mix(n010,n110,f.x),f.y),mix(mix(n001,n101,f.x),mix(n011,n111,f.x),f.y),f.z); }\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif (partVisible < 0.5) discard;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.85, 0.78), partSelected * 0.75);\nfloat hlMask = partHighlight;\nif (highlightSector.z > 0.5) { float hlAng = atan(vLocalPos.z, vLocalPos.x); float hlD = abs(mod(hlAng - highlightSector.x + 3.14159265, 6.28318531) - 3.14159265); hlMask *= 1.0 - smoothstep(highlightSector.y - 0.03, highlightSector.y + 0.03, hlD); }\ndiffuseColor.rgb = mix(diffuseColor.rgb, highlightColor, hlMask * 0.9);\ndiffuseColor.rgb *= 1.0 + stoneNoise * ((stoneNoise3(stonePos * 26.0) - 0.5) * 0.10 + (stoneNoise3(stonePos * 90.0) - 0.5) * 0.05);\n// Ghost shell: a translucent slate-tinted envelope (alpha 0.20) so the tower reads continuous while the slab inside still shows through. The tint matters: a white shell at 0.20 over the near-white clear colour would be invisible, and the stack would read as broken again.\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.52, 0.60, 0.68), partGhost * 0.5);\ndiffuseColor.a = mix(1.0, 0.20, partGhost);');
    // Round 8: the highlight's final colour is set here, after tone
    // mapping and the sRGB conversion, so a white roof under the key
    // light reads the same deep orange as a dark hypogeum wall. The
    // diffuse mix above still runs, but the lit diffuse is what
    // washed out; this blend replaces it in sRGB space. The poster
    // capture zeroes the highlight texture, so this is zero there.
    // Ghost depth: a ghost fragment must never occlude the slab behind
    // it, so it writes far depth. Solid fragments keep their real
    // depth and occlude normally.
    shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>','#include <colorspace_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, highlightSRGB, hlMask * 0.88);\nif (partGhost > 0.5) { gl_FragDepth = 1.0; }');
   };materials.push(m);materialCache.set(color,m);return m;
  };
  // Poster stage: shadows must follow the exploded offsets, which live in
  // the vertex shader. The depth material repeats the same displacement and
  // the same visibility discard, so shadows fall where the parts are.
  const depthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
  depthMaterial.onBeforeCompile=shader=>{
   shader.uniforms.partState={value:partTexture};shader.uniforms.stateWidth={value:width};
   shader.vertexShader='attribute float partIndex; uniform sampler2D partState; uniform float stateWidth; varying float partVisible;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec2 stateUv = vec2((partIndex + 0.5) / stateWidth, 0.5); vec4 state = texture2D(partState, stateUv); transformed += state.xyz; partVisible = state.w;');
   shader.fragmentShader='varying float partVisible;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif (partVisible < 0.5) discard;');
  };
  let loaded=0;
  const loadChunk=async(ci:number)=>{
   const chunk=atlas.chunks[ci],compressed=!!chunk.gzip&&typeof DecompressionStream!=='undefined';const response=await fetch(compressed?chunk.gzip!:chunk.url,{signal:abort.signal});const buffer=await decodeModelResponse(response,chunk.bytes,compressed);if(disposed)return;
   const groups=new Map<string,T.BufferGeometry[]>();
   atlas.parts.forEach((p,i)=>{
    if(p.chunk!==ci)return;
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(buffer,p.positions,p.vertexCount*3),3));
    // GPU normalized signed-short normals keep the complete atlas compact in memory.
    g.setAttribute('normal',new T.BufferAttribute(new Int16Array(buffer,p.normals,p.vertexCount*3),3,true));g.setIndex(new T.BufferAttribute(new Uint32Array(buffer,p.indices,p.indexCount),1));
    g.boundingBox=bounds[i].clone();g.computeBoundingSphere();const pick=new T.Mesh(g);pick.matrixAutoUpdate=false;pickers[i]=pick;geometries.push(g);
    g.setAttribute('partIndex',new T.BufferAttribute(new Float32Array(p.vertexCount).fill(i),1));
    g.userData.color=p.color??atlas.systems.find(s=>s.id===p.system)?.color??'#aebbb8';
    const list=groups.get(p.system)??[];list.push(g);groups.set(p.system,list);
   });
   const colorGroups=new Map<string,T.BufferGeometry[]>();
   groups.forEach((gs)=>{for(const g of gs){const key=g.userData.color as string;const l=colorGroups.get(key)??[];l.push(g);colorGroups.set(key,l);}});
   colorGroups.forEach((gs,color)=>{const geometry=mergeGeometries(gs,false);if(!geometry)throw new Error('Could not assemble model geometry.');geometries.push(geometry);const mesh=new T.Mesh(geometry,materialFor(color));mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;mesh.customDepthMaterial=depthMaterial;scene.add(mesh);});
   lastState=null;loaded++;onProgress(Math.round(loaded/atlas.chunks.length*100));dirty=true;
  };
  (async()=>{try{let cursor=0;await Promise.all(Array.from({length:3},async()=>{while(cursor<atlas.chunks.length){const i=cursor++;await loadChunk(i);}}));if(!disposed){ready=true;dirty=true;}}catch(e){if(!disposed)onError(e instanceof Error?e.message:'Could not load the model.');}})();
  const fit=(view:string,extent=0)=>{
   const aspect=camera.aspect,mobile=el.clientWidth<768,halfFov=T.MathUtils.degToRad(camera.fov/2);
   // Assembled view: fit the whole model bounding box in the available viewport.
   // In Floors mode the separated stack is tall and its lowest layer, the
   // hypogeum slab, reaches down into the caption zone (the pilot caption
   // sits 232px from the bottom, just above the tall pilot dock). Reserve
   // more bottom space here so the stack clears the caption.
   const floorsMode=latest.current.mode==='floors';
   const reservedW=mobile?40:340,reservedH=mobile?350:(floorsMode?(pilot?.floorsReservedH??430):270);
   const availW=Math.max(160,el.clientWidth-reservedW),availH=Math.max(160,el.clientHeight-reservedH);
   const fitDistance=Math.max(modelSize.y,modelSize.x/(availW/availH),modelSize.z)/(2*Math.tan(halfFov));
   const normalDistance=Math.max(mobile?4.5:2.5,fitDistance*1.3);
   const reservedHeight=mobile?350:(floorsMode?(pilot?.floorsReservedH??430):270);const availableAspect=Math.max(.35,(el.clientWidth-(mobile?40:340))/Math.max(160,el.clientHeight-reservedHeight));const atlasDistance=Math.max(packingHeight,packingWidth/availableAspect)/(2*Math.tan(halfFov))*(el.clientHeight/Math.max(160,el.clientHeight-reservedHeight))*1.08;
   const distance=T.MathUtils.lerp(normalDistance,Math.max(.2,atlasDistance),extent);if(extent>.8)view='front';
   // Round 5: in Floors mode the camera looks down at the stack from
   // above, so each layer's top surface reads, including the arena sand
   // and the contact shadow on it. The standard near-level directions
   // hide every layer top behind its own rim, so the seating shadow on
   // the sand was invisible from the default view even though it sits
   // on the surface. Explode mode keeps the standard directions.
   const direction=(()=>{const liftY=floorsMode?0.3:0.02;return view==='front'?new T.Vector3(0,liftY,1):view==='back'?new T.Vector3(0,liftY,-1):view==='side'?new T.Vector3(1,liftY,0):new T.Vector3(.35,floorsMode?0.3:0.06,1).normalize();})();
   // In Floors mode the stack rises as it separates; aim at the lifted
   // stack's centre, not the assembled model's, or the top layer (the
   // velarium netting) is cropped by the top edge of the viewport. Aim
   // well below the centre, so the stack sits higher in the frame and
   // its lowest layer, the hypogeum slab, plus the plinth's front edge
   // clear the caption above the dock. The old offset (0.08) left the
   // caption sitting on the hypogeum grid.
   // Round 6: the aim offset grows with the separation, because the
   // stack grows with it. A fixed offset left the slab's bottom edge
   // under the SEPARATED FLOORS pill at 85 and 100 percent: the pill
   // sits on the slab's dark centre and brown ring instead of on empty
   // backdrop. At full separation the stack sits about 60px higher
   // than before the round, which clears the pill with room to spare
   // while the attic stays below the top buttons. Calibrated from the
   // renders: 0.18 of offset moves the stack about 27px at this
   // distance, and the extra bottom reserve shrinks it a little more.
   const liftCenter=(latest.current.mode==='floors')?floorGap*(layerCount-1)*amount/2:0;
   const targetY=modelCenter.y+liftCenter-((latest.current.mode==='floors')?(pilot?.floorsAim?.base??0.28)+(pilot?.floorsAim?.slope??0.38)*amount:0);
   controls.target.set(extent>.1&&el.clientWidth>767?-packingWidth*.12:0,targetY,0);camera.position.copy(controls.target).addScaledVector(direction,distance);controls.update();dirty=true;
  };
  const resize=()=>{layoutKey='';lastState=null;renderer.setPixelRatio(Math.min(devicePixelRatio,el.clientWidth<768||el.clientHeight<600?1.5:2));camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight);fit(latest.current.view,amount);};const observer=new ResizeObserver(resize);observer.observe(el);
  const raycaster=new T.Raycaster(),pointer=new T.Vector2(),tap=new PointerTap(),worldBox=new T.Box3(),hitPoint=new T.Vector3();
  const down=(e:PointerEvent)=>{hover.hidden=true;closeHotspot();tap.down(e.pointerId,e.clientX,e.clientY,e.pointerType==='touch'?12:5);};
  const move=(e:PointerEvent)=>{tap.move(e.pointerId,e.clientX,e.clientY);if(e.buttons||amount<.5||e.pointerType==='touch'){hover.hidden=true;return;}const rect=el.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top,index=findTarget(x,y,12);hover.hidden=index<0;renderer.domElement.style.cursor=index<0?'grab':'pointer';if(index>=0){hover.textContent=atlas.parts[index].name;hover.style.left=`${Math.max(8,Math.min(x+14,el.clientWidth-260))}px`;hover.style.top=`${Math.max(8,Math.min(y+18,el.clientHeight-55))}px`;}};
  const cancel=(e:PointerEvent)=>tap.cancel(e.pointerId);
  const up=(e:PointerEvent)=>{
   const validTap=tap.up(e.pointerId,e.clientX,e.clientY);if(!validTap||!ready)return;const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(pointer,camera);
   let nearest=Infinity,found=-1;const hasSolid=atlas.parts.some((p,i)=>data[i*4+3]>.5);
   pickers.forEach((mesh,i)=>{if(!mesh||data[i*4+3]<.5)return;worldBox.copy(bounds[i]).translate(mesh.position);if(!raycaster.ray.intersectBox(worldBox,hitPoint))return;const hits=raycaster.intersectObject(mesh,false);if(hits[0]&&hits[0].distance<nearest){nearest=hits[0].distance;found=i;}});
   if(found<0&&amount>.45)found=findTarget(e.clientX-rect.left,e.clientY-rect.top,e.pointerType==='touch'?24:16);if(found>=0){hover.hidden=true;select.current(atlas.parts[found].id);}
  };
  renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointermove',move);renderer.domElement.addEventListener('pointerup',up);renderer.domElement.addEventListener('pointercancel',cancel);
  // Round 4: the floor-label anchor, shared by the live labels and the
  // poster capture so both agree. One anchor per layer: the layer's own
  // left edge at its lifted height, the same projection the hotspot dots
  // use. The label is centred on the anchor, so half of it sits on the
  // stone. The anchor is the LAYER's edge, not the model's: the arena
  // disc is narrower than the facade, so a model-edge anchor left its
  // label floating in empty space. This replaces layerAnchors, whose
  // right-edge points the leader dots were drawn on, floating in mid-air.
  const layerLabelPoints=():({x:number;y:number}|null)[]=>{
   return pilotLayers.map((_,li)=>{
    // Round 5: the arena label anchors to the arena disc itself, the
    // sand surface's left edge at sand level. The layer-top anchor put
    // it left of the disc and above the sand: the layer's top is the
    // imperial box canopy, not the floor, and its widest part reaches
    // past the disc. The chip is centred on the anchor, so it sits a
    // little inside the edge and overlaps the stone. The other layers
    // keep the layer-edge anchor, which the live test confirmed.
    const arenaDisc=li===1&&sandHalf>0;
    const ax=arenaDisc?-(sandHalf-0.03):-layerFoot[li].x-0.08;
    const ay=arenaDisc?sandTop+li*floorGap*amount:layerTops[li]+li*floorGap*amount;
    projected.set(ax,ay,0).project(camera);
    if(projected.z<-1||projected.z>1)return null;
    return {x:(projected.x+1)*el.clientWidth/2,y:(1-projected.y)*el.clientHeight/2};
   });
  };
  const clock=new T.Clock();let lastExtent=-1;
  const animate=()=>{
   if(disposed)return;frame=requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05),s=latest.current;
   // Floors-mode camera pull-back curve: the pilot may override the
   // default (amount - 0.3) / 0.7, which only starts pulling back at
   // 0.3. The Empire State uses a square root so the tall stack fits
   // at mid separation. Only applies in Floors mode; Explode keeps
   // the default curve, and the Colosseum has no override.
   const extentFor=(a:number)=>{if((s.mode??'explode')==='floors'&&pilot?.floorsExtent)return pilot.floorsExtent(a);return Math.max(0,(a-.3)/.7);};
   // Poster pilot: dark slate stage, warm key light, soft shadows, stone
   // variation. Applies on change only; other buildings never set poster.
   const posterOn=s.poster??false;
   if(posterOn!==lastPoster){
    lastPoster=posterOn;
    renderer.setClearColor(posterOn?'#1e2936':darkStage?'#33393f':'#f2f3f3');
    key.color.set(posterOn?0xffe3b8:0xfffaf4);key.intensity=posterOn?2.6:2.3;
    (ground.material as T.MeshStandardMaterial).color.set(posterOn?0x202a36:darkStage?0x454e55:0xd5d9dc);
    (platform.material as T.MeshStandardMaterial).color.set(posterOn?0x33404f:0xeeeeec);
    stoneNoise.value=posterOn?1:0;
    dirty=true;
   }
   // Round 4: the plinth is a platform just wider than the model in
   // Floors mode as well as in the poster stage. In the live view it was
   // a stage floor spanning the view, about 30 percent wider than the
   // facade, with its front edge under the dock.
   const smallPlinth=posterOn||(s.mode??'explode')==='floors';
   if(smallPlinth!==lastPlinth){
    lastPlinth=smallPlinth;
    ground.scale.set(smallPlinth?0.78:1,smallPlinth?0.78:1,1);
    platform.scale.set(smallPlinth?0.88:1,1,smallPlinth?0.88:1);
    ring.scale.set(smallPlinth?0.88:1,smallPlinth?0.88:1,1);
    innerRing.scale.set(smallPlinth?0.88:1,smallPlinth?0.88:1,1);
    dirty=true;
   }
   // Round 4: the key light casts shadows in Floors mode too, so each
   // lifted layer shades the one below it. The poster stage already had
   // this; the live view did not, so the stack read as flat.
   const wantShadow=posterOn||((s.mode??'explode')==='floors'&&amount>.05);
   if(wantShadow!==lastShadow){
    lastShadow=wantShadow;
    key.castShadow=wantShadow;
    dirty=true;
   }
   const changed=lastState?.visible!==s.visible||lastState?.selected!==s.selected||lastState?.isolate!==s.isolate||lastState?.highlight!==s.highlight||lastState?.highlightSector!==s.highlightSector||lastState?.focus!==s.focus;
   const moving=Math.abs(amount-s.explode)>.0001;
   if(moving){amount=T.MathUtils.damp(amount,s.explode,8,dt);dirty=true;}
   if(changed||moving||lastExtent<0){
    // Round 8: the wedge sector for the tour highlight. The uniform
    // holds the same Vector4 object the shader reads, so updating it
    // here reaches every material without a recompile.
    const sec=s.highlightSector;
    if(sec){highlightSectorVec.set(sec.angle,sec.half,1,0);}else{highlightSectorVec.set(0,0,0,0);}
    const visible=new Set(s.visible),selection=new Set(s.selected),highlight=new Set(s.highlight??[]);
    const visibleParts=atlas.parts.filter(p=>s.isolate?selection.has(p.id):visible.has(p.system)||selection.has(p.id));
    const nextLayoutKey=(s.mode??'explode')+':'+visibleParts.map(p=>p.id).join(',')+':'+camera.aspect.toFixed(3);
    if(nextLayoutKey!==layoutKey){
     if((s.mode??'explode')==='floors'){packingWidth=modelSize.x;packingHeight=modelSize.y+floorGap*(layerCount-1);}
     else{const layout=createExplosionLayout(visibleParts,camera.aspect,atlas.spread??1);packingWidth=layout.width;packingHeight=layout.height;atlas.parts.forEach((p,i)=>{const cell=layout.cells.get(p.id);offsets[i]=cell?new T.Vector3(cell.x,cell.y+1,0):centers[i].clone();});}
     layoutKey=nextLayoutKey;if(amount>.05&&!s.isolate&&!s.focus)fit(s.view,extentFor(amount));}

    const systems=atlas.systems,systemCount=Math.max(1,systems.length);
    // Round 5: the velarium sail panels form a flat canopy over the
    // whole bowl at y 0.48 to 0.60, so any camera above them sees the
    // canopy, not the arena floor. The arena floor stop retracts the
    // awning (it was retractable) so the floor reads from above. The
    // sails return on the next stop.
    const focusIsSand=!!s.focus&&atlas.parts.some(q=>s.focus!.ids.includes(q.id)&&/sand surface/i.test(q.name));
    // Round 6: the hypogeum sits below the arena floor, so no camera
    // angle can show it while the floor is in place: the floor is the
    // only thing between the camera and the tunnels. The hypogeum stop
    // lifts the floor (sand and planks) so the corridor, chambers,
    // dens and shafts read from above, the way the arena floor stop
    // retracts the awning. The floor returns on the next stop. The
    // story text already says it: with the floor gone, the hypogeum
    // stands exposed to the sky. The arena's edge structures (podium
    // ring, arena wall, fence, balustrade) lift with it: they sit
    // above the hypogeum and hide its outer grid behind a white ring,
    // so the floor alone leaves only the corridor's middle visible.
    const focusIsHypogeum=!!s.focus&&atlas.parts.some(q=>s.focus!.ids.includes(q.id)&&/hypogeum central corridor/i.test(q.name));
    // Round 7: the box stop looks down at the podium through the same
    // canopy, so the sails hide there too. The sails are four flat
    // panels meeting at the centre, a complete canopy over the bowl:
    // any top-down sightline to the arena, the box or the grid below
    // passes through them. The masts and ropes stay.
    const focusIsBox=!!s.focus&&atlas.parts.some(q=>s.focus!.ids.includes(q.id)&&/imperial box \(pulvinar\)/i.test(q.name));
    // Pilot tour concealment: the focus part's name decides which
    // systems and named parts stay hidden while the stop is active, so
    // an interior subject reads (the Empire State lobby stops hide the
    // base and the lobby shell; the elevator stop hides the tower
    // envelope). Cleared when the tour moves on or exits.
    const concealPart=s.focus?atlas.parts.find(q=>s.focus!.ids.includes(q.id)):undefined;
    const concealedSystems=new Set(concealPart&&pilot?pilot.concealedSystems(concealPart.name):[]);
    const concealedParts=new Set(concealPart&&pilot?pilot.concealedParts(concealPart.name).map(n=>n.toLowerCase()):[]);
    // Burj Khalifa deck stops: ghosting instead of hiding. The focus
    // part's name decides which named parts render as a translucent
    // shell while the stop is active, so the tower stays one
    // continuous stack and the slab reads through the shell. Ghosted
    // parts stay visible (shown=1); only their fragments turn
    // translucent. Cleared when the tour moves on or exits.
    const ghostedParts=new Set(concealPart&&pilot?(pilot.ghostedParts?.(concealPart.name)??[]).map(n=>n.toLowerCase()):[]);
    atlas.parts.forEach((p,i)=>{
     const c=centers[i],destination=offsets[i];let dx=0,dy=0,dz=0;
     if((s.mode??'explode')==='floors'){dy=layerOf(p)*floorGap*amount;}
     else{
      const group=Math.max(0,systems.findIndex(sys=>sys.id===p.system)),angle=group/systemCount*Math.PI*2;
      if(amount<=.45){const t=amount/.45;dx=Math.sin(angle)*t*.48;dy=(c.y-1)*t*.28;dz=Math.cos(angle)*t*.48;}
      else {const t=(amount-.45)/.55;dx=T.MathUtils.lerp(Math.sin(angle)*.48,destination.x-c.x,t);dy=T.MathUtils.lerp((c.y-.85)*.28,destination.y-c.y,t);dz=T.MathUtils.lerp(Math.cos(angle)*.48,-c.z,t);}
     }
     // In Floors mode the shoring wedges, the fallen south wall and the
     // material samples are not a floor: they sit detached beside the
     // arena layer and read as floating debris, so they stay hidden here.
     // They remain visible in Explode mode and in the Tour, where the
     // fallen wall is a stop of its own.
     const floorsHidden=(s.mode??'explode')==='floors'&&(pilot?.floorsHiddenSystems.includes(p.system)??false);
     const floorsHiddenPart=(s.mode??'explode')==='floors'&&(pilot?.floorsHiddenParts??[]).some(n=>n.toLowerCase()===p.name.toLowerCase());
     const sailsHidden=(focusIsSand||focusIsHypogeum||focusIsBox)&&p.system==='velarium'&&/sail/i.test(p.name);
     const floorHidden=focusIsHypogeum&&/sand surface|floor planks|podium ring|arena wall|arena fence|balustrade/i.test(p.name);
     const pilotHidden=concealedSystems.has(p.system)||concealedParts.has(p.name.toLowerCase());
     const shown=!floorsHidden&&!floorsHiddenPart&&!sailsHidden&&!floorHidden&&!pilotHidden&&(s.isolate?selection.has(p.id):visible.has(p.system)||selection.has(p.id));
     const selected=selection.has(p.id);data.set([dx,dy,dz,shown?(ghostedParts.has(p.name.toLowerCase())?2:1):0],i*4);selectedData[i*4]=selected?255:0;highlightData[i*4]=highlight.has(p.id)?255:0;
     markerPositions.set(data[i*4+3]>.5?[c.x+dx,c.y+dy,c.z+dz]:[10000,10000,10000],i*3);const mesh=pickers[i];if(mesh){mesh.position.set(dx,dy,dz);mesh.updateMatrix();mesh.updateMatrixWorld(true);}
    });partTexture.needsUpdate=true;selectionTexture.needsUpdate=true;highlightTexture.needsUpdate=true;markerGeometry.attributes.position.needsUpdate=true;lastState=s;lastExtent=amount;dirty=true;
    // Ghosting needs blending, so the tower materials go transparent
    // while any part ghosts and back to opaque when the set clears.
    // The toggle is per material, not per part: the materials are
    // shared per colour, and the shader carries the per-part ghost
    // flag. Restored on tour exit and on stop change, so no other
    // mode ever renders transparent.
    const wantGhost=ghostedParts.size>0;
    if(wantGhost!==lastGhost){lastGhost=wantGhost;materials.forEach(m=>{m.transparent=wantGhost;});dirty=true;}
   }
   if(s.view!==lastView||s.reset!==lastReset){fit(s.view,amount);lastView=s.view;lastReset=s.reset;}
   if(moving&&!s.isolate&&!s.focus)fit(amount>.5?'front':s.view,extentFor(amount));
   const isolateKey=s.isolate?s.selected.join(',')+':'+s.reset+':'+s.inspectorOpen+':'+camera.aspect:'';
   if(isolateKey!==lastIsolate||(s.isolate&&moving)){
    if(s.isolate){const box=new T.Box3();atlas.parts.forEach((p,i)=>{if(s.selected.includes(p.id))box.union(bounds[i].clone().translate(new T.Vector3(data[i*4],data[i*4+1],data[i*4+2])));});
     if(!box.isEmpty()){const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());const w=el.clientWidth,h=el.clientHeight,mobile=w<768,landscape=w>h&&h<=600;let left=20,right=w-20,top=mobile?175:110,bottom=h-170;if(s.inspectorOpen){if(landscape){right=w-335;top=100;bottom=h-125;}else if(mobile){const sheet=document.querySelector('.detail-sheet')?.getBoundingClientRect(),header=document.querySelector('.identity')?.getBoundingClientRect();top=(header?.bottom??94)+16;bottom=(sheet?.top??h*.58-139)-16;}else{right=w-370;left=w>1100?285:25;}}const availableWidth=Math.max(150,right-left),availableHeight=Math.max(40,bottom-top);camera.setViewOffset(w,h,w/2-(left+right)/2,h/2-(top+bottom)/2,w,h);const distance=Math.max(.07,Math.max(size.y*h/availableHeight,size.x*w/availableWidth/camera.aspect,size.z)/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2)))*1.35);controls.maxDistance=Math.max(40,distance*2);controls.target.copy(center);camera.position.copy(center).add(new T.Vector3(.2,.1,1).normalize().multiplyScalar(distance));controls.update();dirty=true;}
    }else if(lastIsolate){camera.clearViewOffset();fit(s.view,amount);}
    lastIsolate=isolateKey;
   }
   // Colosseum pilot: tour focus frames the stop's part without hiding the
   // rest of the building (unlike isolate). Keyed on the focus object so a
   // variant reload re-frames the same stop.
   const focusKey=s.focus?s.focus.ids.join(',')+':'+s.focus.key:'';
   if(focusKey!==lastFocus){
    const f=s.focus;
    if(f){
     const box=new T.Box3();
     atlas.parts.forEach((p,i)=>{if(f.ids.includes(p.id))box.union(bounds[i].clone().translate(new T.Vector3(data[i*4],data[i*4+1],data[i*4+2])));});
     // Round 5: the arena floor stop focuses one sand quadrant, but the
     // subject is the whole arena floor. Frame the full sand disc, or
     // the quadrant sits at the frame edge and the rest of the floor
     // hides behind the tour card.
     const focusPart=atlas.parts.find(p=>f.ids.includes(p.id));
     const isSand=!!focusPart&&/sand surface/i.test(focusPart.name);
     // Round 6: the elevated-framing trigger is the camera landing
     // inside the model, and it must be judged on the single focus
     // part, before the box is widened to the whole sand disc or the
     // whole hypogeum below. Widening the box first inflates the
     // standard distance, pushes the standard camera outside the
     // model, and the trigger flips off: the hypogeum stop then framed
     // from the low outside angle and showed the facade instead of
     // the tunnels.
     const singleCenter=box.getCenter(new T.Vector3()),singleSize=box.getSize(new T.Vector3());
     const w=el.clientWidth,h=el.clientHeight,mobile=w<768;
     const left=20,right=w-20,top=mobile?175:110,bottom=h-190;
     const availableWidth=Math.max(150,right-left),availableHeight=Math.max(40,bottom-top);
     const singleDistance=Math.max(.07,Math.max(singleSize.y*h/availableHeight,singleSize.x*w/availableWidth/camera.aspect,singleSize.z)/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2)))*1.35);
     const singleStdPos=singleCenter.clone().addScaledVector(new T.Vector3(.2,.1,1).normalize(),singleDistance);
     const insideModel=Math.hypot(singleStdPos.x,singleStdPos.z)<Math.max(modelSize.x,modelSize.z)/2;
     if(isSand){
      atlas.parts.forEach((p,i)=>{if(/sand surface/i.test(p.name))box.union(bounds[i].clone().translate(new T.Vector3(data[i*4],data[i*4+1],data[i*4+2])));});
     }
     // Round 6: the hypogeum stop focuses one corridor, but the subject
     // is the whole subterranean network: corridor, chambers, dens,
     // shafts and ramps. Frame the full hypogeum, or the corridor alone
     // is a thin line and the grid around it never reads. The floor is
     // already lifted for this stop, so the network is exposed.
     const isHypogeum=!!focusPart&&/hypogeum central corridor/i.test(focusPart.name);
     if(isHypogeum){
      atlas.parts.forEach((p,i)=>{if(p.system==='hypogeum')box.union(bounds[i].clone().translate(new T.Vector3(data[i*4],data[i*4+1],data[i*4+2])));});
     }
     // Empire State pilot: two stops frame a whole system, not one part.
     // The elevator stop frames the full core (the one bank is a thin
     // slab); the mast stop frames the whole spire (the tier is one small
     // part of it). Widen the focus box to the system, the way the
     // hypogeum stop widens to its network. The setback stop keeps the
     // single terrace as its focus: the box centre is then the terrace
     // itself, so it sits at the viewport centre clear of the tour card
     // while the stepped profile rises above it. The focus part stays
     // the single hotspot part, so the concealment still keys off it.
     if(pilot?.slug==='empire-state'&&focusPart){
      const fl=focusPart.name.toLowerCase();
      const sys=fl==='express elevator bank'?'elevators':fl==='mooring mast tier one'?'mast':null;
      if(sys){atlas.parts.forEach((p,i)=>{if(p.system===sys)box.union(bounds[i].clone().translate(new T.Vector3(data[i*4],data[i*4+1],data[i*4+2])));});}
     }
     // Burj Khalifa pilot: the spire stop frames the whole spire (the
     // pinnacle pipe is one thin part of it), the way the Empire State
     // mast stop frames the whole spire. The setback stop keeps the
     // single wing A terraces part as its focus: the box centre is
     // then the terraces themselves, so they sit at the viewport
     // centre clear of the tour card while the stepped profile rises
     // above them.
     if(pilot?.slug==='burj-khalifa'&&focusPart&&focusPart.name.toLowerCase()==='pinnacle pipe'){
      atlas.parts.forEach((p,i)=>{if(p.system==='spire')box.union(bounds[i].clone().translate(new T.Vector3(data[i*4],data[i*4+1],data[i*4+2])));});
     }
     // El Castillo pilot: five stops frame a whole assembly, not one
     // part. The serpent heads stop frames both heads (cranium plus
     // jaw each): the card is about the heads in the plural, and the
     // stair base with both balustrades is the subject. The steps
     // stop frames the whole north stair (all three flights plus the
     // landing apron), because the 91 steps are the stair, not one
     // flight; the capstone stop frames the summit platform (the
     // capstone plus the summit floor plate), because the platform
     // is the 365th step, not the small capstone alone; the jaguar
     // stop frames the whole throne (body, head, legs and tail);
     // the temple stop frames the whole summit temple (the wall is
     // one small part of it). The focus part stays the single
     // hotspot part, so the concealment still keys off it.
     if(pilot?.slug==='el-castillo'&&focusPart){
      const fl=focusPart.name.toLowerCase();
      if(fl==='serpent head, northwest base: cranium'){atlas.parts.forEach((p,i)=>{if(/serpent head, (northwest|northeast) base/i.test(p.name))box.union(bounds[i].clone().translate(new T.Vector3(data[i*4],data[i*4+1],data[i*4+2])));});}
      else if(fl==='lower flight, north stair'){atlas.parts.forEach((p,i)=>{if(/flight, north stair/i.test(p.name)||p.name==='Landing apron, north stair')box.union(bounds[i].clone().translate(new T.Vector3(data[i*4],data[i*4+1],data[i*4+2])));});}
      else if(fl==='final step capstone (the 365th step)'){atlas.parts.forEach((p,i)=>{if(p.name==='Final step capstone (the 365th step)'||p.name==='Summit floor plate')box.union(bounds[i].clone().translate(new T.Vector3(data[i*4],data[i*4+1],data[i*4+2])));});}
      else if(fl==='red jaguar throne, body'){atlas.parts.forEach((p,i)=>{if(/red jaguar throne/i.test(p.name))box.union(bounds[i].clone().translate(new T.Vector3(data[i*4],data[i*4+1],data[i*4+2])));});}
      else if(fl==='north wall, west of doorway'){atlas.parts.forEach((p,i)=>{if(p.system==='summit-temple')box.union(bounds[i].clone().translate(new T.Vector3(data[i*4],data[i*4+1],data[i*4+2])));});}
     }
     if(!box.isEmpty()){
      const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
      const halfFov=T.MathUtils.degToRad(camera.fov/2);
      let distance=Math.max(.07,Math.max(size.y*h/availableHeight,size.x*w/availableWidth/camera.aspect,size.z)/(2*Math.tan(halfFov))*1.35);
      let dir=new T.Vector3(.2,.1,1).normalize();
      // Round 5: a flat part framed from the standard low angle with the
      // camera inside the building reads as a flat field. The arena floor
      // filled the frame edge-on and the rest of the model was out of
      // shot. Frame flat parts the camera would land inside over from
      // higher up, so the floor reads in context with the seating bowl
      // around it. The arena floor is framed from above even though the
      // standard camera lands outside: the low sightline is blocked by
      // the facade wall. The direction is steep enough that the sightline
      // clears the 0.6 tall facade at radius 1.0. The sand disc keeps the
      // standard distance, which already fits it; other flat parts keep
      // the wider fit.
      // insideModel is judged on the single focus part above, before
      // the box was widened, so the trigger survives the widening.
      // Round 6: a stop whose subject sits inside the building (the
      // hypogeum below the floor, the imperial box in the bowl, the
      // seating wedges behind the facade) frames from the standard low
      // angle with the camera inside the structure, against a wall:
      // the hypogeum was a flat tan wall, the box was white columns
      // and a gold floor, the wedges were a beige blank. Frame those
      // from higher up and wider, the same elevated framing that fixed
      // the arena floor stop, so each subject reads with its
      // surroundings. The old flat test was too strict: the corridor
      // and the wedges are wide and low but not flat enough to trip
      // it, and the box is small in every direction. The trigger is
      // the camera landing inside the model. Stops 1, 6 and 7 frame
      // from outside the model and keep the standard angle; the arena
      // floor stop keeps its own fit and its steep angle.
      // The interior stops use a lower elevation than the arena floor
      // (about 33 degrees instead of 39): straight down into the bowl
      // the seating fills the frame and a low subject like the
      // hypogeum grid or the box reads as a flat field with no relief.
      // A lower angle shows the subject's height against its
      // surroundings. It must stay above about 28 degrees, or the
      // facade wall hides the arena entirely: at 27 degrees the
      // hypogeum stop showed the outside of the facade instead of the
      // tunnels. The fit is closer too: the 1.2 minimum put the
      // camera so far back that the box was a speck and the grid a
      // blank, and the seating bowl filled the frame instead of
      // framing the subject. The fit is clamped to the arena's own
      // scale (0.9 to 1.2), so a tiny subject like the box is framed
      // with its podium and arena around it instead of filling the
      // frame alone, and a wide subject like the hypogeum network is
      // not pushed so far back that its grid shrinks to a blank.
      // Without the clamp the fit follows the subject's own size:
      // the hypogeum's depth pushed the camera to 4.3 units and the
      // box's smallness pulled it to 1.1, inside the seating.
      if(insideModel||isSand){
       if(isSand){
        dir=new T.Vector3(.35,.85,1).normalize();
       }else{
        dir=new T.Vector3(.35,.7,1).normalize();
        const rawFit=Math.max(size.x*1.3*w/availableWidth/camera.aspect,size.z*1.3*h/availableHeight,size.y);
        const fit=Math.min(1.2,Math.max(0.9,rawFit));
        distance=Math.max(.07,fit/(2*Math.tan(halfFov))*1.35);
       }
      }
      // Round 7: per-stop framing for the three stops camera-only work
      // never landed. The hypogeum needs a steep top-down view through
      // the arena opening: at 33 degrees the sightline hits the attic
      // wall (0.76 tall at radius 1.0) and the camera sees the cavea
      // underside instead of the grid. The box needs a closer fit with
      // the arena floor behind it: at arena scale the 0.114 box is a
      // speck. The wedges need a low oblique view from over the arena:
      // from above, the steps read as a smooth sheet, and the risers
      // only read from low over the arena floor. The wedge camera sits
      // below the sail canopy (y 0.48) so the sails never block it.
      const isBox=!!focusPart&&/imperial box \(pulvinar\)/i.test(focusPart.name);
      const isWedges=!!focusPart&&/maenianum primum wedges/i.test(focusPart.name);
      if(isHypogeum){
       dir=new T.Vector3(0.30,1.0,0.55).normalize();
       distance=Math.max(.07,1.7/(2*Math.tan(halfFov))*1.35);
      }else if(isBox){
       dir=new T.Vector3(0.25,0.9,0.6).normalize();
       distance=Math.max(.07,0.55/(2*Math.tan(halfFov))*1.35);
      }else if(isWedges){
       const off=new T.Vector3(-0.50,0.29,0.59);
       distance=off.length();dir=off.normalize();
      }
      // Empire State pilot: per-stop framing, calibrated from the renders.
      // Polish round (probe-esb-tour-polish, 1280x800): the clear band
      // runs from the header bottom (y 162) to the tour card top (y 458),
      // so a stop's subject sits near the viewport centre (y 400). The
      // building top must stay on screen: at the tower's screen column
      // (x 640) the header is empty above y 90, between the title and
      // the top buttons, so the tip may sit in that gap. The distance
      // is esbFit(f), so the visible height at the target is 1.35*f.
      // The eagles and the terrace stops pull back to a full-tower fit
      // (5.0): the tip, 2.33 above the eagles and 2.30 above the
      // terrace, lands at y 125, in the clear gap between the header
      // buttons and the title, the subject stays at the centre, and
      // the base clears the card. A fit of 6.0 put the tip at y 170
      // but shrank the tower to a sliver and the eagles to an
      // unreadable speck. The railing fit (1.75) puts the mast tip at
      // y 170 with the deck at the centre. The mast stop aims at the crown
      // (y 1.9) instead of the spire centre, so the whole crown and
      // spire clear the card, and fits 2.1. The lobby stops frame low,
      // near lobby height, through the hidden base and the hidden steel
      // frame (its low-rise column grid stood in front of both
      // subjects); the ceiling caps the camera elevation there, so the
      // room reads by pulling back (motifs 0.38, relief 0.45), not by
      // rising. The elevator stop is unchanged (2.9).
      // Fix round (probe, 1919x998 and 1280x800, full DOM screenshots):
      // the live click test failed two stops the polish probe had passed.
      // Stop 2, motifs: the outside camera showed the shaft facade across
      // the top, the green Tier 1 terrace slab across the middle, a white
      // void, then the floor slab, so the room never read. The fix is an
      // interior camera: the room is a flat pancake (0.26 wide, 0.061
      // tall, 0.126 deep), so no outside framing shows floor, ceiling
      // and back wall together, and the tower envelope above the lobby
      // is now hidden for the lobby stops. The camera sits inside the
      // room at its north east corner, past the north wall, looking
      // south west at the motifs on the south wall, so the upper marble
      // walls stay visible as the back wall and the coffered ceiling
      // caps the top of the frame. A straight on shot cannot fit the
      // 0.12 wide motifs at 1280x800 from inside the room (the room is
      // only 0.126 deep), so the corner angle is what fits both widths.
      // The aim sits 0.034 east of the motifs centre: screen right
      // points west and north from this corner, so an east aim moves
      // the motifs right in the frame, and the eastmost motif panel
      // clears the Systems panel at the left edge at both widths.
      // (An aim west of the centre moved them left instead.)
      // Stop 7, mast: the tip was visible but the crown's lower gold
      // striped section ran behind the tour card. Pulling back alone
      // shrinks the assembly toward the viewport centre and barely
      // moves its lower end, so the aim drops from the crown centre
      // (y 1.9) to below the crown base (y 1.6): the whole assembly
      // shifts up, the deck and the gold striped shaft top sit clear
      // of the card top at both widths, and the fit grows to 2.3 for
      // top margin.
      let aim=center;
      if(pilot?.slug==='empire-state'&&focusPart){
       const fl=focusPart.name.toLowerCase();
       const esbFit=(f:number)=>Math.max(.07,f/(2*Math.tan(halfFov))*1.35);
       if(fl==='concrete entry eagles'){dir=new T.Vector3(1,0.18,0.3).normalize();distance=esbFit(5.0);}
       else if(fl==='bronze narrative motifs'){dir=new T.Vector3(0.68,0.06,-0.73).normalize();distance=esbFit(0.058);aim=new T.Vector3(0.218,0.035,0.0585);}
       else if(fl==='aluminum building relief'){dir=new T.Vector3(1,0.08,0.15).normalize();distance=esbFit(0.45);}
       else if(fl==='express elevator bank'){dir=new T.Vector3(0.4,0.05,1).normalize();distance=esbFit(2.9);}
       else if(fl==='tier 1 setback terrace'){dir=new T.Vector3(0.4,0.18,1).normalize();distance=esbFit(5.0);}
       else if(fl==='86th floor open deck railing'){dir=new T.Vector3(0.35,0.3,1).normalize();distance=esbFit(1.75);}
       else if(fl==='mooring mast tier one'){dir=new T.Vector3(0.3,0.45,1).normalize();distance=esbFit(2.3);aim=new T.Vector3(0,1.6,0);}
      }
      // Burj Khalifa pilot: per-stop framing, calibrated from the renders.
      // The tower is a needle 2.407 tall and about 0.34 wide, so the
      // full-tower stops use the same fit 5.0 as the Empire State: the
      // tip, 2.33 above the lake and 1.83 above the terraces, lands in
      // the clear gap between the header buttons and the title, the
      // subject stays at the centre, and the base clears the card. The
      // lake stop looks from a steeper three-quarter view (25 degrees)
      // so the flat lake reads as a disc, not an edge-on streak, with
      // the tower rising behind it. The setback and cladding stops look
      // at wing A from its own side (+x), so the stepping and the glass
      // face read, and aim low (y 0.45 and 0.35) so the subject's base
      // clears the card while the tip stays in the gap.
      // Fix round (probe, 1919x998 and 1280x800, full DOM screenshots):
      // the live click test failed the three deck stops the build probe
      // had passed. The slabs are thin plates about 0.07 wide in a 2.4
      // tall tower, and the old low three-quarter view (27 degrees)
      // showed each plate edge-on as a thin orange stripe, with the
      // tower base running behind the tour card. The fix is a steep
      // top-down view (about 50 degrees): the horizontal plates read
      // as orange discs instead of stripes, and the steeper view
      // compresses the tower's projected height, so the aim can drop
      // further below the slab (y 0.65 for the two lower decks, y 0.55
      // for the SKY) and the whole tower shifts up until the base
      // clears the card top at both widths, while the fits (3.0 for
      // the lower decks, 2.8 for the SKY) keep the spire tip in the
      // header gap. The spire stop aims below the spire base (y 1.6)
      // instead of the spire centre, so the whole crown and spire
      // assembly, core crown included, clears the card, and fits 2.3
      // for top margin.
      if(pilot?.slug==='burj-khalifa'&&focusPart){
       const fl=focusPart.name.toLowerCase();
       const burjFit=(f:number)=>Math.max(.07,f/(2*Math.tan(halfFov))*1.35);
       if(fl==='burj khalifa lake'){dir=new T.Vector3(0.35,0.5,1).normalize();distance=burjFit(5.0);}
       else if(fl==='wing a setback terraces'){dir=new T.Vector3(1,0.18,0.3).normalize();distance=burjFit(4.0);aim=new T.Vector3(0,0.45,0);}
       else if(fl==='curtain wall, wing a'){dir=new T.Vector3(1,0.12,0.25).normalize();distance=burjFit(4.0);aim=new T.Vector3(0.085,0.35,0);}
       else if(fl==='at.mosphere restaurant'){dir=new T.Vector3(0.4,1.3,1).normalize();distance=burjFit(3.0);aim=new T.Vector3(0,0.65,0);}
       else if(fl==='observation deck, level 124'){dir=new T.Vector3(0.4,1.3,1).normalize();distance=burjFit(3.0);aim=new T.Vector3(0,0.65,0);}
       else if(fl==='at the top sky, level 148'){dir=new T.Vector3(0.4,1.3,1).normalize();distance=burjFit(2.8);aim=new T.Vector3(0,0.55,0);}
       else if(fl==='pinnacle pipe'){dir=new T.Vector3(0.3,0.45,1).normalize();distance=burjFit(2.3);aim=new T.Vector3(0,1.6,0);}
      }
      // El Castillo pilot: per-stop framing, calibrated from the renders.
      // North is -z: the main stair, the serpent heads, the shadow band
      // and the temple doorway all face north, away from the default
      // three-quarter view from the south east, so the north-face stops
      // look from the north west. The first cameras were too low and
      // too close (fit 1.2 at 12 degrees for the serpent heads): the
      // ground disc and the limestone cap filled the frame and the head
      // was a speck. The second cameras went too far the other way
      // (40 degrees, fit 4.0): the bedrock slab, a flat blue table
      // 4.8 m across, filled the frame face-on and the pyramid shrank
      // to the top edge. The third cameras sat at about 25 degrees
      // with a tighter fit, so the pyramid face fills the frame, and
      // the foundation hides at every stop except the cenote (the scene
      // does not occlude below-ground parts, so the bedrock slab
      // rendered on top of the inner pyramid and the subjects). The
      // live click test failed five of those stops: the framing was
      // still a middle distance that showed neither the whole pyramid
      // nor the subject, too close and too steep, cropping the pyramid
      // and hiding subject bases behind the tour card, and the
      // azimuth sightline sliced across every frame. Fix round: each
      // failing stop now commits to its subject. The serpent heads
      // stop is a close-up of the stair base from the north at about
      // 11 degrees, both heads with the balustrades and the lower
      // stair behind them, so the heads (which carry a snout, a brow
      // ridge and two eyes each) read as heads. The shadow stop pulls
      // back to fit 2.8 and looks from the west north west, so the
      // whole north face with the summit is in frame and the band's
      // face, which looks west, reads as a diagonal orange ribbon on
      // the balustrade; the west serpent body hides for this stop
      // because its tube weaves across the band, and the inner
      // pyramid hides too because it covers the band from this angle
      // (see elCastilloConcealedSystems). The capstone stop
      // pulls back to fit 2.0 at about 29 degrees and frames the
      // summit platform (highlighted whole) with the temple behind
      // it, so the platform reads as one distinct orange step. The
      // temple stop pulls in to fit 1.6 at about 16 degrees, so the
      // north wall and the doorway read face-on and the temple clears
      // the card. The jaguar stop pulls in to fit 0.7 from the south
      // at about 51 degrees with the aim raised above the figure, so
      // the sightline clears the wall ring and the figure reads at
      // about 180 px wide. The bone rows stop looks from the south
      // at about 32 degrees, so the two rows read face-on as two
      // parallel red bars on the back wall. The azimuth sightline and
      // the sun path arc hide during the whole tour (see
      // elCastilloConcealedSystems), and the current stop's hotspot
      // dots hide too, so no dot covers a small subject. The three
      // passing stops (steps, Chac Mool, cenote) keep their cameras.
      // Round 2, from the probe of round 1: the heads close-up at
      // fit 0.85 was still a jumble of stair treads filling the
      // frame, so the heads stop pulls back to fit 1.7 at about 12
      // degrees, both heads with the stair base and the balustrades
      // in context, and both serpent bodies hide because the green
      // tube hangs down in front of the northwest head. The shadow
      // band still did not read: its west face sits flush with (a
      // hair inside) the west ramp's west face, so the ramp covers
      // it, and the east serpent body crossed the frame, so the
      // equinox stop now hides both west ramps and both serpent
      // bodies and the band reads as a free orange ribbon. The
      // capstone stop drops to about 19 degrees at fit 2.2, so the
      // platform's edge reads as a step with the temple behind it
      // instead of a top-down jumble. The temple stop centres the
      // temple (aim 2.2) at fit 1.4 and about 14 degrees, so the
      // whole temple including its base and the doorway clears the
      // card. The jaguar stop hides the inner temple wall ring and
      // drops to about 27 degrees from the south east, so the jaguar
      // reads in profile (head, body, legs, tail) instead of as a
      // red slab from above. Round 3, from the probe of round 2: the
      // heads are only 1.75 m tall (0.14 units), so at fit 1.7 they
      // were 70 px and did not read; the heads stop pulls in to fit
      // 1.0 at about 11 degrees, both heads about 100 px with the
      // stair base and the balustrades in context. The shadow band
      // still did not read even with the ramps and the serpent bodies
      // hidden; the diagnostic (systems back on one at a time) proved
      // the inner pyramid covers it from the west north west, so the
      // equinox stop now hides the inner-substructure system as well
      // and pulls in to fit 2.8 so the seven triangles are bigger.
      // The capstone stop centres the platform (aim 2.2) at fit 2.4,
      // so the whole platform clears the card. The temple stop pulls
      // back to fit 1.8 and centres the temple (aim 2.22), so the
      // whole temple including its base and the doorway clears the
      // card. Round 4, from the probe of round 3: raising the aim
      // moves the subject DOWN in the frame (the aim is the point the
      // camera looks at, so a point below a higher aim sits lower),
      // which is why the heads at aim 0.35 and the platform at aim
      // 2.2 both slid behind the card. The heads stop drops the aim
      // to 0.1, so the heads (centre 0.25) sit above the card; the
      // capstone stop drops the aim to 1.8 at fit 2.0, so the platform
      // sits above the card with the temple behind it. The temple
      // stop drops to about 8 degrees at fit 1.4, so the north wall
      // reads face-on and the doorway opening reads as a rectangle
      // instead of a foreshortened slot. Round 5: at 1280x800 the
      // card starts higher in the frame, so the heads (stop 1) and
      // the jaguar (stop 7) sat on the card's top edge there while
      // reading fine at 1919. Both aims drop a touch (heads 0.1 to
      // 0.0, jaguar 1.5 to 1.44), which lifts the subjects clear of
      // the card at 1280 without moving them out of place at 1919.
      // Round 6, wide framing: the live re-test failed the round 1
      // close-ups (the heads were red blobs with no features, the
      // band was rectangles, the capstone a top-down jumble, the
      // Chac Mool a tiny block) and the probe had passed them all,
      // because the probe judges a highlight present as the subject
      // reading. The probe is not trusted for pass or fail on this
      // building, only for gross errors. The exterior stops now frame
      // the whole pyramid (fit 6.0, the width of the 6.44 wide base
      // from the north needs it at both widths: at fit 3.5 the near
      // apron corners fall outside the 26 degree horizontal half
      // field at 1280) at a low 12 to 15 degree elevation, with the
      // aim dropped below the pyramid centre (y 0.5 to 0.7) so the
      // whole stack sits above the tour card: the focus band centres
      // the aim at y 459 at 1919 and 360 at 1280, while the live card
      // top sits near 663 at 1919 and 465 at 1280, so a subject
      // centred on the aim has only about 190 px of clearance below
      // it at 1919 and 100 px at 1280. The band stop looks from the
      // west north west, more westerly than round 1, so the band's
      // west face reads nearer face-on and the seven-triangle zigzag
      // reads instead of rectangles; the band is one slab, there are
      // no separate triangle parts. The steps stop looks from the
      // north west corner so two stairways read. The capstone stop
      // frames the summit assembly at fit 2.0 from 12 degrees, the
      // platform a wide orange step with the temple behind it. The
      // temple stop pulls back to fit 1.7 at 8 degrees. The Chac Mool
      // stop is a new close interior shot: the wall ring hides too
      // (see elCastilloConcealedParts), the camera sits at eye level
      // from the north east at fit 0.55, the figure about 120 px, the
      // sightline clearing the inner step rings (the top ring is
      // 1.36, the sightline stays above 1.48). The jaguar widens to
      // fit 0.9 with the aim dropped to 1.35, so the whole animal
      // clears the tall jaguar card (402 chars) at 1280. The bone
      // rows widen to fit 1.0. The cenote widens to fit 5.5 from the
      // south east at 15 degrees, pyramid above and cavity below.
      // Round 6b: the probe renders (looked at directly, not the
      // probe's verdicts) showed three of the round 6 shots still
      // failing. The band read as rectangles because the WNW angle
      // foreshortens its teeth, so it goes near due west, face-on,
      // fit 4.2. The capstone read as a tall orange block from 12
      // degrees, so it goes to 33 degrees down at fit 2.6, the Burj
      // deck solution for a thin plate. The Chac Mool eye-level shot
      // filled the frame with the brown inner pyramid and the tunnel
      // shaft, so it goes back to a 42 degree top-down view into the
      // open room at fit 1.8, figure about 60 px, tunnel shaft
      // hidden. The bone rows were small in a frame of peach pyramid
      // slopes, so the camera drops to 20 degrees at fit 0.65 with
      // the wall ring hidden, rows about 330 px wide. Round 6c: the
      // capstone summit still sat low in the frame with the platform
      // at the card edge, so the aim drops to the upper terraces
      // (y 1.3) and the platform and temple sit in the upper middle,
      // clear of the card. The Chac Mool figure was still a small red
      // block at fit 1.8, so it goes to fit 1.2, figure about 90 px.
      // Round 6d: the 1280 probe showed the wide exterior stops
      // sitting low, the stair base and the cenote cavity at the card
      // edge, so the aims lift 0.25 and the wide fits go 5.5 to 6.0
      // (6.2 for the cenote), giving the base and the cavity room
      // above the card at both widths.
      if(pilot?.slug==='el-castillo'&&focusPart){
       const fl=focusPart.name.toLowerCase();
       const elFit=(f:number)=>Math.max(.07,f/(2*Math.tan(halfFov))*1.35);
       if(fl==='serpent head, northwest base: cranium'){dir=new T.Vector3(0.12,0.25,-0.98).normalize();distance=elFit(6.0);aim=new T.Vector3(0,0.25,0);}
       else if(fl==='equinox shadow band'){dir=new T.Vector3(-0.95,0.2,-0.25).normalize();distance=elFit(4.2);aim=new T.Vector3(-0.3,1.15,-1.5);}
       else if(fl==='lower flight, north stair'){dir=new T.Vector3(-0.65,0.22,-0.75).normalize();distance=elFit(6.0);aim=new T.Vector3(0,0.35,0);}
       else if(fl==='final step capstone (the 365th step)'){dir=new T.Vector3(0.15,0.65,-1).normalize();distance=elFit(2.6);aim=new T.Vector3(0,1.3,0);}
       else if(fl==='north wall, west of doorway'){dir=new T.Vector3(0.2,0.14,-1).normalize();distance=elFit(1.7);aim=new T.Vector3(0,2.02,0);}
       else if(fl==='chacmool figure, torso and head'){dir=new T.Vector3(0.5,0.75,-0.65).normalize();distance=elFit(1.2);aim=new T.Vector3(0.02,1.47,-0.09);}
       else if(fl==='red jaguar throne, body'){dir=new T.Vector3(0.7,0.45,0.55).normalize();distance=elFit(0.9);aim=new T.Vector3(0,1.35,0.14);}
       else if(fl==='bone rows, south chamber back wall'){dir=new T.Vector3(0.12,0.35,0.92).normalize();distance=elFit(0.65);aim=new T.Vector3(0,1.55,-0.2);}
       else if(fl==='cenote water body'){dir=new T.Vector3(0.55,0.3,1).normalize();distance=elFit(6.2);aim=new T.Vector3(0,0.05,0);}
      }
      controls.maxDistance=Math.max(40,distance*2);
      controls.target.copy(aim);
      camera.position.copy(aim).addScaledVector(dir,distance);
      controls.update();dirty=true;
     }
    }else if(lastFocus){
     camera.clearViewOffset();fit(s.view,amount);
    }
    lastFocus=focusKey;
   }
   controls.enableRotate=amount<.8;controls.mouseButtons.LEFT=amount<.8?T.MOUSE.ROTATE:T.MOUSE.PAN;controls.touches.ONE=amount<.8?T.TOUCH.ROTATE:T.TOUCH.PAN;ground.visible=platform.visible=ring.visible=innerRing.visible=(amount<.5||!!s.poster)&&!s.isolate;markers.visible=amount>.75&&!s.poster&&(s.mode??'explode')!=='floors';controls.autoRotate=s.rotate&&!s.isolate&&amount<.4;controls.autoRotateSpeed=.65;controls.update();if(controls.autoRotate)dirty=true;
   // Poster pilot: scale figures ride the arena layer in Floors mode and
   // stand on the assembled floor otherwise. Hidden during tours and
   // isolation, where they would sit in the way of the framing. The
   // toggle flips visibility, so a change must dirty the frame or the
   // toggle appears to do nothing.
   const showFigures=!!s.scaleFigures&&ready&&!s.isolate&&(s.mode??'explode')!=='tour'&&((s.mode??'explode')==='floors'||amount<.05);
   figures.visible=showFigures;
   if(showFigures)figures.position.y=sandTop+((s.mode??'explode')==='floors'?floorGap*amount:0);
   if(showFigures!==lastScaleFigures){lastScaleFigures=showFigures;dirty=true;}
   // Round 4: contact shadows ride the receiver layer's lift, in Floors
   // mode live and in the poster stage. The bottom layer's disc is a
   // contact halo on the platform.
   const showDiscs=ready&&!s.isolate&&(s.mode??'explode')==='floors'&&amount>.05;
   contactDiscs.forEach((d,li)=>{if(!d)return;d.visible=showDiscs;if(showDiscs)d.position.y=li===0?0.004:receiverTop[li-1]+(li-1)*floorGap*amount+0.004;});
   if(showDiscs!==lastDiscs){lastDiscs=showDiscs;dirty=true;}
   if(dirty){renderer.render(scene,camera);targets=[];if(amount>.45){const hasSolid=atlas.parts.some((p,i)=>data[i*4+3]>.5);atlas.parts.forEach((p,i)=>{if(data[i*4+3]<.5)return;let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;for(let corner=0;corner<8;corner++){projected.set(p.bounds[(corner&1)?1:0][0]+data[i*4],p.bounds[(corner&2)?1:0][1]+data[i*4+1],p.bounds[(corner&4)?1:0][2]+data[i*4+2]).project(camera);const x=(projected.x+1)*el.clientWidth/2,y=(1-projected.y)*el.clientHeight/2;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}projected.copy(centers[i]).add(new T.Vector3(data[i*4],data[i*4+1],data[i*4+2])).project(camera);if(projected.z< -1||projected.z>1)return;targets.push({index:i,x:(projected.x+1)*el.clientWidth/2,y:(1-projected.y)*el.clientHeight/2,left,right,top,bottom});});}
   // Story hotspots follow their part (assembled or exploded). Round 5:
   // in Floors mode the layers move apart and the dots stay behind in
   // the gaps, floating between layers, so they are hidden there. They
   // stay in Explode mode and in the Tour, where they anchor the stops.
   // Burj Khalifa tour, deck stops: the four observatory slabs
   // (At.mosphere, level 124, At the Top SKY, The Lounge) are 20 to
   // 30 px plates while the spire tip stays in frame, and a 30 px
   // hotspot dot with its ping ring covers any of them. While the
   // focus is one of the three deck stops, hide all four deck dots,
   // plus the elevators dot: the double-deck observation elevators
   // run straight through the deck footprint, so their dot sits on
   // the plate too (it covered the At.mosphere slab). The orange
   // highlight and the tour card already point at the subject. The
   // dots return in Explode mode and at the other tour stops, and the
   // other pilots are untouched.
   const focusPartName=s.focus?atlas.parts.find(q=>s.focus!.ids.includes(q.id))?.name.toLowerCase()??'':'';
   const burjDeckStop=pilot?.slug==='burj-khalifa'&&(s.mode??'explode')==='tour'&&(focusPartName==='at.mosphere restaurant'||focusPartName==='observation deck, level 124'||focusPartName==='at the top sky, level 148');
   const burjDeckDot=/at\.mosphere restaurant|observation deck, level 124|at the top sky, level 148|the lounge observatory|double-deck observation elevators/i;
   // El Castillo tour: hide the current stop's own hotspot dots, so no
   // dot covers a small subject (the serpent heads, the jaguar and the
   // bone rows are all smaller than a dot with its ping ring). The
   // highlight set is the stop's subject, so a dot on any highlighted
   // part hides. The other stops' dots stay as context, and the dots
   // return in Explode mode and at the other tour stops, and the other
   // pilots are untouched.
   const elTourHighlight=(s.mode??'explode')==='tour'&&pilot?.slug==='el-castillo'?new Set(s.highlight??[]):null;
   hotspotDefs.forEach((h,k)=>{
    const i=hotspotIdx[k],dot=dots[k];
    if((s.mode??'explode')==='floors'){dot.hidden=true;if(openHotspot===k)closeHotspot();return;}
    if(burjDeckStop&&burjDeckDot.test(h.part)){dot.hidden=true;if(openHotspot===k)closeHotspot();return;}
    if(elTourHighlight&&i>=0&&elTourHighlight.has(atlas.parts[i].id)){dot.hidden=true;if(openHotspot===k)closeHotspot();return;}
    if(i<0||!ready||data[i*4+3]<.5){dot.hidden=true;if(openHotspot===k)closeHotspot();return;}
    const b0=bounds[i].min,b1=bounds[i].max;
    projected.set((b0.x+b1.x)/2+data[i*4],b1.y+data[i*4+1]+.03,(b0.z+b1.z)/2+data[i*4+2]).project(camera);
    if(projected.z<-1||projected.z>1){dot.hidden=true;if(openHotspot===k)closeHotspot();return;}
    dot.hidden=false;
    dot.style.transform=`translate(${((projected.x+1)*el.clientWidth/2).toFixed(1)}px,${((1-projected.y)*el.clientHeight/2).toFixed(1)}px)`;
   });
   // Colosseum pilot: floor labels ride their layer as it separates.
   // Round 4: the labels ARE the layer names now. The leader lines to
   // the Floors panel rows are gone: their dots floated in mid-air in
   // every re-test, the lines ran off the bottom of the panel, and the
   // row margins the lines needed pushed the Hypogeum row below the fold.
   if((s.mode??'explode')==='floors'&&ready&&amount>.05){
    const points=layerLabelPoints();
    pilotLayers.forEach((_,li)=>{
     const lab=floorLabels[li];
     const anyVisible=atlas.parts.some((p,i)=>layerOf(p)===li&&data[i*4+3]>.5);
     const pt=points[li];
     if(!anyVisible||!pt){lab.hidden=true;return;}
     lab.hidden=false;
     lab.style.left=`${pt.x.toFixed(1)}px`;
     lab.style.top=`${pt.y.toFixed(1)}px`;
    });
   }else{floorLabels.forEach(lab=>{lab.hidden=true;});}
   dirty=false;}

  // Poster pilot: render the current view plus the three poster insets from
  // the real model, all synchronously in one task so the canvas capture is
  // never blank. The animate loop restores the live view afterwards.
  if(captureRef){
   captureRef.current=()=>{
    if(!ready)return null;
    const renderNow=()=>renderer.render(scene,camera);
    camera.clearViewOffset();
    // The exploded-part markers and scale figures are live-view helpers;
    // they read as dust in a still poster, so hide them for all captures.
    const savedMarkersVisible=markers.visible,savedFiguresVisible=figures.visible;
    markers.visible=false;figures.visible=false;
    // Round 7: the tour highlight is a live-view emphasis, not part of
    // the poster. Zero it for all captures. The tour has already exited
    // by the time a poster is made, so this is belt and braces.
    const savedHighlightData=highlightData.slice();
    highlightData.fill(0);highlightTexture.needsUpdate=true;
    // The layer contact shadows stay visible for the main capture: they
    // are part of the poster, not live-view helpers. They are hidden below,
    // before the inset renders, so the plan, section and facade stay clean.
    renderNow();
    const main=renderer.domElement.toDataURL('image/png');
    const labelAnchors=layerLabelPoints();
    const savedDiscsVisible=contactDiscs.map(d=>d?d.visible:false);
    contactDiscs.forEach(d=>{if(d)d.visible=false;});
    const savedPos=camera.position.clone(),savedTarget=controls.target.clone();
    const savedData=data.slice();
    const zeroOffsets=()=>{atlas.parts.forEach((p,i)=>{data[i*4]=0;data[i*4+1]=0;data[i*4+2]=0;});partTexture.needsUpdate=true;};
    const restoreData=()=>{data.set(savedData);partTexture.needsUpdate=true;};
    // Plan: assembled top-down view. The arena floor and the awning are
    // hidden so the facade ring, seating bowl and hypogeum read as a plan
    // instead of a stack of overlapping discs. Framed to fit the wide plan
    // inset after the poster's cover crop of the viewport render.
    zeroOffsets();
    atlas.parts.forEach((p,i)=>{const li=layerOf(p);if(li===1||li===3)data[i*4+3]=0;});
    partTexture.needsUpdate=true;
    const insetAspect=368/150;
    const planVh=Math.max(modelSize.x*1.12,modelSize.z*1.12*insetAspect)/camera.aspect;
    const planDist=planVh/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2)));
    camera.up.set(0,0,-1);
    camera.position.set(0,modelCenter.y+planDist,0);controls.target.set(0,modelCenter.y,0);controls.update();renderNow();
    const plan=renderer.domElement.toDataURL('image/png');
    camera.up.set(0,1,0);
    // Section: assembled, front half clipped away, three-quarter view, so
    // the whole structure reads as one cutaway. The live camera is framed
    // for the separated stack, far too wide for the assembled model, so
    // the section is framed from the assembled bounds here; otherwise it
    // renders as a thin slice at the bottom of an empty frame. The
    // clipped model is the back half (z below 0), so the target sits
    // slightly behind the centre.
    atlas.parts.forEach((p,i)=>{data[i*4+3]=savedData[i*4+3];});
    partTexture.needsUpdate=true;
    renderer.clippingPlanes=[new T.Plane(new T.Vector3(0,0,-1),0)];
    const secHalfFov=T.MathUtils.degToRad(camera.fov/2);
    const secDist=Math.max(modelSize.y/(2*Math.tan(secHalfFov)),modelSize.x/(2*Math.tan(secHalfFov)*camera.aspect))*1.1;
    const secTarget=new T.Vector3(0,modelCenter.y,-modelSize.z*0.15);
    camera.position.copy(secTarget).addScaledVector(new T.Vector3(0.35,0.06,1).normalize(),secDist);
    controls.target.copy(secTarget);controls.update();renderNow();
    const section=renderer.domElement.toDataURL('image/png');
    renderer.clippingPlanes=[];
    restoreData();
    // Facade detail: close on the front arches (Doric, Ionic, Corinthian
    // tiers), in their lifted Floors position. The target is the front
    // band of the facade ring, not the ring's empty centre.
    let fcx=0,fcy=0,fcz=0,fcn=0;
    atlas.parts.forEach((p,i)=>{if(p.system!=='facade'||p.bounds[1][2]<0.95)return;const c=centers[i];fcx+=c.x+data[i*4];fcy+=c.y+data[i*4+1];fcz+=c.z+data[i*4+2];fcn++;});
    if(fcn===0){atlas.parts.forEach((p,i)=>{if(p.system!=='facade')return;const c=centers[i];fcx+=c.x+data[i*4];fcy+=c.y+data[i*4+1];fcz+=c.z+data[i*4+2];fcn++;});}
    const fcenter=new T.Vector3(fcx/Math.max(1,fcn),fcy/Math.max(1,fcn),fcz/Math.max(1,fcn));
    const fdir=new T.Vector3(0.12,0.10,1).normalize();
    camera.position.copy(fcenter).addScaledVector(fdir,0.9);controls.target.copy(fcenter);controls.update();renderNow();
    const facade=renderer.domElement.toDataURL('image/png');
    camera.position.copy(savedPos);controls.target.copy(savedTarget);controls.update();
    markers.visible=savedMarkersVisible;figures.visible=savedFiguresVisible;highlightData.set(savedHighlightData);highlightTexture.needsUpdate=true;contactDiscs.forEach((d,i)=>{if(d)d.visible=savedDiscsVisible[i];});
    fit(latest.current.view,amount);renderNow();dirty=true;
    return {main,plan,section,facade,labelAnchors,viewWidth:el.clientWidth,viewHeight:el.clientHeight};
   };
  }
  };animate();
  const contextLost=(e:Event)=>{e.preventDefault();onError('The 3D session was paused by your device. Reload to continue.');};renderer.domElement.addEventListener('webglcontextlost',contextLost);
  return()=>{disposed=true;abort.abort();cancelAnimationFrame(frame);observer.disconnect();controls.dispose();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());depthMaterial.dispose();scene.traverse(o=>{if(o instanceof T.Mesh&&!geometries.includes(o.geometry)){o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m.dispose());}});env.dispose();partTexture.dispose();selectionTexture.dispose();highlightTexture.dispose();markerGeometry.dispose();markerMaterial.dispose();shadowTex.dispose();shadowRingTex.dispose();hover.remove();hotspotLayer.remove();floorLabelLayer.remove();if(captureRef)captureRef.current=null;renderer.dispose();renderer.domElement.remove();};
 },[atlas,pilot]);
 return <div className="scene" ref={host}/>;
}
