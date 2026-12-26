// Only the exact structure owning a local score can display it.
// Full-atom input snapshots are taken after the rigid registration, before display.
const localSources=new WeakMap();
const plddtScale=[
 {name:'Very high',color:'#0053d6',range:'>90'},
 {name:'Confident',color:'#65cbf3',range:'70–90'},
 {name:'Low',color:'#ffdb13',range:'50–<70'},
 {name:'Very low',color:'#ff7d45',range:'<50'},
 {name:'Unknown',color:'#a4afbd',range:'No score'}
].map(s=>({...s,rgb:rgb(s.color)}));
function localBand(v){
 return !Number.isFinite(v)||v<0||v>100?4:v>90?0:v>=70?1:v>=50?2:3
}
function registerSource(x){
 if(!x?.model||localSources.has(x))return x;
 const m=x.model;
 const saved=(x.demo==='repository'&&x.verifiedAF===true&&x.db?.type==='af')||x.demo==='af'||(x.demo==='histone'&&!!x.histone);
 const declared=x.plddt===true&&['tool','predicted'].includes(x.role);
 if(!(saved||declared)||x.demo==='calculated'||x.vina||x.ligandKey||x.modified||!m.protein.length)return x;
 if(m.protein.some(g=>localBand(g.ca?.b)===4))return x;
 const scores=new Map(m.protein.map(g=>[g,g.ca.b]));
 const positions=new Float64Array(3*m.atoms.length);
 m.atoms.forEach((a,i)=>positions.set(a.p,3*i));
 localSources.set(x,{m,scores,positions,labels:m.protein.map(g=>g.k+'|'+g.res),saved});
 return x
}
function sourceFor(x){
 const o=localSources.get(x);
 if(!o||o.invalid||x.modified||o.m!==x.model)return null;
 const m=x.model;
 if(m.atoms.length*3!==o.positions.length||m.protein.length!==o.labels.length||
    m.protein.some((g,i)=>o.labels[i]!==g.k+'|'+g.res||o.scores.get(g)!==g.ca?.b)||
    m.atoms.some((a,i)=>o.positions[i*3]!==a.p[0]||o.positions[i*3+1]!==a.p[1]||o.positions[i*3+2]!==a.p[2])){
  o.invalid=true;return null
 }
 return o
}
const hasScore=x=>!!sourceFor(x);
// Experimental support is provenance, never a value on the prediction scale.
const experimentalMark={name:'Experimental',color:'#13b79b',rgb:rgb('#13b79b')};
const measuredSource=Object.freeze({experimental:true});
function observation(x){
 if(!x||x.modified||x.vina||x.demo==='calculated'||x.role==='predicted'||x.role==='tool'||x.db&&x.db.type!=='pdb')return null;
 if(x.db?.type==='pdb'){
  const a=x.db,method=a.method||'';
  const kind=/NMR/i.test(method)?'NMR':/X[- ]?RAY/i.test(method)?'X-ray':/ELECTRON MICROSCOPY|cryo[- ]?EM/i.test(method)?'EM':/NEUTRON/i.test(method)?'Neutron':'';
  return {id:a.id,method:kind,resolution:kind!=='NMR'&&+a.resolution>0&&+a.resolution<1000?+a.resolution:null}
 }
 if(x.crystal&&typeof crystalViews!=='undefined'&&crystalViews[x.record]){
  const [id,,r]=crystalViews[x.record];return {id,method:'X-ray',resolution:+r||null}
 }
 const demo=typeof base!=='undefined'&&x===base&&isDemo;
 const id=demo?refID():x.horse?'1YMB':x.demo==='variant'||x.variantReference?'1MOB':x.ligandKey?x.file:'';
 if(id)return {id,method:'X-ray',resolution:typeof records!=='undefined'?Number(records[id]?.match(/^REMARK +2 RESOLUTION\.\s+([\d.]+)\s+ANGSTROMS/m)?.[1])||null:null};
 if(['observed','experimental'].includes(x.role))return {declared:true}
 return null
}
function evidenceText(info,short=false){
 if(info.declared)return 'Experimental · User label';
 const resolution=info.resolution?info.resolution.toFixed(2)+' Å':'';
 return ['Experimental',short&&resolution?'':info.method,resolution].filter(Boolean).join(' · ')
}
function visualSource(x){
 return sourceFor(x)||(observation(x)?measuredSource:null)
}
let colorConfidence=false;
function colorForLocal(source,g){return source===measuredSource?experimentalMark.rgb:plddtScale[localBand(source?.scores.get(g))].rgb}
function residueScore(x,g){
 const info=observation(x);
 if(info)return '<span class="resScore"><i style="--mark:'+experimentalMark.color+'"></i>'+evidenceText(info)+'</span>';
 const v=sourceFor(x)?.scores.get(g),b=plddtScale[localBand(v)];
 return '<span class="resScore"><i style="--mark:'+b.color+'"></i>'+(v==null?'Local confidence unknown':'pLDDT '+v.toFixed(1)+'/100 · '+b.name)+'</span>'
}
function refreshConfidence(){
 const box=$('#confidenceRow');if(!box||!base)return;
 const layer=pickInfo?.owner||activeLayer(),g=pickInfo?.g;
 box.hidden=!!base.empty||!layer?.model?.protein?.length;
 if(box.hidden)return;
 const src=anim?null:sourceFor(layer),isResidue=g?.aa;
 const values=src&&(isResidue?[src.scores.get(g)]:[...src.scores.values()]);
 const number=values?.length?values.reduce((a,b)=>a+b,0)/values.length:null;
 const observed=!anim&&!src?observation(layer):null;
 const band=observed?experimentalMark:plddtScale[localBand(number)];
 const toggle=$('#localColors');
 toggle.setAttribute('aria-pressed',String(colorConfidence));
 const el=$('#scoreValue');
 const label=isResidue?g.res+' '+g.pos:'Mean';
 el.textContent=observed?evidenceText(observed,true):number==null?(anim?'Illustration · Unrated':'Unknown'):label+' pLDDT '+number.toFixed(1)+'/100';
 el.title=observed?evidenceText(observed)+(observed.declared?' · Source supplied by you':' · Local precision varies'):number==null?'No applicable local score':(src.saved?'AlphaFold DB':'File-declared pLDDT')+' · '+(isResidue?band.name:values.length+' residues');
 el.style.setProperty('--mark',band.color);
 const list=$('#colorKey');list.hidden=!colorConfidence;
 if(colorConfidence){
  const shown=layers().filter(x=>x===base?refVisible:x.visible);
  const hasExperimental=!anim&&shown.some(observation);
  const justExperimental=hasExperimental&&shown.every(observation);
  const bands=$('#colorBands');
  bands.innerHTML=(hasExperimental?'<span class="experimentKey"><i style="--mark:'+experimentalMark.color+'"></i>Experimental</span>':'')+
   (justExperimental?'<span class="experimentScope">'+(observed?.declared?'User label':observed?.method||'Observed sample')+' · Local precision varies</span>':plddtScale.map(s=>'<span title="'+s.range+'"><i style="--mark:'+s.color+'"></i>'+s.name+'</span>').join(''))
  if(src)bands.insertAdjacentHTML('beforeend','<span class="experimentScope">pLDDT measures local confidence. Domain positions can vary.</span>');
 }
 const available=layers().find(x=>x!==layer&&x.demo==='af'&&hasScore(x));
 $('#showScored').hidden=!colorConfidence||!available||!!src||!!anim;
 $('#showScored').onclick=()=>{if(available)viewLayer(available)};
 $('#layerStamp').hidden=!colorConfidence||!!anim||!!observed;
 $('#layerStamp').textContent=(layer===base&&isDemo?refID():layer.name)+(src&&!src.saved?' · File-declared':'');
 $('#legend').hidden=colorConfidence;
 if(colorConfidence&&extra.some(x=>x.visible)&&(refVisible||extra.filter(x=>x.visible).length>1)){
  $('#layerStamp').textContent+=' · Overlay';$('#mix').hidden=true
 }
}
function syncScoreStrip(){
 const x=activeLayer(),src=colorConfidence&&!anim?sourceFor(x):null,observed=colorConfidence&&!anim&&observation(x),gs=chain();
 for(const btn of $('#strip').children){
  const g=gs[+btn.dataset.idx],v=src?.scores.get(g),band=observed?experimentalMark:plddtScale[localBand(v)];
  const title=describe(g)+(colorConfidence?' · '+(observed?'Experimental':v==null?'Unknown':'pLDDT '+v.toFixed(1)+' · '+band.name):'');
  btn.title=title;btn.setAttribute('aria-label',title);
  if(colorConfidence)btn.style.setProperty('--mark',band.color);else btn.style.removeProperty('--mark')
 }
 $('#strip').classList.toggle('showConfidence',colorConfidence)
}
function confidenceEvents(){
 $('#localColors').onclick=()=>{
  colorConfidence=!colorConfidence;refreshConfidence();syncScoreStrip();
  if(!colorConfidence)updateList();
  render.redraw()
 };
}
confidenceEvents();
