import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const paint=new T.MeshPhongMaterial({vertexColors:true,shininess:32,specular:0x29232c})
const ink=0x18213e,steel=0x435676,gold=0xffad12,lemon=0xffdf49,ice=0x78faff,red=0xf03c26,cream=0xfff2c0
export function group(p,x=0,y=0,z=0){
 const a=new T.Group();p.add(a);a.position.set(x,y,z);return a
}
function put(p,g,c,x,y,z){
 const m=new T.Mesh(g,paint);m.position.set(x,y,z);m.userData.c=c;p.add(m);return m
}
export function box(p,c,x,y,z,w,h,d,r=0){
 return put(p,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,x,y,z)
}
export function oval(p,c,x,y,z,w,h,d,n=16){
 const m=put(p,new T.SphereGeometry(1,n,Math.max(5,n*.625|0)),c,x,y,z);m.scale.set(w,h,d);return m
}
export function drum(p,c,x,y,z,r,h,r2=r,n=16){
 return put(p,new T.CylinderGeometry(r,r2,h,n),c,x,y,z)
}
export function tire(p,c,x,y,z,r,t){
 return put(p,new T.TorusGeometry(r,t,7,28),c,x,y,z)
}
// Tapered sweeps for horns, claws and curved ribs.
function sweep(p,c,points){
 const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)))
 const n=points.length*4,frames=curve.computeFrenetFrames(n,false),v=[],ix=[]
 for(let i=0;i<=n;i++){
  const u=i/n*(points.length-1),j=Math.min(points.length-2,Math.floor(u))
  const r=T.MathUtils.lerp(points[j][3],points[j+1][3],u-j)
  const pos=curve.getPoint(i/n)
  for(let k=0;k<10;k++){
   const a=k*Math.PI/5
   const b=pos.clone().addScaledVector(frames.normals[i],Math.cos(a)*r).addScaledVector(frames.binormals[i],Math.sin(a)*r)
   v.push(...b.toArray())
   if(i){const h=i*10+k,l=i*10+(k+1)%10;ix.push(h-10,l-10,h,h,l-10,l)}
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals()
 return put(p,g,c,0,0,0)
}
// Flatten rigid parts into one draw call per joint.
export function fuse(p){
 const a=[]
 for(const m of [...p.children]){
  if(m.userData.c===undefined)continue
  m.updateMatrix()
  const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry
  g.applyMatrix4(m.matrix);g.deleteAttribute('uv')
  const c=new T.Color(m.userData.c),colors=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<colors.length;i+=3)c.toArray(colors,i)
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  a.push(g);p.remove(m)
 }
 const m=new T.Mesh(mergeGeometries(a),paint);p.add(m);return m
}
export function soldier(p,foe){
 const base=foe?0xe91738:0x0089ff,brim=foe?0xff482c:0x16d8ff,dark=foe?0x750930:0x1036ad
 const root=group(p),body=group(root,0,.32)
 oval(body,base,0,.03,0,.173,.19,.13,10)
 oval(body,base,0,.257,0,.231,.214,.203,12)
 box(body,ink,0,.246,.144,.39,.19,.16,.076)
 box(body,brim,0,.38,0,.08,.175,.401,.035)
 box(body,dark,0,.022,-.116,.21,.23,.11,.033)
 box(body,brim,0,.07,-.172,.119,.061,.016)
 const legs=[],arms=[]
 for(const k of [-1,1]){
  oval(body,foe?lemon:ice,k*.078,.25,.222,.029,.058,.02,8)
  drum(body,dark,k*.214,.243,0,.081,.052,.081,8).rotation.z=1.57
  if(foe)sweep(body,cream,[[k*.15,.35,0,.061],[k*.21,.413,0,.048],[k*.212,.52,0,.001]])
  const leg=group(root,k*.088,.245,0),arm=group(body,k*.168,.119,0)
  oval(arm,base,0,-.089,0,.064,.109,.067,8)
  oval(arm,dark,0,-.164,.016,.07,.075,.072,8)
  oval(leg,dark,0,-.079,0,.069,.118,.072,8)
  oval(leg,base,0,-.169,.027,.08,.078,.106,8)
  legs.push(leg);arms.push(arm);fuse(leg);fuse(arm)
 }
 fuse(body)
 return {root,pose(a){
  body.position.y=.32+Math.abs(Math.sin(a))*.045
  body.rotation.x=.19; body.rotation.y=.18*Math.sin(a)
  legs[0].rotation.x=arms[1].rotation.x=Math.sin(a)*.9
  legs[1].rotation.x=arms[0].rotation.x=-Math.sin(a)*.9
 }}
}
export function turret(p){
 const root=group(p),tube=group(root,0,.8,0)
 drum(root,ink,0,.16,0,.87,.32,1.02,24)
 drum(root,gold,0,.31,0,.91,.13)
 drum(root,0x046cf8,0,.46,0,.73,.26,.88)
 tire(root,ice,0,.575,0,.66,.051).rotation.x=1.57
 for(let i=0;i<14;i++){
  const a=i*Math.PI/7
  box(root,steel,Math.sin(a)*.919,.224,Math.cos(a)*.919,.23,.22,.16,.035).rotation.y=a
 }
 for(const k of [-1,1]){
  box(root,0x0051d8,k*.55,.74,.01,.36,.72,.99,.155)
  box(root,ice,k*.55,1.1,0,.119,.05,.59,.02)
  drum(root,gold,k*.74,.8,0,.192,.066).rotation.z=1.57
 }
 oval(tube,0x0399ff,0,.06,.24,.54,.56,.55)
 const pipe=(c,s,r,h)=>{drum(tube,c,0,.12,-s,r,h).rotation.x=1.57}
 pipe(ink,.64,.443,1.1);pipe(0x05a3ff,.4,.498,.67);pipe(gold,.77,.514,.131)
 pipe(steel,1.04,.532,.26);pipe(ice,1.18,.528,.061);pipe(ink,1.23,.426,.054)
 box(tube,cream,0,.62,.11,.136,.092,.62,.04)
 for(const k of [-1,1])box(tube,ice,k*.205,.31,.708,.26,.084,.075,.03).rotation.z=k*.21
 fuse(root);fuse(tube);return {root,tube}
}
export function colossus(p,bone){
 const root=group(p),body=group(root,0,2.79,0),head=group(body,0,bone?2.66:1.24,.64)
 const arms=[],legs=[]
 if(bone){
  oval(head,cream,0,.16,0,1.25,1.18,1.01)
  box(head,cream,0,-.41,.47,1.87,1.21,1.34,.43)
  box(head,0x3a1932,0,-1,.64,1.57,.56,.9,.22)
  box(head,0xf1bc7a,0,-1.26,.64,1.74,.36,1.14,.15)
  for(let i=-3;i<=3;i++){
   box(head,cream,i*.218,-.931,1.114,.188,.32,.225,.07)
   box(head,cream,i*.218,-1.152,1.13,.185,.194,.22,.029)
  }
  oval(head,ink,0,-.47,1.109,.16,.23,.077)
  oval(body,0x771334,0,.21,0,2,2.04,1.43)
  oval(body,red,0,.27,.3,1.84,1.9,1.43)
  oval(body,gold,0,.29,.73,1.63,1.7,1.1)
  sweep(body,cream,[[0,2,.34,.29],[0,1.4,1.6,.24],[0,.35,1.95,.18],[0,-1.34,1.56,.12]])
 }else{
  oval(body,ink,0,-.16,0,1.63,1.49,1.23)
  box(body,gold,0,.17,0,3.75,2.27,2.4,.62)
  box(body,0xe55315,0,-.7,0,3.08,.64,2.48,.32)
  for(let i=0;i<3;i++)box(body,steel,0,-.99-i*.21,.51,1.77-i*.17,.17,1.27,.07)
  box(head,ink,0,0,.12,2.15,1.54,1.87,.46)
  box(head,gold,0,.55,.08,2.27,.8,1.99,.31)
  box(head,red,0,.88,.02,.38,.37,1.78,.11)
  box(head,steel,0,-.56,.9,1.27,.7,.87,.21)
  box(head,ink,0,-.55,1.319,.93,.27,.11,.055)
  tire(head,gold,0,-.825,1.37,.315,.071)
 }
 for(const k of [-1,1]){
  const arm=group(body,k*2.04,.61,0),leg=group(root,k*.99,1.52,0)
  arms.push(arm);legs.push(leg)
  if(bone){
   oval(head,0x392034,k*.544,.053,.916,.484,.476,.24)
   oval(head,0xff5920,k*.536,.01,1.107,.23,.236,.084)
   oval(head,lemon,k*.543,.012,1.18,.112,.145,.041)
   box(head,cream,k*.59,.475,1.023,1.11,.253,.294,.116).rotation.z=k*.36
   for(let i=0;i<5;i++){
    const y=1.68-i*.62,r=2.49-Math.abs(i-2)*.216
    sweep(body,cream,[[k*.12,y,1.69,.145],[k*(r*.56),y-.34,1.67,.154],[k*r,y-.16,.62,.18],[k*(r*.89),y+.25,-.68,.174],[0,y+.21,-1.09,.125]])
   }
   sweep(arm,cream,[[0,0,0,.41],[k*.55,-1.2,0,.18],[k*.79,-2.36,.7,.38],[k*.56,-2.68,1.52,.28]])
   for(let j=0;j<4;j++)sweep(arm,cream,[[k*(.36+j*.19),-2.69,1.53,.135],[k*(.28+j*.21),-2.86,1.98,.123],[k*(.21+j*.2),-3.28,2.17,.05]])
  }else{
   box(head,0xff4322,k*.491,.008,1.061,.736,.236,.09,.04).rotation.z=k*.255
   box(head,0xfffc7c,k*.48,.022,1.115,.558,.09,.055).rotation.z=k*.255
   box(body,lemon,k*1.17,.544,1.189,1.58,.297,.13,.064).rotation.z=k*.32
   drum(body,steel,k*1.37,1.35,-.65,.405,1.85)
   drum(body,red,k*1.37,2.29,-.65,.408,.14)
   drum(body,ink,k*1.37,2.371,-.65,.269,.033)
   oval(arm,ink,0,-.79,0,.67,1.36,.72)
   box(arm,gold,k*.13,0,0,1.85,1.56,2.04,.46)
   box(arm,lemon,k*.13,.63,0,1.51,.37,1.79,.158)
   for(let j=-1;j<=1;j++)box(arm,ink,k*.13+j*.32,-.1,1.023,.155,.481,.066,.028).rotation.z=-.31
   drum(arm,red,k*.37,-1.55,.44,1.041,1.09,1.112,12)
   drum(arm,gold,k*.37,-1.945,.44,1.13,.16,1.13,12)
   box(arm,ink,k*.37,-2.49,.54,1.81,1.31,1.71,.37)
   for(let i=-1;i<=1;i++)box(arm,steel,k*.37+i*.515,-2.54,1.257,.47,.89,.42,.138)
   box(arm,steel,-k*.465,-2.286,.727,.56,.86,.74,.18)
   box(leg,ink,0,-.65,0,1.23,1.76,1.43,.26)
   box(leg,gold,0,-.94,.22,1.43,.83,1.75,.215)
   box(leg,steel,0,-1.29,.43,1.46,.45,1.687,.126)
   fuse(leg)
  }
  sweep(head,bone?0xd87548:cream,[[k*.86,.44,0,.391],[k*1.46,.55,.13,.295],[k*1.82,1.041,.27,.17],[k*1.9,1.59,.22,.003]])
  fuse(arm)
 }
 fuse(body);fuse(head)
 const material=paint.clone()
 root.traverse(m=>{if(m.isMesh)m.material=material})
 return {root,body,head,arms,legs,material}
}
