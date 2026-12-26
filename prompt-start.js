// Private attachments are resolved inside this browser. Local text, file names,
// labels, coordinates and assistant turns never enter a remote guide history.
const promptStart=(()=>{
 const form=$('#intakeForm'),field=$('#question'),picker=$('#studyFile'),send=form.querySelector('.send');
 const normal=field.placeholder,foot=$('#privacyNote');
 let active=null,fillOnPick=false,oldFoot='';
 const clean=s=>String(s||'').trim().replace(/\s+/g,' ');
 const tests={
  empty:/\b(?:start|begin|create|open|make|new|set up)\b.{0,40}\b(?:empty|blank|results[ -]only|without (?:a |an |any )?(?:structure|file|coordinates?|model|prediction)|no (?:model|structure|file))\b|\b(?:empty|blank|results[ -]only) (?:workspace|study|project|viewer)\b/i,
  file:/\b(?:attach|upload|import|drop|choose|select|pick|browse for)(?:ing|ed)?\b.{0,55}\b(?:files?|pdb|mmcif|cif|models?|structures?|predictions?|coordinates?|results?|experiment|alphafold)\b|\b(?:from (?:my |this |a |the )?(?:device|computer|phone|laptop|file)|(?:own|my|local|our|private|saved|attached|existing|precomputed|downloaded|exported|uploaded|have (?:an?|the))\b.{0,45}\b(?:files?|pdb|mmcif|cif|prediction|structure|experiment|model|coordinates?|alphafold output)|(?:start|begin|open|load|show|use|view|add)\b.{0,20}\b(?:a |an |the )?(?:file|structure file|pdb file|mmcif file|coordinate file))\b|\S+\.(?:mmcif|cif|pdb|ent)\b/i,
  plain:/\b(?:unknown|unclassified|unlabeled|unsure|not sure|do(?:n['’]t| not) know|idk|either|skip|just (?:open|show|view)(?: it)?|without (?:an? )?label)\b/i,
  prediction:/\b(?:predictions?|predicted|computed|computational|simulated|theoretical|alphafold(?: ?[23])?|af[23]|esm[ -]?fold|swiss[- ]model|openmm|rosetta|bioemu|boltz)\b/i,
  measured:/\b(?:experiments?|experimental(?:ly)?|observed|measured|x[- ]?ray|crystallography|nmr|cryo[- ]?em)\b/i,
  proteinName:/\b(?:named|called|name(?: it| this| the study)?|call (?:this|it)|label (?:this|it)|title)\s*(?:is |[=:]\s*)?["“]?([^"”\n,;]{1,64}?)(?=\s+(?:at |in |source|with |using |pH\b)|["”\n,;.!?]|$)/i,
  software:/\b(?:alpha[- ]?fold(?: ?[23])?|af[23]|esm[- ]?fold|swiss[- ]model|openmm|rosetta|bioemu|boltz|propka|apbs|vcell)\b/i
 };
 function role(q){
  const pred=tests.prediction.test(q),exp=tests.measured.test(q);
  if(tests.plain.test(q))return 'base';
  if(pred&&!exp)return 'predicted';
  if(exp&&!pred)return 'observed';
  return ''
 }
 function clear(){
  if(!active)return;
  active=null;picker.value='';form.classList.remove('hasFile','dragFile');
  field.required=true;field.placeholder=normal;$('#attachment').hidden=true;
  $('#attachName').textContent=$('#attachState').textContent='';
  send.disabled=false;foot.textContent=oldFoot;oldFoot=''
 }
 function note(s){
  say('#intakeLog',s);
  $('#intakeLog').lastElementChild.querySelector('.talkLabel').textContent='On this device';
  form.scrollIntoView({block:'nearest'})
 }
 function makeLocal(fill=false){
  const saved=field.value,prior=fill?null:draft?.preferredStart;
  stopGuide();startIntake();if(!fill&&saved)field.value=saved;
  oldFoot=foot.textContent;foot.textContent='This file and its description stay on your device.';
  $('#intro').hidden=$('#discover').hidden=true;$('#restart').hidden=false;
  $('#intake').classList.add('ongoing');form.classList.add('hasFile');
  $('#attachment').hidden=false;$('#attachName').textContent='Attach your structure';
  $('#attachState').textContent='PDB or mmCIF · Up to 12 MB';
  field.placeholder='Describe your file, or just attach it…';
  active={fill:fill?base:null,parts:prior?.prompt?[prior.prompt]:[],role:prior?.kind==='prediction'?'predicted':prior?.kind==='experiment'?'observed':'',read:0};
  return active
 }
 function stash(s,q){
  if(q){say('#intakeLog',q,true);s.parts.push(q);s.parts=s.parts.slice(-5);s.role=role(q)||s.role}
  field.value='';field.style.height=''
 }
 function launch(s,info,m){
  const start=()=>{
   if(active!==s||s.fill&&base!==s.fill)return;
   const keep=!!s.fill;
   if(keep)info.proteinName=s.fill.proteinName||s.fill.name;
   stageMode(false);render??=initRenderer($('#canvas'));
   if(!keep){study=null;currentFocus='';readings=[]}
   cancelMotion();isDemo=false;states=null;ref=m;
   base={...info,model:m,fromEmpty:keep};refVisible=true;refOpen=true;ligandIdx=0;
   pickInfo=null;extra=[];draft={};pendingQuestion='';$('#intakeLog').replaceChildren();initReference()
  };
  if(s.fill||!base)start();
  else{
   // Cancellation leaves the file attached and the prior study intact.
   field.required=false;field.placeholder='Send again to open, or go back to your study…';
   s.resume=()=>launch(s,info,m);confirmReplace(start)
  }
 }
 function blank(q){
  const s=makeLocal();stash(s,q);
  const label=clean(q.match(tests.proteinName)?.[1]||q.match(/\b(?:for|about|on)\s+(.{1,64})[.!?]*$/i)?.[1]).replace(/[.!?]+$/,'')||'Untitled study';
  $('#attachment').hidden=true;
  launch(s,{proteinName:label,name:label,empty:true,role:'empty'},{chains:new Map(),other:[],protein:[],atoms:[]})
 }
 function metadata(text){
  const t=text.match(/(-?\d+(?:\.\d+)?)\s*(?:°|º|degrees?\s*)?c\b/i)?.[1],
   p=text.match(/\bpH\s*(?:of |[:=]\s*)?(\d+(?:\.\d+)?)/i)?.[1],
   medium=text.match(/\b(?:aqueous solution|buffer|solution|crystal|micelles?|cytosol|cell membrane|cytoplasm|water)\b/i)?.[0];
  const source=clean(text.match(/\b(?:source|citation|run id|version)\s*(?:is |[=:]\s*)?([^;,\n]{1,95})/i)?.[1]);
  const label=clean(text.match(tests.proteinName)?.[1]);
  const tool=clean(text.match(/\b(?:tool|software)\s*(?:is |[=:]\s*)([^;\n,]{1,55})/i)?.[1]||text.match(tests.software)?.[0]);
  const details=clean(text.match(/\bnotes?\s*[:=]\s*([^;\n]{1,120})/i)?.[1]);
  return {label,tool,source,notes:[t?t+' °C':'',p?'pH '+p:'',medium,details].filter(Boolean).join(' · ').slice(0,120)}
 }
 function finish(s,q=''){
  if(active!==s||!s.data)return;
  const {file,src,m}=s.data;
  const words=s.parts.join('; ');
  if(!s.role){
   if(s.asked&&/^(?:ok|open|go ahead|continue|no idea|show me|just load it|skip)[.?! ]*$/i.test(q))s.role='base';
   else{
    s.asked=true;field.placeholder='Prediction, experiment or unknown…';
    note('Was this structure predicted or measured? “Unknown” works too.');return
   }
  }
  const {tool,source,notes,label}=metadata(words);
  const info={file,name:tool||file,role:s.role,source,notes,proteinName:label,empty:false,plddt:false};
  if(s.role==='predicted'){
   const profile=toolProfile(tool);
   if(profile.proxy||profile.noShape){
    s.parts=[];s.role='';return note('That tool reports a quantity, not a structure. Which program produced this file? You can say “unknown”.')
   }
   if(/\bplddt\b/i.test(words)&&!/\b(?:skip|ignore|no|without|do not|don['’]t)\b.{0,18}\bplddt\b/i.test(words)){
    if(!m.protein.length||m.protein.some(g=>!Number.isFinite(g.ca.b)||g.ca.b<0||g.ca.b>100)){
     if(!s.invalidScore){note('The file lacks valid scores for some positions. I’ll open it with confidence marked unknown.');s.invalidScore=true}
    }else if(!s.confirmScore){
     s.confirmScore=true;field.placeholder='Yes or no…';
     return note('Is this an unmodified prediction with pLDDT in the Cα B-factor column? Say “yes” to use those scores or “no” to leave confidence unknown.')
    }else info.plddt=/^(?:yes|y|yep|correct|confirmed)(?:[ .!,]|$)/i.test(q)
   }
  }
  info.sourceSettings=localSettings(src,notes,s.role);
  launch(s,info,m)
 }
 function pick(fill=false){fillOnPick=fill;picker.value='';picker.click()}
 async function attach(files,fill=false){
  if(!files?.length)return;
  const file=files[0],s=active||makeLocal(fill);
  const id=++s.read;
  s.data=null;s.resume=null;s.confirmScore=false;s.invalidScore=false;
  send.disabled=true;field.required=false;
  $('#attachName').textContent=file.name;
  $('#attachState').textContent='Reading on this device…';
  try{
   if(files.length!==1)bad('Choose one structure at a time.');
   if(!/\.(?:pdb|ent|mmcif|cif)$/i.test(file.name))bad('Choose a PDB or mmCIF file.');
   const data=await readStructureFile(file);
   if(active!==s||id!==s.read)return;
   if(!data.m.protein.length)bad('No protein Cα positions found. Choose another file.');
   s.data=data;send.disabled=false;
   $('#attachState').textContent=data.m.protein.length+' Cα positions · On this device';
   field.placeholder='Prediction, experiment or unknown…';
   if(s.requested&&!field.value.trim())finish(s);
   else{field.focus();form.scrollIntoView({block:'nearest'})}
  }catch(err){
   if(active!==s||id!==s.read)return;
   send.disabled=false;field.required=true;
   $('#attachState').textContent=err.message;
   field.placeholder='Attach a different PDB or mmCIF…'
  }
 }
 function handle(q){
  if(!active){
   if(!q||!inputSafe(q)||/\b(?:vina|pdbqt|autodock|pose file)\b/i.test(q))return false;
   if(tests.empty.test(q)&&!/\b(?:why|how|what|can this|does)\b/i.test(q)){blank(q);return true}
   if(!tests.file.test(q)||/^(?:how|what|why|where|does|is it possible)\b/i.test(q))return false;
   const s=makeLocal();stash(s,q);s.requested=true;
   note('Attach the PDB or mmCIF with the paperclip. I’ll open it here.');return true
  }
  const s=active;
  if(send.disabled)return true;
  if(/^(?:start over|cancel|restart|never mind|nevermind)[.!? ]*$/i.test(q)){startIntake();return true}
  if(!inputSafe(q)){note('Keep this to a benign reference structure. Please don’t paste sequences.');return true}
  if(s.resume&&!q){s.resume();return true}
  if(s.resume&&!s.data){note('Send the empty prompt to confirm, or start over.');return true}
  s.resume=null;stash(s,q);
  if(!s.data){s.requested=true;note('Use the paperclip to choose one PDB or mmCIF.');return true}
  finish(s,q);return true
 }
 picker.onchange=()=>{const files=Array.from(picker.files||[]),fill=fillOnPick;fillOnPick=false;picker.value='';attach(files,fill)};
 $('#attach').onclick=()=>pick(!!active?.fill);
 $('#detach').onclick=()=>{startIntake();field.focus()};
 $('#attachName').parentElement.onclick=()=>pick(!!active?.fill);
 for(const ev of ['dragenter','dragover','dragleave','drop'])form.addEventListener(ev,e=>{
  if(!Array.from(e.dataTransfer?.types||[]).includes('Files'))return;
  e.preventDefault();form.classList.toggle('dragFile',ev==='dragenter'||ev==='dragover');
  if(ev==='drop')attach(Array.from(e.dataTransfer.files),!!active?.fill)
 });
 return {handle,clear,pick}
})();

// Preserve a person's requested starting point through a short clarification.
// This only selects existing, identified public files. Never synthesize coordinates.
function isStartOnly(s){
 const rest=s.toLowerCase().replace(/\b(?:i|can|could|let|you|me|would|we|like|love|want|to|us|please|how|about|start|starting|begin|open|show|try|use|pull|load|off|from|look|up|for|an?|the|new|my|with|first|one|public|existing|structure|protein|complex|model|prediction|experiment|experimental|measured|predicted|alphafold|db|study|workspace|structure|form|result|something|a|s|d)\b/g,'').replace(/[^a-z0-9]/g,'');
 return !rest
}
function publicStart(q,answer){
 if(!inputSafe(q)||/\b(?:why|how does|why is|which is|what is|versus|compare|difference|instead of|accuracy|confidence|limits?|can it|generate|design|sequence|dock|risk|unsafe|refold|create a new prediction|change)\b/i.test(q))return;
 const prediction=/\b(?:alphafold|predicted|prediction)\b/i.test(q);
 const measured=/\b(?:experimental|experiment|observed|measured)\b/i.test(q);
 const explicit=/\b(?:start|begin|kick off|let['’]?s use|let['’]?s see|pull up|open|load|use|show|find|get)\b/i.test(q);
 const inferred=answer?.startWith;
 if(prediction&&measured||!inferred&&!prediction&&!measured)return;
 if(!explicit&&!isStartOnly(q)&&!inferred)return;
 const kind=prediction?'prediction':measured?'experiment':inferred;
 let subject=q.trim().replace(/^(?:please[, ]+|can (?:i|we|you) |could (?:i|we|you) |i(?:['’]d| would) (?:like|love) (?:to )?|i (?:want|need|wanna) (?:to )?|let['’]?s |let me |start |begin |off |kick off |a new study |a study |a workspace |open |load |use |see |get |show |find |me |with |from |using |the |an? |existing |public |alphaFold(?: db)? |predicted |measured |observed |experimental |structure |prediction |experiment |model |of |for |on )+/i,'').replace(/[?.! ]+$/g,'');
 if(isStartOnly(subject))subject='';
 return {kind,subject}
}
