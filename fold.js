// The only target is mature equine myoglobin (UniProt P68082, without initiator).
// The two templates are immutable records packaged by build.py. No file inputs.
// Generate all Cα positions in the pig reference frame, before comparison with 1YMB.
function horseTrace(){
 const pig=structure(records['1MYG']),whale=structure(records['1A6K']);
 const seq=horseSequence;
 if(seq.length!==153||pig.protein.length!==153||whale.protein.length!==151)bad('Reference inputs do not cover the expected positions.');
 const A=pig.protein,B=whale.protein;
 for(let g of A.concat(B))if(g.chain!=='A'||g.ic)bad('Unexpected template chain or insertion.');
 if(A.some((g,i)=>+g.seq!==i+1)||B.some((g,i)=>+g.seq!==i+1))bad('Unexpected template indexing.');
 const reg=align(pig,whale);
 const localErrors=(arr,i)=>{
  let n=0;
  for(let j=Math.max(0,i-4);j<=Math.min(i+4,150);j++)if(arr[j].letter!==seq[j])n++;
  return n
 };
 const w=A.map((_,i)=>{
  if(i>=151)return 0;
  const a=1/(1+localErrors(A,i)),b=1/(1+localErrors(B,i));
  return b/(a+b)
 });
 const a=A.map(g=>g.ca.p),b=B.map(g=>g.ca.p);
 const anchors=a.map((p,i)=>i<151?mix(p,b[i],w[i]):p.slice());
 const xyz=anchors.map(p=>p.slice());
 // Restrict the estimate to the immediate geometry of the source traces.
 // Both terms below are in Å². They are geometric restraints, not energies.
 const restraints=[];
 for(let i=0;i<153;i++)for(let span of [1,2,3]){
  const j=i+span;if(j>=153)continue;
  const q=j>=151?0:(w[i]+w[j])/2;
  const target=(1-q)*d(a[i],a[j])+(q?q*d(b[i],b[j]):0);
  restraints.push([i,j,target,[0,16,2,1][span]]);
 }
 for(let iter=0;iter<140;iter++){
  const slope=xyz.map((pt,i)=>sub(pt,anchors[i]));
  for(const [i,j,t,c] of restraints){
   const delta=sub(xyz[i],xyz[j]),len=mag(delta),step=mul(delta,c*(len-t)/len);
   slope[i]=add(slope[i],step);slope[j]=sub(slope[j],step)
  }
  for(let i=0;i<153;i++)xyz[i]=sub(xyz[i],mul(slope[i],.012))
 }
 const mapped=Object.fromEntries(Object.entries(residues).filter(([k])=>k!=='MSE').map(([k,v])=>[v.slice(-1),k]));
 const ca=xyz.map((p,i)=>{
  let n=String(i+1);
  return 'ATOM  '+n.padStart(5)+'  CA  '+mapped[seq[i]]+' A'+n.padStart(4)+'    '+p.map(v=>v.toFixed(3).padStart(8)).join('')+'  1.00  0.00           C';
 }).join('\n');
 const draw=structure(ca);
 if(draw.protein.map(g=>g.letter).join('')!==seq)bad('Mature myoglobin sequence mismatch.');
 return {draw,pig,whale,agreement:reg.rms,identities:[A,B].map(v=>v.filter((g,i)=>g.letter===seq[i]).length),w}
}
// Scoring begins after the full candidate is computed. Rigid placement only.
function compareHorse(model,reference){
 const f=align(reference,model.draw);
 if(f.changes.length||f.pairs.length!==153)bad('Reference sequence mismatch.');
 const errs=f.pairs.map(([r,g])=>d(r.ca.p,g.ca.p));
 const common=xyz=>Math.sqrt(xyz.slice(0,151).reduce((s,[r,g])=>s+d(r.ca.p,g.ca.p)**2,0)/151);
 const checks=[model.pig,model.whale].map(m=>align(reference,m,0,'A','A'));
 const c151=align(reference,structure(records['1MYG'].split('\n').filter(l=>+l.slice(22,26)<=151).join('\n')));
 const pairs=f.pairs.slice(0,151).map(([r,g])=>[r,{ca:{p:g.ca.p.slice()}}]);
 const reframe=rigid(pairs);for(let [,g] of pairs)g.ca.p=reframe(g.ca.p);
 const c={pairs};
 const scores={predicted:common(c.pairs),pig:common(c151.pairs),whale:common(checks[1].pairs),pigAll:checks[0].rms,full:f.rms};
 const largest=errs.indexOf(Math.max(...errs));
 return {scores,errs,largest,f}
}
