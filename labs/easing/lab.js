import {actions} from '../shared/scenes.js'
import { mount, ease, range, choose, fmt } from '../shared/motion-core.js'

const names = ['匀速 Linear','慢启动 Ease-in','缓停 Ease-out','快速响应 Strong out','强缓入缓出','过冲 Overshoot','蓄力 Anticipation']
const presets = [[0,0,1,1],[.42,0,1,1],[0,0,.58,1],[.23,1,.32,1],[.77,0,.175,1],[.34,1.45,.64,1],[.68,-.45,.27,1.35]]
const lessons = [
  ['响应','同样 300 毫秒，为什么 B 更跟手？','留意前 75 毫秒。两张卡片同时开始。A 从慢到快，B 已经走了大半程，所以更早看得清。',1,3,300,.25],
  ['刹车','侧栏怎样停得更自然？','看最后四分之一。匀速的 A 到终点才突然停住，B 提前减速，滑入时更柔和。',0,2,420,.75],
  ['推镜','产品特写怎样推得更稳？','观察二维推镜，留意镜头的起步和收尾。B 把速度集中在中段，适合平稳起落。这里用强化曲线，区别于 CSS 标准 ease-in-out。',0,4,1200,.25],
  ['蓄力','标题出现前，为什么先往回走？','看 B 起步时的反向位移和末尾越界。蓄力能强调出场，频繁操作时建议克制。',2,6,800,.15]
]
const css = p => 'cubic-bezier('+p.join(', ')+')'
const identify = p => presets.findIndex(q=>String(q)===String(p))
function extrema([x,a,y,b]) {
  const A=3*a-3*b+1, B=2*(b-2*a), D=B*B-4*A*a
  const roots=Math.abs(A)<1e-10?[-a/B]:[(-B+Math.sqrt(D))/(2*A),(-B-Math.sqrt(D))/(2*A)]
  const points=roots.filter(t=>t>0&&t<1&&(Math.abs(A)<1e-10||D>1e-12)).map(t=>[3*t*(1-t)*((1-t)*x+t*y)+t**3,3*t*(1-t)*((1-t)*a+t*b)+t**3]).sort((a,b)=>a[0]-b[0])
  const ys=[0,1,...points.map(p=>p[1])]
  return [Math.min(...ys),Math.max(...ys),points]
}
mount({
  name:'Easing', title:'缓动实验室', lessons, scenes:['卡片','侧栏','产品','标题'],
  guide:[[0,'点击后的反馈要尽早可见，可用强缓停。连续匀速滚动用 Linear。'],[1,'抽屉进场提前减速，退场可反过来逐渐加速。'],[2,'平稳推镜用两端缓和，想突出节拍时可改成快速推进。'],[3,'标题出场可先蓄力再过冲。频繁交互时减少来回运动。']],
  use:['试一试 · 切到轨道，比较同一时间两球走过的距离。','侧栏和弹窗在停靠前减速，视觉上更柔和。退场可逐渐加速。','固定主体与落点，只改变推进的节奏。平稳展示适合两端缓和，强调节拍时可以快速推进。','蓄力是先后退，过冲是越过终点再回落。虚线对齐标题中心，适合品牌落版。'],
  init(i) {
    const [,,,a,b,ms]=lessons[i]
    return {a,b:[...presets[b]],ms}
  },
  build(s) {
    const [lo,hi,points]=extrema(s.b)
    const keys=points.map(([t,v],i)=>[v<0?'反向最低点':v>1?'过冲最高点':'转向 '+(i+1),t*s.ms])
    const fn=ease(s.b,s.ms)
    const near=Array.from({length:19},(_,i)=>(i+1)/20).every(t=>Math.abs(fn(t*s.ms).x-t)<.015)
    const [a,m,b]=[.1,.5,.9].map(t=>fn(t*s.ms).v*s.ms/1000)
    const diag=near?'接近匀速，适合连续滑动。':(a>1?'起步快':'起步慢')+(m>1?'，中段快于平均':'，中段较缓')+(Math.abs(b)<.6?'，收尾柔和。':'，留意到达时的速度。')+(points.length?'有转向，适合强调出场。':a>1?'可用于点击反馈。':'可试用于镜头运动。')
    return {keys,bounds:[lo,hi,...extrema(presets[s.a]).slice(0,2)],ms:s.ms, tracks:[ease(presets[s.a],s.ms),ease(s.b,s.ms)],
      labels:[names[s.a],names[identify(s.b)]??'自定义曲线'],
      stats:`${css(s.b)} · ${s.ms} ms`,
      detail:`B 最低 ${fmt(lo*100)}% · 最高 ${fmt(hi*100)}% · ${lo<0?'有反向蓄力。':''}${hi>1?'超过终点后回落。':'没有越过终点。'} ${diag}`}
  },
  editor(s) {
    return choose('a','参照 A',names,s.a)+choose('b','曲线 B',[...names,'自定义'],identify(s.b)<0?7:identify(s.b))+
      range('ms','共同时间',s.ms,100,2400,10,' ms')+
      '<div class="pairs">'+s.b.map((v,i)=>range('p'+i,['X₁','Y₁','X₂','Y₂'][i],v,i%2?-1:0,i%2?2:1,.001)).join('')+'</div>'
  },
  change(s,k,v) {
    if(k==='b'){if(presets[v])s.b=[...presets[v]]}
    else if(k.startsWith('p'))s.b[+k[1]]=v
    else s[k]=v
  },
  sync(s,$){
    $('a').value=s.a
    $('b').value=identify(s.b)<0?7:identify(s.b)
    ;[s.ms,...s.b].forEach((v,i)=>{
      const el=$(i?'p'+(i-1):'ms')
      el.value=v
      el.previousElementSibling.querySelector('output').textContent=v+(i?'':' ms')
    })
  },
  exports(s,i){
    const [name,a,b,fade]=actions[i],bez=css(s.b)
    const q=fmt(ease(s.b,s.ms)(s.ms/4).x*100)
    const rhythm=q<0?'此刻位于起点反方向 '+(-q)+'% 行程处':q>100?'此刻已越过终点 '+fmt(q-100)+'% 行程':'此刻位于行程的 '+q+'%'
    const move=['从下方 16px 上移，缩放 0.94 到 1，同步淡入','从画面右侧滑入一个抽屉宽度','从冰面全景沿中轴推近至 1.68 倍，RIME 瓶身居中，瓶盖与倒影接触点留在画内，冰块向两侧退出','从中心左侧 86% 标题宽度移至中心'][i]
    return {
      CSS:`/* ${name} · 将 motion-b 类加到运动主体 */
.motion-b { animation: enterB ${s.ms}ms ${bez} both; }
@keyframes enterB {
  from { transform: ${a}; ${fade?'opacity: 0;':''} }
  to { transform: ${b}; ${fade?'opacity: 1;':''} }
}
@media (prefers-reduced-motion: reduce) {
  .motion-b { animation: none; }
}`,
      '仅曲线':bez,
      Motion:`import { animate } from "motion"
animate(".motion-b", { transform: ["${a}", "${b}"]${fade?', opacity: [0, 1]':''} },
  { duration: ${s.ms/1000}, ease: [${s.b.join(', ')}] })`,
      '编程提示词':`制作${name}。${move}。使用 ${s.ms}ms、${bez}，尊重减少动态效果偏好。`,
      '运镜提示词':`${name}，${move}。用时 ${s.ms/1000} 秒，节奏参考 ${bez}。在四分之一时间，${rhythm}。开头与结尾保持构图稳定，锁定主体形状与侧光。`
    }
  }
})
