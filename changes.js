// All switches select already-computed records. The displayed sequence is
// rebuilt from the selected coordinate file and never edited in the atom table.
const h3Catalog={P68431:{name:'H3.1',res:'CYS'},Q71DI3:{name:'H3.2',res:'SER'}};
const otherH3=acc=>acc==='P68431'?'Q71DI3':'P68431';
const aaChoices=Object.entries(residues).filter(([code])=>!['MSE','SEC'].includes(code)).map(([code,t])=>({code,letter:t.slice(-1),label:t.slice(0,-2)})).sort((a,b)=>a.letter.localeCompare(b.letter));
let previousViews=[],movingBetweenFiles=false,requestedAA=null,changeTicket=0;
const proteinAt=(m,ch,pos)=>m.chains.get(ch)?.find(z=>z.pos===pos);
function checkChange(prev,output,g,to){
 if(!g?.aa||!aaChoices.some(a=>a.letter===to)||g.letter===to)bad('Choose a different amino acid.');
 if(prev.chains.size!==output.chains.size||prev.protein.length!==output.protein.length)bad('The chain count or represented residue count differs. Keep this as a separate structure.');
 let found=false;
 for(const [chain,positions] of prev.chains){
  const next=output.chains.get(chain);
  if(next?.length!==positions.length)bad('The protein chain IDs or coverage differ.');
  const map=new Map(next.map(z=>[z.pos,z]));
  if(map.size!==next.length||new Set(positions.map(z=>z.pos)).size!==positions.length)bad('Ambiguous residue numbering. Open this file separately.');
  for(const old of positions){
   const n=map.get(old.pos);
   if(!n||!old.ca||!n.ca||old.letter==='X'||n.letter==='X')bad('Every represented position must have the same number and a recognized amino acid.');
   if(g===old){
    if(n.letter!==to||n.res!==aaChoices.find(r=>r.letter===to).code)bad('The selected residue does not match this AlphaFold file.');
    found=true
   }else if(n.res!==old.res)bad('Other residues also changed. Open this as a separate structure.')
  }
 }
 if(!found)bad('The starting residue is no longer selected.');
 return true
}
function readH3(acc){
 const m=structure(records[acc]),v=h3Catalog[acc];
 if(!v||m.chains.size!==1||m.protein.length!==136||m.protein.map(g=>g.letter).join('')!==records[acc+'_seq']||m.protein.some((g,i)=>g.seq!==String(i+1)||g.chain!=='A'||g.ca.b==null||g.ca.b<0||g.ca.b>100)||m.protein[96].res!==v.res)bad('The stored prediction failed its accession and coverage checks.');
 return {name:'AlphaFold DB · '+v.name,proteinName:'Human histone '+v.name,source:'AlphaFold DB v6',file:'AF-'+acc+'-F1',role:'predicted',demo:'histone',histone:acc,plddt:true,model:m,notes:'Human single-chain prediction'}
}
function loadH3(acc='P68431'){
 const x=readH3(acc);
 cancelMotion();isDemo=false;states=null;ref=x.model;base=x;extra=[];readings=[];refVisible=true;refOpen=false;pickInfo=null;ligandIdx=0;initReference();
 highlightPosition(ref.protein[96],false)
}
function saveView(){
 return {base,ref,states,bound,extra,readings,isDemo,refVisible,refOpen,study,owner:activeLayer(),marked:selectedFor(activeLayer()),chain:$('#chain').value,
  assayKey:$('#assayChoice').value,fields:['#ph','#temp','#medium','#pressure','#blend'].map(k=>[k,$(k).value]),lab:base.horse?[labSetting(),anchor50]:null}
}
function initSequenceTools(){
 requestedAA=null;
 if(!movingBetweenFiles)previousViews=[];
 const top=previousViews.at(-1),show=!!top;
 $('#swapHistory').hidden=!show||!base.switchedAA;
 $('#editStandby').hidden=false;$('#editLive').hidden=true;
 $('#modelSwapBack').hidden=!show||!!base.switchedAA;
 if(show){
  $('#swapSummary').textContent=base.switchedAA?base.switchedAA.label+' · AlphaFold':'';
  $('#modelSwapBack span').textContent='Previous · '+(top.base.proteinName||top.base.name)
 }
 $('#changeLigand').hidden=!!base.empty;
 $('#dockControls').hidden=!base.vina;
 if(base.vina){
  $('#poseNumber').innerHTML=base.vina.frames.map((z,i)=>opt(i,`${i+1} of ${base.vina.frames.length}`)).join('');
  $('#poseNumber').value=String(base.vina.idx);
  $('#poseNumber').disabled=base.vina.frames.length<2
 }
}
function visitRecord(x,which){
 const snapshot=saveView();
 if(previousViews.length>=8)bad('Return to a previous view before opening another result. Eight previous views are kept in this session.');
 previousViews.push(snapshot);
 x.savedFocus=x.switchedAA?focusLabel():x.vina?'View ligand pose':'Structure and contacts';
 cancelMotion();isDemo=false;states=null;ref=x.model;base=x;refVisible=true;refOpen=false;extra=[];readings=[];pickInfo=null;ligandIdx=0;
 study=null;movingBetweenFiles=true;
 try{initReference(!which)}finally{movingBetweenFiles=false}
 if(which){
  const g=proteinAt(ref,which.chain,which.pos);
  highlightPosition(g,true);
  if($('#stage').getBoundingClientRect().bottom<135)$('#stage').scrollIntoView({block:'center'})
 }else if($('#stage').getBoundingClientRect().bottom<120)$('#stage').scrollIntoView({block:'center'})
}
function undoView(){
 const old=previousViews.pop();if(!old)return;
 cancelMotion();
 const hold=!!base.switchedAA;
 ({base,ref,states,bound,extra,readings,isDemo,refVisible,refOpen,study}=old);pickInfo=null;ligandIdx=0;
 movingBetweenFiles=true;
 const restoreStudy=old.study;try{initReference(!hold);study=restoreStudy;refreshGuide(true)}finally{movingBetweenFiles=false}
 if(isDemo)chooseAssay(old.assayKey);
 for(const [k,v] of old.fields)$(k).value=v;
 if(old.lab){
  let [s,b]=old.lab;resetLab(s.kind);anchor50=b;
  $('#varOne').value=s.i;$('#varTwo').value=s.j;$('#labSlider').value=s.x;showLab()
 }
 pressure();blend();updateJoint();$('#chain').value=old.chain;sequence();
 if(old.marked?.aa&&old.owner===activeLayer())highlightPosition(old.marked,false);
 render.redraw()
}
$('#undoSwap').onclick=$('#returnModel').onclick=undoView;
function highlightPosition(g,inspect){
 if(!g)return;
 if(inspect)pick(g,{owner:activeLayer()});
 else{
  $('#chain').value=g.chain;sequence();
  const i=chain().indexOf(g),b=$('#strip').children[i];
  if(b)$('#strip').scrollLeft=b.offsetLeft-$('#strip').children[0].offsetLeft-$('#strip').clientWidth/2+14;
  updateEditor(g)
 }
}
function matchingSaved(g,letter){
 const current=activeLayer();
 if(current.histone&&g.pos==='97'&&g.chain==='A'&&letter===(current.histone==='P68431'?'S':'C'))return {histone:otherH3(current.histone)};
 // Registered AlphaFold files only. No inference or automated mutation step.
 for(const old of [...previousViews].reverse()){
  if(!old.owner.histone&&!old.owner.alphaSource)continue;
  try{checkChange(current.model,old.owner.model,g,letter);return {prior:old}}catch{}
 }
 for(const l of layers()){
  if(l===current||!l.alphaSource)continue;
  try{checkChange(current.model,l.model,g,letter);return {saved:l}}catch{}
 }
 return null
}
function updateEditor(g){
 if(!base||base.empty)return;
 const live=!!g?.aa&&aaChoices.some(x=>x.code===g.res);
 $('#editStandby').hidden=live;$('#editLive').hidden=!live;
 if(!live){requestedAA=null;return}
 const model=activeLayer();
 requestedAA={model,g,letter:''};
 $('#editName').textContent=g.chain+' · '+groupName(g)+' '+g.pos;
 const choices=aaChoices.filter(a=>a.letter!==g.letter);
 const first=model.histone&&g.pos==='97'?(g.letter==='C'?'S':'C'):null;
 if(first)choices.sort((a,b)=>Number(b.letter===first)-Number(a.letter===first));
 $('#substitution').innerHTML=opt('','Change to…')+choices.map(a=>opt(a.letter,a.label+' ('+a.letter+')'+(a.letter===first?' · available':''))).join('');
 $('#editStatus').className='';
 $('#editStatus').textContent=first?'Two AlphaFold records available. Model position 97 is position 96 in the mature protein.':'Choose a residue to check for a matching AlphaFold result.';
 $('#loadAlpha').disabled=true;
 if(first){
  const button=document.createElement('button');
  button.className='text quickSwitch';button.type='button';button.textContent='Switch to '+h3Catalog[otherH3(model.histone)].name;
  button.onclick=()=>chooseLetter(first);
  $('#editStatus').append(' ',button)
 }
}
function refreshEditor(){
 if(!base||base.empty)return;
 const m=activeLayer(),s=selectedFor(m);
 if(s?.aa)updateEditor(s);
 else if(m.histone)updateEditor(m.model.protein[96]);
 else if(m.switchedAA)updateEditor(proteinAt(m.model,m.switchedAA.chain,m.switchedAA.pos));
 else updateEditor(null)
}
$('#findPicked').onclick=()=>{if(requestedAA)pick(requestedAA.g,{owner:requestedAA.model},true)};
$('#pickFirst').onclick=()=>{const g=chain()[0];if(g)highlightPosition(g,true)};
function showReplacement(x){
 const {model,g,letter}=requestedAA;
 if(activeLayer()!==model||anim)bad('Reselect the starting residue.');
 checkChange(model.model,x.model,g,letter);
 const f=align(model.model,x.model);
 x.switchedAA={chain:g.chain,pos:g.pos,label:g.chain+' · '+g.letter+g.pos+letter,from:model.proteinName||model.name,n:f.pairs.length,rms:f.rms};
 visitRecord(x,g)
}
function chooseLetter(a){
 const status=$('#editStatus');
 if(!requestedAA||anim)return;
 if(!a){updateEditor(requestedAA.g);return}
 const {model,g}=requestedAA;
 requestedAA.letter=a;$('#substitution').value=a;
 try{
  const match=matchingSaved(g,a);
  if(match?.prior&&match.prior===previousViews.at(-1)){undoView();return}
  if(match?.histone){
   if(previousViews.at(-1)?.owner.histone===match.histone){undoView();return}
   showReplacement(readH3(match.histone));return
  }
  if(match?.saved||match?.prior){
   const saved=match.saved||match.prior.owner;
   const {rawAlpha,...info}=saved;
   if(rawAlpha){showReplacement({...info,rawAlpha,model:structure(rawAlpha)});return}
  }
  status.textContent=`No AlphaFold record for ${g.letter}${g.pos}${a} is loaded. The current sequence and model are unchanged.`;
  status.className='missing';$('#loadAlpha').disabled=false
 }catch(e){status.textContent=e.message;status.className='missing'}
}
$('#substitution').onchange=e=>chooseLetter(e.target.value);
$('#loadAlpha').onclick=()=>{
 if(!requestedAA?.letter)return;
 const {g,letter}=requestedAA;
 $('#afForm').reset();$('#alphaFor').textContent=g.chain+' · '+g.letter+g.pos+letter;$('#afError').textContent='';$('#alphaName').textContent='Select PDB or mmCIF';
 $('#alphaFiles').showModal()
};
function localFile(input,caption){
 $(input).onchange=()=>{$(caption).textContent=$(input).files?.[0]?.name||'Choose file'}
}
localFile('#alphaInput','#alphaName');
async function readLocal(id){
 const file=$(id).files?.[0];
 if(!file||file.size>12000000)bad('Select a text structure file no larger than 12 MB.');
 const src=await file.text();
 if(src.includes('\0'))bad('Choose a text file.');
 return {src,name:file.name}
}
function checkLocalSize(m){
 if(!m.protein.length||m.protein.length>5000)bad('Choose a protein with 1–5,000 represented Cα positions.');
 return m
}
$('#afForm').onsubmit=async e=>{
 e.preventDefault();
 const ticket=++changeTicket,btn=$('#afForm .submit'),req=requestedAA;btn.disabled=true;
 try{
  const {src,name}=await readLocal('#alphaInput');
  if(ticket!==changeTicket||!$('#alphaFiles').open||req!==requestedAA)return;
  const m=checkLocalSize(structure(src)),score=$('#alphaScores').checked,source=$('#alphaSource').value.trim();
  if(!source||!$('#isAlpha').checked)bad('A source and confirmation are required.');
  if(score&&m.protein.some(g=>g.ca.b==null||g.ca.b<0||g.ca.b>100))bad('The supplied pLDDT field is missing or outside 0–100.');
  if(/TITLE\s+ESMFOLD|_ma_software.*ESMFold/i.test(src))bad('This record is labeled as ESMFold. Select an AlphaFold file.');
  const {g,letter}=req;
  showReplacement({name:'AlphaFold · '+g.letter+g.pos+letter,source,file:name,role:'predicted',alphaSource:true,rawAlpha:src,model:m,plddt:score,notes:'Supplied AlphaFold result · Source declared by you'});
  $('#alphaFiles').close()
 }catch(err){$('#afError').textContent=err.message}
 finally{btn.disabled=false}
};
function substitutionInfo(x){
 const z=x.switchedAA;
 return z?`<p><b>${esc(z.label)}</b> · ${z.rms.toFixed(2)} Å Cα RMSD vs ${esc(z.from)} across ${z.n} shared positions. This compares two files. It cannot isolate the effect of one residue.</p>`:''
}
function alphaInfo(x){
 const id=x.histone;
 return `${tag('Predicted','warm')}${tag('AlphaFold DB v6')}<p>Human histone ${h3Catalog[id].name} · ${id} · 136 positions. This isolated chain has no DNA, partner histones or cell conditions.</p>
 ${substitutionInfo(x)}<p>Here the sequence includes the initial methionine. Cys or Ser 97 corresponds to position 96 in the mature chain. Select any residue for its local pLDDT.</p>
 <div class="subrow">${link('https://alphafold.ebi.ac.uk/entry/'+id,'AlphaFold DB')}${link('https://www.uniprot.org/uniprotkb/'+id+'/entry','UniProt')}${link('https://pmc.ncbi.nlm.nih.gov/articles/PMC1564199/','Numbering')}</div>`
}
const ligands52={
 oxygen:{name:'Oxygen',id:'1A6M',code:'OXY',resolution:'1.00',pmid:'10512835',file:'1A6M'},
 imidazole:{name:'Imidazole',id:'1U7R',code:'IMD',resolution:'1.15',pmid:'17680690',file:'imidazole'},
 water:{name:'Water',id:'1A6K',code:'HOH',resolution:'1.10',pmid:'10512835',file:'water'}
};
function canSwitchLigand(){return (isDemo||!!base.ligandKey)&&activeLayer()===base&&!anim}
function ligandRequest(q){
 return q.trim().toLowerCase().replace(/[.!?]+$/,'').replace(/^.*\b(?:with|for|to|instead of the current ligand)\s+/,'').replace(/^(?:(?:please|swap|replace|change|switch|edit|show|load|view|use|try|me|the|a|new|bound|ligand|pose|of)\s+)+/,'').replace(/ (?:ligand|pose|please)$/,'').trim()
}
function ligandId(q){
 const s=ligandRequest(q);
 return /^(oxygen|o2|o₂|oxy|1a6m)$/.test(s)?'oxygen':/^(imidazole|imd|1u7r)$/.test(s)?'imidazole':/^(water|h2o|h₂o|hoh|1a6k)$/.test(s)?'water':null
}
function openPublished(key,first=false){
 if(!first&&!canSwitchLigand())bad('Select the sperm whale myoglobin reference first.');
 const l=ligands52[key],model=structure(records[l.file],key==='water'),poseGroup=model.other.find(g=>g.res===l.code);
 if(!poseGroup||!model.other.some(g=>g.res==='HEM'))bad('Missing ligand in this structure.');
 const x={name:l.name+' · '+l.id,proteinName:'Myoglobin + '+l.name.toLowerCase(),source:l.id+' · X-ray',file:l.id,model,role:'observed',demo:'ligand',ligandKey:key,poseGroup,ligandLabel:l.name};
 if(first){
  cancelMotion();isDemo=false;states=null;ref=model;base=x;refVisible=true;refOpen=false;extra=[];readings=[];pickInfo=null;ligandIdx=0;initReference()
 }else visitRecord(x);
 pick(poseGroup,{owner:base},true)
}
function ligandInfo(x){
 if(x.vina){
  const v=x.vina;
  return `${tag('Predicted','warm')}${tag('Pose '+(v.idx+1)+' of '+v.frames.length)}<p>AutoDock Vina places ${esc(x.ligandLabel)} at the displayed position relative to the supplied receptor. The pose comes from the saved file. The viewer does not calculate binding or occupancy.</p><p class="meta">Run · ${esc(x.source)}<br>${esc(x.file)}<br>${esc(x.poseGroup.res)} · ${x.poseGroup.a.length} ligand heavy atoms · ${x.model.protein.length} Cα positions<br>Source and coordinate frame confirmed by the file provider. Poses follow file order. No docking ran here.</p>`
 }
 const l=ligands52[x.ligandKey];
 return `${tag('Observed','teal')}${tag(l.resolution+' Å · X-ray')}<p>The crystal places ${l.name.toLowerCase()} at the heme iron. ${x.ligandKey==='water'?'This is ferric myoglobin. Only the iron-bound water is shown. ':''}Preparation and heme state can differ between crystals. These positions alone cannot measure a change in affinity.</p><p class="meta">Sperm whale myoglobin · ${x.model.protein.length} Cα positions · ${esc(describe(x.poseGroup))}</p><div class="subrow">${pdb(l.id)}${link('https://pubmed.ncbi.nlm.nih.gov/'+l.pmid+'/','Original study')}</div>`
}
function listLigands(){
 const q=$('#ligandQuery').value.trim(),id=ligandId(q),all=!q||/^(?:change|edit|replace|switch|swap|show|view|load)(?: the| a)? ligands?$/i.test(q);
 const matches=canSwitchLigand()?Object.entries(ligands52).filter(([k])=>all||k===id):[];
 $('#ligandMatches').innerHTML=matches.length?`<p>Sperm whale myoglobin · Choose a crystal structure</p>`+matches.map(([k,l])=>`<button class="ligandMatch" data-ligand="${k}" type="button"><span><b>${l.name}</b><small>${l.id} · ${l.resolution} Å</small></span>${tag('Observed','teal')}${icons.ChevronRight}</button>`).join(''):'<p>No matching pose in this collection for the current protein. Open a saved prediction or a complete structure below.</p>'
}
function openLigands(query=''){
 if(anim)return toast('Wait for the transition to finish.');
 $('#ligandQuery').value=query;listLigands();$('#ligands').showModal();$('#ligandQuery').focus();
}
$('#changeLigand').onclick=()=>openLigands();
$('#ligandForm').onsubmit=e=>{e.preventDefault();listLigands()};
$('#ligandQuery').oninput=listLigands;
$('#ligandMatches').onclick=e=>{
 const b=e.target.closest('[data-ligand]');if(!b)return;
 try{openPublished(b.dataset.ligand);$('#ligands').close()}catch(e){$('#ligandMatches').textContent=e.message}
};
$('#addComplex').onclick=()=>{$('#ligands').close();openFiles(false)};
$('#addDock').onclick=()=>{
 const q=$('#ligandQuery').value,s=ligandRequest(q);
 $('#ligands').close();openDock(s==='ligand'||s.length>50?'':s)
};
$('#dockNow').onclick=()=>openDock();
function syncDock(){
 const pair=$('#poseType').value==='pair';
 $('#ligFileBox').hidden=!pair;$('#ligFile').required=pair;$('#complexCodeBox').hidden=pair;$('#complexCode').required=!pair;
 $('#dockStatement').textContent=pair?'I supplied a Vina pose and receptor from the same run, in the same coordinate frame, without a duplicate ligand.':'This is a saved complex containing a Vina pose. The ligand code identifies one residue.';
 $('#dockCheck').checked=false;$('#recName').textContent=$('#recFile').files?.[0]?.name||(pair?'Choose receptor':'Choose complex');$('#dockError').textContent=''
}
function openDock(label=''){
 if(anim)return toast('Wait for the transition to finish.');
 $('#dockForm').reset();$('#ligName').textContent='Choose Vina pose';$('#dockLabel').value=label;
 syncDock();$('#dockFiles').showModal()
}
$('#poseType').onchange=syncDock;localFile('#recFile','#recName');localFile('#ligFile','#ligName');
// Read saved coordinates only. No energy evaluation, placement, scoring or ranking.
function savedFrames(src){
 if(/^\s*_atom_site\./im.test(src)||!/^MODEL\b/m.test(src))return [src];
 const blocks=[];let lines=null;
 for(const line of src.split(/\r?\n/)){
  if(/^MODEL\b/.test(line)){
   if(lines||blocks.length>=20)bad('Check MODEL boundaries. This viewer supports up to 20 PDB or PDBQT poses.');
   lines=[]
  }else if(/^ENDMDL\b/.test(line)){
   if(!lines)bad('Unexpected ENDMDL in the pose file.');
   blocks.push(lines.join('\n'));lines=null
  }else if(lines)lines.push(line);
  else if(/^(?:ATOM  |HETATM)/.test(line))bad('Atom outside a MODEL block.')
 }
 if(lines||!blocks.length)bad('Each saved pose requires a complete MODEL and ENDMDL block.');
 return blocks
}
function coordText(s,name,small=false){
 if(/^\s*_atom_site\./im.test(s))return s;
 const qt=/\.pdbqt$/i.test(name)||/^(?:ROOT|TORSDOF|REMARK VINA RESULT)/m.test(s);
 let i=0;
 if(/^BEGIN_RES\b/m.test(s))bad('This format includes additional receptor coordinates. Open a complete complex instead.');
 return s.split(/\r?\n/).map(l=>{
  if(!/^(ATOM  |HETATM)/.test(l))return l;
  if(small){
   if(++i>2000)bad('Select a single small-molecule pose.');
   const atom=l.slice(12,16).trim(),res=l.slice(17,20).trim();
   if(atom==='CA'&&Object.hasOwn(residues,res))bad('A protein is present in the ligand file. Use the complete complex option.');
   const label=qt?String(i).padStart(4):l.slice(12,16);
   l='HETATM'+l.slice(6,12)+label+l.slice(16,17)+(res?l.slice(17,20):'LIG')+l.slice(20,22)+(l.slice(22,26).trim()?l.slice(22,26):'   1')+l.slice(26)
  }
  if(!qt)return l;
  const t=l.slice(77).trim().split(/\s/)[0].toUpperCase(),el=({A:'C',NA:'N',NS:'N',OA:'O',OS:'O',HD:'H',HS:'H',SA:'S'})[t]||t;
  if(!/^[A-Z]{1,2}$/.test(el))bad('Unrecognized PDBQT atom type. Use a PDB or mmCIF copy of the saved pose.');
  return l.slice(0,54).padEnd(76)+el.padStart(2)
 }).join('\n')
}
function readVinaResult(rec,lig,code,name,source){
 const all=savedFrames(lig?lig.src:rec.src);
 if(lig&&savedFrames(rec.src).length!==1)bad('The receptor file must contain one model.');
 if(!lig&&all.length>1)bad('Choose a single complete complex or use receptor and pose files.');
 const m=checkLocalSize(structure(coordText(rec.src,rec.name)));
 let frames;
 if(lig){
  const chainName='pose';
  frames=all.map(block=>{
   const p=structure(coordText(block,lig.name,true));
   if(p.protein.length||p.other.length!==1||p.altCount||p.water||p.atoms.length>2000)bad('Use one ligand residue per pose, with no receptor, water or alternate sites.');
   const g=p.other[0];
   if(m.other.some(r=>r.res===g.res))bad('The receptor already contains this ligand code. Use a complete complex to avoid duplicates.');
   if(m.chains.has(chainName)||m.other.some(r=>r.chain===chainName))bad('The chain ID “pose” is reserved for this display.');
   g.chain=chainName;g.k=JSON.stringify([chainName,g.seq,g.ic,g.res]);
   return g
  });
  const signature=g=>JSON.stringify([g.res,g.a.map(a=>[a.name,a.el])]);
  if(frames.some(g=>signature(g)!==signature(frames[0])))bad('The poses describe different atom sets. Open each result separately.');
  const g=frames[0];m.other.push(g);m.all.push(g);m.atoms.push(...g.a);m.groups.set(g.k,g)
 }else{
  frames=m.other.filter(g=>g.res===code.toUpperCase());
  if(frames.length!==1)bad('The residue code must match exactly one visible non-protein group in the complex.')
 }
 return {name:'AutoDock Vina',proteinName:name+' · Vina pose',file:rec.name+(lig?' + '+lig.name:''),source,role:'predicted',demo:'vina',model:m,vina:{frames,idx:0},poseGroup:frames[0],ligandLabel:name}
}
function focusPose(){
 if(base.poseGroup&&refVisible)pick(base.poseGroup,{owner:base},true)
}
$('#poseZoom').onclick=focusPose;
$('#poseNumber').onchange=e=>{
 const v=base.vina,i=+e.target.value;
 if(!v||!v.frames[i]||i===v.idx)return;
 const prev=base.poseGroup,next=v.frames[i];
 ref.other[ref.other.indexOf(prev)]=next;ref.all[ref.all.indexOf(prev)]=next;
 ref.atoms=ref.all.flatMap(g=>g.a);ref.groups.delete(prev.k);ref.groups.set(next.k,next);
 v.idx=i;base.poseGroup=next;refVisible=true;
 clearPick();updateList();sequence();pick(next,{owner:base});render.redraw()
};
$('#dockForm').onsubmit=async e=>{
 e.preventDefault();
 const btn=$('#dockForm .submit'),ticket=++changeTicket;btn.disabled=true;
 const pair=$('#poseType').value==='pair',label=$('#dockLabel').value.trim(),source=$('#dockSource').value.trim(),code=$('#complexCode').value.trim();
 try{
  if(!label||!source||!$('#dockCheck').checked||(!pair&&!code))bad('Add a ligand name, source and confirmation. For a complex, include the ligand code.');
  const [rec,lig]=await Promise.all([readLocal('#recFile'),pair?readLocal('#ligFile'):null]);
  if(ticket!==changeTicket||!$('#dockFiles').open)return;
  const x=readVinaResult(rec,lig,code,label,source);
  visitRecord(x);$('#dockFiles').close();focusPose()
 }catch(err){$('#dockError').textContent=err.message}
 finally{btn.disabled=false}
};
for(const id of ['#alphaFiles','#dockFiles'])$(id).addEventListener('close',()=>{changeTicket++;$(id+' form').reset()});
function viewerCommand(q){
 if(!inputSafe(q)||anim)return false;
 if(/\b(?:open|load|view|show|see|import)\b.*\bvina\b/i.test(q)){closeGuide();openDock();return true}
 if(/^(?:please )?(?:(?:replace|change|swap|switch|edit)\b.{0,72}\b(?:ligand|oxygen|o2|water|imidazole|with|to)\b|(?:view|show|load|use)\b.*\bligand\b)/i.test(q)){
  closeGuide();openLigands(q);return true
 }
 const h=activeLayer().histone;
 if(h&&/^(?:(?:please|show|load|view|switch|change|to|me|the|human|histone|variant|at|residue)\s+)*(?:c97s|s97c|h3\.[12])[.?! ]*$/i.test(q)){
  const target=/c97s|h3\.2/i.test(q)?'Q71DI3':'P68431';
  closeGuide();highlightPosition(ref.protein[96],false);
  if(h!==target)chooseLetter(target==='Q71DI3'?'S':'C');
  else highlightPosition(ref.protein[96],true);
  return true
 }
 return false
}
