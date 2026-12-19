import * as T from 'three'
import { box, group, fuse, drum, oval, tire, soldier } from './models.js'
export function lights(p) {
  p.add(new T.HemisphereLight(0xfffaff, 0x8187c1, 1.43))
  const sun = new T.DirectionalLight(0xfff2d9, 2.48)
  sun.position.set(-6, 10, 4)
  p.add(sun)
  const rim = new T.DirectionalLight(0xfff4db, 1.16)
  rim.position.set(2, 3, -6)
  p.add(rim)
}
export function texture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 2
  return t
}
export function sheet(p, t, w, h, x, y, z, flat = false, opacity = 1) {
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity }),
  )
  m.position.set(x, y, z)
  if (flat) m.rotation.x = -Math.PI / 2
  p.add(m)
  return m
}
export function radial(color) {
  return texture(128, 128, (c) => {
    const f = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    f.addColorStop(0, color)
    f.addColorStop(0.58, color + '8c')
    f.addColorStop(1, color + '00')
    c.fillStyle = f
    c.fillRect(0, 0, 128, 128)
  })
}
function road(bone, night) {
  return texture(768, 768, (c, w, h) => {
    c.fillStyle = bone ? '#bb8063' : night ? '#4c5280' : '#7283a0'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 4; i++) {
      const v = i * 192
      c.fillStyle = '#0e1d352f'
      c.fillRect(0, v, w, 3)
      c.fillRect(384 * (i % 2) + 191, v, 3, 192)
      c.fillStyle = '#f8fdff31'
      c.fillRect(0, v + 3, w, 2)
      for (const x of [22, 746]) {
        c.fillStyle = '#15224c54'
        c.beginPath()
        c.arc(x, v + 18, 6, 0, 7)
        c.fill()
        c.fillStyle = '#ffffff55'
        c.fillRect(x - 3, v + 18, 6, 2)
      }
    }
    for (let i = 0; i < 17500; i++) {
      c.fillStyle = Math.random() > 0.5 ? '#ffffff0a' : '#120f3508'
      c.fillRect(Math.random() * 768, Math.random() * 768, 4, 3)
    }
    const g = c.createLinearGradient(0, 0, w, 0)
    for (const [x, s] of [
      [0, '#090d2890'],
      [0.11, '#12183e00'],
      [0.47, '#fafbff15'],
      [0.9, '#12183e00'],
      [1, '#090d2890'],
    ])
      g.addColorStop(x, s)
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    for (const x of [254, 514])
      for (let i = 0; i < 12; i++) {
        c.fillStyle = '#ecf8ff76'
        c.fillRect(x, i * 64 + 8, 5, 35)
      }
  })
}
export function arena(scene, { bone, move }) {
  const p = group(scene)
  scene.background = new T.Color(bone ? 0xffd086 : move ? 0x6941b3 : 0x74e4ef)
  scene.fog = new T.FogExp2(bone ? 0xffbd69 : move ? 0x7238b2 : 0xffa899, bone ? 0.016 : 0.009)
  const deck = road(bone, move)
  deck.wrapT = T.RepeatWrapping
  deck.repeat.y = 2
  const ground = sheet(scene, deck, 11, 22, 0, 0, -3, true)
  ground.material.transparent = false
  ground.material.depthWrite = true
  if (bone) {
    box(p, 0xdf9254, 0, -0.64, -37, 60, 1.18, 46)
    for (let j = 0; j < 46; j++) {
      const x = (Math.random() - 0.5) * 41,
        z = -23 - Math.random() * 19,
        r = 1 + Math.random() * 4
      drum(p, 0xbd5129, x, 0, z, r * 0.18, r * 3, r * 1.5, 7)
      drum(p, 0xfba747, x, r * 1.31, z, r * 0.16, r * 0.48, r * 0.39, 7)
      drum(p, 0xe97b38, x, r * 0.64, z, r * 0.52, r * 0.24, r * 0.63, 7)
    }
  } else box(p, move ? 0x555c8d : 0x7a849b, 0, -0.45, -37, 60, 0.9, 46)
  box(p, 0x293155, 0, -1.2, -3, 11.5, 2.35, 22)
  const sea = texture(512, 512, (c, w, h) => {
    c.fillStyle = bone ? '#e79b56' : move ? '#342579' : '#04a6c7'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 155; i++) {
      c.fillStyle = i % 4 ? '#ffffff1c' : '#efffff66'
      c.beginPath()
      c.ellipse(
        Math.random() * 512,
        Math.random() * 512,
        3 + Math.random() * 17,
        1 + Math.random() * 2,
        -0.14,
        0,
        7,
      )
      c.fill()
    }
  })
  sea.wrapS = sea.wrapT = T.RepeatWrapping
  sea.repeat.set(9, 9)
  const water = sheet(scene, sea, 138, 138, 0, -3.5, 0, true)
  water.material.transparent = false
  water.material.depthWrite = true
  for (const k of [-1, 1]) {
    box(p, 0x344463, k * 5.62, 0.135, -3, 0.377, 0.44, 22)
    box(p, bone ? 0xd45629 : 0x3de2fa, k * 5.63, 0.361, -3, 0.233, 0.04, 22)
    for (let i = -4; i <= 7; i++) {
      const z = -i * 2
      box(p, 0x213252, k * 5.67, 0.28, z, 0.59, 0.68, 0.67, 0.085)
      box(p, 0xffb619, k * 5.67, 0.62, z, 0.511, 0.11, 0.548, 0.052)
      box(p, 0xfffcc6, k * 5.67, 0.7, z, 0.289, 0.072, 0.331)
      if (i % 2 === 0) {
        drum(p, 0x293654, k * 5.64, -1.77, z, 0.78, 3.4, 0.87, 8)
        drum(p, 0xdd7731, k * 5.64, -0.37, z, 0.79, 0.32, 0.79, 8)
      }
    }
    for (let i = 0; i < 22; i++) {
      const x = k * (8 + Math.random() * 7),
        z = 8 - Math.random() * 29,
        r = 0.48 + Math.random() * 2
      drum(p, bone ? 0xb25332 : 0x38537e, x, -3, z, r * 0.64, r * (bone ? 3 : 1.34), r, 6)
      drum(
        p,
        bone ? 0xf4ae69 : move ? 0xbb79e9 : 0x53d59c,
        x,
        -3 + r * (bone ? 1.5 : 0.67),
        z,
        r * 0.57,
        0.22,
        r * 0.68,
        6,
      )
      if (!bone) drum(p, 0xbfffff, x, -3.48, z, r * 1.15, 0.04, r, 8)
    }
    for (let i = -4; i < 8; i++) {
      const x = k * 5.26
      box(p, 0xffca47, x, 0.022, -i * 1.9, 0.08, 0.025, 1.7)
    }
  }
  for (let i = -7; i <= 7; i++)
    box(p, 0xffce31, i * 0.72, 0.029, 1.14, 0.49, 0.027, 0.22).rotation.y = -0.29
  fuse(p)
  const cracks = sheet(
    scene,
    texture(1024, 1024, (c) => {
      c.shadowBlur = 18
      c.shadowColor = '#ff4800'
      for (let i = 0; i < 11; i++) {
        c.beginPath()
        let x = Math.random() * 1024,
          y = i * 100
        c.moveTo(x, y)
        for (let j = 0; j < 13; j++) {
          x += (Math.random() - 0.5) * 290
          y += 22 + Math.random() * 51
          c.lineTo(x, y)
        }
        for (const [w, s] of [
          [27, '#79211259'],
          [21, '#3d0e29'],
          [13, '#ff3600'],
          [6, '#ffb525'],
          [2, '#fffd89'],
        ]) {
          c.lineWidth = w
          c.strokeStyle = s
          c.stroke()
        }
      }
    }),
    11,
    12,
    0,
    0.038,
    -10,
    true,
  )
  return { sea, cracks }
}
export function portal(scene, g) {
  const root = group(scene, g.x, 0, -g.s)
  const big = g.n > 10,
    w = g.w,
    h = big ? 1.92 : 1.47
  const colors = big
    ? ['#fff388', '#ffac00', '#ed4900']
    : g.mul
      ? ['#fdb4ff', '#c83cff', '#5b0ad6']
      : ['#aaffff', '#06bcff', '#0052e7']
  for (const k of [-1, 1]) {
    box(root, 0x292848, (k * w) / 2, 0.14, 0, 0.32, 0.28, 0.53, 0.067)
    box(root, colors[2], (k * w) / 2, h / 2, 0, 0.177, h + 0.19, 0.22, 0.054)
    box(root, colors[0], (k * w) / 2, h / 2, 0.118, 0.079, h * 0.92, 0.05)
    box(root, 0xfff6cb, (k * w) / 2, h + 0.069, 0, 0.173, 0.105, 0.22, 0.038)
  }
  box(root, colors[1], 0, 0.066, 0, w, 0.129, 0.21)
  box(root, colors[0], 0, h, -0.27, w, 0.058, 0.068)
  fuse(root)
  const t = texture(512, 160, (c, W, H) => {
    const grd = c.createLinearGradient(0, 0, 0, H)
    colors.forEach((s, i) => grd.addColorStop(i / 2, s))
    c.fillStyle = grd
    c.fillRect(0, 0, W, H)
    c.fillStyle = '#ffffff1c'
    for (let i = 0; i < 6; i++) {
      c.beginPath()
      c.moveTo(i * 139, 0)
      c.lineTo(i * 139 - 79, H)
      c.lineTo(i * 139 - 45, H)
      c.lineTo(i * 139 + 34, 0)
      c.fill()
    }
    c.fillStyle = '#fffad6'
    c.fillRect(0, 0, W, 6)
    c.fillRect(0, H - 5, W, 5)
  })
  const film = sheet(root, t, w, h, 0, h * 0.5, 0, false, 0.8)
  film.rotation.x = -0.39
  sheet(root, radial('#19204c'), w * 1.58, 1.07, 0.34, 0.047, 0.36, true, 0.53)
  const glow = sheet(root, radial(colors[1]), w * 1.5, 2.2, 0, 0.06, 0.02, true, 0.64)
  return { root, film, glow, h }
}
export function keg(scene) {
  const p = group(scene, 3.61, 1.015, -7.45)
  drum(p, 0xda2630, 0, 0, 0, 0.988, 2.631, 0.988, 16).rotation.z = 1.57
  for (const k of [-1, 1]) {
    for (const x of [0.78, 1.32]) drum(p, 0x2c2941, x * k, 0, 0, 1.046, 0.199).rotation.z = 1.57
    drum(p, 0xffb619, 1.43 * k, 0, 0, 0.91, 0.064).rotation.z = 1.57
  }
  tire(p, 0xffc51e, 0, 0.69, 0.76, 0.489, 0.083).rotation.x = -0.8
  oval(p, 0x381835, 0, 0.68, 0.7, 0.535, 0.525, 0.525)
  fuse(p)
  sheet(p, radial('#140a32'), 4.4, 3.6, 0.36, -0.95, 0.45, true, 0.66)
  return p
}
// Bake the articulated runners at eight phases, then instance the atlas in world space.
export function army(renderer, scene) {
  const atlas = new T.WebGLRenderTarget(8 * 96, 2 * 96, { samples: 4 })
  const cam = new T.OrthographicCamera(-0.53, 0.53, 0.53, -0.53, 0.01, 50)
  cam.position.set(0, 6.3, 8)
  cam.lookAt(0, 0.43, 0)
  atlas.texture.generateMipmaps = true
  atlas.texture.minFilter = T.LinearMipmapLinearFilter
  const s = new T.Scene()
  lights(s)
  renderer.setRenderTarget(atlas)
  renderer.setClearColor(0, 0)
  renderer.clear()
  renderer.autoClear = false
  for (let k = 0; k < 2; k++) {
    const m = soldier(s, k)
    m.root.rotation.y = k ? 0 : Math.PI
    for (let j = 0; j < 8; j++) {
      m.pose((j * Math.PI) / 4)
      atlas.viewport.set(j * 96, k * 96, 96, 96)
      renderer.setRenderTarget(atlas)
      renderer.render(s, cam)
    }
    s.remove(m.root)
  }
  renderer.setRenderTarget(null)
  renderer.autoClear = true
  const geom = new T.PlaneGeometry(1, 1)
  const pos = new T.InstancedBufferAttribute(new Float32Array(10000 * 4), 4).setUsage(T.DynamicDrawUsage)
  const geomI = new T.InstancedBufferGeometry()
  geomI.index = geom.index
  geomI.attributes = { ...geom.attributes }
  geomI.setAttribute('unit', pos)
  const mesh = new T.Mesh(
    geomI,
    new T.ShaderMaterial({
      uniforms: { tex: { value: atlas.texture }, boss: { value: new T.Vector2() } },
      vertexShader: `
  attribute vec4 unit;uniform vec2 boss;
  varying float occ;varying vec2 tc;varying float dist;
  void main(){
    vec4 v=modelViewMatrix*vec4(unit.x,.398*unit.w,-unit.y,1.);
    v.xy+=position.xy*vec2(.78,1.)*unit.w;
    gl_Position=projectionMatrix*v;
    occ=smoothstep(1.,4.2,distance(boss,unit.xy));dist=unit.y;tc=(vec2(mod(unit.z,8.),floor(unit.z/8.))+vec2(uv.x*.78+.11,uv.y))/vec2(8.,2.);
  }`,
      fragmentShader: `
  uniform sampler2D tex;varying float occ;
  varying vec2 tc;varying float dist;
  void main(){
    vec4 c=texture2D(tex,tc);
    if(c.a<.37)discard;
    float foe=step(.5,tc.y);
    vec3 hue=mix(vec3(.005,.38,1.),vec3(.68,.005,.026),foe);
    float depth=smoothstep(8.,38.,dist);
    vec3 rgb=mix(c.rgb,hue,.08+depth*.55);
    rgb*=(1.-depth*.54)*(.42+.58*occ);
    gl_FragColor=vec4(rgb,1.);
    #include <colorspace_fragment>
  }`,
    }),
  )
  mesh.frustumCulled = false
  scene.add(mesh)
  const shadowGeo = new T.InstancedBufferGeometry()
  shadowGeo.index = geom.index
  shadowGeo.attributes = { ...geomI.attributes }
  const shadows = new T.Mesh(
    shadowGeo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec4 unit;varying vec2 tc;varying float dist;
  void main(){tc=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(unit.x+.11+position.x*.61,.052,-unit.y+.09+position.y*.51,1.);}`,
      fragmentShader: `varying vec2 tc;void main(){gl_FragColor=vec4(.064,.048,.17,.55*(1.-smoothstep(.18,.5,length(tc-.5))));}`,
    }),
  )
  shadows.frustumCulled = false
  scene.add(shadows)
  // Skip only sub-cell overlap in the draw list. Simulation still resolves every squad.
  const cells = new Uint8Array(144 * 240)
  return (battle, t) => {
    mesh.material.uniforms.boss.value.set(battle.boss.x + 0.56, battle.boss.s - 0.6)
    cells.fill(0)
    let i = 0
    const add = (a, side, size, reserve = 0) => {
      let z = a.s - reserve
      // The uncommitted ranks make way for the actual line of contact.
      if (reserve > 0) {
        z += battle.front * Math.max(0, 1 - a.x * a.x * 0.023)
        z += Math.max(0, z - 22) * battle.advance * 0.049
      }
      if (Math.abs(a.x) > 6.6 + 0.245 * z) return
      if (z > 12 && z < 35) {
        const id = Math.floor(72 + a.x * 3.7) + 144 * Math.floor(z * 3.7)
        if (cells[id]) return
        cells[id] = 1
      }
      pos.setXYZW(i++, a.x, z, side + ((t * 14 + a.p * 1.27) & 7), size)
    }
    for (const a of battle.red) add(a, 8, 1.01)
    for (const a of battle.blue) add(a, 0, 1.02 + Math.max(0, 0.43 - a.age * 2))
    shadowGeo.instanceCount = i
    for (const a of battle.reserve) add(a, 8, 1.03, battle.advance)
    geomI.instanceCount = i
    pos.clearUpdateRanges()
    pos.addUpdateRange(0, i * 4)
    pos.needsUpdate = true
  }
}
