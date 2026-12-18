import { mount, ease, range, choose, fmt, clamp } from '../shared/motion-core.js'
import { spring, measure } from './physics.js'

const presets=[[220,28,1],[300,18,1],[180,18,3],[120,48,1],[420,5,1]]
const names=['利落','轻弹','厚重','黏滞','强烈回弹','自定义']
const lessons=[
  ['刚度','弹簧越硬，起步就越快吗？','只把刚度从 80 提到 400。看前 100 毫秒，B 受到更强的拉力，也更容易冲过终点。',[80,18,1],[400,18,1],0,.1],
  ['阻尼','怎样让按钮少弹几次？','刚度和质量相同，阻尼从 5 提到 45。A 来回摆动，B 的振动被压住了。按住再松开。',[300,5,1],[300,45,1],0,.1],
  ['质量','同样的力，满杯为什么起步更缓？','两杯同时开始，只把质量从 0.5 提到 3。B 的初始加速度更小，停稳也需要更久。',[180,18,.5],[180,18,3],0,.08],
  ['中断','途中折返，为什么还会往前冲？','180 毫秒时目标从 100% 切回 0%。A 从当前位置重启 650 毫秒缓动，B 继承速度。切到速度图看折点，也可直接点击轨道改目标。',[220,24,1],[220,24,1],0,.2]
]
function restart(x,goal){
  const fn=ease([.23,1,.32,1],650)
  return t=>{
    const p=fn(t)
    return {x:x+(goal-x)*p.x,v:(goal-x)*p.v}
  }
}
const describe=([k,c,m])=>'刚度 '+k+' · 阻尼 '+c+' · 质量 '+m
let cache
mount({
  guide:[[0,'吸附控件想更快到位，增大刚度并补阻尼。'],[1,'按钮回复可从接近临界阻尼开始。'],[2,'增加质量表现厚重感，搭配阻尼减少振荡。'],[3,'拖动时改目标，保留速度可以避免突然反向。']],
  use:['相同拉伸量下，弹簧越硬，初始加速度越大。吸附滑块需要留出回弹空间。','阻尼小容易反复振荡，过大会拖慢回复。长按购物按钮再松开。','刚度、阻尼和初始拉伸量一致。满杯起步较慢，却可能先冲到目标，再回摆。首次到达和最终停稳是两件事。','这里比较固定时长重启与保留速度两种具体做法。点击局部慢放，留意方向箭头。'],
  spring:true,title:'弹簧实验室',name:'Spring',lessons,scenes:['吸附滑块','购物按钮','玻璃杯','惯性滑块'],
  scene:i=>[5,4,6,5][i],
  tip:'A 保留本关参照。点击轨道改目标，或拖动球后松手。调整参数会重建标准对比。到达指首次进入目标 ±0.4%，停稳还要求此后速度不超过每秒 2% 行程。',
  init:i=>({a:lessons[i][3],b:[...lessons[i][4]]}),
  build(s,i){
    const interrupt=i===3
    const goal=s.live?.goal??(interrupt?0:1)
    const metrics=[],bounds=[]
    const tracks=[s.a,s.b].map((params,j)=>{
      const key=JSON.stringify([params,i,s.live])
      if(!j&&key===cache?.key){metrics.push(cache.m);bounds.push(...cache.bounds);return cache.fn}
      const follow=({x,v},target)=>interrupt&&!j?restart(x,target):spring(params,x,v,target)
      const cut=interrupt&&!s.live?180:0
      const out=follow(s.live?.from[j]??{x:0,v:0},cut?1:goal)
      const back=cut?follow(out(cut),goal):out
      const fn=t=>t<cut?out(t):back(t-cut)
      const m=measure(back,goal,interrupt&&!j?null:params,interrupt&&!j?650:30000)
      m.settle+=cut
      metrics.push(m)
      const ext=[out(0).x,back(0).x,...m.turns.map(t=>back(t).x)]
      bounds.push(...ext)
      if(!j)cache={key,fn,m,bounds:ext}
      return fn
    })
    const ms=Math.max(600,Math.ceil(Math.max(...metrics.map(m=>m.settle??24000))/50)*50)
    const labels=interrupt?['重启缓动','保留速度']:['A','B'].map((_,j)=>{
      const p=j?s.b:s.a
      return s.b.every((v,n)=>n===i||v===s.a[n])?lessons[i][0]+' '+p[i]:p.map(fmt).join(' / ')
    })
    const cut=interrupt&&!s.live?180:0
    const detail=metrics.map((m,j)=>{
      const lead=cut?`折返速度 ${fmt(tracks[j](179.999).v)} → ${fmt(tracks[j](180).v)} /s`:
        `到达 ${fmt(m.first)} ms · 过冲 ${fmt(m.peak*100)}%`
      return `${'AB'[j]}　${lead} · 停稳 ${fmt(m.settle)} ms`
    }).join('\n')
    const [k,c,m]=s.b,z=c/(2*Math.sqrt(k*m))
    const diag=Math.abs(z-1)<1e-8?'临界阻尼 · 静止起步时不振荡':z<1?'欠阻尼 · 可能反复回弹':'过阻尼 · 回复较缓'
    const turn=cut&&tracks[1](cut).v>0&&metrics[1].turns.length?cut+metrics[1].turns[0]:null
    const low=tracks[1](cut).x,high=turn?tracks[1](turn).x:low
    return {ms,tracks,labels,cut,goal,bounds,metrics,turn:high-low>1e-8?turn:null,low,high,stats:'B　'+describe([k,fmt(c),m])+(cut?' · 180 ms 折返':' · 目标 '+fmt(goal*100)+'%'),detail:detail+'\n阻尼比 ζ = '+z.toFixed(4)+' · '+diag}
  },
  editor(s){
    const found=presets.findIndex(v=>String(v)===String(s.b))
    return choose('preset','弹簧 B',names,found<0?5:found)+
      range('k','刚度',s.b[0],40,600,5)+range('c','阻尼',s.b[1],4,70,1)+'<button id="critical">设为临界阻尼</button>'+range('m','质量',s.b[2],.4,4,.1)
  },
  sync(s,$){
    const [k,c,m]=s.b,n=presets.findIndex(v=>String(v)===String(s.b))
    $('preset').value=n<0?5:n
    $('critical').disabled=2*Math.sqrt(k*m)>70
    $('critical').textContent=$('critical').disabled?'临界值超过 70，降低刚度或质量':'设为临界阻尼'
    $('c').step=Number.isInteger(c)?1:'any'
    s.b.forEach((v,i)=>{
      const el=$('kcm'[i]);el.value=v
      el.previousElementSibling.querySelector('output').textContent=+v.toFixed(5)
    })
  },
  change(s,k,v){
    if(k==='critical'){s.b[1]=2*Math.sqrt(s.b[0]*s.b[2]);delete s.live;return}
    if(k==='c')v=Math.round(v)
    delete s.live
    if(k==='preset'){if(presets[v])s.b=[...presets[v]]}
    else s.b['kcm'.indexOf(k)]=v
  },
  interact({$,get,seek,play,update,display,lock}){
    let drag
    const stage=$('stage')
    function start(from,goal){
      lock(get().domain.bounds)
      get().state.live={from,goal,press:get().scene&&get().index===1}
      update(0,false)
      play()
    }
    const snap=()=>get().model.tracks.map(fn=>fn(get().at))
    stage.onkeydown=e=>{
      if(e.target.closest('.press')&&[' ','Enter'].includes(e.key)){
        e.preventDefault()
        if(!drag&&!e.repeat){drag={press:true,key:e.key};start(snap(),0)}
      }
    }
    stage.onkeyup=e=>{if(drag?.key===e.key)release(e)}
    stage.onfocusout=()=>{if(drag?.key)release({})}
    stage.onpointerdown=e=>{
      if(drag||!e.isPrimary||e.button!==0)return
      const {index,at,free,scene,model,domain}=get()
      const press=scene&&index===1&&e.target.closest('.press')
      if(!press&&(scene||(!free&&index!==3)))return
      const lane=e.target.closest('.lane')
      if(!lane)return
      const from=model.tracks.map(fn=>fn(at))
      const rail=lane.querySelector('.rail'),{left,width}=rail.getBoundingClientRect()
      const pos=x=>((x-left)/width*100-domain(0))/(domain(1)-domain(0))
      stage.setPointerCapture(e.pointerId)
      if(press){
        drag={press:true}
        start(from,0)
      }else if(e.target.classList.contains('ball')){
        seek(at)
        const j=+rail.id.slice(-1)
        drag={pos,from,j,start:pos(e.clientX),last:from[j].x,samples:[{x:from[j].x,t:e.timeStamp}],goal:model.goal,model}
      }else drag={click:true,pos,x:e.clientX,y:e.clientY}
    }
    stage.onpointermove=e=>{
      if(!drag||drag.press||!stage.hasPointerCapture(e.pointerId))return
      if(drag.click){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6)drag.moved=true;return}
      const {pos,from,j,start,samples}=drag
      const [l,r]=get().domain.bounds
      const dx=clamp(pos(e.clientX)-start,l-Math.min(...from.map(p=>p.x)),r-Math.max(...from.map(p=>p.x)))
      const x=from[j].x+dx
      drag.last=x
      samples.push({x,t:e.timeStamp})
      while(samples.length>1&&e.timeStamp-samples[0].t>90)samples.shift()
      const dt=e.timeStamp-samples[0].t
      display(from.map(p=>({x:p.x+dx,v:dt?clamp(1000*(x-samples[0].x)/dt,-6,6):0})))
    }
    function release(e){
      if(!drag)return
      const {last,samples,goal,press,model,from,j,click,moved,pos,x,y}=drag
      drag=null
      if(click){
        if(!moved&&e.type==='pointerup'&&Math.hypot(e.clientX-x,e.clientY-y)<7)start(snap(),clamp(pos(e.clientX)))
        return
      }
      if(press){
        const {model,at}=get()
        start(model.tracks.map(fn=>fn(at)),1)
        return
      }
      display(null)
      if(model!==get().model||last===from[j].x&&samples.length<2||e.type!=='pointerup')return
      const end=samples.at(-1),dt=e.timeStamp-samples[0].t
      const v=dt>0&&e.timeStamp-end.t<65?clamp(1000*(end.x-samples[0].x)/dt,-6,6):0
      lock(get().domain.bounds)
      start(from.map(p=>({x:p.x+last-from[j].x,v})),goal)
    }
    stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=release
    window.addEventListener("blur",()=>release({}))
    return ()=>{drag=null}
  },
  exports(s,i,model){
    const [k,c,m]=s.b
    const goal=s.live?.goal??1
    const {x,v}=s.live?.from[1]??{x:0,v:0}
    const task=i===3&&!s.live?'从 0 到 1，在 180ms 时切回 0':'目标设为 '+goal
    return {
      '复现 B':`// 一行程 = 100px，停稳容差 0.004 行程及 0.02 行程/秒
${spring.toString()}
const p = [${s.b.join(', ')}]
const out = spring(p, ${x}, ${v}, ${goal})
${model.cut?'const back = spring(p, out(180).x, out(180).v, 0)':''}
const start = performance.now()
function render(now) {
  const t = Math.min(${model.ms}, Math.max(0, now-start))
  const point = ${model.cut?'t < 180 ? out(t) : back(t-180)':'out(t)'}
  document.querySelector(".motion-b").style.transform = "translateX(" + point.x*100 + "px)"
  if (t < ${model.ms}) requestAnimationFrame(render)
}
render(start)`,
      Motion:`// 通用模板，终止阈值与中断行为取决于框架
import { animate } from "motion"
const transition = {
  type: "spring", stiffness: ${k}, damping: ${c}, mass: ${m}
}
animate(".card", { x: ${fmt(goal*100)} }, transition)${i===3&&!s.live?'\nsetTimeout(() => animate(".card", { x: 0 }, transition), 180)':''}`,
      '编程提示词':`起点 ${x}，初速度 ${v} 行程/秒。实现弹簧动效，${describe(s.b)}。${task}。用户中途改变目标时保留当前位置和速度，松手速度用最近的拖动采样计算。`,
      '运镜提示词':`起始位置 ${fmt(x*100)}%，初速度 ${fmt(v)} 行程/秒。${v!==0&&Math.sign(v)!==Math.sign(goal-x)?'先沿原方向滑行，再转向。':''}${goal>x?'沿轴推近':goal<x?'沿轴拉远':'保持目标位置'}，${task}。用${describe(s.b)} 的弹簧模拟相机惯性，保持产品刚性和背景稳定，停稳后定格。`
    }
  }
})
