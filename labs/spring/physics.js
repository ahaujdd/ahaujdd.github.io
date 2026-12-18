// Exact solution of m x'' + c x' + k (x - goal) = 0. Time input in ms.
export function spring([k,c,m],x=0,v=0,goal=1){
  const a=c/(2*m), d=a*a-k/m, b=Math.sqrt(Math.abs(d))
  const u=x-goal, z=v+a*u
  return ms=>{
    const t=ms/1000
    let C,S
    if(Math.abs(d)<1e-9){
      C=Math.exp(-a*t)
      S=t*C
    }else if(d<0){
      C=Math.exp(-a*t)*Math.cos(b*t)
      S=Math.exp(-a*t)*Math.sin(b*t)/b
    }else{
      const left=Math.exp((-a+b)*t),right=Math.exp((-a-b)*t)
      C=(left+right)/2
      S=(left-right)/(2*b)
    }
    return {x:goal+u*C+z*S,v:v*C-(a*v+k/m*u)*S}
  }
}

// Zeros of an exponentially damped sinusoid (or its real-root equivalent).
// initial is the function value, slope its derivative at t=0.
function zeros(initial,slope,a,d,limit){
  const z=slope+a*initial, b=Math.sqrt(Math.abs(d)), times=[]
  if(!initial&&!slope)return times
  if(d < -1e-9){
    let angle=Math.atan2(-initial*b,z)
    if(angle<=0)angle+=Math.PI
    for(;angle*1000/b<limit;angle+=Math.PI)times.push(angle*1000/b)
  }else{
    const t=(Math.abs(d)<=1e-9?-initial/z:Math.atanh(-initial*b/z)/b)*1000
    if(t>0&&t<limit)times.push(t)
  }
  return times
}
function cross(fn,key,value,l,r){
  const rising=fn(l)[key]<value
  for(let j=0;j<36;j++){
    const mid=(l+r)/2
    if((fn(mid)[key]<value)===rising)l=mid
    else r=mid
  }
  return (l+r)/2
}
export function measure(fn,goal,params,limit=30000){
  const {x,v}=fn(0),dir=Math.sign(goal-x)||Math.sign(v)||1
  let turns=[],speedTurns=[]
  if(params){
    const [k,c,m]=params,a=c/(2*m),d=a*a-k/m
    const acc=-2*a*v-k/m*(x-goal)
    turns=zeros(v,acc,a,d,limit)
    speedTurns=zeros(acc,-2*a*acc-k/m*v,a,d,limit)
  }
  // Each interval between two extrema is monotone. Test both tolerance
  // boundaries even when a whole pass through the band takes less than 1 ms.
  let first=Math.abs(x-goal)<=.004?0:null,settle=0,peak=0
  for(const [key,center,eps,points] of [['x',goal,.004,turns],['v',0,.02,speedTurns]]){
    let l=0,left=fn(0)[key]-center
    for(const r of [...points,limit]){
      const right=fn(r)[key]-center
      if(key==='x'){
        peak=Math.max(peak,right*dir)
        if(first===null&&Math.sign(left)*right<=eps)
          first=cross(fn,key,center+Math.sign(left)*eps,l,r)
      }
      if(Math.abs(left)>eps&&Math.abs(right)<=eps)
        settle=Math.max(settle,cross(fn,key,center+Math.sign(left)*eps,l,r))
      if(r===limit&&Math.abs(right)>eps)settle=Infinity
      l=r
      left=right
    }
  }
  return {first,peak,settle,turns,speedTurns}
}
