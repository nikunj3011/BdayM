import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { boardwalk, mountains, planks } from './isleLandscape'
import { buildGarden, landmarks, seasons } from './garden'
import { createSky, createBounce } from './isleSky'
import { createAir } from './isleAir'
import { createWishes } from './isleWishes'
import { createFestival } from './isleFestival'

// Spring, autumn, winter and summer in chapter order.
const daylight = [
  {power:4.15, sky:'#d9eeff', bounce:'#d2ba91', rim:'#fff1dd'},
  {power:4.3, sky:'#dbeaff', bounce:'#deb680', rim:'#ffeac6'},
  {power:3.25, sky:'#cde5ff', bounce:'#c3dbe8', rim:'#fff2df'},
  {power:4.2, sky:'#d0e7ff', bounce:'#c0bf87', rim:'#fff5dc'},
]
const moonlight = {power:2.7, sky:'#7799ce', bounce:'#535579', rim:'#aac7ef'}

function makeLake() {
  const lake = new Reflector(new T.PlaneGeometry(320,320), {
    textureWidth: 768, textureHeight: 768, multisample: 0, clipBias: .002,
    shader: {
      uniforms: {
        ...T.UniformsLib.lights,
        forward:{value:new T.Vector2()},
        source:{value:new T.Vector3()}, halo:{value:new T.Color()},
        gleam:{value:new T.Color()},
        textureMatrix: {value: null}, tDiffuse: {value: null}, color: {value: null},
        water: {value: new T.Color()}, mist: {value: new T.Color()},
        time: {value: 0}, ripple: {value: new T.Vector3(0,0,-10)},
      },
      vertexShader: `
        #include <common>
        #include <shadowmap_pars_vertex>
        uniform mat4 textureMatrix;
        varying vec4 reflected;
        varying vec3 world;
        void main() {
          reflected = textureMatrix * vec4(position,1.);
          vec4 worldPosition = modelMatrix * vec4(position,1.);
          vec3 transformedNormal = normalMatrix * normal;
          #include <shadowmap_vertex>
          world = worldPosition.xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
        }`,
      fragmentShader: `
        #include <common>
        #include <packing>
        #include <bsdfs>
        #include <lights_pars_begin>
        #include <shadowmap_pars_fragment>
        #include <shadowmask_pars_fragment>
        uniform sampler2D tDiffuse;
        uniform vec2 forward;
        uniform vec3 source, halo;
        uniform vec3 mist, water, ripple, gleam;
        uniform float time;
        varying vec4 reflected;
        varying vec3 world;
        void main(){
          vec2 p = world.xz;
          float waves = sin(p.y*22.+time*1.7+sin(p.x*3.+time)) + .6*sin(p.y*53.-time*2.+sin(p.x*8.));
          float age = time-ripple.z;
          float d = length(p-ripple.xy);
          float wake = sin((d-age*1.65)*19.) * exp(-8.*pow(abs(d-age*1.65),2.)) * max(0.,1.-age*.54);
          vec2 uv = reflected.xy / reflected.w + vec2(.001,.0035)*(waves+2.*wake);
          vec3 mirror = texture2D(tDiffuse,uv).rgb;
          float distanceToEye = length(cameraPosition-world)-length(cameraPosition);
          float haze = .62*max(smoothstep(5.,19.,distanceToEye),
            smoothstep(10.,15.,length(p))*smoothstep(-2.,9.,dot(p,forward)));
          vec3 base = mix(water,mist,haze*haze*.36);
          // The surface falls into shade but still reflects the sky and lanterns.
          float sunlit = mix(getShadowMask(),1.,smoothstep(5.,9.,length(p)));
          float shore = smoothstep(3.12,4.55,length(p*vec2(.66,1.)));
          base *= mix(vec3(.41,.49,.64),vec3(1.),sunlit) * (.53+.47*shore);
          vec3 eye = normalize(cameraPosition-world);
          float fresnel = .20+.47*pow(1.-clamp(eye.y,0.,1.),3.);
          vec3 c = mix(base,mirror,fresnel*(1.-.6*haze));
          // Reflect the actual source, with wave slopes spreading the highlight
          // vertically. Its trail moves out of view as we orbit away from it.
          vec3 reflection = reflect(-normalize(source-world),vec3(0.,1.,0.));
          float azimuth = length(normalize(eye.xz)-normalize(reflection.xz));
          float spread = .074+.024*waves+.056*eye.y;
          float streak = exp(-azimuth*azimuth/(spread*spread))*exp(-3.8*abs(eye.y-reflection.y));
          float glitter = smoothstep(1.2,1.58,waves);
          c += gleam * sunlit * (.076*glitter+.006*waves) * (1.-haze);
          c += halo * streak * (.44+glitter*3.1+.16*waves) * sunlit * (1.-haze);
          c += max(0.,wake)*.46*(1.-haze);
          gl_FragColor = vec4(c,1.);
          #include <tonemapping_fragment>
          gl_FragColor.rgb = mix(gl_FragColor.rgb,mist,haze*haze*.56);
          #include <colorspace_fragment>
        }`,
    },
  })
  lake.rotation.x = -Math.PI/2
  lake.receiveShadow = true
  const material = lake.material as T.ShaderMaterial
  material.lights = true
  return lake
}

function disposeMeshes(root: T.Object3D) {
  const geometries = new Set<T.BufferGeometry>()
  const materials = new Set<T.Material>()
  root.traverse(object => {
    if (object instanceof T.Mesh || object instanceof T.Points) {
      geometries.add(object.geometry)
      for (const item of [object.material].flat()) materials.add(item)
      if (object instanceof T.InstancedMesh) object.dispose()
    }
  })
  geometries.forEach(item=>item.dispose())
  materials.forEach(item=>item.dispose())
}

export function createIsle(canvas: HTMLCanvasElement, onVisit: (id: number, destination?: number) => void, onChapter: (index: number) => void) {
  const renderer = new T.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'})
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.toneMapping = T.NeutralToneMapping
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(36,1,.1,320)
  const horizon = createSky()
  scene.add(horizon.dome,horizon.orb)
  const controls = new OrbitControls(camera,canvas)
  controls.enableDamping = true
  controls.enablePan = false
  controls.minPolarAngle = .42
  controls.maxPolarAngle = 1.49
  controls.target.set(0,1.64,0)
  const sun = new T.DirectionalLight()
  sun.castShadow = true
  const resolution = matchMedia('(pointer: coarse)').matches ? 1024 : 2048
  sun.shadow.mapSize.set(resolution,resolution)
  Object.assign(sun.shadow.camera,{left:-6.6,right:6.6,top:6.6,bottom:-6.6,near:.5,far:25})
  sun.shadow.radius = resolution/640
  sun.shadow.normalBias = .012
  sun.shadow.bias = -.00018
  const sky = new T.HemisphereLight()
  const fill = new T.DirectionalLight()
  fill.position.set(-2,2,7)
  const pathLight = new T.PointLight('#ffdec0',0,3.6)
  pathLight.position.set(0,1.86,3.18)
  const lake = makeLake()
  const uniforms = (lake.material as T.ShaderMaterial).uniforms
  uniforms.source.value = horizon.orb.position
  const bounce = createBounce(renderer,scene,lake)
  let captureLight = true
  uniforms.halo = horizon.uniforms.halo
  const fog = new T.Fog('#f4ddba',18,51)
  scene.background = fog.color
  scene.fog = fog
  scene.add(sun,sky,fill,lake,pathLight)
  const ridge = mountains(fog.color)
  uniforms.forward.value = ridge.uniforms.forward.value
  scene.add(ridge.layers)
  const air = createAir()
  const wishes = createWishes()
  const festival = createFestival()
  scene.add(air.group,wishes.group,festival.group)
  let petal = false
  let release = -100
  const dust = new T.BufferGeometry()
  const particles = new Float32Array(3*230)
  for(let i=0;i<particles.length;i++) particles[i] = Math.random()*16-8
  dust.setAttribute('position',new T.BufferAttribute(particles,3))
  const motes = new T.PointsMaterial({size:.065,transparent:true,opacity:.86,depthWrite:false})
  scene.add(new T.Points(dust,motes))
  let garden = buildGarden(0)
  scene.add(garden.root)
  let chapter = 0
  let dark = false
  let blooming = false
  let lit = false
  let time = 0
  let target = 0
  let islandX = 0
  let progress = 0
  let destination = 0
  const length = boardwalk.getLength()
  const focus = new T.Vector3()
  const direction = new T.Vector3()
  const step = new T.Vector3()
  let crossing = 0
  let frame = 0
  const events = landmarks.map(()=>-100)
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const clock = new T.Clock()
  function light(night: boolean) {
    dark = night
    const season = seasons[chapter]
    const light = night ? moonlight : daylight[chapter]
    const palette = horizon.set(chapter,night)
    fog.color.set(night ? palette.dusk : season.fog)
    air.set(chapter,night,fog.color)
    uniforms.mist.value.copy(fog.color)
    uniforms.water.value.set(night ? palette.lake : season.water)
    sun.position.copy(horizon.orb.position).setLength(13)
    captureLight = true
    sun.color.set(night ? '#9acaff' : season.sun)
    if(night) sun.color.lerp(horizon.uniforms.halo.value,.28)
    sun.intensity = light.power
    ridge.uniforms.sun.value.copy(sun.position).normalize()
    ridge.uniforms.stone.value.set(night ? palette.nightSky : palette.stone)
    uniforms.gleam.value.copy(sun.color).multiplyScalar(night ? .53 : 1.15)
    sky.intensity = night ? .81 : 1.06
    sky.color.set(light.sky)
    sky.groundColor.set(light.bounce)
    fill.color.set(light.rim)
    fill.intensity = night ? .72 : .97
    if(night) fill.color.lerp(horizon.uniforms.halo.value,.4)
    pathLight.intensity = night ? 2.15 : 1.72
    garden.lanternPaper.emissive.set(night ? '#ff9735' : '#512409')
    garden.lanternPaper.emissiveIntensity = night ? 2.8 : .7
    garden.halos.forEach(halo=>halo.value = night ? 1.1 : .14)
    garden.hearth.intensity = night ? 5.3 : .65
    motes.color.set(night && chapter!==2 ? '#ffe77c' : chapter<2 ? '#fffbe1' : season.drift)
    motes.size = chapter===2 ? .07 : night ? .055 : .034
  }
  light(false)
  function season(index: number) {
    crossing = 0
    if (chapter===index) return
    const old = garden
    garden = buildGarden(index)
    scene.remove(old.root)
    disposeMeshes(old.root)
    scene.add(garden.root)
    chapter = index
    events.fill(-100)
    light(dark)
    if(!motion.matches) canvas.animate([{opacity:.35},{opacity:1}],{duration:520,easing:'ease-out'})
  }
  function visit(id: number, position?:number) {
    if(id===7) {
      petal = !petal
      return
    }
    if(id===8 || id===9) {
      events[id] = time
      return
    }
    destination = id===6 ? (position ?? (destination>0 ? 0 : .84)) : 0
    crossing = 0
    events[id] = time
    target = landmarks[id].walk
    if(id===3) blooming = !blooming
    if(id===4) {
      lit = !lit
      if(lit) release = time
      captureLight = true
    }
  }
  function resize() {
    const {clientWidth:w, clientHeight:h} = canvas
    if(!w || !h) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.75))
    renderer.setSize(w,h,false)
    camera.aspect = w/h
    air.resize(camera.aspect)
    camera.updateProjectionMatrix()
    const distance = Math.max(21.7,19.4/camera.aspect)
    controls.minDistance = 7
    controls.maxDistance = distance*1.6
    controls.target.set(.42,1.28,.68)
    // Frame the same ridge on a narrow display by changing the viewpoint.
    const portrait = camera.aspect<1
    const yaw = T.MathUtils.clamp((portrait ? .38 : .26)*camera.aspect-.35,-.26,.27)
    const elevation = portrait ? .094 : .163
    camera.position.setFromSphericalCoords(distance,Math.PI/2-elevation,yaw).add(controls.target)
    controls.update()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()

  const pointer = new T.Vector2()
  const ray = new T.Raycaster()
  const start = new T.Vector2()
  let dragging = false
  function down(event: PointerEvent) {
    dragging = !event.isPrimary
    start.set(event.clientX,event.clientY)
  }
  function move(event: PointerEvent) {
    if (Math.hypot(event.clientX-start.x,event.clientY-start.y)>6) dragging = true
  }
  function pick(event: PointerEvent) {
    if (dragging || event.button!==0 || !event.isPrimary) return
    const bounds = canvas.getBoundingClientRect()
    pointer.set(2*(event.clientX-bounds.left)/bounds.width-1,1-2*(event.clientY-bounds.top)/bounds.height)
    ray.setFromCamera(pointer,camera)
    const hit = ray.intersectObjects([garden.root,wishes.group,festival.group,lake])[0]
    if(!hit) return
    let object: T.Object3D | null = hit.object
    while (object) {
      if (object.userData.landmark !== undefined) {
        const perPlank = hit.object.userData.facesPerPlank
        const fraction = perPlank && hit.faceIndex!=null
          ? Math.floor(hit.faceIndex/perPlank)/(planks.length-1) : undefined
        onVisit(object.userData.landmark,fraction)
        return
      }
      object = object.parent
    }
    if(hit.object===lake) uniforms.ripple.value.set(hit.point.x,hit.point.z,time)
    else {
      destination = 0
      crossing = Math.abs(hit.point.x)>4.3 ? Math.sign(hit.point.x) : 0
      target = T.MathUtils.clamp(hit.point.x,-3.4,3.4)
    }
  }
  canvas.addEventListener('pointerdown',down)
  canvas.addEventListener('pointermove',move)
  canvas.addEventListener('pointerup',pick)

  function render() {
    const delta = Math.min(.07,clock.getDelta())
    time += delta
    controls.update()
    ridge.uniforms.forward.value.set(controls.target.x-camera.position.x,controls.target.z-camera.position.z).normalize()
    const distance = camera.position.distanceTo(controls.target)
    horizon.uniforms.time.value = motion.matches ? 0 : time
    fog.near = distance + 3
    fog.far = distance + 34
    if (crossing && progress===0 && Math.abs(islandX-target)<.01) {
      const entry = -crossing*2.85
      const next = (chapter+crossing+seasons.length)%seasons.length
      season(next)
      islandX = entry
      target = entry
      onChapter(next)
    }
    const ambient = motion.matches ? 0 : time
    uniforms.time.value = time
    const {family,people,willow,bell,reeds,fish,birds,lotus,lamp,glow} = garden
    const speed = motion.matches ? 100 : delta*2.5
    const advance = (value:number,end:number,amount:number) =>
      Math.abs(value-end)<=amount ? end : value+Math.sign(end-value)*amount
    const movingOut = destination>progress
    const gap = target-islandX
    const walking = gap!==0 || destination!==progress
    // Return to the junction before walking to another landmark.
    if(progress===0) islandX = advance(islandX,target,speed)
    if(!movingOut || islandX===1) progress = advance(progress,destination,speed/length)
    family.position.set(islandX,.6,1.78)
    const line = T.MathUtils.smoothstep(progress,0,.1)
    if(progress>0) boardwalk.getPointAt(progress,family.position)
    pathLight.position.copy(family.position).add(step.set(0,1.26,1.4))
    focus.set(.42,1.28,.68).lerp(step.set(family.position.x,1.3,family.position.z),line*.91)
    step.subVectors(focus,controls.target).multiplyScalar(motion.matches ? 1 : 1-Math.exp(-5*delta))
    controls.target.add(step)
    camera.position.add(step)
    people.forEach(({person,offset,body,legs},i)=>{
      const phase = ambient*11+i*.59
      if(line>0) {
        const row = Math.floor(i/2), lastRow = Math.floor((people.length-1)/2)
        const spacing = line*.49/length
        const route = T.MathUtils.clamp(progress-spacing*lastRow/2,0,1-spacing*lastRow)+row*spacing
        boardwalk.getTangentAt(route,direction)
        boardwalk.getPointAt(route,step).sub(family.position)
        const side = (i%2 ? 1 : -1)*.22
        person.position.set(T.MathUtils.lerp(offset,step.x+direction.z*side,line),0,line*(step.z-direction.x*side))
        const angle = Math.atan2(direction.x,direction.z)
        person.rotation.y = walking ? line*(angle+(movingOut ? 0 : Math.PI)) : 0
      } else {
        person.position.set(offset,0,0)
        person.rotation.y = Math.sign(gap)*.44
      }
      body.position.y = walking ? Math.abs(Math.sin(phase))*.05 : .009*Math.sin(ambient*2+i)
      legs.rotation.z = walking ? Math.sin(phase)*.18 : 0
    })
    const gust = Math.max(0,1-(time-events[1])/2.7)
    garden.drift?.update(ambient,gust,motion.matches ? 0 : delta)
    bell.rotation.z = Math.sin((time-events[0])*13)*Math.max(0,1-(time-events[0])/2.4)*.72
    willow.rotation.z = Math.sin(ambient*1.7)*.013+gust*.105*Math.sin(time*10)
    garden.chimes.forEach((chime,i)=>{
      chime.rotation.z = Math.sin(ambient*2.4+i)*.09+gust*.42*Math.sin(time*7+i)
      chime.rotation.x = Math.cos(ambient*1.92+i)*.09
    })
    reeds.rotation.x = Math.sin(ambient*2)*.045
    const flicker = lit ? 1+.048*Math.sin(ambient*6)+.026*Math.sin(ambient*13) : 0
    lamp.material.emissive.set('#ffb744').multiplyScalar(2.6*flicker)
    glow.intensity = 6*flicker
    garden.lampHalo.value = flicker*(dark ? 1.28 : .72)
    const feed = Math.min(1,(time-events[2]) * 1.9,Math.max(0,5-(time-events[2])))
    fish.forEach((koi,i)=>{
      const a = ambient*.71+i*1.32
      koi.position.set(-3.47+Math.cos(a)*(1.39-feed*.94),.052,3.48+Math.sin(a)*(.72-feed*.45)+i*.09)
      koi.rotation.y = -a-Math.PI/2
    })
    lotus.forEach(({flower,y,open},i)=>{
      const spread = T.MathUtils.damp(flower.scale.x,blooming ? 1.18 : open ? .87 : .32,6,delta)
      flower.scale.set(spread,1.32-.37*spread,spread)
      flower.position.y = y+Math.sin(ambient*2+i)*.009
    })
    birds.forEach(({bird,wings},i)=>{
      const age = time-events[5]-i*.14
      const called = age>=0 && age<7
      bird.visible = called || i<5
      if(!bird.visible) return
      const a = ambient*.26-.88-i*.092
      if(called){
        bird.position.set(4.25-age*2.82,.95+Math.min(4.2,age*1.12)+i*.11,1+Math.sin(i*2)*.74-age*.47)
        bird.rotation.y = Math.PI-.16
      } else {
        bird.position.set(10.1*Math.cos(a),3.14-.83*Math.sin(a)+.16*Math.cos(i+ambient*2),6.44*Math.sin(a)-1+Math.abs(i-2)*.49)
        bird.rotation.y = Math.atan2(-6.44*Math.cos(a),-10.1*Math.sin(a))
      }
      const beat = Math.sin(ambient*7.3+i)*(.39+.33*Math.cos(ambient*1.82+i))+.14
      wings[0].rotation.x = beat
      wings[1].rotation.x = -beat
    })
    if(!motion.matches) {
      for(let i=0;i<particles.length;i+=3) {
        particles[i] += delta*(.09+.14*Math.sin(i)+gust*2.5)
        particles[i+1] -= delta*((chapter===2 ? .75 : .28)+gust)
        if(particles[i+1]<0) particles[i+1]+=8
        if(particles[i]>8) particles[i]-=16
      }
      dust.attributes.position.needsUpdate = true
    }
    air.update(ambient,delta,petal,motion.matches)
    wishes.update(ambient,motion.matches ? -100 : time-release,motion.matches ? -100 : time-events[2],lit,canvas.height,dark)
    const fuseAge = time-events[9]
    garden.garland.rotation.z = Math.sin(ambient*1.93)*.038 + (fuseAge<1.24 && !motion.matches ? Math.sin(fuseAge*31)*.095 : 0)
    festival.update(ambient,time-events[8],fuseAge,camera.aspect,canvas.height,motion.matches)
    if(captureLight){
      bounce.update(uniforms.water.value,dark)
      captureLight = false
    }
    renderer.render(scene,camera)
    frame = requestAnimationFrame(render)
  }
  render()
  return {
    season, light, visit, reset:resize,
    walk(direction:number) {
      if(progress>0 || destination>0){
        destination = T.MathUtils.clamp(progress+direction*.085,0,1)
        if(progress===1 && direction>0) {
          season((chapter+1)%seasons.length)
          onChapter(chapter)
          destination = progress = 0
          target = islandX = -2.85
        }
        return
      }
      const next = target+direction*.62
      crossing = Math.abs(next)>3.4 ? direction : 0
      target = T.MathUtils.clamp(next,-3.4,3.4)
    },
    dispose(){
      cancelAnimationFrame(frame)
      observer.disconnect()
      controls.dispose()
      canvas.removeEventListener('pointerdown',down)
      canvas.removeEventListener('pointermove',move)
      canvas.removeEventListener('pointerup',pick)
      lake.getRenderTarget().dispose()
      bounce.dispose()
      sun.shadow.dispose()
      disposeMeshes(scene)
      renderer.dispose()
    },
  }
}
