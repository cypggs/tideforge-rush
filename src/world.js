import * as T from 'three'
import { box, group, fuse, drum, oval, tire, soldier } from './models.js'
export const DEPTH = 1.32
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
  t.colorSpace = T.NoColorSpace
  t.minFilter = T.LinearMipmapNearestFilter
  t.anisotropy = 1
  return t
}
export function sheet(p, t, w, h, x, y, z, flat = false, opacity = 1) {
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.ShaderMaterial({
      uniforms: {
        tex: { value: t },
        alpha: { value: opacity },
        offset: { value: t.offset },
        repeatTex: { value: t.repeat },
      },
      vertexShader: `varying vec2 tc;uniform vec2 offset;uniform vec2 repeatTex;
        void main(){tc=uv*repeatTex+offset;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D tex;uniform float alpha;varying vec2 tc;
        void main(){vec4 color=texture2D(tex,tc);gl_FragColor=vec4(color.rgb,color.a*alpha);}`,
      transparent: true,
      depthWrite: false,
    }),
  )
  m.material.map = t
  Object.defineProperty(m.material, 'opacity', {
    get() {
      return this.uniforms.alpha.value
    },
    set(value) {
      this.uniforms.alpha.value = value
    },
  })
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
    for (const x of [59, 710]) {
      c.fillStyle = '#19244466'
      c.fillRect(x - 12, 0, 24, h)
      for (let j = 0; j < 12; j++) {
        c.fillStyle = '#1c2e4e'
        c.fillRect(x - 8, j * 64 + 5, 16, 49)
        c.fillStyle = '#88eaff88'
        c.fillRect(x - 7, j * 64 + 6, 14, 4)
      }
    }
    for (const x of [143, 385, 631])
      for (let j = 0; j < 2; j++) {
        c.strokeStyle = '#edffff24'
        c.lineWidth = 10
        for (let n = 0; n < 2; n++) {
          const y = j * 384 + 221 + n * 27
          c.beginPath()
          c.moveTo(x - 41, y + 23)
          c.lineTo(x, y)
          c.lineTo(x + 41, y + 23)
          c.stroke()
        }
      }
    for (const x of [254, 514])
      for (let i = 0; i < 12; i++) {
        c.fillStyle = '#ecf8ff76'
        c.fillRect(x, i * 64 + 8, 5, 35)
      }
  })
}
export function arena(scene, { bone, move }) {
  const p = group(scene)
  scene.background = new T.Color(bone ? 0xffd086 : 0x891630)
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
    if (!bone) {
      for (let j = 0; j < 20; j++) {
        const x = Math.random() * w,
          y = Math.random() * h
        const f = c.createRadialGradient(x, y, 2, x, y, 114)
        f.addColorStop(0, j % 2 ? '#01f6dc9a' : '#1647a691')
        f.addColorStop(1, '#208add00')
        c.fillStyle = f
        c.fillRect(0, 0, w, h)
      }
      c.strokeStyle = '#a3fff84a'
      c.lineWidth = 3
      for (let i = -1; i < 14; i++) {
        c.beginPath()
        for (let j = 0; j <= 512; j += 8)
          c.lineTo(j, i * 41 + 7 * Math.sin(j * 0.04 + i) + Math.cos(j * 0.062 + i) * 7)
        c.stroke()
      }
    }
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
  sea.repeat.set(1.1, 2)
  for (const k of [-1, 1]) {
    const water = sheet(scene, sea, 16, 32, k * 13, -3.5, -4, true)
    water.material.transparent = false
    water.material.depthWrite = true
  }
  for (const k of [-1, 1]) {
    box(p, 0x344463, k * 5.62, 0.135, -3, 0.377, 0.44, 22)
    box(p, bone ? 0xd45629 : 0x3de2fa, k * 5.63, 0.361, -3, 0.233, 0.04, 22)
    for (let i = -4; i <= 7; i++) {
      const z = -i * 2
      box(p, 0x213252, k * 5.67, 0.28, z, 0.59, 0.68, 0.67)
      box(p, 0xffb619, k * 5.67, 0.62, z, 0.511, 0.11, 0.548)
      box(p, 0xfffcc6, k * 5.67, 0.7, z, 0.289, 0.072, 0.331)
      if (i % 2 === 0) {
        drum(p, 0x293654, k * 5.64, -1.77, z, 0.78, 3.4, 0.87, 8)
        drum(p, 0xdd7731, k * 5.64, -0.37, z, 0.79, 0.32, 0.79, 8)
      }
    }
    if (!bone) {
      for (let i = 0; i < 5; i++) {
        const x = k * (7.85 + (i % 2) * 1.17),
          z = -2.62 * i,
          r = 1.6 + i * 0.089
        drum(p, 0x147991, x, -3, z, r * 0.81, 1.79, r, 7)
        drum(p, 0x94fff4, x, -3.47, z, r * 1.24, 0.07, r * 1.14, 9)
        drum(p, 0x48d8e1, x, -3.46, z, r * 1.15, 0.1, r * 1.1, 9)
        drum(p, 0xffd784, x, -2.21, z, r * 0.74, 0.37, r * 0.83, 8)
        drum(p, 0x49c779, x, -1.98, z, r * 0.56, 0.23, r * 0.68, 8)
        drum(p, 0xa45135, x, -1.18, z, 0.085, 1.74, 0.15, 8).rotation.z = -k * 0.17
        for (let f = 0; f < 6; f++) {
          const a = f * 1.047
          const leaf = new T.Mesh(new T.OctahedronGeometry(1))
          p.add(leaf)
          leaf.userData.c = f % 2 ? 0x19ac62 : 0x8bdb4d
          leaf.position.set(x + 0.14 * k + Math.sin(a) * 0.45, -0.34, z + Math.cos(a) * 0.36)
          leaf.scale.set(0.29, 0.14, 0.89)
          leaf.rotation.order = 'YXZ'
          leaf.rotation.y = a
          leaf.rotation.x = 0.35
        }
      }
    }
    for (let i = 0; i < (bone ? 15 : 6); i++) {
      const x = k * (10.5 + Math.random() * 4),
        z = -6 - Math.random() * 15,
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
  // The far pier is uncovered when the red formation breaks.
  const pier = group(scene)
  if (!bone) {
    const apron = sheet(pier, deck, 14, 46, 0, 0.008, -37, true)
    apron.material.transparent = false
    apron.material.depthWrite = true
    for (const side of [-1, 1]) {
      for (let row = 0; row < 7; row++) {
        const z = -17 - row * 6
        box(pier, 0xffbc24, side * 7, 0.05, z, 0.19, 0.08, 5.6)
        const x = side * (10 + (row % 3) * 1.4)
        const tint = [0x2783ae, 0xed6132, 0xe9ab21][row % 3]
        box(pier, tint, x, 0.95, z, 2.45, 1.9, 4.5)
        for (const k of [-1, 1]) box(pier, 0x344468, x + k * 1.03, 0.96, z, 0.18, 1.97, 4.58)
      }
    }
    fuse(pier)
  }
  pier.visible = false
  return { sea, cracks, pier }
}
export function portal(scene, g) {
  const root = group(scene, g.x, 0, -g.s)
  const big = g.n > 10,
    w = g.w,
    h = big ? 1.94 : g.mul ? 1.72 : 1.31
  const colors =
    g.n === 0
      ? ['#ecff8b', '#22fba1', '#008364']
      : big
        ? ['#fff388', '#ffac00', '#ed4900']
        : g.mul
          ? ['#fdb4ff', '#c83cff', '#5b0ad6']
          : ['#aaffff', '#06bcff', '#0052e7']
  for (const k of [-1, 1]) {
    box(root, 0x292848, (k * w) / 2, 0.14, 0, 0.32, 0.28, 0.53)
    box(root, colors[2], (k * w) / 2, h / 2, 0, 0.177, h + 0.19, 0.22)
    box(root, colors[0], (k * w) / 2, h / 2, 0.118, 0.079, h * 0.92, 0.05)
    box(root, 0xfff6cb, (k * w) / 2, h + 0.069, 0, 0.173, 0.105, 0.22)
  }
  box(root, colors[1], 0, 0.066, 0, w, 0.129, 0.21)
  box(root, colors[0], 0, h, -0.05, w, 0.048, 0.042)
  fuse(root)
  const t = texture(512, 160, (c, W, H) => {
    const grd = c.createLinearGradient(0, 0, 0, H)
    for (const [stop, tint] of [
      [0, colors[0]],
      [0.09, colors[1] + 'd5'],
      [0.43, colors[2] + '7a'],
      [0.77, colors[1] + 'bb'],
      [1, colors[0]],
    ])
      grd.addColorStop(stop, tint)
    c.fillStyle = grd
    c.fillRect(0, 0, W, H)
    const shine = c.createLinearGradient(0, 0, W, 0)
    for (const [x, a] of [
      [0, 'ee'],
      [0.055, '4f'],
      [0.15, '00'],
      [0.85, '00'],
      [0.945, '4f'],
      [1, 'ee'],
    ])
      shine.addColorStop(x, colors[0] + a)
    c.fillStyle = shine
    c.fillRect(0, 0, W, H)
    c.fillStyle = '#ffffff35'
    for (let i = 0; i < 45; i++) {
      const x = Math.random() * W
      c.fillRect(x, H, 2, -Math.random() * H * 0.68)
      c.fillRect(x, Math.random() * H, 3, 3)
    }
    c.fillStyle = '#ffffffe0'
    c.fillRect(0, 0, W, 4)
    c.fillRect(0, H - 6, W, 6)
    for (const k of [-1, 1]) {
      c.strokeStyle = colors[0]
      c.lineWidth = 6
      for (let n = 0; n < 2; n++) {
        const x = W / 2 + (W / 2 - 43 - 25 * n) * k
        c.beginPath()
        c.moveTo(x, 57)
        c.lineTo(x - 19 * k, 80)
        c.lineTo(x, 103)
        c.stroke()
      }
    }
  })
  const film = sheet(root, t, w, h, 0, h * 0.5, 0, false, 0.67)
  film.rotation.x = -0.065
  const glow = sheet(root, radial(colors[1]), w * 1.48, 1.42, 0, 0.058, 0.018, true, 0.41)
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
  const cam = new T.OrthographicCamera(-0.596, 0.596, 0.596, -0.596, 0.01, 50)
  cam.position.set(0, 2.86, 8)
  cam.lookAt(0, 0.49, 0)
  atlas.texture.generateMipmaps = false
  atlas.texture.minFilter = T.LinearMipmapNearestFilter
  const s = new T.Scene()
  lights(s)
  renderer.setRenderTarget(atlas)
  renderer.setClearColor(0, 0)
  renderer.clear()
  renderer.autoClear = false
  for (let k = 0; k < 2; k++) {
    const m = soldier(s, k)
    m.root.rotation.y = k ? 0.19 : Math.PI - 0.32
    for (let j = 0; j < 8; j++) {
      m.pose((j * Math.PI) / 4)
      atlas.viewport.set(j * 96, k * 96, 96, 96)
      renderer.setRenderTarget(atlas)
      renderer.render(s, cam)
    }
    s.remove(m.root)
    m.root.traverse((part) => part.geometry?.dispose())
  }
  atlas.texture.generateMipmaps = true
  renderer.setRenderTarget(atlas)
  renderer.render(s, cam)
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
  varying vec2 tc; varying float shade;
  void main(){
    vec4 v=modelViewMatrix*vec4(unit.x,.398*unit.w,-unit.y*${DEPTH},1.);
    v.xy+=position.xy*vec2(.94,1.)*unit.w;
    gl_Position=projectionMatrix*v;
    vec2 d=boss-unit.xy;
    shade=(.65+.35*smoothstep(1.,20.,dot(d,d)))*(1.-.27*smoothstep(11.,36.,unit.y));
    tc=(vec2(mod(unit.z,8.),floor(unit.z/8.))+vec2(uv.x*.94+.03,uv.y))/vec2(8.,2.);
  }`,
      fragmentShader: `
  uniform sampler2D tex; varying float shade; varying vec2 tc;
  void main(){
    vec4 c=texture2D(tex,tc);
    if(c.a<.37)discard;
    gl_FragColor=vec4(c.rgb*shade,1.);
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
  void main(){tc=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(unit.x+.11+position.x*.61,.052,-unit.y*${DEPTH}+.09+position.y*.51,1.);}`,
      fragmentShader: `varying vec2 tc;void main(){gl_FragColor=vec4(.064,.048,.17,.55*(1.-smoothstep(.18,.5,length(tc-.5))));}`,
    }),
  )
  shadows.frustumCulled = false
  scene.add(shadows)
  // Bake the deep ranks from the same run cycle. Only the contact rows need
  // separate instances; a curved edge of the distant field follows their movement.
  const far = new T.WebGLRenderTarget(256, 256, {
    wrapS: T.RepeatWrapping,
    wrapT: T.RepeatWrapping,
    minFilter: T.LinearMipmapNearestFilter,
    generateMipmaps: true,
  })
  const tileScene = new T.Scene()
  const ortho = new T.OrthographicCamera(-4, 4, 4, -4, 0.1, 50)
  ortho.position.set(0, 12, 0)
  ortho.up.set(0, 0, -1)
  ortho.lookAt(0, 0, 0)
  const bank = new T.Mesh(geomI, mesh.material)
  bank.frustumCulled = false
  tileScene.background = new T.Color('#991636')
  tileScene.add(bank)
  let cnt = 0
  for (let j = 7; j >= -7; j--)
    for (let k = -9; k <= 9; k++) {
      const seed = Math.abs(Math.sin(((k + 16) % 16) * 135 + ((j + 12) % 12) * 971))
      pos.setXYZW(
        cnt++,
        k * 0.5 + seed * 0.21,
        ((j * 8) / 12 + Math.cos(seed * 19) * 0.23) / DEPTH,
        8 + Math.floor(seed * 7.99),
        1.21 + seed * 0.55,
      )
    }
  geomI.instanceCount = cnt
  mesh.material.uniforms.boss.value.set(30, 30)
  renderer.setRenderTarget(far)
  renderer.render(tileScene, ortho)
  renderer.setRenderTarget(null)
  const ranks = new T.Mesh(
    new T.PlaneGeometry(72, 68, 42, 30),
    new T.ShaderMaterial({
      uniforms: {
        map: { value: far.texture },
        front: { value: 0 },
        scroll: { value: 0 },
        rout: { value: 0 },
      },
      vertexShader: `
    uniform float front;uniform float scroll;uniform float rout; varying vec2 tc;varying vec3 light;
    void main(){
      float x=position.x, z=15.65+68.*uv.y+front*max(0.,1.-x*x*.023);
      float d=z+scroll*10.;
      float crest=sin(x*.97+d*.64)+.65*cos(d*1.78-x*.52);
      float y=.59+crest*.24+.11*sin(d*2.8+x*1.68)-rout*(1.3+uv.y*2.9);
      tc=vec2(x*.091+.014*crest,d*.066+.021*sin(x*1.41+d*.83));
      light=vec3(1.02+.137*crest,smoothstep(20.,72.,z),smoothstep(0.,.44,rout)*smoothstep(35.,54.,z));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(x,y,-z*${DEPTH},1.);
    }`,
      fragmentShader: `
    uniform sampler2D map;varying vec2 tc;varying vec3 light;
    void main(){
      vec3 c=texture2D(map,tc).rgb;
      vec3 color=mix(c*vec3(1.12,.94,.91)*light.x,vec3(.52,.069,.15),.07+light.y*.92);
      gl_FragColor=vec4(mix(color,vec3(.22,.665,1.),light.z),1.);
    }`,
    }),
  )
  ranks.frustumCulled = false
  scene.add(ranks)
  // Stagger individual silhouettes on the far crests. Their lateral and vertical
  // offsets are independent of the repeating surface beneath them.
  const crests = Array.from({ length: 420 }, (_, i) => {
    const noise = Math.sin(693 * i + 4)
    return {
      x: ((i % 30) - 14.5) * 1.09 + noise * 0.39,
      s: 19 + Math.floor(i / 30) * 1.13 + noise * 0.63,
      p: 3 + Math.sin(i * 74) * 3,
    }
  })
  // Skip only sub-cell overlap in the draw list. Simulation still resolves every squad.
  const cells = new Uint8Array(144 * 240)
  return (battle, t, retreat) => {
    mesh.material.uniforms.boss.value.set(battle.boss.x + 0.56, battle.boss.s - 0.6)
    cells.fill(0)
    let i = 0
    const add = (a, side, size, reserve = null) => {
      let z = a.s - (reserve ?? 0),
        x = a.x
      // The uncommitted ranks make way for the actual line of contact.
      if (reserve !== null) {
        z += battle.front * Math.max(0, 1 - a.x * a.x * 0.023)
        z += Math.max(0, z - 22) * battle.advance * 0.049
      }
      if (retreat > 0) {
        if (side) {
          const run = Math.max(0, retreat - 0.045 * a.p)
          z += run * run * (7 + a.p)
          x += Math.sign(x) * run * (3 + a.p * 1.8)
          size *= 1 - Math.min(1, run * 0.62)
        } else {
          z += retreat * (4 + a.p * 0.61)
          x += Math.sin(a.p) * retreat * 1.32
        }
      }
      if (Math.abs(x) > 6.1 + 0.28 * z || z > 42 || size < 0.2) return
      if (
        !retreat &&
        !battle.cfg.bone &&
        z > battle.boss.s + 0.45 &&
        z < battle.boss.s + 6 &&
        Math.abs(x - battle.boss.x) < 2.2
      )
        return
      if (z > 2.6 && z < 35) {
        const bin = z > 13 ? 1.35 : 2.1
        const id = Math.floor(72 + x * bin) + 144 * Math.floor(z * bin) + (z > 13 ? 144 * 58 : 0)
        if (cells[id]) return
        cells[id] = 1
      }
      const stride = (t + retreat) * (13.5 + a.p * 0.55) + a.p * 1.27
      pos.setXYZW(i++, x, z, side + (stride & 7), size)
    }
    for (const a of battle.blue) if (a.s < 12) add(a, 0, 1.28 + Math.max(0, 0.34 - a.age * 2))
    for (const a of battle.red) if (a.s < 12) add(a, 8, 1.17 + a.p * 0.078)
    shadowGeo.instanceCount = i
    for (const a of battle.blue) if (a.s >= 12) add(a, 0, 1.21 + a.p * 0.028)
    for (const a of battle.red) if (a.s >= 12) add(a, 8, 1.17 + a.p * 0.099)
    const show = !battle.cfg.bone
    ranks.visible = show && retreat < 1.25
    ranks.position.z = -retreat * retreat * 16
    ranks.material.uniforms.rout.value = Math.max(0, retreat - 0.39)
    if (show) {
      ranks.material.uniforms.front.value = battle.front
      ranks.material.uniforms.scroll.value = battle.advance * 0.098 + t * 0.025
      for (const a of crests) {
        const wave = Math.sin(a.x * 0.83 + a.s * 1.58 + t * 3.7)
        if (wave > -0.8) add(a, 8, 1.18 + 0.68 * wave + a.p * 0.13, 0)
      }
      for (let k = 0; k < Math.min(1470, battle.reserve.length); k++) {
        const a = battle.reserve[k]
        if (k < 400 + a.p * 178) add(a, 8, 1.07 + a.p * 0.157, battle.advance)
      }
    }
    geomI.instanceCount = i
    pos.clearUpdateRanges()
    pos.addUpdateRange(0, i * 4)
    pos.needsUpdate = true
  }
}
