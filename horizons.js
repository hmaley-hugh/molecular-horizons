// The default follows the device clock. A manual setting is kept for this page only.
let themeChoice='auto';
const moonIcon=$('#themeMode').innerHTML;
function applyTheme(){
 const h=new Date().getHours(),dark=themeChoice==='night'||(themeChoice==='auto'&&(h<7||h>=19)),b=$('#themeMode');
 document.documentElement.dataset.sky=dark?'night':'day';
 b.innerHTML=dark?'<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.6"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>':moonIcon;
 b.title=(dark?'Switch to day':'Switch to night')+' · '+(themeChoice==='auto'?'Auto':'Manual')+' · Double-click for auto';
 b.setAttribute('aria-label',dark?'Switch to day':'Switch to night')
}
$('#themeMode').onclick=()=>{themeChoice=document.documentElement.dataset.sky==='night'?'day':'night';applyTheme()};
$('#themeMode').ondblclick=()=>{themeChoice='auto';applyTheme();toast('Theme follows local time')};
applyTheme();setInterval(()=>{if(themeChoice==='auto')applyTheme()},60000);

function hidePicker(){
 const box=$('#structurePicker');
 if(box.matches(':popover-open'))box.hidePopover()
}
function positionPicker(){
 const r=$('#chooseTitle').getBoundingClientRect(),box=$('#structurePicker');
 const t=Math.max(8,Math.min(r.bottom+7,window.innerHeight-340)),x=Math.max(8,Math.min(innerWidth-Math.min(430,innerWidth-16)-8,r.left));
 box.style.left=x+'px';box.style.top=t+'px';box.style.maxHeight=(window.innerHeight-t-12)+'px'
}
$('#chooseTitle').onclick=()=>{
 const box=$('#structurePicker');if(box.matches(':popover-open'))return hidePicker();
 $('#otherMatches').hidden=!base?.db;
 positionPicker();box.showPopover()
};
$('#structurePicker').ontoggle=e=>$('#chooseTitle').setAttribute('aria-expanded',String(e.newState==='open'));
addEventListener('resize',()=>{if($('#structurePicker').matches(':popover-open'))positionPicker()});
$('#closePicker').onclick=hidePicker;
$('#returnResults').onclick=$('#otherMatches').onclick=()=>{hidePicker();if(typeof reopenArchive==='function')reopenArchive()};
$('#structurePicker').addEventListener('click',e=>{if(e.target.closest('[data-solo],#add,#changeLigand,#dockNow,#returnModel,#poseZoom,[data-rate]'))hidePicker()},true);
$('#system').addEventListener('change',hidePicker);
function hoverSource(g,layer){
 const x=layer.owner;
 if(x?.crystal==='a2a'){
  const id=crystalViews[x.record][0];
  return (id==='5MZP'&&g.seq>=1001&&g.seq<=1106?'BRIL':g.res==='CFF'?'A2A complex':'A2A receptor')+' · '+id
 }
 if(x?.db)return (['3RFM','5MZP'].includes(x.db.id)?(x.db.id==='5MZP'&&g.seq>=1001&&g.seq<=1106?'BRIL':'A2A receptor'):'Chain '+g.chain)+' · '+x.db.id;
 return layer.name
}
$('#loadCondition').onclick=()=>{
 if(base.empty)return promptStart.pick(true);
 openFiles(true);
 const t=$('#temp').value,p=$('#ph').value,env=$('#medium').value.trim();
 $('#notes').value=[t?t+' °C':'',p?'pH '+p:'',env].filter(Boolean).join(' · ').slice(0,120);
 $('#openTitle').textContent='Import structure';
 $('#fileLead').textContent='Open a saved prediction or experimental structure for the same protein. Verify the settings below. Files stay local.'
};

// Sample metadata from RCSB PDB. Keep crystal preparation separate from diffraction.
const archivePreparation={"1A6K":{"growthPH":7,"growthK":null,"dataK":90,"accessions":["P02185"]},"1A6M":{"growthPH":7,"growthK":null,"dataK":100,"accessions":["P02185"]},"1A6N":{"growthPH":7,"growthK":null,"dataK":100,"accessions":["P02185"]},"1AO6":{"growthPH":7.5,"growthK":null,"dataK":293,"accessions":["P02768"]},"1BEB":{"growthPH":6.5,"growthK":null,"dataK":293,"accessions":["P02754"]},"1CLL":{"growthPH":null,"growthK":null,"dataK":null,"accessions":["P0DP23"]},"1EMA":{"growthPH":8.2,"growthK":null,"dataK":295,"accessions":["P42212"]},"1HHO":{"growthPH":null,"growthK":null,"dataK":null,"accessions":["P68871","P69905"]},"1HRC":{"growthPH":null,"growthK":null,"dataK":null,"accessions":["P00004"]},"1LYZ":{"growthPH":null,"growthK":null,"dataK":null,"accessions":["P00698"]},"1MOB":{"growthPH":null,"growthK":null,"dataK":null,"accessions":["P02185"]},"1MSO":{"growthPH":6.3,"growthK":298,"dataK":120,"accessions":["P01308"]},"5MZP":{"growthPH":5.5,"growthK":293,"dataK":100,"accessions":["P0ABE7","P29274"]},"4F5S":{"growthPH":6.5,"growthK":293,"dataK":100,"accessions":["P02769"]},"3RFM":{"growthPH":8.2,"growthK":277,"dataK":200,"accessions":["P29274"]},"2HHB":{"growthPH":null,"growthK":null,"dataK":null,"accessions":["P68871","P69905"]},"2CBA":{"growthPH":null,"growthK":null,"dataK":null,"accessions":["P00918"]},"1YMB":{"growthPH":null,"growthK":null,"dataK":null,"accessions":["P68082"]},"1UBQ":{"growthPH":null,"growthK":null,"dataK":null,"accessions":["P0CG48"]},"1U7R":{"growthPH":7,"growthK":277,"dataK":100,"accessions":["P02185"]},"1PRW":{"growthPH":5.4,"growthK":296,"dataK":100,"accessions":["P62157"]},"1MYG":{"growthPH":null,"growthK":null,"dataK":null,"accessions":["P02189"]}};
const conditionNames=['#temp','#ph','#medium'];
const celsius=k=>Number.isFinite(k)?String(+(k-273.15).toFixed(2)):'';
let conditionSource=null;
function assayFields(){return {t:'25',p:selectedAssay().ph.toFixed(1),m:$('#assayChoice').value==='oxy'?'Phosphate buffer':'',label:'Oxygen assay'} }
function unmatchedMedium(s){return !!s&&(!isDemo||!/^phosphate buffer$/i.test(s)||$('#assayChoice').value!=='oxy')}
function localSettings(src,notes,role){
 const c=(key)=>{const hit=src.match(new RegExp('(?:^|\\n)_'+key+'[ \\t]+[\'"]?([0-9]+(?:\\.[0-9]+)?)(?:[\'"]?\\s|$)','i'));return hit?+hit[1]:null};
 const nmr=/SOLUTION NMR/i.test(src),cr=/X-RAY DIFFRACTION|NEUTRON DIFFRACTION/i.test(src);
 if(!predictionRole(role)&&(nmr||cr)){
  const k=c(nmr?'pdbx_nmr_exptl_sample_conditions.temperature':'exptl_crystal_grow.temp'),p=c(nmr?'pdbx_nmr_exptl_sample_conditions.pH':'exptl_crystal_grow.pH');
  if(k||p!=null)return {t:celsius(k),p,m:nmr?'Solution':'Crystal',label:nmr?'NMR sample':'Crystal growth'}
 }
 const fields=notes.split(/\s*[·;,]\s*/).map(s=>s.trim()).filter(Boolean);
 const t=fields.find(s=>/^-?\d+(?:\.\d+)?\s*°?C$/i.test(s)),p=fields.find(s=>/^pH\s*\d+(?:\.\d+)?$/i.test(s));
 return {t:t?.replace(/\s*°?C$/i,''),p:p?.replace(/^pH\s*/i,''),m:fields.find(s=>s!==p&&s!==t&&fields.length>1),label:notes?'File notes':'File conditions'}
}
function measurements(x){
 if(x.db)return x.db;
 if(x.crystal||x.ligandKey||x.variantReference||x.demo==='variant'){
  const id=x.crystal?crystalViews[x.record][0]:x.file;
  if(Object.hasOwn(archivePreparation,id))return {id,type:'pdb',...archivePreparation[id],method:'X-ray'}
 }
 return null
}
function sourceFields(x){
 if(!x)return {};
 if(isDemo&&x===base)return assayFields();
 if(x.sourceSettings)return x.sourceSettings;
 const a=measurements(x);
 if(!a||a.type!=='pdb')return {label:kindOf(x)==='Predicted'?'Model conditions unknown':'Study settings'};
 if(typeof seriesData!=='undefined'&&seriesData[a.id])return {t:celsius(seriesData[a.id][0]),p:'4.6',m:'Crystal',label:'Diffraction T · growth pH'};
 const nmr=a.nmr||/NMR/i.test(a.method||''),cr=/diffraction|x-ray|crystallograph/i.test(a.method||'');
 if(nmr)return {t:celsius(a.nmrK??a.sampleK),p:a.nmrPH??a.samplePH,m:/micelle/i.test(a.title||'')?'Micelles':/solution NMR/i.test(a.method)?'Solution':'',label:'NMR sample'};
 if(cr){
  const k=a.growthK??a.sampleK,p=a.growthPH??a.samplePH;
  const m=a.id==='5MZP'?'Lipidic cubic phase':'Crystal';
  return {t:celsius(k??a.dataK??a.measuredK),p,m,label:k!=null?'Crystal growth':(a.dataK??a.measuredK)!=null?(p!=null?'Diffraction T · growth pH':'Diffraction'):'Crystal sample'}
 }
 return {label:'Deposited sample'}
}
function setFields(s){
 for(const [i,k] of ['t','p','m'].entries())$(conditionNames[i]).value=s[k]??'';
 $('#conditions').open=true
}
function different(s,t,p,m){
 const cmp=(a,b)=>String(a??'')===String(b??'')||a!=null&&a!==''&&b!=null&&b!==''&&+a===+b;
 return !cmp(s.t,t)||!cmp(s.p,p)||(s.m||'').trim().toLowerCase()!==m.trim().toLowerCase()
}
function settingsChanged(x){
 if(!x)return;
 if(conditionSource!==x){
  if(!applyingModel){clearConditionRun();editingSettings=null}
  conditionSource=x;
  if(!applyingModel)setFields(sourceFields(x))
 }
 showEnsemble(x);
 updateJoint()
}
function updateEffects(t,p,medium){
 if(!base)return;
 const x=activeLayer(),s=sourceFields(x),a=measurements(x),changed=different(s,t,p,medium);
 syncConditionRun(x);
 const reset=$('#restoreSettings'),want=x.asked,has=want&&[want.t,want.p,want.m].some(v=>v!=null&&v!=='');
 $('#contextTag').textContent=changed?'Edited settings':s.label||'Study settings';
 reset.hidden=!changed&&!has;reset.textContent=changed?'Reset':'Use request';
 reset.onclick=()=>{clearConditionRun();editingSettings=null;setFields(changed?s:{...s,t:want.t??s.t,p:want.p??s.p,m:want.m||s.m});updateJoint()};
 $('#recordContext').hidden=true;$('#findEffects').hidden=true;
 if(x.db&&typeof archiveEffects==='function')archiveEffects(x.db,t,p,medium);
 else if(!isDemo&&!base?.horse&&readings.length===0)$('#unsupported').hidden=true;
 if(a&&a.type==='pdb'&&!(typeof seriesData!=='undefined'&&seriesData[a.id])){
  const msg=$('#limited');
  if(!changed){
   msg.textContent=s.label==='Crystal growth'&&Number.isFinite(a.dataK)?(x.db?'':'Collected at '+a.dataK+' K. The fields show crystal growth conditions.'):a.nmr?'The fields describe the NMR sample.':'Only reported values are filled in.';
   if((x.crystal==='a2a'||a.id==='3RFM'||a.id==='5MZP')&&has)msg.textContent+=' The cell membrane effect is unknown.'
  }else{
   msg.textContent=differenceNote(a,s,t,p,medium)
  }
 }
 if(isDemo&&x!==base&&kindOf(x)==='Predicted')$('#contextTag').textContent=changed?'Edited settings':'No model settings';
 if(!x.db&&x!==base&&kindOf(x)==='Predicted'){
  $('#limited').textContent='This software output shows one conformation. A response to the edited settings was not evaluated.'
 }
 const match=readings.filter(r=>{
  if(!changed||r.detached||!r.setup||!r.left||r.left!==x||!r.right)return false;
  if(/^(?:temperature|temp)\s*\(?°?C\)?$/i.test(r.condition))return t!==''&&String(s.t??'')!==''&&+s.t===r.a&&+t===r.b&&!different(s,s.t,p,medium);
  return /^ph$/i.test(r.condition)&&p!==''&&String(s.p??'')!==''&&+s.p===r.a&&+p===r.b&&!different(s,t,s.p,medium)
 }).sort((a,b)=>Number(a.kind!=='Measured')-Number(b.kind!=='Measured'));
 if(match.length)$('#limited').textContent=match.map(r=>r.kind+' · '+r.tool+' · '+summaryText(r)).join(' ');
 $('#limited').classList.toggle('keepDetail',!!(match.length||typeof seriesData!=='undefined'&&seriesData[a?.id]));
 displayMeasured(x);drawSoftware(x,a,match);
 if(typeof expandedEvidence!=='undefined')expandedEvidence.refresh(x,a);
 if(typeof recordEvidenceUI!=='undefined')recordEvidenceUI.refresh(x,a,match);
}
function differenceNote(a,s,t,p,m){
 const ref='Shape change was not evaluated. ';
 if(m&&m.toLowerCase()!==(s.m||'').toLowerCase())return ref+'A different medium can change the relative populations of conformations. This entry does not give their direction or size.';
 if(p!==''&&String(s.p??'')!==''&&+p!==+s.p)return ref+(+p<+s.p?'Lower':'Higher')+' pH can change residue charge and contacts. This structure alone cannot identify a shift in shape.';
 if(t!==''&&s.t&&+t!==+s.t)return ref+'Temperature can change the spread of conformations. A single structure cannot tell us which shape would dominate.';
 return ref+'A comparable experiment or condition-specific prediction is needed.'
}
function drawSoftware(x,a,match){
 const list=$('#modelViews');list.replaceChildren();
 const buttons=[];
 for(const [i,l] of layers().entries()){
  if(l.conditionView)continue;
  if(!predictionRole(l.role)&&l.demo!=='calculated'&&!(l===base&&x!==base))continue;
  const on=x===l,ref=l===base&&x!==base&&!predictionRole(l.role);
  const label=ref?'Reference':l.db?l.source:l.name,matched=match.find(r=>r.right===l);
  buttons.push({label,tag:on?'In view':matched?'Matched':l.demo==='af'||l.histone||l.db?'Static':l.notes||'Saved',on,fn:()=>viewLayer(l)})
 }
 if(typeof softwareChoices==='function')softwareChoices(a,buttons);
 list.hidden=!buttons.length;if(!buttons.length)return;
 const h=document.createElement('h3');h.textContent='Software models';list.append(h);
 for(const b of buttons){
  const link=document.createElement('button');link.type='button';link.className='softRow';link.disabled=!!b.on;
  const name=document.createElement('span'),tag=document.createElement('small');name.textContent=b.label;tag.textContent=b.tag+(b.on?'':'  ›');link.append(name,tag);
  link.onclick=b.fn;list.append(link)
 }
}
