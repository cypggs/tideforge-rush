import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Shade the rigid meshes per vertex. The two fixed world-space lights match
// the sky and deck colours; animated joints keep their own normal matrices.
const paint = new T.ShaderMaterial({
  vertexColors: true,
  uniforms: { flash: { value: new T.Color(0) } },
  vertexShader: `
 uniform vec3 flash;
 varying vec3 rgb;
 void main(){
   vec3 n=normalize(normalMatrix*normal);
   vec3 key=mat3(viewMatrix)*normalize(vec3(-6.,10.,4.));
   vec3 sky=mat3(viewMatrix)*vec3(0.,1.,0.);
   vec3 rim=mat3(viewMatrix)*normalize(vec3(2.,3.,-6.));
   vec3 ambient=mix(vec3(.10,.12,.25),vec3(.47,.46,.53),dot(n,sky)*.5+.5);
   vec3 diffuse=ambient+vec3(.84,.76,.59)*max(0.,dot(n,key))+vec3(.4,.37,.32)*max(0.,dot(n,rim));
   vec4 v=modelViewMatrix*vec4(position,1.);
   float spec=max(0.,dot(n,normalize(key-normalize(v.xyz))));
   float s2=spec*spec;float s6=s2*s2*s2;float gloss=s6*s6*s6*s6*.12;
   rgb=color*diffuse+vec3(gloss)+flash;
   gl_Position=projectionMatrix*v;
 }`,
  fragmentShader: `
 varying vec3 rgb;
 void main(){
   gl_FragColor=vec4(sqrt(rgb),1.);
 }`,
})
const ink = 0x18213e,
  steel = 0x435676,
  gold = 0xffad12,
  lemon = 0xffdf49,
  ice = 0x78faff,
  red = 0xf03c26,
  cream = 0xfff2c0
export function group(p, x = 0, y = 0, z = 0) {
  const a = new T.Group()
  p.add(a)
  a.position.set(x, y, z)
  return a
}
function put(p, g, c, x, y, z) {
  const m = new T.Mesh(g, paint)
  m.position.set(x, y, z)
  m.userData.c = c
  p.add(m)
  return m
}
export function box(p, c, x, y, z, w, h, d, r = 0) {
  return put(p, r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), c, x, y, z)
}
export function oval(p, c, x, y, z, w, h, d, n = 12) {
  const m = put(p, new T.SphereGeometry(1, n, Math.max(3, (n * 0.625) | 0)), c, x, y, z)
  m.scale.set(w, h, d)
  return m
}
export function drum(p, c, x, y, z, r, h, r2 = r, n = 12) {
  return put(p, new T.CylinderGeometry(r, r2, h, n), c, x, y, z)
}
export function tire(p, c, x, y, z, r, t) {
  return put(p, new T.TorusGeometry(r, t, 6, 20), c, x, y, z)
}
// Tapered sweeps for horns, claws and curved ribs.
function sweep(p, c, points) {
  const curve = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)))
  const n = points.length * 3,
    frames = curve.computeFrenetFrames(n, false),
    v = [],
    ix = []
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * (points.length - 1),
      j = Math.min(points.length - 2, Math.floor(u))
    const r = T.MathUtils.lerp(points[j][3], points[j + 1][3], u - j)
    const pos = curve.getPoint(i / n)
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4
      const b = pos
        .clone()
        .addScaledVector(frames.normals[i], Math.cos(a) * r)
        .addScaledVector(frames.binormals[i], Math.sin(a) * r)
      v.push(...b.toArray())
      if (i) {
        const h = i * 8 + k,
          l = i * 8 + ((k + 1) % 8)
        ix.push(h - 8, l - 8, h, h, l - 8, l)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setIndex(ix)
  g.computeVertexNormals()
  return put(p, g, c, 0, 0, 0)
}
// Flatten rigid parts into one draw call per joint.
export function fuse(p) {
  const a = []
  for (const m of [...p.children]) {
    if (m.userData.c === undefined) continue
    m.updateMatrix()
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry
    g.applyMatrix4(m.matrix)
    g.deleteAttribute('uv')
    const c = new T.Color(m.userData.c),
      colors = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    a.push(g)
    p.remove(m)
  }
  const m = new T.Mesh(mergeVertices(mergeGeometries(a)), paint)
  p.add(m)
  return m
}
export function soldier(p, foe) {
  const base = foe ? 0xfd1630 : 0x047fff,
    brim = foe ? 0xff5a24 : 0x12dfff,
    dark = foe ? 0x810624 : 0x082688
  const root = group(p),
    body = group(root),
    legs = [],
    arms = [],
    shins = []
  // A broad helmet, a tucked waist and bright gauntlets give each pose a
  // different silhouette, even in the smallest mip levels.
  box(body, base, 0, 0.04, 0, 0.39, 0.34, 0.27, 0.105)
  box(body, dark, 0, -0.081, 0, 0.33, 0.092, 0.268, 0.04)
  box(body, base, 0, 0.329, 0, 0.466, 0.398, 0.417, 0.157)
  box(body, dark, 0, 0.19, 0, 0.45, 0.094, 0.42, 0.046)
  if (foe) {
    box(body, 0x3f0422, 0, 0.265, 0.16, 0.425, 0.185, 0.144, 0.063)
    box(body, brim, 0, 0.39, 0.151, 0.48, 0.092, 0.196, 0.041)
  } else {
    box(body, brim, 0, 0.427, 0, 0.093, 0.211, 0.438, 0.046)
    box(body, dark, 0, 0.033, -0.15, 0.235, 0.247, 0.108, 0.047)
    box(body, ice, 0, 0.058, -0.209, 0.152, 0.072, 0.03)
  }
  for (const k of [-1, 1]) {
    if (foe) {
      box(body, lemon, k * 0.105, 0.27, 0.233, 0.126, 0.068, 0.032, 0.013).rotation.z = k * 0.28
      drum(body, 0xffbf59, k * 0.195, 0.467, 0, 0.008, 0.202, 0.073, 7).rotation.z = -k * 0.54
    }
    const leg = group(root, k * 0.11, 0.308),
      shin = group(leg, 0, -0.14, 0)
    const arm = group(body, k * 0.243, 0.126, 0)
    box(leg, dark, 0, -0.083, 0, 0.158, 0.24, 0.165, 0.069)
    box(shin, base, 0, -0.078, 0, 0.17, 0.192, 0.167, 0.063)
    box(shin, dark, 0, -0.122, 0.038, 0.19, 0.117, 0.254, 0.053)
    oval(arm, base, 0, -0.078, 0, 0.101, 0.175, 0.118, 9)
    box(arm, dark, 0, -0.203, 0.04, 0.204, 0.113, 0.186, 0.047)
    box(arm, brim, 0, -0.24, 0.148, 0.215, 0.214, 0.213, 0.078)
    legs.push(leg)
    shins.push(shin)
    arms.push(arm)
    fuse(leg)
    fuse(shin)
    fuse(arm)
  }
  fuse(body)
  return {
    root,
    pose(a) {
      const stride = Math.sin(a)
      body.position.y = 0.392 + 0.067 * stride * stride
      body.rotation.set(0.15, 0.32 * stride, 0.097 * stride)
      legs.forEach((leg, i) => {
        const k = i ? 1 : -1
        leg.rotation.x = k * stride * 0.99 - 0.43
        shins[i].rotation.x = 0.61 + 0.48 * Math.cos(a) * k
        arms[i].rotation.set(-k * stride * 1.21, 0, k * (0.39 + 0.17 * stride))
      })
    },
  }
}
export function turret(p) {
  const root = group(p),
    tube = group(root, 0, 0.8, 0)
  drum(root, ink, 0, 0.16, 0, 0.87, 0.32, 1.02, 24)
  drum(root, gold, 0, 0.31, 0, 0.91, 0.13)
  drum(root, 0x046cf8, 0, 0.46, 0, 0.73, 0.26, 0.88)
  tire(root, ice, 0, 0.575, 0, 0.66, 0.051).rotation.x = 1.57
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 7
    box(root, steel, Math.sin(a) * 0.919, 0.224, Math.cos(a) * 0.919, 0.23, 0.22, 0.16, 0).rotation.y = a
  }
  for (const k of [-1, 1]) {
    box(root, 0x0051d8, k * 0.55, 0.74, 0.01, 0.36, 0.72, 0.99, 0.155)
    box(root, ice, k * 0.55, 1.1, 0, 0.119, 0.05, 0.59, 0.02)
    drum(root, gold, k * 0.74, 0.8, 0, 0.192, 0.066).rotation.z = 1.57
  }
  oval(tube, 0x0399ff, 0, 0.06, 0.24, 0.54, 0.56, 0.55)
  const pipe = (c, s, r, h) => {
    drum(tube, c, 0, 0.12, -s, r, h).rotation.x = 1.57
  }
  pipe(ink, 0.64, 0.443, 1.1)
  pipe(0x05a3ff, 0.4, 0.498, 0.67)
  pipe(gold, 0.77, 0.514, 0.131)
  pipe(steel, 1.04, 0.532, 0.26)
  pipe(ice, 1.18, 0.528, 0.061)
  pipe(ink, 1.23, 0.426, 0.054)
  box(tube, cream, 0, 0.62, 0.11, 0.136, 0.092, 0.62, 0.04)
  for (const k of [-1, 1])
    box(tube, ice, k * 0.205, 0.31, 0.708, 0.26, 0.084, 0.075, 0.03).rotation.z = k * 0.21
  fuse(root)
  fuse(tube)
  return { root, tube }
}
export function colossus(p, bone) {
  const root = group(p),
    body = group(root, 0, 2.79, 0),
    head = group(body, 0, bone ? 2.66 : 1.24, 0.64)
  const arms = [],
    legs = []
  if (bone) {
    oval(head, cream, 0, 0.16, 0, 1.25, 1.18, 1.01)
    box(head, cream, 0, -0.41, 0.47, 1.87, 1.21, 1.34, 0.43)
    box(head, 0x3a1932, 0, -1, 0.64, 1.57, 0.56, 0.9, 0.22)
    box(head, 0xf1bc7a, 0, -1.26, 0.64, 1.74, 0.36, 1.14, 0.15)
    for (let i = -3; i <= 3; i++) {
      box(head, cream, i * 0.218, -0.931, 1.114, 0.188, 0.32, 0.225, 0.07)
      box(head, cream, i * 0.218, -1.152, 1.13, 0.185, 0.194, 0.22, 0.029)
    }
    oval(head, ink, 0, -0.47, 1.109, 0.16, 0.23, 0.077)
    oval(body, 0x771334, 0, 0.21, 0, 2, 2.04, 1.43)
    oval(body, red, 0, 0.27, 0.3, 1.84, 1.9, 1.43)
    oval(body, gold, 0, 0.29, 0.73, 1.63, 1.7, 1.1)
    sweep(body, cream, [
      [0, 2, 0.34, 0.29],
      [0, 1.4, 1.6, 0.24],
      [0, 0.35, 1.95, 0.18],
      [0, -1.34, 1.56, 0.12],
    ])
  } else {
    oval(body, ink, 0, -0.16, 0, 1.63, 1.49, 1.23)
    box(body, gold, 0, 0.17, 0, 3.75, 2.27, 2.4, 0.62)
    box(body, 0xe55315, 0, -0.7, 0, 3.08, 0.64, 2.48, 0.32)
    for (let i = 0; i < 3; i++)
      box(body, steel, 0, -0.99 - i * 0.21, 0.51, 1.77 - i * 0.17, 0.17, 1.27, 0.07)
    box(head, ink, 0, 0, 0.12, 2.15, 1.54, 1.87, 0.46)
    box(head, gold, 0, 0.55, 0.08, 2.27, 0.8, 1.99, 0.31)
    box(head, red, 0, 0.88, 0.02, 0.38, 0.37, 1.78, 0.11)
    box(head, steel, 0, -0.56, 0.9, 1.27, 0.7, 0.87, 0.21)
    box(head, ink, 0, -0.55, 1.319, 0.93, 0.27, 0.11, 0.055)
    tire(head, gold, 0, -0.825, 1.37, 0.315, 0.071)
  }
  for (const k of [-1, 1]) {
    const arm = group(body, k * 2.04, 0.61, 0),
      leg = group(root, k * 0.99, 1.52, 0)
    arms.push(arm)
    legs.push(leg)
    if (bone) {
      oval(head, 0x392034, k * 0.544, 0.053, 0.916, 0.484, 0.476, 0.24)
      oval(head, 0xff5920, k * 0.536, 0.01, 1.107, 0.23, 0.236, 0.084)
      oval(head, lemon, k * 0.543, 0.012, 1.18, 0.112, 0.145, 0.041)
      box(head, cream, k * 0.59, 0.475, 1.023, 1.11, 0.253, 0.294, 0.116).rotation.z = k * 0.36
      for (let i = 0; i < 5; i++) {
        const y = 1.68 - i * 0.62,
          r = 2.49 - Math.abs(i - 2) * 0.216
        sweep(body, cream, [
          [k * 0.12, y, 1.69, 0.145],
          [k * (r * 0.56), y - 0.34, 1.67, 0.154],
          [k * r, y - 0.16, 0.62, 0.18],
          [k * (r * 0.89), y + 0.25, -0.68, 0.174],
          [0, y + 0.21, -1.09, 0.125],
        ])
      }
      sweep(arm, cream, [
        [0, 0, 0, 0.41],
        [k * 0.55, -1.2, 0, 0.18],
        [k * 0.79, -2.36, 0.7, 0.38],
        [k * 0.56, -2.68, 1.52, 0.28],
      ])
      for (let j = 0; j < 4; j++)
        sweep(arm, cream, [
          [k * (0.36 + j * 0.19), -2.69, 1.53, 0.135],
          [k * (0.28 + j * 0.21), -2.86, 1.98, 0.123],
          [k * (0.21 + j * 0.2), -3.28, 2.17, 0.05],
        ])
    } else {
      box(head, 0xff4322, k * 0.491, 0.008, 1.061, 0.736, 0.236, 0.09, 0.04).rotation.z = k * 0.255
      box(head, 0xfffc7c, k * 0.48, 0.022, 1.115, 0.558, 0.09, 0.055).rotation.z = k * 0.255
      box(body, lemon, k * 1.17, 0.544, 1.189, 1.58, 0.297, 0.13, 0.064).rotation.z = k * 0.32
      drum(body, steel, k * 1.37, 1.35, -0.65, 0.405, 1.85)
      drum(body, red, k * 1.37, 2.29, -0.65, 0.408, 0.14)
      drum(body, ink, k * 1.37, 2.371, -0.65, 0.269, 0.033)
      oval(arm, ink, 0, -0.79, 0, 0.67, 1.36, 0.72)
      box(arm, gold, k * 0.13, 0, 0, 1.85, 1.56, 2.04, 0.46)
      box(arm, lemon, k * 0.13, 0.63, 0, 1.51, 0.37, 1.79, 0.158)
      for (let j = -1; j <= 1; j++)
        box(arm, ink, k * 0.13 + j * 0.32, -0.1, 1.023, 0.155, 0.481, 0.066, 0.028).rotation.z = -0.31
      drum(arm, red, k * 0.37, -1.55, 0.44, 1.041, 1.09, 1.112, 12)
      drum(arm, gold, k * 0.37, -1.945, 0.44, 1.13, 0.16, 1.13, 12)
      box(arm, ink, k * 0.37, -2.49, 0.54, 1.81, 1.31, 1.71, 0.37)
      for (let i = -1; i <= 1; i++)
        box(arm, steel, k * 0.37 + i * 0.515, -2.54, 1.257, 0.47, 0.89, 0.42, 0.138)
      box(arm, steel, -k * 0.465, -2.286, 0.727, 0.56, 0.86, 0.74, 0.18)
      box(leg, ink, 0, -0.65, 0, 1.23, 1.76, 1.43, 0.26)
      box(leg, gold, 0, -0.94, 0.22, 1.43, 0.83, 1.75, 0.215)
      box(leg, steel, 0, -1.29, 0.43, 1.46, 0.45, 1.687, 0.126)
      fuse(leg)
    }
    sweep(head, bone ? 0xd87548 : cream, [
      [k * 0.86, 0.44, 0, 0.391],
      [k * 1.46, 0.55, 0.13, 0.295],
      [k * 1.82, 1.041, 0.27, 0.17],
      [k * 1.9, 1.59, 0.22, 0.003],
    ])
    fuse(arm)
  }
  fuse(body)
  fuse(head)
  const material = paint.clone()
  material.emissive = material.uniforms.flash.value
  root.traverse((m) => {
    if (m.isMesh) m.material = material
  })
  return { root, body, head, arms, legs, material }
}
