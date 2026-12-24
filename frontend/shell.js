const offline=location.protocol==='file:'
const localMode=offline||new URLSearchParams(location.search).get('mode')==='local'
document.body.innerHTML="<aside><div class=\"brand\"><svg viewBox=\"0 0 40 40\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\"><path d=\"M20 2 36 11V29L20 38 4 29V11Z\"/><path stroke=\"white\" d=\"m11 19 7 7 12-13\"/></svg><div>精检工业质检<small>VISION QC</small></div></div><div class=\"modebar\"></div><nav></nav><div class=\"foot\"><div>工单 03 · 综合联调<br>本地工作台　v1.0.0</div></div></aside>\n<main><header><div class=\"row\"><button class=\"link\" id=\"menu\" onclick=\"$('aside').classList.toggle('open')\">☰</button><span class=\"hide\">工业产品智能质检系统　 /　</span><b id=\"crumb\"></b></div><div class=\"row\"><span class=\"tag ok\">本地运行</span>　<span class=\"avatar\">QC</span><span class=\"hide\">质检员</span></div></header><article></article></main>\n<dialog></dialog>"
const rootURL=offline?'http://127.0.0.1:8033/':'/'
const localURL=offline?location.pathname:'/?mode=local'
const switcher=document.querySelector('.modebar')
for(const [text,target,active] of [['模型推理',rootURL,!localMode],['本地筛查',localURL,localMode]]){
 const a=document.createElement('a')
 a.href=target
 a.textContent=text
 if(active){a.className='active';a.setAttribute('aria-current','page')}
 switcher.append(a)
}
document.querySelector('header .tag').textContent=localMode?'浏览器筛查':'模型工作台'
function navigation(p){
 document.querySelector('aside').classList.remove('open')
 const tabs=names.slice()
 if(localMode)tabs[7]='原型与说明'
 document.querySelector('nav').innerHTML=tabs.map((s,i)=>({0:'<div>工作空间</div>',1:'<div>算法模块</div>',5:'<div>质量管理</div>'}[i]||'')+btn(icon(i)+s+(i>0&&i<5?'<span>03-'+i+'</span>':''),'go('+i+')',p===i?'on':'')).join('')
 document.querySelector('#crumb').textContent=(localMode?'本地筛查 · ':'')+tabs[p]
}
