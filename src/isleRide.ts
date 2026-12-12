import * as T from 'three'

// A single folded sheet, with a triangular centre fold and overlapping outer flaps.
export function paperBoat(){
  const points:number[]=[], shades:number[]=[]
  function triangle(color:string,a:number[],b:number[],c:number[]){
    points.push(...a,...b,...c)
    const rgb=new T.Color(color).toArray()
    shades.push(...rgb,...rgb,...rgb)
  }
  for(const side of [-1,1]){
    const bow=[side*1.22,.61,0]
    const bottom=[side*.68,-.035,0]
    for(const face of [-1,1]){
      const edge=[0,.28,face*.45], keel=[0,-.035,face*.24]
      triangle('#c3cfe0',bow,bottom,edge)
      triangle(side===face ? '#ffedd1':'#fffaf1',bow,edge,keel)
      triangle('#edc5a4',bow,keel,bottom)
      triangle('#f8c275',bow,edge,[0,.24,face*.449])
      triangle(face===side ? '#fff9ec':'#cee3ec',[0,.76,0],[side*.68,.14,0],[0,.14,face*.24])
    }
  }
  const paper=new T.BufferGeometry()
  paper.setAttribute('position',new T.Float32BufferAttribute(points,3))
  paper.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  paper.computeVertexNormals()
  const hull=new T.Mesh(paper,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,emissive:'#38302a'}))
  hull.userData.landmark=11
  hull.castShadow=hull.receiveShadow=true
  const seat=new T.Vector3()
  let angle=0, direction=-1, boarding=0
  const tau=Math.PI*2
  return {
    hull,
    steer(sign:number){direction=sign},
    reset(){angle=boarding=0;direction=-1},
    update(t:number,delta:number,ride:boolean,ready:boolean,reduced:boolean){
      const speed=reduced ? 1 : delta*1.24
      if(ride && ready){
        boarding=Math.min(1,boarding+speed)
        if(boarding===1) angle+=delta*direction*.55
      } else if(!ride){
        // Return on the shorter arc before stepping ashore.
        angle=Math.atan2(Math.sin(angle),Math.cos(angle))
        angle-=Math.sign(angle)*Math.min(Math.abs(angle),speed*1.65)
        if(!angle) boarding=Math.max(0,boarding-speed)
      }
      const x=Math.sin(angle), z=Math.cos(angle)
      hull.position.set(-3.65+3*x,.041+.035*Math.sin(2.2*t),5.66-1.93*z)
      hull.rotation.set(.06*Math.sin(2*t),Math.atan2(-1.93*x,3*z),.033*Math.cos(2.53*t),'YXZ')
      seat.set(.37,.154,.09).applyQuaternion(hull.quaternion).add(hull.position)
      return boarding
    },
    seat,
  }
}
