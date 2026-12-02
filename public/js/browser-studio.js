import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const STORAGE_KEY = 'atlantist.browser-studio.project.v1';
const $ = (id) => document.getElementById(id);
const canvas = $('model-canvas');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x091725);
scene.fog = new THREE.Fog(0x091725, 35, 100);
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 500);
camera.position.set(12, 10, 14);
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 1.2, 0);
scene.add(new THREE.HemisphereLight(0xbad9ee, 0x243342, 2.0));
const keyLight = new THREE.DirectionalLight(0xffffff, 2.3);
keyLight.position.set(8, 16, 10); keyLight.castShadow = true; scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0x54cce4, .7);
fillLight.position.set(-8, 6, -8); scene.add(fillLight);
const grid = new THREE.GridHelper(40, 40, 0x28516a, 0x1a3448);
grid.position.y = -0.015; scene.add(grid);
const axes = new THREE.AxesHelper(2.5); axes.position.y = .01; scene.add(axes);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(200,200), new THREE.ShadowMaterial({opacity:.18}));
ground.rotation.x = -Math.PI/2; ground.position.y=-.025; ground.receiveShadow=true; scene.add(ground);
const modelGroup = new THREE.Group(); scene.add(modelGroup);
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let project = {schema:'atlantist-browser-project',version:1,name:'Untitled building',units:'m',elements:[]};
let selectedId = null, activeTool='select', toastTimer;
const materials = {
 wall: new THREE.MeshStandardMaterial({color:0x8ba9b8,roughness:.78,metalness:.08}),
 column: new THREE.MeshStandardMaterial({color:0x58a9c0,roughness:.45,metalness:.22}),
 floor: new THREE.MeshStandardMaterial({color:0x536f82,roughness:.82,metalness:.04}),
 selected: new THREE.MeshStandardMaterial({color:0x66e0f0,emissive:0x123f4c,roughness:.4})
};
function id(){return 'el_'+Math.random().toString(36).slice(2,10)}
function defaults(type){
 if(type==='wall') return {type,name:'Wall',length:5,height:3,thickness:.2,x:0,y:1.5,z:0,rotation:0};
 if(type==='column') return {type,name:'Column',width:.35,depth:.35,height:3,x:0,y:1.5,z:0,rotation:0};
 return {type:'floor',name:'Floor slab',width:6,depth:5,thickness:.2,x:0,y:.1,z:0,rotation:0};
}
function parseProject(data){
 if(!data||data.schema!=='atlantist-browser-project'||!Array.isArray(data.elements))throw Error('Not an Atlantist browser project');
 if(data.elements.length>5000)throw Error('Project exceeds the 5,000 element preview limit');
 const elements=data.elements.map(raw=>{
  if(!raw||typeof raw!=='object'||!['wall','column','floor'].includes(raw.type))throw Error('Project contains an unsupported element');
  const base=defaults(raw.type),e={...base};
  e.id=typeof raw.id==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(raw.id)?raw.id:id();
  e.name=typeof raw.name==='string'?raw.name.trim().slice(0,80)||base.name:base.name;
  const keys=raw.type==='wall'?['length','height','thickness','x','y','z','rotation']:raw.type==='column'?['width','depth','height','x','y','z','rotation']:['width','depth','thickness','x','y','z','rotation'];
  for(const key of keys){
   const value=raw[key]===undefined?base[key]:Number(raw[key]);
   if(!Number.isFinite(value)||Math.abs(value)>10000||(['length','height','thickness','width','depth'].includes(key)&&value<=0))throw Error('Project contains an invalid '+key+' value');
   e[key]=value;
  }
  e.type=raw.type;
  return e;
 });
 return {schema:'atlantist-browser-project',version:1,name:typeof data.name==='string'?data.name.trim().slice(0,80)||'Untitled building':'Untitled building',units:'m',elements};
}
function geometryFor(e){
 if(e.type==='wall') return new THREE.BoxGeometry(e.length,e.height,e.thickness);
 if(e.type==='column') return new THREE.BoxGeometry(e.width,e.height,e.depth);
 return new THREE.BoxGeometry(e.width,e.thickness,e.depth);
}
function makeMesh(e){
 const mesh=new THREE.Mesh(geometryFor(e),materials[e.type]||materials.wall);
 mesh.position.set(e.x,e.y,e.z); mesh.rotation.y=THREE.MathUtils.degToRad(e.rotation||0);
 mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.elementId=e.id;
 mesh.material=selectedId===e.id?materials.selected:materials[e.type];
 modelGroup.add(mesh);return mesh;
}
function rebuild(){
 modelGroup.clear();project.elements.forEach(makeMesh);
 $('model-count').textContent=project.elements.length+' ELEMENTS';
 $('empty-hint').style.display=project.elements.length?'none':'block';
 renderTree();renderProperties();renderMetrics();
}
function renderTree(){
 $('tree-count').textContent=project.elements.length+' ITEMS';
 $('element-list').innerHTML=project.elements.length?project.elements.map(e=>'<div class="tree-item '+(e.id===selectedId?'selected':'')+'" data-id="'+escapeAttr(e.id)+'"><span class="tree-symbol">'+(e.type==='wall'?'W':e.type==='column'?'C':'F')+'</span><span>'+escapeHtml(e.name)+'</span><small>'+e.type.toUpperCase()+'</small></div>').join(''):'<div class="tree-empty">No elements yet</div>';
 $('element-list').querySelectorAll('[data-id]').forEach(el=>el.addEventListener('click',()=>select(el.dataset.id)));
}
function renderProperties(){
 const e=project.elements.find(x=>x.id===selectedId);
 $('property-type').textContent=e?e.type.toUpperCase():'NONE';
 if(!e){$('properties').className='properties-empty';$('properties').textContent='Select an element to inspect its parameters.';return}
 const dims=e.type==='wall'?[['length','Length (m)'],['height','Height (m)'],['thickness','Thickness (m)']]:e.type==='column'?[['width','Width (m)'],['depth','Depth (m)'],['height','Height (m)']]:[['width','Width (m)'],['depth','Depth (m)'],['thickness','Thickness (m)']];
 const fields=[['name','Name','text'],...dims.map(([k,l])=>[k,l,'number']),['x','Position X (m)','number'],['y','Position Y (m)','number'],['z','Position Z (m)','number'],['rotation','Rotation (°)','number']];
 $('properties').className='';$('properties').innerHTML='<div class="prop-grid">'+fields.map(([key,label,type])=>'<label class="field '+(key==='name'?'prop-wide':'')+'">'+label+'<input data-prop="'+key+'" type="'+type+'" '+(type==='number'?'step="0.05"':'')+' value="'+escapeAttr(e[key]??0)+'"></label>').join('')+'</div><button class="delete-btn" id="delete-element">Delete element</button>';
 $('properties').querySelectorAll('[data-prop]').forEach(input=>input.addEventListener('change',()=>{const key=input.dataset.prop;const value=input.type==='number'?Number(input.value):input.value;if(input.type==='number'&&!Number.isFinite(value))return;e[key]=value;if(['length','height','thickness','width','depth'].includes(key)&&value<=0){e[key]=.05;input.value='.05'};rebuild();select(e.id)}));
 $('delete-element').addEventListener('click',()=>{project.elements=project.elements.filter(x=>x.id!==selectedId);selectedId=null;rebuild();save();});
}
function renderMetrics(){
 $('element-total').textContent=project.elements.length;
 $('floor-total').textContent=project.elements.filter(e=>e.type==='floor').length;
 const volume=project.elements.reduce((s,e)=>s+(e.type==='wall'?e.length*e.height*e.thickness:e.type==='column'?e.width*e.depth*e.height:e.width*e.depth*e.thickness),0);
 $('volume-total').textContent=volume.toFixed(1);
 $('summary-name').textContent=project.name;
 $('project-name').value=project.name;
}
function select(id){selectedId=id;rebuild()}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function escapeAttr(s){return escapeHtml(s)}
function notify(message){const t=$('toast');t.textContent=message;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2200)}
function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(project));$('save-status').textContent='Saved locally · '+new Date().toLocaleTimeString();}catch(e){$('save-status').textContent='Local save unavailable';notify('Browser storage is full or unavailable')}}
function addElement(type,at={x:0,z:0}){
 const e={id:id(),...defaults(type),x:at.x??0,z:at.z??0};
 if(type==='wall'&&project.elements.some(x=>x.type==='wall')){e.x=0;e.z=project.elements.filter(x=>x.type==='wall').length*1.1}
 if(type==='column'&&project.elements.some(x=>x.type==='column')){const n=project.elements.filter(x=>x.type==='column').length;e.x=(n%3-1)*2;e.z=(Math.floor(n/3)-.5)*2}
 if(type==='floor'&&project.elements.some(x=>x.type==='floor'))e.y=.1+project.elements.filter(x=>x.type==='floor').length*.25;
 project.elements.push(e);selectedId=e.id;rebuild();save();
}
function sample(){
 project.elements=[
 {id:id(),type:'floor',name:'Ground floor slab',width:8,depth:6,thickness:.22,x:0,y:.11,z:0,rotation:0},
 {id:id(),type:'wall',name:'North facade',length:8,height:3,thickness:.2,x:0,y:1.72,z:-3,rotation:0},
 {id:id(),type:'wall',name:'South facade',length:8,height:3,thickness:.2,x:0,y:1.72,z:3,rotation:0},
 {id:id(),type:'wall',name:'East wall',length:6,height:3,thickness:.2,x:4,y:1.72,z:0,rotation:90},
 {id:id(),type:'wall',name:'West wall',length:6,height:3,thickness:.2,x:-4,y:1.72,z:0,rotation:90},
 {id:id(),type:'column',name:'Interior column A',width:.35,depth:.35,height:3,x:-1.5,y:1.72,z:0,rotation:0},
 {id:id(),type:'column',name:'Interior column B',width:.35,depth:.35,height:3,x:1.5,y:1.72,z:0,rotation:0}
 ];selectedId=null;rebuild();save();fitView();notify('Sample building loaded')}
function fitView(){
 const box=new THREE.Box3().setFromObject(modelGroup);
 if(box.isEmpty()){camera.position.set(12,10,14);controls.target.set(0,1,0);controls.update();return}
 const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()),max=Math.max(size.x,size.y,size.z,4);
 controls.target.copy(center);camera.position.copy(center).add(new THREE.Vector3(max*1.4,max*1.05,max*1.5));camera.near=.1;camera.far=max*20;camera.updateProjectionMatrix();controls.update();
}
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(canvas.parentElement);
function animate(){requestAnimationFrame(animate);controls.update();renderer.render(scene,camera)}resize();animate();
canvas.addEventListener('pointerdown',event=>{
 if(activeTool!=='select')return;
 const rect=canvas.getBoundingClientRect();pointer.x=((event.clientX-rect.left)/rect.width)*2-1;pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;raycaster.setFromCamera(pointer,camera);
 const hits=raycaster.intersectObjects(modelGroup.children,false);if(hits.length)select(hits[0].object.userData.elementId);else select(null);
});
document.querySelectorAll('[data-tool]').forEach(btn=>btn.addEventListener('click',()=>{activeTool=btn.dataset.tool;document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('active',b===btn));$('tool-hint').textContent=activeTool==='select'?'Select elements · drag to orbit · scroll to zoom':'Click the viewport to place a '+activeTool}));
canvas.addEventListener('click',event=>{if(activeTool==='select')return;const rect=canvas.getBoundingClientRect();pointer.set(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1);raycaster.setFromCamera(pointer,camera);const plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);const point=new THREE.Vector3();if(raycaster.ray.intersectPlane(plane,point))addElement(activeTool,{x:Math.round(point.x*2)/2,z:Math.round(point.z*2)/2});activeTool='select';document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool==='select'));$('tool-hint').textContent='Select elements · drag to orbit · scroll to zoom'});
$('project-name').addEventListener('change',e=>{project.name=e.target.value.trim()||'Untitled building';renderMetrics();save()});
$('new-project').addEventListener('click',()=>{if(!confirm('Replace the current local workspace? Export it first if you need a portable copy.'))return;project={schema:'atlantist-browser-project',version:1,name:'Untitled building',units:'m',elements:[]};selectedId=null;rebuild();save();});
$('create-demo').addEventListener('click',sample);
$('fit-view').addEventListener('click',fitView);
$('reset-camera').addEventListener('click',()=>{camera.position.set(12,10,14);controls.target.set(0,1,0);controls.update()});
$('toggle-grid').addEventListener('click',e=>{grid.visible=!grid.visible;e.currentTarget.setAttribute('aria-pressed',String(grid.visible));e.currentTarget.innerHTML='Grid <b>'+(grid.visible?'ON':'OFF')+'</b>'});
$('toggle-axes').addEventListener('click',e=>{axes.visible=!axes.visible;e.currentTarget.setAttribute('aria-pressed',String(axes.visible));e.currentTarget.innerHTML='Axes <b>'+(axes.visible?'ON':'OFF')+'</b>'});
$('export-project').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(project,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=(project.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')||'atlantist-project')+'.json';a.click();URL.revokeObjectURL(url);notify('Project exported as JSON')});
$('import-project').addEventListener('click',()=>$('file-input').click());
$('file-input').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{const parsed=JSON.parse(await file.text());project=parseProject(parsed);selectedId=null;rebuild();save();fitView();notify('Project imported')}catch(err){notify('Import failed: '+err.message)}e.target.value=''});
window.addEventListener('keydown',e=>{if(['INPUT','TEXTAREA'].includes(document.activeElement.tagName))return;if(e.key.toLowerCase()==='v'){activeTool='select';document.querySelector('[data-tool="select"]').click()}if(e.key==='Delete'&&selectedId){project.elements=project.elements.filter(x=>x.id!==selectedId);selectedId=null;rebuild();save()}});
try{const saved=localStorage.getItem(STORAGE_KEY);if(saved){const parsed=JSON.parse(saved);project=parseProject(parsed)}}catch(e){console.warn('Local project could not be restored',e)}
rebuild();if(project.elements.length)fitView();else $('empty-hint').style.display='block';
window.addEventListener('beforeunload',save);
