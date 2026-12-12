import * as T from 'three'

// One depth-aware pass keeps the island sharp and softens the distant ridges.
// The reflected camera still sees the actual geometry, without lens artifacts.
export function createLens(renderer:T.WebGLRenderer) {
  const target=new T.WebGLRenderTarget(1,1,{
    type:renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture:new T.DepthTexture(1,1),
  })
  const uniforms={
    view:{value:target.texture}, depthMap:{value:target.depthTexture},
    pixel:{value:new T.Vector2()}, source:{value:new T.Vector3()},
    focus:{value:0}, night:{value:false}, clip:{value:new T.Vector2()},
  }
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec2 coords;
      void main(){coords=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      uniform sampler2D view,depthMap;
      uniform vec2 pixel,clip;
      uniform vec3 source;
      uniform float focus;
      uniform bool night;
      varying vec2 coords;
      float distanceAt(vec2 uv){
        float z=texture2D(depthMap,uv).r;
        return clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
      }
      float ghost(vec2 p,float r){
        float d=length(p)/r;
        return (1.-smoothstep(.78,1.,d))*(.33+.67*d*d);
      }
      void main(){
        float depth=distanceAt(coords);
        float blur=smoothstep(focus+9.,focus+31.,depth)*(1.-smoothstep(focus+60.,focus+86.,depth));
        blur+=2.3*(1.-smoothstep(3.,5.,depth));
        vec3 c=texture2D(view,coords).rgb;
        vec2 d=pixel*(.48+blur*1.1)*max(1.,.0008/pixel.y);
        vec3 soft=(texture2D(view,coords+d).rgb+texture2D(view,coords-d).rgb+
          texture2D(view,coords+vec2(d.x,-d.y)).rgb+texture2D(view,coords+vec2(-d.x,d.y)).rgb)*.25;
        c=mix(c,soft,.32+.32*blur)+max(soft-.8,vec3(0.))*.12;
        vec3 bloom=vec3(0.);
        for(int i=0;i<8;i++){
          float a=float(i)*2.4;
          bloom+=max(vec3(0.),texture2D(view,coords+pixel*vec2(cos(a),sin(a))*(4.+float(i)*1.6)).rgb-.81);
        }
        c+=min(bloom*.033,vec3(.31));
        vec2 ratio=vec2(pixel.y/pixel.x,1.);
        vec2 axis=(source.xy-.5)*ratio;
        vec2 p=(coords-.5)*ratio;
        if(source.z>0. && max(abs(source.x-.5),abs(source.y-.5))<.5){
          float show=smoothstep(source.z-7.,source.z-3.5,distanceAt(source.xy));
          if(!night){
            float shaft=0.;
            for(int i=1;i<=14;i++){
              vec2 q=mix(coords,source.xy,float(i)/15.);
              shaft+=smoothstep(focus+4.,focus+26.,distanceAt(q));
            }
            c+=vec3(1.,.78,.38)*.011*shaft*exp(-2.7*length(p-axis))*smoothstep(focus-3.,focus+1.,depth);
          }
          vec2 offset=p-axis;
          vec3 light=vec3(1.,.67,.27)*(.26*exp(-8.*length(offset))+
            .12*exp(-155.*abs(offset.y)-6.*abs(offset.x)));
          light+=vec3(.15,.6,.45)*.11*ghost(p+.61*axis,.048);
          light+=vec3(1.,.52,.25)*.09*ghost(p+.97*axis,.094);
          light+=vec3(.36,.61,1.)*.095*ghost(p-.41*axis,.022);
          c+=show*light*(night ? .13 : 1.);
        }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }))
  quad.frustumCulled=false
  const screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
  return {
    resize(w:number,h:number){
      target.setSize(w,h)
      uniforms.pixel.value.set(1/w,1/h)
    },
    draw(scene:T.Scene,camera:T.PerspectiveCamera,orb:T.Mesh,focus:number,night:boolean){
      renderer.setRenderTarget(target)
      renderer.render(scene,camera)
      renderer.setRenderTarget(null)
      uniforms.clip.value.set(camera.near,camera.far)
      uniforms.focus.value=focus
      uniforms.night.value=night
      const point=uniforms.source.value.copy(orb.position).applyMatrix4(camera.matrixWorldInverse)
      const depth=-point.z
      point.applyMatrix4(camera.projectionMatrix).multiplyScalar(.5).addScalar(.5)
      point.z=depth
      renderer.render(quad,screen)
    },
    dispose(){target.dispose();quad.geometry.dispose();quad.material.dispose()},
  }
}

export function lakeLife(){
  const group=new T.Group()
  const drops=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshStandardMaterial({
    color:'#91e8ff',emissive:'#347d92',metalness:.36,roughness:.12,transparent:true,opacity:.68,depthWrite:false,
  }),88)
  drops.frustumCulled=false
  const wings=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial({color:'#253642',fog:false}),36)
  wings.frustumCulled=false
  group.add(drops,wings)
  const pose=new T.Object3D()
  return {group,update(t:number,night:boolean){
    wings.material.color.set(night ? '#8fa2bd' : '#253642')
    pose.rotation.set(0,0,0)
    for(let i=0;i<drops.count;i++){
      const u=(t/(2.7+i%4)+i*.618)%1
      const a=i*2.4, r=4.7+3*Math.sin(i*31)**2
      pose.position.set(r*Math.sin(a)+.17*Math.sin(u*6+i),.02+u*(1.25+.62*Math.sin(i)),r*Math.cos(a)+.66)
      const s=(.022+.015*Math.sin(i*41)**2)*Math.sin(Math.PI*u)**.55
      pose.scale.set(s,1.32*s,s)
      pose.updateMatrix()
      drops.setMatrixAt(i,pose.matrix)
    }
    for(let i=0;i<18;i++){
      const a=t*.058+i*.023+3.14*Math.floor(i/9)
      const r=25+Math.abs(i%9-4)*.89
      const y=6.24+.44*Math.sin(t*.7+i)+Math.cos(i*23)*.62
      const flap=.73*Math.sin(t*5.7+i)+.2
      for(const side of [-1,1]){
        pose.position.set(r*Math.sin(a)+side*.17*Math.cos(a),y+.17*Math.sin(flap),-r*Math.cos(a)+side*.17*Math.sin(a))
        pose.scale.set(.24,.048,.091)
        pose.rotation.set(0,-a,side*flap)
        pose.updateMatrix()
        wings.setMatrixAt(i*2+(side+1)/2,pose.matrix)
      }
    }
    wings.instanceMatrix.needsUpdate=drops.instanceMatrix.needsUpdate=true
  }}
}
