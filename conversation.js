/* Local conversation memory never leaves the browser. Store references to the
   current study only. Ask before resolving an ambiguous pronoun. */
let followState={};
function resetThread(){followState={};previousTopic=previousSubject=null}
function optionNumber(q,labels){
 const s=q.toLowerCase().replace(/[.?!]+$/g,'').trim().replace(/^(?:(?:i(?:'ll| will)? )?(?:pick|choose|take|want|go with)|let['’]s (?:do|try|go with)|how about|i mean)\s+/,'').replace(/^(?:the |option |number )/,'').replace(/ (?:option|one|please)$/,'');
 const i=['first','second','third','fourth','fifth','sixth'].indexOf(s);
 return i>=0?i:s==='last'?labels.length-1:/^[1-6]$/.test(s)?+s-1:labels.findIndex(label=>label.toLowerCase()===s)
}
function interpretChoice(q,k){
 if(!k||!inputSafe(q))return q;
 const labels=$$('#prompts button').map(b=>b.textContent);
 if(labels.length<2||!['ideas','species','state','form','goal','h3','region','location'].includes(k))return q;
 return labels[optionNumber(q,labels)]||q
}
function clarifyChoice(q,k){
 if(!k||k==='protein'||k==='ideas'||/^i.m unsure · my data only$/i.test(q))return false;
 if(!/^(?:why\b|how (?:come|so|do i (?:know|pick|decide|choose))|what(?:'s| is|’s) the difference|which (?:one|would|should|is)|explain\b|can you explain|i(?:'m|’m| am) (?:lost|confused|not sure)|i (?:do not|don't|don’t) (?:get it|know)|not sure|what does .{0,35} mean|what do you mean|how are (?:they|these) different)/i.test(q))return false;
 const why={
  species:'The whale study measured oxygen binding. The horse studies tracked unfolding. Which one fits your question? If you have your own protein, use its actual source.',
  form:'Different versions of a protein can have different measurements. Use the form in your source, or keep the identity unresolved if you’re unsure.',
  state:draft.target==='cam'?'A calcium-bound and a calcium-free sample can give different answers. Compare both if that difference is your question.':'A state tells us which partner the protein is carrying. Compare both states if you want to see what changes.',
  h3:'H3.1 and H3.2 differ at one recorded position. You can open either and inspect the other at position 97.',
  location:'A crystal shows an arrangement of atoms. A solution study can measure a fraction across many molecules. A cell adds its own environment, so I keep those settings separate.',
  region:'Conditions can differ between parts of a cell and over time. A location near a channel during contraction may be different from the rest of the cell at rest. I’ll keep an unknown setting unresolved.',
  identity:'I need the protein and source to avoid mixing up related records. You can choose the unresolved option if you don’t know.',
  goal:'Choose structure for where atoms sit, binding for how much is bound, or a condition to compare measurements in two settings.'
 };
 if(!why[k])return false;
 say('#intakeLog',why[k]);askStep(k);return true
}
function shortExplanation(topic,x){
 const selected=selectedFor(x);
 switch(topic){
 case 'binding':return isDemo?'Out of 100 sites, about '+Number.parseFloat($('#frac').textContent).toFixed(0)+' would carry oxygen on average at '+$('#pressureValue').textContent+' in this assay. The picture shows one molecule.':'A picture can show where a partner sits. To say how often it sits there, we need a binding measurement for these conditions.';
 case 'trust':
  if(hasScore(x))return (selected?.ca?describe(selected)+' · '+confidence(selected)+'. ':'Select a residue to see its local pLDDT. ')+'That score describes how sure the prediction is about the nearby shape. It can’t tell us how often that shape occurs in a cell.';
  return 'The geometry and the response need different checks. '+(isDemo?'We have crystal structures and a separate oxygen measurement. The error rate for this response estimate is unknown.':'A result marked Unrated has no matching accuracy check here.');
 case 'limits':return base.empty?'No matching result is loaded, so this study is still an open question.':'One picture can’t tell us which shape is most common or how often the protein changes shape.';
 case 'shape':return base.empty?'No coordinates are loaded. A name alone doesn’t tell us what this molecule looks like.':subjectName(x)+' · '+(selected?'You picked '+describe(selected)+'.':'The ribbon traces the protein chain.')+' Nearby atoms can be close without having a proven effect on function.';
 case 'evidence':return isDemo?'The shapes come from X-ray experiments. The oxygen estimate comes from a separate solution study at '+selectedAssay().setting+'.':x.histone?'This is a prediction from AlphaFold DB for an isolated protein. We don’t have a matching cell measurement here.':evidenceSummary(x).split('\n\n')[0];
 case 'compare':return 'Two shapes can agree overall and still differ in one small region. Select a residue and compare the same spot in both files.';
 case 'conditions':return isDemo?'The slider estimates oxygen occupancy in a particular solution. Changing the pressure doesn’t move the atoms. '+$('#limited').textContent:base.horse?'Heating changes the measured optical signal. The curve alone doesn’t give the new shape.':'A change under one condition doesn’t establish what happens under two conditions together.';
 case 'tools':return 'A tool may predict a shape, a score or an indirect signal. Check what it actually reports before interpreting it as a change in binding.';
 case 'use':return 'Select a residue to inspect it. Use Add overlay to compare a second structure, or New study to start again.';
 default:return focusHint()
 }
}
function otherRecord(context){
 const {subject:x,topic}=context;
 if(x.histone){
  const first=x.histone==='P68431';
  return 'The other form is '+(first?'H3.2 (Q71DI3), with serine':'H3.1 (P68431), with cysteine')+' at position 97. Both are saved AlphaFold predictions for isolated chains. Select position 97 to switch. I kept your current view.'
 }
 if(isDemo&&topic==='binding'&&x===base)return 'The other endpoint is '+(bound?'oxygen-free myoglobin (1A6N)':'oxygen-bound myoglobin (1A6M)')+'. Both endpoints were measured by X-ray crystallography. The motion between them is illustrative. I kept the current endpoint on screen.';
 const others=layers().filter(z=>z!==x&&!z.empty);
 if(!others.length)return 'I don’t see a second structure here. Which result or condition should I compare?';
 if(others.length>1){
  followState.choices=others;
  return 'Which other structure do you mean?\n\n'+others.map((z,i)=>(i+1)+'. '+subjectName(z)).join('\n')+'\n\nYou can reply with its name or number. I’ll keep the current view.'
 }
 return recordReply(others[0],topic)
}
function recordReply(x,topic){
 const k=topic==='trust'?'trust':'shape';
 previousSubject=x;previousTopic=k;followState={subject:x,topic:k,view:activeLayer(),owner:base};
 return subjectName(x)+' · '+(k==='trust'?shortExplanation('trust',x):(x.demo==='variant'?'This is the experimental double variant 1MOB. It has no matched condition response here.':x.demo==='af'?'This is a predicted structure without heme or oxygen.':x===base&&isDemo?'This is the experimental reference.':(kindOf(x)||'Supplied')+' structure.'))+' The view hasn’t changed.'
}
function localFollow(q){
 if(hostAnswer?.note||!inputSafe(q))return '';
 let c=followState;
 const s=q.toLowerCase().replace(/’/g,"'").replace(/[.!? ]+$/,'');
 if(c.owner!==base||c.view!==activeLayer()||!layers().includes(c.subject)){
  resetThread();c=followState={subject:activeLayer(),owner:base,view:activeLayer()};
 }
 if(c.choices){
  const opts=c.choices.filter(x=>layers().includes(x));
  const i=optionNumber(s,opts.map(subjectName));
  const pick=opts[i]||opts.find(x=>x.demo==='af'&&/^(?:the )?alphafold(?: db)?$/.test(s)||x.demo==='variant'&&/^(?:the )?(?:variant|1mob)$/.test(s));
  delete c.choices;
  if(pick)return recordReply(pick,c.topic)
 }
 const k=c.topic||previousTopic;
 if(/^(?:(?:and |but |what about |how about |can you explain |tell me about |what about the |and the )?)(?:the )?(?:other|second) (?:one|model|structure|form|state|option|endpoint)$/.test(s))return otherRecord({...c,topic:k});
 if(/^(?:can you |could you |please )?(?:say (?:it|that) (?:again |more )?(?:in )?(?:simpler|simply|plain english)|simpler|simplify(?: it| that)?|in (?:plain english|simpler terms)|what does (?:that|it) mean|explain (?:it|that|this) (?:simply|in plain english|like i'?m \d+)|i (?:still )?(?:don't|do not) (?:get|understand)(?: it| that)?|short version|tldr|tl;dr|shorter)$/.test(s))return k?shortExplanation(k,c.subject):'Which part should I explain more simply? You can ask about the structure, the binding result or its confidence.';
 if(/^(?:why|how come|why is that|how so|can you explain why|but why|why though|tell me more|explain that|more detail|go deeper|expand|explain more)$/.test(s)){
  if(!k)return 'Which part should I explain? I can start with the shape, a result, or what the evidence leaves open.';
  if(k==='focus'||k==='explore')return focusHint();
  if(concepts[k]){
   if(c.depth)return 'Here’s how to check it in this study.\n\n'+(k==='evidence'?evidenceSummary(c.subject):k==='trust'&&hasScore(c.subject)?'Click the residue and read its local pLDDT, then look for a separate benchmark for the response.':focusHint());
   c.depth=1;return 'Why this matters\n'+concepts[k]
  }
 }
 if(/^(?:what (?:should i|can i|do i) (?:try|check|look at|do) next|now what|next step|how (?:do|can) i check (?:this|that|it))$/.test(s))return focusHint();
 if(/^(?:no[ ,]+|actually[ ,]+)?(?:i meant |i mean |what about |how about |and )?(?:its |the )?(?:reliability|confidence|accuracy|error|uncertainty|score)$|^how (?:sure|reliable|accurate) is (?:that|it|this)$/.test(s)&&c.subject!==activeLayer())return recordReply(c.subject,'trust');
 if(isDemo&&/motion|animation|animated|path (?:measured|real)|how it moves/.test(s)&&/measur|observ|simulat|actual|real|evidence|record|experiment/.test(s)){
  previousSubject=base;previousTopic='binding';
  return 'The endpoint structures 1A6N and 1A6M are experimental. The path and timing in the animation are illustrative. The oxygen measurement tells us about occupancy, not movement.'
 }
 if(/^(?:it|that|huh|which|what do you mean|what about that|which one|what about it)$/.test(s)&&!k)return 'Which part do you mean? You can ask about the current shape, the evidence or the confidence score.';
 return ''
}
function saveThread(question,topic,subject){
 if(!inputSafe(question)||!topic||topic==='other')return;
 followState={topic,owner:base,subject:subject&&layers().includes(subject)?subject:activeLayer(),view:activeLayer()}
}
