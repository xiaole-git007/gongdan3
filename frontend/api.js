async function api(path,body){
 const response=await fetch('/api/'+path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(!response.ok)throw Error('请求失败 '+response.status+' · 请检查输入、样本与模型文件')
 return response.json()
}
