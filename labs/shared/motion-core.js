import {sceneHTML,renderScene} from './scenes.js'
export const fmt = v=>Number(v.toFixed(2))
export const clamp = (v,a=0,b=1)=>Math.min(b,Math.max(a,v))
export function ease([a,b,c,d],ms) {
  const cubic=(t,q,r)=>t*(3*(1-t)*((1-t)*q+t*r)+t*t)
  const derivative=(t,p,q)=>3*((1-t)**2*p+2*t*(1-t)*(q-p)+t*t*(1-q))
  function slope(t){
    const dx=derivative(t,a,c),dy=derivative(t,b,d)
    if(dx>0)return dy/dx
    if(dy)return Math.sign(dy)*Infinity
    const ddx=c-2*a+t*(1+3*a-3*c),ddy=d-2*b+t*(1+3*b-3*d)
    if(ddx)return ddy/ddx
    if(ddy)return t===0?Math.sign(ddy)*Infinity:t===1?-Math.sign(ddy)*Infinity:null
    return (1+3*b-3*d)/(1+3*a-3*c)
  }
  return time=>{
    const x=clamp(time/ms)
    let l=0,h=1,t=x
    if(x>0&&x<1&&!(x===.5&&a===1&&c===0)){
      for(let i=0;i<42;i++){
        t=(l+h)/2
        if(cubic(t,a,c)<x)l=t
        else h=t
      }
    }
    const v=slope(t)
    return {x:cubic(t,b,d),v:time>ms?0:v===null?null:v*1000/ms}
  }
}
export const choose=(id,label,names,value)=>`<label>${label}<select id="${id}">${names.map((name,i)=>`<option value="${i}" ${name==='自定义'?'disabled':''} ${i===value?'selected':''}>${name}</option>`).join('')}</select></label>`
export const range=(id,label,v,min,max,step,unit='')=>`<label><span>${label}<output for="${id}">${v}${unit}</output></span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`
const $=id=>document.getElementById(id)
const buttons=(names,key)=>names.map((name,i)=>`<button data-${key}="${i}">${name}</button>`).join('')
const select=(key,i)=>document.querySelectorAll('[data-'+key+']').forEach(el=>el.setAttribute('aria-pressed',+el.dataset[key]===i))
const svg=(name,props)=>'<'+name+' '+Object.entries(props).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>'
const lanes=[0,1]
export function mount(app) {
  const {lessons,title,name}=app, spring=!!app.spring
  const other=spring?'Easing':'Spring'
  document.querySelector('main').innerHTML=`
    <header><div class="row wrap"><strong><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#828fff" stroke-width="2.6"><path d="M2 18C15 18 8 5 22 5M2 12C10 12 7 4 15 3M9 20C17 19 14 12 22 12"/></svg>${name} <span>${title}</span></strong>
    <a href="../${other.toLowerCase()}/">${other} ${spring?'缓动':'弹簧'} ↗</a></div></header>
    <div class="wrap content">
      <nav class="row"><div class="tabs">${buttons(lessons.map(([n],i)=>`<small>0${i+1}</small>${n}`),'lesson')}</div>
      <div class="group">${buttons(['闯关引导','自由实验'],'mode')}</div></nav>
      <h1 id="question"></h1>
      <div class="layout">
      <section class="viewer">
      <div class="row bar"><div class="group">${buttons(['轨道','实景'],'scene')}</div>
      <span id="stageLabel"></span><button id="trace" aria-pressed="true">等时残影</button></div>
      <div id="stage">${lanes.map(i=>`<div class="lane"><div class="row"><b><i>${'AB'[i]}</i><span id="name${i}"></span></b><output id="value${i}"></output></div>
      <div class="rail" id="rail${i}"><div class="marks"></div><div class="ball"></div></div><div class="demo" hidden></div></div>`).join('')}</div>
      <div id="focus"></div><div class="transport"><div class="row"><button class="primary" id="play"></button><input aria-label="进度" type="range" min="0" step="any" id="time"><output id="clock"></output></div>
      <div class="row sub"><div class="group">${buttons(['25%','50%','75%'],'seek')}</div>
      <button id="frame" title="前进一帧，按每秒 60 帧计算">+1 帧</button><select id="rate" aria-label="播放速度"><option value="1">1×</option><option value=".5">0.5×</option><option value=".25">0.25×</option></select><button id="loop" aria-pressed="false">循环</button></div></div>
      </section>
      <aside><div id="compact"></div>
      <section class="panel">
      <div class="row"><h2 id="chartTitle"></h2><div class="group">${buttons(['位移','速度'],'graph')}</div></div>
      <svg id="plot" viewBox="0 0 380 200" role="img" aria-label="A 虚线，B 实线，横轴为时间"><g id="paths"></g><line id="cursor" y1="14" y2="180"/>${lanes.map(i=>svg('circle',{id:'dot'+i,r:5})).join('')}<g id="handles"></g></svg>
      <div class="row legend"><span>┄ A　━ B</span><span id="unit"></span></div>
      <p id="stats"></p><div id="detail"></div></section>
      <section class="panel" id="tools" hidden><div class="row"><h2>调整参数</h2><button id="reset">还原参数</button><button id="all">全部重置</button></div><div id="fields"></div></section>
      </aside>
      <section class="panel lesson"><h2 id="caption"></h2><p id="hint"></p><div id="extras"></div>
      <div class="row"><button id="export">复制 B 的参数 ↗</button><button id="next"></button></div></section>
      </div>
      <details><summary>应用速查 · 什么时候用哪一种？</summary><div id="recap"></div></details>
    </div>
    <dialog><div class="row"><h2>带走 B 的动效</h2><button id="close">关闭</button></div><div id="formats"></div><pre tabindex="0"></pre><button class="primary" id="copy">复制内容</button></dialog>`

  let index=0, free=false, state, model, at=0, frame, prev, loop=false, scene=1, graph=0, x,y,domain
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  $('recap').innerHTML=app.guide.map(([i,text])=>`<p><button data-jump="${i}">${lessons[i][0]}</button>${text}</p>`).join('')+
  `<a href="../${other.toLowerCase()}/">${spring?'固定时长的侧栏、推镜和标题，试试 Easing →':'拖动、回弹或途中改目标，试试 Spring →'}</a>`
  let segment=null,rangeLock=null,dragValues=null,editFrame=0
  const labelSpeed=v=>v===null?'无定义':!Number.isFinite(v)?(v>0?'+∞':'−∞'):Math.abs(v)>=1000?v.toExponential(1):fmt(v)
  const command=(name,text)=>`<button data-act="${name}">${text}</button>`
  let preview=false
  function stop(){
    cancelAnimationFrame(frame)
    frame=0
    $('play').textContent=at>=model.ms?'↻ 重播':at>0?'▶ 继续':'▶ 播放'
  }
  function tick(now){
    if(segment){
      at=Math.min(segment.end,at+Math.max(0,now-prev)*segment.rate)
      prev=now
      draw(at)
      if(at>=segment.end){stop();segment=null}
      else frame=requestAnimationFrame(tick)
      return
    }
    at+=Math.max(0,now-prev)*Number($('rate').value)
    prev=now
    if(at>=model.ms && loop && at>=model.ms+350*Number($('rate').value))at=0
    draw(Math.min(at,model.ms))
    if(at>=model.ms&&!loop){at=model.ms;stop()}
    else frame=requestAnimationFrame(tick)
  }
  function play(start=0,part=null){
    segment=part
    stop()
    preview=false
    at=start
    prev=performance.now()
    $('play').textContent='Ⅱ 暂停'
    frame=requestAnimationFrame(tick)
  }
  function seek(t){
    segment=null
    preview=false
    at=clamp(t,0,model.ms)
    stop()
    draw(at)
  }
  function draw(t){
    $('time').value=t
    $('clock').textContent=Math.round(t)+' / '+model.ms+' ms'
    $('cursor').setAttribute('x1',x(t))
    $('cursor').setAttribute('x2',x(t))
    const goal=model.cut&&t<model.cut?1:model.goal??1
    if(model.cut){
      const b=model.tracks[1](t)
      const elapsed=t-model.cut, turns=model.metrics[1].turns
      const settled=t>=model.metrics[1].settle
      const phase=t<model.cut?'目标在右侧':settled?'已停稳':
        model.turn&&t<model.turn?'目标向左 · B 仍向右':
        model.turn&&Math.abs(t-model.turn)<.001?'首次速度归零':
        elapsed>=(turns[model.turn?1:0]??Infinity)?'回摆 · '+(b.v>0?'向右':'向左'):
        model.turn?'B 向左折返':'已向左 · 无前冲'
      $('stageLabel').textContent=phase
      if($('lens')){
        const scale=100/(model.high-model.low)
        const inside=t>=model.cut&&b.x>=model.low-1e-10&&b.x<=model.high+1e-10&&t<=model.turn+35
        $('lens').hidden=!inside
        $('lens').style.left=(inside?(b.x-model.low)*scale:0)+'%'
        $('lensText').textContent=fmt(t)+' ms · B '+fmt(100*b.x)+'%'+(inside?'':' · 区间外')
      }
    }
    model.tracks.forEach((fn,i)=>{
      const p=dragValues?.[i]??fn(t), rail=$('rail'+i), demo=rail.nextElementSibling
      $('value'+i).textContent=graph?labelSpeed(p.v)+' /s':fmt(p.x*100)+'%'
      $('dot'+i).setAttribute('cx',x(t))
      const cy=y(graph?p.v:p.x)
      $('dot'+i).style.display=dragValues||!Number.isFinite(cy)||cy<12||cy>183?'none':''
      if(Number.isFinite(cy))$('dot'+i).setAttribute('cy',cy)
      const mark=rail.querySelector('.goal')
      if(mark)mark.style.left=domain(goal)+'%'
      rail.lastElementChild.style.left=domain(p.x)+'%'
      if(scene)renderScene(demo,index+(spring?4:0),p,domain(p.x),domain(goal),goal)
    })
  }
  function plot(){
    const {ms,tracks}=model
    const samples=tracks.map(fn=>Array.from({length:501},(_,i)=>fn(i*ms/500)))
    const values=samples.flat().map(p=>p.x)
    const lo=Math.min(0,...values,...(model.bounds??[])),hi=Math.max(1,...values,...(model.bounds??[]))
    const [left,right]=rangeLock??[lo,hi]
    // Keep the original linear scale when a user retargets. Reserve a little
    // room for inertia on either side of the nominal endpoints.
    const margin=spring&&(index===3||free)?.13:0
    const productFit=Math.min(.96,.94/(.58*(1+.68*hi)))
    $('stage').style.setProperty('--fit',productFit)
    domain=v=>100*(margin+(1-2*margin)*(v-left)/(right-left))
    domain.bounds=[left,right]
    if(!spring&&index===3){
      for(const el of document.querySelectorAll('.d3'))if(!el.hidden)el.querySelector('.origin').style.left='calc(50% - '+el.querySelector('.wordmark').offsetWidth*.86+'px)'
    }
    const editor=free&&!spring&&!graph
    const speeds=samples.flat().map(p=>p.v).filter(Number.isFinite)
    const min=graph?Math.min(0,...speeds):editor?-1:lo
    const max=graph?Math.max(.01,...speeds):editor?2:hi
    x=t=>58+296*t/ms
    y=v=>176-156*(v-min)/(max-min)
    const label=v=>graph?labelSpeed(v):Math.round(100*v)+'%'
    let lines=''
    for(let i=0;i<=4;i++){
      const v=min+(max-min)*i/4
      lines+=svg('line',{x1:58,x2:354,y1:y(v),y2:y(v)})+`<text x="52" y="${y(v)+4}" text-anchor="end">${label(v)}</text>`
      const px=x(ms*i/4)
      lines+=svg('line',{x1:px,x2:px,y1:20,y2:176})+`<text x="${px}" y="195" text-anchor="middle">${Math.round(ms*i/4)}</text>`
    }
    if(!graph){
      if(model.metrics&&!model.cut)model.metrics.forEach((m,i)=>{
      for(const [t,r] of [[m.first,3],[m.settle,5]]){
        if(t!=null&&t<=ms)lines+=svg('circle',{cx:x(t),cy:15+i*9,r,fill:r===3?'#d0d6e0':'none',stroke:'#8a8f98'})
      }
    })
    if(model.cut)lines+=svg('line',{x1:58,x2:x(model.cut),y1:y(1),y2:y(1),class:'target'})
      lines+=svg('line',{x1:model.cut?x(model.cut):58,x2:354,y1:y(model.goal??1),y2:y(model.goal??1),class:'target'})
    }
    if(model.cut)lines+=svg('line',{x1:x(model.cut),x2:x(model.cut),y1:20,y2:176,class:'target'})
    $('paths').innerHTML=lines+samples.map((arr,j)=>{
      let pen='M',d=''
      arr.forEach((p,i)=>{
        const value=graph?p.v:p.x
        if(!Number.isFinite(value)){pen='M';return}
        d+=pen+x(ms*i/500).toFixed(3)+' '+y(value).toFixed(3)
        pen='L'
      })
      return svg('path',{class:'curve c'+j,d})
    }).join('')
    $('handles').innerHTML=editor?lanes.map(i=>{
      const cx=x(state.b[2*i]*ms),cy=y(state.b[2*i+1])
      return svg('line',{x1:x(i*ms),y1:y(i),x2:cx,y2:cy,class:'guide'})+svg('circle',{cx,cy,r:8,class:'handle','data-point':i})+svg('circle',{cx,cy,r:Math.max(22,22*380/$('plot').getBoundingClientRect().width),class:'hit','data-point':i})
    }).join(''):''
    $('chartTitle').textContent=editor?'拖动蓝点调曲线':graph?'速度变化':'位移变化'
    $('unit').textContent=(graph?'每秒行程':'行程比例')+' / 时间 (ms)'
    tracks.forEach((fn,i)=>{
      const rail=$('rail'+i)
      $('name'+i).textContent=model.labels[i]
      rail.firstElementChild.innerHTML=[...new Set([0,1,model.goal??1])].map(v=>`<em style="left:${domain(v)}%"></em>`).join('')+
        Array.from({length:19},(_,j)=>`<u style="left:${domain(fn(ms*(j+1)/20).x)}%"></u>`).join('')
      if(spring)rail.firstElementChild.innerHTML+='<em class="goal"></em>'
      rail.hidden=!!scene
      rail.nextElementSibling.hidden=!scene
    })
  }

  function update(position,fields=true){
    model=app.build(state,index)
    $('hint').textContent=state.live?'手动实验 · '+(state.live.press?'按住缩小，松手回弹。':'起点和速度来自上一次操作。')+' 当前目标 '+fmt(model.goal*100)+'%。':free?(app.tip??'拖动位移图上的蓝点，横向改变时间，纵向改变行程。试着只改一个点。'):lessons[index][2]
    $('stageLabel').textContent=scene?(spring?'弹簧对照':index===2?'二维推镜':'同一时长') :''
    $('extras').textContent=app.use[index]
    $('focus').innerHTML=state.live?command('restore',index===3?'恢复 180 ms 折返':'恢复标准实验'):
      model.cut?command('before','折返前')+command('cut','180 ms')+(model.turn?command('peak','速度归零'):'')+command('after','折返后')+command('slow','局部慢放')+ (model.turn?'<div class="lensRow"><span id="lensText"></span><div class="lens"><i id="lens"></i></div></div>':''):
      !spring&&index===0&&!free?command('compare',state.a===1?'换成标准缓停对比':'恢复慢启动对比'):
      !spring&&index===1?command('brake','慢看最后 25%'):
      !spring&&index===3?model.keys.map(([label],i)=>command('time'+i,label)).join(''):'' 
    if(!spring&&index===0&&!free&&state.a===2)$('hint').textContent='两张卡片同时出发。75 毫秒时，标准缓停走完约 38%，强缓停已走完约 78%。'
    if(!state.live&&model.cut&&model.turn)$('extras').textContent+=' B 的局部放大刻度，范围 '+fmt(model.low*100)+'% 至 '+fmt(model.high*100)+'%。'
    if(state.live?.press)$('hint').textContent=model.goal?'松开后回复 · 观察 A 经过目标几次。':'按住时两组缩小，松手后比较回弹。'
    if(state.live)$('extras').textContent='切换视图保留本次实验。改变物理参数可回到标准对比。'
    if(!spring&&index===2&&model.bounds[1]>1.025)$('extras').textContent+=' 已为两组统一预留过冲空间。'
    if(!spring&&free)$('extras').textContent+=' 两点重合时，再点一次可切换。'
    $('time').max=model.ms
    $('stats').textContent=model.stats
    if(model.cut&&!model.turn)$('extras').textContent='换目标时 B 已向左或静止，本次没有继续前冲。慢放可以观察它如何靠近目标。'
    $('detail').textContent=model.detail+(model.metrics&&!model.cut?'\n上 A 下 B　● 首次到达　○ 最终停稳':'')
    if(free&&fields)$('fields').innerHTML=app.editor(state,index)
    if(free)app.sync(state,$)
    plot()
    seek(position*model.ms)
    if(position>0){
      preview=true
      $('play').textContent='▶ 播放'
    }
  }
  const small=matchMedia('(max-width:900px) and (max-height:700px)')
  function arrange(){
    const sub=document.querySelector('.sub'),transport=document.querySelector('.transport')
    if(free&&small.matches)$('compact').append($('focus'),sub)
    else {transport.before($('focus'));transport.append(sub)}
  }
  small.addEventListener('change',arrange)
  function enter(i,mode,reset=true){
    cancelAnimationFrame(editFrame);editFrame=0;rangeLock=null;dragValues=null;point=null;cancelGesture?.()
    index=i
    free=mode;arrange()
    if(reset)state=app.init(i)
    const [topic,q,hint,,,ms,pos]=lessons[i]
    select('mode',+free)
    select('lesson',i)
    graph=0
    select('graph',graph)
    $('tools').hidden=!free
    document.body.dataset.mode=free?'free':'guide'
    $('stage').classList.toggle('live',spring&&(free||index===3))
    $('question').textContent=free?'自由实验 · '+topic:q
    $('caption').textContent=free?'试着改变一个参数':'观察重点'
    $('hint').textContent=free?(app.tip??'在位移图上拖动蓝点，或调节下方的控制点。横坐标控制时间，纵坐标控制进度。两条轨道共用时长。'):hint
    $('next').textContent=free?'返回本关':i===3?'进入自由实验 →':'下一关 · '+lessons[i+1][0]+' →'
    document.querySelector('[data-scene="1"]').textContent=app.scenes[i]
    document.querySelectorAll('.demo').forEach(el=>{
      const id=index+(spring?4:0)
      el.className='demo d'+id
      el.innerHTML=sceneHTML(id,+el.previousElementSibling.id.slice(-1))
    })
    select('scene',scene)
    $('trace').hidden=!!scene
    $('stage').classList.toggle('real',!!scene)
    update(pos)
    scrollTo(0,0)
  }
  $('play').onclick=()=>{
    if(frame){stop();return}
    const stage=$('stage').getBoundingClientRect()
    if(!free&&(stage.bottom>innerHeight||stage.top<0))scrollBy(0,stage.top-Math.max(0,(innerHeight-stage.height)/2))
    play(at>=model.ms||preview?0:at,segment)
  }
  $('time').oninput=e=>seek(+e.target.value)
  $('frame').onclick=()=>seek(at+1000/60)
  $('loop').onclick=e=>e.target.setAttribute('aria-pressed',loop=!loop)
  $('trace').onclick=e=>e.target.setAttribute('aria-pressed',!$('stage').classList.toggle('clean'))
  $('next').onclick=()=>free?enter(index,false):index===3?enter(index,true,false):enter(index+1,false)
  $('reset').onclick=()=>enter(index,true)
  $('all').onclick=()=>{
    loop=false;scene=1;$('rate').value=1
    $('loop').setAttribute('aria-pressed','false')
    $('trace').setAttribute('aria-pressed','true')
    $('stage').classList.remove('clean')
    enter(0,false)
  }
  $('focus').onclick=e=>{
    const a=e.target.dataset.act
    if(!a)return
    if(a==='restore'){rangeLock=null;delete state.live;update(lessons[index][6]);return}
    if(a==='compare'){state.a=state.a===1?2:1;update(.25);return}
    if(a==='brake'){play(.75*model.ms,{rate:.12,end:model.ms});return}
    if(a==='slow'){play(158,{rate:.05,end:Math.min(model.ms,(model.turn??model.cut)+35)});return}
    if(a.startsWith('time'))seek(model.keys[+a.slice(4)][1])
    else seek(({before:160,cut:180,peak:model.turn,after:(model.turn??model.cut)+25})[a])
  }
  function bind(key,fn){
    document.querySelectorAll('[data-'+key+']').forEach(el=>el.onclick=()=>fn(+el.dataset[key]))
  }
  bind('lesson',i=>enter(i,free))
  bind('jump',i=>enter(i,false))
  bind('mode',i=>{if(!!i!==free)enter(index,!!i,!i)})
  bind('seek',i=>seek(model.ms*(i+1)/4))
  bind('scene',i=>{
    scene=i
    select('scene',i)
    $('trace').hidden=!!scene
    $('stage').classList.toggle('real',!!scene)
    $('stageLabel').textContent=scene?(spring?'弹簧对照':index===2?'二维推镜':'同一时长') :''
    plot()
    draw(Math.min(at,model.ms))
    if(!reduced.matches&&!state.live)play()
  })
  bind('graph',i=>{graph=i;select('graph',i);plot();draw(Math.min(at,model.ms))})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  function change(isSelect=false){
    rangeLock=null
    cancelAnimationFrame(editFrame)
    const apply=()=>{
      editFrame=0
      const running=!!frame,ratio=clamp(at/model.ms)
      update(ratio,false)
      if((isSelect&&!reduced.matches)||running)play(isSelect?0:at)
      else seek(at)
    }
    if(isSelect)apply()
    else editFrame=requestAnimationFrame(apply)
  }
  $('fields').oninput=e=>{
    app.change(state,e.target.id,+e.target.value)
    change(e.target.tagName==='SELECT')
  }
  $('fields').onclick=e=>{
    if(e.target.id==='critical'){app.change(state,'critical');change()}
  }
  let point,previousPoint=2
  new ResizeObserver(()=>{
    for(const el of document.querySelectorAll('.d3'))if(!el.hidden)el.querySelector('.origin').style.left='calc(50% - '+el.querySelector('.wordmark').offsetWidth*.86+'px)'
    const width=$('plot').getBoundingClientRect().width
    if(width)$('handles').querySelectorAll('.hit').forEach(el=>el.setAttribute('r',Math.max(22,22*380/width)))
  }).observe($('plot'))
  $('plot').onpointerdown=e=>{
    if(!e.target.hasAttribute('data-point'))return
    const ds=[...$('handles').querySelectorAll('.handle')].map(el=>{
      const r=el.getBoundingClientRect()
      return Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)
    })
    point=Math.abs(ds[0]-ds[1])<.01?2-previousPoint:ds[0]<ds[1]?0:2
    previousPoint=point
    $('chartTitle').textContent='编辑控制点 '+(point/2+1)
    $('plot').setPointerCapture(e.pointerId)
  }
  $('plot').onpointermove=e=>{
    if(point==null||!$('plot').hasPointerCapture(e.pointerId))return
    const {x:px,y:py}=new DOMPoint(e.clientX,e.clientY).matrixTransform($('plot').getScreenCTM().inverse())
    state.b[point]=+clamp((px-58)/296).toFixed(3)
    state.b[point+1]=+clamp((176-py)/52-1,-1,2).toFixed(3)
    change()
  }
  $('plot').onlostpointercapture=()=>point=null
  const cancelGesture=app.interact?.({$,display:values=>{dragValues=values;draw(Math.min(at,model.ms))},lock:bounds=>rangeLock=bounds,get:()=>({state,index,model,at:Math.min(at,model.ms),free,scene,domain}),seek,play,update,draw})
  const dialog=document.querySelector('dialog'), pre=dialog.querySelector('pre')
  $('export').onclick=()=>{
    if(editFrame){cancelAnimationFrame(editFrame);editFrame=0;update(at/model.ms,false)}
    const out=app.exports(state,index,model)
    $('formats').innerHTML=buttons(Object.keys(out),'format')
    function show(i){select('format',i);pre.textContent=Object.values(out)[i];$('copy').textContent='复制内容'}
    bind('format',show)
    show(0)
    dialog.showModal()
  }
  $('close').onclick=()=>dialog.close()
  $('copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(pre.textContent);$('copy').textContent='已复制'}
    catch{window.getSelection().selectAllChildren(pre);$('copy').textContent='已选中，请手动复制'}
  }
  select('scene',scene)
  const requested=Number(new URLSearchParams(location.search).get('lesson'))
  enter(Number.isInteger(requested)&&requested>=1&&requested<=4?requested-1:0,false)
}
