import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { encodeGraphDiffusionVectorField } from './pim-codec.mjs';
import { buildCurvedSurfaceMesh } from './curved-surfaces.js';

const STORAGE_KEY = 'atlantist.information-model.project.v3';
const LEGACY_KEYS = ['atlantist.polywave-studio.project.v2', 'atlantist.browser-studio.project.v1'];
const $ = (id) => document.getElementById(id);
const canvas = $('model-canvas');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x091522);
scene.fog = new THREE.Fog(0x091522, 42, 130);
const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 1000);
camera.position.set(14, 12, 16);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 1, 0);
const transform = new TransformControls(camera, renderer.domElement);
scene.add(transform.getHelper());
transform.addEventListener('dragging-changed', event => { controls.enabled = !event.value; });
transform.addEventListener('objectChange', () => syncSelectedTransform());
transform.addEventListener('mouseUp', () => { save(); renderProperties(); });
scene.add(new THREE.HemisphereLight(0xc7e8fb, 0x263448, 2.1));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
keyLight.position.set(8, 18, 11); keyLight.castShadow = true; scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0x687fff, .7);
fillLight.position.set(-9, 7, -8); scene.add(fillLight);
const grid = new THREE.GridHelper(60, 60, 0x315b72, 0x1c384c); grid.position.y = -.018; scene.add(grid);
const axes = new THREE.AxesHelper(2.5); axes.position.y = .01; scene.add(axes);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.ShadowMaterial({ opacity: .16 }));
ground.rotation.x = -Math.PI / 2; ground.position.y = -.03; ground.receiveShadow = true; scene.add(ground);
const modelGroup = new THREE.Group(); scene.add(modelGroup);
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const materials = {
  wall: new THREE.MeshStandardMaterial({ color: 0x91a8b8, roughness: .76, metalness: .08 }),
  column: new THREE.MeshStandardMaterial({ color: 0x5bbbd0, roughness: .44, metalness: .2 }),
  floor: new THREE.MeshStandardMaterial({ color: 0x657a93, roughness: .83, metalness: .04, side: THREE.DoubleSide }),
  freeform: new THREE.MeshStandardMaterial({ color: 0x6b9baf, roughness: .48, metalness: .1, side: THREE.DoubleSide }),
  selected: new THREE.MeshStandardMaterial({ color: 0x76e6f4, emissive: 0x123e58, roughness: .36, side: THREE.DoubleSide }),
};
let project = emptyProject();
let selectedId = null, activeTool = 'select', activeMode = 'model', toastTimer, saveTimer;
let providerReachable = false;
let lastFrame = 0;

function emptyProject(name = 'Untitled project') {
  return { schema: 'atlantist-information-model', version: 3, name, units: 'm', environment: { windSpeed: null, snowLoad: null, seismic: null, soilCapacity: null }, elements: [], polywaveRecords: [] };
}
function makeId() { return 'obj_' + Math.random().toString(36).slice(2, 11); }
function defaults(type) {
  if (type === 'wall') return { type, name: 'Segment', length: 5, height: 3, thickness: .2, x: 0, y: 1.5, z: 0, rotation: 0 };
  if (type === 'column') return { type, name: 'Support node', width: .35, depth: .35, height: 3, x: 0, y: 1.5, z: 0, rotation: 0 };
  if (type === 'floor') return { type, name: 'Planar surface', width: 6, depth: 5, thickness: .2, x: 0, y: .12, z: 0, rotation: 0 };
  if (type === 'freeform') return { type, name: 'Freeform surface', width: 6, depth: 5, tessellation: 8, controlPoints: makeControlGrid(6, 5), x: 0, y: 2.2, z: 0, rotation: 0, rotationEuler: [0, 0, 0], scale: [1, 1, 1] };
  if (type === 'engineSurface') return { type, name: 'Parametric surface', surface_type: 'paraboloid_elliptic', parameters: surfaceDefaults('paraboloid_elliptic'), x: 0, y: 2, z: 0, rotation: 0 };
}
const surfaceFamilies=['hyperboloid_one','paraboloid_elliptic','paraboloid_hyperbolic','ruled','nurbs','revolution','sweep','loft'];
function surfaceDefaults(family) {
  if(family==='hyperboloid_one')return {radius_a:2,waist_c:1,half_height:3,segments_u:32,segments_v:24};
  if(family==='paraboloid_hyperbolic'||family==='paraboloid_elliptic')return {a:3,b:2,p:.8,half_height:3,segments_u:32,segments_v:24};
  if(family==='ruled')return {segments_along:16,segments_curve:24,curve1:[{x:-4,y:0,z:-2},{x:0,y:0,z:2},{x:4,y:0,z:-2}],curve2:[{x:-4,y:4,z:-2},{x:0,y:4,z:2},{x:4,y:4,z:-2}]};
  if(family==='nurbs')return {segments_u:24,segments_v:24,degree_u:2,degree_v:2};
  if(family==='revolution')return {segments_u:32,segments_v:20};
  if(family==='sweep')return {segments_path:32,segments_profile:12};
  if(family==='loft')return {};
  return surfaceDefaults('paraboloid_elliptic');
}
function validateSurfaceParameter(key,raw) {
  let value=Number(raw);if(!Number.isFinite(value))throw Error(`Invalid surface parameter ${key}`);
  if(key.startsWith('segments_'))value=Math.max(4,Math.min(40,Math.round(value)));
  else if(key.startsWith('degree_'))value=Math.max(1,Math.min(3,Math.round(value)));
  else if(['a','b','p','radius_a','waist_c','half_height'].includes(key)){if(value<=0||value>10000)throw Error(`${key} must be positive and at most 10,000`);}
  else value=Math.max(-10000,Math.min(10000,value));
  return value;
}
function defaultSurfaceExtras(family) {
  if(family==='nurbs')return {control_points:Array.from({length:4},(_,u)=>Array.from({length:4},(_,v)=>({x:(u/3-.5)*6,y:(u===1||u===2)&&(v===1||v===2) ? .65 : 0,z:(v/3-.5)*5})))};
  if(family==='revolution')return {profile_curve:{type:'line',points:[{x:0,y:-3,z:0},{x:2,y:0,z:0},{x:0,y:3,z:0}]},axis_start:{x:0,y:-3,z:0},axis_end:{x:0,y:3,z:0}};
  if(family==='sweep')return {profile_curve:{type:'line',points:[{x:-.7,y:0,z:0},{x:.7,y:0,z:0}]},path_curve:{type:'line',points:[{x:-4,y:0,z:0},{x:0,y:2,z:0},{x:4,y:0,z:0}]}};
  if(family==='loft')return {loft_cross_sections:[{points:[{x:-1,y:0,z:-1},{x:1,y:0,z:-1},{x:1,y:0,z:1},{x:-1,y:0,z:1}]},{points:[{x:-.5,y:3,z:-.5},{x:.5,y:3,z:-.5},{x:.5,y:3,z:.5},{x:-.5,y:3,z:.5}]}]};
  return {};
}
function validateCurvePoints(value) {
  const points=Array.isArray(value)?value:value?.points;
  if(!Array.isArray(points)||points.length<2||points.length>100||points.some(p=>!p||!['x','y','z'].every(k=>Number.isFinite(Number(p[k]))&&Math.abs(Number(p[k]))<=10000)))throw Error('Guide curves need 2–100 finite XYZ points');
  return Array.isArray(value)?points.map(p=>({x:Number(p.x),y:Number(p.y),z:Number(p.z)})):{...value,points:points.map(p=>({x:Number(p.x),y:Number(p.y),z:Number(p.z)}))};
}
function validateSurfaceExtra(key,value) {
  if(key==='control_points'){
    if(!Array.isArray(value)||value.length<2||value.length>20||value.some(row=>!Array.isArray(row)||row.length<2||row.length>20||row.some(p=>!p||!['x','y','z'].every(k=>Number.isFinite(Number(p[k]))&&Math.abs(Number(p[k]))<=10000))))throw Error('NURBS control points need a rectangular grid of finite XYZ values');
    if(value.some(row=>row.length!==value[0].length))throw Error('NURBS control point rows must have matching lengths');
    return value.map(row=>row.map(p=>({x:Number(p.x),y:Number(p.y),z:Number(p.z)})));
  }
  if(key==='loft_cross_sections'){
    if(!Array.isArray(value)||value.length<2||value.length>32)throw Error('A loft needs 2–32 cross sections');
    return value.map(section=>({points:validateCurvePoints(section).points}));
  }
  if(key==='axis_start'||key==='axis_end'){
    if(!value||!['x','y','z'].every(k=>Number.isFinite(Number(value[k]))&&Math.abs(Number(value[k]))<=10000))throw Error('Surface axis needs finite XYZ values');
    return {x:Number(value.x),y:Number(value.y),z:Number(value.z)};
  }
  return validateCurvePoints(value);
}
function resetSurfaceFamily(element,family) {
  for(const key of ['control_points','profile_curve','path_curve','axis_start','axis_end','loft_cross_sections'])delete element[key];
  element.surface_type=family;element.parameters=surfaceDefaults(family);Object.assign(element,defaultSurfaceExtras(family));
}
function makeControlGrid(width = 6, depth = 5) {
  const points = [];
  for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) points.push([(col / 3 - .5) * width, 0, (row / 3 - .5) * depth]);
  return points;
}
const validTypes = ['wall', 'column', 'floor', 'freeform', 'engineSurface', 'polywave'];
function parseProject(data) {
  if (!data || !['atlantist-browser-project', 'atlantist-polywave-project', 'atlantist-information-model'].includes(data.schema) || !Array.isArray(data.elements)) throw Error('This is not an Atlantist project file');
  if (data.elements.length > 5000) throw Error('Project exceeds the 5,000 object limit');
  const elements = data.elements.map(raw => {
    if (!raw || typeof raw !== 'object' || !validTypes.includes(raw.type)) throw Error('Project contains an unsupported geometry type');
    const migratedType = raw.type === 'polywave' ? 'freeform' : raw.type;
    const base = defaults(migratedType), e = { ...base, type: migratedType };
    e.id = typeof raw.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(raw.id) ? raw.id : makeId();
    e.name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 80) || base.name : base.name;
    const keys = raw.type === 'wall' ? ['length','height','thickness','x','y','z','rotation'] : raw.type === 'column' ? ['width','depth','height','x','y','z','rotation'] : raw.type === 'floor' ? ['width','depth','thickness','x','y','z','rotation'] : raw.type === 'freeform' ? ['width','depth','tessellation','x','y','z','rotation'] : raw.type === 'engineSurface' ? ['x','y','z','rotation'] : ['length','depth','amplitude','waveCount','segments','x','y','z','rotation'];
    for (const key of keys) {
      const value = raw[key] === undefined ? base[key] : Number(raw[key]);
      const positive = ['length','height','thickness','width','depth','segments','waveCount','tessellation'].includes(key);
      if (!Number.isFinite(value) || Math.abs(value) > 10000 || (positive && value <= 0)) throw Error('Project contains an invalid ' + key + ' value');
      e[key] = ['segments','waveCount','tessellation'].includes(key) ? Math.max(1, Math.min(key === 'segments' ? 256 : key === 'tessellation' ? 24 : 12, Math.round(value))) : value;
    }
    e.type = migratedType;
    if(raw.type==='polywave'){
      e.width=Number(raw.length??base.width);
      e.tessellation=Math.max(2,Math.min(24,Math.round(Number(raw.segments??base.tessellation))));
      if(!Number.isFinite(e.width)||e.width<=0||!Number.isFinite(e.tessellation))throw Error('Legacy surface dimensions are invalid');
    }
    if (migratedType === 'freeform') {
      const points = raw.type === 'freeform' && Array.isArray(raw.controlPoints) ? raw.controlPoints : makeControlGrid(e.width, e.depth);
      if (points.length !== 16 || points.some(p => !Array.isArray(p) || p.length !== 3 || p.some(n => !Number.isFinite(Number(n)) || Math.abs(Number(n)) > 10000))) throw Error('A freeform surface requires 16 finite control points');
      e.controlPoints = points.map(p => p.map(Number));
    }
    if(migratedType==='engineSurface'){
      const family=surfaceFamilies.includes(raw.surface_type)?raw.surface_type:'paraboloid_elliptic',params=surfaceDefaults(family);
      e.surface_type=family;e.parameters={...params};
      for(const [key,baseValue] of Object.entries(params))if(typeof baseValue==='number'&&raw.parameters&&raw.parameters[key]!==undefined)e.parameters[key]=validateSurfaceParameter(key,raw.parameters[key]);
      Object.assign(e,defaultSurfaceExtras(family));
      for(const key of Object.keys(defaultSurfaceExtras(family)))if(raw[key]!==undefined)e[key]=validateSurfaceExtra(key,raw[key]);
      for(const key of ['curve1','curve2'])if(family==='ruled'&&raw.parameters?.[key])e.parameters[key]=validateCurvePoints(raw.parameters[key]);
    }
    e.rotationEuler = Array.isArray(raw.rotationEuler) && raw.rotationEuler.length === 3 ? raw.rotationEuler.map(Number) : [0, THREE.MathUtils.degToRad(Number(raw.rotation || 0)), 0];
    e.scale = Array.isArray(raw.scale) && raw.scale.length === 3 ? raw.scale.map(Number) : [1, 1, 1];
    if (e.rotationEuler.some(n => !Number.isFinite(n)) || e.scale.some(n => !Number.isFinite(n) || n <= 0 || n > 1000)) throw Error('Project contains invalid object transforms');
    return e;
  });
  const env = {};
  for (const key of ['windSpeed','snowLoad','seismic','soilCapacity']) {
    const value = data.environment?.[key];
    env[key] = value === null || value === undefined || value === '' ? null : Number(value);
    if (env[key] !== null && (!Number.isFinite(env[key]) || env[key] < 0 || env[key] > 100000)) throw Error('Project contains an invalid site context value');
  }
  return { schema: 'atlantist-information-model', version: 3, name: typeof data.name === 'string' ? data.name.trim().slice(0,80) || 'Untitled project' : 'Untitled project', units: 'm', environment: env, elements, polywaveRecords: [] };
}
function boxGeometry(w, h, d) { return new THREE.BoxGeometry(w, h, d); }
function freeformGeometry(e) {
  const n = Math.max(2, Math.min(48, e.tessellation)), vertices = [], indices = [];
  const at = (u, v) => {
    const gx = u * 3, gz = v * 3, ix = Math.min(2, Math.floor(gx)), iz = Math.min(2, Math.floor(gz)), fu = gx - ix, fv = gz - iz;
    const p00 = e.controlPoints[iz * 4 + ix], p10 = e.controlPoints[iz * 4 + ix + 1], p01 = e.controlPoints[(iz + 1) * 4 + ix], p11 = e.controlPoints[(iz + 1) * 4 + ix + 1];
    return [0, 1, 2].map(k => (1-fv)*((1-fu)*p00[k]+fu*p10[k])+fv*((1-fu)*p01[k]+fu*p11[k]));
  };
  for (let row = 0; row <= n; row++) for (let col = 0; col <= n; col++) vertices.push(...at(col / n, row / n));
  for (let row = 0; row < n; row++) for (let col = 0; col < n; col++) {
    const a = row * (n + 1) + col, b = a + n + 1; indices.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return geometry;
}
function geometryFor(e, isSelected=false) {
  if (e.type === 'wall') return boxGeometry(e.length, e.height, e.thickness);
  if (e.type === 'column') return boxGeometry(e.width, e.height, e.depth);
  if (e.type === 'freeform') return freeformGeometry(e);
  if (e.type === 'engineSurface') return buildCurvedSurfaceMesh(e,isSelected);
  return boxGeometry(e.width, e.thickness, e.depth);
}
function makeMesh(e) {
  const built=geometryFor(e,selectedId===e.id),mesh=built?.isObject3D?built:new THREE.Mesh(built,selectedId===e.id?materials.selected:materials[e.type]);
  mesh.position.set(e.x, e.y, e.z); mesh.rotation.set(...(e.rotationEuler || [0, THREE.MathUtils.degToRad(e.rotation || 0), 0])); mesh.scale.set(...(e.scale || [1, 1, 1]));
  mesh.traverse(object=>{object.userData.elementId=e.id;object.castShadow=true;object.receiveShadow=true;});mesh.userData.elementId=e.id;modelGroup.add(mesh);return mesh;
}
function esc(value) { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function label(e) { return ({ wall: 'SEGMENT', column: 'NODE', floor: 'SURFACE', freeform: 'FREEFORM', engineSurface: (e.surface_type||'curved').replace(/_/g,' ').toUpperCase() })[e.type]; }
function estimatedVolume(e) {
  if (e.type === 'wall') return e.length * e.height * e.thickness;
  if (e.type === 'column') return e.width * e.depth * e.height;
  if (e.type === 'floor') return e.width * e.depth * e.thickness;
  return 0; // A freeform surface has no implied thickness or solid volume.
}
function objectSegmentCount(e) { return e.type === 'freeform' ? Math.max(2,Math.min(48,e.tessellation)) ** 2 * 2 : e.type==='engineSurface'?Number(e.parameters?.segments_u||e.parameters?.segments_along||24)*Number(e.parameters?.segments_v||e.parameters?.segments_curve||20)*2:1; }
function refreshPolywaveRecords() {
  project.polywaveRecords=project.elements.filter(e=>['freeform','engineSurface'].includes(e.type)).map(e=>{
    if(e.type==='freeform')return encodeGraphDiffusionVectorField({recordId:`surface:${e.id}`,controlPoints:e.controlPoints});
    const object=modelGroup.children.find(item=>item.userData.elementId===e.id),surface=object?.children?.find(item=>item.isMesh&&item.geometry?.getAttribute('position'));if(!surface)return null;
    const positions=surface.geometry.getAttribute('position'),controlPoints=Array.from({length:positions.count},(_,i)=>[positions.getX(i),positions.getY(i),positions.getZ(i)]),index=surface.geometry.index,edges=[];
    if(index)for(let i=0;i<index.count;i+=3){const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);edges.push([a,b],[b,c],[c,a]);}
    return encodeGraphDiffusionVectorField({recordId:`surface:${e.id}`,controlPoints,edges,supportKind:'surface-mesh-vertex-graph',source:'Atlantist curved-surfaces engine'});
  }).filter(Boolean);
  const count=project.polywaveRecords.length;
  $('pim-status').textContent=`TPS-PIM-001 · ${count} vector field${count===1?'':'s'}`;
}
function clearModelMeshes() {
  modelGroup.traverse(object=>{if(object.isMesh&&object.geometry)object.geometry.dispose();});
  modelGroup.clear();
}
function render() {
  transform.detach();
  document.querySelectorAll('[data-transform]').forEach(button=>button.disabled=!selectedId);
  clearModelMeshes(); project.elements.forEach(makeMesh);
  const selectedMesh = modelGroup.children.find(mesh => mesh.userData.elementId === selectedId);
  if (selectedMesh) transform.attach(selectedMesh);
  refreshPolywaveRecords();
  const total = project.elements.length;
  $('model-count').textContent = `${total} OBJECT${total === 1 ? '' : 'S'}`;
  $('empty-hint').style.display = total ? 'none' : 'block';
  renderTree(); renderProperties(); renderMetrics(); renderContext(); renderGraph(); renderSheet();
}
function renderTree() {
  $('tree-count').textContent = `${project.elements.length} OBJECTS`;
  $('element-list').innerHTML = project.elements.length ? project.elements.map(e => `<button class="tree-item ${e.id === selectedId ? 'selected' : ''}" data-id="${esc(e.id)}"><span class="tree-symbol">${({wall:'/',column:'◈',floor:'▱',freeform:'◇',engineSurface:'⌁'})[e.type]}</span><span>${esc(e.name)}</span><small>${label(e)}</small></button>`).join('') : '<div class="tree-empty">No geometry yet</div>';
  $('element-list').querySelectorAll('[data-id]').forEach(el => el.addEventListener('click', () => select(el.dataset.id)));
}
function paramsFor(e) {
  const dims = e.type === 'wall' ? [['length','Length (m)'],['height','Height (m)'],['thickness','Thickness (m)']] : e.type === 'column' ? [['width','Width (m)'],['depth','Depth (m)'],['height','Height (m)']] : e.type === 'floor' ? [['width','Width (m)'],['depth','Depth (m)'],['thickness','Thickness (m)']] : e.type === 'freeform' ? [['width','Width (m)'],['depth','Depth (m)'],['tessellation','Surface resolution']] : [];
  return [['name','Object name','text'], ...dims.map(([k,l]) => [k,l,'number']), ['x','Position X (m)','number'], ['y','Elevation / centre (m)','number'], ['z','Position Z (m)','number'], ['rotation','Rotation (°)','number']];
}
function renderProperties() {
  const e = project.elements.find(x => x.id === selectedId);
  $('property-type').textContent = e ? label(e) : 'NONE';
  $('selection-status').textContent = e ? `${e.name} selected` : 'No selection';
  if (!e) { $('properties').className = 'properties-empty'; $('properties').textContent = 'Select an object to edit its parameters.'; return; }
  const fields = paramsFor(e);
  $('properties').className = '';
  const engineFields=e.type==='engineSurface'?`<div class="engine-fields"><label class="field prop-wide">Atlantist surface engine<select data-surface-family>${surfaceFamilies.map(f=>`<option value="${f}" ${e.surface_type===f?'selected':''}>${f.replace(/_/g,' ')}</option>`).join('')}</select></label>${Object.entries(e.parameters).filter(([,v])=>typeof v==='number').map(([key,value])=>`<label class="field">${key.replaceAll('_',' ')}<input data-surface-param="${esc(key)}" type="number" step="${key.startsWith('segments_')||key.startsWith('degree_')?'1':'.05'}" value="${esc(value)}"></label>`).join('')}<details class="surface-json"><summary>Control curves and sections</summary>${Object.keys(defaultSurfaceExtras(e.surface_type)).map(key=>`<label class="field">${key.replaceAll('_',' ')}<textarea data-surface-extra="${key}" rows="5" spellcheck="false">${esc(JSON.stringify(e[key],null,2))}</textarea></label>`).join('')}${e.surface_type==='ruled'?['curve1','curve2'].map(key=>`<label class="field">${key}<textarea data-ruled-curve="${key}" rows="5" spellcheck="false">${esc(JSON.stringify(e.parameters[key],null,2))}</textarea></label>`).join(''):''}</details></div><div class="pim-summary">Atlantist curved-surfaces engine · sampled mesh graph · TPS-PIM-001 record</div>`:'';
  $('properties').innerHTML = `<div class="prop-grid">${fields.map(([key, title, type='number']) => `<label class="field ${key === 'name' ? 'prop-wide' : ''}">${title}<input data-prop="${key}" type="${type}" ${type === 'number' ? `step="${['segments','waveCount','tessellation'].includes(key) ? '1' : '.05'}"` : ''} value="${esc(e[key] ?? 0)}"></label>`).join('')}</div>${engineFields}${e.type === 'freeform' ? `<div class="control-points"><div class="panel-heading"><span>CONTROL POINTS · HEIGHT</span><span class="panel-kicker">METRES</span></div>${e.controlPoints.map((p,i)=>`<label class="point-field">P${String(i+1).padStart(2,'0')}<input data-point="${i}" type="number" step=".05" value="${Number(p[1]).toFixed(2)}" aria-label="Control point ${i+1} height"></label>`).join('')}</div><div class="adaptive-summary">Bilinear control lattice · ${objectSegmentCount(e)} tessellated faces</div><div class="pim-summary" id="pim-summary"></div>` : ''}<button class="delete-btn" id="delete-element">Remove object</button>`;
  $('properties').querySelectorAll('[data-prop]').forEach(input => input.addEventListener('change', () => {
    const key = input.dataset.prop;
    let value = input.type === 'number' ? Number(input.value) : input.value;
    if (input.type === 'number' && !Number.isFinite(value)) return;
    if (['length','height','thickness','width','depth','segments','waveCount','tessellation'].includes(key) && value <= 0) value = .05;
    if (key === 'segments') value = Math.max(4, Math.min(256, Math.round(value)));
    if (key === 'waveCount') value = Math.max(1, Math.min(12, Math.round(value)));
    if (key === 'tessellation') value = Math.max(2, Math.min(24, Math.round(value)));
    if (key === 'rotation') e.rotationEuler=[e.rotationEuler?.[0]||0,THREE.MathUtils.degToRad(value),e.rotationEuler?.[2]||0];
    if(e.type==='freeform'&&(key==='width'||key==='depth')){
      const ratio=value/(e[key]||1),axis=key==='width'?0:2;
      e.controlPoints=e.controlPoints.map(point=>{const copy=point.slice();copy[axis]*=ratio;return copy;});
    }
    e[key] = value; render(); save(); select(e.id);
  }));
  $('properties').querySelectorAll('[data-point]').forEach(input => input.addEventListener('change', () => {
    const value=Number(input.value); if(!Number.isFinite(value)||Math.abs(value)>10000){notify('Control point height must be finite and within 10,000 m');return;}
    e.controlPoints[Number(input.dataset.point)][1]=value; render(); save();
  }));
  $('properties').querySelector('[data-surface-family]')?.addEventListener('change',event=>{resetSurfaceFamily(e,event.target.value);render();save();});
  $('properties').querySelectorAll('[data-surface-param]').forEach(input=>input.addEventListener('change',()=>{try{e.parameters[input.dataset.surfaceParam]=validateSurfaceParameter(input.dataset.surfaceParam,input.value);render();save();}catch(error){notify(error.message);input.focus();}}));
  $('properties').querySelectorAll('[data-surface-extra]').forEach(input=>input.addEventListener('change',()=>{try{e[input.dataset.surfaceExtra]=validateSurfaceExtra(input.dataset.surfaceExtra,JSON.parse(input.value));render();save();}catch(error){notify(error.message);input.focus();}}));
  $('properties').querySelectorAll('[data-ruled-curve]').forEach(input=>input.addEventListener('change',()=>{try{e.parameters[input.dataset.ruledCurve]=validateCurvePoints(JSON.parse(input.value));render();save();}catch(error){notify(error.message);input.focus();}}));
  const pimSummary=$('pim-summary'); if(pimSummary&&project.polywaveRecords){const record=project.polywaveRecords.find(r=>r.record_id===`surface:${e.id}`);pimSummary.textContent=record?`TPS-PIM-001 · vector rank 1 · ${record.support.node_count} support points · graph diffusion · ${record.quality.relative_reconstruction_error.toExponential(1)} reconstruction error`:'';}
  $('delete-element').addEventListener('click', () => { project.elements = project.elements.filter(x => x.id !== selectedId); selectedId = null; render(); save(); });
}
function renderMetrics() {
  $('element-total').textContent = project.elements.length;
  $('segment-total').textContent = project.elements.reduce((n,e) => n + objectSegmentCount(e), 0);
  $('volume-total').textContent = project.elements.reduce((n,e) => n + estimatedVolume(e), 0).toFixed(1);
  $('summary-name').textContent = project.name; $('project-name').value = project.name;
  $('project-revision').textContent = `Format v${project.version} · saved in this browser`;
}
function renderGraph() {
  const records = project.polywaveRecords || [], polyCount = records.length;
  const record = records.find(r=>r.record_id===`surface:${selectedId}`)||records[0];
  $('graph-segments').textContent = polyCount ? `${polyCount} field graph${polyCount===1?'':'s'} · ${records.reduce((n,r)=>n+r.support.node_count,0)} support points` : 'No support graph';
  $('graph-output').textContent = 'Graph diffusion pyramid';
  $('graph-reconstruction').textContent = polyCount ? `${polyCount} vector field${polyCount===1?'':'s'} · lossless reconstruction` : 'No decomposed fields';
  const nodes=record?.support.nodes||[],stride=Math.max(1,Math.ceil(nodes.length/256)),shown=nodes.filter((node,index)=>index%stride===0||index===nodes.length-1),columns=Math.max(...nodes.map(n=>n.column||0))+1,rows=Math.max(...nodes.map(n=>n.row||0))+1,positions=new Map(nodes.map(node=>[node.id,{x:10+(columns===1?0:node.column*80/(columns-1)),y:10+(rows===1?0:node.row*80/(rows-1))}]));
  $('pim-graph').innerHTML = record ? `<svg viewBox="0 0 100 100" aria-label="${record.support.node_count} support vertices linked by mesh or lattice edges">${record.relationships.map(edge=>{const a=positions.get(edge.from),b=positions.get(edge.to);return a&&b?`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`:'';}).join('')}${shown.map(node=>{const p=positions.get(node.id);return `<circle cx="${p.x}" cy="${p.y}" r="${shown.length>64?1.7:3.5}"><title>Support vertex ${node.index+1}</title></circle>`;}).join('')}</svg><small>${shown.length===nodes.length?nodes.length:`Showing ${shown.length} of ${nodes.length}`} local position vectors · ${record.relationships.length} graph edges · ${record.quality.relative_reconstruction_error.toExponential(1)} reconstruction error</small>` : '<div class="graph-empty">Add a freeform or engine surface to inspect its support graph.</div>';
  const fields = [
    ['windSpeed','Wind speed (m/s)'],['snowLoad','Snow load (kPa)'],['seismic','Seismic input (g)'],['soilCapacity','Allowable soil bearing (kPa)'],
  ];
  $('environment-fields').innerHTML = fields.map(([key,title]) => `<label class="field">${title}<input data-environment="${key}" type="number" min="0" step=".1" placeholder="Not supplied" value="${project.environment[key] ?? ''}"></label>`).join('');
  $('apply-environment').onclick = () => {
    const next = {};
    for (const input of $('environment-fields').querySelectorAll('[data-environment]')) {
      const value = input.value.trim() === '' ? null : Number(input.value);
      if (value !== null && (!Number.isFinite(value) || value < 0 || value > 100000)) { notify('Enter non-negative finite site values'); input.focus(); return; }
      next[input.dataset.environment] = value;
    }
    project.environment = next; render(); save(); notify('Site assumptions applied to the geometry graph');
  };
}
function renderContext() {
  const env = project.environment, supplied = Object.values(env).filter(v => v !== null).length;
  $('context-badge').textContent = supplied ? `${supplied}/4 INPUTS` : 'UNSET';
  $('environment-status').textContent = supplied ? `Context ${supplied}/4 inputs` : 'Environment not specified';
  $('context-summary').textContent = supplied ? `${supplied} site assumption${supplied === 1 ? '' : 's'} attached. Missing values remain unknown.` : 'No site assumptions are supplied. The workspace will not infer them.';
  const invalid = project.elements.some(e => ['wall','column','floor'].includes(e.type) && estimatedVolume(e) <= 0) || project.elements.some(e => e.type === 'freeform' && (e.controlPoints.length !== 16 || e.tessellation < 2));
  $('geometry-check').textContent = invalid ? 'Review inputs' : 'Basic checks pass';
  $('stability-check').textContent = supplied === 4 ? 'Engineering analysis required' : 'Insufficient inputs';
}
function svgEscape(value) { return esc(value); }
function planFootprint(e) {
  if(e.type!=='engineSurface')return {width:e.type==='wall'?e.length:e.width,depth:e.type==='column'?e.depth:e.type==='wall'?e.thickness:e.depth};
  const params=e.parameters||{},radius=Number(params.radius_a||params.a||4);
  return {width:Number(params.span||params.width||radius*2),depth:Number(params.width||params.b&&params.b*2||radius*2)};
}
function planSvg() {
  const W = 1000, H = 700, pad = 90, coords = project.elements.flatMap(e => {
    const {width:w,depth:d}=planFootprint(e);
    return [[e.x - w/2, e.z - d/2],[e.x + w/2,e.z + d/2]];
  });
  const minX = coords.length ? Math.min(...coords.map(p=>p[0])) : -4, maxX = coords.length ? Math.max(...coords.map(p=>p[0])) : 4;
  const minZ = coords.length ? Math.min(...coords.map(p=>p[1])) : -3, maxZ = coords.length ? Math.max(...coords.map(p=>p[1])) : 3;
  const scale = Math.min((W - 2*pad) / Math.max(maxX-minX,1), (H - 2*pad) / Math.max(maxZ-minZ,1));
  const px = x => pad + (x-minX)*scale, py = z => H-pad-(z-minZ)*scale;
  const shapes = project.elements.map(e => {
    const {width,depth}=planFootprint(e);
    const color = ({wall:'#455d78',column:'#4ca8bc',floor:'#8091aa',freeform:'#558ba1',engineSurface:'#d18b62'})[e.type];
    const x = px(e.x-width/2), y=py(e.z+depth/2), w=width*scale, h=depth*scale;
    return `<rect x="${x}" y="${y}" width="${Math.max(w,5)}" height="${Math.max(h,5)}" fill="${color}" stroke="#d1e4f6" stroke-width="1.5" transform="rotate(${-e.rotation||0} ${px(e.x)} ${py(e.z)})"><title>${svgEscape(e.name)} · ${label(e)}</title></rect>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="#f3f4f1"/><rect x="28" y="28" width="944" height="644" fill="none" stroke="#273b51" stroke-width="2"/><text x="58" y="72" font-family="Arial" font-size="15" fill="#36516b" letter-spacing="2">ATLANTIST · CONCEPT SHEET</text><text x="58" y="111" font-family="Arial" font-size="28" font-weight="700" fill="#182b3c">${svgEscape(project.name)}</text><text x="58" y="145" font-family="Arial" font-size="12" fill="#6c7c8a">MODEL PLAN · METRES · ${project.elements.length} OBJECTS</text><g>${shapes}</g><path d="M884 106 l0 -28 m-7 9 7 -9 7 9" fill="none" stroke="#344c64" stroke-width="2"/><text x="878" y="121" font-family="Arial" font-size="11" fill="#344c64">N</text><text x="60" y="632" font-family="Arial" font-size="11" fill="#6c7c8a">Concept output · project format ${project.version}. Not a permit or construction document.</text><text x="846" y="632" font-family="Arial" font-size="11" fill="#6c7c8a">${project.elements.length} objects</text></svg>`;
}
function renderSheet() {
  document.querySelector('.sheet-paper').innerHTML = planSvg();
}
function select(id) { selectedId = id; document.querySelectorAll('[data-transform]').forEach(button=>button.disabled=!id); render(); }
function syncSelectedTransform() {
  const mesh=transform.object, e=project.elements.find(item=>item.id===mesh?.userData.elementId); if(!e||!mesh)return;
  e.x=mesh.position.x;e.y=mesh.position.y;e.z=mesh.position.z;
  e.rotationEuler=[mesh.rotation.x,mesh.rotation.y,mesh.rotation.z];e.rotation=THREE.MathUtils.radToDeg(mesh.rotation.y);
  e.scale=[mesh.scale.x,mesh.scale.y,mesh.scale.z];refreshPolywaveRecords();renderTree();renderMetrics();renderSheet();save();
}
function notify(message) { const t=$('toast'); t.textContent=message; t.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.classList.remove('show'),2500); }
function save() {
  clearTimeout(saveTimer); $('save-status').textContent = 'Saving…';
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(project)); $('save-status').textContent='Saved locally'; }
    catch { $('save-status').textContent='Save unavailable'; notify('Browser storage is full or unavailable'); }
  }, 180);
}
function addElement(type, at = {x:0,z:0}) {
  const e = { id: makeId(), ...defaults(type), x: at.x ?? 0, z: at.z ?? 0 };
  const n = project.elements.filter(x => x.type === type).length;
  if (type === 'wall') { e.x = at.x ?? 0; e.z = at.z ?? n*1.2; }
  if (type === 'column') { e.x = (n%3-1)*2; e.z = (Math.floor(n/3)-.5)*2; }
  if (type === 'floor') e.y = .12 + project.elements.filter(x => x.type === 'floor').length*.25;
  if (type === 'freeform'||type==='engineSurface') { e.x=at.x??0; e.z=at.z??0; }
  project.elements.push(e); selectedId=e.id; render(); save();
}
function sample() {
  project.elements = [
    {id:makeId(),...defaults('floor'),name:'Shared base plane',width:9,depth:7,x:0,y:.12,z:0},
    {id:makeId(),...defaults('freeform'),name:'Freeform canopy',width:9,depth:6,controlPoints:makeControlGrid(9,6),x:0,y:3.4,z:0},
    {id:makeId(),...defaults('engineSurface'),name:'Atlantist NURBS surface',surface_type:'nurbs',parameters:surfaceDefaults('nurbs'),...defaultSurfaceExtras('nurbs'),x:12,y:2.5,z:0},
    {id:makeId(),...defaults('wall'),name:'North segment',length:8,height:3,thickness:.22,x:0,y:1.62,z:-3},
    {id:makeId(),...defaults('wall'),name:'South segment',length:8,height:3,thickness:.22,x:0,y:1.62,z:3},
    {id:makeId(),...defaults('column'),name:'Support node A',x:-3,y:1.6,z:-2},
    {id:makeId(),...defaults('column'),name:'Support node B',x:3,y:1.6,z:-2},
    {id:makeId(),...defaults('column'),name:'Support node C',x:-3,y:1.6,z:2},
    {id:makeId(),...defaults('column'),name:'Support node D',x:3,y:1.6,z:2},
  ];
  const canopy=project.elements.find(e=>e.type==='freeform'); canopy.controlPoints[5][1]=.45; canopy.controlPoints[6][1]=.2; canopy.controlPoints[9][1]=-.18; canopy.controlPoints[10][1]=.32;
  selectedId=null; render(); save(); fitView(); notify('Sample loaded · freeform and Atlantist engine surfaces');
}
function fitView() {
  const box = new THREE.Box3().setFromObject(modelGroup);
  if (box.isEmpty()) { camera.position.set(14,12,16); controls.target.set(0,1,0); controls.update(); return; }
  const center=box.getCenter(new THREE.Vector3()), size=box.getSize(new THREE.Vector3()), max=Math.max(size.x,size.y,size.z,4);
  controls.target.copy(center); camera.position.copy(center).add(new THREE.Vector3(max*1.45,max*1.08,max*1.6));
  camera.near=.1; camera.far=max*25; camera.updateProjectionMatrix(); controls.update();
}
function resize() { const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix(); }
const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(canvas.parentElement);
function animate() {
  requestAnimationFrame(animate); controls.update(); renderer.render(scene,camera);
  const now=performance.now(); if(now-lastFrame>500) { lastFrame=now; $('engine-status').textContent=`Geometry engine ready · ${renderer.info.render.calls} draw calls`; }
}
resize(); animate();
function pointerToCanvas(event) {
  const rect=canvas.getBoundingClientRect(); pointer.x=((event.clientX-rect.left)/rect.width)*2-1; pointer.y=-((event.clientY-rect.top)/rect.height)*2+1; raycaster.setFromCamera(pointer,camera);
}
canvas.addEventListener('pointerdown', event => {
  if(activeTool!=='select')return; pointerToCanvas(event);
  const hits=raycaster.intersectObjects(modelGroup.children,true); if(hits.length)select(hits[0].object.userData.elementId);else select(null);
});
canvas.addEventListener('click', event => {
  if(activeTool==='select')return; pointerToCanvas(event);
  const plane=new THREE.Plane(new THREE.Vector3(0,1,0),0), point=new THREE.Vector3();
  if(raycaster.ray.intersectPlane(plane,point))addElement(activeTool,{x:Math.round(point.x*2)/2,z:Math.round(point.z*2)/2});
  setTool('select');
});
function setTool(tool) {
  activeTool=tool; document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool===tool));
  $('tool-hint').textContent=tool==='select'?'Select geometry · use Move/Rotate/Scale · drag empty space to orbit':`Click the ground plane to place a ${({wall:'segment',column:'support node',floor:'surface',freeform:'freeform surface',engineSurface:'Atlantist engine surface'})[tool]}`;
}
document.querySelectorAll('[data-tool]').forEach(btn=>btn.addEventListener('click',()=>setTool(btn.dataset.tool)));
document.querySelectorAll('[data-transform]').forEach(btn=>btn.addEventListener('click',()=>setTransformMode(btn.dataset.transform)));
function setTransformMode(mode) {
  transform.setMode(mode);document.querySelectorAll('[data-transform]').forEach(button=>button.classList.toggle('active',button.dataset.transform===mode));
  $('tool-hint').textContent=selectedId?`${mode[0].toUpperCase()+mode.slice(1)} selected object · W Move · E Rotate · R Scale`:'Select an object to transform it';
}
function setMode(mode) {
  activeMode=mode; document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));
  $('graph-section').hidden=mode!=='graph'; $('sheets-section').hidden=mode!=='sheets'; $('wallt-section').hidden=mode!=='wallt'; $('context-section').hidden=mode==='wallt';
  $('inspector-title').textContent=mode==='graph'?'OBJECT PARAMETERS':mode==='sheets'?'SHEET DATA':mode==='wallt'?'MODEL CONTEXT':'INSPECTOR';
  $('view-title').textContent=({model:'MODEL SPACE',graph:'FIELD RELATIONS',sheets:'SHEET PREVIEW',wallt:'AI ASSIST STATUS'})[mode];
  $('view-subtitle').textContent=({model:'Editable geometry · metres',graph:'Fields and relations from the shared model',sheets:'Derived from the current model revision',wallt:'Optional provider status · command line below'})[mode];
  $('sheet-overlay').hidden=mode!=='sheets'; $('model-canvas').classList.toggle('canvas-muted',mode==='sheets');
  if(mode==='wallt') checkProvider();
}
document.querySelectorAll('[data-mode]').forEach(btn=>btn.addEventListener('click',()=>setMode(btn.dataset.mode)));
$('project-name').addEventListener('change',event=>{project.name=event.target.value.trim().slice(0,80)||'Untitled project';render();save();});
$('fit-view').addEventListener('click',fitView);
$('reset-camera').addEventListener('click',()=>{camera.position.set(14,12,16);controls.target.set(0,1,0);controls.update();});
for(const [id,obj,labelText] of [['toggle-grid',grid,'Grid'],['toggle-axes',axes,'Axes']]) $(id).addEventListener('click',event=>{obj.visible=!obj.visible;event.currentTarget.setAttribute('aria-pressed',String(obj.visible));event.currentTarget.innerHTML=`${labelText} <b>${obj.visible?'ON':'OFF'}</b>`;});
$('create-demo').addEventListener('click',sample);
$('new-project').addEventListener('click',()=>{if(project.elements.length&&!confirm('Start a new local project? Export the current project first if you need a copy.'))return;project=emptyProject();selectedId=null;render();save();fitView();});
$('export-project').addEventListener('click',()=>download(JSON.stringify(project,null,2),'application/json',fileSlug(project.name)+'.atlantist.json'));
$('import-project').addEventListener('click',()=>$('file-input').click());
$('file-input').addEventListener('change',async event=>{const file=event.target.files[0];if(!file)return;try{project=parseProject(JSON.parse(await file.text()));selectedId=null;render();save();fitView();notify('Project opened');}catch(error){notify('Open failed: '+error.message);}event.target.value='';});
function download(content,type,name) { const blob=new Blob([content],{type}), url=URL.createObjectURL(blob), a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000); }
function fileSlug(name) { return name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'atlantist-project'; }
$('export-sheet').addEventListener('click',()=>download(planSvg(),'image/svg+xml',fileSlug(project.name)+'-concept-sheet.svg'));
window.addEventListener('keydown',event=>{if(['INPUT','TEXTAREA'].includes(document.activeElement.tagName))return;if(event.key.toLowerCase()==='v')setTool('select');if(event.key.toLowerCase()==='w')setTransformMode('translate');if(event.key.toLowerCase()==='e')setTransformMode('rotate');if(event.key.toLowerCase()==='r')setTransformMode('scale');if(event.key==='Delete'&&selectedId){project.elements=project.elements.filter(e=>e.id!==selectedId);selectedId=null;render();save();}});

function localProposal(prompt) {
  const text=prompt.toLowerCase(), number=(pattern,fallback)=>{const m=text.match(pattern);return m?Number(m[1]):fallback;};
  const size=number(/(\d+(?:\.\d+)?)\s*(?:m|met(?:er|re)s?)\b/,6);
  if(/\b(?:move|shift|raise|lower)\b/.test(text)&&selectedId){
    const e=project.elements.find(item=>item.id===selectedId), axis=/\b(?:east|right|x)\b/.test(text)?'x':/\b(?:up|raise|higher|lower|down)\b/.test(text)?'y':'z', sign=/\b(?:west|left|back|lower|down)\b/.test(text)?-1:1;
    return {targetId:e.id,patch:{[axis]:e[axis]+sign*size},summary:`Move ${e.name} ${size} m along ${axis.toUpperCase()}? Review before applying.`};
  }
  if(/\b(?:freeform|irregular|sculpted|control.point)\b/.test(text)){
    const depth=number(/(?:wide|width)\s*(?:of\s*)?(\d+(?:\.\d+)?)/,5),e={id:makeId(),...defaults('freeform'),width:size,depth,controlPoints:makeControlGrid(size,depth),x:project.elements.length%3*2,y:2.5,z:0};
    return {element:e,summary:`Proposed a ${e.width} × ${e.depth} m freeform surface with 16 editable control points. Its positions will also be encoded as a TPS-PIM-001 vector field over a control-lattice graph. No structural sizing is implied.`};
  }
  const engineMatch=text.match(/\b(hyperboloid|elliptic paraboloid|hyperbolic paraboloid|paraboloid|ruled surface|nurbs|nurbs surface|revolution|sweep|loft)\b/);
  if(engineMatch){const phrase=engineMatch[1],family=phrase==='hyperboloid'?'hyperboloid_one':phrase==='elliptic paraboloid'?'paraboloid_elliptic':phrase==='hyperbolic paraboloid'?'paraboloid_hyperbolic':phrase==='paraboloid'?'paraboloid_elliptic':phrase.startsWith('ruled')?'ruled':phrase.startsWith('nurbs')?'nurbs':phrase;const e={id:makeId(),...defaults('engineSurface'),name:family.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase()),surface_type:family,parameters:surfaceDefaults(family),...defaultSurfaceExtras(family),x:project.elements.length%4*4,y:2.4,z:0};return {element:e,summary:`Proposed ${family.replace(/_/g,' ')} using Atlantist’s existing curved-surface geometry engine. Its numeric parameters and guide/control curves are editable in the inspector; the sampled vertex field is stored as a TPS-PIM-001 graph record. This does not assess structural performance.`};}
  const match=text.match(/(?:add|create|make)\s+(?:a\s+)?(wall|segment|column|node|floor|surface)/);
  if(match) { const type=/wall|segment/.test(match[1])?'wall':/column|node/.test(match[1])?'column':'floor', e={id:makeId(),...defaults(type)};if(type==='wall')e.length=size;if(type==='floor'){e.width=size;e.depth=number(/(?:wide|width)\s*(?:of\s*)?(\d+(?:\.\d+)?)/,5);}return {element:e,summary:`Proposed one ${label(e).toLowerCase()} (${type==='wall'?`${e.length} m long`:type==='floor'?`${e.width} × ${e.depth} m`:'current support-node defaults'}). Apply to add it; transforms and dimensions stay editable.`}; }
  return {element:null,summary:'Try “add a 6 metre segment”, “add a support node”, “create a freeform surface”, or ask for a hyperbolic paraboloid, NURBS, ruled, sweep, loft, revolution, or hyperboloid surface. Select an object first for a written move.'};
}
function addWalltMessage(content,kind='assistant') { const msg=document.createElement('div');msg.className=`wallt-message ${kind}`;msg.textContent=content;$('wallt-thread').append(msg);$('wallt-thread').scrollTop=$('wallt-thread').scrollHeight; }
function showProposal(proposal) {
  const box=$('command-feedback');box.replaceChildren();box.hidden=false;
  const copy=document.createElement('span');copy.textContent=proposal.summary;box.append(copy);
  if(proposal.element||proposal.patch){const apply=document.createElement('button');apply.className='btn btn-primary';apply.textContent='Apply';apply.addEventListener('click',()=>{if(proposal.element){project.elements.push(proposal.element);selectedId=proposal.element.id;}else{const target=project.elements.find(e=>e.id===proposal.targetId);if(target)Object.assign(target,proposal.patch);}render();save();if(proposal.element)fitView();addWalltMessage(proposal.summary,'assistant');box.hidden=true;});box.append(apply);}
  const dismiss=document.createElement('button');dismiss.className='command-dismiss';dismiss.textContent='Dismiss';dismiss.addEventListener('click',()=>box.hidden=true);box.append(dismiss);
}
$('command-form').addEventListener('submit',event=>{event.preventDefault();const prompt=$('command-input').value.trim();if(!prompt)return;addWalltMessage(prompt,'user');const proposal=localProposal(prompt);$('command-input').value='';showProposal(proposal);});
async function checkProvider() {
  const ghPages=location.hostname.endsWith('github.io');
  if(ghPages) { providerReachable=false;$('wallt-status').textContent='STATIC PREVIEW';$('provider-detail').textContent='GitHub Pages serves the local studio only; no Wallt server or provider key is connected.';$('wallt-send').hidden=true;return; }
  $('provider-detail').textContent='Checking the same-origin Wallt endpoint…';
  try {
    const response=await fetch('/api/wallt-agent/health',{headers:{Accept:'application/json'}});
    providerReachable=response.ok;
    $('wallt-status').textContent=response.ok?'SERVER READY':'SERVER UNAVAILABLE';
    $('provider-detail').textContent=response.ok?'Wallt endpoint is reachable. Provider credentials are server-managed and are only confirmed when you send a request.':'No reachable Wallt endpoint. Local suggestions remain available.';
    $('wallt-send').hidden=!response.ok;
  } catch {
    providerReachable=false;$('wallt-status').textContent='LOCAL MODE';$('provider-detail').textContent='No same-origin Wallt server found. This session uses local suggestions; no API key is stored in the browser.';$('wallt-send').hidden=true;
  }
}
$('wallt-connection').addEventListener('click',checkProvider);
$('wallt-send').addEventListener('click',async()=>{
  const prompt=$('command-input').value.trim();if(!prompt)return;
  if(!providerReachable){await checkProvider();if(!providerReachable){notify('Wallt provider is not reachable');return;}}
  if(!confirm('Send this prompt and a compact model summary to Atlantist Wallt? The server may use a paid AI provider configured by the site owner.'))return;
  addWalltMessage(prompt,'user');$('command-input').value='';$('wallt-send').disabled=true;
  const modelSummary=project.elements.map(e=>({type:e.type,name:e.name,dimensions:e.type==='freeform'?{width:e.width,depth:e.depth,controlPoints:e.controlPoints}:e.type==='wall'?{length:e.length,height:e.height}:undefined}));
  try {
    const response=await fetch('/api/wallt-agent/chat',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({agent:'transformation',messages:[{role:'user',content:`You are assisting with an experimental concept model. Suggest one concise, reviewable next step. Do not claim structural safety or code compliance. User request: ${prompt}\nCurrent model objects: ${JSON.stringify(modelSummary)}\nSite assumptions (user supplied): ${JSON.stringify(project.environment)}. Do not infer missing values.`}]})});
    const data=await response.json();if(!response.ok)throw Error(data.error||'Wallt request failed');
    addWalltMessage(data.reply||'Wallt returned no text.');$('wallt-status').textContent='CONNECTED';$('provider-detail').textContent='Wallt response received from the existing server provider.';
  } catch(error) { addWalltMessage(`Wallt is unavailable: ${error.message}. No model changes were applied.`);$('wallt-status').textContent='LOCAL MODE'; }
  finally { $('wallt-send').disabled=false; }
});

try {
  let saved=localStorage.getItem(STORAGE_KEY), old=false;
    if(!saved){for(const key of LEGACY_KEYS){saved=localStorage.getItem(key);if(saved){old=true;break;}}}
  if(saved){project=parseProject(JSON.parse(saved));if(old){localStorage.setItem(STORAGE_KEY,JSON.stringify(project));$('save-status').textContent='Imported local project';}}
} catch(error) { console.warn('Local project could not be restored',error); }
render(); if(project.elements.length)fitView(); else $('empty-hint').style.display='block';
window.addEventListener('beforeunload',()=>{try{localStorage.setItem(STORAGE_KEY,JSON.stringify(project));}catch{}});
