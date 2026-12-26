// This registry is intentionally closed. A request is reviewed before coordinates appear.
const crystalSets={
 a2a:{identity:'Human adenosine A2A receptor',form:'Stabilized human constructs',state:'Caffeine-bound',name:'A2A receptor + caffeine',ids:['a2aCheng','a2aDore'],keys:['5MZPA','5MZPB','3RFM'],limit:'The crystals show where caffeine sits. Binding probability and cellular membrane effects are unknown.'},
 camHuman:{identity:'Human calmodulin',form:'Human · 1CLL',state:'Calcium-bound',name:'Calmodulin + Ca²⁺',ids:['camHuman'],keys:['1CLL'],limit:'The crystal shows four bound calcium ions. Cellular shape and binding probabilities are unknown.'},
 camCow:{identity:'Bovine calmodulin',form:'Bovine brain · 1PRW',state:'Calcium-bound',name:'Calmodulin + Ca²⁺',ids:['camCow'],keys:['1PRW'],limit:'The crystal shows four calcium ions. This preparation cannot establish the response to salt or temperature.'},
 ubq:{identity:'Human ubiquitin',form:'Free chain · 1UBQ',state:'Unconjugated',name:'Human ubiquitin',ids:['ubq'],keys:['1UBQ'],limit:'An isolated chain cannot establish the shape of a conjugate or its response in a cell.'},
 insulin:{identity:'Human insulin',form:'T6 · 1MSO',state:'Zinc-containing crystal',name:'Human insulin',ids:['insulin'],keys:['1MSO'],limit:'The asymmetric unit shows two molecules. It cannot establish which assembly predominates in solution.'}
};
const crystalViews={
 '5MZPA':['5MZP','A2A receptor · Caffeine A · 5MZP','2.10','a2aCheng'],
 '5MZPB':['5MZP','A2A receptor · Caffeine B · 5MZP','2.10','a2aCheng'],
 '3RFM':['3RFM','A2A receptor · 3RFM','3.60','a2aDore'],
 '1CLL':['1CLL','Human · 1CLL','1.70','camHuman'],
 '1PRW':['1PRW','Bovine · 1PRW','1.70','camCow'],
 '1UBQ':['1UBQ','Ubiquitin · 1UBQ','1.80','ubq'],
 '1MSO':['1MSO','Insulin · 1MSO','1.00','insulin']
};
// Only references with reviewed species, molecular state and fixed coordinates can auto-open.
for(const [id,e] of Object.entries(fileDirectory)){
 crystalSets[id]={identity:e.name,form:'X-ray · '+id,state:e.state,name:e.name,ids:[id],keys:[id],limit:e.desc+' Cellular effects and state probabilities are unknown.'};
 crystalViews[id]=[id,id,e.res,id]
}
function directoryMatch(t){
 const options=[];
 const terms={
  albumin:/\b(?:albumin|hsa|bsa|p02768|p02769)\b/,
  hemoglobin:/\b(?:deoxy|oxy)?ha?emoglobin\b|\b(?:hb|hba|hbo2)\b/,
  ca:/\b(?:carbonic anhydrase|p00918)\b/,
  cyt:/\b(?:cytochrome c|p00004)\b/,
  milk:/\b(?:lactoglobulin|p02754)\b/,
  gfp:/\b(?:gfp|green fluorescent protein|p42212)\b/,
  hen:/\b(?:lysozyme|hewl|p00698)\b/
 };
 const families=Object.keys(terms).filter(x=>terms[x].test(t));
 const ids=Object.keys(fileDirectory).filter(k=>new RegExp('\\b'+k+'\\b','i').test(t));
 if(!families.length&&!ids.length)return null;
 if(ids.length>1||families.length>1||/\b(?:a2a|adenosine|myoglobin|histone|insulin|ubiquitin|calmodulin|variant|mutant|mutation|my files?|my own|homolog|antibody|drug|docking|inhibitor|warfarin|fatty acid|ibuprofen|carbon monoxide|substrate|apo|methemoglobin|egfp|receptor|mouse|yeast|rat|rabbit|pig|porcine|fetal|sickle)\b|\b[a-z]\d{1,4}[a-z]\b/.test(t.replace(/\b[apq]\d{5}\b/g,'')))return {blocked:true};
 let human=/\b(?:human|hsa|p02768|p00918)\b/.test(t),cow=/\b(?:cow|bovine|bsa|p02769|p02754)\b/.test(t),horse=/\b(?:equine|horse|p00004)\b/.test(t),bird=/\b(?:chicken|hen|gallus|hewl|p00698)\b/.test(t);
 if([human,cow,horse,bird].filter(Boolean).length>1)return {blocked:true};
 const deoxy=/deoxy|without oxygen|oxygen[- ]free|unbound|no oxygen/.test(t);
 const oxy=/\boxyha?emoglobin|\boxygenated\b|\bhbo2\b/.test(t)||!deoxy&&/\b(?:oxygen|o2)\b/.test(t);
 const family=families[0],explicit=ids[0];
 if(family==='albumin'){if(!cow)options.push('1AO6');if(!human)options.push('4F5S')}
 if(family==='hemoglobin'){if(!deoxy||oxy)options.push('1HHO');if(!oxy||deoxy)options.push('2HHB')}
 const one={ca:'2CBA',cyt:'1HRC',milk:'1BEB',hen:'1LYZ',gfp:'1EMA'};
 if(one[family])options.push(one[family]);
 if(explicit&&family&&!options.includes(explicit))return {blocked:true};
 const target=explicit?[explicit]:options;
 const valid=target.filter(id=>!human&&!horse&&!cow&&!bird||human&&['1HHO','2HHB','1AO6','2CBA'].includes(id)||cow&&['4F5S','1BEB'].includes(id)||horse&&id==='1HRC'||bird&&id==='1LYZ');
 if(!valid.length||/\b(?:carbonic anhydrase|ca)\s+(?:i|1|iii|3|iv|4|ix|9|xii|12)\b|(?:wild[- ]?type|wt)\b.*\bgfp\b/.test(t))return {blocked:true};
 if(!explicit&&(valid.length>1||!human&&!cow&&!horse&&!bird&&!(family==='gfp'&&/aequorea victoria/.test(t))||family==='ca'&&!/anhydrase\s*(ii|2)\b|\b(?:ca2|p00918)\b/.test(t)))return {directory:valid};
 return {picked:valid[0]}
}
function findReference(q){
 const t=q.normalize('NFKC').toLowerCase();
 const entry=directoryMatch(t);
 if(entry)return entry.picked?scopeForReference(t,entry.picked):entry;
 const rec=/\b(?:a[ -]?2[ -]?a(?:r)?|adora2a|p29274|5mzp|3rfm)\b/.test(t);
 const known=/\b(?:1cll|1prw|1ubq|1mso|ubiquitin|insulin|p62988|p01308)\b/.test(t);
 if(!rec&&!known&&!/\b(?:caffeine|adenosine receptor)\b/.test(t))return null;
 if(/\b(?:myoglobin|histone|hemoglobin|mutant|variant|mutation|chimera|my file|my own|docking|homolog|protein kinase|antibody|mouse|murine|rat|pig|porcine|rabbit|zebrafish|yeast|dog|monkey)\b/.test(t)||/\b[a-z]\d{2,4}[a-z]\b/.test(t.replace(/p29274|p62988|p01308/g,'')))return {blocked:true};
 const human=/\bhuman\b/.test(t),cow=/\b(?:bovine|cow)\b/.test(t);
 const ca=/\b(?:calmodulin|1cll|1prw)\b/.test(t),ins=/\b(?:insulin|1mso|p01308)\b/.test(t),ub=/\b(?:ubiquitin|1ubq|p62988)\b/.test(t);
 if([rec,ca,ub,ins].filter(Boolean).length>1||human&&cow||cow&&!ca)return {blocked:true};
 let id='';
 if(ca){
  if(/calcium[- ]free|\b(?:apo|unbound|peptide|chelator|caffeine)\b/.test(t)||human&&/1prw/.test(t)||cow&&/1cll/.test(t))return {blocked:true};
  id=/1cll/.test(t)?'camHuman':/1prw/.test(t)?'camCow':'';
 }else if(ub||ins){
  if(/\b(?:receptor|chain linkage|polyubiquitin|proteasome|ligase|monomer|proinsulin|analog|analogue|lispro|glargine|substrate|complex with|caffeine|bound to)\b/.test(t))return {blocked:true};
  id=ub?'ubq':'insulin';
  if(!human&&!/1ubq|1mso|p62988|p01308/.test(t))return {choose:id}
 }else {
  if(/\b(?:a1|a2b|a3|adora1|adora2b|adora3|apo|theophylline|unbound|caffeine[- ]free|no caffeine|without caffeine|agonist|peptide|g protein|nebivolol|istradefylline|dopamine|nicotine)\b|(?:with|to|bound to) adenosine\b/.test(t))return {blocked:true};
  if(!rec||!/(?:5mzp|3rfm)/.test(t)&&(!/\bcaffeine\b/.test(t)||!human&&!/p29274/.test(t)))return {choose:'a2a'};
  id='a2a'
 }
 if(!id)return null;
 return scopeForReference(t,id)
}
function scopeForReference(t,id){
 const c=crystalSets[id],cell=/\b(?:cells?|cellular|membranes?|brain|heart|muscle|physiological|tissue|neurons?|cytoplasm)\b/.test(t);
 const location=cell?(/membrane/.test(t)?'Cell membrane requested':'Cellular setting requested'):/solution|buffer|solvent/.test(t)?'Solution requested':'Crystal structures';
 const preferred=/\b3rfm\b/.test(t)&&!/\b5mzp\b/.test(t)?'3RFM':/(?:pose|orientation|alternate|altloc|conformer)\s+b\b/.test(t)&&id==='a2a'?'5MZPB':c.keys[0];
 return {target:'crystal',crystal:id,identity:c.identity,form:c.form,state:c.state,location,cell,region:cell&&/membrane/.test(t)&&!/\b(?:brain|heart|muscle|neurons?)\b/.test(t)?'Membrane · cell type unspecified':'',goal:'Structure and contacts',preferred}
}
function viewCrystalStudy(set,first){
 if(Object.hasOwn(fileDirectory,set)&&!Array.from($('#system').options).some(x=>x.value===set))$('#system').add(new Option(fileDirectory[set].name,set));
 const c=crystalSets[set],ks=c.keys.slice().sort((a,b)=>Number(b===first)-Number(a===first));
 const info=k=>({name:crystalViews[k][1],file:crystalViews[k][0],role:'observed',source:'PDB · X-ray',demo:'archive',crystal:set,record:k});
 const model=structure(records[ks[0]]);
 // Both caffeine alternatives use the same protein coordinates. No interpolation.
 cancelMotion();isDemo=false;states=null;ref=model;
 base={...info(ks[0]),model,proteinName:c.name};
 extra=[];readings=[];pickInfo=null;refVisible=true;refOpen=false;ligandIdx=0;
 for(let key of ks.slice(1))extra.push(candidate(records[key],{...info(key),role:'experimental'}));
 initReference();
 if(openingStudy&&study?.crystal===set){
  base.asked={t:study.requestedTemp,p:study.requestedPh,m:study.cell&&/membrane/i.test(study.request||study.region||'')?'Cell membrane':''};
  updateJoint()
 }
}
function crystalDetails(x){
 const [id,name,res,k]=crystalViews[x.record],s=studioStudies[k],spec=crystalSets[x.crystal];
 const extra=id==='5MZP'?' BRIL is the crystallization partner at positions 1001–1106. Both ligand views keep protein alternate A.':id==='1PRW'?' Lysine 115 is methylated.':'';
 return tag('X-ray · '+res+' Å','teal')+'<p>'+esc(s.fact+extra)+'</p><div class="subrow">'+pdb(id)+' '+link(s.href,s.name)+'</div>'
}
function refQuestion(q){
 if(!inputSafe(q))return '';
 const x=activeLayer(),s=q.toLowerCase(),a=crystalSets[x.crystal];
 if(x.db&&/source|about|evidence|trust|predict|experiment|why|what|confidence|reliable|condition|solution|\bph\b|temperature|membrane|conformation|folding|accurate|affect|limit|gray|grey|teal|color|unknown|pLDDT|resolution|measured|precise/i.test(q)){
  const d=x.db,info=observation(x),tag=dbIdLabel(d)+' · ';
  if(info){
   const detail=info.resolution?' The '+info.resolution.toFixed(2)+' Å resolution describes the dataset as a whole.':'';
   if(/resolution|angstrom|Å|precision|atom|positional|error/i.test(q))return tag+(info.resolution?info.resolution.toFixed(2)+' Å describes the scale of detail resolved in the experiment. Each fitted atom has its own uncertainty.':'This record has no single verified resolution here. Local precision may vary.')+' A positional error would need separate validation.';
   if(/\b(?:why|how come|really|but|thought|does that mean)\b/i.test(q)&&previousTopic==='trust')return tag+'The experiment measures a signal. Researchers fit coordinates to that signal. One part can be well defined while a flexible region is less clear.'+detail;
   if(/confidence|trust|reliab|accurate|unknown|gray|grey|teal|color|pLDDT|experiment|measured/i.test(q))return tag+'Teal means the structure comes from experimental data.'+detail+' AlphaFold’s local prediction score does not apply here.';
   if(/condition|solution|\bph\b|temperature|membrane|affect/i.test(q))return tag+(formatSetting(sourceFields(x))||'Sample conditions are incomplete')+'. This record alone cannot establish the response to a new environment.';
   return tag+evidenceText(info)+'. The source describes one prepared sample. The associated paper and validation report document what was measured.'
  }
  return tag+(d.type==='af'?'AlphaFold generated this structure. pLDDT describes local confidence only.':d.type==='ped'?'These are selected models from an ensemble. Sample counts do not establish populations.':'This model is computational. Its reliability depends on its inputs.')+' '+(d.accession==='P37840'?'An isolated α-synuclein monomer samples many shapes. ':'')+'A single model cannot establish binding probability or the response to a different environment.'
 }
 if(a){
  if(/\b(?:cell|membrane|temperature|ph|solution|salt|conditions?|occupancy|bind|affinity|probab\w*|activ\w*|environment|effect)\b/.test(s))return a.limit;
  if(/(?:pose|orientation|alternate|two |3rfm|5mzp|ligand|caffeine)/.test(s)&&x.crystal==='a2a')return '5MZP has two modeled caffeine orientations in one crystal. 3RFM is a separate crystal of another stabilized construct. Use View to switch, then Binding site to see the contacts.';
  if(/source|where|evidence|structure|model|measur|how reliable|which|confidence|what is/.test(s))return studioStudies[crystalViews[x.record][3]].fact+' '+a.limit
 }
 if(isDemo&&x===base){
  if(/\bph\b/.test(s)&&/\b7(?:\.0)?\b/.test(s)&&/\b8(?:\.0)?\b/.test(s)){
   const p=+$('#pressure').value,f=k=>(100*p/(p+assayRefs[k].p50)).toFixed(1);
   return 'At 25 °C, reported P₅₀ was 0.52 mmHg at pH 7 and 0.90 mmHg at pH 8. At '+p.toFixed(2)+' mmHg the separate fits give '+f('oxy')+'% and '+f('alt')+'% saturation. Samples and methods differ, so the change cannot be attributed to pH alone.'
  }
  if(/\b(?:cell|cells|cellular|in vivo|intracellular|muscle|tissue|living|cytosol|physiolog\w*)\b/.test(s)&&/solution|experiment|measurement|assay|apply|37|transfer|temperature|occupancy/.test(s))return 'No. These solution measurements were made at 25 °C in specific preparations. They do not establish oxygen occupancy or the protein’s shape in a living cell.'
 }
 return ''
}
