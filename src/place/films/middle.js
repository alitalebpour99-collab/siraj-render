// «The middle of the Quran»: one book is opened three times. Leaves fly to the half by verses, by words, by letters; a
// ribbon stays where the half was found; on the string in front of the book a bead slides to the same place in the whole.
// Every number and every page comes from the job (props.numbers, props.pageText), none is typed here.
import {THREE,V,cl,mix,S5,GREEN,GOLD,W,H,FPS,canvas,texOf,std,room,letters} from '../kit.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {PAGES,warp} from './middle.plan.js';

export function create(data){
const P=data.pageText,N=data.numbers,PG=data.marks,L=data.lines,back=warp(L);
const {R,gl,scene,cam,add,rnd,day,proj,lower,floorY}=room({seed:7});
const wood=texOf(canvas(1024,256,(x)=>{const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#6d4322');g.addColorStop(1,'#59341a');x.fillStyle=g;x.fillRect(0,0,1024,256);for(let i=0;i<150;i++){x.strokeStyle=`rgba(${rnd()>.4?'40,20,8':'160,105,60'},${.08+.16*rnd()})`;x.lineWidth=.6+2*rnd();const y=rnd()*256,a=4+10*rnd(),f=rnd()*6;x.beginPath();for(let k=0;k<=1024;k+=32)x.lineTo(k,y+a*Math.sin(k/190+f));x.stroke();}}));
const woodM=new THREE.MeshPhysicalMaterial({map:wood,roughness:.45,clearcoat:.35,clearcoatRoughness:.4});
const TILT=.13;
for(const s of [-1,1]){const g=new THREE.Group();g.rotation.z=s*TILT;scene.add(g);add(new RoundedBoxGeometry(1.24,.07,1.72,3,.03),woodM,s*.62,-.085,0,g);const leg=add(new RoundedBoxGeometry(.8,.06,1.5,3,.025),woodM,-s*.2,-.3,0);leg.rotation.z=s*.55;}
// ---- pages with the verified text
const PW=760,PH=1090,PAGES_N=PAGES,T=.34,w=1.0,D=1.44;
const AR=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const laid={};
function pageCanvas(p){ if(laid[p])return laid[p];
 const c=canvas(PW,PH,x=>{x.fillStyle='#fbf5e4';x.fillRect(0,0,PW,PH);const g=x.createLinearGradient(0,0,PW,0);const odd=p%2===1;g.addColorStop(odd?0:1,'rgba(120,85,40,.26)');g.addColorStop(odd?.12:.88,'rgba(120,85,40,0)');
  x.strokeStyle=GREEN;x.lineWidth=5;x.strokeRect(48,48,PW-96,PH-96);x.lineWidth=1.6;x.strokeRect(62,62,PW-124,PH-124);x.strokeStyle='#c08a2a';x.lineWidth=2.4;x.strokeRect(55,55,PW-110,PH-110);
  for(const [cx,cy] of [[55,55],[PW-55,55],[55,PH-55],[PW-55,PH-55]]){x.save();x.translate(cx,cy);x.fillStyle='#fbf5e4';x.fillRect(-20,-20,40,40);x.fillStyle=GREEN;for(const r of [0,Math.PI/4]){x.save();x.rotate(r);x.fillRect(-13,-13,26,26);x.restore();}x.fillStyle='#e0ac4f';x.beginPath();x.arc(0,0,7,0,7);x.fill();x.restore();}
  x.fillStyle=g;x.fillRect(0,0,PW,PH);});
 const x=c.getContext('2d');const toks=[];for(const [s,a,t] of P[p]){t.split(' ').forEach(z=>toks.push({t:z,v:s+':'+a}));toks.push({t:'\u06DD'+AR(a),v:s+':'+a,end:true});}
 x.direction='rtl';x.textAlign='right';x.textBaseline='alphabetic';const bw=PW-164;let fs=44,rows;
 for(;fs>18;fs-=.5){x.font=fs+'px AmiriQ';const sp=x.measureText(' ').width*.9;rows=[];let r=[],wd=0;for(const k of toks){k.w=x.measureText(k.t).width;if(wd+k.w+(r.length?sp:0)>bw){rows.push(r);r=[];wd=0;}wd+=k.w+(r.length?sp:0);r.push(k);}if(r.length)rows.push(r);if(rows.length<=15)break;}
 const lh=(PH-190)/15,boxes=[];x.fillStyle='#241d14';
 rows.forEach((r,i)=>{const sum=r.reduce((a,k)=>a+k.w,0),gap=i===rows.length-1&&sum<bw*.8?fs*.25:r.length>1?(bw-sum)/(r.length-1):0;let X=PW-82;const y=95+lh*(i+.72);for(const k of r){x.fillStyle=k.end?'#1f5c45':'#241d14';x.fillText(k.t,X,y);boxes.push({v:k.v,x0:X-k.w-gap/2,x1:X+gap/2,y:y-lh*.56,h:lh*.84,row:i});X-=k.w+gap;}});
 return laid[p]={c,t:texOf(c),boxes,fs};}
// highlight layer: one small canvas per side, redrawn each frame
const hl=[0,1].map(()=>{const c=canvas(PW/2,PH/2,()=>{});const t=texOf(c);return {c,t,m:new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,blending:THREE.MultiplyBlending,premultipliedAlpha:true,toneMapped:false,side:THREE.DoubleSide})};});
function paintHl(k,page,list){const c=hl[k].c,x=c.getContext('2d');x.globalCompositeOperation='source-over';x.fillStyle='#ffffff';x.fillRect(0,0,c.width,c.height);for(const [v,p,col] of list){if(p<=0)continue;const b=pageCanvas(page).boxes.filter(q=>q.v===v),tot=b.reduce((a,q)=>a+q.x1-q.x0,0);let left=tot*p;x.fillStyle=col;for(const q of b){const n=Math.min(left,q.x1-q.x0);if(n<=0)break;x.fillRect((q.x1-n)/2,q.y/2,n/2+.6,q.h/2);left-=n;}}hl[k].t.needsUpdate=true;}
// ---- blocks of pages
const NX=36,edge=texOf(canvas(256,256,x=>{x.fillStyle='#efe4c8';x.fillRect(0,0,256,256);for(let y=0;y<256;y+=2){x.fillStyle=`rgba(110,80,40,${.08+.3*rnd()})`;x.fillRect(0,y,256,1);}}));
const edgeM=new THREE.MeshStandardMaterial({map:edge,roughness:.95,side:THREE.DoubleSide});
const topY=(x,t,hg)=>hg+(t-hg)*(1-Math.exp(-x/.1))+.05*Math.sin(Math.PI*Math.min(1,Math.pow(x/w,.6)))*Math.min(1,x/.1)-.035*Math.exp(-x/.035);
function grid(nx,nz,flip){const g=new THREE.BufferGeometry();const p=new Float32Array((nx+1)*(nz+1)*3),uv=new Float32Array((nx+1)*(nz+1)*2),id=[];for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;flip?id.push(a,b,c,b,d,c):id.push(a,c,b,b,c,d);}g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(id);return g;}
function side(s){const g=new THREE.Group();g.rotation.z=s*TILT;scene.add(g);const mk=(m,nx,nz)=>{const o=new THREE.Mesh(grid(nx,nz,s<0),m);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;g.add(o);return o;};
 const pm=new THREE.MeshStandardMaterial({roughness:.88,side:THREE.DoubleSide});const top=mk(pm,NX,1),h=mk(hl[s>0?1:0].m,NX,1);h.castShadow=h.receiveShadow=false;h.renderOrder=2;const fr=mk(edgeM,NX,1),bk=mk(edgeM,NX,1),ou=mk(edgeM,1,1);
 return {g,pm,set(t,hg){const P1=(o,f)=>{const a=o.geometry.attributes.position,u=o.geometry.attributes.uv;f(a,u);a.needsUpdate=u.needsUpdate=true;o.geometry.computeVertexNormals();};
  const topf=(dy)=>(a,u)=>{for(let j=0;j<2;j++)for(let i=0;i<=NX;i++){const x=w*Math.pow(i/NX,1.5),k=j*(NX+1)+i;a.setXYZ(k,s*x,topY(x,t,hg)+dy,(j-.5)*D);u.setXY(k,s>0?x/w:1-x/w,1-j);}};P1(top,topf(0));P1(h,topf(.0022));
  for(const [o,z] of [[fr,D/2],[bk,-D/2]])P1(o,(a,u)=>{for(let j=0;j<2;j++)for(let i=0;i<=NX;i++){const x=w*Math.pow(i/NX,1.5),k=j*(NX+1)+i,y=j?-.03:topY(x,t,hg);a.setXYZ(k,s*x,y,z);u.setXY(k,x,(j?0:1)*(t/T)*2);}});
  P1(ou,(a,u)=>{for(let j=0;j<2;j++)for(let i=0;i<2;i++){const k=j*2+i;a.setXYZ(k,s*w,j?-.03:topY(w,t,hg),(i-.5)*D);u.setXY(k,i,(j?0:1)*(t/T)*2);}});}};}
const Rt=side(1),Lf=side(-1);
// cover: green leather with a gold line
const lea=new THREE.MeshPhysicalMaterial({color:GREEN,roughness:.5,clearcoat:.25,clearcoatRoughness:.5});for(const s of [-1,1]){add(new RoundedBoxGeometry(1.06,.035,1.52,3,.015),lea,s*.53,-.048,0,s>0?Rt.g:Lf.g);add(new THREE.BoxGeometry(1.062,.006,1.522),std('#c89435',{metalness:.8,roughness:.35}),s*.53,-.048,0,s>0?Rt.g:Lf.g);}
// ---- turning leaves
const LN=11,leaves=Array.from({length:LN},()=>{const g=grid(20,1),f=new THREE.MeshStandardMaterial({roughness:.88,side:THREE.FrontSide}),b=new THREE.MeshStandardMaterial({roughness:.88,side:THREE.BackSide});const A=new THREE.Mesh(g,f),B=new THREE.Mesh(g,b);for(const o of [A,B]){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;scene.add(o);}return {g,f,b,A,B};});
function leafPose(l,u,hg,dir){ // u 0..1 from the left to the right side when dir=1
 const e=S5(u),q=dir>0?1-e:e,th=TILT+(Math.PI-2*TILT)*q,bend=(dir>0?1:-1)*-.95*Math.sin(Math.PI*u);const a=l.g.attributes.position,uv=l.g.attributes.uv;let x=0,y=hg+.004;for(let i=0;i<=20;i++){const s=i/20;if(i){const ph=th+bend*(s-.35)*1.1;x+=Math.cos(ph)*w/20;y+=Math.sin(ph)*w/20;}for(let j=0;j<2;j++){const k=j*21+i;a.setXYZ(k,x,y,(j-.5)*D);uv.setXY(k,s,1-j);}}a.needsUpdate=uv.needsUpdate=true;l.g.computeVertexNormals();}
// uv: the up side when lying right uses u=s; lying left (seen from the other face) u=1-s, so the back texture is mirrored
const mirrored={};const mir=p=>mirrored[p]??=(()=>{const c=pageCanvas(p).c;const t=texOf(canvas(PW,PH,x=>{x.translate(PW,0);x.scale(-1,1);x.drawImage(c,0,0);}));return t;})();
// ---- the ribbons
const rib=c=>new THREE.MeshPhysicalMaterial({color:c,roughness:.42,sheen:1,sheenRoughness:.4,sheenColor:new THREE.Color('#fff2cf'),side:THREE.DoubleSide});
function ribbon(col){const o=new THREE.Mesh(grid(40,1),rib(col));o.castShadow=o.receiveShadow=true;o.frustumCulled=false;scene.add(o);return o;}
const ribV=ribbon('#1c7a55'),ribW=ribbon('#d08a1c');
function setRib(o,x0,y0,grow){const pts=[V(x0,y0,D/2-.5),V(x0,y0,D/2-.02),V(x0+.004,y0-.012,D/2+.03),V(x0+.02,y0-.13,D/2+.075),V(x0+.03,-.2,D/2+.1),V(x0+.05,-.395,D/2+.17),V(x0+.1,-.412,D/2+.42)];const c=new THREE.CatmullRomCurve3(pts,false,'centripetal');const a=o.geometry.attributes.position;for(let i=0;i<=40;i++){const p=c.getPoint(cl(i/40*grow));for(let j=0;j<2;j++)a.setXYZ(j*41+i,p.x+(j-.5)*.05,p.y,p.z);}a.needsUpdate=true;o.geometry.computeVertexNormals();o.visible=grow>.02;}
// ---- the string with one bead for each way of counting: its left end is the last page, its right end the first
const SX=.88,SZ=1.27,SY=floorY+.045;const cord=add(new THREE.CylinderGeometry(.009,.009,SX*2+.1,10),std('#7a4a22',{roughness:.6}),0,SY,SZ);cord.rotation.z=Math.PI/2;
for(const s of [-1,1])add(new THREE.SphereGeometry(.05,24,18),new THREE.MeshPhysicalMaterial({color:'#6d4322',roughness:.4,clearcoat:.4}),s*(SX+.06),SY+.004,SZ);
const mark=add(new THREE.CylinderGeometry(.034,.034,.012,24),std(GOLD,{metalness:.7,roughness:.35}),0,SY,SZ);mark.rotation.z=Math.PI/2;
const beadAt=p=>SX*(1-2*(p-.5)/PAGES);const beads=[['verses','#1c7a55',9.9],['words','#d08a1c',22.9],['letters','#c2582a',24.1]].map(([id,col,at],k)=>({id,at,rest:beadAt(PG[id])+(id==='words'?-.034:id==='letters'?.034:0),home:SX-.07-.115*k,m:add(new THREE.SphereGeometry(.056,32,24),new THREE.MeshPhysicalMaterial({color:col,roughness:.28,clearcoat:.8,clearcoatRoughness:.2}),0,SY+.006,SZ)}));
// ---- story: spread by time. pages 301|302 -> 375|376 -> 301|302
const F0=[-.75,2.35],F1=[3.75,6.05],F2=[10.15,12.25];
const KEYS=[ // time, position, look
 [0,V(.95,3.0,6.15),V(.0,.42,.0)],[3.35,V(-.8,1.75,5.9),V(0,.12,.0)],[5.45,V(.62,4.15,2.25),V(.46,.2,-.02)],[9.55,V(.85,1.7,5.9),V(0,.12,.0)],[11.75,V(-.62,4.15,2.2),V(-.46,.2,.0)],[16.5,V(.5,4.15,2.1),V(.44,.2,-.02)],[22.2,V(-.7,2.9,5.6),V(.0,.3,.1)]];
/** 1 in the wide shots, 0 over the page: there the book is larger and stands lower in the frame. */
const wide=t=>{let v=1;for(const [a,b] of [[5.45,9.55],[11.75,22.2]])v=Math.min(v,1-S5((t-a)/1.95)*(1-S5((t-b)/(b>20?2.6:1.95))));return v;};
function camAt(t){const p=KEYS[0][1].clone(),l=KEYS[0][2].clone();for(let k=1;k<KEYS.length;k++){const d=k===6?2.6:1.95,e=S5((t-KEYS[k][0])/d);p.addScaledVector(KEYS[k][1].clone().sub(KEYS[k-1][1]),e);l.addScaledVector(KEYS[k][2].clone().sub(KEYS[k-1][2]),e);}return [p,l];}
function flight(t,[a,b],from,to){const dir=to>from?1:-1,n=LN,dur=.95,gap=(b-a-dur)/(n-1);const done=cl((t-a)/(b-a));leaves.forEach((l,i)=>{const u=(t-(a+i*gap))/dur;const vis=u>0&&u<1;l.A.visible=l.B.visible=vis;if(!vis)return;return l;});return {dir,gap,dur,done};}
const K=n=>Math.round(n).toLocaleString('en-US');
const pageSet=[299,301,303,373,375],pick=i=>pageSet[i%5];
function pose(t){
 let cur=302,rightP=301,leftP=302,mode=null;
 const mv=(F,A,B)=>{const dir=B>A?1:-1,dur=.95,gap=(F[1]-F[0]-dur)/(LN-1);cur=mix(A,B,S5((t-F[0])/(F[1]-F[0])));mode={F,A,B,dir,dur,gap};};
 if(t<F0[1])mv(F0,102,302);else if(t<F1[0]){cur=302;}else if(t<F1[1])mv(F1,302,376);else if(t<F2[0]){cur=376;rightP=375;leftP=376;}else if(t<F2[1])mv(F2,376,302);
 leaves.forEach(l=>l.A.visible=l.B.visible=false);
 const tR=T*cur/PAGES_N+.01,tL=T*(1-cur/PAGES_N)+.01,hg=(tR+tL)/2-.03;Rt.set(tR,hg);Lf.set(tL,hg);
 if(mode){const {F,A,B,dir,dur,gap}=mode;const srcR=A-1,srcL=A,dstR=B-1,dstL=B;
  leaves.forEach((l,i)=>{const u=(t-(F[0]+i*gap))/dur;if(u<=0||u>=1)return;l.A.visible=l.B.visible=true;leafPose(l,u,hg,dir);
   const first=i===0,last=i===LN-1;const leftFace=dir>0?(first?srcL:pick(i)+1):(last?dstL:pick(i)+1),rightFace=dir>0?(last?dstR:pick(i+2)):(first?srcR:pick(i+2));
   l.f.map=pageCanvas(rightFace).t;l.b.map=mir(leftFace);l.f.needsUpdate=l.b.needsUpdate=true;});
  const lastLand=t>F[0]+(LN-1)*gap+dur-.02,begun=t>F[0];
  rightP=dir>0?(t>F[0]+dur?(lastLand?dstR:pick(3)):srcR):(begun?(t>F[0]+(LN-1)*gap?dstR:pick(2)):srcR);
  leftP=dir>0?(t>F[0]+(LN-1)*gap?dstL:pick(1)+1):(t>F[0]+dur?(lastLand?dstL:pick(3)+1):srcL);}
 Rt.pm.map=pageCanvas(rightP).t;Lf.pm.map=pageCanvas(leftP).t;Rt.pm.needsUpdate=Lf.pm.needsUpdate=true;
 const G='#bfe3cd',Y='#ffd98a',O='#ffc9a0';
 paintHl(1,rightP,rightP===375?[[N.byVerse[0],S5((t-6.55)/1.1),G],[N.byVerse[1],S5((t-8.75)/.9),Y]]:rightP===301?[[N.byLetter,S5((t-18.6)/1.2),O]]:[]);
 paintHl(0,leftP,leftP===302?[[N.byWord,S5((t-12.45)/1.5),Y]]:[]);
 // ribbons: laid when the place is found, and they stay in the book
 const y375=pg=>T*(1-375/PAGES_N)+.01;const g1=S5((t-7.6)/1.6),g2=S5((t-14.2)/1.6);
 const onLeft=cur<370;const yR=topY(.09,tR,hg)+.01+.09*TILT;const yIn=(T*(604-375)/604)*1.0+.012+.2*TILT;setRib(ribV,onLeft?-.2:mix(-.2,.09,S5((cur-366)/8)),onLeft?Math.min(yIn,topY(.2,tL,hg)-.004):yR,g1);setRib(ribW,-.06,topY(.06,tL,hg)+.012+.06*TILT,cur<304?g2:0);
 day(t);for(const b of beads){const e=S5((t-b.at)/1.5);b.m.position.x=mix(b.home,b.rest,e);b.m.rotation.z=-(b.m.position.x-b.home)/.056;}
 const [p,l]=camAt(t);let push=0;for(const [a,b] of [[7.2,9.55],[13.4,16.5],[18.3,22.2]])push+=cl((t-a)/(b-a))*(1-S5((t-b)/1.95))*.07;p.lerp(l,push);p.x+=.03*Math.sin(t/2.1);p.sub(l).multiplyScalar(mix(1,.93,wide(t))).add(l);lower(mix(40,170,wide(t)));cam.position.copy(p);cam.lookAt(l);cam.updateMatrixWorld();return {cur,tR,tL};
}
const out=document.createElement('canvas');out.width=W;out.height=H;const c=out.getContext('2d');const {begin,font,plate,fade,line,captions}=letters(c);
function hud(r,t,s){begin();c.textBaseline='middle';c.textAlign='center';
 // the question, word by word, is the hook's caption
 const h=L[0].w;const he=h.at(-1)[2]+.22;if(r<he){const a=cl((he-r)/.25);c.globalAlpha=a;const rows=[h.slice(0,4),h.slice(4,7)];const sub=h.slice(7);c.font=font(98,700);const wd=Math.max(...rows.map(r=>c.measureText(r.map(q=>q[0]).join(' ')).width))+76;plate(500,430,wd,sub.length&&r>sub[0][1]-.1?392:290);rows.forEach((r,i)=>line(r,500,362+i*112,98,r,true));if(r>sub[0][1]-.1)line(sub,500,572,62,r);c.globalAlpha=1;}
 else captions(L.slice(1),r);
 const card=(a,b,top,big,small)=>{const al=fade(t,a,b);if(al<=0)return;c.globalAlpha=al;c.font=font(92,700);const w1=c.measureText(big).width;c.font=font(44,500);const w2=c.measureText(small).width;plate(500,372,Math.max(w1,w2)+110,small?262:180);c.fillStyle='#9a6512';c.font=font(46,600);c.fillText(top,500,288);c.fillStyle=GREEN;c.font=font(92,700);c.fillText(big,500,368);c.fillStyle='#5a4a35';c.font=font(44,500);c.fillText(small,500,452);c.globalAlpha=1;};
 card(6.45,10.0,'BY VERSES',N.byVerse.join(' | '),`${K(N.verses/2)} before, ${K(N.verses/2)} after`);card(12.4,16.75,'BY WORDS',N.byWord,`word ${K(N.wordAt)} of ${K(N.words)}`);card(18.5,22.4,'BY LETTERS',N.byLetter,`letter ${K(N.letterAt)} of ${K(N.letters)}`);
 // page counts ride on the two stacks while the leaves turn
 for(const [a,b] of [[3.9,6.35],[10.3,12.3]]){const al=fade(t,a,b);if(al<=0)continue;for(const [sx,n,th] of [[1,Math.round(s.cur-1),s.tR],[-1,Math.round(604-s.cur+1),s.tL]]){let [x,y]=proj(V(sx*.62,th*.5+.62*TILT,D/2+.02));y+=132;c.globalAlpha=al;c.font=font(70,700);const pw=Math.max(190,c.measureText(n).width+70);x=Math.min(Math.max(x,60+pw/2),930-pw/2);y=Math.min(y,1310);plate(x,y,pw,134);c.fillStyle=GREEN;c.fillText(n,x,y-16);c.font=font(36,500);c.fillStyle='#5a4a35';c.fillText('pages',x,y+38);c.globalAlpha=1;}}
 const al=cl((t-23)/.4);if(al>0){c.globalAlpha=al;plate(500,392,850,330);c.textAlign='left';const r=[['Verses','Kufan count',`${N.byVerse[0]} | ${N.byVerse[1].split(':')[1]}`],['Words','pieces with a letter',N.byWord],['Letters','vowel marks not counted',N.byLetter]];r.forEach(([a,b,d],i)=>{const y=290+i*82;c.font=font(50,700);c.fillStyle=GREEN;c.fillText(a,112,y);c.font=font(38,500);c.fillStyle='#5a4a35';c.fillText(b,284,y+3);c.textAlign='right';c.font=font(46,700);c.fillStyle='#9a6512';c.fillText(d,890,y);c.textAlign='left';});c.textAlign='center';c.font=font(34,500);c.fillStyle='#5a4a35';c.fillText('basmalas not counted · siraj.ahura.cloud',500,520);c.globalAlpha=1;}
}
/** Draws frame `f` and returns the canvas; `sub` pictures are laid over each other for a soft motion blur. */
return {canvas:out,frame(f,sub=2){const t=f/FPS;let s;for(let k=0;k<sub;k++){s=pose(back(t+(sub>1?(k/sub-.5)*.5/FPS:0)));R.render(scene,cam);c.globalAlpha=1/(k+1);c.drawImage(gl,0,0);}c.globalAlpha=1;hud(t,back(t),s);return out;}};}
