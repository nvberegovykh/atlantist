import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const STORAGE_KEY = 'atlantist.polywave-studio.project.v2';
const LEGACY_KEY = 'atlantist.browser-studio.project.v1';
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
  polywave: new THREE.MeshStandardMaterial({ color: 0x6b78e8, roughness: .38, metalness: .16, side: THREE.DoubleSide }),
  selected: new THREE.MeshStandardMaterial({ color: 0x76e6f4, emissive: 0x123e58, roughness: .36, side: THREE.DoubleSide }),
};
let project = emptyProject();
let selectedId = null, activeTool = 'select', activeMode = 'model', toastTimer, saveTimer;
let providerReachable = false;
let lastFrame = 0;

function emptyProject(name = 'Untitled project') {
  return { schema: 'atlantist-polywave-project', version: 2, name, units: 'm', environment: { windSpeed: null, snowLoad: null, seismic: null, soilCapacity: null }, elements: [] };
}
function makeId() { return 'obj_' + Math.random().toString(36).slice(2, 11); }
function defaults(type) {
  if (type === 'wall') return { type, name: 'Segment', length: 5, height: 3, thickness: .2, x: 0, y: 1.5, z: 0, rotation: 0 };
  if (type === 'column') return { type, name: 'Support node', width: .35, depth: .35, height: 3, x: 0, y: 1.5, z: 0, rotation: 0 };
  if (type === 'floor') return { type, name: 'Planar surface', width: 6, depth: 5, thickness: .2, x: 0, y: .12, z: 0, rotation: 0 };
  return { type: 'polywave', name: 'Adaptive polywave', length: 8, depth: 5, amplitude: .65, waveCount: 1, segments: 16, x: 0, y: 2.2, z: 0, rotation: 0 };
}
const validTypes = ['wall', 'column', 'floor', 'polywave'];
function parseProject(data) {
  if (!data || !['atlantist-browser-project', 'atlantist-polywave-project'].includes(data.schema) || !Array.isArray(data.elements)) throw Error('This is not an Atlantist project file');
  if (data.elements.length > 5000) throw Error('Project exceeds the 5,000 object limit');
  const elements = data.elements.map(raw => {
    if (!raw || typeof raw !== 'object' || !validTypes.includes(raw.type)) throw Error('Project contains an unsupported geometry type');
    const base = defaults(raw.type), e = { ...base };
    e.id = typeof raw.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(raw.id) ? raw.id : makeId();
    e.name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 80) || base.name : base.name;
    const keys = raw.type === 'wall' ? ['length','height','thickness','x','y','z','rotation'] : raw.type === 'column' ? ['width','depth','height','x','y','z','rotation'] : raw.type === 'floor' ? ['width','depth','thickness','x','y','z','rotation'] : ['length','depth','amplitude','waveCount','segments','x','y','z','rotation'];
    for (const key of keys) {
      const value = raw[key] === undefined ? base[key] : Number(raw[key]);
      const positive = ['length','height','thickness','width','depth','segments','waveCount'].includes(key);
      if (!Number.isFinite(value) || Math.abs(value) > 10000 || (positive && value <= 0)) throw Error('Project contains an invalid ' + key + ' value');
      e[key] = ['segments','waveCount'].includes(key) ? Math.max(1, Math.min(key === 'segments' ? 256 : 12, Math.round(value))) : value;
    }
    if (raw.type === 'polywave') e.amplitude = Math.min(e.amplitude, e.depth * 1.5);
    return e;
  });
  const env = {};
  for (const key of ['windSpeed','snowLoad','seismic','soilCapacity']) {
    const value = data.environment?.[key];
    env[key] = value === null || value === undefined || value === '' ? null : Number(value);
    if (env[key] !== null && (!Number.isFinite(env[key]) || env[key] < 0 || env[key] > 100000)) throw Error('Project contains an invalid site context value');
  }
  return { schema: 'atlantist-polywave-project', version: 2, name: typeof data.name === 'string' ? data.name.trim().slice(0,80) || 'Untitled project' : 'Untitled project', units: 'm', environment: env, elements };
}
function boxGeometry(w, h, d) { return new THREE.BoxGeometry(w, h, d); }
function adaptiveSegments(e) {
  const wind = project.environment.windSpeed || 0;
  const snow = project.environment.snowLoad || 0;
  const contextFactor = 1 + Math.min(.55, wind / 240 + snow / 18);
  return Math.max(4, Math.min(256, Math.ceil(e.segments * contextFactor)));
}
function polywaveGeometry(e) {
  const along = adaptiveSegments(e), across = Math.max(2, Math.ceil(e.segments / 2));
  const vertices = [], indices = [];
  for (let ix = 0; ix <= along; ix++) {
    const u = ix / along, x = (u - .5) * e.length;
    for (let iz = 0; iz <= across; iz++) {
      const v = iz / across, z = (v - .5) * e.depth;
      const edgeFade = Math.sin(Math.PI * v);
      const wave = Math.sin(u * Math.PI * 2 * e.waveCount) * e.amplitude * edgeFade;
      vertices.push(x, wave, z);
    }
  }
  for (let ix = 0; ix < along; ix++) for (let iz = 0; iz < across; iz++) {
    const a = ix * (across + 1) + iz, b = a + across + 1;
    indices.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return geometry;
}
function geometryFor(e) {
  if (e.type === 'wall') return boxGeometry(e.length, e.height, e.thickness);
  if (e.type === 'column') return boxGeometry(e.width, e.height, e.depth);
  if (e.type === 'polywave') return polywaveGeometry(e);
  return boxGeometry(e.width, e.thickness, e.depth);
}
function makeMesh(e) {
  const mesh = new THREE.Mesh(geometryFor(e), selectedId === e.id ? materials.selected : materials[e.type]);
  mesh.position.set(e.x, e.y, e.z); mesh.rotation.y = THREE.MathUtils.degToRad(e.rotation || 0);
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.elementId = e.id; modelGroup.add(mesh); return mesh;
}
function esc(value) { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function label(e) { return ({ wall: 'SEGMENT', column: 'NODE', floor: 'SURFACE', polywave: 'POLYWAVE' })[e.type]; }
function estimatedVolume(e) {
  if (e.type === 'wall') return e.length * e.height * e.thickness;
  if (e.type === 'column') return e.width * e.depth * e.height;
  if (e.type === 'floor') return e.width * e.depth * e.thickness;
  return 0; // A polywave is a zero-thickness concept surface; no solid volume is implied.
}
function objectSegmentCount(e) { return e.type === 'polywave' ? adaptiveSegments(e) : 1; }
function render() {
  modelGroup.clear(); project.elements.forEach(makeMesh);
  const total = project.elements.length;
  $('model-count').textContent = `${total} OBJECT${total === 1 ? '' : 'S'}`;
  $('empty-hint').style.display = total ? 'none' : 'block';
  renderTree(); renderProperties(); renderMetrics(); renderContext(); renderGraph(); renderSheet();
}
function renderTree() {
  $('tree-count').textContent = `${project.elements.length} OBJECTS`;
  $('element-list').innerHTML = project.elements.length ? project.elements.map(e => `<button class="tree-item ${e.id === selectedId ? 'selected' : ''}" data-id="${esc(e.id)}"><span class="tree-symbol">${({wall:'/',column:'◈',floor:'▱',polywave:'∿'})[e.type]}</span><span>${esc(e.name)}</span><small>${label(e)}</small></button>`).join('') : '<div class="tree-empty">No geometry yet</div>';
  $('element-list').querySelectorAll('[data-id]').forEach(el => el.addEventListener('click', () => select(el.dataset.id)));
}
function paramsFor(e) {
  const dims = e.type === 'wall' ? [['length','Length (m)'],['height','Height (m)'],['thickness','Thickness (m)']] : e.type === 'column' ? [['width','Width (m)'],['depth','Depth (m)'],['height','Height (m)']] : e.type === 'floor' ? [['width','Width (m)'],['depth','Depth (m)'],['thickness','Thickness (m)']] : [['length','Span (m)'],['depth','Width (m)'],['amplitude','Wave amplitude (m)'],['waveCount','Wave count'],['segments','Base segments']];
  return [['name','Object name','text'], ...dims.map(([k,l]) => [k,l,'number']), ['x','Position X (m)','number'], ['y','Elevation / centre (m)','number'], ['z','Position Z (m)','number'], ['rotation','Rotation (°)','number']];
}
function renderProperties() {
  const e = project.elements.find(x => x.id === selectedId);
  $('property-type').textContent = e ? label(e) : 'NONE';
  $('selection-status').textContent = e ? `${e.name} selected` : 'No selection';
  if (!e) { $('properties').className = 'properties-empty'; $('properties').textContent = 'Select an object to edit its parameters.'; return; }
  const fields = paramsFor(e);
  $('properties').className = '';
  $('properties').innerHTML = `<div class="prop-grid">${fields.map(([key, title, type='number']) => `<label class="field ${key === 'name' ? 'prop-wide' : ''}">${title}<input data-prop="${key}" type="${type}" ${type === 'number' ? `step="${['segments','waveCount'].includes(key) ? '1' : '.05'}"` : ''} value="${esc(e[key] ?? 0)}"></label>`).join('')}</div>${e.type === 'polywave' ? `<div class="adaptive-summary">${objectSegmentCount(e)} generated segments · ${e.segments} base resolution</div>` : ''}<button class="delete-btn" id="delete-element">Remove object</button>`;
  $('properties').querySelectorAll('[data-prop]').forEach(input => input.addEventListener('change', () => {
    const key = input.dataset.prop;
    let value = input.type === 'number' ? Number(input.value) : input.value;
    if (input.type === 'number' && !Number.isFinite(value)) return;
    if (['length','height','thickness','width','depth','segments','waveCount'].includes(key) && value <= 0) value = key === 'segments' ? 4 : .05;
    if (key === 'segments') value = Math.max(4, Math.min(256, Math.round(value)));
    if (key === 'waveCount') value = Math.max(1, Math.min(12, Math.round(value)));
    e[key] = value; render(); save(); select(e.id);
  }));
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
  const polyCount = project.elements.filter(e => e.type === 'polywave').length;
  $('graph-segments').textContent = `${project.elements.reduce((n,e) => n + objectSegmentCount(e), 0)} active segments`;
  $('graph-output').textContent = polyCount ? `${polyCount} adaptive surface${polyCount === 1 ? '' : 's'}` : 'Parametric model';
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
  const invalid = project.elements.some(e => ['wall','column','floor'].includes(e.type) && estimatedVolume(e) <= 0) || project.elements.some(e => e.type === 'polywave' && (e.segments < 4 || e.length <= 0 || e.depth <= 0));
  $('geometry-check').textContent = invalid ? 'Review inputs' : 'Basic checks pass';
  $('stability-check').textContent = supplied === 4 ? 'Engineering analysis required' : 'Insufficient inputs';
}
function svgEscape(value) { return esc(value); }
function planSvg() {
  const W = 1000, H = 700, pad = 90, coords = project.elements.flatMap(e => {
    const w = e.type === 'wall' ? e.length : e.type === 'column' ? e.width : e.type === 'polywave' ? e.length : e.width;
    const d = e.type === 'column' ? e.depth : e.type === 'polywave' ? e.depth : e.type === 'wall' ? e.thickness : e.depth;
    return [[e.x - w/2, e.z - d/2],[e.x + w/2,e.z + d/2]];
  });
  const minX = coords.length ? Math.min(...coords.map(p=>p[0])) : -4, maxX = coords.length ? Math.max(...coords.map(p=>p[0])) : 4;
  const minZ = coords.length ? Math.min(...coords.map(p=>p[1])) : -3, maxZ = coords.length ? Math.max(...coords.map(p=>p[1])) : 3;
  const scale = Math.min((W - 2*pad) / Math.max(maxX-minX,1), (H - 2*pad) / Math.max(maxZ-minZ,1));
  const px = x => pad + (x-minX)*scale, py = z => H-pad-(z-minZ)*scale;
  const shapes = project.elements.map(e => {
    const width = e.type === 'wall' ? e.length : e.type === 'column' ? e.width : e.type === 'polywave' ? e.length : e.width;
    const depth = e.type === 'column' ? e.depth : e.type === 'polywave' ? e.depth : e.type === 'wall' ? e.thickness : e.depth;
    const color = ({wall:'#455d78',column:'#4ca8bc',floor:'#8091aa',polywave:'#756fe3'})[e.type];
    const x = px(e.x-width/2), y=py(e.z+depth/2), w=width*scale, h=depth*scale;
    if (e.type === 'polywave') {
      const points = [];
      for (let i=0;i<=objectSegmentCount(e);i++) { const u=i/objectSegmentCount(e), z=e.z+(u-.5)*e.depth; const offset=Math.sin(u*Math.PI*2*e.waveCount)*e.amplitude*.16; points.push(`${px(e.x-e.length/2+u*e.length)},${py(z+offset)}`); }
      return `<polyline points="${points.join(' ')}" fill="none" stroke="${color}" stroke-width="${Math.max(3,scale*.05)}" stroke-linecap="round"/>`;
    }
    return `<rect x="${x}" y="${y}" width="${Math.max(w,5)}" height="${Math.max(h,5)}" fill="${color}" stroke="#d1e4f6" stroke-width="1.5" transform="rotate(${-e.rotation||0} ${px(e.x)} ${py(e.z)})"><title>${svgEscape(e.name)} · ${label(e)}</title></rect>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="#f3f4f1"/><rect x="28" y="28" width="944" height="644" fill="none" stroke="#273b51" stroke-width="2"/><text x="58" y="72" font-family="Arial" font-size="15" fill="#36516b" letter-spacing="2">ATLANTIST · CONCEPT SHEET</text><text x="58" y="111" font-family="Arial" font-size="28" font-weight="700" fill="#182b3c">${svgEscape(project.name)}</text><text x="58" y="145" font-family="Arial" font-size="12" fill="#6c7c8a">MODEL PLAN · METRES · ${project.elements.length} OBJECTS</text><g>${shapes}</g><path d="M884 106 l0 -28 m-7 9 7 -9 7 9" fill="none" stroke="#344c64" stroke-width="2"/><text x="878" y="121" font-family="Arial" font-size="11" fill="#344c64">N</text><text x="60" y="632" font-family="Arial" font-size="11" fill="#6c7c8a">Concept output · project format ${project.version}. Not a permit or construction document.</text><text x="846" y="632" font-family="Arial" font-size="11" fill="#6c7c8a">${project.elements.length} objects</text></svg>`;
}
function renderSheet() {
  document.querySelector('.sheet-paper').innerHTML = planSvg();
}
function select(id) { selectedId = id; render(); }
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
  if (type === 'polywave') { e.x=at.x??0; e.z=at.z??0; }
  project.elements.push(e); selectedId=e.id; render(); save();
}
function sample() {
  project.elements = [
    {id:makeId(),...defaults('floor'),name:'Shared base plane',width:9,depth:7,x:0,y:.12,z:0},
    {id:makeId(),...defaults('polywave'),name:'Adaptive canopy',length:9,depth:6,amplitude:.9,waveCount:2,segments:20,x:0,y:3.4,z:0},
    {id:makeId(),...defaults('wall'),name:'North segment',length:8,height:3,thickness:.22,x:0,y:1.62,z:-3},
    {id:makeId(),...defaults('wall'),name:'South segment',length:8,height:3,thickness:.22,x:0,y:1.62,z:3},
    {id:makeId(),...defaults('column'),name:'Support node A',x:-3,y:1.6,z:-2},
    {id:makeId(),...defaults('column'),name:'Support node B',x:3,y:1.6,z:-2},
    {id:makeId(),...defaults('column'),name:'Support node C',x:-3,y:1.6,z:2},
    {id:makeId(),...defaults('column'),name:'Support node D',x:3,y:1.6,z:2},
  ];
  selectedId=null; render(); save(); fitView(); notify('Sample concept loaded · add site assumptions in Graph');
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
  const hits=raycaster.intersectObjects(modelGroup.children,false); if(hits.length)select(hits[0].object.userData.elementId);else select(null);
});
canvas.addEventListener('click', event => {
  if(activeTool==='select')return; pointerToCanvas(event);
  const plane=new THREE.Plane(new THREE.Vector3(0,1,0),0), point=new THREE.Vector3();
  if(raycaster.ray.intersectPlane(plane,point))addElement(activeTool,{x:Math.round(point.x*2)/2,z:Math.round(point.z*2)/2});
  setTool('select');
});
function setTool(tool) {
  activeTool=tool; document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool===tool));
  $('tool-hint').textContent=tool==='select'?'Select geometry · drag to orbit · scroll to zoom':`Click the ground plane to place a ${({wall:'segment',column:'support node',floor:'surface',polywave:'polywave surface'})[tool]}`;
}
document.querySelectorAll('[data-tool]').forEach(btn=>btn.addEventListener('click',()=>setTool(btn.dataset.tool)));
function setMode(mode) {
  activeMode=mode; document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));
  $('graph-section').hidden=mode!=='graph'; $('sheets-section').hidden=mode!=='sheets'; $('wallt-section').hidden=mode!=='wallt'; $('context-section').hidden=mode==='wallt';
  $('inspector-title').textContent=mode==='graph'?'OBJECT PARAMETERS':mode==='sheets'?'SHEET DATA':mode==='wallt'?'MODEL CONTEXT':'INSPECTOR';
  $('view-title').textContent=({model:'MODEL SPACE',graph:'PARAMETER GRAPH',sheets:'SHEET PREVIEW',wallt:'DESIGN ASSIST'})[mode];
  $('view-subtitle').textContent=({model:'Adaptive geometry · metres',graph:'Inputs flow into the shared model',sheets:'Derived from the current model revision',wallt:'Review every proposed change'})[mode];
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
window.addEventListener('keydown',event=>{if(['INPUT','TEXTAREA'].includes(document.activeElement.tagName))return;if(event.key.toLowerCase()==='v')setTool('select');if(event.key==='Delete'&&selectedId){project.elements=project.elements.filter(e=>e.id!==selectedId);selectedId=null;render();save();}});

function localProposal(prompt) {
  const text=prompt.toLowerCase(), number=(pattern,fallback)=>{const m=text.match(pattern);return m?Number(m[1]):fallback;};
  if(/canopy|roof|wave|curv|polywave|surface|span/.test(text)) {
    const e={id:makeId(),...defaults('polywave')};
    e.length=Math.max(2,Math.min(100,number(/(\d+(?:\.\d+)?)\s*(?:m|met(?:er|re)s?)\s*(?:long|span)?/,8)));
    e.depth=Math.max(2,Math.min(100,number(/(?:wide|width)\s*(?:of\s*)?(\d+(?:\.\d+)?)/,5)));
    e.segments=Math.max(4,Math.min(128,Math.round(number(/(\d+)\s*segments?/,16))));
    e.waveCount=Math.max(1,Math.min(8,Math.round(number(/(\d+)\s*waves?/,1))));
    e.amplitude=Math.min(e.depth*.45,Math.max(.15,number(/amplitude\s*(?:of\s*)?(\d+(?:\.\d+)?)/,.65)));
    e.x=project.elements.length%3*2; e.z=0; e.y=2.8;
    return {element:e,summary:`Proposed an editable polywave surface: ${e.length} m span, ${e.depth} m width, ${e.segments} base segments, ${e.waveCount} wave${e.waveCount===1?'':'s'}. This is a geometry suggestion; no structural sizing was performed.`};
  }
  const match=text.match(/(?:add|create|make)\s+(?:a\s+)?(wall|segment|column|node|floor|surface)/);
  if(match) { const type=/wall|segment/.test(match[1])?'wall':/column|node/.test(match[1])?'column':'floor', e={id:makeId(),...defaults(type)};return {element:e,summary:`Proposed one ${label(e).toLowerCase()} using the current ${type} defaults. Edit dimensions after review.`}; }
  return {element:null,summary:'Local suggestions can create a polywave surface or add a segment, support node or planar surface. For open-ended design reasoning, check whether the server Wallt provider is reachable.'};
}
function addWalltMessage(content,kind='assistant') { const msg=document.createElement('div');msg.className=`wallt-message ${kind}`;msg.textContent=content;$('wallt-thread').append(msg);$('wallt-thread').scrollTop=$('wallt-thread').scrollHeight; }
function showProposal(proposal) {
  const card=document.createElement('div');card.className='proposal-card';
  const copy=document.createElement('p');copy.textContent=proposal.summary;card.append(copy);
  if(proposal.element) { const apply=document.createElement('button');apply.className='btn btn-primary';apply.textContent='Apply to model';apply.addEventListener('click',()=>{project.elements.push(proposal.element);selectedId=proposal.element.id;render();save();fitView();addWalltMessage('Added '+proposal.element.name+' to the model. You can edit or remove it in the Inspector.');card.remove();});card.append(apply); }
  $('wallt-thread').append(card);$('wallt-thread').scrollTop=$('wallt-thread').scrollHeight;
}
$('wallt-form').addEventListener('submit',event=>{event.preventDefault();const prompt=$('wallt-prompt').value.trim();if(!prompt)return;addWalltMessage(prompt,'user');$('wallt-prompt').value='';const proposal=localProposal(prompt);if(proposal.element)showProposal(proposal);else addWalltMessage(proposal.summary);});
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
  const prompt=$('wallt-prompt').value.trim();if(!prompt)return;
  if(!providerReachable){await checkProvider();if(!providerReachable){notify('Wallt provider is not reachable');return;}}
  if(!confirm('Send this prompt and a compact model summary to Atlantist Wallt? The server may use a paid AI provider configured by the site owner.'))return;
  addWalltMessage(prompt,'user');$('wallt-prompt').value='';$('wallt-send').disabled=true;
  const modelSummary=project.elements.map(e=>({type:e.type,name:e.name,dimensions:e.type==='polywave'?{length:e.length,depth:e.depth,amplitude:e.amplitude,segments:e.segments}:undefined}));
  try {
    const response=await fetch('/api/wallt-agent/chat',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({agent:'transformation',messages:[{role:'user',content:`You are assisting with an experimental concept model. Suggest one concise, reviewable next step. Do not claim structural safety or code compliance. User request: ${prompt}\nCurrent model objects: ${JSON.stringify(modelSummary)}\nSite assumptions (user supplied): ${JSON.stringify(project.environment)}. Do not infer missing values.`}]})});
    const data=await response.json();if(!response.ok)throw Error(data.error||'Wallt request failed');
    addWalltMessage(data.reply||'Wallt returned no text.');$('wallt-status').textContent='CONNECTED';$('provider-detail').textContent='Wallt response received from the existing server provider.';
  } catch(error) { addWalltMessage(`Wallt is unavailable: ${error.message}. No model changes were applied.`);$('wallt-status').textContent='LOCAL MODE'; }
  finally { $('wallt-send').disabled=false; }
});

try {
  let saved=localStorage.getItem(STORAGE_KEY), old=false;
  if(!saved){saved=localStorage.getItem(LEGACY_KEY);old=Boolean(saved);}
  if(saved){project=parseProject(JSON.parse(saved));if(old){localStorage.setItem(STORAGE_KEY,JSON.stringify(project));$('save-status').textContent='Imported local project';}}
} catch(error) { console.warn('Local project could not be restored',error); }
render(); if(project.elements.length)fitView(); else $('empty-hint').style.display='block';
window.addEventListener('beforeunload',()=>{try{localStorage.setItem(STORAGE_KEY,JSON.stringify(project));}catch{}});
