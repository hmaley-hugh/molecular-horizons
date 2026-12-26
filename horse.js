function loadHorse(){
 cancelMotion();isDemo=false;states=null;ref=structure(records['1YMB']);
 base={name:'Horse myoglobin',model:ref,horse:true};
 extra=[];readings=[];refVisible=true;refOpen=false;pickInfo=null;ligandIdx=0;
 initReference()
}
function updateSystem(){
 $('#system').value=base.db?'public':base.crystal|| (base.histone?'histone':base.vina||base.ligandKey?'loaded':base.horse?'horse':isDemo?'whale':base.variantReference?'variant':'file');
 $('#horseButtons').hidden=$('#foldResults').hidden=!base.horse;
 $('.joint').hidden=!!base.horse;
 if(base.horse){resetLab('thermal');$('#science50').open=false}
}
$('#system').onchange=e=>{
 const id=e.target.value;
 const target=Object.hasOwn(crystalSets,id)?()=>viewCrystalStudy(id,crystalSets[id].keys[0]):e.target.value==='histone'?()=>loadH3():e.target.value==='horse'?loadHorse:example;
 e.target.value=base.db?'public':base.crystal|| (base.histone?'histone':base.vina||base.ligandKey?'loaded':base.horse?'horse':isDemo?'whale':base.variantReference?'variant':'file');
 if(extra.some(x=>!x.demo)||readings.length||!isDemo&&!base.horse)confirmReplace(target);
 else target()
};
function updateCompute(){
 if(!base.horse)return;
 const l=extra.find(x=>x.demo==='calculated');
 $('#compute').innerHTML=icons.Layers+(l?(l.visible?'Hide calculation':'Show calculation'):'Calculate Cα trace');
 $('#compute').disabled=!l&&extra.length>=5;
 $('#compute').title=l?'Show or hide the calculated Cα trace':'Calculate the horse myoglobin Cα trace using two homologs'
}
$('#compute').onclick=()=>{
 if(!base.horse)return;
 const i=extra.findIndex(x=>x.demo==='calculated');
 if(i!==-1){$('[data-show="'+(i+1)+'"]').click();return}
 if(extra.length>=5)return toast('Remove a supplied overlay to make room.');
 try{
  const computed=horseTrace(),test=compareHorse(computed,ref);
  const layer={model:computed.draw,role:'tool',demo:'calculated',color:overlays.find(c=>extra.every(l=>l.color!==c)),name:'Calculated Cα trace',visible:true,open:true,fit:test.f,fits:[test.f],stats:test,identities:computed.identities};
  extra.unshift(layer);refVisible=true;clearPick();updateList();sequence();render.redraw()
 }catch(e){toast(e.message)}
};
function calculatedDetails(x){
 let {scores:s,errs,largest}=x.stats;
 return `${tag('Shape')}${tag('Template estimate','warm')}
 <p>Across 153 positions, this calculated trace differs from 1YMB by <b>${s.full.toFixed(2)} Å RMSD</b>. Confidence is uncalibrated.</p>
 <button class="inspectMiss" type="button" data-worst="${largest}">${icons.Crosshair} Largest miss · ${esc(ref.protein[largest].res)} ${largest+1} · ${errs[largest].toFixed(2)} Å</button>
 <details><summary>Compare with each template</summary>
 <p>On positions 1–151 the two-template trace scored ${s.predicted.toFixed(3)} Å. Pig alone scored ${s.pig.toFixed(3)} Å and sperm whale alone scored ${s.whale.toFixed(3)} Å. Lower is better. The simpler pig template was slightly closer.</p>
 <p>Positions 152 and 153 only have pig coverage. The source reports a high displacement factor at 153. End-of-chain variability could contribute to the error. This single crystal comparison cannot establish why.</p>
 <p>Calculated locally from ${link('https://www.uniprot.org/uniprotkb/P68082/entry','P68082')} and two chain A templates, pig ${pdb('1MYG')} (${x.identities[0]}/153 identical) and sperm whale ${pdb('1A6K')} (${x.identities[1]}/151). Local sequence agreement sets the weights. Short-distance restraints preserve trace geometry. The horse crystal is used only to align and score the result.</p>
 <p>One known fold. No side chains, ligand placement, new-sequence folding or prediction of environmental changes in atomic positions.</p></details>`
}
let mode50='thermal',anchor50;
function resetLab(kind){
 mode50=kind;
 const heat=kind==='thermal',range=domains[kind];
 $$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===kind));
 $('#variable').textContent=heat?'Temperature':'Urea concentration';
 const bar=$('#labSlider');bar.min=range[0];bar.max=range[1];bar.step='.01';bar.value=heat?70:4.5;
 bar.setAttribute('aria-label',heat?'Temperature in degrees Celsius':'Urea concentration in molar');
 $('#labelOne').textContent=heat?'PEG 400 · mg/mL':'pH';
 $('#labelTwo').textContent=heat?'Ethylene glycol · mg/mL':'Ficoll 70 · mg/mL';
 $('#labStart').textContent=range[0]+' '+range[2];$('#labEnd').textContent=range[1]+' '+range[2];
 const options=arr=>arr.map(n=>opt(n,n)).join('');
 $('#varOne').innerHTML=options(heat?[0,50,300]:[6,7,8]);
 $('#varTwo').innerHTML=options(heat?[0,50,300]:[0,100,200,300]);
 $('#varOne').value=heat?0:7;$('#varTwo').value=heat?300:200;
 $('#readout').textContent=heat?'409 nm · pH 7':'222 nm · 25 °C';
 $('#study50').href=labData[kind].url;$('#study50').textContent=heat?'Parray et al. ↗':'Nasreen et al. ↗';
 anchor50={kind,i:heat?0:7,j:0,x:+bar.value};showLab()
}
function labSetting(){return {kind:mode50,i:+$('#varOne').value,j:+$('#varTwo').value,x:+$('#labSlider').value}}
const fmtPct=n=>n<.05?'<0.1%':n>99.95?'>99.9%':n.toFixed(1)+'%';
function labDescription(c){
 return c.kind==='thermal'?`${c.x} °C · PEG ${c.i} + EG ${c.j} mg/mL`:`${c.x} M urea · pH ${c.i} · Ficoll ${c.j} mg/mL`
}
function chart(c,anchor){
 const [lo,hi,unit]=domains[c.kind],heat=c.kind==='thermal';
 const X=n=>31+239*(n-lo)/(hi-lo),Y=n=>7+(100-n)*.72;
 const num=n=>n.toFixed(2);
 const path=(r,stroke,dash='')=>{
  let points=[];
  for(let i=0;i<=160;i++){
   const x=lo+(hi-lo)*i/160;
   points.push(num(X(x))+','+num(Y(signal(r.kind,r.i,r.j,x))))
  }
  return `<polyline points="${points.join(' ')}" fill="none" stroke="${stroke}" stroke-width="2.2" ${dash} stroke-linejoin="round"/>`
 };
 const base=measurement(anchor),a=measurement(c);
 const tick=(x,txt)=>`<text x="${X(x)}" y="94" text-anchor="middle">${txt}</text>`;
 return `<svg viewBox="0 0 289 99" width="100%" role="img" aria-label="Fitted native-like signal versus ${heat?'temperature':'urea'}. Current ${fmtPct(a.value)}, baseline ${fmtPct(base.value)}.">
 <g font-size="9.5" font-family="Inter, sans-serif" fill="#526784">${[0,50,100].map(t=>`<text x="26" y="${Y(t)+3.5}" text-anchor="end">${t}%</text><path d="M31 ${Y(t)}H270" stroke="#ccdaf1" stroke-width=".8"/>`).join('')}${tick(lo,lo)}${tick(hi,hi+' '+unit)}${tick(heat?60:4.25,heat?'60':'4.25')}</g>
 ${path(anchor,'#7285a4','stroke-dasharray="4 3"')}${path(c,'#215ce3')}
 <line x1="${X(c.x)}" x2="${X(c.x)}" y1="7" y2="79" stroke="#3772eb" opacity=".45"/>
 <circle cx="${X(anchor.x)}" cy="${Y(base.value)}" r="3.4" stroke="#697e9e" fill="white" stroke-width="1.8"/>
 <circle cx="${X(c.x)}" cy="${Y(a.value)}" r="4.3" stroke="white" fill="#215ce3" stroke-width="1.75"/></svg>`
}
function showLab(){
 describeSupport();
 const c=labSetting(),val=measurement(c),baseVal=measurement(anchor50),heat=c.kind==='thermal';
 const [lo,hi,unit]=domains[c.kind],slider=$('#labSlider');
 $('#labValue').textContent=c.x+' '+unit;slider.style.setProperty('--pct',100*(c.x-lo)/(hi-lo)+'%');
 $('#baseline').textContent='Baseline · '+labDescription(anchor50);
 $('#pin').disabled=$('#midpoint').disabled=!val;
 $('#warning50').hidden=false;
 if(!val){
  slider.setAttribute('aria-valuetext',c.x+' '+unit+' · Not evaluated');$('#native').textContent='—';$('#delta').textContent='Not evaluated. These settings have no joint measurement.';$('#plot').innerHTML='';$('.curveKey').hidden=true;
  $('#warning50').textContent='Select a measured combination. No other curve has been substituted.';
  $('#midpoint').textContent='No fit';$('#paper50').textContent='No matching row in the source table.';return
 }
 const row=val.row,change=deltaValue(c,anchor50),terms=labData[c.kind],value=fmtPct(val.value);
 const alert=heat&&(c.i>0||anchor50.i>0);
 $('#native').textContent=value;
 slider.setAttribute('aria-valuetext',`${c.x} ${unit}. Native-like signal ${value}.`);
 $('#midpoint').textContent=(heat?'Tₘ ':'Cₘ ')+row[2].toFixed(2)+' '+unit;
 $('#warning50').hidden=!alert;
 $('#warning50').textContent=alert?'Heating only. With PEG, refolding was incomplete or absent. This signal cannot establish equilibrium occupancy.':'';
 $('#delta').textContent=Math.abs(change)<.05?`Within 0.05 percentage points of the ${fmtPct(baseVal.value)} baseline.`:`${Math.abs(change).toFixed(1)} percentage points ${change>0?'higher':'lower'} than the ${fmtPct(baseVal.value)} baseline.`;
 $('#plot').innerHTML=chart(c,anchor50);$('.curveKey').hidden=false;
 const limits=heat?`The fitted heating curve uses a constant enthalpy near the midpoint. PEG means PEG 400 and EG means ethylene glycol. Without PEG the authors observed over 90% reversibility. With PEG alone the process was irreversible. Mixtures showed partial recovery.`:`The reversible two-state fit uses the tabulated free energy and midpoint, with a linear dependence on urea. The signal tracks secondary structure. It cannot identify a specific conformation.`;
 const par=heat?'ΔHₘ':'ΔG°',signalText=heat?'heat-induced change in the heme signal':'loss of circular dichroism during unfolding';
 $('#paper50').innerHTML=`<p>${esc(terms.sample)} The estimate reconstructs the ${signalText} using published fit parameters. The scale runs from the denatured signal (0%) to the native signal (100%). Differences use unrounded values.</p><p>${esc(terms.cite)} ${heat?'Tₘ':'Cₘ'} = ${row[2].toFixed(2)} ± ${row[3].toFixed(2)} ${unit}. ${par} = ${row[4].toFixed(2)} ± ${row[5].toFixed(2)} kcal/mol.</p>
 <p><b>Parameter sensitivity</b> · ${esc(fmtPct(val.lo))} to ${esc(fmtPct(val.hi))} when each input moves by its reported mean error. These errors come from triplicates. The range has no calibrated probability coverage.</p>
 <p>${limits} No combined heat and urea model, cell response or binding rate was tested.</p>`
}
$('#varOne').onchange=$('#varTwo').onchange=$('#labSlider').oninput=showLab;
$$('[data-mode]').forEach(b=>b.onclick=()=>{if(b.dataset.mode!==mode50)resetLab(b.dataset.mode)});
$('#pin').onclick=()=>{if(measurement(labSetting())){anchor50=labSetting();showLab()}};
$('#revert').onclick=()=>resetLab(mode50);
$('#midpoint').onclick=()=>{let row=measurement(labSetting())?.row;if(row){$('#labSlider').value=row[2];showLab()}};
// Private in-session interaction check. Never transmit or store events.
const mobileCheck={drag:false,pinch:false,pick:false,range:false};
function deviceReport(){
 const mark=v=>v?'Received':'Pending';
 $('#deviceReport').innerHTML='<p><b>'+window.innerWidth+' × '+window.innerHeight+' CSS px</b> · '+(document.body.scrollWidth<=window.innerWidth?'Fits screen':'Check page width')+'</p>'+
 '<p>Touch rotation · '+mark(mobileCheck.drag)+'<br>Pinch zoom · '+mark(mobileCheck.pinch)+'<br>Tap to inspect · '+mark(mobileCheck.pick)+'<br>Slider input · '+mark(mobileCheck.range)+'</p><p>These indicators track interaction only. A physical-device test requires that device.</p>'
}
for(let q of ['#labSlider','#pressure'])$(q).addEventListener('input',()=>mobileCheck.range=true);
