// Display only published conditions and our transparent, assay-specific estimates.
const assayRefs={
 oxy:{ph:7,p50:.52,source:'Isogai et al.',setting:'25 °C and pH 7.0 in phosphate buffer'},
 alt:{ph:8,p50:.90,source:'Gas depletion study',setting:'25 °C and pH 8.0 in the 1985 assay'}
};
function selectedAssay(){return assayRefs[$('#assayChoice').value]||assayRefs.oxy}
function oxygenStatus(){
 const r=selectedAssay();
 $('#assaysettings').textContent=(extra.some(x=>x.visible)||!refVisible?'Reference only':'Reference assay only')+' · 25 °C · pH '+r.ph.toFixed(1)+(extra.some(x=>x.visible)||!refVisible?' · No overlay estimates':'')
}
function chooseAssay(k,align=false){
 if(!Object.hasOwn(assayRefs,k))k='oxy';
 $('#assayChoice').value=k;
 const r=selectedAssay(),doc=studioStudies[k];
 if(align){$('#ph').value=r.ph.toFixed(1);if(isDemo&&base===activeLayer()){setFields(assayFields());conditionSource=base}}
 $('#half').textContent='P₅₀ · '+r.p50.toFixed(2);
 $('#assayLink').textContent=r.source+' ↗';$('#assayLink').href=doc.href;
 $('#assayText').textContent=doc.name+'. '+doc.fact;
 $('#assayFormula').textContent='Saturation = 100 × p / (p + '+r.p50.toFixed(2)+'), with oxygen partial pressure p in mmHg. This study supplies no validated uncertainty band here. The crystal view stays fixed.';
 oxygenStatus();pressure();updateJoint()
}
function publicationList(ids,caption='Check sources',verified=[]){
 const list=[...new Set(ids||[])].filter(k=>typeof k==='string'&&Object.hasOwn(studioStudies,k));
 if(!list.length)return '';
 return '<details class="sourceCheck"><summary>'+esc(caption)+' · '+list.length+'</summary>'+list.map(k=>{
  const r=studioStudies[k];
  return '<p>'+link(r.href,r.name)+(verified.includes(k)?' <small>· Record verified with Europe PMC</small>':'')+'<br>'+esc(r.fact)+'</p>'
 }).join('')+'</details>'
}
function addChatStudies(log,ctx,q){
 const row=$(log).lastElementChild;
 if(!row||row.querySelector('.sourceCheck'))return;
 const ids=hostAnswer?.evidence?.ids||studyIds(ctx,q);
 if(!ids.length)return;
 row.insertAdjacentHTML('beforeend',publicationList(ids,'Reviewed sources',hostAnswer?.evidence?.verified||[]))
}
function reviewSources(a){
 const ids=a.route==='crystal'?crystalSets[a.crystal].ids:a.route==='whale'?[a.assay||'oxy','crystals']:a.route==='horse'?(a.lab?[a.lab.kind]:['thermal','chemical']):a.route==='histone'?studyIds('histone',a.form):a.target==='cam'?['calcium']:[];
 return publicationList(ids,a.target==='cam'?'Related only':'Study sources')
}
function describeSupport(){
 const box=$('#trust58');
 if(!box||!base)return;
 let label='',detail='',ids=[];
 if(isDemo){
  const key=$('#assayChoice').value,r=selectedAssay(),p=+$('#pressure').value;
  const same=$('#temp').value!==''&&+$('#temp').value===25&&+$('#ph').value===r.ph&&!unmatchedMedium($('#medium').value.trim());
  const other=key==='oxy'?'alt':'oxy',second=assayRefs[other];
  const atHalf=Math.abs(p-r.p50)<1e-8;
  const marker=$('#oxygen .fixedRate');marker.textContent=!same?'Unsupported':atHalf?'Measured P₅₀':'Estimate';marker.title=same?'Condition accuracy uncalibrated':'Only the reference assay is shown';
  label=same?'Published assay · accuracy unrated':'Reference only · conditions differ';
  detail='<b>Structure</b> · X-ray endpoints. The selected oxygen pressure does not place atoms.<br><b>Environment</b> · '+(same?'Matches the assay temperature and pH. The study medium is assumed.':'No joint estimate at the requested settings.')+'<br><b>Binding</b> · Measured P₅₀, modeled saturation. No validated error rate.';
  detail+='<p><b>Separate assay at the same pressure</b><br>At '+p.toFixed(2)+' mmHg, the pH '+second.ph+' fit gives '+(100*p/(p+second.p50)).toFixed(1)+'% saturation. The samples and methods differ. The difference cannot be attributed to pH alone.</p>';
  ids=[key,other,'crystals'];if(+$('#ph').value<7)ids.push('acid')
 }else if(base.horse){
  const c=labSetting(),sense=responseSensitivity(c,anchor50);
  const marker=$('#labResponse .fixedRate');marker.textContent=!sense?'Unsupported':sense.direction==='Direction uncertain'?'Uncertain':'Fitted';marker.title='Accuracy on new experiments unknown';
  label=sense?sense.direction+' · sensitivity only':'No measured combination';
  detail='<b>Structure</b> · 1YMB is a separate crystal.<br><b>Environment</b> · '+(sense?'Published fit, uncalibrated for new experiments.':'Missing row. No substitute.')+'<br><b>Binding</b> · Unknown. The optical signal is a proxy.';
  if(sense){
   const num=x=>Math.abs(x)<.005?'≈0':(x>0?'+':'')+x.toFixed(2);
   detail+='<p><b>Change from baseline</b><br>'+num(sense.lo)+' to '+num(sense.hi)+' percentage points across '+(sense.shared?'four paired checks. Both settings use the same fit, so its errors move together.':'sixteen checks. The two rows have separate fits.')+' Each parameter moves by its reported mean error. These checks have no assigned coverage probability.</p>'
  }
  ids=[c.kind]
 }else if(base.histone){
  label='Predicted shape · local score only';detail='AlphaFold pLDDT describes local structure. The score cannot tell us the probability of this state, its environment or DNA binding.';ids=studyIds('histone',base.histone)
 }else if(base.db){
  label=base.verifiedAF?'Prediction · local confidence only':base.db.type==='pdb'?'Experimental · sample specific':'Prediction · uncalibrated';
  detail='No binding probability or joint environmental effect has been established. '+link(dbOrigin(base.db),'Original record')
 }else if(base.crystal){
  label=base.crystal==='a2a'?'X-ray · membrane effect unknown':'Crystal · response unknown';detail=esc(crystalSets[base.crystal].limit);ids=crystalSets[base.crystal].ids
 }else if(base.empty&&study?.target==='cam'){
  label='Related study only';detail='The purified bovine assay cannot establish the state or occupancy in this setting.';ids=['calcium']
 }else if(base.variantReference||base.ligandKey){
  label='Measured structure · binding unknown';detail='The coordinates describe a crystal. The wild-type oxygen assay cannot determine this state’s prevalence.'
 }
 const active=activeLayer(),record=active?.db,choice=conditionRun?.selected;
 if(choice?.near&&currentRun(conditionRun)){
  label=choice===conditionRun.estimate?'Predicted match · confidence unknown':'Nearby structure · confidence unknown';
  detail='These coordinates were measured at '+esc(sourceFields(active).t)+' °C. Their use at '+esc(conditionRun.fields.t)+' °C is an unvalidated estimate. '+(record?link(dbOrigin(record),'Original record'):'');ids=[]
 }else if(active!==base&&(active?.conditionView||choice)){
  const predicted=kindOf(active)==='Predicted';
  label=predicted?'Saved prediction · confidence unknown':'Experimental · sample specific';
  detail=(predicted?'The saved model does not establish a state probability. ':'Sample conditions do not establish how frequent this shape is. ')+(record?link(dbOrigin(record),'Original record'):active?.crystal?link('https://www.rcsb.org/structure/'+crystalViews[active.record][0],'Original record'):esc(active?.source||''));
  ids=[]
 }
 box.hidden=!label;
 $('#supportLabel').textContent=label;$('#supportDetail').innerHTML=detail+publicationList(ids)
}
function horseRequest(a,temps,phs){
 if(a.target!=='horse'||a.state!=='Horse heart metmyoglobin'||a.cell||a.external||a.location!=='Purified solution'||!['Wild type','Native horse heart protein'].includes(a.form)||!['Effect of a condition','Structure and contacts'].includes(a.goal))return null;
 let q=[a.request,a.location].join(' ').toLowerCase().replace(/\bph\s*(?:of|=|:)?\s*\d+(?:\.\d+)?/g,' ').replace(/\d+(?:\.\d+)?\s*(?:°|º|degrees?\s*)?\s*c\b/g,' ');
 if(temps.length>1||phs.length>1||/[-−]\s*\d|[\d.]\s*%/.test(q))return null;
 const additives={},chem=/urea|ficoll/.test(q);
 const u=q.match(/\b(\d+(?:\.\d+)?)\s*m\s+urea\b|\burea\s+(?:at\s+)?(\d+(?:\.\d+)?)\s*m\b/);
 if(chem&&!u||chem&&temps.length&&temps[0]!==25||!chem&&!temps.length||!chem&&phs.length&&phs[0]!==7)return null;
 if(u)q=q.replace(u[0],' ');
 let bad=false;
 function put(name,value){
  const k=name.includes('peg')?'peg':name.includes('ficoll')?'ficoll':'eg';
  if(Object.hasOwn(additives,k)||chem!==(k==='ficoll'))bad=true;
  additives[k]=+value;return ' '
 }
 q=q.replace(/(\d+(?:\.\d+)?)\s*mg\s*\/\s*ml\s*(peg[ -]?400|ethylene glycol|eg|ficoll[ -]?70)\b/g,(_,n,k)=>put(k,n))
    .replace(/\b(peg[ -]?400|ethylene glycol|eg|ficoll[ -]?70)\s+(?:at\s+)?(\d+(?:\.\d+)?)\s*mg\s*\/\s*ml\b/g,(_,k,n)=>put(k,n));
 q=q.replace(/\b(?:i|please|want|to|see|how|does|what|is|the|show|me|compare|change|effect|of|on|for|at|in|with|a|an|and|by|from|horse|equine|heart|ferric|metmyoglobin|native|wt|wild[- ]?type|solution|purified|vitro|temperature|heating|heat|unfolding|signal|structure|conditions?|thermal|chemical|study|under|as|predict|open|load|view)\b/g,'').replace(/[\s.,!?+]/g,'');
 if(q||bad)return null;
 const c=chem?{kind:'chemical',i:phs[0]??7,j:additives.ficoll??0,x:+(u[1]||u[2])}:{kind:'thermal',i:additives.peg??0,j:additives.eg??0,x:temps[0]};
 return Math.abs(c.x*100-Math.round(c.x*100))<1e-6&&measurement(c)?c:null
}
function setHorseRequest(c){
 if(!c||!measurement(c))return;
 resetLab(c.kind);
 $('#varOne').value=c.i;$('#varTwo').value=c.j;$('#labSlider').value=c.x;
 anchor50={...c,i:c.kind==='thermal'?0:c.i,j:0};showLab()
}

// Only terms fully accounted for by the requested public study can map to an assay.
// Any leftover number, unknown solvent, unmatched temperature unit or concentration forces review.
function plainReferenceText(s,kind){
 let q=s.toLowerCase().replace(/[’']/g,'').replace(/\b(?:wild[- ]type|in vitro|x-ray|sperm-whale)\b/g,' ');
 if(kind==='whale')q=q.replace(/\bph\s*(?:of|=|:)?\s*\d+(?:\.\d+)?\b/g,' ')
  .replace(/(?:^|[\s,(])\d+(?:\.\d+)?\s*(?:[°º]|degrees?)?\s*c\b/g,' ')
  .replace(/(?:^|[\s,(])(?:\d+(?:\.\d+)?|\.\d+)\s*mmhg\b/g,' ')
  .replace(/\b(?:whale|sperm|o2|o₂|deoxy|oxy|oxymyoglobin|deoxymyoglobin|p02185|1a6m|1a6n|partial|pressure|oxygen|unbound|bound|both|states?|binding|binds?|affinity|saturation|saturated|occupancy|hem[e]|and|vs|versus|compare|function|movement|moves|does|how|much|temperature)\b/gu,' ').replace(/o₂/g,' ');
 else q=q.replace(/\b(?:horse|heart|equine|metmyoglobin|1ymb|p68082|ferric|heating|heat|unfolding|thermal|folding|stability|signal)\b/g,' ');
 q=q.replace(/\b(?:i|id|want|would|like|please|can|you|help|me|lets|to|see|show|display|study|open|load|view|predict|check|explore|look|examine|calculate|estimate|what|is|a|an|the|my|protein|molecule|myoglobin|native|wt|of|at|in|and|or|on|under|with|for|from|by|as|solution|purified|crystals?|structures?|shape|sequence|3d|models?|condition|conditions|effect|affect|contacts?|pdb|recombinant|data|which|measurements?|studies|support|papers?|sources?|evidence|experimental|published|report|reports|please)\b/g,' ');
 return !q.replace(/[\s.!?,()·]/gu,'')
}
