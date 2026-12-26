"use strict";
const residues={M3L:"Trimethyllysine K",ALA:"Alanine A",ARG:"Arginine R",ASN:"Asparagine N",ASP:"Aspartate D",CYS:"Cysteine C",GLN:"Glutamine Q",GLU:"Glutamate E",GLY:"Glycine G",HIS:"Histidine H",ILE:"Isoleucine I",LEU:"Leucine L",LYS:"Lysine K",MET:"Methionine M",PHE:"Phenylalanine F",PRO:"Proline P",SER:"Serine S",THR:"Threonine T",TRP:"Tryptophan W",TYR:"Tyrosine Y",VAL:"Valine V",MSE:"Selenomethionine M",SEC:"Selenocysteine U"};
const V=(x,y,z)=>[x,y,z], add=(a,b)=>a.map((c,i)=>c+b[i]), sub=(a,b)=>a.map((c,i)=>c-b[i]), mul=(a,k)=>a.map(c=>c*k),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=([x,y,z],[i,j,k])=>[y*k-z*j,z*i-x*k,x*j-y*i],mag=a=>Math.sqrt(dot(a,a)),u=a=>mul(a,1/(mag(a)||1)),d=(a,b)=>mag(sub(a,b)),mix=(a,b,k)=>add(mul(a,1-k),mul(b,k)),mean=a=>mul(a.reduce(add,[0,0,0]),1/a.length);
const ident=()=>[[1,0,0],[0,1,0],[0,0,1]], rot=(R,p)=>R.map(r=>dot(r,p)), product=(A,B)=>A.map(r=>[0,1,2].map(i=>r[0]*B[0][i]+r[1]*B[1][i]+r[2]*B[2][i]));
function axis(i,a){let R=ident(),j=(i+1)%3,k=(i+2)%3;R[j][j]=R[k][k]=Math.cos(a);R[j][k]=-Math.sin(a);R[k][j]=Math.sin(a);return R}
const bad=m=>{throw new Error(m)},blank=s=>s==='.'||s==='?'||s==null?'':String(s).trim();
function* tokens(src){
 let multi=false;
 for(let l of src.split(/\r\n?|\n/)){
  if(l[0]===';'){if(multi)yield ' ';multi=!multi;continue}
  if(multi)continue;
  for(let i=0;i<l.length;){
   if(/\s/.test(l[i])){i++;continue}if(l[i]==='#')break;
   let q=l[i],j=i;
   if(q=='"'||q=="'"){j=++i;while(i<l.length&&!(l[i]===q&&(i+1===l.length||/\s/.test(l[i+1]))))i++;if(i===l.length)bad('Unclosed mmCIF value.');yield l.slice(j,i++)}
   else {while(i<l.length&&!/\s/.test(l[i]))i++;yield l.slice(j,i)}
  }
 }
}
function structure(src,keepWater=false,member=0,ligandAlt=''){
 if(typeof src!=='string'||src.length>12000000||src.includes('\0'))bad('Open a plain text PDB or mmCIF file up to 12 MB.');
 const groups=new Map(),helices=[],members=new Map();let seen=0,altCount=0,water=0;
 // Keep one set of coordinates in memory per view. A deposited MODEL is distinct
 // from alternate atom locations and carries no probability or time ordering.
 function selected(id){
  if(!members.has(id))members.set(id,members.size);
  return members.get(id)===member
 }
 function push(type,name,res,chain,seq,ic,el,alt,x,y,z,b){
  if(++seen>75000)bad('This preview accepts up to 75,000 atom records in one model.');
  name=blank(name);res=blank(res).toUpperCase();chain=blank(chain)||'–';ic=blank(ic);alt=blank(alt);seq=blank(seq);
  if(ligandAlt&&res==='CFF'&&alt&&alt!==ligandAlt)return;
  if(!res||!name||!seq||chain.length>16||res.length>10||name.length>16||seq.length>12||ic.length>5)bad('A chain, residue or atom identifier is missing or too long.');
  el=blank(el).toUpperCase()||name.replace(/^[0-9]+/,'')[0];
  if(['HOH','DOD','WAT'].includes(res)&&!(keepWater&&chain==='A'&&seq==='1001')){water++;return} if(el==='H'||el==='D')return;
  if([x,y,z].some(q=>!blank(q)||!Number.isFinite(+q)||Math.abs(+q)>1e5))bad('Missing or invalid Cartesian coordinates.');
  let k=JSON.stringify([chain,seq,ic,res]),g=groups.get(k);
  if(!g){g={k,res,chain,seq,ic,pos:seq+ic,het:type==='HETATM',a:[],by:new Map()};groups.set(k,g)}
  const existing=g.by.get(name),priority=alt===''?3:alt==='A'||alt==='1'?2:1;
  if(existing){altCount++;if(priority<=existing.priority)return;g.a.splice(g.a.indexOf(existing),1)}
  const a={name,el,p:[+x,+y,+z],b:blank(b)&&Number.isFinite(+b)?+b:null,priority};g.a.push(a);g.by.set(name,a)
 }
 if(/^\s*_atom_site\./im.test(src)){
  let it=tokens(src),t=it.next().value;
  while(t!==undefined){
   if(t.toLowerCase()!=='loop_'){t=it.next().value;continue}
   t=it.next().value;let f=[];
   while(t?.startsWith('_')){f.push(t.toLowerCase());t=it.next().value}
   if(!f[0]?.startsWith('_atom_site.'))continue;
   f=f.map(a=>a.slice(11));
   const cols=['group_pdb','auth_atom_id|label_atom_id','auth_comp_id|label_comp_id','auth_asym_id|label_asym_id','auth_seq_id|label_seq_id','pdbx_pdb_ins_code','type_symbol','label_alt_id','cartn_x','cartn_y','cartn_z','b_iso_or_equiv','pdbx_pdb_model_num'].map(names=>names.split('|').map(n=>f.indexOf(n)));
   while(t!==undefined&&!/^(_|loop_|stop_|data_|save_)/i.test(t)){
    let r=[t];for(let j=1;j<f.length;j++)r.push(it.next().value);
    if(r.at(-1)===undefined)bad('Incomplete mmCIF atom row.');
    const z=cols.map(ix=>ix.map(i=>blank(r[i])).find(Boolean)||'');if(selected(z[12]||'1'))push(...z);t=it.next().value
   }break
  }
 } else{
  let id='1',inside=true;
  for(const l of src.split(/\r\n?|\n/)){
   const key=l.slice(0,6).trim();
   if(key==='END')break;
   if(key==='MODEL'){id=l.slice(6).trim()||String(members.size+1);inside=true;continue}
   if(key==='ENDMDL'){inside=false;continue}
   if(key==='HELIX')helices.push([l[19],+l.slice(21,25),+l.slice(33,37)]);
   if(inside&&(key==='ATOM'||key==='HETATM')&&selected(id))push(key,l.slice(12,16),l.slice(17,20),l[21],l.slice(22,26),l[26],l.slice(76,78),l[16],l.slice(30,38),l.slice(38,46),l.slice(46,54),l.slice(60,66))
  }
 }
 const all=[...groups.values()],chains=new Map(),protein=[],other=[];
 if(!all.length)bad('No readable atom coordinates. Choose a PDB or a text mmCIF with an atom_site loop.');
 for(let g of all){
  g.ca=g.by.get("CA");g.aa=!!g.ca&&(!g.het||Object.hasOwn(residues,g.res));
  g.letter=Object.hasOwn(residues,g.res)?residues[g.res].slice(-1):'X';
  g.helix=helices.some(([ch,lo,hi])=>g.chain===ch&&+g.seq>=lo&&+g.seq<=hi);
  if(g.aa){if(!chains.has(g.chain))chains.set(g.chain,[]);chains.get(g.chain).push(g);protein.push(g)}
  else other.push(g)
 }
 if(all.length>12000)bad('Too many residues for this preview. Open a smaller structure.');
 return {all,chains,protein,other,groups,water,altCount,member,members:[...members.keys()],ensemble:members.size>1?src:null,atoms:all.flatMap(g=>g.a)}
}
// Fit the moving cloud to the reference with Horn's quaternion method, using Jacobi rotations.
function rigid(pairs){
 const X=pairs.map(p=>p[1].ca.p),Y=pairs.map(p=>p[0].ca.p),P=mean(X),Q=mean(Y);
 if([X,Y].some(arr=>{let v=sub(arr.at(-1),arr[0]);return !arr.some(x=>mag(cross(v,sub(x,arr[0])))>.01)}))bad('The matched positions cannot specify a three-dimensional fit.');
 const M=ident().map(r=>r.map(()=>0));
 X.forEach((x,k)=>sub(x,P).forEach((v,i)=>sub(Y[k],Q).forEach((w,j)=>M[i][j]+=v*w)));
 const [[a,b,c],[e,f,g],[h,i,j]]=M;
 const A=[[a+f+j,g-i,h-c,b-e],[g-i,a-f-j,b+e,h+c],[h-c,b+e,f-a-j,i+g],[b-e,h+c,i+g,j-a-f]];
 const B=A.map((r,k)=>r.map((_,l)=>+(k===l)));
 for(let n=0;n<60;n++){
  let p=0,q=1;for(let r=0;r<4;r++)for(let s=r+1;s<4;s++)if(Math.abs(A[r][s])>Math.abs(A[p][q]))[p,q]=[r,s];
  if(Math.abs(A[p][q])<1e-10)break;
  let theta=.5*Math.atan2(2*A[p][q],A[q][q]-A[p][p]),C=Math.cos(theta),S=Math.sin(theta);
  for(let r of [...A,...B])[r[p],r[q]]=[C*r[p]-S*r[q],S*r[p]+C*r[q]];
  for(let k=0;k<4;k++)[A[p][k],A[q][k]]=[C*A[p][k]-S*A[q][k],S*A[p][k]+C*A[q][k]]
 }
 let m=A.map((r,k)=>r[k]),k=m.indexOf(Math.max(...m)),[w,x,y,z]=B.map(r=>r[k]);
 const R=[[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y)],[2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x)],[2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]];
 return p=>add(Q,rot(R,sub(p,P)))
}
function align(ref,mov,shift=0,rc='',mc=''){
 const pairs=[],changes=[],matched=new Map(),chainMap=[];
 if(!Number.isInteger(shift)||Math.abs(shift)>99999)bad('Enter an integer residue offset.');
 const only=ref.chains.size===1&&mov.chains.size===1;
 for(const [ch,rs] of ref.chains){
  if(rc&&ch!==rc)continue;
  let name=rc?mc:only?[...mov.chains.keys()][0]:ch;
  let to=mov.chains.get(name);if(!to)continue;
  const idx=new Map(to.map(g=>[g.pos,g]));let n=0;
  for(const r of rs){
   let z=idx.get((shift?String(+r.seq+shift):r.seq)+r.ic);if(!z)continue;
   n++;pairs.push([r,z]);matched.set(r,z);
   if(r.res!==z.res)changes.push([r,z])
  }
  if(n)chainMap.push(ch+' → '+name);
 }
 if(pairs.length<3)bad('At least three matching protein Cα positions are needed. Check the chain selection and residue offset.');
 if(changes.length>pairs.length*.25)bad('Fewer than 75% of matched residue names agree. Check the chain selection and numbering offset.');
 const transform=rigid(pairs);
 const rms=Math.sqrt(pairs.map(([a,b])=>d(a.ca.p,transform(b.ca.p))**2).reduce((a,b)=>a+b,0)/pairs.length);
 for(const a of mov.atoms)a.p=transform(a.p);
 return {pairs,changes,matched,rms,chainMap,shift}
}
