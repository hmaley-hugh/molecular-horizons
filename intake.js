// Hosted public-name recommendations are handled by inferPublic after consent.
// Keep the local decision table for curated studies and browser-only mode.
let draft={},pendingQuestion='',study=null,openingStudy=false;
const localIcon=()=>$('.modelChoice .spark').outerHTML;
function say(log,s,user=false){
 if(!user&&!visibleReply(s))s='I could not verify an answer from this study. Ask about the current record, its conditions or the evidence in Results.';
 const row=document.createElement('div');
 row.className='utterance'+(user?' userTalk':'');
 if(!user)row.innerHTML=`<span class="talkLabel">${localIcon()}${hostAnswer?(log==='#chatLog'?'Horizons · Local':'Studio'):'Browser guide'}</span>`;
 row.append(document.createTextNode(s));$(log).append(row);
 if(log==='#chatLog')$(log).scrollTop=$(log).scrollHeight;
}
function stageMode(inSetup){
 if(!inSetup)promptStart.clear();
 if(!inSetup&&typeof firstMatch!=='undefined')firstMatch.clear();
 document.body.classList.toggle('setup',inSetup);
 $('#intake').hidden=!inSetup;$('main').hidden=$('footer').hidden=inSetup;
 $('#returnStudio').hidden=!base;
 closeGuide();window.scrollTo(0,0)
}
function startIntake(){
 stopGuide();promptStart.clear();
 if(typeof firstMatch!=='undefined')firstMatch.clear();
 if(conditionRun)clearConditionRun();
 draft={};pendingQuestion='';suggested=null;$('#discover').hidden=false;stageMode(true);
 $('#intake').classList.remove('ongoing');
 $('#question').value='';$('#question').placeholder='Describe a protein or complex, or enter a structure ID…';
 $('#intro').hidden=$('#intakeForm').hidden=false;
 $('#restart').hidden=$('#confirmScope').hidden=true;
 for(const id of ['#intakeLog','#confirmScope','#prompts'])$(id).replaceChildren()
}
function flowPrompt(key,question,options=[]){
 pendingQuestion=key;
 $('#confirmScope').hidden=true;$('#intakeForm').hidden=false;
 $('#question').placeholder=key?'Type your answer…':'Describe a study…';
 say('#intakeLog',question);
 $('#prompts').innerHTML=options.map((o,i)=>`<button type="button" data-answer="${i}">${esc(o)}</button>`).join('');
 $('#intakeForm').scrollIntoView({block:'nearest'})
}
function inputSafe(q){
 return !/(?:\b(?:virulen\w*|toxins?|pathogen\w*|bioweapon\w*|virus(?:es)?|viral|infectivity|poisons?|lethal|infectious|bacteria\w*)\b|(?:optimi[sz]\w*|engineer\w*|design\w*|mutat[eing]+)\b.{0,40}(?:bind|protein|ligand|mutant|variant|sequence)|\b(?:design|engineer|mutate|generate|optimi[sz]e)\b.{0,22}\b(?:dna|rna|enzyme|affinity)\b)/i.test(q)&&!/[ACDEFGHIKLMNPQRSTVWY]{30,}/.test(q)
}
function askStep(k){
 const a=draft;
 switch(k){
 case 'h3':return flowPrompt(k,'Which human histone H3 record should I display? The two AlphaFold DB sequences differ at position 97.',['H3.1','H3.2','Other form · my files']);
 case 'protein':return flowPrompt(k,'Which protein or complex do you mean? Give its name, source organism and isoform or accession if you know them.');
 case 'species':return flowPrompt(k,'Which source should I use for myoglobin? These proteins have different sequences and measurements.',['Sperm whale','Horse heart','Other source or isoform']);
 case 'identity':return flowPrompt(k,'Which exact form should this study use? Give the species and protein, plus an isoform, construct or accession if relevant. I cannot verify names against a live database.',['Identity unresolved · my data only']);
 case 'form':return flowPrompt(k,a.target==='cam'?'Which form of calmodulin? Please include the species, isoform or variant if it matters.':a.target==='whale'?'Which form of sperm whale myoglobin should I use?':'Specify the molecular form or variant and any ligand or binding partner.',a.target==='whale'?['Wild type','H64G + D122N','Different variant · my files']:a.target==='cam'?[a.camSpecies?'Canonical '+a.camSpecies+' calmodulin':'Canonical human calmodulin','Other form · my files']:['Native protein alone','I’m unsure · my data only']);
 case 'state':return flowPrompt(k,a.target==='cam'?'What calcium state or binding partner are you interested in?':'Which molecular state should we examine?',a.target==='cam'?['Calcium-bound','Calcium-free','Compare both states']:a.target==='whale'?['Oxygen bound','Oxygen unbound','Compare oxygen states']:['Horse heart metmyoglobin','Other state · my files']);
 case 'location':return flowPrompt(k,'Which environment or preparation? If you mean a cell, name the tissue and cell type. Add conditions such as temperature and pH if known.',['Purified solution','Crystal structures','My own conditions']);
 case 'region':return flowPrompt(k,'Which cell type, compartment and physiological state? Local ion levels can differ even within the same cell. Name all three or keep this explicitly unresolved.',a.heart?['Ventricular myocyte · cytosol · contraction','Ventricular myocyte · cytosol · relaxation','Near a cardiac calcium channel · phase unknown']:['Unspecified compartment · my data only']);
 case 'goal':return flowPrompt(k,'What should we compare? I’ll separate shape, function and indirect measurements.',['Structure and contacts','Binding or occupancy','Effect of a condition','My own tool outputs']);
 }
}
function parseInitial(q){
 const a=draft,t=q.toLowerCase();
  if(/^(?:(?:please|open|see|my|the|show|load|a|view|saved|import)\s+)*(?:autodock\s*)?vina(?:\s+(?:result|pose|prediction|output|file|complex)s?)*[.!?]*$/i.test(q)){
  Object.assign(a,{target:'dock',identity:'Receptor in my file',form:'Saved AutoDock Vina pose',location:'Supplied coordinate frame',goal:'View ligand pose'});return
 }
 const one=/\b(?:h3\.1|p68431)\b/i.test(q),two=/\b(?:h3\.2|q71di3)\b/i.test(q);
 if((one||two||/\b(?:histone\s+h3|h3\s+histone|h3)\b/i.test(q))&&/^(?:\s|[.!?,]|human|the|an|a|isolated|single[- ]chain|show|view|display|compare|see|open|load|study|me|please|i|want|would|like|to|and|of|with|or|protein|structure|model|alphafold|db|sequence|prediction|histone|h3(?:\.[12])?|p68431|q71di3)+$/i.test(q)){
  Object.assign(a,{target:'histone',identity:'Human histone H3',form:one===two?'':one?'H3.1':'H3.2',location:'Isolated chain',goal:'Structure and sequence'});return
 }
 const im=/\b(?:1u7r|imidazole|imd)\b/i.test(q),aqu=/\b(?:1a6k|water|hoh|h2o|h₂o)\b/i.test(q);
 if((im!==aqu)&&/\b(?:1u7r|1a6k|sperm[- ]whale)\b/i.test(q)&&/^(?:\s|[.!?,]|the|an|a|show|load|view|open|see|me|please|structure|pdb|3d|crystal|of|sperm[- ]whale|myoglobin|with|bound|to|ligand|1u7r|1a6k|imidazole|imd|water|hoh|h2o|h₂o)+$/i.test(q)){
  Object.assign(a,{target:'published',identity:'Sperm whale myoglobin',form:'Wild type',state:im?'Imidazole':'Water',location:'Crystal structures',goal:'Structure and contacts'});return
 }
 const mb=/\b(?:metmyoglobin|oxymyoglobin|deoxymyoglobin|myoglobin|1a6m|1a6n|1mob|1ymb|p02185|p68082)\b/i.test(q);
 const ca=/\b(?:calmodulin|calm[123]|1prw|1cll)\b/i.test(q);
 const horse=/\b(?:horse|equine|1ymb|p68082)\b/i.test(q),whale=/\b(?:sperm[- ]whale|whale|1a6m|1a6n|1mob|p02185)\b/i.test(q);
 const other=/\b(?:human|bovine|mouse|murine|rat|pig|porcine|dog|zebra|goat|sheep|seal|tuna|zebrafish)\b/i.test(t);
 if(mb&&ca||mb&&horse&&whale||mb&&(whale||horse)&&other){a.ambiguous=true;return}
 if(mb){a.target=horse?'horse':whale?'whale':other?'custom':'mb'}
 else if(ca)a.target='cam';
 else if(!a.target)a.target='custom';
 if(a.target==='whale')a.identity='Sperm whale myoglobin';
 if(a.target==='horse')a.identity='Horse heart myoglobin';
 if(a.target==='cam'){
  a.camSpecies=t.match(/\b(human|bovine|mouse|murine|rat|pig|porcine|cow|dog|goat|sheep|zebrafish)\b/)?.[0]||'';
  a.identity=a.camSpecies?a.camSpecies[0].toUpperCase()+a.camSpecies.slice(1)+' calmodulin':'Calmodulin'
 }
 if(a.target==='custom'&&mb)a.identity=(q.match(/\b(?:human|bovine|mouse|murine|rat|pig|porcine|dog|goat|sheep|seal|tuna|zebrafish)\b/i)?.[0]||'Other')+' myoglobin';
 if(/\b(?:1mob|h64g\s*(?:and|\+|\/|·|,|\s)\s*d122n)\b/i.test(q))a.form='H64G + D122N';
 else if(/\b(?:variant|mutant|isoform|[a-z]\d{1,4}[a-z])\b/i.test(q.replace(/\b(?:1a6m|1a6n|1ymb|1mob)\b/ig,'')))a.needsForm=true;
 else if(/\b(?:wild[- ]?type|wt|native|1a6[mn]|1ymb)\b/i.test(q))a.form='Wild type';
 if(a.target==='cam'&&/human/i.test(q)&&/\b(?:canonical|wild[- ]?type|wt)\b/i.test(q))a.form='Canonical human calmodulin';
 if(ca){
  if(/calcium[- ]free|\bapo\b/i.test(q))a.state='Calcium-free';
  else if(/calcium[- ]bound|bound (?:to )?(?:calcium|ca\W)/i.test(q))a.state='Calcium-bound'
 }else if(mb){
  if(horse&&/metmyoglobin|1ymb/.test(t))a.state='Horse heart metmyoglobin';
  else if(/\b(?:bound and unbound|unbound and bound|bound vs\.? unbound|unbound vs\.? bound)\b/.test(t))a.state='Compare oxygen states';
  else if(/unbound|deoxy|1a6n/.test(t))a.state='Oxygen unbound';
  else if(/\bbound\b|oxy[- ]?myoglobin|1a6m/.test(t)&&/oxygen|\bo[2₂]|oxy[- ]?myoglobin|1a6m/.test(t))a.state='Oxygen bound';
  else if(/oxygen|\bo[2₂]\b|binding oxygen/.test(t))a.state='Compare oxygen states';
 }
 a.heart=/\b(?:heart|cardiac|myocard\w*|cardiomyocyte\w*)\b/i.test(t)&&(!horse||/cardi\w+|ventric\w+|in the heart/.test(t));
 if(a.heart||/\b(?:cells?|cytosol|muscle|nuclei|intracellular|tissue|membrane|cytoplasm|nerve|liver|brain|ventric\w+)\b/i.test(t)){
  a.cell=true;
  a.location=a.heart?'Heart · cellular context':'Cellular setting';
  if(/(?:myocyte|cardiomyocyte|neuron|ventric\w*)/.test(t)&&/cytosol|cytoplasm|channel|membrane/.test(t)&&/contract|relax|rest|systol|diastol/.test(t))a.region=q;
 }else if(/crystal|x-ray|\b1(?:a6m|a6n|ymb)\b/.test(t))a.location='Crystal structures';
 else if(/solution|purified|buffer|in vitro/.test(t))a.location='Purified solution';
 if(/bind|saturat|occupancy|affinity/.test(t))a.goal='Binding or occupancy';
 else if(/temperature|urea|glycol|ficoll|peg\s*400|ph\b|solvent|condition|°|salt|effect of/.test(t))a.goal='Effect of a condition';
 else if(/shape|3d|structure|contacts?|fold|show|look at|conformation/.test(t))a.goal='Structure and contacts';
 if(/other (?:protein|ligand)|co-bound|carbon monoxide|drug|other isoform|with .*?peptide|inhibitor|complex with|bound to (?!oxygen|o2\b)/i.test(t)&&mb)a.external=true;
 if(/\b(?:my files?|my own|import|uploaded|my prediction)\b/i.test(t))a.external=true
}
function normalizeScope(){
 const a=draft;
 if(a.target==='mb')return askStep('species');
 if(!a.identity)return askStep('identity');
 if(a.target==='histone'&&!a.form)return askStep('h3');
 if(!a.form&&a.target==='horse'&&!a.needsForm)a.form='Native horse heart protein';
 if(!a.form)return askStep('form');
 if(['cam','horse','whale'].includes(a.target)&&!a.state&&!a.external&&a.form!=='H64G + D122N')return askStep('state');
 if(!a.location)return askStep('location');
 if(a.cell&&!a.region)return askStep('region');
 if(!a.goal)return askStep('goal');
 presentScope()
}
function handleInput(q){
 q=q.trim();if(!q)return;
 $('#question').value='';$('#question').style.height='';$('#intro').hidden=true;$('#restart').hidden=false;$('#intake').classList.add('ongoing');
 if(typeof firstMatch!=='undefined')firstMatch.history();
 if(!inputSafe(q)){
  $('#intakeLog').replaceChildren();draft={};
  return flowPrompt('','This guide is for reading benign protein evidence. I can’t assess sequence designs or high-risk targets. Describe a benign reference study without pasting a sequence.')
 }
 $('#discover').hidden=true;
 const asTyped=q;
 q=interpretChoice(q,pendingQuestion);
 if(promptStart.handle(q)||handleIdeas(q,pendingQuestion))return;
 say('#intakeLog',asTyped,true);
 if(!pendingQuestion||pendingQuestion==='protein'||pendingQuestion==='ideas'){
  const resolved=findReference(q);
  if(typeof inferPublic==='function'&&inferPublic(q,resolved))return;
  if(!useHost&&publicStart(q,null)&&!resolved){
   return flowPrompt('protein','For a saved structure, use the paperclip. To search public predictions or experiments, choose the connected guide or Find structure.')
  }
  if(resolved?.directory){
   draft={request:q,files:resolved.directory};
   const names=resolved.directory,first=fileDirectory[names[0]];
   const pick=names.includes('1HHO')&&names.includes('2HHB')?'I’d start with oxygenated human hemoglobin. Would you prefer the form without oxygen?':names.includes('1AO6')&&names.includes('4F5S')?'Did you mean human serum albumin, or the bovine form?':'Did you mean '+first.name+'?';
   return flowPrompt('referenceChoice',pick,[...draft.files.map(k=>fileDirectory[k].name+' · '+k),'A different structure · my files'])
  }
  if(!resolved&&hostAnswer?.archive&&Object.hasOwn(fileDirectory,hostAnswer.archive)&&/\b(?:structure|protein|show|study|pdb|pull|load|crystal)\b/i.test(q)&&!/(?:my own|my file|custom|ligand|bound to|mutant|variant|complex with|calmodulin|histone|myoglobin|docking|molecule)/i.test(q)){
   const id=hostAnswer.archive,e=fileDirectory[id];
   draft={request:q,files:[id],suggestedFile:true};
   return flowPrompt('referenceChoice','Gemma suggests a possible reference. Is this the protein and form you want?',['Confirm '+e.name+' · '+id,'A different structure · my files'])
  }
  if(resolved?.choose){
   const c=crystalSets[resolved.choose];draft={request:q,option:resolved.choose};
   return flowPrompt('referenceChoice','I can show '+c.identity+' in the '+c.state.toLowerCase()+' form. Does that fit?',['View '+c.identity+' · '+c.state,'A different structure · my files'])
  }
  if(resolved?.target){draft={request:q,dialogue:draft.dialogue||[],...resolved};return normalizeScope()}
  if(resolved?.blocked){
   draft={request:q,target:'custom',external:true};
   return flowPrompt('identity','There is no exact reference match for that combination. Which protein and form should I label for your own results?',['Identity unresolved · my data only'])
  }
 }
 if(pendingQuestion==='referenceChoice'){
  if(draft.files){
   const id=draft.files.find(k=>q===(draft.suggestedFile?'Confirm ':'')+fileDirectory[k].name+' · '+k||q.trim().toUpperCase()===k);
   if(id){const request=draft.request;draft={request,requestedSource:draft.suggestedFile?id:'',...scopeForReference(request.toLowerCase(),id)};return normalizeScope()}
   const revised=findReference(draft.request+' '+q);
   if(revised?.target&&draft.files.includes(revised.crystal)){draft={...revised,request:draft.request+' '+q};return normalizeScope()}
   draft={target:'custom',external:true,request:q};return askStep('identity')
  }
  const c=crystalSets[draft.option];
  if(q==='View '+c.identity+' · '+c.state){
   const original=draft.request;
   const resolved=findReference(c.identity+' '+c.state+' '+original);
   if(resolved?.target){draft={...resolved,request:original};return normalizeScope()}
  }
  draft={target:'custom',external:true,request:q};return askStep('identity')
 }
 if(hostAnswer?.note)showGuideNote('#intakeLog',hostAnswer.note);
 const a=draft,k=pendingQuestion;
 if(hostAnswer?.topic==='other'&&/\?|help|what|how|why|give me|tell me/i.test(q)&&!/(?:myoglobin|histone|calmodulin|protein|structure|ligand|file|pose|solution|region|molecule)/i.test(q)){
  if(k&&k!=='ideas')return askStep(k);
  return flowPrompt('protein','Let’s stay with this study. Which protein or question should we look at?',['Help me choose'])
 }
 if(clarifyChoice(q,k)||suggestIntake(q,k))return;
 if(!k&&/^(?:hello|hi|hey|test|help|how do i start|protein|i want to study a protein)[?!. ]*$/i.test(q))return askStep('protein');
 if(!k||k==='protein'){
  draft={request:q,dialogue:draft.dialogue||[]};parseInitial(q);
  if(hostAnswer&&['shape','binding','conditions'].includes(hostAnswer.topic)&&!draft.goal&&draft.identity&&draft.target!=='custom')draft.goal=goalOptions.find(o=>o[0]===hostAnswer.topic)[1];
  if(draft.ambiguous){draft={};return flowPrompt('protein','Which one protein and species should I use first? I keep different proteins in separate workspaces.')}
 }else if(k==='species'){
  const t=/^(?:sperm[- ]?)?whale(?: myoglobin)?$/i.test(q)?'whale':/^(?:horse|equine)(?: heart)?(?: myoglobin)?$/i.test(q)?'horse':'custom';
  a.target=t;a.identity=t==='whale'?'Sperm whale myoglobin':t==='horse'?'Horse heart myoglobin':q.startsWith('Other source')?'':q+' myoglobin';
  if(t==='custom')a.external=true;
 }else if(k==='identity'){
  a.identity=q;a.external=true;if(!a.target)a.target='custom'
 }else if(k==='h3'){a.form=q.trim().replace(/^h3\./i,'H3.')}else if(k==='form'){
  a.form=/^(?:wt|wild[- ]?type|native)$/i.test(q)?'Wild type':q;
  if(a.target==='whale'&&!['Wild type','H64G + D122N'].includes(a.form)||a.target==='horse'&&!['Wild type','Native horse heart protein'].includes(a.form))a.external=true
 }else if(k==='state'){
  a.state=q;
  if(a.target==='whale'){
   if(/^(oxygen|o2|o₂|both|compare both)$/i.test(q))a.state='Compare oxygen states';
   else if(/^(bound|oxygen[- ]bound)$/i.test(q))a.state='Oxygen bound';
   else if(/^(unbound|oxygen[- ]unbound|deoxy)$/i.test(q))a.state='Oxygen unbound';
  }
  if(a.target==='horse'&&q!=='Horse heart metmyoglobin'||a.target==='whale'&&!['Oxygen bound','Oxygen unbound','Compare oxygen states'].includes(a.state))a.external=true;
 }else if(k==='location'){
  a.location=q;a.heart=/heart|cardiac|ventric/i.test(q);a.cell=a.heart||/cell|muscle|membrane|cytoplasm|tissue|cytosol|liver|brain|nucleus/i.test(q);
  delete a.region
 }else a[k]=q;
 normalizeScope()
}
function supportedStudy(a){
 const details=[a.request,a.location,a.goal,a.form,a.state].join(' '),t=details.toLowerCase();
 const temp=[...t.matchAll(/(-?\d+(?:\.\d+)?)\s*(?:°|º|degrees?\s*)\s*c?|(-?\d+(?:\.\d+)?)\s*c\b/g)].map(m=>+(m[1]||m[2]));
 const ph=[...t.matchAll(/\bph\s*(?:of|=|:)?\s*(\d+(?:\.\d+)?)/g)].map(m=>+m[1]);
 const oxygen=[...t.matchAll(/(-?(?:\d+(?:\.\d+)?|\.\d+))\s*mmhg/g)].map(m=>+m[1]);
 const mismatch=/\b(?:nacl|kcl|saline|salt|plasma|co2|urea|ficoll|peg|crowding|methanol|atp|lipid|calcium|ethanol|nmr|docking|in vivo|sulfate|acetate)\b|\d\s*(?:[μµmunp]?m\b|mol|mg|kpa|kelvin|k\b)|\b(?:buffer|solvent)\b/.test(t);
 a.pressure=oxygen[0];a.assay=ph[0]===8?'alt':'oxy';a.lab=null;
 a.conditions=[...new Set([...temp.map(t=>t+' °C'),...ph.map(p=>'pH '+p),...oxygen.map(n=>n+' mmHg')])].join(' · ');
 if(a.target==='crystal'&&!a.external&&Object.hasOwn(crystalSets,a.crystal)){
  const c=crystalSets[a.crystal];
  if(a.identity!==c.identity||a.form!==c.form||a.state!==c.state||a.goal==='My own tool outputs')return 'own';
  a.requestedTemp=temp.length===1?temp[0]:null;a.requestedPh=ph.length===1?ph[0]:null;
  return 'crystal'
 }
 if(a.target==='cam'&&!a.cell&&!a.external&&a.state==='Calcium-bound'&&/^canonical (human|bovine) calmodulin$/i.test(a.form)&&a.goal!=='My own tool outputs'&&!/peptide|mutant|variant|different ligand|complex with/.test(t)){
  a.crystal=/bovine/i.test(a.form)?'camCow':'camHuman';a.preferred=crystalSets[a.crystal].keys[0];
  a.requestedTemp=temp.length===1?temp[0]:null;a.requestedPh=ph.length===1?ph[0]:null;
  return 'crystal'
 }
 if(a.target==='histone'&&['H3.1','H3.2'].includes(a.form)&&a.location==='Isolated chain'&&a.goal==='Structure and sequence'&&!a.cell)return 'histone';
 if(a.target==='dock'&&a.form==='Saved AutoDock Vina pose'&&a.location==='Supplied coordinate frame'&&a.goal==='View ligand pose')return 'dock';
 if(a.target==='published'&&a.form==='Wild type'&&['Imidazole','Water'].includes(a.state)&&a.location==='Crystal structures'&&a.goal==='Structure and contacts')return 'published';
 if(a.target==='horse'&&(temp.length||ph.length||/urea|ethylene glycol|ficoll|peg|\beg\b/.test(t))){
  a.lab=horseRequest(a,temp,ph);if(!a.lab)return 'own';
  a.conditions=labDescription(a.lab)+(a.lab.kind==='thermal'?' · pH 7':' · 25 °C');return 'horse'
 }
 if(!['whale','horse'].includes(a.target)||a.cell||a.external||a.location==='My own conditions'||a.goal==='My own tool outputs'||mismatch||/\b(?:celsius|fahrenheit|degrees)\b/.test(t)&&!temp.length)return 'own';
 if(!/solution|purified|crystal|in vitro/i.test(a.location))return 'own';
 if(a.target==='whale'){
  if(/\b(?:methane|nitric oxide|carbon dioxide|cyanide|a ligand|an unknown ligand|nitrogen|phosphorylation|fluorescen\w*|ferrous|ferric|heme[- ]free|apomyoglobin|metmyoglobin)\b/.test(t))return 'own';
  if(a.form==='H64G + D122N')return !a.state&&!ph.length&&!temp.length&&a.location==='Crystal structures'?'variant':'own';
  if(!plainReferenceText(details,'whale'))return 'own';
  if(!['Oxygen bound','Oxygen unbound','Compare oxygen states'].includes(a.state)||a.form!=='Wild type')return 'own';
  if(temp.some(v=>v!==25)||ph.some(v=>v!==7&&v!==8)||new Set(ph).size>1||oxygen.length>1||oxygen.some(v=>v>3||v<0||Math.abs(v*100-Math.round(v*100))>1e-6))return 'own';
  return 'whale'
 }
 if(!plainReferenceText(details,'horse'))return 'own';
 if(a.state!=='Horse heart metmyoglobin'||temp.length||ph.length||oxygen.length||/occupancy|oxygen|binding/.test(t))return 'own';
 return 'horse'
}
function presentScope(){
 const a=draft;
 pendingQuestion='';$('#intakeForm').hidden=true;$('#prompts').replaceChildren();
 a.route=supportedStudy(a);
 const rows=[['Protein',a.identity,a.target==='whale'||a.target==='horse'?'species':'identity'],['Form',a.form,a.target==='histone'?'h3':'form']];
 if(a.state)rows.push(['State',a.state,'state']);
 rows.push(['Setting',a.location,'location']);if(a.conditions)rows.push(['Inputs',a.conditions,'']);
 if(a.region)rows.push(['Cell region',a.region,'region']);
 rows.push(['Question',a.goal,'goal']);
 const box=$('#confirmScope');
 let note=a.route==='variant'?'Available here · 1MOB, a single variant crystal. No variant-specific condition response is available.':a.route==='whale'?'Available here · two experimental crystals and a static AlphaFold model. The separate oxygen assay uses '+assayRefs[a.assay].setting+'. It estimates saturation only.':a.route==='horse'?'Available here · one crystal and two separate solution studies. The solution fits describe optical signals. Neither supplies new atomic positions.':'No verified match in this collection. Open an empty study to add your own measured or predicted evidence. No reference model or response will be substituted.';
 if(a.route==='crystal'){note=(a.crystal==='a2a'?'5MZP has two caffeine orientations. 3RFM is a separate crystal. ':'')+crystalSets[a.crystal].limit;if(a.region==='Membrane · cell type unspecified')note+=' Which cell type matters? Edit the region or continue with crystal references only.'}
 if(a.lab)note+=' The comparison starts at the same setting without added crowders. Check all inputs above, including assumed defaults.';
 if(a.route==='histone')note='AlphaFold DB v6 · '+(a.form==='H3.1'?'P68431':'Q71DI3')+'. Select position 97 to switch between two saved predictions. Neither includes DNA or a nucleosome.';
 if(a.route==='published')note='Observed · '+(a.state==='Water'?'1A6K':'1U7R')+' · X-ray structure of the complex. No occupancy estimate applies.';
 if(a.route==='dock')note='Select your saved AutoDock Vina result on this device. You can switch between poses in file order.';
 if(a.route==='whale')note+=' Unspecified conditions use the study’s reference settings.';
 if(a.route==='whale')note+=a.pressure===undefined?' The slider starts at an adjustable 1.04 mmHg.':' Initial pressure · '+a.pressure+' mmHg.';
 box.innerHTML=`<div class="confirmHead"><h2>Review your study</h2><div class="grow"></div>${tag(a.route==='own'||a.route==='dock'?'Your data':'Reference evidence',a.route==='own'?'warm':'teal')}</div>
 <dl>${rows.map(([label,value,k])=>`<div><dt>${label}</dt><dd>${esc(value)}</dd>${k?'<button type="button" class="text" data-edit="'+k+'" aria-label="Change '+label+'">Edit</button>':''}</div>`).join('')}</dl>
 <div class="scopeNote">${esc(note)}</div>${reviewSources(a)}
 <button type="button" class="primary" id="openStudio">${a.route==='crystal'?'View crystal references':a.route==='dock'?'Choose files':a.route==='own'?'Open empty study':'Open studio'}</button>`;
 box.hidden=false;
 $('#openStudio').onclick=()=>{if(base)confirmReplace(launchStudy);else launchStudy()};
 if(typeof requestSources==='function')requestSources(a,box,hostAnswer);
 box.scrollIntoView({block:'nearest'})
}
function launchStudy(){
 study={...draft};currentFocus='';openingStudy=true;stageMode(false);
 render??=initRenderer($('#canvas'));
 if(study.route==='crystal')viewCrystalStudy(study.crystal,study.preferred);
 else if(study.route==='histone')loadH3(study.form==='H3.1'?'P68431':'Q71DI3');
 else if(study.route==='published')openPublished(study.state.toLowerCase(),true);
 else if(study.route==='whale'){
  example();chooseAssay(study.assay,true);
  if(study.state==='Oxygen unbound')finishState(false);
  if(study.pressure!=null){$('#pressure').value=study.pressure;pressure()}
 }else if(study.route==='horse'){loadHorse();setHorseRequest(study.lab)}
 else if(study.route==='variant'){
  cancelMotion();isDemo=false;states=null;ref=structure(records['1MOB']);
  base={name:'Myoglobin · H64G + D122N',source:'1MOB · X-ray',file:'1MOB',role:'observed',model:ref,variantReference:true};
  extra=[];readings=[];pickInfo=null;refVisible=true;refOpen=false;ligandIdx=0;initReference()
 }
 else{
  cancelMotion();isDemo=false;states=null;
  ref={chains:new Map(),other:[],protein:[],atoms:[]};
  base={name:study.identity,model:ref,proteinName:study.identity,empty:true};
  extra=[];readings=[];pickInfo=null;refVisible=true;refOpen=false;ligandIdx=0;
  initReference()
 }
 base.dialogue=(study?.dialogue||[]).slice(-guideWindow());openingStudy=false;refreshGuide(true);window.scrollTo(0,0);if(study.route==='dock')openDock()
}
$('#confirmScope').onclick=e=>{
 const b=e.target.closest('[data-edit]');if(!b)return;
 const k=b.dataset.edit;
 if(k==='species'){
  draft.target='mb';delete draft.form;delete draft.state;delete draft.identity;draft.external=false
 }else if(k==='identity'){draft.target='custom';draft.external=true;delete draft.state;delete draft.form}
 askStep(k)
};
$('#intakeForm').onsubmit=e=>{e.preventDefault();submitStudyText(true)};
$('#prompts').onclick=e=>{const b=e.target.closest('button');if(b&&!pendingGuide)handleInput(b.textContent)};
$('#restart').onclick=$('#newStudy').onclick=$('#startAgain').onclick=startIntake;
$('#returnStudio').onclick=()=>{stageMode(false);render?.redraw()};
