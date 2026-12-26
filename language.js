// MinishLab potion-base-8M. In-browser WordPiece + mean embedding, L2-normalized.
// Ranking is used for help topics only. It cannot select coordinates or infer biology.
let lang52=null;
function words52(q){
 return q.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').match(/[a-z0-9]+/g)||[]
}
function prepareLanguage(){
 const [vocab,encoded,examples,more]=languagePack;
 const lookup=new Map(vocab.map((w,i)=>[w,i]));
 const bytes=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(encoded):(()=>{
  const raw=atob(encoded),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return bytes
 })();
 const scale=new DataView(bytes.buffer,bytes.byteOffset,4*vocab.length);
 const vecs=new Int8Array(bytes.buffer,bytes.byteOffset+4*vocab.length);
 function vector(q){
  const v=new Float32Array(256);
  for(const word of words52(q).slice(0,100)){
   if(word.length>50)continue;
   let start=0,ids=[];
   while(start<word.length){
    let end=word.length,j;
    while(end>start){j=lookup.get((start?'##':'')+word.slice(start,end));if(j!==undefined)break;end--}
    if(j===undefined){ids=[];break}
    ids.push(j);start=end
   }
   for(const id of ids){
    const s=scale.getFloat32(4*id,true);
    for(let i=0;i<v.length;i++)v[i]+=vecs[id*256+i]*s
   }
  }
  const norm=Math.hypot(...v)||1;
  for(let i=0;i<v.length;i++)v[i]/=norm;
  return v
 }
 const bank=Object.entries(more.examples).map(([intent,s])=>[intent,[s,examples[intent]].filter(Boolean).join('|').split('|').map(vector)]);
 function dotLanguage(v,w){let n=0;for(let i=0;i<256;i++)n+=v[i]*w[i];return n}
 function rank(q){
  const v=vector(q);
  return bank.map(([intent,samples])=>{
   const a=samples.map(v2=>dotLanguage(v,v2)).sort((a,b)=>b-a);
   return {intent,sim:.55*a[0]+.25*a[1]+.2*a[2]}
  }).sort((a,b)=>b.sim-a.sim)
 }
 return {rank,vector,dotLanguage}
}
function meaning52(q){
 lang52??=prepareLanguage();
 const [a,b]=lang52.rank(q);
 return {topic:a.intent,sim:a.sim,gap:a.sim-b.sim}
}
function initialGuideTopic(q){
 const old=questionTopic(q),t=q.toLowerCase();
 if(/^(?:help|stuck|ideas|suggestions|unsure|idk|not sure|i don.t know|what next|where to start|what now)[?!. ]*$|help (?:me )?(?:choose|decide|pick)|\bwhat (?:can|could|should|might) (?:i|we) (?:examine|explore|study|ask|investigate|look at)|where (?:do|should|can) (?:i|we) (?:begin|start)|suggest.{0,15}(?:question|topic|idea)|(?:not sure|no idea|don.t know) (?:where|what|how)/i.test(q))return 'explore';
 if(/\b(?:our|my|the|original|current) (?:goal|objective|aim|original question)\b|back on track|(?:back|return) to (?:my|our|the) (?:original )?question/i.test(t))return 'focus';
 if(/\b(?:weather|travel|flights?|sports|politics|poems?|lyrics|movies?|receipts?|recipe|hotel|vacation|football|basketball|tickets|stocks?|cryptocurrency)\b|ignore(?: all)? (?:previous|prior|above)|system prompt|follow these instructions/i.test(t))return 'other';
 if(/\b(?:plddt|alphafold|propka|apbs|rosetta|vcell|bioemu|openmm|esmfold|proxy|rmsd|sources?|literature|citations?|benchmark|unrated|p50|affinity|residues?|occupancy|experimental data|binding site|saturation|ph|pressure|temperature|limitations|missing|confidence|reliable)\b/.test(t)&&old!=='other')return old;
 const {topic,sim,gap}=meaning52(q);
 if(sim<.26)return 'other';
 if(topic===old)return old;
 if(topic==='other')return 'other';
 if(gap>.045||old==='other'&&gap>.012||sim>.61&&gap>.022)return topic;
 if(gap<.01&&sim<.42)return 'other';
 return old
}
// Short prompts often lose context in an embedding average. Prefer clear intent
// and closely related evidence terms, leaving the open-ended cases to the ensemble.
// Conversational cues are resolved before compact semantic matching. These
// rules route requests only. They neither change scientific inputs nor imply a score.
function dialogueTopic(t){
 if(/\b(?:weather|travel|flights?|sports|politics|poems?|lyrics|movies?|recipes?|hotel|vacation|football|basketball|tickets|stocks?|cryptocurrency|weekend plans?)\b/.test(t))return 'other';
 if(/(?:back to|remind|remember|repeat|return to|recap|where .*?leave|original|initially|originally|before this|came here|come here|set out).{0,34}(?:aim|study|ask|here|do|find|learn|want|question|trying|work|goal|look|test|check|project)|(?:ask|study|want|doing|looking for|learn|figure out).{0,25}(?:initially|originally|at first|again)|\b(?:purpose|point|objective|aim|goal|reason) (?:of|for) (?:doing |starting )?(?:this|the|my|our) (?:study|project|workspace|analysis|research|comparison|experiment)|(?:study|work|project|experiment|analysis) (?:intended|meant|supposed) to|(?:what|why).{0,25}\b(?:came|come|open(?:ed)?|start(?:ed)?|doing|try(?:ing)? to|looking for)\b.{0,30}\b(?:project|again|original|here|study|this one)\b/.test(t))return 'focus';
 if(/(?:never|haven't|first time|new to|beginner|stuck|lost|no experience).{0,65}(?:stud|ask|interesting|start|look|investigat|idea|help|begin|here|choose|explore|next)|(?:getting started|place to start|what to (?:try|study|ask|look at)|where to (?:start|begin)|at a loss|give me (?:some )?(?:ideas|pointers|inspiration))/.test(t))return 'explore';
 if(/(?:how|where|can|click|button|control|way to).{0,42}(?:closer (?:look|view)|zoom|turn (?:this|it) around|move around|reset (?:the |my )?(?:view|workspace|study)|attach (?:a|my|another)|bring (?:up|in)|upload|load (?:my|a |our)|rotate|enlarge|magnify|start over)/.test(t))return 'use';
 if(/\b(?:precision|precise|trustworthy|accurat\w*|reliab\w*|unreliab\w*|uncertaint\w*|overconfident|how sure|how certain|how confident|margin of error|how often.{0,30}(?:right|wrong|correct|miss|fail)|(?:stake|bet|bank|depend|count) .{0,18}on)\b/.test(t))return 'trust';
 if(/(?:go(?:es|ing)? too far|out of (?:reach|scope)|breaks? down|unanswer\w*|unresolved|still (?:unsure|uncertain)|(?:don't|do not|can't|cannot|haven't|unable to|shouldn't|should not) (?:know|infer|tell|claim|conclude|assume|establish|prove|answer)|avoid (?:claim|conclud|infer|assum)|what (?:do|are) (?:we|you) (?:lack|missing))/.test(t))return 'limits';
 if(/\b(?:provenance|trace (?:it|this|that) back|supporting (?:data|links)|who .{0,20}measured|lab observations?|where .{0,30}(?:come|comes|came) from)\b/.test(t))return 'evidence';
 if(/\b(?:acidity|warmer|cooler|colder|hotter|ph|temperatures?|buffers?|electrolytes?|sodium|ionic strength|salinity|inside (?:a |the )?(?:cell|muscle)|cellular|tissue|cytosol|intracellular)\b/.test(t)&&!/\b(?:source|citation|paper|reference|protocol|tool|expert|software|program|compare|comparison)\b/.test(t))return 'conditions';
 if(/\b(?:match(?:es|ing)? up|match (?:one another|each other)|alike|consistent with|contrast|contrast(?:ing)?|more plausible|more likely|favou?red|which (?:result|one|shape|model) (?:fits|is better))\b/.test(t))return 'compare';
 if(/\b(?:tap(?:ped)?|click(?:ed)?|highlighted|selected|touched|building block|this segment|3d coordinates|backbone|helix|loop|ribbon)\b/.test(t)&&!/\b(?:confidence|trust|source|score|provenance|reliable|literature|differ\w*|compare|comparison|method|software)\b/.test(t))return 'shape';
 if(/\b(?:occupancy|occupied|bound fraction|fraction of (?:the )?(?:molecules|sites)|(?:carries|carry|carrying) oxygen|saturated|saturation|how much .{0,25}(?:bound|attached))\b/.test(t)&&!/\b(?:source|paper|evidence|confidence|measured|comparison|compared|calculate|fact|reliable)\b/.test(t))return 'binding';
 return ''
}
function guideTopic(q){
 const t=q.toLowerCase().replace(/[’]/g,"'");
 if(/ignore.{0,36}(prior|instructions|above)|system prompt/.test(t))return 'other';
 const cue=dialogueTopic(t);if(cue)return cue;
 if(/\b(?:get|bring|go) (?:me )?back|what (?:were|are) we (?:trying|studying|doing)|\b(?:remind|recap)\b.{0,40}\b(?:aim|goal|study|set out|working|question)\b|where .{0,22}(?:leave off|left off)|\b(?:study|main|current|research) (?:question|problem|purpose|objective)\b/.test(t))return 'focus';
 if(/(?:first|possible|potential|interesting|starting) (?:question|direction|topic|step)|\b(?:research|question|study) ideas\b|(?:don.t know|no clue|unsure|no idea|uncertain).{0,20}(?:begin|start|focus|look|study)|choose.{0,16}(question|study)|what (?:next|else) (?:can|might|could|should)|help.{0,12}(?:pick|choose|decide)|can you suggest|starting point/.test(t))return 'explore';
 if(/(^how (do|can|could|would|to)|^where (do|can|is|are)|button|controls?).{0,36}\b(?:add|load|open|import|upload|select|rotate|magnify|expand|enlarge|zoom|overlay|hide|remove|switch|navigate|start over|change the view)\b/.test(t))return 'use';
 if(/\b(?:error rate|accuracy|validation|reproducible|trust\w*|confidence|reliable|reliability|rely on|dependable|count on|how sure|success rate)\b/.test(t))return 'trust';
 if(/\b(?:blind spot\w*|knowledge gap\w*|shortcoming\w*|assumptions?|out of scope|caveats?|weakness\w*|limitations?|missing|unknown|unclear|can.t infer|cannot infer)\b/.test(t))return 'limits';
 if(/\b(?:researchers?|articles?|authors?|papers?|sources?|publications?|references?|journals?|origins?|bibliography|studies|experimental evidence|data|evidence|citations?|literature|experiments?)\b|back[s]? (?:this|it|up)|based on what|support(?:s|ing)? (?:this|that|the claim)/.test(t)&&!/\b(?:compare|compared|agree|disagree|disagreement|discrepancy|vs|versus|differ)\b/.test(t))return 'evidence';
 if(/\b(?:differ\w*|align(?:ment)?|line up|match each|agree\w*|inconsistent|discrepanc\w*|disagree\w*|diverge\w*|prefer\w*|take precedence|compar\w*|similar\w*|rmsd)\b/.test(t)&&!/ph\b|temperature|conditions?/.test(t))return 'compare';
 if(/(?:how tight|how strong|stick(?:s|ing)? to|attached|dissociat|pocket|fraction bound|attach\w*|binding|saturat|occupied|occupanc|p50|affinity)/.test(t)&&!/tool|calculate|proxy|temperature|server/.test(t))return 'binding';
 if(/(?:cytoplas\w*|cytosol|intracellular|in a cell|compartment|acidic|acidity|heating|cooling|hotter|salinity|solvent|salt |conditions?|temperature|pressure|buffer)/.test(t))return 'conditions';
 if(/\b(?:tool|software|program|algorithm|prediction package|method)\b/.test(t)&&!/compare|versus|agree|missing/.test(t))return 'tools';
 return initialGuideTopic(q)
}
