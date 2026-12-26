// A setting selects an existing record. Only public identifiers can cross the network.
// All local comparisons and all ranking by settings happen in this browser.
const settingFields=()=>({t:$('#temp').value,p:$('#ph').value,m:$('#medium').value.trim()});
const fieldKey=v=>JSON.stringify([v.t,v.p,v.m]);
const hasSetting=v=>v!=null&&String(v).trim()!=='';
const equalValue=(a,b)=>hasSetting(a)&&hasSetting(b)&&Number.isFinite(+a)&&Math.abs(+a- +b)<1e-7;
const envText=s=>String(s||'').trim().replace(/\s+/g,' ').toLowerCase();
const settingFits=(known,v)=>['t','p'].every(k=>!hasSetting(v[k])||equalValue(known[k],v[k]))&&(!v.m||envText(known.m)===envText(v.m));
const currentRun=q=>conditionRun===q&&base===q.host&&fieldKey(settingFields())===q.key;
const initialLayer=x=>x?.ensembleRoot||x;
const formatSetting=s=>[hasSetting(s.t)?s.t+' °C':'',hasSetting(s.p)?'pH '+s.p:'',s.m].filter(Boolean).join(' · ');
let editingSettings=null;
function measuredGroups(input){
 const x=initialLayer(input),a=measurements(x),options=[];
 if(!x?.model||x.empty||isDemo&&x===base||x.vina)return [];
 const add=(v,suffix='')=>{
  if(!hasSetting(v.t)&&!hasSetting(v.p))return;
  if(options.some(y=>!different(y.fields,v.t,v.p,v.m||'')))return;
  options.push({fields:v,label:formatSetting(v)+(suffix?' · '+suffix:'')})
 };
 // Offer whole experimental settings. Do not assemble combinations across studies.
 if(kindOf(x)==='Measured'||x.crystal||a?.type==='pdb')add(sourceFields(x));
 if(a?.type==='pdb'&&['3RFM','5MZP'].includes(a.id)){
  for(const key of crystalSets.a2a.keys){
   const id=crystalViews[key][0];
   add(sourceFields({crystal:'a2a',record:key}),id!==a.id?'Related construct':'')
  }
 }else if(typeof seriesData!=='undefined'&&a?.type==='pdb'&&(seriesData[a.id]||a.id==='1LYZ')){
  for(const id of Object.keys(seriesData))add(sourceFields({db:{id,type:'pdb'}}),a.id==='1LYZ'?'Related crystal':'')
 }else if(a&&typeof lastArchive!=='undefined'&&!a.complex){
  const ac=a.accession||(a.accessions?.length===1?a.accessions[0]:'');
  const records=ac&&(conditionCatalog.get(ac)||lastArchive?.results?.allSources||lastArchive?.results);
  const label=sourceFields(x).label;
  for(const row of records?.rows||[]){
   if(row.type!=='pdb'||row.id===a.id||row.accession!==ac||row.accessions?.length!==1||row.accessions[0]!==ac)continue;
   const fields=sourceFields({db:row});
   if(a.type==='pdb'&&fields.label!==label)continue;
   add(fields,'Related PDB')
  }
 }
 for(const y of layers()){
  if(y===x||y.empty||y.conditionView||y.demo||kindOf(y)!=='Measured'||!eligibleExperiment(x,y))continue;
  add(sourceFields(y),'Local')
 }
 return options.sort((a,b)=>Number(a.fields.t??Infinity)-Number(b.fields.t??Infinity)||Number(a.fields.p??Infinity)-Number(b.fields.p??Infinity))
}
function displayMeasured(x){
 const opts=measuredGroups(x),m=$('#measuredChoice'),fields=settingFields();
 const index=opts.findIndex(o=>!different(o.fields,fields.t,fields.p,fields.m));
 const free=editingSettings===x||index===-1;
 const pub=publicSettingsSource({origin:initialLayer(x),scan:true});
 const scan=pub&&!['3RFM','5MZP','1LYZ'].includes(pub.a.id)&&!(typeof seriesData!=='undefined'&&seriesData[pub.a.id]);
 if(scan)$('#findEffects').hidden=true;
 $('#measuredSettings').hidden=!opts.length&&!scan;
 $('#settingInputs').hidden=!free;
 $('#customFields').hidden=free;
 const html=opts.map((o,i)=>opt(i,o.label)).join('')+(scan?opt('lookup',opts.length?'Find more measured settings…':'Find measured settings…'):'')+opt('custom','Custom settings…');
 if(m._labels!==html){m.innerHTML=html;m._labels=html}
 m.value=free?'custom':String(index);
 m.onchange=()=>{
  if(m.value==='lookup'){m.value=free?'custom':String(index);searchMeasured(x);return}
  if(m.value==='custom'){$('#customFields').click();return}
  const v=opts[+m.value];if(!v)return;
  clearConditionRun();editingSettings=null;setFields(v.fields);updateJoint()
 };
 $('#customFields').onclick=()=>{
  clearConditionRun();editingSettings=x;displayMeasured(x);$('#temp').focus()
 }
}
async function searchMeasured(x){
 if(conditionRun?.busy||!base||activeLayer()!==x)return;
 clearConditionRun();
 const fields=settingFields(),q=conditionRun={origin:initialLayer(x),start:x,host:base,shown:x,fields,key:fieldKey(fields),items:[],busy:true,scan:true};
 conditionButton('Checking…',true);
 reportCondition(q,'Looking up measured settings…','');
 try{await fetchSettings(q)}catch{q.partial=true}
 finishMeasured(q)
}
function finishMeasured(q){
 if(!currentRun(q))return;
 q.busy=false;conditionButton('Confirm');displayMeasured(q.shown);
 const n=measuredGroups(q.shown).filter(o=>o.label.endsWith('Related PDB')).length;
 reportCondition(q,n?n+' related setting'+(n===1?'':'s'):'No new settings found',
  (n?'Choose a measured setting above. Confirm checks the sample and coordinates before switching. ':'No new comparable measurements were found in the checked records. ')+(q.partial||q.remaining?.length?'Search incomplete.':''),n?'normal':'unavailable')
}
function confirmPrediction(q,item){
 const dlg=$('#predictionNotice');
 const near=!!item.near,related=!near&&item.related&&item.observed;
 const actual=q.items.some(t=>t.observed&&!t.near&&!t.related&&t!==item);
 $('#noticeTitle').textContent=related?'Show a related experiment?':'Show a predicted conformation?';
 $('#noticeTarget').textContent=formatSetting(q.fields);
 let statement;
 if(item.ped){
  const e=item.ped;
  $('#noticeTitle').textContent='View the '+e.name+' prediction?';
  statement=e.id+' models an isolated chain at '+expandedEvidence.settings(e)+'. It matches the fields you entered. This is a saved simulation sample. It cannot show the effect of changing one variable or predict binding.'
 }else if(related){
  statement='The conditions match, but '+item.tag+' uses a different '+(item.series?'crystal sample':'receptor construct')+'. You’ll see the experimental reference for that sample.'
 }else if(near){
  statement=(item===q.items.find(i=>i.near)?'No exact measurement was found in this series. This prediction uses the nearest tested temperature, favoring the structure closest to the median size. ':'This comparison uses a nearby experiment as a possible shape. ')+'You’ll see '+item.tag+' measured at '+celsius(seriesData[item.tag][0])+' °C. No new coordinates are calculated.'
 }else{
  const source=item.pair?.tool||item.x?.name||item.name;
  statement=(actual?'You selected a prediction. ':'No matching experiment was verified. ')+source+' supplied this predicted conformation. It comes from a saved file for these settings.'
 }
 $('#noticeText').textContent=statement;
 $('#noticeConfidence').textContent=related?'Confidence for your original sample is unknown.':'Environmental confidence is unknown. The probability of this shape has not been established.';
 return new Promise(resolve=>{
  const finish=proceed=>{
   if(q.dismiss!==dismiss)return;
   q.dismiss=null;
   dlg.oncancel=null;$('#stayMeasured').onclick=$('#continuePrediction').onclick=null;
   if(dlg.open)dlg.close();
   resolve(proceed)
  };
  const dismiss=q.dismiss=()=>finish(false);
  dlg.oncancel=e=>{e.preventDefault();dismiss()};
  $('#stayMeasured').onclick=dismiss;
  $('#continuePrediction').onclick=()=>finish(true);
  dlg.showModal()
 })
}
function conditionButton(text,busy=false){
 const b=$('#applyConditions');b.textContent=text;b.disabled=busy;b.setAttribute('aria-busy',String(busy))
}
function clearConditionRun(){
 const old=conditionRun;conditionRun=null;old?.ctl?.abort();old?.dismiss?.();
 $('#conditionChoice').replaceChildren();$('#conditionOutcome').hidden=true;
 $('#conditionNotice').textContent='';$('#conditionDetail').textContent='';
 $('#checkFurther').hidden=true;$('#conditionBack').hidden=true;
 conditionButton('Confirm')
}
function syncConditionRun(x){
 if(conditionRun&&(!currentRun(conditionRun)||!applyingModel&&conditionRun.shown!==x))clearConditionRun();
}
function removedSource(x){
 if(conditionRun)clearConditionRun();
 extra=extra.filter(y=>y.ensembleRoot!==x)
}
function reportCondition(q,title,note,tone='normal'){
 if(!currentRun(q))return;
 const box=$('#conditionOutcome');box.hidden=false;box.dataset.tone=tone;
 $('#conditionNotice').textContent=title;$('#conditionDetail').textContent=note;
 $('#conditionBack').hidden=q.start===activeLayer()||!(layers().includes(q.start)||q.start.conditionView);
 $('#checkFurther').hidden=!q.remaining?.length||q.busy;
 $('#checkFurther').textContent='Check '+(q.remaining?.length||0)+' more records';
 const nav=$('#conditionNav'),sel=$('#conditionChoice');
 nav.hidden=!q.items.length||q.items.length===1&&(!!q.selected||q.busy);
 if(!nav.hidden){
  sel.innerHTML=q.items.map((item,i)=>opt(i,(i+1)+'/'+q.items.length+' · '+item.name)).join('');
  sel.selectedIndex=q.items.indexOf(q.selected);
  nav.querySelectorAll('button,select').forEach(el=>el.disabled=q.busy)
 }
}
function showConditionLayer(x){
 // Keep user files intact. Only the transient, read-only preview gets replaced.
 if(anim)cancelMotion();
 const old=activeLayer();
 applyingModel=true;
 try{
  extra=extra.filter(y=>!y.conditionView||y===x);
  if(x.conditionView&&!extra.includes(x))extra.push(x);
  viewLayer(x,false);
  if(old!==x)reset(false)
 }finally{applyingModel=false}
}
function matchedView(model,parts){
 if(!model.protein.length||model.protein.length>5000)throw Error('size');
 const fits=(isDemo?[states.free,states.oxy]:[ref]).map(m=>align(m,model,parts.offset||0));
 return {...parts,conditionView:true,model,fit:fits.at(-1),fits,open:false,visible:false,
  color:overlays.find(c=>extra.every(x=>x.color!==c))||overlays[0],demo:'condition'}
}
function showEnsemble(x){
 const m=x.model,sel=$('#memberChoice'),ids=m.members||[];
 $('#ensembleBar').hidden=ids.length<2;
 if(ids.length<2){sel.replaceChildren();return}
 const name=x.db?.type==='ped'?'PED sample':x.db?.type==='pdb'?'Deposited':'File';
 $('#ensembleLabel').textContent=name+' ensemble';
 const n=ids.length;
 sel.innerHTML=ids.map((id,i)=>opt(i,'Model '+(i+1)+' of '+n)).join('');sel.value=String(m.member);
 $('#ensembleLimit').textContent='Populations unknown';
 sel.onchange=()=>move(+sel.value);
 $('#priorMember').onclick=()=>move((m.member+n-1)%n);
 $('#nextMember').onclick=()=>move((m.member+1)%n);
 function move(i){
  if(activeLayer()!==x||anim||!ids[i]){sel.value=String(m.member);return}
  const root=initialLayer(x);
  try{
   const next=i===0?root:matchedView(structure(m.ensemble,false,i),{
    ensembleRoot:root,role:root.role,source:root.source,sourceSettings:root.sourceSettings,
    file:root.file,db:root.db,dbRaw:root.dbRaw,name:root.name+' · Model '+(i+1),
    displayTitle:root.displayTitle||root.proteinName||root.name,
    subtitle:[root.db?dbIdLabel(root.db):kindOf(root)||'Local file','Model '+(i+1)+' of '+n].join(' · '),
    offset:root===base?0:fitOf(root)?.shift
   });
   if(conditionRun?.busy)clearConditionRun();
   showConditionLayer(next);if(conditionRun)conditionRun.shown=next;
   $('#memberChoice').focus({preventScroll:true})
  }catch{
   sel.value=String(m.member);$('#ensembleLimit').textContent='Could not align model '+(i+1);toast('Conformation unavailable. The current member is unchanged.')
  }
 }
}
function conditionPair(x,y,v){
 return readings.find(r=>{
  if(r.detached||r.category!=='Shape'||!r.setup||!r.left||!r.right)return false;
  const forward=r.left===x&&r.right===y;
  if(!forward&&!(r.right===x&&r.left===y))return false;
  const k=/^ph$/i.test(r.condition)?'p':/^(?:temperature|temp)\s*\(?°?C\)?$/i.test(r.condition)?'t':'';
  if(!k||!equalValue(v[k],forward?r.b:r.a))return false;
  const a=sourceFields(x),b=sourceFields(y);
  if(hasSetting(a[k])&&!equalValue(a[k],forward?r.a:r.b)||hasSetting(b[k])&&!equalValue(b[k],v[k]))return false;
  return !different({...a,[k]:v[k]},v.t,v.p,v.m)&&['p','t','m'].every(j=>j===k||!hasSetting(b[j])||settingFits({[j]:b[j]},{[j]:v[j]}))
 })
}
function findLocalChoices(q){
 const origin=q.origin,spec=measurements(origin);
 for(const x of layers()){
  if((x.conditionView&&(x!==origin||x.crystal||typeof seriesData!=='undefined'&&seriesData[x.db?.id]))||x.empty||isDemo&&x===base||x.vina||x.histone||x.role==='variant'||x.demo==='calculated')continue;
  const info=measurements(x),observed=kindOf(x)==='Measured'||!!x.crystal;
  const profile=toolProfile(x.name||'');
  if(!observed&&(!predictionRole(x.role)||x.db||x.demo||profile.static||profile.proxy||profile.noShape))continue;
  const sibling=!!(x.crystal&&x.crystal===origin.crystal);
  const pair=conditionPair(origin,x,q.fields);
  if(x!==origin&&!sibling&&!pair&&!eligibleExperiment(origin,x))continue;
  if(!pair&&!settingFits(sourceFields(x),q.fields))continue;
  if(!observed&&!pair&&!hasSetting(sourceFields(x).t)&&!hasSetting(sourceFields(x).p)&&!hasSetting(sourceFields(x).m))continue;
  if(!pair&&!observed&&!x.source)continue;
  const related=sibling&&info?.id!==spec?.id;
  const name=x.crystal?x.record==='3RFM'?'3RFM':x.record.startsWith('5MZP')?'5MZP · Caffeine '+x.record.slice(-1):x.record:x.db?x.db.id:fileLabel(x);
  q.items.push({x,name,related,observed,pair,local:!x.demo,tag:info?.id})
 }
}
function addKnownChoice(q){
 const a=measurements(q.origin);
 if(!a)return false;
 const v=q.fields;
 if(a.type==='pdb'&&['5MZP','3RFM'].includes(a.id)){
  // Same receptor and ligand but different stabilized constructs. Retain both
  // resolved caffeine orientations, never count them as separate protein folds.
  for(const key of crystalSets.a2a.keys){
   const id=crystalViews[key][0],pose=id==='5MZP'?key.slice(-1):'';
   const x={crystal:'a2a',record:key};
   if(!settingFits(sourceFields(x),v)||q.items.some(o=>o.x?.record===key||o.x?.db?.id===id&&(o.x.db.pose||'')===pose))continue;
   q.items.push({key,observed:true,tag:id,name:id+(pose?' · Caffeine '+pose:''),related:id!==a.id})
  }
  return true
 }
 if(typeof seriesData==='undefined'||a.type!=='pdb'||!(seriesData[a.id]||a.id==='1LYZ'))return false;
 if(v.t===''||!equalValue(v.p,4.6)||envText(v.m)!=='crystal')return true;
 const k=+(+v.t+273.15).toFixed(4);
 if(k<200||k>325)return true;
 const low=Math.floor(k/25)*25,high=Math.ceil(k/25)*25;
 q.series=true;
 for(const [id,[temp]] of Object.entries(seriesData)){
  if(temp!==low&&temp!==high||q.items.some(o=>o.tag===id))continue;
  q.items.push({row:{type:'pdb',id,method:'X-RAY DIFFRACTION',growthPH:4.6,dataK:temp,accessions:['P00698'],accession:'P00698',pmid:'37172417',title:'Hen egg-white lysozyme'},
   tag:id,observed:true,name:id+' · '+temp+' K',distance:Math.abs(k-temp),near:temp!==k,series:true,related:a.id==='1LYZ'})
 }
 return true
}

function publicSettingsSource(q){
 // No inference about identity from a filename or private coordinates.
 const a=q.origin.db?.type==='ped'?base.db:measurements(q.origin);
 if(typeof askArchive!=='function'||!a||!['pdb','af'].includes(a.type)||a.complex)return null;
 const ac=a.accession||(a.accessions?.length===1?a.accessions[0]:'');
 if(!ac||!/^[A-Z0-9]{6,10}$/.test(ac)||a.accessions?.length>1)return null;
 if(!q.scan&&(!q.fields.t&&!q.fields.p||q.fields.m&&!['micelles','crystal','solution','lipidic cubic phase'].includes(envText(q.fields.m))))return null;
 return {ac,a}
}
const conditionCatalog=new Map();
async function fetchSettings(q,more=false){
 const pub=publicSettingsSource(q);if(!pub)return;
 const {ac,a}=pub;
 if(!more){
  let catalog=conditionCatalog.get(ac);
  const initial=base.db&&(lastArchive?.results?.allSources||lastArchive?.results);
  if(!catalog&&initial?.protein?.id===ac&&initial.rows?.some(r=>r.type==='pdb'))catalog=initial;
  if(!catalog)catalog=await askArchive({mode:'lookup',key:ac},q);
  if(!currentRun(q))return;
  if(catalog.protein?.id&&catalog.protein.id!==ac)return;
  if(conditionCatalog.size>=4)conditionCatalog.delete(conditionCatalog.keys().next().value);
  conditionCatalog.set(ac,catalog);
  q.remaining=catalog.rows.filter(r=>r.type==='pdb'&&r.accession===ac&&r.id!==a.id);
  q.partial=catalog.failed?.includes('3D-Beacons')||!q.remaining.length&&!!catalog.failed?.length;
  q.checked=0;
 }
 const source=sourceFields(q.origin);
 // Fetch only deposit identifiers. A request's conditions, notes and files stay here.
 // Bound the scan, disclose gaps, and let the next batch continue without retesting.
 for(let i=0;i<6&&q.remaining.length&&currentRun(q);i++){
  const batch=[];
  while(batch.length<16&&q.remaining.length&&[...batch,q.remaining[0]].map(x=>x.id).join(',').length<=100)batch.push(q.remaining.shift());
  if(!batch.length){q.partial=true;break}
  let selected=batch.filter(r=>!r.checkedSettings&&!settingText(r));
  if(selected.length){
   try{
    const got=await askArchive({mode:'settings',key:selected.map(x=>x.id).join(',')},q);
    if(!currentRun(q))return;
    for(const r of selected){
     const data=got.rows.find(z=>z.id===r.id);
     if(data)Object.assign(r,data,{checkedSettings:true});
     else q.partial=true
    }
   }catch{if(!currentRun(q))return;q.remaining.unshift(...batch);q.partial=true;break}
  }
  q.checked+=batch.length;
  if(!more)reportCondition(q,'Checking experimental records…',q.checked+' checked. Your settings stay in this browser.');
  if(q.scan)continue;
  for(const row of batch){
   if(!row.accessions?.includes(ac)||row.accessions.length!==1||!settingText(row)||q.items.some(item=>item.tag===row.id))continue;
   const fields=sourceFields({db:row});
   if(!settingFits(fields,q.fields))continue;
   // Do not silently compare a collection temperature to a growth temperature.
   if(a.type==='pdb'&&q.fields.t&&hasSetting(source.t)&&source.label!==fields.label)continue;
   if(a.type==='pdb'&&(source.label==='NMR sample')!==(fields.label==='NMR sample'))continue;
   q.items.push({row,observed:true,tag:row.id,name:'PDB '+row.id+(row.models>1?' · '+row.models+' models':''),otherStudy:true})
  }
 }
}
const singleAAs=m=>[...m.chains.values()].map(gs=>gs.map(g=>g.res).join(' ')).sort();
function compatiblePublic(x,y){
 return x.model.protein.length>0&&JSON.stringify(singleAAs(x.model))===JSON.stringify(singleAAs(y.model))&&
  otherGroups(x)===otherGroups(y)&&!fitOf(y).changes.length&&fitOf(y).pairs.length===x.model.protein.length
}
async function materializeCondition(q,item){
 if(item.ped)return expandedEvidence.load(q,item.ped,true);
 if(item.x){
  if(!layers().includes(item.x)&&!item.x.conditionView)throw Error('changed');
  return item.x
 }
 if(item.key){
  const [id,name]=crystalViews[item.key];
  const x=matchedView(structure(records[item.key]),{record:item.key,crystal:'a2a',name,displayTitle:crystalSets.a2a.name,
   role:'experimental',file:id,source:'PDB · X-ray',subtitle:name+' · X-ray'});
  return x
 }
 const row=item.row,raw=await askArchive({mode:'file',type:'pdb',key:row.id},q);
 if(!currentRun(q))throw Error('changed');
 const details=readContextFile(row,raw),settings=sourceFields({db:details});
 const x=matchedView(structure(raw),{db:details,dbRaw:raw,name:row.id+' · '+(row.method||'PDB'),
  displayTitle:item.series?'Hen egg-white lysozyme':q.origin.displayTitle||q.origin.proteinName||q.origin.name,
  file:row.id,source:'PDB',role:'experimental',subtitle:'Experimental · PDB · '+row.id+(item.series?' · '+seriesData[row.id][0]+' K':'')});
 if(item.series){
  const rawSettings=readContextFile({type:'pdb',method:row.method},raw);
  if(!equalValue(rawSettings.measuredK,seriesData[row.id][0])||!equalValue(rawSettings.samplePH,4.6)||fitOf(x).changes.length||fitOf(x).pairs.length!==129)throw Error('verification')
 }else if(!settingFits(settings,q.fields)||!compatiblePublic(q.origin,x))throw Error('verification');
 return x
}
function choiceText(q,item,x){
 if(item.ped)return ['Predicted ensemble · '+item.ped.id,expandedEvidence.settings(item.ped)+'. '+x.model.members.length+' of '+item.ped.models+' deposited models. No measured population or isolated effect. Environmental confidence unknown.'+(q.partial||q.remaining?.length?' Experimental search incomplete.':'')];
 const count=q.items.length,poses=q.items.filter(e=>e.tag==='5MZP').length>1;
 const total=count>1?(poses&&count===2?'2 ligand poses':count+' options'):'';
 const label=item.near?(item===q.estimate?'Predicted match':'Nearby experiment'):item.related?'Related experiment':item.observed?'Experimental structure':'Saved prediction';
 let title=[label,total].filter(Boolean).join(' · ');
 const m=x.model,info=sourceFields(x);
 let note=item.near?(item===q.estimate?'Closest temperature. ':'Alternative reference. ')+item.tag+' was measured at '+info.t+' °C. No structure was measured here at '+q.fields.t+' °C. ':
  (item.tag?item.tag+' · ':'')+(item.pair?'Matches a linked comparison. ':item.local?'Matches your file settings. ':'Matches the specified fields. ');
 if(item.related)note+=item.series?'Different crystal sample. ':'Different receptor construct. ';
 if(poses)note+='The receptor is the same in both poses. ';
 if(m.members?.length>1)note+=m.members.length+' members under the viewer. ';
 if(item.otherStudy)note+='Same resolved sequence and groups. Other sample details may differ. ';
 if(item.pair)note+=summaryText(item.pair)+' ';
 if(item.tag==='8D77')note+='Cα trace repeated from 8D75. ';
 if(count>1&&!poses)note+='No population ranking. ';
 if(q.items.some(o=>o.otherStudy&&!o.verified))note+='Other records are checked on opening. ';
 if(q.partial||q.skipped||q.remaining?.length)note+='Partial results. ';
 return [title,note+'Environmental confidence is unknown.']
}
function noConditionMatch(q){
 q.busy=false;conditionButton('Confirm');
 const gaps=q.partial||q.skipped||q.remaining?.length||q.ensembleGap;
 const models=q.origin.model.members?.length||1;
 let msg=gaps?'Some records could not be checked or did not match the sample. ':
    isDemo?'Oxygen saturation alone cannot specify a 3D structure. ':
    base.horse?'The measured signal does not specify a 3D structure. ':
    q.origin.db?.type==='af'?'This AlphaFold model was computed without these settings. ':
    'No experiment or condition-specific prediction was verified for these settings. ';
 if(!msg.includes('prediction'))msg+='No matching predicted conformation was verified. ';
 if(q.ensembleGap)msg+='The ensemble search was incomplete. ';
 if(models>1)msg+='The '+models+' existing members remain available. ';
 reportCondition(q,gaps?'No match verified yet':'No matching structure',msg+'The view is unchanged. Environmental confidence is unknown.','unavailable')
}
async function useConditionChoice(q,idx,auto=false){
 if(!currentRun(q))return;
 q.busy=true;conditionButton('Loading…',true);
 let attempts=0;
 while(q.items.length&&currentRun(q)){
  const item=q.items[idx];if(!item)break;
  const gate=item.near?'near':!item.observed?item:item.related?'related':'';
  if(gate&&!q.approved.has(gate)){
   if(!await confirmPrediction(q,item)){
    if(!currentRun(q))return;
    q.busy=false;conditionButton('Confirm');
    if(q.selected)reportCondition(q,...choiceText(q,q.selected,activeLayer()),q.selected.tone);
    else{clearConditionRun();updateJoint()}
    return
   }
   if(!currentRun(q))return;
   q.approved.add(gate);
   if(item.near)q.estimate=q.items.find(i=>i.near)
  }
  reportCondition(q,'Opening '+item.name+'…','Checking coordinates and sample identity.');
  let x;
  try{x=await materializeCondition(q,item)}
  catch{
   if(!currentRun(q))return;
   q.skipped=(q.skipped||0)+1;
   q.items.splice(idx,1);
   if(!auto||++attempts>=5)break;
   idx=idx%Math.max(1,q.items.length);continue
  }
  if(!currentRun(q))return;
  if(item.near&&!q.items.includes(q.estimate))q.estimate=item;
  item.verified=true;q.selected=item;q.busy=false;
  editingSettings=null;showConditionLayer(x);q.shown=x;
  conditionButton('Confirm');$('#contextTag').textContent=item.near?'Requested settings':sourceFields(x).label||'Confirmed settings';
  item.tone=item.near||!item.observed?'prediction':item.related?'related':'loaded';
  reportCondition(q,...choiceText(q,item,x),item.tone);
  if(window.innerWidth<=875&&$('#stage').getBoundingClientRect().bottom<180){
   $('#stage').scrollIntoView({block:'start',behavior:motionOff()?'instant':'smooth'})
  }
  return
 }
 if(!currentRun(q))return;
 q.busy=false;conditionButton('Confirm');
 if(!q.items.length)return noConditionMatch(q);
 reportCondition(q,'Could not verify this structure','The view is unchanged. Try another listed record. Environmental confidence is unknown.','unavailable')
}
function orderedConditions(q){
 // Prefer the closest measured temperature. Break ties within one setting by
 // distance to its median radius, after deduplicating the repeated trace.
 const byTemp=new Map();
 for(const a of q.items.filter(v=>v.near&&v.series)){
  const [k,r]=seriesData[a.tag];
  if(!byTemp.has(k))byTemp.set(k,new Set());
  byTemp.get(k).add(r)
 }
 for(const a of q.items.filter(v=>v.near&&v.series)){
  const [k,r]=seriesData[a.tag],sizes=[...byTemp.get(k)].sort((s,t)=>s-t);
  a.deviation=Math.abs(r-(sizes[Math.floor((sizes.length-1)/2)]+sizes[Math.floor(sizes.length/2)])/2)
 }
 q.items.sort((a,b)=>Number(!!a.near)-Number(!!b.near)||Number(!!a.related)-Number(!!b.related)||
  Number(b.observed)-Number(a.observed)||(a.distance||0)-(b.distance||0)||(a.deviation||0)-(b.deviation||0)||
  Number(b.x===q.origin)-Number(a.x===q.origin))
}
function conditionError(q){
 if(!q||!currentRun(q))return;
 q.busy=false;conditionButton('Confirm');
 reportCondition(q,'Unable to verify a match','Review the current source or try again. Environmental confidence is unknown.','unavailable')
}
function confirmSettings(){
 const run=applyConditionChange(),q=conditionRun;run.catch(()=>conditionError(q))
}
async function applyConditionChange(){
 if(!base||conditionRun?.busy||anim)return;
 const fields=settingFields(),origin=initialLayer(activeLayer());
 const start=conditionRun?.start||activeLayer();
 clearConditionRun();
 const q=conditionRun={origin,start,host:base,shown:activeLayer(),fields,key:fieldKey(fields),items:[],busy:true,approved:new Set()};
 const fail=(msg)=>{q.busy=false;conditionButton('Confirm');reportCondition(q,'Check your settings',msg,'unavailable')};
 if($('#temp').validity.badInput||fields.t!==''&&(!Number.isFinite(+fields.t)||+fields.t< -273.15))return fail('Enter a temperature of at least −273.15 °C.');
 if($('#ph').validity.badInput||fields.p!==''&&!Number.isFinite(+fields.p))return fail('Enter a numeric pH.');
 if(!fields.t&&!fields.p&&!fields.m)return fail('Enter a temperature, pH or medium.');
 conditionButton('Checking…',true);
 reportCondition(q,'Checking available structures…','');
 findLocalChoices(q);
 const known=addKnownChoice(q);
 if(!known){
  const more=typeof expandedEvidence!=='undefined'?expandedEvidence.candidates(q).catch(()=>{q.ensembleGap=true}):null;
  try{await fetchSettings(q)}catch{q.partial=true}
  const results=await more;
  if(currentRun(q)&&results)q.items.push(...results)
 }
 if(!currentRun(q))return;
 displayMeasured(q.shown);
 orderedConditions(q);
 if(!q.items.length)return noConditionMatch(q);
 await useConditionChoice(q,0,true)
}
$('#checkFurther').onclick=async()=>{
 const q=conditionRun;if(!q||q.busy)return;
 q.busy=true;conditionButton('Checking…',true);reportCondition(q,'Checking more records…','');
 try{await fetchSettings(q,true)}catch{q.partial=true}
 if(!currentRun(q))return;
 if(q.scan)return finishMeasured(q);
 q.busy=false;orderedConditions(q);conditionButton('Confirm');displayMeasured(q.shown);
 if(!q.items.length)return noConditionMatch(q);
 if(!q.selected)return useConditionChoice(q,0,true).catch(()=>conditionError(q));
 reportCondition(q,...choiceText(q,q.selected,activeLayer()),q.selected.tone)
};
function pickCondition(offset,index){
 const q=conditionRun;if(!q||q.busy||!q.items.length)return;
 const target=index??((q.items.indexOf(q.selected)+offset+q.items.length)%q.items.length);
 useConditionChoice(q,target).catch(()=>conditionError(q))
}
$('#priorChoice').onclick=()=>pickCondition(-1);
$('#nextChoice').onclick=()=>pickCondition(1);
$('#conditionChoice').onchange=e=>pickCondition(0,+e.target.value);
$('#conditionBack').onclick=()=>{
 const q=conditionRun;if(!q)return;
 const x=q.start;clearConditionRun();editingSettings=null;showConditionLayer(x);setFields(sourceFields(x));updateJoint()
};
$('#applyConditions').onclick=confirmSettings;
for(const selector of conditionNames){
 $(selector).addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.isComposing){e.preventDefault();confirmSettings()}
 })
}
$('#importToggle').onclick=()=>{
 const b=$('#imports');b.hidden=!b.hidden;$('#importToggle').setAttribute('aria-expanded',String(!b.hidden))
};
$('#imports').addEventListener('click',e=>{if(e.target.closest('button')&&!$('#imports').hidden)$('#importToggle').click()});
