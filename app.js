let conditionRun=null,applyingModel=false;
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=(url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
const dotEl=col=>`<i class="dot" style="--c:${col}"></i>`;
const tag=(t,c='')=>`<span class="tag ${c}">${esc(t)}</span>`;
const opt=(value,text)=>`<option value="${esc(value)}">${esc(text)}</option>`;
const groupName=g=>(g.aa?residues[g.res]?.slice(0,-2):({HEC:'Heme c',CRO:'Chromophore',CFF:'Caffeine',CA:'Calcium',ZN:'Zinc',HEM:'Heme',OXY:'Oxygen',HOH:'Water',IMD:'Imidazole'})[g.res])||g.res;
const describe=g=>`${groupName(g)} · ${g.chain} ${g.pos}`;
const pdb=id=>link('https://www.rcsb.org/structure/'+id,id);
const aaDif=([a,b])=>`${a.letter}${a.pos}${b.letter}`;
const shortNum=v=>Number(Number(v).toPrecision(7)).toString().replace(/^-/,'−');
let isDemo=false,bound=true,base,ref,states,extra=[],readings=[],pickInfo=null,anim=null,timer=0,render,motionHandle=0,refVisible=true,refOpen=false,full=false;
function toast(s){clearTimeout(timer);$('#toast').textContent=s;$('#toast').hidden=false;timer=setTimeout(()=>$('#toast').hidden=true,3500)}
function motionOff(){return matchMedia('(prefers-reduced-motion: reduce)').matches}
function candidate(input,info,shift=0,rc='',mc=''){
 const m=structure(input);
 if(m.protein.length>5000)bad('Use a structure with at most 5,000 protein positions.');
 const fits=(isDemo?[states.free,states.oxy]:[ref]).map(r=>align(r,m,shift,rc,mc));
 return {...info,model:m,fit:fits.at(-1),fits,visible:!info.demo,open:!info.demo,color:overlays.find(c=>extra.every(l=>l.color!==c))||overlays[0]}
}
function fitOf(layer){return layer.fits[isDemo&&bound?1:0]}
function example(){
 cancelMotion();isDemo=true;bound=true;extra=[];readings=[];pickInfo=null;refVisible=true;refOpen=false;
 const oxy=structure(records['1A6M']),free=structure(records['1A6N']),fit=align(oxy,free);
 makeMesh(oxy);makeMesh(free);
 states={oxy,free,fit};
 ref=oxy;base={name:'Myoglobin',source:'Experimental',model:ref};
 extra.push(candidate(records['AF-P02185'],{name:'AlphaFold DB',file:'AF-P02185-F1 v6',role:'tool',demo:'af'},1));
 extra.push(candidate(records['1MOB'],{name:'H64G · D122N',file:'1MOB',role:'variant',demo:'variant'}));
 initReference()
}
function refID(){return bound?'1A6M':'1A6N'}
function clearConditions(){
 $('#pressure').value=1.04;$('#ph').value=isDemo?'7.0':'';$('#temp').value=isDemo?'25':'';$('#medium').value='';
 $('#conditions').open=true;$('#assay').open=false;$('#blend').value=56;$('#trust58').open=false;chooseAssay('oxy');blend()
}
function initReference(resetView=true){
 if(typeof clearConditionRun==='function')clearConditionRun();
 layers().forEach(registerSource);
 initSequenceTools();$('#editRow').hidden=!!base.db;
 const empty=!!base.empty;
 $('#stage').classList.toggle('blank',empty);
 $('#emptyStage').hidden=!empty;$('#canvas').hidden=empty;
 $('.viewcontrols').hidden=empty;$('#add').hidden=empty;
 $('.tools').hidden=$('.viewfloor').hidden=empty;
 updateSystem();$('#restore').hidden=isDemo||!!base.horse;$('#states').hidden=$('#oxygen').hidden=!isDemo;
 $('#chain').innerHTML=[...ref.chains.keys()].map(ch=>opt(ch,'Chain '+ch)).join('');
 $('.sequence').hidden=!ref.chains.size;
 $('#resInput').value='';$('#strip').scrollLeft=0;
 clearConditions();updateList();sequence();resultList();updateTitle();if(resetView)reset(true);else clearPick();
 if(!openingStudy){if(!base.fromEmpty)study=null;refreshGuide(true)}
}
function updateTitle(){
 $('#title').textContent=isDemo?bound?'Myoglobin + O₂':'Myoglobin':base.proteinName||base.name;
 $('#subtitle').textContent=isDemo?`Sperm whale · ${refID()} · X-ray · ${bound?'1.00':'1.15'} Å`:`${ref.chains.size} protein chain${ref.chains.size===1?'':'s'} · ${ref.atoms.length.toLocaleString()} heavy atoms · Local file`;
 if(base.horse)$('#subtitle').textContent='Horse heart · 1YMB · X-ray · 1.90 Å';updateCompute();
 if(base.empty)$('#subtitle').textContent='Local workspace · Results only';
 else if(!isDemo&&!base.horse&&kindOf(base)){
   $('#subtitle').textContent=[kindOf(base),base.proteinName?base.name:null,ref.protein.length+' Cα positions'].filter(Boolean).join(' · ');
 }
 if(base.histone)$('#subtitle').textContent='AlphaFold DB · Predicted · '+base.histone;
 if(base.vina)$('#subtitle').textContent='AutoDock Vina · Predicted · Pose '+(base.vina.idx+1)+' of '+base.vina.frames.length;
 if(base.ligandKey)$('#subtitle').textContent='Sperm whale · '+base.file+' · Observed · X-ray';
 if(base.alphaSource)$('#subtitle').textContent='AlphaFold · Predicted · Supplied file';
 if(!refVisible){$('#title').textContent=extra.filter(x=>x.visible).map(x=>x.name).join(' + ');$('#subtitle').textContent='Aligned to '+(isDemo?refID():base.name)+' · Reference hidden'}
 $('#deoxy').setAttribute('aria-pressed',!bound);$('#oxy').setAttribute('aria-pressed',bound);
 const current=activeLayer(),groups=current.model.other;
 if(current.crystal&&(!refVisible||!extra.some(x=>x.visible))){const [p,n,r]=crystalViews[current.record];$('#title').textContent=crystalSets[current.crystal].name;$('#subtitle').textContent=n+' · X-ray · '+r+' Å'}
 if(base.db&&refVisible)$('#subtitle').textContent=[dbKind(base.db),dbTypes[base.db.type],base.db.id].join(' · ');
 if(current.conditionView){
   $('#title').textContent=current.displayTitle||current.name;
   $('#subtitle').textContent=current.subtitle
  }
  $('#title').title=$('#title').textContent;
 $('#returnResults').hidden=!base.db;
 $('#focus').hidden=!groups.length;$('#focusLabel').textContent='Binding site';
 $('#poseZoom').disabled=!refVisible;
 $('#states').hidden=!isDemo||!refVisible;
 $('#horseButtons').hidden=!base.horse||!refVisible;
 oxygenStatus();
 if(typeof settingsChanged==='function')settingsChanged(current);
 const legend=(name,tint)=>`<span class="legendentry">${dotEl(tint)}<span>${esc(name)}</span></span>`;
 let entries=[];
 if(refVisible){
  if(isDemo||base.horse){entries.push(legend('Myoglobin',baseColors[0]),legend('Heme','#f5b744'));if(isDemo&&(bound||anim))entries.push(legend('O₂','#ff5750'))}
  else {let chains=[...ref.chains.keys()];entries=chains.slice(0,4).map((ch,i)=>legend('Chain '+ch,baseColors[i%baseColors.length]));if(chains.length>4)entries.push('+'+(chains.length-4));if(base.poseGroup){entries.push(legend(base.ligandLabel,'#f5bd43'))}else if(ref.other.length)entries.push(legend(base.crystal==='a2a'?'Caffeine':base.crystal==='insulin'?'Zinc':base.crystal?'Ca²⁺':'Other groups',base.crystal==='a2a'?'#efb44b':base.crystal==='insulin'?'#a99be8':base.crystal?'#ffce45':'#c4d2dc'))}
 }
 for(let l of extra)if(l.visible)entries.push(legend(l.name,l.color));
 if(!refVisible&&current.crystal==='a2a')entries.push(legend('Caffeine','#efb44b'));
 $('#legend').innerHTML=entries.join('');refreshConfidence();if(!$('#chatPanel').hidden)refreshGuide()
}
function selectedFor(layer){
 if(!pickInfo)return null;
 const {g,owner}=pickInfo;
 if(owner===layer)return g;
 let from=owner===base?g:fitOf(owner).pairs.find(x=>x[1]===g)?.[0];
 if(!from)return null;
 return layer===base?from:fitOf(layer).matched.get(from)
}
function scene(){
 if(base.empty)return [];
 let list=[];
 if(refVisible){
  if(anim)list.push({name:'Myoglobin',owner:base,model:states.oxy,partner:states.free,t:anim.t,oxygenShift:mul(u([.9,.45,-.18]),anim.t*13.5)});
  else list.push({name:base.name,owner:base,model:ref,selection:selectedFor(base),markers:extra.filter(x=>x.visible&&x.role==='variant').flatMap(x=>fitOf(x).changes.map(z=>z[0]))})
 }
 for(let x of extra)if(x.visible)list.push({name:x.name,owner:x,model:x.model,tint:x.color,selection:selectedFor(x),markers:x.role==='variant'?fitOf(x).changes.map(z=>z[1]):[],showLigands:true,alpha:list.length&&!colorConfidence?+$('#blend').value/100:1});
 return list
}
function reset(orient=false){
 clearPick();render.setWhole(scene().map(s=>s.model),orient)
}
function blend(){
 let n=+$('#blend').value;$('#level').textContent=n+'%';$('#blend').style.setProperty('--pct',(n-10)/.9+'%');render.redraw()
}
function changeState(to,play=false){
 if(!isDemo||anim||(!play&&bound===to&&refVisible))return;
 clearPick();refVisible=true;
 if(!play&&bound===to){updateList();updateTitle();render.redraw();return}
 if(motionOff()){finishState(to);return}
 const from=bound;let start;
 anim={t:from?0:1};$('#motion').hidden=false;$('#states').querySelectorAll('button').forEach(b=>b.disabled=true);updateTitle();
 const step=now=>{
  start??=now;let f=Math.min(1,(now-start)/1250);
  const smooth=f*f*(3-2*f);anim.t=from?smooth:1-smooth;
  render.redraw();
  if(f===1)finishState(to);else motionHandle=requestAnimationFrame(step)
 };motionHandle=requestAnimationFrame(step)
}
function cancelMotion(){
 cancelAnimationFrame(motionHandle);anim=null;$('#motion').hidden=true;$('#states').querySelectorAll('button').forEach(b=>b.disabled=false)
}
function finishState(to){
 cancelMotion();bound=to;ref=bound?states.oxy:states.free;base.model=ref;clearPick();updateTitle();updateList();sequence();render.redraw()
}
function infoHTML(x){
 if(x.conditionView&&x.crystal)return crystalDetails(x);
 if(x.conditionView&&!x.db)return tag('Original file')+'<p>'+esc(x.subtitle)+'</p><p>'+esc(x.source)+'</p>';
 if(x.db&&typeof publicInfo==='function')return publicInfo(x);
 if(x.crystal)return crystalDetails(x);
 if(x===base&&x.histone)return alphaInfo(x);
 if(x===base&&(x.vina||x.ligandKey))return ligandInfo(x);
 if(x===base){
  if(base.variantReference)return `${tag('Shape')}${tag('Observed','teal')}<p>1MOB · H64G and D122N. This crystal has no matched series of condition-specific observations here. No wild-type binding curve was applied.</p>${pdb('1MOB')} · ${link('https://pubmed.ncbi.nlm.nih.gov/8230194/','Quillin et al.')}`;
  if(base.horse)return `${tag('Shape')}${tag('Observed','teal')}<p>Horse heart metmyoglobin · chain A · 153 positions. This crystal is the comparison target. No temperature or solvent shift is inferred from its geometry.</p><div class="subrow">${pdb('1YMB')} ${link('https://pubmed.ncbi.nlm.nih.gov/2359126/','Original paper')}</div>`;
  if(isDemo)return `${tag('Shape')}${tag('X-ray endpoints','teal')}<p>From unbound to bound, the distance from iron to the center of the four heme nitrogens falls from 0.37 to 0.02 Å. The fitted Cα positions differ by ${states.fit.rms.toFixed(2)} Å RMSD.</p><p class="limit">Two crystals show the endpoints. The motion is illustrative. Pressure-dependent shape and cellular effects were not evaluated.</p><div class="meta">151/151 shared Cα positions · Chain A · Heme in both states. O₂ is present in 1A6M.</div><div class="subrow">${pdb('1A6N')}${pdb('1A6M')}${link('https://pubmed.ncbi.nlm.nih.gov/10512835/','Original paper')}</div>`;
  return `${tag('Shape')}${provenance(x)}${substitutionInfo(x)}<p>${conclusion(x)}</p><div class="meta">${esc(base.file)} · ${esc(base.source||'Source unspecified')}<br>${esc(base.notes||'Conditions unspecified')}<br>${ref.protein.length} Cα positions · ${ref.other.length} other groups · ${ref.altCount} alternate atom records omitted</div>`
 }
 const f=fitOf(x),n=f.pairs.length,notes=f.changes.length;
 const meta=`<div class="meta">${n}/${ref.protein.length} reference and ${n}/${x.model.protein.length} overlay Cα positions aligned.<br>Chain ${esc(f.chainMap.join(', '))} · Number offset ${f.shift>0?'+':''}${f.shift}<br>RMSD ${f.rms.toFixed(2)} Å vs ${esc(isDemo?refID():base.name)} after a rigid fit. This measures disagreement, not confidence.</div>`;
 const limit=f.changes.length?`<p>${notes} residue difference${notes===1?'':'s'} at matched positions. ${esc(f.changes.slice(0,9).map(([a,b])=>a.chain+' '+aaDif([a,b])).join(', '))}${notes>9?'…':''}</p>`:'';
 if(x.demo==='calculated')return calculatedDetails(x);let line='';
 if(x.demo==='af')line=`${tag('Shape')}${tag('Predicted','warm')}<p>AlphaFold supplies one protein shape without heme or O₂. Its response to pressure, pH or temperature was not evaluated.</p><p class="limit">Select a residue for the source model’s local pLDDT. This score does not measure oxygen binding.</p>${meta}${link('https://alphafold.ebi.ac.uk/entry/P02185','AF-P02185-F1 v6')} · CC BY 4.0`;
 else if(x.demo==='variant')line=`${tag('Shape')}${tag('Experimental','teal')}<p>The variant differs from the displayed reference by ${f.rms.toFixed(2)} Å across matched Cα positions. Two residue differences and different sample conditions prevent attribution to a single change.</p><p class="limit">Pressure, pH and temperature effects were not evaluated. Gold markers show H64G and D122N.</p>${meta}${pdb('1MOB')} · X-ray · 2.20 Å · ${link('https://pubmed.ncbi.nlm.nih.gov/8230194/','Quillin et al.')}`;
 else line=`${tag('Shape')}${provenance(x)}<p>${conclusion(x)}</p>${limit}${meta}<p>${esc(x.file)} · ${esc(x.source||'No source supplied')}<br>${esc(x.notes||'Conditions unspecified')}</p>`;
 if(x.role==='variant'&&!notes)line+='<p class="limit">No residue-name differences in the aligned positions. Check for changes outside this coverage.</p>';
 if(!x.demo)line+=`<div class="subrow"><button class="remove" data-remove="${extra.indexOf(x)}">${icons.Trash2} Remove overlay</button></div>`;
 return line
}
function updateList(){
 layers().forEach(registerSource);
 showPriority();
 if(base.empty){
  $('#models').innerHTML='<p class="manual limit">No files loaded. You can compare condition results without a known structure.</p>';
  $('#mix').hidden=true;updateTitle();return
 }
 const list=[base,...extra];let count=extra.filter(x=>x.visible).length+(refVisible?1:0);
 $('#mix').hidden=count<2;
 $('#models').innerHTML=list.map((x,i)=>{
  const b=i===0,on=b?refVisible:x.visible,open=b?refOpen:x.open;
  const title=b?(isDemo?(bound?'Oxygen bound':'Oxygen unbound'):x.name):x.name;
  const type=x.db?dbIdLabel(x.db):x.crystal?'X-ray · '+crystalViews[x.record][2]+' Å':b?(isDemo?refID()+' · X-ray':base.horse?'1YMB · X-ray':kindOf(x)||'Reference'):(x.demo==='calculated'?'Local estimate':x.demo==='variant'?'1MOB · Variant':x.role==='variant'?'Variant':x.role==='experimental'?'Observed':'Predicted');
  const note=b?`${type} · ${ref.protein.length} residues`:`${type} · ${fitOf(x).pairs.length}/${ref.protein.length} aligned`;
  return `<section class="layerbox"><div class="layerrow"><button class="eye" data-show="${i}" aria-label="${on?'Hide':'Show'} ${esc(title)}" title="${on?'Hide':'Show'} structure" aria-pressed="${on}">${on?icons.Eye:icons.EyeOff}</button>
  <button class="descr" aria-expanded="${open}" aria-controls="more${i}" data-details="${i}">${dotEl(b?baseColors[0]:x.color)}<div><b>${esc(title)}</b><small>${esc(note)}</small></div>${icons.ChevronDown}</button>${list.length>1?soloButton(i,title,on&&count===1):''}</div>
  ${ratingsOnModel(x)}<div class="more" id="more${i}"${open?'':' hidden'}>${infoHTML(x)}${typeof sourceButton==='function'?sourceButton(x):''}${ratingDetail(x)}</div></section>`
 }).join('');
 $('#add').disabled=extra.length>=5;$('#add').title=extra.length>=5?'Remove a supplied overlay to add another':'Add an aligned file';
 updateTitle()
}
$('#models').onclick=e=>{
 const b=e.target.closest('button');if(!b||anim||b.hasAttribute('data-rate'))return;
 if(b.dataset.original&&typeof saveSource==='function'){saveSource(b.dataset.original);return}
 const {show,details,remove,solo}=b.dataset;
 if(solo!==undefined){viewLayer(layers()[+solo]);return}
 if(b.dataset.worst!==undefined){
  const l=extra.find(x=>x.demo==='calculated');l.visible=true;refVisible=true;
  updateList();sequence();pick(ref.protein[+b.dataset.worst],{owner:base},true);
  if($('#stage').getBoundingClientRect().bottom<180)$('#stage').scrollIntoView({block:'center'});return
 }
 if(details!==undefined){
  const i=+details,open=i?extra[i-1].open=!extra[i-1].open:refOpen=!refOpen;
  b.setAttribute('aria-expanded',open);$('#more'+i).hidden=!open;return
 }
 if(show!==undefined){
  const i=+show,l=extra[i-1];
  if(i){l.visible=!l.visible;l.open=l.visible;if(!l.visible&&!extra.some(l=>l.visible))refVisible=true}
  else if(!extra.some(l=>l.visible)&&refVisible){toast('Show an overlay before hiding the reference.');return}else refVisible=!refVisible;
 }
 if(remove!==undefined){
  const old=extra.splice(+remove,1)[0];
   if(typeof removedSource==='function')removedSource(old);
  for(const l of layers())if(l.match===old)l.match=null;
  for(const r of readings)if(r.left===old||r.right===old){r.detached=true;if(r.left===old)r.left=null;if(r.right===old)r.right=null}
  if(!extra.some(l=>l.visible))refVisible=true;
  resultList()
 }
 clearPick();updateList();sequence();render.redraw();
 if(show!==undefined)$('[data-show="'+show+'"]')?.focus({preventScroll:true})
};
function chain(){return activeLayer().model.chains.get($('#chain').value)||[]}
let lastLayer=null;
function sequence(){
 const current=activeLayer();
 if(lastLayer!==current||!current.model.chains.has($('#chain').value)){
  lastLayer=current;
  $('#chain').innerHTML=[...current.model.chains.keys()].map(ch=>opt(ch,'Chain '+ch)).join('');
  $('.sequence').hidden=!current.model.chains.size;
  $('#strip').scrollLeft=0;$('#resInput').value='';
 }
 const gs=chain(),changed=current===base?extra.filter(x=>x.role==='variant'&&x.visible).flatMap(x=>fitOf(x).changes).filter(z=>z[0].chain===$('#chain').value):[];
 const marked=new Set(current===base?changed.map(z=>z[0]):current.role==='variant'?fitOf(current).changes.map(z=>z[1]):[]);
 if(current.histone&&gs[96])marked.add(gs[96]);
 if(current.switchedAA){const z=current.switchedAA;marked.add(proteinAt(current.model,z.chain,z.pos))}
 $('#resCount').textContent=gs.length+' residues';
 $('#strip').innerHTML=gs.map((g,i)=>`<button data-idx="${i}" class="${marked.has(g)?'changed':''}" aria-label="${esc(describe(g))}" title="${esc(describe(g))}" aria-pressed="${selectedFor(current)===g}">${esc(g.letter)}<small>${esc(g.pos)}</small></button>`).join('');
 $('#seqnote').innerHTML=changed.length?'Variant differences '+changed.slice(0,12).map(z=>`<button data-idx="${gs.indexOf(z[0])}">${esc(aaDif(z))}</button>`).join('')+(changed.length>12?` +${changed.length-12}`:''):'';
 refreshEditor();syncScoreStrip();refreshConfidence()
}
function clearPick(){
 pickInfo=null;refreshEditor();refreshConfidence();$('#inspect').hidden=true;$('#hover').textContent='';
 $('#strip [aria-pressed=true]')?.setAttribute('aria-pressed','false');render.redraw()
}
function pick(g,layer,autoZoom=false){
 if(anim||!g)return;
 let owner=layer.owner||base;$('#hover').textContent='';
 const m=owner.model;
 pickInfo={g,owner};const current=activeLayer(),r=selectedFor(current);
 if(r?.aa)updateEditor(r);else updateEditor(null);
 let extraText=[];if(g.aa)extraText.push(residueScore(owner,g));refreshConfidence();
 if(owner.file==='5MZP'&&owner.crystal==='a2a'&&+g.seq>=1001&&+g.seq<=1106)extraText.push('BRIL · crystallization partner');
 if(r?.aa){
  if($('#chain').value!==r.chain){$('#chain').value=r.chain;sequence()}
  for(let x of layers().filter(x=>x!==owner&&(x===base?refVisible:x.visible))){
   let z=selectedFor(x);
   if(!z)continue;
   let score=hasScore(x)?' · '+confidence(z):'';
   extraText.push(`${esc(x.name)} · ${esc(z.res+z.pos)}${score} · ΔCα ${d(g.ca.p,z.ca.p).toFixed(2)} Å`)
  }
 }
 $('#strip [aria-pressed=true]')?.setAttribute('aria-pressed','false');
 const k=r?chain().indexOf(r):-1;
 if(k>=0){let b=$('#strip').children[k];if(b){b.setAttribute('aria-pressed','true');$('#strip').scrollLeft=b.offsetLeft-$('#strip').children[0].offsetLeft-$('#strip').clientWidth/2+14}}
 let near=[];
 if(g.a.length*m.atoms.length<3200000){
  for(let h of m.all){
   if(h===g||g.aa&&h.aa&&g.chain===h.chain&&Math.abs(+g.seq- +h.seq)<=1)continue;
   let mind=16.00001;
   for(let a of g.a)for(let b of h.a){
    let dx=a.p[0]-b.p[0],dy=a.p[1]-b.p[1],dz=a.p[2]-b.p[2],s=dx*dx+dy*dy+dz*dz;
    if(s<mind)mind=s
   }
   if(mind<=16)near.push([h,Math.sqrt(mind)])
  }
  near.sort((a,b)=>a[1]-b[1])
 }
 const closest=near.slice(0,3).map(([z,n])=>`${z.chain} ${z.res} ${z.pos} · ${n.toFixed(1)} Å`).join(' / ');
 $('#inspect').innerHTML=`<div class="pair"><strong>${esc(describe(g))}</strong><button id="unpick" aria-label="Close selection">${icons.X}</button></div><div class="dim">${esc(owner===base&&isDemo?refID():owner.name)}${closest?` · Nearby atoms within 4 Å<br>${esc(closest)}`:''}</div>${extraText.length?extraText.join('<br>')+'<br>':''}<button id="zoomSel">${icons.Crosshair} Focus here</button>`;
 $('#inspect').hidden=false;$('#unpick').onclick=clearPick;
 $('#zoomSel').onclick=()=>render.target(g.ca?.p||mean(g.a.map(a=>a.p)),g.aa?8:9);
 if(autoZoom)$('#zoomSel').click();render.redraw()
}
$('#chain').onchange=()=>{clearPick();$('#strip').scrollLeft=0;sequence()};
$('.sequence').onclick=e=>{
 const b=e.target.closest('[data-idx]');if(!b)return;
 const g=chain()[+b.dataset.idx];
 pick(g,{owner:activeLayer()},!!b.closest('#seqnote'))
};
$('#find').onsubmit=e=>{
 e.preventDefault();const q=$('#resInput').value.trim().toUpperCase();
 const g=chain().find(g=>[g.pos,g.letter+g.pos,g.res+g.pos].map(v=>v.toUpperCase()).includes(q));
 if(g){pick(g,{owner:activeLayer()},true)}else toast('No matching position in this chain.')
};
$('#previous').onclick=()=>$('#strip').scrollBy({left:-$('#strip').clientWidth*.8,behavior:motionOff()?'auto':'smooth'});
$('#next').onclick=()=>$('#strip').scrollBy({left:$('#strip').clientWidth*.8,behavior:motionOff()?'auto':'smooth'});
$('#blend').oninput=blend;
$('#whole').onclick=()=>reset(false);
$('#plus').onclick=()=>render.magnify(1.3);$('#minus').onclick=()=>render.magnify(1/1.3);
$('#reset').onclick=()=>reset(true);
$('#expand').onclick=()=>{
 full=!full;document.body.classList.toggle('full',full);$('#expand').innerHTML=full?icons.Minimize:icons.Maximize;
 $('#expand').title=full?'Exit expanded view':'Expand model';$('#expand').setAttribute('aria-label',$('#expand').title)
};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')){if(full)$('#expand').click();else clearPick()}});
let ligandIdx=0;
$('#focus').onclick=()=>{
 const current=activeLayer(),groups=current.model.other,fixed=current===base&&(isDemo||base.horse);
 if(anim||!groups.length)return;
 if(current===base&&base.poseGroup)return focusPose();
 const g=fixed?groups.find(g=>g.res==='HEM'):groups[ligandIdx++%groups.length];
 clearPick();render.target(g.by.get('FE')?.p||mean(g.a.map(a=>a.p)),fixed?10:9);
 if(!fixed)pick(g,{owner:current})
};
$('#play').onclick=()=>changeState(!bound,true);$('#oxy').onclick=()=>changeState(true);$('#deoxy').onclick=()=>changeState(false);
function pressure(){
 const v=+$('#pressure').value,percent=100*v/(v+selectedAssay().p50),delta=percent-50;
 $('#pressureValue').textContent=v.toFixed(2)+' mmHg';$('#pressure').style.setProperty('--pct',(100*v/3)+'%');
 $('#frac').textContent=percent.toFixed(1)+'%';$('#fill').style.width=percent+'%';
 $('#direction').textContent=Math.abs(delta)<.001?'At the measured half-saturation pressure.':`${delta>0?'Up':'Down'} ${Math.abs(delta).toFixed(1)} percentage points from 50% at ${selectedAssay().p50.toFixed(2)} mmHg.`;
 $('#pressure').setAttribute('aria-valuetext',v.toFixed(2)+' mmHg, estimate '+percent.toFixed(1)+'% saturated');describeSupport()
}
function updateJoint(){
 const t=$('#temp').value,p=$('#ph').value,medium=$('#medium').value.trim(),outside=!isDemo||t===''||p===''||+t!==25||+p!==selectedAssay().ph||unmatchedMedium(medium);
 $('#limited').textContent=outside?'Shape and function at these settings were not evaluated.'+(isDemo?' The oxygen estimate stays at '+selectedAssay().setting+'.':''):'The oxygen estimate is for this temperature and pH in the measured study medium. Other environments were not evaluated.';
 describeSupport();
 const bohr=$('#bohr'),supported=!!(isDemo&&p!==''&&+p<7&&+p>=0&&t!==''&&[0,25,37].includes(+t)&&!unmatchedMedium(medium));
 bohr.hidden=!supported;
 bohr.innerHTML=supported?`<b>Separate observation · Function</b><p>In a sperm whale study at ${+t} °C, oxygen affinity ${+t===0?'increased below pH 7':+t===37?'decreased below pH 7':'showed no detectable pH dependence'}. This is a study-level trend. The magnitude at your chosen pH is unknown.</p>${link('https://pubmed.ncbi.nlm.nih.gov/31920/','La Mar et al. (1978)')}`:'';
 $('#unsupported').hidden=!outside&&readings.length===0;
 $('#unsupported').textContent='Joint effect unsupported. '+(outside&&isDemo?'The estimate remains assay-specific.':'Each result applies separately.');
 updateEffects(t,p,medium)
}
$('#assayChoice').onchange=()=>chooseAssay($('#assayChoice').value,true);
$('#pressure').oninput=pressure;$('#half').onclick=()=>{$('#pressure').value=selectedAssay().p50;pressure()};
for(let q of ['#temp','#ph','#medium'])$(q).oninput=updateJoint;
function confirmReplace(fn){
 $('#replace').showModal();$('#confirm').onclick=()=>{$('#replace').close();fn()}
}
$('#restore').onclick=()=>confirmReplace(example);
$('#guide').onclick=()=>{$('#help').showModal();deviceReport()};
$$('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
let fileData=null,pending=0;
function openFiles(overlay){
 if(!overlay||base?.empty)return promptStart.pick(!!overlay&&!!base?.empty);
 $('#importForm').reset();fileData=null;pending++;$('#fileError').textContent='';
 $('#filetip').textContent='Select a PDB or mmCIF';$('#fileinfo').textContent='PDB or mmCIF · up to 12 MB';
 configureImport();
}
async function readStructureFile(file){
 if(file.size>12000000)bad('Choose a file up to 12 MB.');
 const src=await file.text(),m=structure(src);
 if(m.protein.length>5000)bad('This viewer supports up to 5,000 Cα positions per file.');
 return {file:file.name,src,m}
}
$('#file').onchange=async e=>{
 let file=e.target.files?.[0],id=++pending;
 fileData=null;$('#import').disabled=true;$('#fileError').textContent='';
 if(!file){updateRole();return}
 $('#filetip').textContent=file.name;$('#fileinfo').textContent='Reading locally…';
 try{
  const {src,m}=await readStructureFile(file);if(id!==pending)return;
  $('#fileinfo').textContent=`${m.members.length>1?m.members.length+' models · ':''}${m.protein.length} Cα positions · ${m.other.length} other groups · ${m.atoms.length} heavy atoms read`;
  $('#mc').innerHTML=opt('','Automatic')+[...m.chains.keys()].map(ch=>opt(ch,ch)).join('');
  fileData={file:file.name,src,m};updateRole()
 }catch(e){
  if(id!==pending)return;
  $('#fileError').textContent=e.message;$('#fileinfo').textContent='Choose another file.'
 }
};
$('#files').onclose=()=>{if($("#files").open)return;pending++;fileData=null;$('#file').value=''};
