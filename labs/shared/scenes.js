// Each pair gets its own gradient IDs. All transforms are sampled from the lab clock.
const icon=d=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="${d}"/></svg>`
const mountain=icon('M2 19 10 5l4 7 3-5 6 12H2Zm5-9 3 2 2-3')
const check=icon('M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 7-7')
const bag=icon('M4 7h16l1 14H3L4 7Zm5 2V6a3 3 0 0 1 6 0v3')
const ridges=`<svg class="ridges" viewBox="0 0 660 180" preserveAspectRatio="none" aria-hidden="true">
<path fill="#a5aeb9" d="M0 96 76 58 100 68 172 32 239 85 292 66 378 89 465 44 531 73 599 28 660 72V180H0Z"/>
<path fill="#e6e9ec" d="M97 70 172 32 141 69 148 56 127 65 134 56ZM536 70 599 28 565 72 570 55Z"/>
<path fill="#747f8c" d="M0 68 70 91 95 84 169 106 199 83 281 111 410 92 468 68 520 82 552 62 608 78 660 43V180H0Z"/>
<path fill="#495361" d="M0 92 43 75 129 116 164 107 262 125 422 123 507 96 542 104 603 73 660 86V180H0Z"/>
<path fill="#242c36" d="M0 116 39 100 136 129 220 133 333 143 476 124 567 122 660 99V180H0Z"/>
</svg>`
function glass(id,cup=false,full=false){
  const stops=['#303741','#e7ebef','#7a8999','#fafbfc','#98a4b3','#56606e','#d3dae2','#5d6976','#ebeff3','#39414d']
  const metal=`<linearGradient id="g${id}">${stops.map((c,i)=>`<stop offset="${[0,4,9,16,32,73,87,92,97,100][i]}%" stop-color="${c}"/>`).join('')}</linearGradient>`
  const g=`url(#g${id})`
  if(cup)return `<svg viewBox="0 0 160 132" class="glass" aria-hidden="true"><defs>${metal}</defs>
    <ellipse cx="80" cy="120" rx="72" ry="7" fill="#010102" opacity=".4"/>
    <path d="M120 34Q164 22 150 64Q145 84 119 86" stroke="${g}" stroke-width="9" fill="none"/>
    <path d="M18 16Q69 0 124 16L119 109Q70 134 23 109Z" fill="${g}" fill-opacity=".36" stroke="#d0d6e0" stroke-width="2"/>
    ${full?'<path fill="#995629" d="M23 34H119L114 102Q72 120 28 102Z"/><ellipse fill="#e5b070" cx="71" cy="34" rx="48" ry="7"/><ellipse fill="#ac6432" cx="71" cy="35" rx="43" ry="5"/>':''}
    <path d="M22 17 27 107Q70 124 115 107L120 17Z" fill="${g}" opacity=".25"/>
    <ellipse cx="71" cy="16" rx="53" ry="8" fill="none" stroke="#f7f8f8" stroke-width="2"/>
    <path d="M32 25 36 95 M108 25 104 94 M31 108Q72 121 110 108" fill="none" stroke="white" opacity=".65" stroke-width="3"/></svg>`
  return `<svg class="flask" viewBox="0 0 140 300" aria-hidden="true"><defs>${metal}
  <pattern id="cap${id}" width="4" height="20" patternUnits="userSpaceOnUse"><path stroke="#010102" stroke-width="1" d="M0 0v20"/></pattern></defs>
  <ellipse cx="70" cy="289" rx="65" ry="8" fill="#141516" opacity=".46"/>
  <path fill="${g}" stroke="#f7f8f8" d="M43 24H97V51C97 73 124 78 125 103V274Q125 289 110 289H30Q15 289 15 274V103C16 78 43 73 43 51Z"/>
  <rect x="40" y="5" width="60" height="26" rx="5" fill="${g}"/><rect x="41" y="9" width="58" height="18" fill="url(#cap${id})"/>
  <path d="M40 32H100M42 39H98M16 274H124" stroke="#34343a" stroke-width="3"/>
  <path d="M46 51C46 75 23 79 23 104V259" fill="none" stroke="white" stroke-width="3" opacity=".72"/>
  <path d="M15 110Q70 116 125 110V242Q70 250 15 242Z" fill="#182331"/>
  <path d="M15 210 47 177 62 194 84 163 125 210V242Q70 250 15 242Z" fill="#46576b"/>
  <path d="M33 193 47 177 40 191 49 185 55 190 47 184ZM63 193 84 163 75 187 87 176 100 190 87 170Z" fill="#e2e9f1"/>
  <path d="M15 201 44 213 84 190 125 218V242Q70 250 15 242Z" fill="#283648"/>
  <g fill="#f7f8f8" text-anchor="middle" font-family="Georgia,serif"><text y="151" x="70" font-size="32" letter-spacing="1">RIME</text><text y="230" x="70" font-size="10" letter-spacing="2">ALPINE</text></g>
  <path d="M16 110Q70 116 124 110V242Q70 250 16 242Z" opacity=".13" fill="${g}"/>
  <g fill="white" opacity=".7">${Array.from({length:32},(_,i)=>`<circle cx="${24+i*41%90}" cy="${86+i*37%23}" r="${.6+i%4*.35}"/>`).join('')}</g></svg>`
}
export function sceneHTML(id,j){
  const item=glass('obj'+id+j)
  return [
    `<div class="workspace"><div class="thumb">${mountain}</div><span>雪线计划<small>封面设计 · 04</small></span><span class="save">保存</span></div>
    <div class="actor toast">${check}<span>更改已保存<small>已同步至云端</small></span></div>`,
    `<div class="workspace">${mountain} 作品集 <span class="save">设置</span></div><div class="tiles"><div>${ridges}</div><div>${mountain}</div></div>
    <div class="actor sheet"><strong>显示设置</strong><div>自动同步 <span></span></div><div>高质量预览 <span></span></div></div>`,
    `<div class="actor landscape"><img src="../easing/rime.jpg" alt="RIME 雪线气泡水，银色旋盖与冰面倒影" draggable="false"></div><div class="signature">RIME<small>雪线气泡水</small></div><div class="edition">ALPINE<br>330 ML</div>`,
    `${ridges}<div class="baseline"></div><div class="origin"></div><span class="motion-note"></span><div class="actor wordmark">RIME<small>雪 线 之 上</small></div>`,
    `<div class="snap"><div class="row">曝光补偿 <span>自动吸附</span></div><div class="ruler"><div class="destination"></div><div class="actor knob">Ⅱ</div></div></div>`,
    `<div class="shop">${item}<span>雪线气泡水<small>330 ml · 6 瓶</small></span><button class="actor press">${bag} 加入购物袋</button></div>`,
    `<div class="bench"></div><div class="travel"><div class="destination"></div><div class="actor mug">${glass('mug'+j,true,j===1)}</div></div>`,
    `<div class="switcher"><div class="row"><span class="toward"></span><span class="direction"></span></div><div class="travel"><div class="destination"></div><div class="actor shuttle">${mountain}</div></div></div>`
  ][id]
}
// The exported keyframes use these same endpoints and units.
export const actions=[
  ['保存通知','translateY(16px) scale(0.94)','translateY(0px) scale(1)',true],
  ['显示设置抽屉','translateX(100%)','translateX(0%)'],
  ['雪线气泡水 · 二维推镜','scale(1)','scale(1.68)'],
  ['品牌落版','translateX(-86%)','translateX(0%)']
]
export function renderScene(el,id,p,u,target,goal){
  const actor=el.querySelector('.actor')
  if(id<4){
    const [,a,b,fade]=actions[id]
    const numbers=/-?\d+(?:\.\d+)?/g, end=b.match(numbers)
    let i=0
    actor.style.transform=a.replace(numbers,n=>String(+n+(+end[i++]-n)*p.x))
    if(id===3)el.querySelector('.motion-note').textContent=p.x<0?(p.v<0?'← 蓄力':'向前 →'):p.x>1?(p.v>0?'过冲 →':'← 回落'):p.x===1?'落版':''
    if(fade)actor.style.opacity=Math.min(1,Math.max(0,p.x))
  }else if(id===5)actor.style.transform='scale('+(.78+.22*p.x)+')'
  else{
    actor.style.left=u+'%'
    el.querySelector('.destination').style.left=target+'%'
    if(id===7){
      el.querySelector('.toward').textContent='目标 '+Math.round(goal*10000)/100+'%'
      el.querySelector('.direction').textContent=Math.abs(p.v)<.0001?'速度为零':p.v>0?'向右 →':'← 向左'
    }
  }
}
