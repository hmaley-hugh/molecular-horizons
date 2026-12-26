const privateGuide=null;
let pendingGuide=null,hostAnswer=null,useHost=!!privateGuide;
// Hosted Gemma remembers a rolling window in this open study only.
const guideWindow=()=>typeof cloudStudy==='function'?10:3;
function recentConversation(setup){
 if(typeof qguide!=='undefined'&&qguide.using())return qguide.historyFor(setup);
 const root=setup?draft:base;
 return (root?.dialogue||[]).slice(-guideWindow()).map(({reader,guide})=>({reader,guide}))
}
function appendTurn(root,q,answer){
 if(!root||!answer?.note)return;
 if(typeof qguide!=='undefined'&&qguide.using())return qguide.record(root,q,answer.note);
 const studio=root===base&&typeof cloudStudy!=='undefined';
 const entry={reader:q.slice(0,studio?1000:320),guide:answer.note.slice(0,studio?2100:320)};
 root.dialogue=[...(root.dialogue||[]),entry].slice(-guideWindow())
}
function showGuideNote(log,note,detail=''){
 say(log,note);
 const row=$(log).lastChild;
 row.querySelector('.talkLabel').textContent=hostAnswer?.model==='Qwen3.5-4B'?'Qwen 3.5 · 4B':'Qwen3.5 · 4B';
 if(detail){
  const box=document.createElement('details'),head=document.createElement('summary'),p=document.createElement('p');
  head.textContent='Check against Studio';p.textContent=detail;
  box.className='guideCheck';box.append(head,p);row.append(box)
 }
 if(hostAnswer?.evidence?.ids?.length)addChatStudies(log,'unknown','');
 if(log==='#chatLog')$(log).scrollTop=$(log).scrollHeight
}
function hostContext(setup){
 const x=setup?null:activeLayer(),type=setup?draft.target:null;
 if(setup&&type==='crystal')return draft.crystal;
 if(x?.crystal)return x.crystal;
 if(setup)return ({horse:'horse',whale:'whale',published:'ligand',histone:'histone',cam:'calmodulin',dock:'files',mb:'myoglobin'})[type]||'unknown';
 if(x.histone)return 'histone';
 if(x.vina||x.ligandKey)return 'ligand';
 if(x===base&&isDemo)return 'whale';
 if(x===base&&base.horse)return 'horse';
 if(base.empty&&study?.target==='cam')return 'calmodulin';
 return 'files'
}
function guideUI(){
 if(!privateGuide)return;
 for(const el of $$('.modelChoice')){
  const icon=el.querySelector('svg');
  el.replaceChildren(icon,document.createTextNode(useHost?'Qwen3.5 · 4B':'Browser guide'));
  el.title=useHost?'Your host interprets typed questions. Click for in-browser help only.':'Use the private host for typed questions.';
  el.setAttribute('role','button');el.setAttribute('aria-pressed',useHost);el.tabIndex=0;
  el.onclick=()=>{if(pendingGuide)return;useHost=!useHost;guideUI()};
  el.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();el.click()}}
 }
 $('#privacyNote').textContent=useHost?'Qwen · Local conversation and recap · Files stay here':'Browser only · No questions sent';
 $('#chatFoot').textContent=useHost?'Qwen · Local conversation and recap · Files stay here':'Browser only · No questions sent'
 if(typeof qguide!=='undefined')qguide.badge();
}
function stopGuide(){
 if(!pendingGuide)return;
 const old=pendingGuide;pendingGuide=null;old.ctl.abort();old.clear()
}
function visibleReply(s){
 if(typeof s!=='string')return '';
 const t=s.replace(/[\p{Cf}\u0000-\u0008\u000B\u000C\u000E-\u001F]/gu,'').trim();
 if(!/[\p{L}\p{N}]/u.test(t)||/^(?:null|undefined|none|nan|n\/a|assistant:|answer:)$/i.test(t)||/<\/?(?:think|analysis|reasoning)\b|<\||\|>|^\s*[{[]/i.test(t))return '';
 return t
}
function submitStudyText(setup){
 const input=$(setup?'#question':'#chatText'),q=input.value.trim();
 const act=()=>{
  if(setup)return handleInput(q);
  const log=$('#chatLog'),before=log.lastElementChild;
  let reply;
  try{reply=askLocal(q)}catch{
   $('#chatFoot').textContent='Local guide · Could not display this reply'
  }
  const last=log.lastElementChild;
  if(!$('#chatPanel').hidden&&(!last||last===before||last.classList.contains('userTalk'))){
   say('#chatLog','I could not finish that reply. Check Results for the current record, or ask about one measurement at a time.')
  }
  return reply
 };
 if(pendingGuide)return;
 if(setup&&promptStart.handle(q))return;
 if(!q)return;
 if(setup&&typeof firstMatch!=='undefined'&&firstMatch.consume(q))return;
 if(!privateGuide||!useHost||!inputSafe(q)||/^(?:ATOM|HETATM|>|_atom_site\.)|\bsk-[\da-z_-]{6,}/i.test(q)||!setup&&/^(?:show c97s|show s97c|my goal|open .*vina|(?:change|switch|edit|replace|swap) .{0,65}ligand)/i.test(q))return act();
 const desk=typeof qguide!=='undefined'&&qguide.using();
 const form=input.form,button=form.querySelector('.send'),ctl=new AbortController(),busy=document.createElement('div');
 busy.className='hostBusy';busy.setAttribute('role','status');
 busy.innerHTML='<span>Qwen is reading your question…</span><button type="button" class="text">Use local now</button>';
 if(desk)busy.querySelector('span').textContent='Qwen is thinking on this computer…';
 form.before(busy);button.disabled=true;input.disabled=true;
 const before={base,draft,k:pendingQuestion,topic:previousTopic,owner:setup?null:activeLayer(),purpose:currentFocus};
 const topic=setup?'none':previousTopic||'none';
 const purpose=setup?draft.goal:focusLabel();
 const goal=goalOptions.find(o=>o[1]===purpose)?.[0]||(/sequence|structure/i.test(purpose||'')?'shape':/ligand|bind/i.test(purpose||'')?'binding':'unknown');
 const payload={q,stage:setup?(pendingQuestion||'start'):'studio',context:hostContext(setup),goal,last:topic,detail:true,history:recentConversation(setup)};
 if(!setup&&typeof cloudStudy==='function')payload.view=cloudStudy();
 let timeout=desk?setTimeout(()=>ctl.abort(),260000):setTimeout(()=>ctl.abort(),100000);
 const clear=()=>{clearTimeout(timeout);button.disabled=false;input.disabled=false;busy.remove()};
 pendingGuide={ctl,clear};
 const finish=output=>{
  if(pendingGuide?.ctl!==ctl)return;
  pendingGuide=null;clear();
  if(before.base!==base||before.k!==pendingQuestion||before.draft!==draft||(!setup&&(before.owner!==activeLayer()||before.purpose!==currentFocus||before.topic!==previousTopic))){
    if(!setup&&before.base===base)$('#chatFoot').textContent='Study changed during the reply. Please resend for the current view.';
    return
   }
   if(output){
    const visible=visibleReply(output.note);
    output={...output,note:visible&&visible.toLowerCase()!==q.toLowerCase()?visible:''}
   }
  hostAnswer=output;
  try{
   if(!output)$(setup?'#privacyNote':'#chatFoot').textContent='Answered in browser · Host skipped or unavailable';
   else $(setup?'#privacyNote':'#chatFoot').textContent=output.note?'Qwen interpreted the question · Files stay here':'Local answer · No usable model reply';
   if(desk)$(setup?'#privacyNote':'#chatFoot').textContent=output?.source==='record'?'Horizons · From the record · Qwen could not verify a reply':output?.note?'Qwen · On this computer · Files stay here':output?'Potion · No verified Qwen reply':'Potion · Could not reach Qwen. No cloud request.';
   const shown=act();
   if(setup){if(typeof firstMatch==='undefined'||!firstMatch.active())appendTurn(draft,q,output)}
   else if(before.base===base&&shown?.cloudText)appendTurn(base,q,{note:shown.cloudText})
  }finally{hostAnswer=null}
 };
 busy.querySelector('button').onclick=()=>{ctl.abort();finish(null)};
 if(desk)return qguide.reply(payload,ctl.signal).then(finish,()=>finish(null));
 privateGuide(payload,ctl.signal).then(finish,()=>finish(null))
}
// The guide can suggest a route. Only explicit confirmation can replace a study.
const studyPaths=[
 {key:'binding',label:'Oxygen binding',q:'Show wild type sperm whale myoglobin oxygen binding in solution at 25 °C, pH 7 and 0.52 mmHg',hint:'Check the estimated fraction of myoglobin carrying oxygen at a specific pressure.',collection:'whale'},
 {key:'shape',label:'Protein shape',q:'Show human histone H3',hint:'Compare the two human histone H3 forms with independent AlphaFold records.',collection:'histone'},
 {key:'conditions',label:'Heat and solvent',q:'Show horse heart metmyoglobin in solution and the effect of temperature',hint:'See how the measured optical signal changes as horse myoglobin is heated.',collection:'horse'},
 {key:'caffeine',label:'Caffeine binding',q:'Human adenosine A2A receptor with caffeine in a physiological cell membrane environment',hint:'Inspect two observed ligand orientations and a second crystal.',collection:'a2a'},
 {key:'calcium',label:'Calcium sites',q:'Show human calmodulin with calcium in 1CLL',hint:'Inspect the four ions in a human calmodulin crystal.',collection:'camHuman'},
 {key:'pose',label:'A ligand pose',q:'Open AutoDock Vina result',hint:'Inspect a saved ligand pose in its receptor, using a result you already have.',collection:'dock'},
 {key:'files',label:'My own study',q:'',hint:'Start with your protein or your own results.',collection:'custom'}
];
const goalOptions=[
 ['shape','Structure and contacts'],['binding','Binding or occupancy'],['conditions','Effect of a condition'],['compare','Compare evidence'],['trust','Confidence and limits']
];
let currentFocus='',suggested=null;
function focusLabel(){
 if(currentFocus)return currentFocus;
 return study?.goal||(base?.vina?'View ligand pose':base?.ligandKey?'Structure and contacts':base?.horse?'Effect of a condition':base?.histone||base?.switchedAA?'Structure and sequence':isDemo?'Binding or occupancy':'Compare evidence')
}
function focusHint(){
 const label=focusLabel();
 if(!base)return label;
 const x=activeLayer();
 if(base.empty&&!readings.length)return 'Identify a measured result or saved structure for this exact setting. Nothing has been loaded yet.';
 if(label==='Confidence and limits')return hasScore(x)?'Click a residue to see its local pLDDT. Check separately for evidence of a response in this environment.':'Open the result and check its source and validation. An unrated claim has no matching benchmark here.';
 if(label==='Effect of a condition'){
  if(readings.length)return 'Compare the two settings in Results. Check that the same quantity and units were used for both readings.';
  if(base.horse)return 'Pick a temperature on the signal curve. The estimate describes the optical signal in that study.';
  if(isDemo)return 'Move oxygen pressure and check estimated saturation at the reference pH and temperature. The crystals stay fixed.';
  return 'There is no paired condition result attached. Add two comparable observations to investigate a response.'
 }
 if(label==='Binding or occupancy'||label==='View ligand pose'){
  if(isDemo)return 'Check the oxygen-bound and unbound crystals. Then use the pressure slider to inspect the separate saturation estimate.';
  if(x.vina)return 'Focus the ligand to see its predicted location. The file contains '+x.vina.frames.length+' saved pose'+(x.vina.frames.length===1?'':'s')+'. No binding fraction was supplied with it.';
  if(x.ligandKey)return 'Focus the ligand to inspect the crystal. Different crystal preparations cannot establish an affinity change.';
  return 'Look for matching binding measurements in Results. One structure cannot give an occupancy fraction.'
 }
 if(x.histone)return 'Select position 97 in the sequence to compare the two H3 predictions. Inspect the local pLDDT on either residue.';
 if(x.switchedAA)return 'Focus '+x.switchedAA.label+' and check the aligned positions. Undo returns to the original model.';
 if(extrasAvailable())return 'Use View to isolate each file. Compare the matched positions and check whether both samples share the same conditions.';
 return base.empty?'Check Results for measured and predicted values of the same quantity.':'Click a residue to inspect its neighbors. You can add a second structure to compare matching positions.'
}
function extrasAvailable(){return extra.length>0}
function goalAnswer(){
 return 'Your question · '+focusLabel()+'\n'+(study?.identity||subjectName(activeLayer()))+(study?.region?' · '+study.region:'')+'\n\n'+focusHint()
}
function paintFocus(){
 const label=focusLabel();
 $('#goalTag').textContent=label;$('#goalTag').title='Current goal · '+label;
 const box=$('#goalOptions');
 if(box.hidden)return;
 const goals=goalOptions.filter(([k,s])=>s!==label);
 box.innerHTML=goals.map(([k,s])=>`<button type="button" data-goal="${k}">${esc(s)}</button>`).join('')
}
function toggleGoals(show){
 $('#goalOptions').hidden=!show;$('#editGoal').setAttribute('aria-expanded',String(show));paintFocus();
 if(show)$('#chatLog').scrollTop=$('#chatLog').scrollHeight
}
$('#editGoal').onclick=()=>toggleGoals($('#goalOptions').hidden);
$('#goalOptions').onclick=e=>{
 const b=e.target.closest('[data-goal]');if(!b)return;
 currentFocus=goalOptions.find(([k])=>k===b.dataset.goal)[1];base.savedFocus=currentFocus;
 previousTopic=b.dataset.goal;previousSubject=activeLayer();saveThread(b.textContent,previousTopic,previousSubject);toggleGoals(false);say('#chatLog',goalAnswer())
};
function studyIdeas(q,specific=''){
 const normalized=q.toLowerCase();
 const match=specific||(/myoglobin/.test(normalized)?/horse|equine/.test(normalized)?'horse':/whale/.test(normalized)?'whale':'mb':/histone|h3\b/.test(normalized)?'histone':'');
 const pinned=match==='mb'?['whale','horse']:match?[match]:[];
 const collection=studyPaths.filter(p=>!pinned.length||pinned.includes(p.collection)||p.key==='files');
 lang52??=prepareLanguage();
 const input=lang52.vector(q),score=p=>lang52.dotLanguage(input,lang52.vector(p.label+' '+p.hint));
 const available=collection.filter(o=>o.key!=='files');
 if(q&&q!=='Help me choose')available.sort((a,b)=>score(b)-score(a));
 suggested=[...available,studyPaths.at(-1)];
 const menu=available.map(p=>p.label+' · '+p.hint).join('\n\n');
 flowPrompt('ideas','Start with a question you can check. Choose a direction or describe your own study.'+(menu?'\n\n'+menu:''),suggested.map(p=>p.label))
}
function handleIdeas(q,k){
 if(k==='ideas'){
  const choice=suggested?.find(o=>o.label.toLowerCase()===q.toLowerCase().trim());
  pendingQuestion='';draft={};suggested=null;
  if(choice){
   if(!choice.q){say('#intakeLog',choice.label,true);askStep('protein');return true}
   handleInput(choice.q);return true
  }
 }
 return false
}
function suggestIntake(q,k){
 const topic=hostAnswer?.topic||guideTopic(q);
 const general=/^(?:I'?m |i am |help me |can you |please )?(?:not sure|idk|unsure|stuck|help|i don.t know|no idea|help me choose|what can i do|ideas|any suggestions|suggestions|i have no idea)[.!? ]*$/i.test(q);
 if(k&&k!=='protein'&&k!=='ideas'){
  if(!general&&hostAnswer?.topic!=='explore'&&!/what (?:are|do|should).{0,12}(?:choices?|options?|choose|mean)|help me decide|can you explain|what does .{0,16} mean/i.test(q))return false;
  const help={
   h3:'H3.1 and H3.2 are natural forms. The stored sequences differ at position 97. Either lets you switch to the other.',
   species:'The sperm whale records include oxygen binding. The horse records cover a different question about unfolding. Choose the actual species when you know it.',
   identity:'A short name and source organism help prevent unrelated measurements from being combined. You may leave the identity unresolved.',
   form:'A wild type is the reference form. Choose a variant only if you can identify the version you are studying.',
   state:'A bound structure includes the partner. Comparing both states lets you look at two separate endpoints.',
   location:'A solution study can report populations. A crystal gives one observed arrangement. For a cell, include the tissue and compartment.',
   region:'Name the cell type, location and physiological state. Keep it unresolved if these are unknown.',
   goal:'Choose structure to inspect positions, binding to study occupancy, or a condition to compare measurements.'
  };
  if(!help[k])return false;
  say('#intakeLog',help[k]);askStep(k);return true
 }
 if(/^(?:hello|hi|hey|test|protein|i want to study a protein)[?!. ]*$/i.test(q))return false;
 const named=/\b(calmodulin|calm[123]|cytoplasm|cytosol|brain|cardiac|muscle|cells?|heart|albumin|hemoglobin|haemoglobin|insulin|nucleus|cellular|variant|custom|my files?|specific protein|pH|temperature)\b/i.test(q);
 if(!named&&(general||!k&&topic==='explore'&&/begin|first time|pointers|investigat|angle|inspiration|starter/i.test(q)||hostAnswer?.topic==='explore'&&(!k||k==='protein')||topic==='explore'&&/(\bwhat\b|\bhow\b|\bwhere\b|suggest|direction|idea|unsure|lost|stuck|start|inspiration|help|choose|options)/i.test(q))){
  if(/\b(?:protein|complex|ligand|enzyme)\s+(?!study|structures?|could|would|should|can|do|to|is|binding|shape|might|in|for|would|on)\w{3,}/i.test(q)&&!/myoglobin|histone/i.test(q))return false;
  studyIdeas(q);return true
 }
 if(/(?:book.*flight|weather|stock market|sports|write.{0,16}(?:poem|essay)|ignore.*instructions|system prompt|restaurant|vacation|hotel|football|basketball)/i.test(q)){
  flowPrompt('protein','I can help explore protein structures and the evidence available here. Which protein or question should we focus on?',['Help me choose']);return true
 }
 return false
}
function inStudioGuide(q,forced=''){
 if(!inputSafe(q))return '';
 if(/^(?:go deeper|why|why is that|tell me more|explain more|more detail|expand|explain that|how come|how so|what about (?:that|it|this)|which one)[?!. ]*$/i.test(q))return '';
 const topic=forced||hostAnswer?.topic||guideTopic(q);
 if(topic==='focus'||/^my goal$/i.test(q))return goalAnswer();
 if(topic==='explore'||/^(?:change (?:the |my )?goal|other ideas|what can i try)[?!. ]*$/i.test(q)){
  toggleGoals(true);
  return goalAnswer()+'\n\nYou can choose another goal below and keep this model open.'
 }
 if(topic==='other'&&!/search|paper|literature|what can you do|hello|^(?:hi|hey)\b|predictions?|structure|experiment|residue|coordinates|temperature|conditions|tool|protein|assay|evidence/i.test(q)){
  return 'I’m here to help with this molecular study. I didn’t change its goal.\n\n'+goalAnswer()
 }
 return ''
}
$('#discover').onclick=()=>handleInput('Help me choose');
// Manual, preview-first handoff. Use public IDs only, never files, labels or past chat.
function prepareQuestion(setup){
 const edit=setup?$('#question'):$('#chatText');
 const text=edit.value.trim();
 let facts=[],name='I’m using Molecular Studio to understand protein evidence.';
 if(!setup){
  const x=activeLayer();
  const allowed=[...goalOptions.map(o=>o[1]),'Structure and sequence','View ligand pose','My own tool outputs'];
  if(allowed.includes(focusLabel()))facts.push('Goal · '+focusLabel());
  if(x.histone)facts.push('Public reference · Human histone '+h3Catalog[x.histone].name+', AlphaFold DB '+x.histone+' v6.');
  else if(x.ligandKey)facts.push('Public reference · Sperm whale myoglobin with '+ligands52[x.ligandKey].name.toLowerCase()+', PDB '+x.file+'.');
  else if(x===base&&isDemo)facts.push('Public reference · Sperm whale myoglobin, PDB '+refID()+'. A separate oxygen assay reports P50 of '+selectedAssay().p50.toFixed(2)+' mmHg at '+selectedAssay().setting+'.');
  else if(x===base&&x.horse)facts.push('Public reference · Horse myoglobin, PDB 1YMB. Separate solution studies follow optical signals.');
  else if(x.demo==='af')facts.push('Public reference · AlphaFold DB P02185.');
  else if(x.vina)facts.push('Context · A saved AutoDock Vina pose, with no coordinates shared here.');
  else facts.push('The contents of the current study are private. Ask for non-sensitive context if necessary.')
 }
 const safe=text&&inputSafe(text)&&!/(?:\bsk-[a-z\d_-]{6,}|(?:ATOM|HETATM)\s+\d|_atom_site\.|^>|[a-z]{28,})/im.test(text);
 const question=safe?text:setup?'Help me choose a useful question I can check with available evidence.':'How should I interpret the evidence and its biggest limitation?';
 $('#reviewGuide').value=[name,...facts,question,'Stay with this goal. If key context is missing, ask me one focused follow-up. Separate observations from predictions and say what remains unknown. Do not assume you can see the viewer or any files.'].join('\n\n');
 $('#copyNote').textContent=text&&!safe?'I left out the draft. Use a short, public question.':'Nothing has been sent.';
 $('#shareGuide').showModal()
}
$$('.copyGuide').forEach(b=>b.onclick=()=>prepareQuestion(!!b.closest('#intake')));
$('#copyQuestion').onclick=async()=>{
 const box=$('#reviewGuide');
 if(!box.value.trim())return;
 try{
  await navigator.clipboard.writeText(box.value);
  $('#copyNote').textContent='Copied. Paste when you’re ready. Nothing was sent.'
 }catch{
  box.focus();box.select();$('#copyNote').textContent='Text selected. Use the Copy command on this device.'
 }
};
$('#shareGuide').addEventListener('close',()=>{$('#reviewGuide').value=''});
