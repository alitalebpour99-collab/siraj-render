// «The middle of the Quran»: one book is opened three times. Leaves fly to the half by verses, by words, by letters; a
// ribbon stays where the half was found; on the string in front of the book a bead slides to the same place in the whole.
// Every number and every page comes from the job (props.numbers, props.pageText), none is typed here.
import {THREE,V,cl,mix,S5,GREEN,GOLD,W,H,FPS,canvas,texOf,std,room,letters} from '../kit.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {FLIGHTS,PAGES,landAt,passes,warp} from './middle.plan.js';

export function create(data){
const P=data.pageText,N=data.numbers,IN=data.inVerse,PG=data.marks,L=data.lines,back=warp(L),LAND={words:landAt(L,'words'),letters:landAt(L,'letters')};
const {R,gl,scene,cam,add,rnd,day,proj,lower,floorY}=room({seed:7});
const wood=texOf(canvas(1024,256,(x)=>{const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#6d4322');g.addColorStop(1,'#59341a');x.fillStyle=g;x.fillRect(0,0,1024,256);for(let i=0;i<150;i++){x.strokeStyle=`rgba(${rnd()>.4?'40,20,8':'160,105,60'},${.08+.16*rnd()})`;x.lineWidth=.6+2*rnd();const y=rnd()*256,a=4+10*rnd(),f=rnd()*6;x.beginPath();for(let k=0;k<=1024;k+=32)x.lineTo(k,y+a*Math.sin(k/190+f));x.stroke();}}));
const woodM=new THREE.MeshPhysicalMaterial({map:wood,roughness:.45,clearcoat:.35,clearcoatRoughness:.4});
const TILT=.13;
for(const s of [-1,1]){const g=new THREE.Group();g.rotation.z=s*TILT;scene.add(g);add(new RoundedBoxGeometry(1.24,.07,1.72,3,.03),woodM,s*.62,-.085,0,g);const leg=add(new RoundedBoxGeometry(.8,.06,1.5,3,.025),woodM,-s*.2,-.3,0);leg.rotation.z=s*.55;}
// ---- pages with the verified text
const PW=760,PH=1090,PAGES_N=PAGES,T=.34,w=1.0,D=1.44;
const AR=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const HI=new Set([301,302,375]),isL=k=>(k>=0x621&&k<=0x63a)||(k>=0x641&&k<=0x64a),hasL=z=>[...z].some(q=>isL(q.codePointAt(0)));
const laid={};
function pageCanvas(p){ if(laid[p])return laid[p];
 const q=HI.has(p)?2.8:1,c=canvas(PW*q,PH*q,x=>{x.scale(q,q);x.fillStyle='#fbf1d9';x.fillRect(0,0,PW,PH);const g=x.createLinearGradient(0,0,PW,0);const odd=p%2===1;g.addColorStop(odd?0:1,'rgba(120,85,40,.26)');g.addColorStop(odd?.12:.88,'rgba(120,85,40,0)');
  x.strokeStyle=GREEN;x.lineWidth=5;x.strokeRect(48,48,PW-96,PH-96);x.lineWidth=1.6;x.strokeRect(62,62,PW-124,PH-124);x.strokeStyle='#c08a2a';x.lineWidth=2.4;x.strokeRect(55,55,PW-110,PH-110);
  for(const [cx,cy] of [[55,55],[PW-55,55],[55,PH-55],[PW-55,PH-55]]){x.save();x.translate(cx,cy);x.fillStyle='#fbf1d9';x.fillRect(-20,-20,40,40);x.fillStyle=GREEN;for(const r of [0,Math.PI/4]){x.save();x.rotate(r);x.fillRect(-13,-13,26,26);x.restore();}x.fillStyle='#e0ac4f';x.beginPath();x.arc(0,0,7,0,7);x.fill();x.restore();}
  x.fillStyle=g;x.fillRect(0,0,PW,PH);});
 const x=c.getContext('2d');const toks=[];for(const [s,a,t] of P[p]){t.split(' ').forEach(z=>toks.push({t:z,v:s+':'+a}));toks.push({t:'\u06DD'+AR(a),v:s+':'+a,end:true});}
 x.direction='rtl';x.textAlign='right';x.textBaseline='alphabetic';const bw=PW-164;let fs=44,rows;
 for(;fs>18;fs-=.5){x.font=fs+'px AmiriQ';const sp=x.measureText(' ').width*.9;rows=[];let r=[],wd=0;for(const k of toks){k.w=x.measureText(k.t).width;if(wd+k.w+(r.length?sp:0)>bw){rows.push(r);r=[];wd=0;}wd+=k.w+(r.length?sp:0);r.push(k);}if(r.length)rows.push(r);if(rows.length<=15)break;}
 const lh=(PH-190)/15,boxes=[];x.fillStyle='#241d14';
 rows.forEach((r,i)=>{const sum=r.reduce((a,k)=>a+k.w,0),gap=i===rows.length-1&&sum<bw*.8?fs*.25:r.length>1?(bw-sum)/(r.length-1):0;let X=PW-82;const y=95+lh*(i+.72);for(const k of r){x.fillStyle=k.end?'#1f5c45':'#241d14';x.fillText(k.t,X,y);boxes.push({v:k.v,t:k.t,end:Boolean(k.end),X,w:k.w,x0:X-k.w-gap/2,x1:X+gap/2,y:y-lh*.56,h:lh*.84,row:i});X-=k.w+gap;}});
 return laid[p]={c,t:texOf(c),boxes,fs};}
/** The word that is number `n` of its verse (rule R3: a piece with at least one letter), as a box on the page. */
const wordBox=(page,v,n)=>{const b=pageCanvas(page).boxes.filter(q=>q.v===v&&!q.end&&hasL(q.t))[n-1];if(!b)throw new Error(`no word ${n} in ${v}`);return {x0:b.X-b.w,x1:b.X,y:b.y,h:b.h,b};};
/** The letter that is number `n` of its verse (rule R4), measured in its joined form inside its word. */
function letterBox(page,v,n){const {boxes,fs}=pageCanvas(page),x=canvas(8,8,()=>{}).getContext('2d');x.font=fs+'px AmiriQ';x.direction='rtl';let k=0;for(const b of boxes.filter(q=>q.v===v&&!q.end)){const ch=[...b.t];for(let i=0;i<ch.length;i++){if(!isL(ch[i].codePointAt(0))||++k<n)continue;const wd=j=>j<=0?0:Math.min(b.w,x.measureText(ch.slice(0,j).join('')+(j<ch.length?'\u200d':'')).width);let e=i+1;while(e<ch.length&&!isL(ch[e].codePointAt(0)))e++;return {x0:b.X-wd(e),x1:b.X-wd(i),y:b.y,h:b.h,b,letter:ch[i]};}}throw new Error(`no letter ${n} in ${v}`);}
const WB=wordBox(302,N.byWord,IN.word),LB=letterBox(301,N.byLetter,IN.letter),VB=pageCanvas(375).boxes.find(q=>q.v===N.byVerse[0]&&q.end);
// highlight layer: one small canvas per side, redrawn each frame
const HQ=1.4,hl=[0,1].map(()=>{const c=canvas(PW*HQ,PH*HQ,()=>{});const t=texOf(c);return {c,t,m:new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,blending:THREE.MultiplyBlending,premultipliedAlpha:true,toneMapped:false,side:THREE.DoubleSide})};});
/** list: verses that fill with colour as they are read; `one`: the very word or letter, [box, how far, colour, breath], while the rest of the page steps back. */
function paintHl(k,page,list,one){const c=hl[k].c,x=c.getContext('2d'),f=one?cl(one[1]):0;x.setTransform(1,0,0,1,0,0);x.shadowBlur=0;const g=(a,b)=>Math.round(mix(a,b,f*.8));x.fillStyle=`rgb(${g(255,226)},${g(255,216)},${g(255,194)})`;x.fillRect(0,0,c.width,c.height);x.scale(HQ,HQ);
 for(const [v,p,col] of list){if(p<=0)continue;const b=pageCanvas(page).boxes.filter(q=>q.v===v),tot=b.reduce((a,q)=>a+q.x1-q.x0,0);let left=tot*p;x.fillStyle=col;for(const q of b){const n=Math.min(left,q.x1-q.x0);if(n<=0)break;x.fillRect(q.x1-n,q.y,n+.6,q.h);left-=n;}}
 if(f>0){const [q,,col,br]=one,m=mix(40,6,S5(f))+2*br;x.globalAlpha=f;x.shadowColor='#fff3c4';x.shadowBlur=(26+10*br)*HQ;x.fillStyle='#fff';x.beginPath();x.roundRect(q.x0-m,q.y-m*.6,q.x1-q.x0+2*m,q.h+m*1.2,7);x.fill();x.fill();x.shadowBlur=0;x.fillStyle=col;x.beginPath();x.roundRect(q.x0-m+3,q.y-m*.6+3,q.x1-q.x0+2*m-6,q.h+m*1.2-6,5);x.fill();x.globalAlpha=1;}
 hl[k].t.needsUpdate=true;}
// ---- blocks of pages
const NX=36,edge=texOf(canvas(256,256,x=>{x.fillStyle='#efe4c8';x.fillRect(0,0,256,256);for(let y=0;y<256;y+=2){x.fillStyle=`rgba(110,80,40,${.08+.3*rnd()})`;x.fillRect(0,y,256,1);}}));
const edgeM=new THREE.MeshStandardMaterial({map:edge,roughness:.95,side:THREE.DoubleSide});
const topY=(x,t,hg)=>hg+(t-hg)*(1-Math.exp(-x/.1))+.05*Math.sin(Math.PI*Math.min(1,Math.pow(x/w,.6)))*Math.min(1,x/.1)-.035*Math.exp(-x/.035);
function grid(nx,nz,flip){const g=new THREE.BufferGeometry();const p=new Float32Array((nx+1)*(nz+1)*3),uv=new Float32Array((nx+1)*(nz+1)*2),id=[];for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;flip?id.push(a,b,c,b,d,c):id.push(a,c,b,b,c,d);}g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(id);return g;}
function side(s){const g=new THREE.Group();g.rotation.z=s*TILT;scene.add(g);const mk=(m,nx,nz)=>{const o=new THREE.Mesh(grid(nx,nz,s<0),m);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;g.add(o);return o;};
 const pm=new THREE.MeshStandardMaterial({roughness:.88,side:THREE.DoubleSide});const top=mk(pm,NX,1),h=mk(hl[s>0?1:0].m,NX,1);h.castShadow=h.receiveShadow=false;h.renderOrder=2;const fr=mk(edgeM,NX,1),bk=mk(edgeM,NX,1),ou=mk(edgeM,1,1);
 return {g,pm,top,set(t,hg){const P1=(o,f)=>{const a=o.geometry.attributes.position,u=o.geometry.attributes.uv;f(a,u);a.needsUpdate=u.needsUpdate=true;o.geometry.computeVertexNormals();};
  const topf=(dy)=>(a,u)=>{for(let j=0;j<2;j++)for(let i=0;i<=NX;i++){const x=w*Math.pow(i/NX,1.5),k=j*(NX+1)+i;a.setXYZ(k,s*x,topY(x,t,hg)+dy,(j-.5)*D);u.setXY(k,s>0?x/w:1-x/w,1-j);}};P1(top,topf(0));P1(h,topf(.0022));
  for(const [o,z] of [[fr,D/2],[bk,-D/2]])P1(o,(a,u)=>{for(let j=0;j<2;j++)for(let i=0;i<=NX;i++){const x=w*Math.pow(i/NX,1.5),k=j*(NX+1)+i,y=j?-.03:topY(x,t,hg);a.setXYZ(k,s*x,y,z);u.setXY(k,x,(j?0:1)*(t/T)*2);}});
  P1(ou,(a,u)=>{for(let j=0;j<2;j++)for(let i=0;i<2;i++){const k=j*2+i;a.setXYZ(k,s*w,j?-.03:topY(w,t,hg),(i-.5)*D);u.setXY(k,i,(j?0:1)*(t/T)*2);}});}};}
const Rt=side(1),Lf=side(-1);
// cover: green leather with a gold line
const lea=new THREE.MeshPhysicalMaterial({color:GREEN,roughness:.5,clearcoat:.25,clearcoatRoughness:.5});for(const s of [-1,1]){add(new RoundedBoxGeometry(1.06,.035,1.52,3,.015),lea,s*.53,-.048,0,s>0?Rt.g:Lf.g);add(new THREE.BoxGeometry(1.062,.006,1.522),std('#c89435',{metalness:.8,roughness:.35}),s*.53,-.048,0,s>0?Rt.g:Lf.g);}
// ---- turning leaves
const LN=11,TH=.011,paper=side=>new THREE.MeshStandardMaterial({color:'#fff6e2',roughness:.85,side,emissive:'#ffdf9f',emissiveIntensity:.3}),cut=new THREE.MeshStandardMaterial({color:'#ecd3a0',roughness:.9,side:THREE.DoubleSide,emissive:'#d9a95a',emissiveIntensity:.12});
const leaves=Array.from({length:LN},()=>{const g=grid(20,1),h=grid(20,1),rimG=grid(20,1),outG=grid(1,1),f=paper(THREE.FrontSide),b=paper(THREE.BackSide);const A=new THREE.Mesh(g,f),B=new THREE.Mesh(h,b),E=new THREE.Mesh(rimG,cut),O=new THREE.Mesh(outG,cut),all=[A,B,E,O];for(const o of all){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;scene.add(o);}return {g,h,rimG,outG,f,b,face:A,seen:false,show(v){this.seen=v;for(const o of all)o.visible=v;}};});
/** A leaf of real paper: two faces a little apart and the cut edge between them. u 0..1 from the left to the right side when dir=1. */
function leafPose(l,u,hg,dir){
 const e=S5(u),q=dir>0?1-e:e,th=TILT+(Math.PI-2*TILT)*q,bend=(dir>0?1:-1)*-.95*Math.sin(Math.PI*u);const at=o=>o.attributes.position;let x=0,y=hg+.004,ph=th;for(let i=0;i<=20;i++){const s=i/20;if(i){ph=th+bend*(s-.35)*1.1;x+=Math.cos(ph)*w/20;y+=Math.sin(ph)*w/20;}const nx=Math.sin(ph)*TH,ny=-Math.cos(ph)*TH;
  for(let j=0;j<2;j++){const k=j*21+i,z=(j-.5)*D;at(l.g).setXYZ(k,x,y,z);l.g.attributes.uv.setXY(k,s,1-j);at(l.h).setXYZ(k,x+nx,y+ny,z);l.h.attributes.uv.setXY(k,s,1-j);at(l.rimG).setXYZ(k,x+nx*j,y+ny*j,D/2);if(i===20)for(let m=0;m<2;m++)at(l.outG).setXYZ(j*2+m,x+nx*m,y+ny*m,z);}}
 for(const o of [l.g,l.h,l.rimG,l.outG]){at(o).needsUpdate=o.attributes.uv.needsUpdate=true;o.computeVertexNormals();}}
// uv: the up side when lying right uses u=s; lying left (seen from the other face) u=1-s, so the back texture is mirrored
const mirrored={};const mir=p=>mirrored[p]??=(()=>{const c=pageCanvas(p).c;const t=texOf(canvas(PW,PH,x=>{x.translate(PW,0);x.scale(-1,1);x.drawImage(c,0,0,PW,PH);}));return t;})();
// ---- the ribbons
const rib=c=>new THREE.MeshPhysicalMaterial({color:c,roughness:.42,sheen:1,sheenRoughness:.4,sheenColor:new THREE.Color('#fff2cf'),side:THREE.DoubleSide});
function ribbon(col){const o=new THREE.Mesh(grid(40,1),rib(col));o.castShadow=o.receiveShadow=true;o.frustumCulled=false;scene.add(o);return o;}
const ribV=ribbon('#1c7a55'),ribW=ribbon('#d08a1c'),ribL=ribbon('#c2582a');
function setRib(o,x0,y0,grow){const pts=[V(x0,y0,D/2-.5),V(x0,y0,D/2-.02),V(x0+.004,y0-.012,D/2+.03),V(x0+.02,y0-.13,D/2+.075),V(x0+.03,-.2,D/2+.1),V(x0+.05,-.395,D/2+.17),V(x0+.1,-.412,D/2+.42)];const c=new THREE.CatmullRomCurve3(pts,false,'centripetal');const a=o.geometry.attributes.position;for(let i=0;i<=40;i++){const p=c.getPoint(cl(i/40*grow));for(let j=0;j<2;j++)a.setXYZ(j*41+i,p.x+(j-.5)*.05,p.y,p.z);}a.needsUpdate=true;o.geometry.computeVertexNormals();o.visible=grow>.02;}
// ---- the string with one bead for each way of counting: to the left lies the last page, to the right the first; it runs out of the picture on both sides, no bead is ever cut
const SX=.88,SZ=1.27,SY=floorY+.045;const cord=add(new THREE.CylinderGeometry(.009,.009,4.4,10),std('#7a4a22',{roughness:.6}),0,SY,SZ);cord.rotation.z=Math.PI/2;
const mark=add(new THREE.CylinderGeometry(.034,.034,.012,24),std(GOLD,{metalness:.7,roughness:.35}),0,SY,SZ);mark.rotation.z=Math.PI/2;
const beadAt=p=>SX*(1-2*(p-.5)/PAGES);const beads=[['verses','#1c7a55',8.5],['words','#d08a1c',19.3],['letters','#c2582a',19.9]].map(([id,col,at],k)=>({id,at,rest:beadAt(PG[id])+(id==='words'?-.034:id==='letters'?.034:0),home:.3+.115*k,m:add(new THREE.SphereGeometry(.056,32,24),new THREE.MeshPhysicalMaterial({color:col,roughness:.28,clearcoat:.8,clearcoatRoughness:.2}),0,SY+.006,SZ)}));
// ---- story: spread by time. pages 301|302 -> 375|376 -> 301|302
const [F0,F1,F2,F3]=FLIGHTS;
/** 0..1 while the hour and the camera go back to how the first picture finds them. */
const again=t=>S5((t-21.7)/2);
/** The three marks: they lie in the book in the last picture and in the first one (the promise), and slip out as the search begins. */
const promise=t=>1-S5((t-1.95)/.75);
/** A place on an open page, in the room. */
const onPage=(s,q)=>{const X=(q.x0+q.x1)/2/PW,x=s>0?X*w:(1-X)*w,tr=T*302/PAGES_N+.01,tl=T*(1-302/PAGES_N)+.01,hg=(tr+tl)/2-.03,y=topY(x,s>0?tr:tl,hg),z=((q.y+q.h/2)/PH-.5)*D;const c=Math.cos(s*TILT),n=Math.sin(s*TILT);return V(s*x*c-y*n,s*x*n+y*c,z);};
const from=(p,x,y,z)=>[p.clone().add(V(x,y,z)),p.clone()];
const Vp=onPage(1,VB),Wp=onPage(-1,WB),Lp=onPage(1,LB),OPEN=[V(.85,4.0,5.5),V(0,.36,-.05)];
// Everything that is written for the viewer stands in the upper part of the picture, over the table; the page fills the rest
// and no plate ever lies on its text (kit.js stops the film otherwise). `low` sets the look that many pixels under the middle.
const KEYS=[ // start, how long the way takes, position, look, low
 [0,1,...OPEN,250],[4.35,1.5,...from(V(.5,.24,Vp.z+.34),.12,2.7,1.6),160],[5.85,2.3,...from(V(mix(.5,Vp.x,.4),.24,Vp.z+.12),-.08,2.0,1.15),150],
 [7.7,1.2,V(.3,3.7,5.3),V(0,.2,0),250],[9.75,1.75,...from(Wp,-.1,1.95,1.15),200],[11.5,2.1,...from(Wp,.07,1.32,.8),260],
 [13.45,1.8,...from(V(mix(.5,Lp.x,.3),Lp.y,Lp.z),.1,2.1,1.7),450],[15.3,3.0,...from(V(mix(.5,Lp.x,.3),Lp.y,Lp.z),-.06,1.75,1.45),515],[18.7,1.9,V(-.6,3.9,5.3),V(0,.3,.05),250],[21.7,2,...OPEN,250]];
// Where a verse stands on its page moves the camera, so each close look is lowered until the head of both pages is clear of the plates.
const HEAD=640;for(const k of KEYS){cam.clearViewOffset();cam.updateProjectionMatrix();cam.position.copy(k[2]);cam.lookAt(k[3]);cam.updateMatrixWorld();let y=Infinity;for(const s of [-1,1])for(let i=0;i<=24;i++){const x=PW*(.09+.82*i/24),q=proj(onPage(s,{x0:x,x1:x,y:78,h:0}));if(q[0]>-60&&q[0]<W+60)y=Math.min(y,q[1]);}if(y<Infinity)k[4]=Math.max(k[4],HEAD-y);}
const lowAt=t=>KEYS.reduce((v,k,i)=>i?v+S5((t-k[0])/k[1])*(k[4]-KEYS[i-1][4]):v,KEYS[0][4]);
/** 1 in the wide shots, 0 over the page: there the picture stands higher in the frame. */
const wide=t=>{let v=1;for(const [a,b,c,d] of [[4.35,1.5,7.7,1.2],[9.75,1.75,18.7,1.9]])v=Math.min(v,1-S5((t-a)/b)*(1-S5((t-c)/d)));return v;};
function camAt(t){const p=KEYS[0][2].clone(),l=KEYS[0][3].clone();for(let k=1;k<KEYS.length;k++){const e=S5((t-KEYS[k][0])/KEYS[k][1]);p.addScaledVector(KEYS[k][2].clone().sub(KEYS[k-1][2]),e);l.addScaledVector(KEYS[k][3].clone().sub(KEYS[k-1][3]),e);}return [p,l];}
const K=n=>Math.round(n).toLocaleString('en-US');
const pageSet=[299,301,303,373,375],pick=i=>pageSet[i%5];
function pose(t){
 let cur=302,rightP=301,leftP=302,mode=null;
 const mv=(F,A,B)=>{const dir=B>A?1:-1,dur=.95,gap=(F[1]-F[0]-dur)/(LN-1);cur=mix(A,B,S5((t-F[0])/(F[1]-F[0])));mode={F,A,B,dir,dur,gap};};
 if(t<F0[1])mv(F0,102,302);else if(t<F1[0]){cur=302;}else if(t<F1[1])mv(F1,302,376);else if(t<F2[0]){cur=376;rightP=375;leftP=376;}else if(t<F2[1])mv(F2,376,302);else if(t>F3[0])mv(F3,302,102);
 leaves.forEach(l=>l.show(false));
 const tR=T*cur/PAGES_N+.01,tL=T*(1-cur/PAGES_N)+.01,hg=(tR+tL)/2-.03;Rt.set(tR,hg);Lf.set(tL,hg);
 if(mode){const {F,A,B,dir,dur,gap}=mode;const srcR=A-1,srcL=A,dstR=B-1,dstL=B;
  leaves.forEach((l,i)=>{const u=(t-(F[0]+i*gap))/dur;if(u<=0||u>=1)return;l.show(true);leafPose(l,u,hg,dir);
   const first=i===0,last=i===LN-1;const leftFace=dir>0?(first?srcL:pick(i)+1):(last?dstL:pick(i)+1),rightFace=dir>0?(last?dstR:pick(i+2)):(first?srcR:pick(i+2));
   l.f.map=l.f.emissiveMap=pageCanvas(rightFace).t;l.b.map=l.b.emissiveMap=mir(leftFace);l.f.needsUpdate=l.b.needsUpdate=true;});
  const lastLand=t>F[0]+(LN-1)*gap+dur-.02,begun=t>F[0];
  rightP=dir>0?(t>F[0]+dur?(lastLand?dstR:pick(3)):srcR):(begun?(t>F[0]+(LN-1)*gap?dstR:pick(2)):srcR);
  leftP=dir>0?(t>F[0]+(LN-1)*gap?dstL:pick(1)+1):(t>F[0]+dur?(lastLand?dstL:pick(3)+1):srcL);}
 Rt.pm.map=pageCanvas(rightP).t;Lf.pm.map=pageCanvas(leftP).t;Rt.pm.needsUpdate=Lf.pm.needsUpdate=true;
 const G='#bfe3cd',Y='#ffe3a6',O='#ffdcc0',br=.5+.5*Math.sin(t*4.2),late=1-S5((t-21.9)/.5);
 paintHl(1,rightP,rightP===375?[[N.byVerse[0],S5((t-5.15)/1.2),G],[N.byVerse[1],S5((t-6.9)/1),Y]]:rightP===301&&t>13?[[N.byLetter,S5((t-14.4)/1)*late,O]]:[],rightP===375?[VB,S5((t-6.2)/.6)*(1-S5((t-8.1)/.4)),'#8ed3ab',br]:rightP===301&&t>13?[LB,S5((t-15.5)/.7)*(1-S5((t-18.8)/.7)),'#ff9a5c',br]:null);
 paintHl(0,leftP,leftP===302&&t>9?[[N.byWord,S5((t-10.2)/.9)*late,Y]]:[],leftP===302&&t>9?[WB,S5((t-10.95)/.6)*(1-S5((t-13.5)/.7)),'#ffc247',br]:null);
 // ribbons: laid where a middle is found; a ribbon whose page lies deeper hangs out of the block at that height
 const pr=promise(t),g1=Math.max(pr,S5((t-7.2)/1)),g2=Math.max(pr,S5((t-12.6)/1.2)),g3=Math.max(pr,S5((t-18.2)/1.2)),deep=(pg,x)=>Math.min(T*(PAGES_N-pg)/PAGES_N+.012+x*TILT,topY(x,tL,hg)+.012+x*TILT);
 const rR=(x)=>topY(x,tR,hg)+.01+x*TILT,k1=S5((cur-366)/8),k3=S5((cur-296)/5);
 setRib(ribV,mix(-.2,.09,k1),mix(deep(375,.2),rR(.09),k1),g1);setRib(ribW,-.06,deep(302,.06),cur<304?g2:0);setRib(ribL,mix(-.13,.07,k3),mix(deep(301,.13),rR(.07),k3),cur<304?g3:0);
 const home=again(t);day(t*(1-home));for(const b of beads){const e=Math.max(pr,S5((t-b.at)/1.2));b.m.position.x=mix(b.home,b.rest,e);b.m.rotation.z=-(b.m.position.x-b.home)/.056;}
 const [p,l]=camAt(t),wd=wide(t);p.x+=.03*wd*Math.sin(t/2.1);lower(lowAt(t));cam.near=.05;cam.updateProjectionMatrix();cam.position.copy(p);cam.lookAt(l);cam.updateMatrixWorld();
return {cur,tR,tL};
}
/** The text block of every page that is to be seen in this frame, as points on the screen: the two open pages and each leaf in the air. */
const TX=[70/PW,1-70/PW],TZ=[78/PH,1-78/PH];
function quranText(){const pts=[],v=V(0,0,0);const face=(o,nx,k)=>{const a=o.geometry.attributes.position,u=o.geometry.attributes.uv;for(let i=0;i<=nx;i++){const x=u.getX(i);if(x<TX[0]||x>TX[1])continue;for(let j=0;j<=16;j++){const z=mix(TZ[0],TZ[1],j/16),b=nx+1+i;v.set(mix(a.getX(i),a.getX(b),z),mix(a.getY(i),a.getY(b),z),mix(a.getZ(i),a.getZ(b),z)).applyMatrix4(o.matrixWorld);if(v.clone().sub(cam.position).dot(cam.getWorldDirection(k))>0)pts.push(proj(v));}}};
 const k=V(0,0,0);face(Rt.top,NX,k);face(Lf.top,NX,k);for(const l of leaves)if(l.seen)face(l.face,20,k);return pts;}
let textNow=[],now=0;
const out=document.createElement('canvas');out.width=W;out.height=H;const c=out.getContext('2d');const {begin,font,plate,fade,line,captions}=letters(c,{text:()=>textNow});
function hud(r,t,s){begin();c.textBaseline='middle';c.textAlign='center';
 // the question, word by word, is the hook's caption
 const h=L[0].w;const he=h.at(-1)[2]+.22;if(r<he){const a=cl((he-r)/.25);c.globalAlpha=a;const rows=[h.slice(0,3),h.slice(3,5)];const sub=h.slice(5);c.font=font(112,700);const wd=Math.max(...rows.map(r=>c.measureText(r.map(q=>q[0]).join(' ')).width))+76;const more=r>sub[0][1]-.1;c.font=font(50);const ws=more?c.measureText(sub.map(q=>q[0]).join(' ')).width+70:0;plate(500,more?390:346,Math.max(wd,ws),more?372:284);rows.forEach((row,i)=>line(row,500,284+i*120,112,r,true));if(more)line(sub,500,522,50,r);c.globalAlpha=1;}
 else captions(L.slice(1),r,528);
 // the answer: what is counted, a counter that runs to it, and where it stands (the place only once the counter has landed)
 const card=(a,b,top,big,small,sign)=>{const al=fade(t,a,b);if(al<=0)return;c.globalAlpha=al;c.font=font(118,700);const w1=c.measureText(big).width;c.font=font(50,600);const w2=c.measureText(small).width,wd=Math.max(w1,w2,430)+120+(sign?150:0),dx=sign?-75:0;plate(500,332,wd,256);c.fillStyle='#9a6512';c.font=font(50,700);c.fillText(top,500+dx,244);c.fillStyle=GREEN;c.font=font(118,700);c.fillText(big,500+dx,334);c.fillStyle='#4d3f2c';c.font=font(50,600);c.fillText(small,500+dx,424);if(sign){c.fillStyle='#c2582a';c.font='150px AmiriQ';c.fillText(sign,500+wd/2-120,322);}c.globalAlpha=1;};
 const run=(a,id,n)=>K(n*(1-Math.pow(1-cl((t-a)/Math.max(.6,LAND[id]-a)),3)));
 card(5.0,8.3,'BY VERSES',`${N.byVerse[0].split(':')[1]} | ${N.byVerse[1].split(':')[1]}`,`Surah ${N.byVerse[0].split(':')[0]}: ${K(N.verses/2)} before, ${K(N.verses/2)} after`);
 card(9.9,13.6,'BY WORDS',run(9.9,'words',N.wordAt),t<LAND.words?`counting ${K(N.words)} words`:`word in ${N.byWord}, of ${K(N.words)}`);
 card(14.2,18.9,'BY LETTERS',run(14.2,'letters',N.letterAt),t<LAND.letters?`counting ${K(N.letters)} letters`:`letter in ${N.byLetter}, of ${K(N.letters)}`,t>15.6?LB.letter:null);
 const al=fade(t,19.15,23.45,.35);if(al>0){c.globalAlpha=al;plate(500,332,900,256);const r=[['Verses','Kufan count',`${N.byVerse[0]} | ${N.byVerse[1].split(':')[1]}`,'#1c7a55'],['Words','pieces with a letter',N.byWord,'#a86a0c'],['Letters','no vowel marks',N.byLetter,'#c2582a']];r.forEach(([a,b,d,col],i)=>{const y=240+i*64;c.textAlign='left';c.font=font(56,700);c.fillStyle=col;c.fillText(a,88,y);c.font=font(40,600);c.fillStyle='#4d3f2c';c.fillText(b,300,y+5);c.textAlign='right';c.font=font(56,700);c.fillStyle=col;c.fillText(d,912,y);});c.textAlign='center';c.font=font(38,600);c.fillStyle='#4d3f2c';c.fillText('opening basmalas not counted',500,430);c.globalAlpha=1;}
}
/** Draws frame `f` and returns the canvas; `sub` pictures are laid over each other for a soft motion blur. */
return {canvas:out,frame(f,sub=passes(back(f/FPS))){const t=f/FPS;let s;for(let k=0;k<sub;k++){s=pose(back(t+(sub>1?(k/sub-.5)*.5/FPS:0)));scene.updateMatrixWorld();R.render(scene,cam);c.globalAlpha=1/(k+1);c.drawImage(gl,0,0);}c.globalAlpha=1;now=back(t);textNow=quranText();hud(t,back(t),s);return out;},text:()=>textNow,marks:()=>{const t=now;return proj(t<9?Vp:t<13.6?Wp:Lp);},seconds:L.at(-1).w.at(-1)[2]+.5};}
