// All input fits are experiment-specific. No parameter transfer or interpolation between rows.
const domains={thermal:[20,100,'°C'],chemical:[2.5,6,'M']};
function assayRow(kind,i,j){
 if(!Object.hasOwn(domains,kind))return null;
 return labData[kind].rows.find(r=>r[0]===i&&r[1]===j)||null;
}
function signal(kind,i,j,x,dm=0,dh=0){
 const row=assayRow(kind,i,j);
 if(!row||!Number.isFinite(x)||x<domains[kind][0]||x>domains[kind][1])return null;
 const mid=row[2]+dm*row[3],heat=row[4]+dh*row[5],R=.00198720425864083;
 // Positive exponent favors a native-like signal. Fraction is inferred from an optical fit.
 const logOdds=kind==='thermal'?heat/R*(1/(x+273.15)-1/(mid+273.15)):heat*(1-x/mid)/(R*298.15);
 return 100/(1+Math.exp(-logOdds))
}
function measurement(c){
 const {kind,i,j,x}=c,row=assayRow(kind,i,j),value=signal(kind,i,j,x);
 if(!row||value===null)return null;
 const corners=[-1,1].flatMap(a=>[-1,1].map(b=>signal(kind,i,j,x,a,b)));
 return {row,value,lo:Math.min(...corners),hi:Math.max(...corners)}
}
function deltaValue(c,anchor){
 if(c.kind!==anchor.kind)return null;
 const a=measurement(anchor),b=measurement(c);if(!a||!b)return null;
 return b.value-a.value
}

function responseSensitivity(c,a){
 if(!a||a.kind!==c.kind||!measurement(c)||!measurement(a))return null;
 const shared=a.i===c.i&&a.j===c.j;
 const corners=[-1,1].flatMap(u=>[-1,1].map(v=>[u,v]));
 const at=(r,uv)=>signal(r.kind,r.i,r.j,r.x,...uv);
 const changes=corners.flatMap(u=>(shared?[u]:corners).map(v=>at(c,u)-at(a,v)));
 const lo=Math.min(...changes),hi=Math.max(...changes);
 const direction=lo===0&&hi===0?'Same setting':lo>0?'Higher in every check':hi<0?'Lower in every check':'Direction uncertain';
 return {lo,hi,direction,shared}
}
