let page=0,db,historyRows=[],current,focusTab=0
const demos=['模态冲突','全部正常','多项异常','音频缺失','低置信度','尺寸超差']
function sample(i){return {product_id:'PUMP-0'+(128+i),batch_id:'B-2026-03',inspection_id:'DEMO-00'+(i+1),pairing_type:'synthetic',demo:i,vision:[.86,.12,.92,.15,.49,.17][i],audio:[.21,.16,.88,null,.2,.18][i],confidence:i===4?.52:.93,diameter:i===5||i===2?50.31:50.06,target:50,tol:.1,scale:.02,px:i===5||i===2?2515.5:2503,files:['D03 配图示例','示意标定图',i===3?null:'波形示意'],reviews:[],version:'demo-rules-1.0',time:'内置案例'}}
const kb=[['VIS-01','铸件表面','检查高分区域是否存在毛刺或缺口，换光源复拍，排除反光干扰。'],['DIM-02','外径公差','核验标定比例和测量端点，使用标准量具复测外径。'],['AUD-03','运行异响','复核录音工况与环境噪声，检查轴承及叶轮后重新采样。'],['QC-04','证据冲突','保留各模态独立结论，隔离样件并提交人工复核。'],['QC-05','证据不足','补齐缺失数据，核对事件编号和采集条件后重新检测。'],['QC-06','常规检查','保存原始证据与检测记录，按批次进行抽检。']]
function analyze(x){
let v=[x.vision,x.diameter,x.audio],s=v.map((n,i)=>n==null?'缺失':i===2&&x.silent?'静音':(i===1?Math.abs(n-x.target)>x.tol+1e-8:n>=(i?.6:.65))?'异常':'正常'),bad=s.includes('异常'),conflict=bad&&s.includes('正常'),why=[]
if(s.includes('缺失'))why.push('模态缺失')
if(conflict)why.push('模态冲突')
if(x.confidence==null||x.confidence<.75)why.push(x.confidence==null?'置信度未经验证':'置信度偏低')
if(x.silent)why.push('静音输入')
let refs=kb.filter((k,i)=>i<3?s[i]==='异常':i===3?conflict:i===4?why.some(a=>a!=='模态冲突'):!why.length&&!bad)
let verdict=why.length?'待复核':bad?'不合格':'合格',result=x.reviews.at(-1)?.decision||verdict
return {s,conflict,why,verdict,result,refs,features:[x.vision,x.diameter==null?null:+(Math.abs(x.diameter-x.target)/x.tol).toFixed(4),x.audio],summary:labels.map((l,i)=>l+s[i]).join('，')+'。'+(why.length?why.join('、')+'，需人工核验。':bad?'各项均异常，建议隔离。':'各项均在演示阈值内。')}}
const status=s=>tag(s,['合格','正常','通过'].includes(s)?'ok':['异常','不合格','驳回'].includes(s)?'bad':'warn')
function modal(t,b){dialog.innerHTML='<div class="row between"><h2>'+t+'</h2>'+btn('✕','dialog.close()')+'</div>'+b+'<p id="error"></p>';dialog.showModal()}
function choose(i){current=historyRows.find(x=>x.inspection_id===sample(i).inspection_id)||sample(i);go(0)}

function media(i,x,a){
let good=a.s[0]==='正常',n=x.diameter,mark=i===0&&!good?'<rect x="68" y="53" width="20" height="21" stroke="#ff6348" fill="#ff50351a" stroke-width="1.2"/><path d="M78 53V39h16" stroke="#ff6348" fill="none"/><rect x="72" y="30" width="24" height="9" rx="1" fill="#eb4935"/><text x="74" y="36.5" fill="white" font-size="5">NG '+x.vision+'</text>':i===1?'<g stroke="#48e8fb" fill="none" stroke-width=".65"><circle cx="50" cy="50" r="42" stroke-dasharray="2 1"/><path d="M8 50H92M50 8V92M8 50l5-2v4zM92 50l-5-2v4z"/></g><rect x="25" y="36" width="50" height="11" rx="2" fill="#073143"/><text x="50" y="43.5" fill="#61f4ff" text-anchor="middle" font-size="6">Ø '+n+' mm</text>':''
return '<div class="media">'+(a.s[i]==='缺失'?'<span style="color:white">未提供文件</span>':i===2?'<canvas id="wave"></canvas>':x.demo!=null?'<div class="shot '+(i||good?'good':'')+'"><svg viewBox="0 0 100 100">'+mark+'</svg></div>':i?'<img src="'+x.dim+'">':'<img src="'+x.pic+'">')+'<label>'+['CAM 01','CAM 02','CH 01'][i]+(x.demo!=null?' · 示意':'')+'</label></div>'}
function draw(){
let c=$('#wave');if(!c)return
let w=c.width=800,h=c.height=460,g=c.getContext('2d'),x=current
let seed=54,rand=()=>((seed=seed*16807%2147483647)/2147483647)
g.strokeStyle='#26405b';for(let i=0;i<=800;i+=50)g.strokeRect(i,0,50,460)
for(let j=0;j<460;j+=46)g.strokeRect(0,j,800,46)
for(let i=0;i<w;i++){
let amp=x.peaks?x.peaks[i]*95:(.4+Math.sin(i*.026)**4)*(20+rand()*50)
g.fillStyle='#54cfff';g.fillRect(i,131-amp,1.5,amp*2)
for(let j=0;j<45;j++){
let p=x.spec?x.spec[Math.floor(i/8)*45+j]:(.23*rand()+.46*Math.exp(-j/16)+.27*Math.sin(j*.86+i*.005)**10+.12*Math.sin(i*.03)**2)
g.fillStyle='hsl('+(236-195*p)+' 89% '+(12+53*p)+'%)';g.fillRect(i,414-j*4,1,4)}}
g.fillStyle='#c0d5ec';g.font='22px Segoe UI';for(let j=0;j<=5;j++)g.fillText(+((x.duration??10)*j/5).toFixed(2)+'s',j*147+8,448)
}
function card(i){
let x=current,a=analyze(x),v=[x.vision,x.diameter,x.audio][i],pct=i===1?a.features[1]*50:v*100
return box(head([1,10,2][i],labels[i],status(a.s[i]))+media(i,x,a)+
kv(['外观异常分数','叶轮外径','音频异常分数'][i],'<strong class="metric">'+(v==null?'—':i===1?String(+v.toFixed(6)):v.toFixed(3))+'</strong>'+(i===1?' mm':''))+
'<div class="bar" style="--at:'+ [65,50,60][i]+'%"><i style="width:'+Math.min(100,pct)+'%;background:'+(a.s[i]==='异常'?'#f2644f':'#2773ee')+'"></i></div>'+
kv(['异常阈值','标准尺寸','异常阈值'][i],['≥ 0.650',x.target+' ± '+x.tol+' mm','≥ 0.600'][i])+
'<div class="row between sep"><small>'+([x.demo!=null?'D03 · 铸件分类':'局部对比度',x.scale+' mm/px',x.demo!=null?'波形 / 频谱示意':'波形 / 频带能量'][i])+'</small>'+btn('查看详情 ›','go('+(i===2?2:1)+','+i+')')+'</div>')}
function info(){let x=current;return '<div class="box mt"><div class="meta"><b>'+esc(x.product_id)+'</b><span><small>批次 ID</small><b>'+esc(x.batch_id)+'</b></span><span><small>检测 ID</small><b>'+esc(x.inspection_id)+'</b></span>'+tag('synthetic · 模拟配对','warn')+'<div class="grow"></div><select aria-label="切换案例" onchange="choose(+this.value)">'+(x.demo==null?'<option disabled selected>本地导入</option>':'')+demos.map((s,i)=>'<option value="'+i+'" '+(x.demo===i?'selected':'')+'>案例 '+(i+1)+' · '+s+'</option>').join('')+'</select></div>'+ (page===0?'<div class="steps">'+['产品输入','视觉与测量','音频检测','多模态融合','智能诊断','报告与复核'].map((s,i)=>btn('<i>'+(i===5?'6':icon(9))+'</i>'+s,i?'go('+i+')':'inputView()','step')).join('<hr>')+'</div>':'')+'</div>'}
function fusion(){
let x=current,a=analyze(x)
return box(head(3,'融合判定',status(a.result))+'<div class="'+(a.why.length?'notice':'note')+'"><b>'+(a.why.join(' · ')||'模态一致')+'</b>　'+a.s.map((s,i)=>['外观','尺寸','音频'][i]+s).join(' / ')+'</div>'+kv('融合策略','规则决策 · R1.0')+kv('综合置信度',x.confidence==null?'未经校准':(100*x.confidence).toFixed(1)+'%（模拟）')+'<div class="row between sep">'+btn('查看判定规则 ›','go(3)')+btn(x.reviews.length?'追加复核':'人工复核','review()','primary')+'</div>')}
function diagnosis(){
let a=analyze(current)
return '<section class="box diag">'+head(4,'智能诊断',tag('本地规则'))+'<div class="copy"><p>'+a.summary+'</p><p><b>处理建议　</b>'+a.refs[0][2]+'</p><p>'+a.refs.map(k=>'<span class="chip">'+k[0]+' '+k[1]+'</span>').join(' ')+'</p></div><div class="row between sep">'+btn('查看诊断依据 ›','go(4)')+btn(icon(5)+'查看报告','go(5)','')+'</div></section>'}
const refNames=[[],['任务总览','PCB 缺陷检测','异常检测定位','铸件分类','精密测量','统一 API'],['任务总览','预处理与特征','异常检测增强','噪声鲁棒性','跨工况泛化','统一音频 API'],['任务总览','数据关联 Schema','规则决策融合','特征融合实验','冲突识别复核','融合服务化'],['任务总览','RAG 知识库','VLM 视觉理解','诊断 Agent','结构化与门控','质量报告','安全测试']]
function refs(i){return '<section class="box mt">'+head(i,'03-'+i+'　'+names[i],'<small>附件原型 · 静态参考</small>')+'<div class="row wrap mt">'+refNames[i].map((s,j)=>'<a class="chip" target="_blank" rel="noopener" href="reference/03-'+i+'/p'+(j+1)+'.html">'+s+' ↗</a>').join('')+'</div></section>'}
function details(i){
let x=current,a=analyze(x)
return '<div class="grid two mt">'+card(i)+box(head(7,'输入与判定依据')+kv('文件',esc(x.files[i]))+kv('检测事件',esc(x.inspection_id))+
(i===1?kv('像素距离',x.px+' px')+kv('标定比例',x.scale+' mm/px')+kv('公差区间',(x.target-x.tol).toFixed(4)+' ~ '+(x.target+x.tol).toFixed(4)+' mm')+kv('偏差',x.diameter==null?'—':(x.diameter-x.target).toFixed(4)+' mm'):i===2?kv('采样率',x.rate?x.rate+' Hz':'示意')+kv('分析时长',x.duration?x.duration.toFixed(2)+' s':'示意')+kv('峰均比',x.crest??'—'):kv('检测区域',x.region??'示意框')+kv('异常阈值','0.65'))+
'<div class="note copy">'+(x.demo!=null?'预设样例仅演示流程。图片来自附件，标注、标定、置信度与音频图均为示意。':['浏览器按 8 × 8 网格计算灰度标准差，最高值除以 128 作为筛查分，框出对应网格。不能据此认定真实缺陷。','按所选两点的原图像素距离乘以标定比例计算。未校正镜头畸变，需标准件复测。','首声道前 30 秒，按帧展示峰值和 45 个频点的加窗频谱。峰均比除以 12 作为筛查分，静音须复核。'][i])+'</div>'+btn('查看融合结果 →','go(3)'))+'</div>'}
function reviewList(){return '<section class="box mt">'+head(6,'复核记录',btn('人工复核','review()'))+'<div class="mt">'+(current.reviews.length?table(['时间','复核人','结论','意见'],current.reviews.map(r=>[r.time,esc(r.name),r.decision,'<div class="copy" style="white-space:normal;min-width:180px">'+esc(r.note)+'</div>'])):'<small>尚无人工复核记录</small>')+'</div></section>'}
function jsonData(){let {pic,dim,peaks,spec,sound,...x}=current;return {...x,thresholds:{vision:.65,audio:.6,confidence:.75},fusion:analyze(current),mode:'synthetic / local rules only',model_version:null,report_time:new Date().toISOString()}}
function report(){let x=current,a=analyze(x);return '<section class="box mt">'+head(5,'工业水泵质量检测报告',status(a.result))+'<div class="notice">模拟配对 · 仅用于流程验证，禁止用于生产放行。模型及真实标准库未接入。</div>'+kv('检测时间 / 版本',x.time+' / '+x.version)+kv('算法初判',a.verdict)+kv('复核后结论',x.reviews.at(-1)?.decision||'尚未复核')+'<div class="mt">'+table(['项目','证据','数值','判定条件','结果'],labels.map((s,i)=>[s,esc(x.files[i]),[x.vision,x.diameter,x.audio][i]??'—',['< 0.65',x.target+' ± '+x.tol+' mm','< 0.60'][i],status(a.s[i])]))+'</div><div class="copy mt"><b>诊断与建议</b><p>'+a.summary+'</p>'+a.refs.map(k=>'<p>['+k[0]+'] '+k[2]+'</p>').join('')+'<small>依据为本地示例知识库 v1.0　·　'+(x.confidence==null?'置信度未校准':'模拟置信度 '+x.confidence)+'　·　标定 '+x.scale+' mm/px</small></div></section>'+reviewList()+'<div class="grid mt">'+[0,1,2].map(card).join('')+'</div>'}

function go(p,t=0){
page=p;focusTab=t;let x=current,a=analyze(x)
navigation(p)
let html='<div class="row between"><h1>'+(p===7?'原型与说明':p?names[p]:'本地文件筛查')+'</h1><div class="row wrap">'+(p===5?btn('导出 JSON','download()','')+btn(icon(11)+'打印 / PDF','window.print()','primary'):btn(icon(8)+'上传文件','inputView()','primary'))+'</div></div>'+(p<6?info():'')
if(!p)html+='<div class="grid mt">'+[0,1,2].map(card).join('')+'</div><div class="grid two mt">'+fusion()+diagnosis()+'</div>'
if(p===1)html+='<div class="row mt">'+[0,1].map(i=>btn(labels[i],'go(1,'+i+')',i===t?'primary':'')).join('')+'</div>'+details(t)
if(p===2)html+=details(2)+(x.sound?'<audio controls style="width:100%;margin-top:12px"></audio>':'')
if(p===3)html+='<div class="grid two mt">'+fusion()+box(head(3,'关联与特征')+kv('关联键','product_id + inspection_id')+kv('配对类型','synthetic')+kv('外观分数 / 公差占比 / 音频分数',JSON.stringify(a.features))+'<div class="note">同一表单按事件关联，未验证物理同步。特征向量仅供检查，未训练特征融合模型。</div>')+'</div><div class="box mt">'+table(['优先级','条件','决策'],[['1','缺失、静音、置信度未知或低于 0.75','人工复核'],['2','同时存在正常与异常','冲突复核'],['3','三项均异常','不合格'],['4','三项均正常','合格']])+'</div>'+reviewList()
if(p===4)html+='<div class="grid two mt">'+diagnosis()+box(head(7,'证据核验')+labels.map((l,i)=>kv(l,status(a.s[i]))).join('')+kv('已匹配知识条目',a.refs.length)+'<div class="note">依据检测标签匹配本地条目。VLM、向量检索及 LangGraph 未连接。</div>')+'</div><section class="box mt">'+head(5,'本地知识库 · 示例','<input placeholder="搜索编号或内容" oninput="searchKB(this.value)">')+'<div id="kb" class="mt"></div></section>'
if(p===5)html+=report()
if(p===6)html+='<section class="box mt">'+head(6,'本机检测记录','<input placeholder="产品 / 批次 / 检测 ID" oninput="records(this.value)">')+'<div class="mt" id="records"></div><small>含 6 条内置案例。新增记录保存在当前浏览器，清除站点数据会删除记录。</small></section>'
if(p===7)html+='<div class="note">25 个工单附件原型仅供静态对照。切换至模型推理可查看实测指标。浏览器筛查记录与模型记录分开保存。</div>'+[1,2,3,4].map(refs).join('')
if(p>0&&p<=4)html+=refs(p)
if(p>0&&p<6)html+='<details class="box mt"><summary>当前事件 · 结构化数据</summary><pre>'+esc(JSON.stringify(jsonData(),null,2))+'</pre></details>'
$('article').innerHTML=html+'<p class="muted mt">仅供联调 · 内置案例为模拟数据，本地筛查未接入训练模型，不能作为验收指标。</p>'
if(p===6)records('');if(p===4)searchKB('')
if(window.audioURL)URL.revokeObjectURL(window.audioURL);if($('audio'))$('audio').src=window.audioURL=URL.createObjectURL(x.sound)
draw();window.scrollTo(0,0)}
function searchKB(q){$('#kb').innerHTML=table(['编号','主题','内容','当前匹配'],kb.filter(k=>k.join('').toLowerCase().includes(q.toLowerCase())).map(k=>[k[0],k[1],'<div style="white-space:normal">'+k[2]+'</div>',analyze(current).refs.includes(k)?tag('命中','ok'):'—']))}
function records(q){let rows=historyRows.concat(demos.map((_,i)=>sample(i)).filter(x=>!historyRows.some(y=>y.inspection_id===x.inspection_id)))
$('#records').innerHTML=table(['检测 ID','产品 ID','批次 ID','来源','结论','复核次数','操作'],rows.flatMap((x,i)=>[x.product_id,x.batch_id,x.inspection_id].join().toLowerCase().includes(q.toLowerCase())?[[esc(x.inspection_id),esc(x.product_id),esc(x.batch_id),x.demo==null?'本地导入':'内置示例',status(analyze(x).result),x.reviews.length,btn('打开','openRow('+i+')')]]:[]));window.openRow=i=>{current=rows[i];go(0)}}
function download(){let a=document.createElement('a'),{sound,...data}=jsonData();a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download=current.inspection_id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function persist(x){return new Promise((resolve,reject)=>{if(!db)return reject(Error('无法访问本地数据库，请允许浏览器存储'));let tx=db.transaction('events','readwrite');tx.objectStore('events').put(x);tx.oncomplete=()=>{current=x;historyRows=[x,...historyRows.filter(y=>y.inspection_id!==x.inspection_id)];resolve()};tx.onabort=()=>reject(Error('存储失败，请检查磁盘空间'))})}
function review(){modal('人工复核','<div class="notice">'+esc(current.product_id)+' · '+analyze(current).summary+'</div><form><div class="grid two"><label>复核人<input name="person" required maxlength="30" pattern=".*\\S.*"></label><label>复核结论<select name="decision"><option>需复检</option><option>不合格</option><option>合格</option></select></label></div><label class="mt">复核意见<textarea required rows="4" maxlength="500" name="note"></textarea></label><button class="primary mt">提交并留痕</button></form>')
$('form').onsubmit=async e=>{e.preventDefault();let f=e.target;if(!f.note.value.trim())return $('#error').textContent='请填写有效意见'
try{await persist({...current,reviews:[...current.reviews,{name:f.person.value.trim(),note:f.note.value.trim(),decision:f.decision.value,time:new Date().toLocaleString()}]});dialog.close();go(5)}catch(err){$('#error').textContent=err.message}}}
function inputView(){
let field=(l,n,type='text',attr='required maxlength="50"')=>'<label>'+l+'<input type="'+type+'" name="'+n+'" '+attr+'></label>'
modal('新建水泵检测','<div class="note">本地处理 · 文件按本次事件模拟配对。至少上传一项，缺失项将触发复核。每个文件限 20 MB。</div><form><div class="grid two">'+field('产品 ID','product')+field('批次 ID','batch')+field('外观图像','photo','file','accept="image/png,image/jpeg,image/webp"')+field('尺寸图像 · 上传后点选两个端点','measure','file','accept="image/png,image/jpeg,image/webp"')+'</div><canvas id="pick" style="display:none;max-width:100%;height:auto;max-height:245px;margin:12px auto;cursor:crosshair"></canvas><div id="distance"></div><div class="grid mt">'+['标定比例 mm/px','标准外径 mm','公差 ± mm'].map((l,i)=>field(l,['scale','target','tol'][i],'number','required min="0.000001" step="any" value="'+[.02,50,.1][i]+'"')).join('')+'</div><div class="mt">'+field('水泵录音 · WAV / MP3','recording','file','accept="audio/wav,audio/mpeg"')+'</div><button class="primary mt">运行联合检测</button></form>')
let f=$('form'),c=$('#pick'),points=[],im,px,ctx=c.getContext('2d')
f.measure.onchange=async()=>{c.style.display='none';im=null;points=[];px=null;$('#distance').textContent='';if(!f.measure.files.length)return
try{im=await bitmap(f.measure.files[0]);c.width=im.width;c.height=im.height;c.style.display='block';ctx.drawImage(im,0,0);$('#distance').textContent='请依次点击外径两端，可重新点选'}catch(e){$('#error').textContent=e.message}}
c.onclick=e=>{let r=c.getBoundingClientRect();if(points.length===2)points=[];points.push([(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]);ctx.drawImage(im,0,0);ctx.strokeStyle='#23ffff';ctx.lineWidth=c.width/r.width*3;ctx.beginPath();points.forEach(([x,y])=>ctx.lineTo(x,y));ctx.stroke();ctx.fillStyle='#f04c20';points.forEach(([x,y])=>{ctx.beginPath();ctx.arc(x,y,ctx.lineWidth*1.5,0,7);ctx.fill()});px=points.length===2?Math.hypot(points[0][0]-points[1][0],points[0][1]-points[1][1]):null;$('#distance').textContent=px?px.toFixed(2)+' px · 再次点击可重选':'请选择第二个端点'}
f.onsubmit=async e=>{e.preventDefault();let files=[f.photo,f.measure,f.recording].map(el=>el.files[0]),[v,d,a]=files
let fail=m=>$('#error').textContent=m
if(!f.product.value.trim()||!f.batch.value.trim())return fail('请填写完整编号')
if(!v&&!d&&!a)return fail('请至少上传一项检测文件')
if(d&&!px)return fail('请在尺寸图上选择两个不同的端点')
if(files.some(y=>y?.size>20971520))return fail('单个文件不能超过 20 MB')
let x={product_id:f.product.value.trim(),batch_id:f.batch.value.trim(),inspection_id:'QC-'+Date.now(),pairing_type:'synthetic',files:files.map(y=>y?.name??null),time:new Date().toLocaleString(),version:'browser-heuristic-1.0',reviews:[],vision:null,audio:null,confidence:null,scale:+f.scale.value,target:+f.target.value,tol:+f.tol.value,px:px??null,points,diameter:d?+(px*f.scale.value).toFixed(8):null,dim:d?preview(c):null}
f.querySelector('button').disabled=true;fail('处理中…')
try{if(v)Object.assign(x,vision(await bitmap(v)));if(a)Object.assign(x,await audioFeatures(a));if(!dialog.open||$('form')!==f)return;await persist(x);dialog.close();go(0)}catch(err){fail(err.message);f.querySelector('button').disabled=false}}}
async function bitmap(f){if(f.size>20971520)throw Error('文件过大');let b=await createImageBitmap(f);if(b.width*b.height>24000000)throw Error('图像超过 2400 万像素');return b}
function preview(b){let c=document.createElement('canvas'),k=Math.min(1,1200/Math.max(b.width,b.height));c.width=b.width*k;c.height=b.height*k;c.getContext('2d').drawImage(b,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.91)}
function vision(b){let c=document.createElement('canvas');c.width=c.height=256;let g=c.getContext('2d');g.drawImage(b,0,0,256,256);let best=-1,X,Y
for(let i=0;i<8;i++)for(let j=0;j<8;j++){let u=g.getImageData(i*32,j*32,32,32).data,sum=0,sq=0;for(let k=0;k<u.length;k+=4){let z=(u[k]+u[k+1]+u[k+2])/3;sum+=z;sq+=z*z}let v=Math.sqrt(Math.max(0,sq/1024-(sum/1024)**2))/128;if(v>best){best=v;X=i;Y=j}}
c.width=b.width;c.height=b.height;g.drawImage(b,0,0);g.lineWidth=Math.max(2,b.width/180);g.strokeStyle='#ff6035';g.strokeRect(X*b.width/8,Y*b.height/8,b.width/8,b.height/8)
return {vision:+best.toFixed(5),region:'第 '+(Y+1)+' 行 · 第 '+(X+1)+' 列',pic:preview(c)}}
async function audioFeatures(sound){
let ctx=new AudioContext(),b;try{b=await ctx.decodeAudioData(await sound.arrayBuffer())}finally{await ctx.close()}
let u=b.getChannelData(0).subarray(0,b.sampleRate*30),peaks=Array(800).fill(0),spec=[],sum=0
for(let i=0;i<u.length;i++){let j=Math.floor(i*800/u.length);peaks[j]=Math.max(peaks[j],Math.abs(u[i]));sum+=u[i]*u[i]}
for(let i=0;i<100;i++)for(let k=1;k<=45;k++){let re=0,im=0;for(let j=0;j<256;j++){let z=(u[Math.floor(i*Math.max(0,u.length-256)/99)+j]||0)*(.5-.5*Math.cos(2*Math.PI*j/255)),t=2*Math.PI*k*j/256;re+=z*Math.cos(t);im+=z*Math.sin(t)}spec.push(Math.min(1,Math.log1p(Math.hypot(re,im))/4))}
let peak=Math.max(...peaks),crest=sum?peak/Math.sqrt(sum/u.length):0
return {audio:+Math.min(1,crest/12).toFixed(5),silent:!sum,crest:+crest.toFixed(4),peaks:peaks.map(v=>v/(peak||1)),spec,duration:u.length/b.sampleRate,rate:b.sampleRate,sound}}
choose(0)
if(location.hash==='#history')go(6)
if(location.hash==='#references')go(7)
if(location.hash==='#upload')inputView()
let req=indexedDB.open('IndustrialQC-v1',1)
req.onupgradeneeded=()=>req.result.createObjectStore('events',{keyPath:'inspection_id'})
req.onsuccess=()=>{db=req.result;db.transaction('events').objectStore('events').getAll().onsuccess=e=>{historyRows=e.target.result.reverse();if(!dialog.open){current=historyRows.find(y=>y.inspection_id===current.inspection_id)||current;go(page,focusTab)}}}
