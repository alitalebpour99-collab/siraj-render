// The room every «place» film of Siraj is made in (look approved by Ali, 22 Dec 2026): a pale stone table in low
// sun, the shadow of a girih lattice wandering over it, ivory plates with green and gold letters. This is the frame
// only. What lies on the table, what happens to it and how the camera goes belong to each film (films/*.js): no two
// films share an idea, an object or a camera path.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
export {THREE};
export const W=1080,H=1920,FPS=30,GREEN='#1f5c45',GOLD='#d99a2b',IVORY='#faf6ec';
export const V=(x,y,z)=>new THREE.Vector3(x,y,z),cl=x=>Math.min(1,Math.max(0,x)),mix=(a,b,t)=>a+(b-a)*t,S5=x=>{x=cl(x);return x*x*x*(x*(6*x-15)+10);};
export const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.8,...o});
export const canvas=(w,h,d)=>{const c=document.createElement('canvas');c.width=w;c.height=h;d(c.getContext('2d'),c);return c;};
export const texOf=(c,srgb=true)=>{const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;};

/** The table, its light and the camera. `seed` moves the stone, the hour and the lattice, so films differ in light too. */
export function room({seed=7,hour=-.62,lattice:LS=9}={}){
const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const gl=document.createElement('canvas');gl.width=W;gl.height=H;
// Without a graphics driver (the tests in Node) the geometry, the camera and the plates still run; nothing is drawn.
const dry=Boolean(globalThis.SIRAJ_DRY),R=dry?{shadowMap:{},setPixelRatio(){},setSize(){},render(){}}:new THREE.WebGLRenderer({canvas:gl,antialias:true,preserveDrawingBuffer:true});R.setPixelRatio(1);R.setSize(W,H,false);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.NeutralToneMapping;R.toneMappingExposure=1.02;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,W/H,.1,60);scene.background=new THREE.Color('#efe6d2');scene.fog=new THREE.Fog('#efe6d2',9,19);
if(!dry)scene.environment=new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.5;
const add=(g,m,x=0,y=0,z=0,p=scene)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o;};
const stone=texOf(canvas(1024,1024,(x)=>{x.fillStyle='#ece5d6';x.fillRect(0,0,1024,1024);for(let i=0;i<2600;i++){x.fillStyle=`rgba(${rnd()>.5?'255,250,235':'150,125,90'},${.02+.035*rnd()})`;x.beginPath();x.ellipse(rnd()*1024,rnd()*1024,4+rnd()*50,2+rnd()*18,rnd()*3,0,7);x.fill();}}));stone.wrapS=stone.wrapT=THREE.RepeatWrapping;stone.repeat.set(9,9);
const floor=add(new THREE.PlaneGeometry(80,80),new THREE.MeshStandardMaterial({map:stone,roughness:.92}),0,-.42,0);floor.rotation.x=-Math.PI/2;floor.castShadow=false;
const sun=new THREE.DirectionalLight('#ffedcf',2.35);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-3.4,right:3.4,top:3.4,bottom:-3.4,near:1,far:16});sun.shadow.bias=-.0006;sun.shadow.normalBias=.012;sun.shadow.radius=9;scene.add(sun,sun.target);
const fill=new THREE.DirectionalLight('#dfeaf0',.55);fill.position.set(3,5,4);scene.add(fill);
const lat=canvas(1024,1024,x=>{x.fillStyle='#000';x.fillRect(0,0,1024,1024);x.strokeStyle='#fff';x.lineWidth=8;const s=128;for(let i=-1;i<9;i++)for(let j=-1;j<9;j++){x.save();x.translate(i*s,j*s);x.beginPath();for(let k=0;k<16;k++){const a=k*Math.PI/8,r=k%2?s*.29:s*.4;x.lineTo(Math.cos(a)*r,Math.sin(a)*r);}x.closePath();x.stroke();for(let k=0;k<8;k++){const a=k*Math.PI/4;x.beginPath();x.moveTo(Math.cos(a)*s*.4,Math.sin(a)*s*.4);x.lineTo(Math.cos(a)*s*.72,Math.sin(a)*s*.72);x.stroke();}x.restore();}});
const latT=texOf(lat,false);const lm=new THREE.MeshBasicMaterial({alphaMap:latT,alphaTest:.5,side:THREE.DoubleSide,colorWrite:false,depthWrite:false});const lattice=new THREE.Mesh(new THREE.PlaneGeometry(LS,LS),lm);lattice.castShadow=true;lattice.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,alphaMap:latT,alphaTest:.5,side:THREE.DoubleSide});scene.add(lattice);lattice.layers.set(0);
/** The low sun moves with the film; the lattice's shadow wanders with it. */
const day=t=>{const a=hour+.012*t;sun.position.set(Math.sin(a)*6.4,6.6,-2.6+.05*t);sun.target.position.set(0,0,0);lattice.position.copy(sun.position).multiplyScalar(.62);lattice.position.x+=.05*t;lattice.lookAt(0,0,0);};
const proj=v=>{const p=v.clone().project(cam);return [(p.x+1)/2*W,(1-p.y)/2*H];};
/** The whole picture `px` lower (what the camera looks at stays the same). */
const lower=px=>cam.setViewOffset(W,H,0,-px,W,H);
return {R,gl,scene,cam,add,rnd,day,proj,lower,floorY:-.42};}

/** Where letters may stand on a phone: clear of the page's name on top, its buttons on the right and its caption below. */
export const SAFE={left:40,right:1040,top:200,bottom:1600,buttonsFrom:1150,buttonsLeft:965};
/** Why a plate may not stand here, or null: outside the safe part, or on top of another plate of the same frame. */
export function plateProblem(r,others=[]){const [x0,y0,x1,y1]=r;
if(x0<SAFE.left||x1>SAFE.right||y0<SAFE.top||y1>SAFE.bottom)return 'outside the safe part of the screen';
if(y1>SAFE.buttonsFrom&&x1>SAFE.buttonsLeft)return 'under the buttons of the app';
if(others.some(([a,b,c,d])=>x0<c&&a<x1&&y0<d&&b<y1))return 'on top of another plate';return null;}
/** How far a plate stays away from the Quran's text, in pixels. */
export const TEXT_MARGIN=12;
/**
 * No plate over the Arabic text of the Quran, not for one frame (rule of 25 Dec 2026). `text` are points of the page's text
 * block as they stand on the screen, close enough together that no plate fits between them.
 */
export const onQuran=([x0,y0,x1,y1],text)=>text.some(([x,y])=>x>x0-TEXT_MARGIN&&x<x1+TEXT_MARGIN&&y>y0-TEXT_MARGIN&&y<y1+TEXT_MARGIN);
/** Plates, letters and the captions that follow the voice, on the 2D canvas `c`. `text` gives the frame's points of Quran text. */
export function letters(c,{text=()=>[]}={}){
let laid=[];
/** A new frame begins: its plates are checked against each other. */
const begin=()=>{laid=[];};
const font=(s,wt=600)=>`${wt} ${s}px Garamond`;
function plate(cx,cy,wd,h,a=1){const box=[cx-wd/2,cy-h/2,cx+wd/2,cy+h/2],bad=plateProblem(box,laid);if(bad)throw new Error(`a plate stands ${bad}: ${box.map(Math.round).join(', ')}`);if(onQuran(box,text()))throw new Error(`a plate stands on the text of the Quran: ${box.map(Math.round).join(', ')}`);laid.push(box);c.globalAlpha*=a;c.fillStyle=IVORY;c.beginPath();c.roundRect(cx-wd/2,cy-h/2,wd,h,18);c.fill();c.globalAlpha/=a;c.strokeStyle='rgba(31,92,69,.55)';c.lineWidth=2.5;c.stroke();}
const fade=(t,a,b,d=.28)=>cl((t-a)/d)*cl((b-t)/d);
function line(ws,cx,y,size,t,big){c.font=font(size,big?700:600);const sp=c.measureText(' ').width,tot=ws.reduce((a,q)=>a+c.measureText(q[0]).width,0)+sp*(ws.length-1);let x=cx-tot/2;c.textAlign='left';for(const [q,a,b] of ws){c.fillStyle=t>=a&&t<b+.08?'#b97a14':GREEN;c.fillText(q,x,y);x+=c.measureText(q).width+sp;}c.textAlign='center';}
/** A line's words in short groups, never one word alone. */
function groups(ws){const gr=[];let g=[];ws.forEach((q,k)=>{g.push(q);const next=ws[k+1]?.[0]??'';if(g.length>=5||(/\.$/.test(q[0])&&g.length>=2)||(/[,.:?]$/.test(q[0])&&(g.length>=4||/^(with|and|word)$/i.test(next)))||(g.length>=2&&/^(between|with|and)$/i.test(next))){gr.push(g);g=[];}});if(g.length)gr.push(g);for(let k=1;k<gr.length;k++)if(gr[k].length===1&&gr[k-1].length===5)gr[k].unshift(...gr[k-1].splice(3));return gr;}
function captions(lines,t,y=1500){for(const l of lines){const ws=l.w,gr=groups(ws),i=gr.findIndex((r,k)=>t>=r[0][1]-.06&&t<(gr[k+1]?.[0][1]-.06||ws.at(-1)[2]+.35));if(i<0)continue;c.font=font(62);const wd=c.measureText(gr[i].map(q=>q[0]).join(' ')).width+80;plate(490,y,wd,104);line(gr[i],490,y+2,62,t);}}
return {begin,font,plate,fade,line,captions};}
