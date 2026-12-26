let previousTopic=null,previousSubject=null;
function subjectName(x){
 if(x===base&&isDemo)return 'Sperm whale myoglobin · '+refID();
 if(x===base&&base.horse)return 'Horse myoglobin · 1YMB';
 return x.name
}
function refreshGuide(reset=false){
 if(!base)return;
 if(typeof qguide!=='undefined')qguide.sync();
 const x=activeLayer();
 paintFocus();
 const context=study?(study.region||study.location):'';
 $('#chatContext').textContent=base.empty?(context?context+' · ':'')+'No structure loaded':subjectName(x)+(context?' · '+context:'');
 if(reset){
  currentFocus=base.savedFocus||'';toggleGoals(false);
  resetThread();
  $('#chatLog').replaceChildren();
  const who=study?[study.identity,study.form,study.state,study.region||study.location].filter(Boolean).join(' · '):subjectName(x);
  say('#chatLog','Study · '+who+'\n\n'+(base.empty?'There’s no structure loaded for this question. You can add evidence from your own work.':'I can explain the selected structure and compare the evidence here.')+' I can explain the reviewed sources in Studio and flag gaps in the evidence.')
 }
}
function closeGuide(){
 stopGuide();
 $('#chatPanel').hidden=true;$('#askStudio').setAttribute('aria-expanded','false')
}
$('#askStudio').onclick=()=>{
 if(!$('#chatPanel').hidden)return closeGuide();
 refreshGuide();$('#chatPanel').hidden=false;$('#askStudio').setAttribute('aria-expanded','true');
 $('#chatLog').scrollTop=$('#chatLog').scrollHeight;
 $('#chatText').focus({preventScroll:true})
};
$('#hideChat').onclick=closeGuide;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))closeGuide()});
function evidenceSummary(x){
 let t=[];
 if(isDemo)t.push(`1A6N and 1A6M are unbound and bound X-ray structures. 1MOB is a different variant. AlphaFold DB supplied AF-P02185-F1 v6. A separate solution assay measured the half-saturation pressure.`);
 else if(base.horse)t.push('1YMB is the horse crystal. Parray et al. report heating data. Nasreen et al. report chemical unfolding. Both curves here are reconstructed from published fit parameters.');
 if(base.vina)t.push('Saved AutoDock Vina pose '+(base.vina.idx+1)+' of '+base.vina.frames.length+' for '+base.ligandLabel+' · '+base.source+'. File · '+base.file+'. No occupancy measurement is attached.');
 if(base.ligandKey)t.push(base.file+' · X-ray · '+base.ligandLabel+' at the heme iron. Preparations differ between states.');
 if(base.histone)t.push(base.proteinName+' · AlphaFold DB v6 · '+base.histone+' · 136 Cα positions, verified against the UniProt sequence. The file represents an isolated chain.');
 if(base.variantReference)t.push('1MOB is the observed double variant. It has no matched response series here.');
 for(const l of layers().filter(z=>!z.demo&&!z.empty&&!z.horse&&!(z===base&&isDemo)))t.push(`${l.name} · ${kindOf(l)||'Unclassified'} · ${l.source||'No supplied source'}. ${l.notes||'Conditions unknown.'}`);
 for(const r of readings)t.push(`${r.tool} · ${r.kind.toLowerCase()} ${r.category.toLowerCase()} · ${r.source}. ${summaryText(r)}`);
 return t.length?t.join('\n\n'):'No structures or paired measurements are loaded. That says nothing about what may exist in the literature.'
}
function ratingWords(x){
 const b=x.validation;
 if(!b)return 'Unrated. No comparable independent test counts were supplied for this output.';
 const stats=rateStats(b);
 return `${stats.pct} met the criterion in the supplied benchmark (${b.success}/${b.total}). The 95% Wilson interval runs from ${stats.lo} to ${stats.hi}.\n${b.criterion} · ${b.scope} · ${b.study}.\nThat benchmark does not give the chance this individual result is correct.`
}
function answerStudy(q){
 if(!inputSafe(q))return 'I can explain existing evidence on benign proteins. I can’t help with sequence design, harmful targets or experimental procedures.';
 const t=q.toLowerCase();
 if(base.vina&&activeLayer()===base&&/\b(?:vina|poses?|ligand|dock(?:ing)?|bind(?:ing)?)\b/.test(t)&&!/source|evidence|data/.test(t))return 'Pose '+(base.vina.idx+1)+' places '+base.ligandLabel+' in the position shown in your saved AutoDock Vina result. Select Focus ligand to inspect it. The file does not establish affinity or occupancy. Pose reliability is unrated.';
 if(base.histone&&/\b(?:sequence|residue 9[67]|isoform|h3\.[12]|c97s|s97c)\b/.test(t))return 'Two natural H3 forms are available. Their reference sequences differ at model position 97, position 96 after initiator removal. H3.1 has cysteine and H3.2 has serine. Select the highlighted position to switch. These are separate AlphaFold DB predictions.';
 const deeper=/^(go deeper|why|why is that|tell me more|explain more|more detail|expand|explain that|how come)[?!. ]*$/i.test(t);
 if(/^(?:hi|hey|hello|help|hello there|what can you do)[!.? ]*$/.test(t))return 'I can check what evidence is loaded, explain a confidence label or interpret a paired change. Click a residue and ask what you’re looking at.';
 if(/\b(?:search|find)\b.*\b(?:paper|papers|web|literature|database|publication|article|study|studies)\b/.test(t))return 'I can’t search outside this offline session. These are the sources I can see.\n\n'+evidenceSummary(activeLayer());
 const topic=deeper?(previousTopic||'limits'):(hostAnswer?.topic||guideTopic(q));
 const nameMatch=s=>s?.length>2&&t.includes(s.toLowerCase());
 const matched=layers().filter(l=>nameMatch(l.name)||nameMatch(l.file)||l.demo==='af'&&t.includes('alphafold'));
 let x=matched.find(l=>l===activeLayer())||matched[0]||activeLayer();
 if(deeper&&previousSubject&&layers().includes(previousSubject))x=previousSubject;
 const n=subjectName(x),u=toolProfile(t),targeted=readings.filter(r=>nameMatch(r.tool)||nameMatch(r.metric));
 const related=targeted.length?targeted:readings.filter(r=>r.right===x||r.left===x);
 const rs=related.length?related:readings;
 const byResult=fn=>rs.map(r=>r.tool+' · '+fmtSetting(r)+'\n'+fn(r)).join('\n\n');
 const pronoun=/^(what about (that|it|this)|which one|how so)[?.! ]*$/i.test(t);
 if(topic==='other'&&!pronoun)return 'I can explain existing measurements, tool limitations and scores. I don’t have enough context for that question. Try naming a result, selecting a residue or asking “What data is missing?”';
 const intent=pronoun?(previousTopic||'limits'):topic;
 previousTopic=intent;previousSubject=x;
 const why=deeper||/(in depth|in detail|why does|explain why|go deeper)/i.test(q);
 let answer='';
 if(intent==='evidence'){
  answer=evidenceSummary(x)
 }else if(intent==='trust'){
  const scores=[];
  if(!base.empty&&kindOf(x)==='Predicted')scores.push(`${n} · ${x.vina?'pose':'shape'}\n${ratingWords(x)}`);
  if(!base.empty&&kindOf(x)==='Measured'||(x===base&&(isDemo||base.horse)))scores.push(`${n} is an experimental observation. A crystal resolution or B factor is not a prediction accuracy percentage.`);
  if(hasScore(x)){
   const g=selectedFor(x);
   scores.push(g?.ca?`${describe(g)} · ${confidence(g)}. This describes local confidence in the predicted structure.`:'Select a residue to see its pLDDT. This is a local structure score.');
  }
  if(rs.length)scores.push(byResult(r=>r.kind==='Predicted'?ratingWords(r):'Measured. '+r.limit));
  if(isDemo||base.horse)scores.push('The solution estimate is based on a paper. Its held-out response accuracy here is unknown.');
  answer=scores.join('\n\n')||'I have no matched validation data for this question. Unrated means the success rate is unknown.'
 }else if(intent==='conditions'){
  const lines=[];
  if(rs.length)lines.push(byResult(r=>summaryText(r)+' '+r.limit));
  if(isDemo){
   lines.push('Separate assay · '+$('#pressureValue').textContent+' gives an estimated '+$('#frac').textContent+' oxygen saturation at '+selectedAssay().setting+'. '+$('#limited').textContent);
   if(!$('#bohr').hidden)lines.push($('#bohr p').textContent)
  }
  if(base.horse)lines.push(labDescription(labSetting())+' · '+$('#delta').textContent+' '+($('#native').textContent!=='—'?'Estimated native-like signal '+$('#native').textContent+'. ':'')+'The curve concerns an optical signal, with no direct coordinate change.');
  answer=lines.join('\n\n')||'I have no paired readings for this setting. A single structure cannot show an environmental response.';
  if(/cell|heart|tissue|body|cyto/.test(t)||study?.cell)answer+=' Cellular effects require separate evidence at that location.';
  if(/[0-9]/.test(q))answer+=' I am reporting the displayed settings only. Your question did not change the sliders.';
 }else if(intent==='binding'){
  answer=isDemo?'At '+$('#pressureValue').textContent+', the one-site estimate gives '+$('#frac').textContent+' oxygen saturation at '+selectedAssay().setting+'. The measured P₅₀ was '+selectedAssay().p50.toFixed(2)+' mmHg. Neither the animation nor a static prediction establishes binding kinetics.':rs.some(r=>r.category==='Function')?rs.filter(r=>r.category==='Function').map(r=>r.tool+' · '+summaryText(r)+' '+r.limit).join('\n'):'No validated binding response is linked to the current data. A visible ligand or pocket does not give an occupancy probability.'
 }else if(intent==='shape'){
  if(base.empty)answer='There is no model loaded. Add a measured or predicted PDB or mmCIF file. A sequence or proxy alone cannot supply coordinates.';
  else{
   const sel=pickInfo?.g;
   answer=n+' · '+(x.demo==='af'?'Predicted by AlphaFold DB without heme or O₂.':x.demo==='calculated'?'A Cα trace derived from two related structures.':x===base&&isDemo||x===base&&base.horse||x.demo==='variant'?'Experimental X-ray snapshot.':(kindOf(x)||'Supplied')+' structure.')+' '+x.model.protein.length+' Cα positions across '+x.model.chains.size+' protein chain(s).';
   if(sel)answer+=`\n\nSelection · ${describe(sel)} in ${subjectName(pickInfo.owner)}. Nearby atoms show proximity only. They cannot establish a functional role.`+(hasScore(pickInfo.owner)&&sel.ca?' '+confidence(sel)+'.':'');
   else answer+=' Select a residue to inspect the local geometry.';
   if(rs.some(r=>r.mode==='shapes'))answer+='\n\n'+rs.filter(r=>r.mode==='shapes').map(r=>r.tool+' · '+summaryText(r)).join('\n')
  }
 }else if(intent==='compare'){
  const lines=[];
  for(const r of rs){
   const ms=readings.filter(z=>z.group===r.group&&z.kind==='Measured');
   if(r.kind==='Predicted'&&ms.length===1)lines.push(r.tool+' vs '+ms[0].tool+' · predicted change minus measured change is '+shortNum(reportChange(r)-reportChange(ms[0]))+' '+r.unit+'. The measured result is shown first.');
  }
  for(const z of extra)lines.push(`${z.name} · ${fitOf(z).rms.toFixed(2)} Å Cα RMSD over ${fitOf(z).pairs.length} shared positions relative to ${subjectName(base)}. ${z.match?'You confirmed an experimental match.':'A fit alone cannot establish the cause.'}`);
  answer=lines.join('\n\n')||'There is no matched comparison for this selection. Load another structure or pair a comparable measurement with a prediction.'
 }else if(intent==='tools'){
  if(/plddt/i.test(q))answer='pLDDT estimates local structural accuracy on a scale up to 100. It is not the percent chance of a condition response. '+(hasScore(x)?'Select a residue in this model to inspect its score.':'The current file has no confirmed pLDDT field.');
  else answer=(u.note||toolProfile(n).note||'Use the name, source and version to interpret a supplied output. No external predictor ran here.')+' '+(targeted.length?byResult(r=>summaryText(r)+' '+r.limit):'This explanation describes the method. It does not establish that a condition-specific run exists.');
 }else if(intent==='use')answer=concepts.use;
 else{
  const msg=base.empty?'No 3D structure is loaded.':x.demo==='af'?'The AlphaFold record lacks heme and O₂. It does not predict which environmental state dominates.':base.horse?'Static geometry and solution signals are separate. They cannot identify a temperature-dependent conformation.':isDemo?'Two experimental endpoints do not give the transition path. Pressure changes estimated saturation only.':'A structure file describes one model. It cannot establish a response in another environment.';
  answer=msg+'\n\n'+(rs.length?byResult(r=>r.limit+(r.category==='Proxy'?' This is only a proxy.':'')+(r.kind==='Predicted'&&!r.validation?' Its response accuracy is unrated.':'')):'No user-supplied paired result is loaded.')+' I cannot determine whether other evidence exists outside this session.'
 }
 if(deeper&&intent==='trust'&&hasScore(x))answer+='\n\nA high local score can coexist with a large change in how two parts of the protein sit relative to each other. It says little about the distribution of conformations under a specific condition.';
 if(why&&concepts[intent]&&answer!==concepts[intent])answer+='\n\nWhy this matters\n'+concepts[intent];
 return answer
}
// Source checks live under the actual reply. No detail panel, local answer
// or user file enters cloud history.
function showModelReply(q){
 if(!hostAnswer?.note||!inputSafe(q))return;
 const x=activeLayer(),topic=hostAnswer.topic,main=visibleReply(hostAnswer.note);
 if(!main)return;
 if(hostAnswer.model==='Qwen3.5-4B'&&hostAnswer.source==='record'){
  say('#chatLog',main);
  const row=$('#chatLog').lastElementChild;
  row.querySelector('.talkLabel').textContent='Horizons · Study record';
  if(hostAnswer.evidence?.ids?.length)addChatStudies('#chatLog',hostContext(false),q);
  if(topic!=='other'){previousTopic=topic;previousSubject=x;saveThread(q,topic,x)}
  return {record:true}
 }
 const norm=s=>String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 if(recentConversation(false).slice(-2).some(turn=>norm(turn.guide)===norm(main))){
  hostAnswer.note='';$('#chatFoot').textContent='Local answer · Repeated reply withheld';return
 }
 const detail=refQuestion(q)||inStudioGuide(q)||answerStudy(q);
 previousTopic=topic;previousSubject=x;
 if(topic!=='other')saveThread(q,topic,x);
 showGuideNote('#chatLog',main,detail===main?'':detail);
 const row=$('#chatLog').lastElementChild;
 if(row&&hostAnswer.model==='Qwen3.5-4B'&&hostAnswer.recall){
  const clue=document.createElement('details'),label=document.createElement('summary'),copy=document.createElement('p');
  clue.className='guideCheck';label.textContent='From our discussion';copy.textContent=hostAnswer.recall;clue.append(label,copy);row.append(clue)
 }
 if(x.db&&typeof dbOrigin==='function'&&row){
  const source=document.createElement('div');
  source.className='chatRecord';
  source.innerHTML=link(dbOrigin(x.db),dbIdLabel(x.db))+(x.db.pmid&&/^\d{4,10}$/.test(x.db.pmid)?' · '+link('https://pubmed.ncbi.nlm.nih.gov/'+x.db.pmid+'/','Primary paper'):'');
  row.append(source)
 }
 $('#chatLog').scrollTop=$('#chatLog').scrollHeight;
 return {cloudText:main}
}
function askLocal(q){
 const clean=q.trim();if(!clean)return;
 $('#chatText').value='';$('#chatText').style.height='';
 say('#chatLog',clean,true);if(viewerCommand(clean))return;
 const spoken=showModelReply(clean);if(spoken)return spoken;
 const verified=refQuestion(clean);
 if(verified){
  const env=/cell|membrane|ph\b|conditions?|37|temp|living/i.test(clean);
  previousTopic=env?'conditions':/confidence|unknown|gray|grey|teal|color|plddt|trust|accurate|resolution/i.test(clean)?'trust':'evidence';previousSubject=activeLayer();saveThread(clean,previousTopic,previousSubject);
  const x=activeLayer();
  const seen=x.lastLocal===verified;
  x.lastLocal=verified;
  say('#chatLog',seen?'I don’t have additional verified data for that detail. Are you asking about the experiment, a region of the model, or how it could change under other conditions?':verified);
  if(seen)x.lastLocal='';
  addChatStudies('#chatLog',hostContext(false),clean);return
 }
 const reply=localFollow(clean);
 if(reply){if(/motion|animation/i.test(clean))saveThread(clean,previousTopic,previousSubject);say('#chatLog',reply);if(/source|evidence|paper|stud(y|ies)|confidence|reliable|measur/i.test(clean))addChatStudies('#chatLog',hostContext(false),clean);return}
 const help=inStudioGuide(clean);
 const answer=help||answerStudy(clean);
 const selectedTopic=hostAnswer?.topic||guideTopic(clean);
 if(help&&['explore','focus'].includes(selectedTopic)){previousTopic=selectedTopic;previousSubject=activeLayer()}
 if(selectedTopic!=='other')saveThread(clean,previousTopic||selectedTopic,previousSubject);
 say('#chatLog',answer);
 if(/source|evidence|paper|stud(y|ies)|confidence|reliable|temperature|pH\b|measur|binding/i.test(clean))addChatStudies('#chatLog',hostContext(false),clean);
}
$('#chatForm').onsubmit=e=>{e.preventDefault();submitStudyText(false)};
$('#chatChips').onclick=e=>{const b=e.target.closest('button');if(!b||pendingGuide)return;if(b.textContent!=='My goal'&&useHost){if($('#chatText').value.trim())return toast('Send or clear your draft first.');$('#chatText').value=b.textContent;submitStudyText(false)}else askLocal(b.textContent)};
$('#chatFoot').textContent='Local answers · Current session only · No API fees';
for(const el of $$('.composer textarea')){
 el.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();el.form.requestSubmit()}};
 el.oninput=()=>{el.style.height='auto';el.style.height=el.scrollHeight+'px'}
}
guideUI();startIntake()
