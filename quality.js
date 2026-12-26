// Empirical test performance belongs to one output and one endpoint. It is never
// a probability assigned by this viewer, or inferred from structure agreement.
function rateNumber(q){
 if(q>0&&q<.0005)return '<0.1%';
 if(q<1&&q>.9995)return '>99.9%';
 return Number((100*q).toFixed(1))+'%'
}
function rateStats(b){
 const n=b.total,k=b.success,p=k/n,z=1.959963984540054,z2=z*z;
 const c=(p+z2/(2*n))/(1+z2/n);
 const h=z*Math.sqrt(p*(1-p)/n+z2/(4*n*n))/(1+z2/n);
 return {pct:rateNumber(p),lo:rateNumber(k?Math.max(0,c-h):0),hi:rateNumber(k<n?Math.min(1,c+h):1)}
}
function rateBadge(x,caption=''){
 const b=x.validation,idx=readings.indexOf(x),id=idx>=0?'r'+idx:'s'+layers().indexOf(x);
 const scope=idx>=0?'Response':'Shape',name=idx>=0?x.tool:x.name;
 const label=b?rateStats(b).pct+' · '+b.success+'/'+b.total+' tests':'Unrated';
 const title=b?scope+' test pass rate · '+b.criterion:scope+' accuracy unknown. Attach a comparable benchmark.';
 if(x.demo)return `<span class="rating" title="No matched performance benchmark">Unrated</span>`;
 return `<button type="button" class="rating${b?' rated':''}" data-rate="${id}" title="${esc(title)}" aria-label="${esc(scope+' reliability for '+name+' · '+label)}">${esc(caption+label)}</button>`
}
function ratingDetail(x){
 const b=x.validation;
 if(!b)return '';
 const {pct,lo,hi}=rateStats(b);
 return `<details class="accuracy"><summary>How reliable is this result?</summary><p><b>${esc(pct)}</b> met the test (${b.success} of ${b.total}). The 95% Wilson interval for that pass rate is ${esc(lo)} to ${esc(hi)}.</p>
 <p>${esc(b.criterion)}<br>${esc(b.scope)}<br>Source · ${esc(b.study)}</p><p>User-supplied benchmark. The interval assumes independent comparable tests. This individual result has no calibrated probability.</p></details>`
}
function ratingsOnModel(x){
 const list=readings.filter(r=>r.right===x&&r.kind==='Predicted');
 if(kindOf(x)!=='Predicted')return '';
 const linked=list.map(r=>`<div class="linkedRating"><span>${esc(r.condition+' '+shortNum(r.a)+' → '+shortNum(r.b))}</span>${rateBadge(r,'Change · ')}</div>`).join('');
 const scores=hasScore(x)?x.model.protein.map(g=>g.ca.b).filter(v=>v!=null):[];
 const meanScore=scores.length?'<span class="localScore" title="Mean local confidence. This is separate from condition accuracy.">Mean pLDDT '+(scores.reduce((n,v)=>n+v,0)/scores.length).toFixed(1)+'/100</span>':'';
 return `<div class="modelRates"><span>${x.vina?'Pose':'Shape'}</span>${rateBadge(x)}${meanScore}${linked}</div>`
}
let benchmarkFor=null;
function openBenchmark(x){
 if(!x||x.demo)return;
 benchmarkFor=x;
 const form=$('#benchForm'),response=readings.includes(x);
 form.reset();$('#benchError').textContent='';
 $('#benchTitle').textContent=response?x.tool+' · '+x.metric:fileLabel(x);
 $('#benchScope').textContent=response?`Change in ${x.metric} (${x.unit}) as ${x.condition} goes from ${shortNum(x.a)} to ${shortNum(x.b)}. ${x.setup||''}`:'Structural accuracy for this file. For an environmental change, attach the benchmark to the paired result instead.';
 $('#forgetBench').hidden=!x.validation;
 if(x.validation){
  for(const [k,v] of Object.entries(x.validation))form.elements.namedItem(k).value=v;
 }
 previewRate();$('#validation').showModal()
}
function previewRate(){
 const form=$('#benchForm'),a=form.elements.namedItem('success'),b=form.elements.namedItem('total'),n=+b.value,k=+a.value;
 const ok=a.value!==''&&b.value!==''&&Number.isSafeInteger(n)&&Number.isSafeInteger(k)&&n>=1&&n<=1e8&&k>=0&&k<=n;
 $('#benchPreview').textContent=ok?`Test pass rate ${rateStats({total:n,success:k}).pct} · ${k} of ${n} independent cases. Individual confidence is unknown.`:'Unrated · No valid test counts yet.'
}
function closeBenchmark(b){
 benchmarkFor.validation=b;benchmarkFor=null;
 $('#validation').close();updateList();resultList()
}
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-rate]');if(!t)return;
 const id=t.dataset.rate;
 openBenchmark((id[0]==='r'?readings:layers())[+id.slice(1)])
});
$('#benchForm').oninput=previewRate;
$('#forgetBench').onclick=()=>closeBenchmark(null);
$('#benchForm').onsubmit=e=>{
 e.preventDefault();
 const b=Object.fromEntries([...new FormData(e.currentTarget)].map(([k,v])=>[k,v.trim()]));
 if(Object.values(b).some(x=>!x))return $('#benchError').textContent='Provide the criterion, tested scope and source.';
 b.success=+b.success;b.total=+b.total;
 if(![b.success,b.total].every(Number.isSafeInteger)||b.success<0||b.total<1||b.total>1e8||b.success>b.total)return $('#benchError').textContent='Correct cases must be between zero and the total number of cases.';
 if(!$('#benchCheck').checked)return;
 closeBenchmark(b)
};
