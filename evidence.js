// In-memory files remain separate. We never synthesize a consensus structure.
const layers=()=>[base,...extra];
const activeLayer=()=>refVisible?base:extra.find(x=>x.visible)||base;
// Local scores are registered only on their source model in confidence.js.
const confidence=g=>g.ca?.b==null?'pLDDT unavailable':`pLDDT ${g.ca.b.toFixed(1)}/100 · local only`;
const predictionRole=r=>r==='predicted'||r==='tool';
function kindOf(x){
 if(predictionRole(x.role))return 'Predicted';
 if(['experimental','observed'].includes(x.role))return 'Measured';
 return ''
}
function toolProfile(name){
 const s=name.toLowerCase().replace(/[\s_\-]/g,'');
 if(s.includes('propka'))return {proxy:true,note:'PROPKA estimates ionization through pKₐ values. A shift in charge alone cannot establish a shape or binding change.'};
 if(s.includes('apbs'))return {proxy:true,note:'APBS estimates electrostatic properties for the supplied settings. Electrostatics alone cannot establish occupancy or a new fold.'};
 if(s.includes('rosetta'))return {note:'Rosetta scores depend on the protocol and score function. Treat score changes as proxies unless an observable has been validated.'};
 if(s.includes('openmm'))return {note:'OpenMM samples structures under the chosen simulation settings. A frame is a snapshot. It cannot establish a population or rate.'};
 if(s.includes('vcell')||s.includes('virtualcell'))return {noShape:true,note:'VCell models quantities such as concentrations in defined compartments. A concentration cannot specify atomic coordinates.'};
 if(s.includes('bioemu'))return {note:'BioEmu samples plausible structures. A selected sample alone cannot establish a condition preference or population.'};
 if(s.includes('alphafold')||s.includes('esmfold'))return {static:true,note:'A static fold prediction supplies a possible shape. It does not establish how that shape responds to a change in pH, temperature or solvent.'};
 return {note:''}
}
function provenance(x){
 return tag(kindOf(x)||'Supplied',kindOf(x)==='Measured'?'teal':'warm')+(x.match?tag('Matched by you','teal'):'')
}
function conclusion(x){
 const attached=readings.filter(r=>r.left===x||r.right===x);
 const note=kindOf(x)==='Predicted'?toolProfile(x.name).note:'';
 let line=attached.length?'See the linked comparison under Condition effects.':'One structure. The condition response was not evaluated.';
 if(note)line=esc(note)+' '+(attached.length?line:'');
 if(hasScore(x))line+=' Select a residue for the supplied pLDDT. Environmental confidence is unknown.';
 if(x.match)line+=' You matched this experiment to '+esc(x.match.name)+'.';
 return line
}
function soloButton(i,title,on){
 return `<button class="solo" data-solo="${i}" aria-label="View only ${esc(title)}" aria-pressed="${on}" title="View only this structure">${on?'Viewing':'View'}</button>`
}
function viewLayer(x,scroll=true){
 if(!x||base.empty||!layers().includes(x)||anim)return;
 refVisible=x===base;refOpen=refVisible&&!isDemo&&!base.horse;
 for(let other of extra){other.visible=other===x;other.open=other.visible}
 ligandIdx=0;clearPick();updateList();sequence();render.redraw();
 if(scroll&&($('#stage').getBoundingClientRect().bottom<240||window.innerWidth<=875))$('#stage').scrollIntoView({block:'center'});
}
function showPriority(){
 const matched=extra.filter(x=>x.match),box=$('#preference');
 box.hidden=!matched.length;
 if(!matched.length){box.innerHTML='';return}
 const chosen=matched.length===1&&activeLayer()===matched[0]&&scene().length===1;
 box.innerHTML=`<strong>${matched.length>1?'Multiple matched experiments':chosen?'Showing the matched experiment':'Matched experiment available'}</strong><br>Conditions confirmed by you. ${matched.length>1?'Inspect each source separately.':chosen?'Use View to return to the prediction.':`<button class="text" data-use="${layers().indexOf(matched[0])}">View experiment</button>`}`;
}
$('#preference').onclick=e=>{const b=e.target.closest('[data-use]');if(b)viewLayer(layers()[+b.dataset.use])};
const fileLabel=x=>x.file&&x.name!==x.file?x.name+' · '+x.file:x.name;
function uploadOptions(kind){
 return layers().flatMap((x,i)=>!x.demo&&kindOf(x)===kind?[opt(i,fileLabel(x))]:[]).join('')
}
// Map all coordinates to their reference positions. Partial overlap is useful for
// viewing but cannot promote a match or drive the paired compactness calculation.
function positionMap(x){
 const pairs=x===base?ref.protein.map(g=>[g,g]):fitOf(x).pairs;
 const mapped=new Map(pairs);
 if(mapped.size<3||mapped.size!==x.model.protein.length||new Set(mapped.values()).size!==mapped.size)return null;
 return mapped
}
function commonSpan(a,b){
 const left=positionMap(a),right=positionMap(b);
 if(!left||!right||left.size!==right.size)return null;
 const pairs=[];
 for(const [id,g] of left){
  const h=right.get(id);
  if(!h||h.res!==g.res||g.letter==='X'||h.letter==='X')return null;
  pairs.push([g,h])
 }
 return pairs
}
const otherGroups=x=>JSON.stringify(x.model.other.map(g=>g.res).sort());
function eligibleExperiment(x,y){
 return !!commonSpan(x,y)&&otherGroups(x)===otherGroups(y)
}
function configureImport(){
 $('#role').value='tool';
 $('#rc').innerHTML=opt('','Automatic')+[...(ref?.chains.keys()||[])].map(c=>opt(c,c)).join('');
 $('#mc').innerHTML=opt('','Automatic');
 $('#matches').innerHTML=opt('','Related only · keep separate')+(base?uploadOptions('Predicted'):'');
 updateRole();$('#files').showModal()
}
function updateRole(){
 const role=$('#role').value,prediction=predictionRole(role);
 $('#openTitle').textContent='Add an overlay';
 $('#fileLead').textContent='Choose a file for this protein. Alignment preserves its original shape.';
 $('#matchFields').hidden=role!=='experimental'||$('#matches').options.length<2;
 $('#confirmFields').hidden=$('#matchFields').hidden||!$('#matches').value;
 $('#scoreField').hidden=!prediction;
 $('#toolLabel').textContent=prediction?'Software or run':'Structure name';
 $('#tool').placeholder=prediction?'e.g. ESMFold':'Defaults to file name';
 $('#toolHint').textContent=prediction?toolProfile($('#tool').value).note:'';
 $('#toolHint').hidden=!$('#toolHint').textContent;
 $('#intent').textContent=role==='variant'?'Choose an existing structure of the variant.':role==='experimental'?'Only a matching experiment can take priority. Leave other conditions separate.':'Choose an existing prediction for this protein.';
 $('#import').disabled=!fileData;
 $('#import').textContent=!$('#confirmFields').hidden?'Use matched experiment':'Add aligned overlay';
 $('#fileError').textContent=''
}
$('#open').onclick=()=>openFiles(false);$('#add').onclick=$('#firstModel').onclick=()=>openFiles(true);
$('#role').onchange=$('#matches').onchange=()=>{$('#confirmMatch').checked=false;$('#scoreB').checked=false;updateRole()};
$('#tool').oninput=updateRole;
$('#file').addEventListener('change',()=>{$('#confirmMatch').checked=false;$('#scoreB').checked=false});
$('#importForm').onsubmit=e=>{
 e.preventDefault();
 try{
  const role=$('#role').value;
  if(!fileData)return;
  const {file,src,m}=fileData;
  const info={name:$('#tool').value.trim()||file,source:$('#source').value.trim(),file,role,notes:$('#notes').value.trim(),plddt:predictionRole(role)&&$('#scoreB').checked};
  info.sourceSettings=localSettings(src,info.notes,role);
  if(predictionRole(role)){
   const profile=toolProfile(info.name);
   if(profile.proxy||profile.noShape)bad('This tool reports quantities. Use Add result for a condition comparison and list the actual coordinate source here.');
   if(!m.protein.length)bad('The file has no protein Cα positions. Choose a protein structure.');
  }
  if(info.plddt&&m.protein.some(g=>g.ca.b==null||g.ca.b<0||g.ca.b>100))bad('Every Cα needs an explicit 0–100 value to show pLDDT. Clear the checkbox to use the structure alone.');
  if(extra.length>=5)bad('At most five overlays can be loaded. Remove a supplied overlay or open a new protein.');
  const rc=$('#rc').value,mc=$('#mc').value;
  if(!!rc!==!!mc)bad('Select a chain in each file, or choose Automatic for both.');
  const x=candidate(src,info,Number($('#offset').value),rc,mc);
  if(!$('#confirmFields').hidden){
   const other=layers()[+$('#matches').value];
   if(!$('#confirmMatch').checked||!x.source||!x.notes||!other?.source||!other?.notes)bad('Both files need a source and sample conditions. Confirm the match or choose Related only.');
   if(x.notes!==other.notes)bad('Sample and condition descriptions differ. Use the same description only for a verified match, or keep this result separate.');
   if(!eligibleExperiment(x,other))bad('The observed Cα positions, residue identities or other groups differ. Keep these structures separate with Related only.');
   x.match=other
  }
  if(typeof clearConditionRun==='function')clearConditionRun();
  extra.push(x);$('#files').close();clearPick();
  if(x.match&&extra.filter(t=>t.match).length===1)viewLayer(x,false);
  else if(x.role==='experimental'){x.visible=false;x.open=true;updateList();sequence();render.redraw()}
  else{updateList();sequence();reset(false)}
  toast(x.match?'Matched experiment added.':x.role==='experimental'?'Related experiment saved. Use View to inspect.':'Aligned '+fitOf(x).pairs.length+' Cα positions.')
 }catch(error){$('#fileError').textContent=error.message}
};
// Read a single changing input at a time. Pairing two results requires explicit
// confirmation and a shared definition. Matching text alone never merges studies.
const pf=$('#pairForm'),field=k=>pf.elements.namedItem(k);
let pairedTo=null;
const norm=s=>s.trim().replace(/\s+/g,' ');
const fmtSetting=r=>`${r.condition} ${shortNum(r.a)} → ${shortNum(r.b)}`;
const reportChange=r=>r.after-r.before;
const metricShape='Cα radius of gyration';
function radiusCA(gs){
 const points=gs.map(g=>g.ca.p),center=mean(points);
 return Math.sqrt(points.reduce((t,p)=>t+d(p,center)**2,0)/points.length)
}
function measureShape(x,y){
 const pairs=commonSpan(x,y);
 if(!pairs)bad('The structures need the same mapped Cα positions and residue identities. Use the individual structures instead.');
 const fit=rigid(pairs);
 return {before:radiusCA(pairs.map(z=>z[0])),after:radiusCA(pairs.map(z=>z[1])),
  n:pairs.length,rms:Math.sqrt(pairs.reduce((t,[a,b])=>t+d(a.ca.p,fit(b.ca.p))**2,0)/pairs.length)}
}
function prepPair(r=null){
 pairedTo=r;
 pf.reset();$('#pairError').textContent='';
 $('#pairTitle').textContent=r?'Compare same settings':'Add a condition result';
 $('#pairLead').textContent=r?'Only add comparable evidence. For different assays or samples, start a separate result.':'Use two settings for one protein and keep everything else fixed.';
 $('#matchInfo').hidden=!r;
 if(r){
  $('#matchInfo').textContent=[r.setup,fmtSetting(r),r.metric+' ('+r.unit+')'].join(' · ');
  for(const k of ['setup','condition','a','b','category','metric','unit'])field(k).value=r[k];
  $('#pairMode').value=r.mode;
  $('#pairKind').value=r.kind==='Measured'?'Predicted':'Measured'
 }
 for(const k of ['setup','condition','a','b','metric','unit'])field(k).readOnly=!!r;
 $('#pairMode').disabled=!!r;
 syncPair(true);
 $('#results').showModal()
}
function syncPair(reset=false){
 const shapes=$('#pairMode').value==='shapes',kind=$('#pairKind').value,profile=kind==='Predicted'?toolProfile(field('tool').value):{};
 if(shapes)$('#pairCategory').value='Shape';
 else if(!pairedTo&&profile.proxy)$('#pairCategory').value='Proxy';
 $('#pairCategory').disabled=shapes||!!pairedTo||!!profile.proxy;
 for(const el of $$('#reported input'))el.disabled=shapes;
 $('#reported').hidden=shapes;
 $('#shapePair').hidden=!shapes;
 const opts=uploadOptions(kind);
 if(reset){
  for(const id of ['#shapeA','#shapeB','#afterModel'])$(id).innerHTML=opt('',id==='#afterModel'?'None · values only':'Select file')+opts;
  $('#pairCheck').checked=false;
 }
 $('#shapeHelp').textContent=$('#shapeA').options.length<3?'Load two '+kind.toLowerCase()+' files for the same protein first. Use Open file or Add overlay.':'Compares compactness on the same Cα positions. Use two outputs of one method. Only the first model in each file is read.';
 const category=$('#pairCategory').value;
 const attach=!shapes&&!!opts&&category==='Shape'&&!profile.static&&!profile.noShape&&!profile.proxy;
 $('#afterField').hidden=!attach;
 if(!attach)$('#afterModel').value='';
 const linked=$('#afterModel').value!=='';
 $('#runHint').hidden=!profile.note;
 $('#runHint').textContent=profile.note||'';
 $('#confirmPair').hidden=!(pairedTo||shapes||linked);
 field('setup').required=!$('#confirmPair').hidden;
 $('#pairCheckText').textContent=[pairedTo?'I verified the same construct, ligand state, assay definition, units and settings.':'',shapes?'The two files come from one method and represent these settings with the same sample and other conditions.':'',linked?'This file comes from the stated source at the second setting.':''].filter(Boolean).join(' ');
 $('#pairError').textContent='';
}
$('#addResult').onclick=$('#firstResult').onclick=()=>prepPair();
$('#pairKind').onchange=$('#pairMode').onchange=()=>syncPair(true);
$('#pairCategory').onchange=()=>syncPair();
field('tool').oninput=()=>syncPair();
$('#afterModel').onchange=()=>{$('#pairCheck').checked=false;syncPair()};
for(const id of ['#shapeA','#shapeB'])$(id).onchange=()=>$('#pairCheck').checked=false;
function collectResult(){
 const r={},shapes=$('#pairMode').value==='shapes';
 r.mode=shapes?'shapes':'values';
 for(const k of ['tool','source','kind','category','condition','setup','limit']){
  r[k]=norm(field(k).value);
  if(!r[k]&&(k!=='setup'||field('setup').required))bad('Complete the source, comparison and limitation fields.')
 }
 for(const k of (shapes?['a','b']:['a','b','before','after'])){
  r[k]=Number(field(k).value);
  if(field(k).value===''||!Number.isFinite(r[k])||Math.abs(r[k])>1e15)bad('Use finite values within ±10¹⁵.')
 }
 if(r.a===r.b||shortNum(r.a)===shortNum(r.b))bad('Enter two distinct condition values at seven significant figures.');
 const prediction=r.kind==='Predicted',profile=toolProfile(r.tool);
 if(prediction&&profile.proxy&&r.category!=='Proxy')bad('This output is a proxy. Report its own quantity and units separately.');
 if(prediction&&profile.noShape&&r.category==='Shape')bad('This tool does not report an atomic shape.');
 if(prediction&&profile.static)bad('This is a static fold predictor. Enter the downstream method that actually evaluated the condition effect.');
 if(!$('#confirmPair').hidden&&!$('#pairCheck').checked)bad('Check the comparison and confirm the source and settings.');
 if(shapes){
  if(!$('#shapeA').value||!$('#shapeB').value||$('#shapeA').value===$('#shapeB').value)bad('Choose two different files.');
  r.left=layers()[+$('#shapeA').value];r.right=layers()[+$('#shapeB').value];
  if([r.left,r.right].some(x=>kindOf(x)!==r.kind||x.demo))bad('Choose two supplied structures of this evidence type.');
  if(prediction){
   const known=[r.left.name,r.right.name,r.tool].map(n=>toolProfile(n)).filter(t=>t.note);
   if(known.some(t=>t.static||t.noShape||t.proxy)||new Set(known.map(t=>t.note)).size>1)bad('Use two condition-specific outputs from one method. Static or unrelated predictions cannot establish this change.');
  }
  r.category='Shape';r.metric=metricShape;r.unit='Å';
  Object.assign(r,measureShape(r.left,r.right));
  r.filenames=[fileLabel(r.left),fileLabel(r.right)].join(' → ');
 }else{
  r.metric=norm(field('metric').value);r.unit=norm(field('unit').value);
  if(!r.metric||!r.unit)bad('Give the reported quantity and unit.');
  if(r.before!==r.after&&shortNum(r.before)===shortNum(r.after))bad('Use units with distinct values at seven significant figures.');
  if(!$('#afterField').hidden&&$('#afterModel').value!==''){
   const x=layers()[+$('#afterModel').value];
   if(kindOf(x)!==r.kind||prediction&&toolProfile(x.name).static)bad('Choose a matching condition-specific output.');
   r.right=x;r.filenames=fileLabel(x)
  }
 }
 if(pairedTo){
  if(['mode','condition','setup','a','b','metric','unit','category'].some(k=>r[k]!==pairedTo[k]))bad('The measurement and settings differ from this comparison.');
  if(shapes&&(pairedTo.detached||!eligibleExperiment(r.left,pairedTo.left)||!eligibleExperiment(r.right,pairedTo.right)))bad('The observed atoms, sample groups or residue coverage differ. Keep these studies separate.');
  r.group=pairedTo.group
 }else r.group={};
 return r
}
function summaryText(r){
 const delta=reportChange(r);
 if(r.mode==='shapes'){
  const trend=Math.abs(delta)<.005?'changed by less than 0.005 Å':(delta<0?'fell by ':'rose by ')+Math.abs(delta).toFixed(2)+' Å';
  return `${fmtSetting(r)}. The Cα radius of gyration ${trend} (${r.before.toFixed(2)} → ${r.after.toFixed(2)} Å). The backbone positions differ by ${r.rms.toFixed(2)} Å RMSD across ${r.n} Cα atoms.`
 }
 const direction=delta>0?'increased':delta<0?'decreased':'did not change';
 return `${fmtSetting(r)}. ${r.metric} ${direction}${delta?' by '+shortNum(Math.abs(delta))+' '+r.unit:''} (${shortNum(r.before)} → ${shortNum(r.after)} ${r.unit}).`
}
function evidenceDelta(r,observations){
 if(r.kind==='Measured'||!observations.length)return '';
 if(observations.length!==1)return '<p class="limit">Multiple measurements. Inspect each comparison separately.</p>';
 const m=observations[0],gap=reportChange(r)-reportChange(m);
 const fmt=x=>r.mode==='shapes'?x.toFixed(3):shortNum(x);
 const same=Math.sign(reportChange(r))===Math.sign(reportChange(m));
 return `<p class="contrast">Predicted change minus measured change · ${gap>0?'+':''}${esc(fmt(gap))} ${esc(r.unit)}. ${r.mode==='shapes'&&Math.min(Math.abs(reportChange(m)),Math.abs(reportChange(r)))<.005?'At least one shift is below display precision.':same?'Directions agree.':'Directions differ.'}</p>`
}
function resultCard(r,observations){
 const i=readings.indexOf(r),predicted=r.kind==='Predicted',shapes=r.mode==='shapes';
 const show=(x,which)=>x?`<button class="text" data-target="${i}" data-side="${which}">${which==='left'?'View before':shapes?'View after':'View structure'}</button>`:'';
 const note=predicted?toolProfile(r.tool).note:'';
 const limit=(r.category==='Proxy'?'This proxy alone cannot establish a change in shape or function. ':'')+(shapes?'Equal-weight Cα compactness from two first models. A size change cannot establish populations or function. ':'')+r.limit;
 return `<article class="manual">
 <div class="subrow"><strong>${esc(r.tool)}</strong>${predicted?rateBadge(r):tag('Measured','teal')}<button class="remove" data-drop="${i}" title="Remove result" aria-label="Remove ${esc(r.tool)}">${icons.Trash2}</button></div>
 <p>${tag(r.category,r.category==='Proxy'?'warm':'')} ${predicted?'Predicted':'Observed'}${shapes?' · calculated from files':''}</p>
 <div>${esc(summaryText(r))}</div>${evidenceDelta(r,observations)}
 ${r.left||r.right?`<div class="fileLinks">${show(r.left,'left')}${show(r.right,'right')}</div>`:''}
 ${r.detached?'<p class="limit">A linked file was removed. The original comparison is retained.</p>':''}
 <p class="limit">${esc(limit)}</p>${ratingDetail(r)}
 <details class="proof"><summary>Source &amp; interpretation</summary><p>${esc(r.source)} · Supplied by you</p>
 ${r.setup?`<p>${esc(r.setup)}</p>`:''}${r.filenames?`<p>${esc(r.filenames)}</p>`:''}
 ${note?`<p>${esc(note)}</p>`:''}<p>Other settings and combined effects remain unevaluated.</p></details>
 ${r.setup&&!r.detached?`<button class="text compare" data-pair="${i}">Compare same settings</button>`:'<p class="limit">An intact source and sample description are needed to match evidence.</p>'}
 </article>`
}
function resultList(){
 const groups=new Map();
 for(const r of readings){
  if(!groups.has(r.group))groups.set(r.group,[]);
  groups.get(r.group).push(r)
 }
 $('#pairs').innerHTML=readings.length?[...groups.values()].map(rows=>{
  const measured=rows.filter(r=>r.kind==='Measured'),ordered=[...measured,...rows.filter(r=>r.kind!=='Measured')];
  const explanation=measured.length>1?'Multiple observations · shown separately':measured.length?'Matched measurement first · checked by you':'Separate predictions · no measured comparison';
  return `<div class="comparison">${rows.length>1?`<div class="lead">${explanation}</div>`:''}${ordered.map(r=>resultCard(r,measured)).join('')}</div>`
 }).join(''):'';
 updateJoint()
}
$('#pairs').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 const {drop,target,side,pair}=b.dataset;
 if(drop!==undefined){readings.splice(+drop,1);resultList();updateList()}
 if(target!==undefined)viewLayer(readings[+target]?.[side]);
 if(pair!==undefined)prepPair(readings[+pair])
};
pf.onsubmit=e=>{
 e.preventDefault();
 try{
  const r=collectResult();readings.push(r);
  resultList();updateList();$('#results').close();
  const measurements=readings.filter(t=>t.group===r.group&&t.kind==='Measured');
  const preferred=measurements.length===1?measurements[0]:!measurements.length?r:null;
  if(preferred?.right)viewLayer(preferred.right,false);
  const first=readings.indexOf(preferred||r);
  $(`[data-drop="${first}"]`)?.closest('.manual').scrollIntoView({block:'nearest'});
 }catch(error){$('#pairError').textContent=error.message}
};
