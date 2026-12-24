let data={},records=JSON.parse(localStorage.qc03events||'[]'),x=records[0],page=0,busy=false
const keys=['vision','dimension','audio'],datasets=['PCB 缺陷检测','螺丝异常定位','铸件分类','水泵音频','跨工况泛化'],fmt=n=>n==null?'—':Number(n).toFixed(4)
function save(){localStorage.qc03events=JSON.stringify(records)}
function popup(title,html){dialog.innerHTML=head(7,title,btn('✕','dialog.close()'))+html;dialog.showModal()}
function setup(){
 popup('新建联合检测','<a href="/?mode=local#upload">使用自己的文件进行本地筛查 ›</a><div class="note">使用冻结样本索引。D03 和 D04 无同步证明，标定比例为演示值。</div><form><div class="grid two">'+
 [['产品 ID','product_id','PUMP-0128'],['批次 ID','batch_id','B-03'],['铸件索引 0–159','vision_index',80],['录音索引 0–199，留空测试缺失','audio_index',0],['比例 mm/px','mm_px',0.2],['标准外径 mm','target',50],['公差 ± mm','tolerance',0.1]].map(([l,k,v],i)=>'<label>'+l+'<input name="'+k+'" value="'+v+'" '+(i===3?'':'required ')+(i<2?'pattern="[A-Za-z0-9_\\-]{1,48}"':'type="number" '+(i<4?'min="0" max="'+(i===2?159:199)+'"':'min="0.00001" step="any"'))+'></label>').join('')+
 '<label>视觉语言模型<select name="use_vlm"><option value="1">本地 Moondream</option><option value="0">禁用</option></select></label></div><button class="mt primary">开始检测</button></form>')
 $('form').onsubmit=e=>{e.preventDefault();let q=Object.fromEntries(new FormData(e.target));if(q.audio_index==='')q.audio_index=null;dialog.close();run(q)}
}
async function run(q={}){
 if(busy)return
 busy=true;$('article').innerHTML=box('<h2>正在运行联合检测…</h2><p class="mt">加载铸件分类、外径测量、水泵声学模型和本地诊断流程。首次推理可能需要一分钟。</p>')
 try{x=await api('run',q);x.reviews=[];records.unshift(x);save();busy=false;go(0)}
 catch(e){busy=false;$('article').innerHTML=box(esc(e.message)+btn('重新配置','setup()')+btn('验收与追溯','go(7)'))}
}
function plots(m,c){
 if(!c)return
 let w=c.width=m[0].length,h=c.height=m.length,g=c.getContext('2d'),a=m.flat(),low=Math.min(...a),diff=Math.max(...a)-low||1
 m.forEach((r,y)=>r.forEach((v,i)=>{let p=(v-low)/diff;g.fillStyle='hsl('+(232-205*p)+' 83% '+(12+48*p)+'%)';g.fillRect(i,h-y-1,1,1)}))
}
async function mel(d,i){if(i==null)return;let m=await api('audio/'+d+'/'+i);plots(m.mel,$('#mel'));if($('#ascore'))$('#ascore').textContent='异常分数 '+fmt(m.score)+'　阈值 '+fmt(m.threshold)}
function cards(i){
 let r=x.report.event.evidence.find(e=>e.modality===keys[i]),ng=x.report.fusion.flags[keys[i]],v=x.source_indices.vision_index,a=x.source_indices.audio_index,d=x.dimension
 let mark=''
 if(i===1&&d){let [cx,cy,rad]=d.circle;mark='<svg style="position:absolute;width:100%;height:100%" viewBox="0 0 '+d.size.join(' ')+'"><circle cx="'+cx+'" cy="'+cy+'" r="'+rad+'" fill="none" stroke="#38f0ff" stroke-width="2"/><path d="M'+(cx-rad)+' '+cy+'h'+rad*2+'" stroke="#38f0ff" stroke-width="2"/></svg>'}
 return box(head([1,10,2][i],labels[i],tag(r?ng?'异常':'正常':'缺失',r?ng?'bad':'ok':'warn'))+
 '<div class="media">'+(i===2?(r?'<canvas id="mel"></canvas>':'<small>无录音</small>'):'<img src="/api/media/D03/'+v+'">'+mark)+'<label>'+esc(r?.case_id)+'</label></div>'+
 kv(['外观异常分数','估算外径 · mm','声学距离'][i],'<span class="metric">'+(i===1&&d?d.value_mm.toFixed(2):fmt(r?.score))+'</span>')+
 kv(i===1?'模拟公差':'判定阈值',i===1?x.source_indices.target+' ± '+x.source_indices.tolerance:fmt(r?.threshold))+
 '<div class="row between sep"><small>'+['ResNet18 · 翻转集成','圆检测 · 模拟比例','Log-Mel · KNN'][i]+'</small>'+btn('详情 ›','go('+(i===2?2:1)+')')+'</div>')
}
function fusion(){let f=x.report.fusion;return box(head(3,'多模态判定',tag(f.decision,f.decision==='合格'?'ok':'warn'))+'<div class="notice">'+esc(f.reasons.join('、')||'各模态一致')+' · 模拟配对禁止放行</div>'+kv('融合风险指数（非概率）',fmt(f.risk))+kv('复核结论',esc(x.reviews.at(-1)?.decision||'未复核'))+'<div class="row between sep">'+btn('融合依据 ›','go(3)')+btn('人工复核','review()','primary')+'</div>')}
function diagnosis(){let r=x.report;return box(head(4,'智能诊断',tag('LangGraph'))+'<div class="copy mt"><b>'+esc(r.model)+' · '+esc(r.vlm_status)+'</b><p>'+esc(r.observation||'未取得视觉描述，按检测证据检索')+'</p><p>'+esc(r.advice)+'</p></div>'+btn('质量报告 ›','go(5)'))}
function review(){
 popup('人工复核','<form class="mt"><label>复核人代号<input name="reviewer" required maxlength="32" pattern=".*\\S.*"></label><label>结论<select name="decision"><option>需复检</option><option>不合格</option><option>合格</option></select></label><label>意见<textarea name="opinion" maxlength="500" required></textarea></label><button class="primary mt">保存至本机</button></form>')
 $('form').onsubmit=e=>{e.preventDefault();let q=Object.fromEntries(new FormData(e.target));if(!q.opinion.trim())return;x.reviews.push({...q,time:new Date().toLocaleString()});save();dialog.close();go(5)}
}
function download(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(x,null,2)],{type:'application/json'}));a.download=x.report.event.inspection_id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
function dashboard(){
 let rows=datasets.map((n,i)=>{let k='D0'+(i+1),z=data[k],m=['mAP50','AUROC','F1','AUROC','AUROC'][i]
 if(!z)return [k,n,'待运行']
 let delta=z.candidate[m]-z.baseline[m]
 return [k,n,z.n,m,fmt(z.baseline[m]),'<b>'+fmt(z.candidate[m])+'</b>',tag((delta>0?'+':'')+fmt(delta),delta<0?'bad':delta>0?'ok':''),fmt(z.candidate.recall),btn('详情','detail('+i+')')]})
 return '<div class="grid mt">'+[box(head(7,'冻结样本')+'<div class="metric mt">'+datasets.reduce((n,_,i)=>n+(data['D0'+(i+1)]?.n||0),0)+' 条</div>'),box(head(3,'自动化测试')+'<div class="metric mt">'+(data.tests?.passed??'—')+' / '+(data.tests?.total??'—')+'</div>'),box(head(4,'配对类型')+'<div class="metric mt">synthetic</div>')].join('')+'</div><div class="box mt">'+head(6,'工单 02 → 工单 03 · 同集对照','<a href="/docs" target="_blank">API 文档 ↗</a>')+'<div class="mt">'+table(['编号','任务','样本','主指标','基线','候选','变化','候选召回',''],rows)+'</div><div class="notice">D02 召回下降，D04 仍有明显漏检，D05 跨域退化。人工审核、真实配对与标准件精度验证尚未完成。</div></div>'+
 '<div class="grid two mt">'+box(head(2,'D04 · 加噪压力测试')+table(['增强条件','AUROC','召回','F1'],Object.entries(data.D04?.stress||{}).map(([k,v])=>[k+' dB',fmt(v.AUROC),fmt(v.recall),fmt(v.F1)])))+box(head(7,'交付与核验')+'<div class="copy mt">'+['四个算法模块与 FastAPI','参数、阈值与冻结划分','关联、报告及 OpenAPI Schema','单元、集成、黄金与安全测试','实验记录与误判分析','运行文档与 AI 辅助记录','Git 分支与 PR'].map((s,i)=>kv(s,'<a target="_blank" href="'+['https://github.com/xiaole-git007/gongdan3/tree/main/algorithms','/api/artifact/config','/docs','/api/artifact/tests','/api/artifact/experiment','/api/artifact/docs','https://github.com/xiaole-git007/gongdan3/pulls?q=is%3Apr+is%3Aclosed'][i]+'">查看 ↗</a>')).join('')+'</div>')+'</div>'
}
function detail(i){let z=data['D0'+(i+1)];popup(datasets[i],table(['项目','基线','候选'],Object.keys(z.baseline).map(k=>[k,fmt(z.baseline[k]),fmt(z.candidate[k])]))+'<p class="mt">候选误判样本（前 10 条）</p>'+esc(z.errors?.slice(0,10).join(' · ')||'见检测框计数'))}
async function inspect(d){
 let n=Number($('#idx').value),area=$('#detail');area.textContent='推理中…'
 try{
 if(d==='D04'||d==='D05'){area.innerHTML='<div class="media"><canvas id="mel"></canvas></div><audio controls src="/api/media/'+d+'/'+n+'"></audio><p id="ascore"></p>';await mel(d,n);return}
 let z=await api('vision/'+d+'/'+n),im=new Image();im.src='/api/media/'+d+'/'+n;await im.decode()
 area.innerHTML='<canvas style="max-width:100%;max-height:430px"></canvas><p>异常分数 '+fmt(z.score)+'　阈值 '+fmt(z.threshold)+'</p>'
 let c=area.querySelector('canvas'),g=c.getContext('2d');c.width=im.width;c.height=im.height;g.drawImage(im,0,0)
 if(z.boxes){g.strokeStyle='#ff4226';g.lineWidth=2;g.fillStyle='#ff4226';g.font='bold 15px Arial';for(let [a,b,u,v,k,q] of z.boxes)if(q>=z.threshold){g.strokeRect(a,b,u-a,v-b);g.fillText('#'+k+' '+q.toFixed(2),a,b-3)}}
 if(z.heatmap){let h=document.createElement('canvas');plots(z.heatmap.reverse(),h);g.globalAlpha=.48;g.drawImage(h,0,0,c.width,c.height);}
 }catch(e){area.textContent='请检查样本索引和本地资源'}
}
function go(p){
 if(busy)return
 page=p;navigation(p)
 let h='<div class="row between"><h1>'+(p?names[p]:'综合质检工作台')+'</h1><div class="row">'+(p===5?btn('导出 JSON','download()','')+btn('打印 / PDF','print()','primary'):btn(icon(8)+'新建检测','setup()','primary'))+'</div></div>'
 if(p===7)h+=dashboard()+'<div class="box mt row wrap"><b>本地工具</b><a href="/?mode=local#upload">上传图像与录音</a><a href="/?mode=local">6 个模拟案例</a><a href="/?mode=local#references">25 个原型页面</a></div>'
 else if(p===6)h+='<div class="note">这里显示模型推理记录。<a href="/?mode=local#history">查看本地筛查记录 ›</a></div><div class="box mt">'+table(['产品','检测事件','初判','复核',''],records.map((y,i)=>[esc(y.report.event.product_id),esc(y.report.event.inspection_id),y.report.fusion.decision,y.reviews.length,btn('打开','x=records['+i+'];go(0)')]))+'</div>'
 else if(!x)h+='<div class="note">请先新建检测</div>'
 else{
 let r=x.report,e=r.event,f=r.fusion
 h+='<div class="box mt"><div class="meta"><b>'+(x.example?'联调样例 · ':'')+esc(e.product_id)+'</b><span>批次 '+esc(e.batch_id)+'</span><span>'+esc(e.inspection_id)+'</span>'+tag('synthetic · 模拟配对','warn')+'<div class="grow"></div><small>'+new Date(x.created_at).toLocaleString()+'</small></div></div>'
 if(!p||p===5)h+='<div class="grid mt">'+[0,1,2].map(cards).join('')+'</div><div class="grid two mt">'+fusion()+diagnosis()+'</div>'
 if(p===1||p===2)h+='<div class="box mt"><div class="row wrap"><select id="dataset">'+(p===1?['D01 · PCB 0–139','D02 · 螺丝 0–158','D03 · 铸件 0–159']:['D04 · 水泵 0–199','D05 · 跨域 0–179']).map(s=>'<option value="'+s.slice(0,3)+'">'+s+'</option>').join('')+'</select><input id="idx" type="number" min="0" value="0">'+btn('运行推理',"inspect(document.getElementById('dataset').value)",'primary')+'</div><div id="detail" class="mt"></div></div>'+(p===1?'<div class="grid two mt">'+cards(1)+box(head(10,'尺寸与标定')+'<p class="note">当前事件采用圆检测和模拟比例。可在接口文档中调用 /api/calibrate 和 /api/measure 校正端点。</p><a href="/docs" target="_blank">打开标定接口 ↗</a><pre>'+esc(JSON.stringify(x.dimension,null,2))+'</pre>')+'</div>':'')
 if(p===3)h+='<div class="grid two mt">'+fusion()+box(head(3,'归一化特征 · 风险指数')+keys.map((k,i)=>kv(labels[i],fmt(f.features[k]))).join('')+'<p class="note">比例 r = 分数 / 阈值，特征为 r / (1 + r)。权重依次为 40%、35%、25%。证据缺失和冲突优先复核。</p>')+'</div>'
 if(p===4)h+='<div class="grid two mt">'+diagnosis()+box(head(7,'检索证据 · 示例知识库')+r.citations.map(c=>'<p class="note">'+esc(c.id)+' '+esc(c.excerpt)+'</p>').join('')+'<small>本地 TF-IDF 检索 · VLM 只描述图像，不参与放行决策。</small>')+'</div>'
 if(p===5)h+='<div class="box mt">'+head(6,'复核历史')+table(['时间','复核人','结论','意见'],x.reviews.map(v=>[v.time,esc(v.reviewer),esc(v.decision),esc(v.opinion)]))+'</div>'
 if(p>2)h+='<details class="box mt"><summary>查看结构化报告</summary><pre>'+esc(JSON.stringify(x,null,2))+'</pre></details>'
 }
 $('article').innerHTML=h+'<p class="mt muted">工单 03 · 本地推理　|　D03 与 D04 未同步采集，尺寸使用模拟标定，仅供联调。</p>'
 if(x&&(p===0||p===5))mel('D04',x.source_indices.audio_index).catch(()=>{})
 if(x&&(p===1||p===2)){if(p===1)$('#dataset').value='D03';$('#idx').value=p===1?x.source_indices.vision_index:x.source_indices.audio_index??0;inspect($('#dataset').value)}
 window.scrollTo(0,0)
}
api('dashboard').then(d=>{data=d;if(!x&&data.e2e){x={...data.e2e,reviews:[],example:true};records.push(x)}go(7)}).catch(e=>$('article').textContent=e.message)


