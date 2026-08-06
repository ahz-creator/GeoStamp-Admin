const $=s=>document.querySelector(s), operatorsEl=$('#operators'), tpl=$('#operatorTemplate');
let operators=[];
const defaults=[['jazz','Jazz / Warid','JZZ','Jazz, Mobilink, PMCL, Warid'],['zong','Zong','ZNG','Zong, CMPak, China Mobile'],['telenor','Telenor','TNR','Telenor, Telenor Pakistan'],['ufone','Ufone','UFN','Ufone, PTML, Ufone (PTCL)'],['ptcl','PTCL','PTL','PTCL, Pakistan Telecommunication'],['sco','SCO','SCO','SCO, SCOM, Special Communications']];
function slug(v){return v.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}
function addOperator(data={}){const op={id:data.id||'',name:data.name||'',code:data.code||'',aliases:data.aliases||'',active:data.active!==false,radius:data.radius||25,csvText:data.csvText||''};operators.push(op);render()}
function render(){operatorsEl.innerHTML='';operators.forEach((op,i)=>{const n=tpl.content.cloneNode(true),root=n.querySelector('.operator'); const bind=(c,k)=>{const el=root.querySelector(c);el.value=op[k];el.oninput=()=>{op[k]=el.value;if(k==='name'&&!op.id)op.id=slug(el.value);renderTitle(root,op)}};bind('.name','name');bind('.code','code');bind('.id','id');bind('.aliases','aliases');bind('.radius','radius');root.querySelector('.active').checked=op.active;root.querySelector('.active').onchange=e=>op.active=e.target.checked;root.querySelector('.remove').onclick=()=>{operators.splice(i,1);render()};root.querySelector('.csv').onchange=async e=>{const f=e.target.files[0];if(f){op.csvText=await f.text();root.querySelector('.csvStatus').textContent=`${f.name} · ${op.csvText.split(/\r?\n/).filter(Boolean).length-1} rows`}};root.querySelector('.csvStatus').textContent=op.csvText?'CSV loaded':'No CSV selected';renderTitle(root,op);operatorsEl.append(n)})}
function renderTitle(root,op){root.querySelector('.title').textContent=op.name||'New operator'}
function makeConfig(owner,repo){const now=Date.now();return{schemaVersion:1,configVersion:new Date(now).toISOString(),generatedAt:now,organization:{id:$('#orgId').value.trim(),name:$('#orgName').value.trim(),active:true},operators:operators.map(op=>({id:op.id||slug(op.name),name:op.name,code:(op.code||op.name.slice(0,3)).toUpperCase(),aliases:op.aliases.split(',').map(x=>x.trim()).filter(Boolean),active:op.active,logoUrl:'',siteCsvUrl:op.csvText?`https://raw.githubusercontent.com/${owner}/${repo}/main/sites/${op.id||slug(op.name)}.csv`:'',defaultRadiusM:Number(op.radius)||25}))}}
function download(name,text,type='application/json'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();URL.revokeObjectURL(a.href)}
$('#download').onclick=()=>{const owner=$('#ghOwner').value.trim(),repo=$('#ghRepo').value.trim();download('config.json',JSON.stringify(makeConfig(owner,repo),null,2));operators.filter(x=>x.csvText).forEach(x=>download(`${x.id||slug(x.name)}.csv`,x.csvText,'text/csv'))};
async function githubPut(owner,repo,branch,path,content,token){const url=`https://api.github.com/repos/${owner}/${repo}/contents/${path}`;let sha;const current=await fetch(`${url}?ref=${encodeURIComponent(branch)}`,{headers:{Authorization:`Bearer ${token}`,Accept:'application/vnd.github+json'}});if(current.ok)sha=(await current.json()).sha;const body={message:`GeoStamp admin update ${path}`,content:btoa(unescape(encodeURIComponent(content))),branch,...(sha?{sha}:{})};const r=await fetch(url,{method:'PUT',headers:{Authorization:`Bearer ${token}`,Accept:'application/vnd.github+json','Content-Type':'application/json'},body:JSON.stringify(body)});if(!r.ok)throw new Error(`${path}: ${r.status} ${await r.text()}`)}
$('#publish').onclick=async()=>{const owner=$('#ghOwner').value.trim(),repo=$('#ghRepo').value.trim(),branch=$('#ghBranch').value.trim(),token=$('#ghToken').value.trim(),status=$('#status');if(!token)return status.textContent='Token required.';try{status.textContent='Publishing config…';const config=makeConfig(owner,repo);for(const op of operators.filter(x=>x.csvText)){status.textContent=`Publishing ${op.name} sites…`;await githubPut(owner,repo,branch,`sites/${op.id||slug(op.name)}.csv`,op.csvText,token)}await githubPut(owner,repo,branch,'config.json',JSON.stringify(config,null,2),token);status.textContent=`Published ${config.operators.length} operators. Android will use config version ${config.configVersion}.`}catch(e){status.textContent=`Publish failed: ${e.message}`}};

function cleanEvidence(raw={}){
 const id=String(raw.verificationId||raw.id||$('#evId').value).trim().toUpperCase();
 if(!id)throw new Error('Verification ID is required.');
 const capturedRaw=raw.capturedAt||raw.timestamp||$('#evCapturedAt').value;
 const capturedAt=typeof capturedRaw==='number'?capturedRaw:(capturedRaw?new Date(capturedRaw).getTime():Date.now());
 return {
   schemaVersion:1,
   verificationId:id,
   registryStatus:'PUBLIC_RECORD',
   evidenceStatus:String(raw.evidenceStatus||raw.status||$('#evStatus').value||'REGISTERED'),
   capturedAt,
   workspaceMode:String(raw.workspaceMode||$('#evWorkspace').value||''),
   primaryValue:String(raw.primaryValue||raw.operator||$('#evPrimary').value||''),
   secondaryValue:String(raw.secondaryValue||raw.siteId||$('#evSecondary').value||''),
   latitude:Number(raw.latitude??raw.lat??$('#evLat').value),
   longitude:Number(raw.longitude??raw.lon??$('#evLon').value),
   accuracyM:Number(raw.accuracyM??raw.accuracy??$('#evAccuracy').value),
   locationRisk:Boolean(raw.locationRisk??raw.locationIntegrityRisk??($('#evRisk').value==='true')),
   imageSha256:String(raw.imageSha256||raw.sha256||$('#evHash').value||''),
   markerVersion:Number(raw.markerVersion||1),
   publishedAt:Date.now(),
   publisher:'GeoStamp Admin'
 };
}
function fillEvidence(e){
 $('#evId').value=e.verificationId||e.id||'';
 $('#evStatus').value=e.locationRisk||e.locationIntegrityRisk?'REGISTERED — LOCATION RISK':(e.evidenceStatus||'REGISTERED');
 $('#evWorkspace').value=(e.workspaceMode||'organization').toLowerCase();
 $('#evPrimary').value=e.primaryValue||e.operator||'';
 $('#evSecondary').value=e.secondaryValue||e.siteId||'';
 $('#evLat').value=e.latitude??e.lat??'';
 $('#evLon').value=e.longitude??e.lon??'';
 $('#evAccuracy').value=e.accuracyM??e.accuracy??'';
 $('#evRisk').value=String(Boolean(e.locationRisk??e.locationIntegrityRisk));
 $('#evHash').value=e.imageSha256||e.sha256||'';
 const t=e.capturedAt||e.timestamp;
 if(t)$('#evCapturedAt').value=new Date(Number(t)).toISOString().slice(0,16);
}
$('#evidenceFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const data=JSON.parse(await f.text());fillEvidence(data);$('#evidenceStatus').textContent=`Loaded ${f.name}. Review fields before publishing.`}catch(err){$('#evidenceStatus').textContent=`Invalid JSON: ${err.message}`}};
$('#downloadEvidence').onclick=()=>{try{const e=cleanEvidence();download(`${e.verificationId.toLowerCase()}.json`,JSON.stringify(e,null,2))}catch(err){$('#evidenceStatus').textContent=err.message}};
$('#publishEvidence').onclick=async()=>{const owner=$('#ghOwner').value.trim(),repo=$('#ghRepo').value.trim(),branch=$('#ghBranch').value.trim(),token=$('#ghToken').value.trim(),status=$('#evidenceStatus');if(!token)return status.textContent='GitHub token required below.';try{const e=cleanEvidence();status.textContent=`Publishing ${e.verificationId}…`;await githubPut(owner,repo,branch,`evidence/${e.verificationId.toLowerCase()}.json`,JSON.stringify(e,null,2),token);status.textContent=`Published. Portal lookup is available for ${e.verificationId} after GitHub cache refresh.`}catch(err){status.textContent=`Publish failed: ${err.message}`}};

$('#addOperator').onclick=()=>addOperator();defaults.forEach(([id,name,code,aliases])=>addOperator({id,name,code,aliases}));


function decodeAdminPayload(raw){
 try{
   raw=decodeURIComponent(raw);
   raw=raw.replace(/-/g,'+').replace(/_/g,'/');
   while(raw.length%4)raw+='=';
   return JSON.parse(decodeURIComponent(escape(atob(raw))));
 }catch(e){throw new Error('Invalid GeoStamp import link')}
}
const adminQuery=new URLSearchParams(location.search);
if(adminQuery.get('e')){
 try{
   const imported=decodeAdminPayload(adminQuery.get('e'));
   fillEvidence(imported);
   $('#evidenceStatus').textContent=`Loaded ${imported.verificationId||'GeoStamp record'} from Android. Review, enter your GitHub token, then Publish Evidence Record.`;
   document.querySelector('#evId').scrollIntoView({behavior:'smooth',block:'center'});
 }catch(err){
   $('#evidenceStatus').textContent=err.message;
 }
}
