import * as T from 'three'
import { boardwalk, jumpPoint, lotusLeaf, planks, walkway, driftingLeaves } from './isleLandscape'
import { chapters } from './story'

const SHOW_TEMPLE_FLAG = false

// Story order can change independently of the sky, weather and music preset IDs.
export const seasons = [
  { id: 0, name: 'Spring', fog: '#bcdad9', water: '#236d71', sun: '#fff0cf', grass: '#85ac56', leaves: ['#bd6371','#ea909b','#ffc0bf','#fff0e4'], drift: '#ffa9ae' },
  { id: 1, name: 'Autumn', fog: '#edd4a7', water: '#356968', sun: '#ffdd9d', grass: '#adb05a', leaves: ['#b94c16','#e88a12','#ffbc24','#ffe476'], drift: '#ffc940' },
  { id: 5, name: 'Harvest', fog: '#ffcf99', water: '#367978', sun: '#ffd297', grass: '#bf994c', leaves: ['#9f4133','#d57a2c','#f4ad33','#ffdd78'], drift: '#ffcd58' },
  { id: 3, name: 'Summer', fog: '#abd7e1', water: '#146869', sun: '#fff3d7', grass: '#75a145', leaves: ['#1f5834','#408039','#7db03b','#b7d556'], drift: '#fff5c8' },
  { id: 4, name: 'Monsoon', fog: '#9fc5ce', water: '#17546b', sun: '#daf5ff', grass: '#51985c', leaves: ['#105456','#218475','#61ba88','#abeabc'], drift: '#a2eaff' },
  { id: 2, name: 'Winter', fog: '#c8e1ec', water: '#285671', sun: '#fff4de', grass: '#deedee', leaves: ['#265152','#4e7774','#bad2d6','#f6ffff'], drift: '#ffffff' },
  { id: 6, name: 'Bloom', fog: '#ffcbcb', water: '#664465', sun: '#ffdfb4', grass: '#93a95d', leaves: ['#992450','#df4273','#ff92a2','#ffe2c5'], drift: '#ff8398' },
]

export const landmarks = [
  { name: 'Temple', action: 'Ring the bell', walk: 1, message: 'The bell rings over the lake.' },
  { name: 'Tree', action: 'Stir the branches', walk: -2.4, message: 'A breeze rustles through the branches.' },
  { name: 'Koi', action: 'Feed the koi and send them skyward', walk: -3.1, message: 'The koi gather at the shore and swim into the sky.' },
  { name: 'Lotus', action: 'Open the flowers', walk: .2, message: 'The lotus flowers unfold.' },
  { name: 'Lantern', action: 'Release more sky lanterns', walk: 2.6, message: 'Butterflies gather as the lanterns rise.' },
  { name: 'Birds', action: 'Call the birds', walk: 3.2, message: 'A flock rises from the reeds.' },
  { name: 'Walkway', action: 'Walk among the lotus leaves', walk: 1, message: 'Follow the wooden path through the lotus garden.' },
  { name: 'Petal', action: 'Fold the giant petal away', walk: 0, message: 'A lotus petal curls around the garden.' },
  { name: 'Kite', action: 'Send the kite soaring', walk: 0, message: 'The kite catches a gust and swoops over the lake.' },
  { name: 'Firecrackers', action: 'Start the birthday fireworks', walk: 0, message: 'Happy birthday, Mummy!' },
  { name: 'Cake', action: 'Make a wish', walk: -1.62, message: 'Make a wish, Mummy!' },
  { name: 'Boat', action: 'Ride the paper boat', walk: -2.25, message: 'Use the arrows to steer. Tap Return to come ashore.' },
  { name: 'Jump', action: 'Walk to the spring pad', walk: 1, message: 'A little leap from the lotus pad!' },
  {name:'Well',action:'Drop a coin',walk:-3.2,message:'A wish for you…'},
  {name:'Bouquet',action:'Pick a flower',walk:-.55,message:'A flower for Mummy.'},
  {name:'Peacock',action:'Meet the peacock',walk:3.1,message:'A fan of emerald feathers.'},
  {name:'Diyas',action:'Light the floating lamps',walk:1,message:'A light for every wish.'},
]

export function buildGarden(chapter: number) {
  const season = seasons[chapter]
  const index = season.id
  const winter = index === 2
  let seed = 413
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const root = new T.Group()
  // Soft occlusion at ground level, including places the sun never reaches.
  const plane = new T.PlaneGeometry(2,2)
  const shade = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 p;
      void main(){
        p = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 p;
      void main(){
        float weight = max(0.,1.-dot(p,p));
        gl_FragColor = vec4(.012,.006,.025,.58*weight*weight);
        #include <colorspace_fragment>
      }`,
  })
  function contact(parent:T.Object3D,x:number,y:number,z:number,w:number,d:number) {
    const shadow = new T.Mesh(plane,shade)
    shadow.rotation.x = -Math.PI/2
    shadow.position.set(x,y,z)
    shadow.scale.set(w,d,1)
    shadow.raycast = () => {}
    parent.add(shadow)
  }
  // Camera-facing light scattered by mist. Depth testing hides it behind scenery.
  function halo(parent:T.Object3D, size:number) {
    const material = new T.ShaderMaterial({
      transparent:true, depthWrite:false, blending:T.AdditiveBlending,
      uniforms:{strength:{value:0},size:{value:size}},
      vertexShader: `
        uniform float size;
        varying vec2 p;
        void main(){
          p = position.xy;
          vec4 center = modelViewMatrix * vec4(0.,0.,0.,1.);
          center.xy += p * size;
          gl_Position = projectionMatrix * center;
        }`,
      fragmentShader: `
        uniform float strength;
        varying vec2 p;
        void main(){
          float r = length(p);
          gl_FragColor = vec4(1.,.43,.09,strength*max(0.,exp(-4.6*r)-.011));
        }`,
    })
    const glow = new T.Mesh(plane,material)
    glow.raycast = () => {}
    parent.add(glow)
    return material.uniforms.strength
  }
  const stone = winter ? '#90abbd' : '#817e73'
  const cream = winter ? '#f8ffff' : '#e5cea5'
  const timber = '#813929'
  const roof = winter ? '#c6e0ea' : '#25414b'
  const shapes = {
    leaf: lotusLeaf(),
    rock: new T.DodecahedronGeometry(1),
    ball: new T.IcosahedronGeometry(1, 1),
    box: new T.BoxGeometry(),
    pole: new T.CylinderGeometry(1, 1, 1, 10),
    cone: new T.CylinderGeometry(.25, 1, 1, 10),
    blade: new T.OctahedronGeometry(1),
  }
  type Shape = keyof typeof shapes
  const material = new T.MeshStandardMaterial({ flatShading: true, roughness: .93 })
  const leafMaterial = new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.65})
  const batches = new Map<Shape, { matrix: T.Matrix4; colour: T.Color }[]>()
  const transform = new T.Object3D()
  function part(shape: Shape, colour: string, x: number, y: number, z: number,
    w: number, h: number, d: number, tilt = 0, turn = 0, roll = 0) {
    transform.position.set(x, y, z)
    transform.scale.set(w, h, d)
    transform.rotation.set(tilt, turn, roll)
    transform.updateMatrix()
    if (!batches.has(shape)) batches.set(shape, [])
    batches.get(shape)!.push({ matrix: transform.matrix.clone(), colour: new T.Color(colour) })
  }

  // Batch the stationary details of each moving object into a handful of draw calls.
  function assemble(parent: T.Object3D, landmark?: number) {
    const group = new T.Group()
    parent.add(group)
    if (landmark !== undefined) group.userData.landmark = landmark
    for (const [shape, parts] of batches) {
      const mesh = new T.InstancedMesh(shapes[shape], shape==='leaf' ? leafMaterial : material, parts.length)
      parts.forEach(({ matrix, colour }, i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, colour)
      })
      mesh.castShadow = mesh.receiveShadow = true
      group.add(mesh)
    }
    batches.clear()
    return group
  }

  function branch(a: number[], b: number[], radius: number, colour: string) {
    const start = new T.Vector3(...a)
    const end = new T.Vector3(...b)
    const centre = start.clone().lerp(end, .5)
    const rotation = new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0), end.clone().sub(start).normalize())
    const angles = new T.Euler().setFromQuaternion(rotation)
    part('pole', colour, centre.x, centre.y, centre.z, radius, start.distanceTo(end), radius, angles.x, angles.y, angles.z)
  }

  // Terraces, shoreline and the walking path.
  part('pole', stone, 0, .04, 0, 5.32, .75, 3.46)
  part('pole', season.grass, 0, .44, 0, 5.27, .2, 3.42)
  for (let i = 0; i < 115; i++) {
    const a = rand()*Math.PI*2
    const x = Math.cos(a)*5.02
    const z = Math.sin(a)*3.24
    const r = .25 + rand()*.49
    if(Math.abs(x-1)<.79 && z>2) continue
    part('rock', ['#556166', stone, '#9b9281'][i%3], x, .16, z, r, r*(.66+rand()*.5), r*.86, rand(), a)
    if (winter || i%3 === 0) part('rock', season.grass, x, .17+r*.67, z, r*.75, .115, r*.7, 0, a)
  }
  for (let i = 0; i < 26; i++) {
    part('box', i%3 ? cream : '#c0ad91', (i-12.5)*.31, .55, 1.79, .29, .08, .65+rand()*.09, 0, rand()*.09)
  }
  for (let i = 0; i < 8; i++) {
    part('box', cream, 1, .59+i*.119, 1.38-i*.21, 1.05, .18, .25)
  }
  for (let i = 0; i < 23; i++) {
    const a = i*2.4
    const x = 1+Math.cos(a)*1.62
    const z = -1.29+Math.sin(a)*1.25
    if (Math.abs(x-1)<.62 && z>-.8) continue
    part('rock', i%2 ? stone : '#787a71', x, .78, z, .56, .68+rand()*.25, .62, 0, a)
    part('rock', season.grass, x, 1.29, z, .44, .24, .48)
  }
  const terrain=assemble(root)
  for (let i = 0; i < 1250; i++) {
    const a = rand()*Math.PI*2
    const r = Math.sqrt(rand())
    const x = 5*r*Math.cos(a)
    const z = 3.12*r*Math.sin(a)
    if ((z>1.8 && Math.abs(x-1)<.72) || Math.abs(z-1.8)<.42 || (Math.abs(x-1)<.62 && z<1.8)) continue
    const h = .07+rand()*.21
    const blade = winter ? '#f4ffff' : index===1 ? (i%2 ? '#ac8134' : '#d3bd63') : (i%2 ? '#618343' : '#a6be5f')
    part('blade', blade, x, .54+h*.45, z, .035,h,.04,rand()*.46,0,rand()-.5)
    if (i%5 === 0 || (index === 1 && i%2 === 0)) {
      part('rock', index === 1 ? '#ffc839' : i%3 ? season.drift : '#fff6cf', x,.54+h*1.5,z,.065,.05,.063)
    }
  }
  const meadow=assemble(root,14)

  // Open temple porch with a stepped shikhara and a brass bell.
  part('pole', stone, 1, .92,-1.25,1.65,1.05,1.58)
  part('pole', cream,1,1.48,-1.25,1.61,.14,1.55)
  for (let i = 0; i < 6; i++) {
    const a = i*Math.PI/3+Math.PI/6
    const x = 1+Math.sin(a)*1.29
    const z = -1.25+Math.cos(a)*1.29
    part('pole',timber,x,2.34,z,.082,1.64,.082)
    for (const y of [1.64,2.96]) part('pole','#dba14e',x,y,z,.1,.075,.1)
    if (i !== 5) {
      const mid = a+Math.PI/6
      for (const y of [1.67,2.01]) part('box',timber,1+Math.sin(mid)*1.12,y,-1.25+Math.cos(mid)*1.12,1.28,.055,.07,0,mid)
      for (let j = -2; j <= 2; j++) {
        part('pole',timber,1+Math.sin(mid)*1.12+Math.cos(mid)*j*.215,1.84,-1.25+Math.cos(mid)*1.12-Math.sin(mid)*j*.215,.026,.36,.026)
      }
    }
  }
  const surface: number[] = []
  function tile(a: number, radius: number) {
    return [1+Math.sin(a)*radius,3.05+1.28*(1-radius/1.86)**2+.17*Math.cos(6*a)*radius**3/6,-1.25+Math.cos(a)*radius]
  }
  for (let i = 0; i < 60; i++) {
    const a = i*Math.PI/30
    const b = (i+1)*Math.PI/30
    for (let j = 0; j < 8; j++) {
      const r = j*1.86/8
      const outer = (j+1)*1.86/8
      surface.push(...tile(a,r),...tile(b,r),...tile(a,outer),...tile(b,r),...tile(b,outer),...tile(a,outer))
      if (i%5 === 0) branch(tile(a,r),tile(a,outer),.024,'#c79756')
      if (j === 7) branch(tile(a,outer),tile(b,outer),.049,'#c79756')
    }
  }
  const gold='#ffbf54', sandstone='#ffddab'
  for(const side of [-1,1]){
    const x=1+side*.645
    part('pole',sandstone,x,2.35,-.13,.117,1.56,.117)
    for(const y of [1.68,1.84,2.78,2.96]) part('pole',gold,x,y,-.13,.164,.084,.164)
    for(let j=0;j<7;j++){
      const a=j*Math.PI/14
      part('ball',sandstone,1+side*.61*Math.cos(a),2.65+.44*Math.sin(a),-.105,.093,.106,.1)
    }
    part('box','#ad4322',1+side*.59,2.3,-1.84,.58,1.48,.55)
    part('pole',gold,1+side*.84,2.3,-1.52,.058,1.47,.058)
  }
  part('box','#803124',1,2.33,-2.02,1.61,1.53,.29)
  for(let j=0;j<6;j++){
    const y=3.6+j*.225, r=.86-j*.111
    part('pole',j%2 ? '#c25728' : '#ae4221',1,y,-1.25,r,.24,r)
    part('pole',gold,1,y+.11,-1.25,r+.043,.044,r+.043)
    for(let k=0;k<10;k++){
      const a=k*Math.PI/5
      part('blade',sandstone,1+r*Math.sin(a),y,-1.25+r*Math.cos(a),.088,.134,.075,0,a)
    }
  }
  part('ball',gold,1,4.96,-1.25,.22,.13,.22)
  part('cone',gold,1,5.13,-1.25,.127,.32,.127)
  const pavilion = assemble(root,0)
  part('pole',gold,1,5.49,-1.25,.018,.65,.018)
  for(let i=0;i<16;i++) part('box',i<2 ? gold : '#ff571e',1+.045*i,5.64-i*.003,-1.25+.051*Math.sin(i*.41),.054,.31-.018*i,.021)
  const flag = assemble(pavilion)
  flag.visible = SHOW_TEMPLE_FLAG
  contact(root,1,.544,-1.25,2.65,2.08)
  const lanternPaper = new T.MeshStandardMaterial({color:'#ffd597',flatShading:true})
  const halos = [-1,1].map(side=>{
    const x = 1+side*1.04
    const paper = new T.Mesh(shapes.ball,lanternPaper)
    paper.position.set(x,2.64,-.29)
    paper.scale.set(.14,.19,.14)
    pavilion.add(paper)
    part('pole',timber,x,2.91,-.29,.016,.26,.016)
    for(const y of [2.46,2.82]) part('pole','#8c4828',x,y,-.29,.076,.04,.076)
    part('pole','#c44b27',x,2.37,-.29,.022,.16,.022)
    return halo(paper,.96)
  })
  assemble(pavilion)
  const hearth = new T.PointLight('#ff9c49',0,4.6)
  hearth.position.set(1,2.46,-.58)
  pavilion.add(hearth)
  const tiles = new T.BufferGeometry()
  tiles.setAttribute('position',new T.Float32BufferAttribute(surface,3))
  tiles.computeVertexNormals()
  const canopy = new T.Mesh(tiles,new T.MeshStandardMaterial({color:roof,side:T.DoubleSide}))
  canopy.castShadow = canopy.receiveShadow = true
  pavilion.add(canopy)
  part('pole','#b47a31',0,-.12,0,.018,.24,.018)
  part('cone','#f1bc58',0,-.34,0,.17,.28,.17)
  part('ball','#6e381e',0,-.5,0,.052,.052,.052)
  part('pole',gold,0,-.47,0,.19,.045,.19)
  const bell = assemble(pavilion)
  bell.position.set(1,3,.02)

  const chimes:T.Group[] = []
  function tree(x: number, z: number, scale: number) {
    const wood = '#573b2b'
    branch([0,0,0],[.32,1.46,0],.28,wood)
    branch([.32,1.42,0],[-.27,2.67,.1],.22,wood)
    const crown = [[-.55,3.35,0],[-1.39,2.6,.12],[.72,2.99,-.16],[-.46,2.88,1],[.15,3.87,.06]]
    for (const [cx,cy,cz] of crown) {
      branch([.16,1.83,0],[cx,cy,cz],.12,wood)
      for (let i=0;i<55;i++) {
        const a = rand()*Math.PI*2
        const r = rand()
        const y = rand()*.55-r*.32
        const tone = Math.min(3,Math.max(0,Math.floor(y*4+rand()*1.6+.56)))
        part('rock',season.leaves[tone],cx+r*Math.cos(a),cy+y,cz+r*Math.sin(a),.26+rand()*.26,.17+rand()*.16,.34,rand()*.35,a)
      }
      if(index<2 || index>=5) {
        // Smaller sprays catch light around the perimeter of each crown.
        for(let j=0;j<165;j++) {
          const a=rand()*Math.PI*2, r=.5+rand()*.73, h=rand()*.95-.29*r
          const tint = season.leaves[Math.min(3,1+Math.floor((h+.3)*2.48))]
          part('blade',tint,cx+r*Math.cos(a),cy+h-.19,cz+r*Math.sin(a),.075,.046,.108,rand()*3,a,rand()*3)
        }
      }
      for (let j=0;j<(index===1 ? 0 : 9);j++) {
        const a = rand()*Math.PI*2
        const length = 4+Math.floor(rand()*8)
        for(let k=0;k<length;k++) {
          part('blade',season.leaves[(j+k)%4],cx+Math.cos(a)*.86+.07*Math.sin(k*.66),cy-.105*k,cz+Math.sin(a)*.86,.057,.128,.049,0,a,k%2 ? .6 : -.6)
        }
      }
    }
    const tree = assemble(root,1)
    if(index===0 && scale>1) {
      for(let i=0;i<6;i++){
        const length = [.45,.83,.54,1.06,.66,.96][i]
        const colour = ['#64d5ef','#eb4768','#ffd591','#84b9f3','#ff8763','#c979a2'][i]
        part('pole','#772342',0,-length/2,0,.012,length,.012)
        part('ball',colour,0,-length,0,.145,.14,.145)
        part('pole','#ffcb73',0,-length-.074,0,.131,.028,.131)
        part('ball','#fff5d0',-.045,-length+.055,.119,.032,.032,.025)
        part('pole','#7e3757',0,-length-.19,0,.01,.17,.01)
        part('box',colour,0,-length-.42,0,.094,.32,.013,0,0,-.09)
        const chime = assemble(tree)
        chime.position.set(-1.88+i*.56,2.56+(i>1 ? .34 : 0),.78+.36*Math.sin(i*.64))
        chimes.push(chime)
      }
    }
    tree.position.set(x,.48,z)
    tree.scale.setScalar(scale)
    contact(root,x,.544,z,1.36*scale,1.12*scale)
    return tree
  }
  const willow = tree(-2.48,-.38,1.08)
  tree(3.86,-.97,.62)
  for (let i=0;i<80;i++) {
    const a = rand()*Math.PI
    const h = .2+rand()*.72
    part('blade',winter ? '#c6e6e8' : '#8d9e42',4.22+Math.cos(a)*rand()*.69,.53+h/2,.52+Math.sin(a)*rand(),.036,h*.63,.036,.17,0,rand()*.56-.28)
  }
  const reeds = assemble(root,5)
  // Paired red paper decorations hanging under the west eave.
  part('pole','#8b281c',0,-.54,0,.012,1.08,.012)
  for(let row=0;row<5;row++) for(const side of [-1,1]){
    const y=-.2-.173*row
    part('pole','#db3021',side*.086,y,0,.049,.207,.049,0,0,side*.66)
    part('pole','#ffc04b',side*.133,y-.061,0,.05,.027,.05,0,0,side*.66)
  }
  part('ball','#f7b542',0,-1.09,0,.044,.059,.044)
  const garland = assemble(root,9)
  garland.position.set(-.475,3.09,-.64)
  part('pole',stone,2.83,.99,1,.107,.91,.107)
  part('cone',stone,2.83,.69,1,.33,.28,.33)
  part('box',stone,2.83,1.31,1,.54,.11,.54)
  part('cone',roof,2.83,1.91,1,.44,.32,.44)
  part('ball',cream,2.83,2.11,1,.08,.12,.08)
  const lantern = assemble(root,4)
  const lamp = new T.Mesh(new T.BoxGeometry(.37,.42,.37),new T.MeshStandardMaterial({color:'#efd29a'}))
  lamp.position.set(2.83,1.55,1)
  const glow = new T.PointLight('#ff9d31',0,4)
  glow.position.copy(lamp.position)
  const lampHalo = halo(lamp,1.25)
  contact(root,2.83,.544,1,.67,.57)
  lantern.add(lamp,glow)

  // Strawberry shortcake on a footed plate, with separately animated flames.
  part('pole',timber,0,.27,0,.11,.54,.11)
  part('pole',gold,0,.05,0,.37,.07,.37)
  part('pole',gold,0,.56,0,.57,.061,.57)
  for(let layer=0;layer<2;layer++){
    const r=layer ? .305 : .48, y=.73+layer*.29
    part('pole','#ffe2b1',0,y,0,r,.28,r)
    part('pole','#cf3655',0,y,0,r+.004,.066,r+.004)
    part('pole','#fffaf2',0,y+.12,0,r+.017,.095,r+.017)
    for(let j=0;j<14;j++){
      const a=j*Math.PI/7
      part('ball',j%2 ? '#f6383f' : '#fff7e2',Math.cos(a)*(r-.055),y+.195,Math.sin(a)*(r-.055),.056,.073,.056)
    }
  }
  for(let i=-1;i<=1;i++) part('pole',i ? '#ed6095' : '#55bed1',i*.143,1.34,0,.035,.32,.035)
  const cake=assemble(root,10)
  cake.position.set(-1.56,.55,.63)
  for(let i=-1;i<=1;i++) part('blade','#ffb11f',i*.143,.103,0,.051,.112,.051)
  const flames=assemble(cake)
  flames.position.y=1.49
  const candleHalo=halo(flames,.75)
  const candle=new T.PointLight('#ff9021',1.4,1.9)
  candle.position.y=.19
  flames.add(candle)

  part('pole','#195947',0,0,0,.39,.048,.39)
  part('pole',gold,0,.034,0,.36,.031,.36)
  part('pole','#40aa8e',0,.056,0,.313,.023,.313)
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4
    part('blade',cream,.156*Math.sin(a),.077,.156*Math.cos(a),.059,.016,.118,0,a)
  }
  const pad=assemble(root,12)
  boardwalk.getPointAt(jumpPoint,pad.position)

  const deck = walkway(winter)
  root.add(deck)
  planks.forEach((p,i)=>{
    const tangent = planks[Math.min(i+1,planks.length-1)].clone().sub(planks[Math.max(0,i-1)]).normalize()
    const turn = Math.atan2(tangent.x,tangent.z)
    for(const side of [-1,1]){
      const x = p.x+side*tangent.z*.48, z = p.z-side*tangent.x*.48
      part('box','#79543f',x,.456,z,.122,.103,.33,0,turn)
      part('pole','#776457',x,.595,z,.016,.009,.016)
      if(i%6===0 || i===planks.length-1) {
        part('pole','#684939',x,.21,z,.081,.57,.081)
        part('pole','#b38a5c',x,.328,z,.09,.054,.09)
      }
    }
  })
  assemble(deck)

  // Leave a channel for the koi and open water between uneven clusters.
  const beds = [[-6.6,2.3,2.44],[-4.7,5.9,2.38],[-1.35,5.04,1.63],
    [1.9,7.44,2.6],[4.34,2.85,1.36],[7.4,1.05,2.15],[8.37,6.93,2.2],
    [-5.6,-3.9,1.82],[3.8,-4.42,2.2],[-1.3,-5.15,1.35],[-8,-.76,1.8]]
  const pads:{x:number,z:number,r:number}[] = []
  const buds:{x:number,y:number,z:number}[] = []
  const greens = winter ? ['#43898e','#6ab2b1','#94d4c9','#c7efdf'] : ['#246048','#498452','#82af59','#a2bd5b']
  for(const [cx,cz,radius] of beds){
    for(let i=0;i<96;i++){
      const a = rand()*Math.PI*2, d = Math.sqrt(rand())*radius
      const x = cx+d*Math.sin(a), z = cz+d*Math.cos(a), r = .21+rand()*.47
      if((x/5.57)**2+(z/3.78)**2<1 || ((x+3.5)/1.83)**2+((z-3.65)/1.12)**2<1) continue
      if(planks.some(p=>(x-p.x)**2+(z-p.z)**2 < (.62+r*.88)**2)) continue
      if(Math.abs(Math.hypot((x+3.65)/3,(z-5.66)/1.93)-1)<(.73+r)/2) continue
      if(pads.some(p=>(x-p.x)**2+(z-p.z)**2 < ((r+p.r)*.81)**2)) continue
      pads.push({x,z,r})
      const raised = rand()>.43
      const y = raised ? .19+rand()*.51 : .028
      const tilt = raised ? .59 : .08
      const colour = greens[Math.floor(rand()*4)]
      part('leaf',colour,x,y,z,r,r,r,(rand()-.5)*tilt,a,(rand()-.5)*tilt)
      part('pole','#39785a',x,y/2,z,.016,y+.031,.016)
      if(rand()<.155) {
        const h = y+.22+rand()*.19
        branch([x,0,z],[x+.12,h,z+.06],.015,'#548550')
        buds.push({x:x+.12,y:h,z:z+.06})
      }
    }
  }
  const foliage = assemble(root,3)
  const lotus = buds.map(({x,y,z},i)=>{
    for(let j=0;j<15;j++){
      const a = j*2.4, outer = j<9, r = outer ? .129 : .074
      const colour = outer ? (i%3 ? '#ff7196' : '#fff4ea') : (i%3 ? '#ffd7de' : '#fffad5')
      part('blade',colour,Math.sin(a)*r,outer ? .068 : .123,Math.cos(a)*r,.086,.17,.047,outer ? 1.1 : .59,a)
    }
    part('ball','#ffbc31',0,.152,0,.068,.048,.068)
    const flower = assemble(foliage)
    flower.position.set(x,y,z)
    return {flower,y,open:i%3===0}
  })
  const fish = Array.from({length:5},(_,i)=>{
    const colour = i%2 ? '#ff7847' : '#fff3da'
    part('ball',colour,0,0,0,.29,.075,.102)
    part('ball','#f29c46',.085,.032,0,.09,.065,.101)
    part('blade',colour,-.31,0,0,.14,.033,.12)
    return assemble(root,2)
  })
  // White cranes face along +X. Wings pivot at the shoulders.
  const birds = Array.from({length:8},(_,i)=>{
    const ivory = '#fffaf0', ink = '#293350'
    part('ball',ivory,0,0,0,.22,.072,.076)
    branch([.11,.02,0],[.29,.085,0],.034,ivory)
    part('ball',ivory,.3,.088,0,.063,.05,.05)
    part('ball','#dc5945',.312,.119,0,.042,.029,.038)
    part('blade','#e09c36',.417,.082,0,.1,.019,.021)
    for(const side of [-1,1]) branch([-.11,-.02,side*.03],[-.37,-.043,side*.043],.009,ink)
    const bird = assemble(root,5)
    bird.scale.setScalar(i<5 ? .94 : .72)
    const wings = [-1,1].map(side=>{
      part('blade',ivory,0,.026,side*.21,.164,.043,.31,-side*.19)
      for(let j=0;j<5;j++) {
        part('blade',j<3 ? ink : ivory,-.18+j*.065,.055,side*(.39+j*.037),.066,.026,.188,side*.13,side*(j*.12-.59))
      }
      return assemble(bird)
    })
    return {bird,wings}
  })
  const drift = index<2 || index>=5 ? driftingLeaves(index===1 || index===5,rand) : null
  if(drift) root.add(drift.leaves)
  // Stone wishing well, spindle and bucket.
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    for(let j=0;j<3;j++) {
      const b=a+j*.26
      part('box',j===2 ? cream : stone,.42*Math.sin(b),.1+j*.18,.42*Math.cos(b),.217,.17,.14,0,b)
    }
  }
  for(const x of [-.43,.43]) part('box',timber,x,.77,0,.075,1,.075)
  part('pole',timber,0,1.17,0,.061,1.1,.061,0,0,Math.PI/2)
  part('pole','#377893',0,.32,0,.36,.03,.36)
  part('pole',gold,0,.94,0,.013,.46,.013)
  part('pole',timber,0,.71,0,.107,.16,.107)
  const well=assemble(root,13)
  well.position.set(-3.68,.54,.83)
  part('pole',gold,0,0,0,.091,.033,.091)
  const coin=assemble(well)
  // Fan of eye-spotted feathers.
  part('ball','#08726b',0,.31,0,.18,.26,.21)
  part('ball','#0659a7',0,.56,.14,.098,.29,.104)
  part('ball','#127dc4',0,.83,.16,.126,.119,.121)
  part('cone',gold,0,.8,.32,.057,.16,.057,Math.PI/2)
  for(const x of [-1,1]){
    part('pole',gold,x*.07,.11,0,.017,.22,.018)
    part('ball','#071b31',x*.077,.845,.252,.022,.022,.022)
    part('blade','#0c8278',x*.033,.99,.16,.022,.104,.026,0,0,-x*.29)
  }
  const peacock=assemble(root,15)
  peacock.position.set(3.66,.56,.84)
  for(let i=-9;i<=9;i++){
    const a=i*.156
    for(const [r,w,h,c,z] of [[.65,.102,.652,'#149974',0],[1.1,.093,.148,gold,.042],[1.1,.069,.109,'#55f6ce',.07],[1.1,.048,.074,'#193fa0',.1]] as const)
      part('ball',c,Math.sin(a)*r,Math.cos(a)*r,z,w,h,.046,0,0,-a)
  }
  const fan=assemble(peacock)
  fan.position.set(0,.21,-.17)
  if (index === 5) {
    // Wheat along both sides of the family path.
    for (const side of [-1,1]) for (let i=0;i<65;i++) {
      const x=side*(1.55+rand()*1.45), z=.97+rand()*.39
      const y=.84+rand()*.43, lean=rand()*.24-.12
      branch([x,.54,z],[x+lean,y,z],.012,'#bc812b')
      part('blade',i%3 ? '#ffcf58' : '#fff1ae',x+lean,y,z,.045,.16,.04,0,0,-lean*2)
    }
    assemble(root)
  }
  if (index === 6) {
    // A silk mandap behind the path, open towards the lake.
    for (const x of [-1.05,2.05]) for (const z of [.58,1.31]) {
      part('pole','#a51b42',x,1.54,z,.075,2,.075)
      for (const y of [.64,.8,2.29,2.43]) part('pole',gold,x,y,z,.12,.09,.12)
      for (let i=0;i<28;i++) {
        part('ball',i%4 ? '#ffae20' : '#fff2ce',x+.086*Math.cos(i),.84+i*.055,z+.086*Math.sin(i),.055,.055,.055)
      }
    }
    part('box','#ba204c',.5,2.51,.95,3.46,.15,1.12)
    part('box',gold,.5,2.6,.95,3.5,.05,1.15)
    for (let i=0;i<=90;i++) {
      const x=-1.05+3.1*i/90
      const sag=Math.abs(Math.sin(i*Math.PI/30))
      part('ball',i%3 ? '#ff9d17' : '#fff1bc',x,2.45-.28*sag,1.53,.049,.055,.049)
      part('ball',i%4 ? '#fc5576' : '#fff8dc',x,2.58,1.54,.065,.08,.07)
      if (i%15===0) part('cone',gold,x,2.34-.28*sag,1.53,.08,.14,.08)
    }
    assemble(root)
  }
  const family = new T.Group()
  root.add(family)
  const people = chapters[chapter].map(({x,size,outfit,colour,skirt})=>{
    const dress = skirt || outfit === 'dress'
    const hair = '#302035'
    const skin = '#d89468'
    const person = new T.Group()
    person.position.x = x*.009
    person.scale.setScalar(size)
    family.add(person)
    contact(person,0,0,0,.31,.2)
    for(const side of [-1,1]) {
      part('pole',hair,side*.069,.16,0,.047,.29,.045)
      part('ball','#452c34',side*.069,.047,.027,.062,.05,.096)
    }
    const legs = assemble(person)
    part('cone',colour,0,.383,0,dress ? .202 : .146,.422,.134)
    part('ball',outfit === 'school' ? '#f9f0df' : colour,0,.534,0,.142,.17,.103)
    for (const side of [-1,1]) {
      part('pole',colour,side*.152,.459,0,.041,.219,.043,0,0,side*.23)
      part('ball',skin,side*.18,.342,0,.044,.055,.043)
    }
    part('ball',skin,0,.805,.022,.159,.168,.145)
    part('ball',hair,0,.875,-.016,.178,.147,.169)
    for (const side of [-1,1]) part('ball',hair,side*.063,.81,.154,.013,.019,.012)
    if (dress) {
      part('ball',hair,-.105,.731,-.077,.107,.152,.103)
      part('ball','#ffca73',-.149,.852,.05,.041,.043,.039)
    }
    if (outfit==='bride' || outfit==='groom') {
      part('pole','#ffd185',0,.21,0,dress ? .195 : .144,.041,.134)
      for(let i=0;i<9;i++) part('ball',i%2 ? '#ffb52e' : '#fff1dd',(i-4)*.026,.485+(i-4)**2*.009,.109,.028,.028,.028)
    }
    if (outfit==='school') part('box',colour,0,.481,-.139,.24,.26,.125)
    if (index===4 && outfit==='child') {
      part('pole',timber,.28,.77,.08,.017,.92,.017)
      branch([.18,.34,.04],[.28,.36,.08],.025,skin)
      part('cone','#ffa920',.28,1.18,.08,.45,.23,.45)
      part('ball',gold,.28,1.32,.08,.044,.052,.044)
    }
    if (index===6 && outfit==='groom') {
      part('ball','#a21533',0,.955,0,.196,.127,.185)
      part('pole',gold,0,.941,0,.195,.034,.19,0,0,.12)
      part('blade','#fff2cc',.06,1.09,.143,.049,.128,.025,0,0,-.35)
    }
    if (index===6 && outfit==='bride') {
      part('ball',colour,0,.92,-.066,.2,.161,.17)
      part('cone',colour,0,.74,-.158,.245,.51,.095)
      part('ball',gold,0,.895,.163,.026,.046,.023)
    }
    const body = assemble(person)
    const hand=new T.Group()
    body.add(hand)
    hand.position.set(.18,.36,.035)
    return {person,offset:person.position.x,body,legs,hand}
  })
  family.position.set(0,.6,1.78)
  const hero=people.find(p=>p.offset===0)!
  const bouquet=Array.from({length:5},(_,i)=>{
    const x=(i-2)*.074
    branch([0,0,0],[x,.21,.08],.011,'#47873b')
    for(let j=0;j<5;j++)part('ball',['#fc5272','#fff8d2','#ee9efa','#ffa038','#ff6674'][i],x+.044*Math.sin(j*1.26),.21+.044*Math.cos(j*1.26),.085,.037,.037,.025)
    part('ball',gold,x,.21,.11,.031,.031,.021)
    return assemble(hero.hand)
  })
  const butterfly=new T.Group()
  root.add(butterfly)
  const wings=[-1,1].map(side=>{
    part('ball','#ff9e22',side*.073,.066,0,.077,.103,.016,0,0,-side*.48)
    part('ball','#a83622',side*.051,-.026,0,.051,.058,.014)
    part('ball',cream,side*.101,.105,.015,.021,.024,.009)
    return assemble(butterfly)
  })
  return {root,hero,terrain,meadow,well,coin,fan,peacock,butterfly,wings,bouquet, garland, drift, chimes, family, people, bell, willow, reeds, lotus, lamp, glow, fish, birds,
    pad,flames,candleHalo,candle,
    hearth, lanternPaper, halos, lampHalo}
}
