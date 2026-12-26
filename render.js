// Self-contained orthographic protein viewer. All geometry is derived from the displayed coordinates.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const baseColors=['#35dbe3','#b89aff','#97e288','#ffb278','#ff9da1'];
const overlays=['#bc9aff','#ffac64','#8ce876','#ff8eae','#6eacff'];
function viewFrom(eye){
 const z=u(eye),x=u(cross([0,1,0],z)),y=cross(z,x);
 return [x,y,z]
}
function spline(a,b,c,d,f){
 const f2=f*f,f3=f2*f;
 return b.map((x,i)=>.5*((2*x)+(-a[i]+c[i])*f+(2*a[i]-5*x+4*c[i]-d[i])*f2+(-a[i]+3*x-3*c[i]+d[i])*f3))
}
function tube(gs,nc,ns){
 const gAt=i=>gs[clamp(i,0,gs.length-1)],pAt=i=>gAt(i).ca.p;
 const pts=gs.map((g,i)=>i>0&&i<gs.length-1?mix(pAt(i),mix(pAt(i-1),pAt(i+1),.5),.18):pAt(i));
 const at=i=>pts[clamp(i,0,gs.length-1)];
 let prev=null;
 const wide=gs.map((g,i)=>{
  const t=u(sub(at(i+1),at(i-1)));
  let helix=g.helix;
  if(!helix){
   let test=[i-3,i-2,i-1,i].filter(k=>k>=0&&k+3<gs.length).map(k=>d(pAt(k),pAt(k+3)));
   helix=test.filter(n=>n<6.2&&n>4.5).length>=2
  }
  let v=helix&&i>0&&i<gs.length-1?cross(sub(at(i),at(i-1)),sub(at(i+1),at(i))):g.by.has('O')&&g.by.has('C')?sub(g.by.get('O').p,g.by.get('C').p):prev||[1,0,0];
  v=sub(v,mul(t,dot(t,v)));
  if(mag(v)<.01)v=cross(t,Math.abs(t[1])>.9?[1,0,0]:[0,1,0]);
  if(prev&&dot(v,prev)<0)v=mul(v,-1);
  prev=u(v);return mul(prev,helix?1.48:.37)
 });
 const va=i=>wide[clamp(i,0,gs.length-1)];
 const rings=[];
 for(let i=0;i<=(gs.length-1)*ns;i++){
  const k=Math.floor(i/ns),f=i/ns-k;
  const calc=(t)=>spline(at(k-1),at(k),at(k+1),at(k+2),t);
  const p=calc(f),t=u(sub(calc(f+.001),calc(f-.001)));
  let w=mix(mix(va(k-1),va(k+1),.5),va(k),.68),w2=mix(mix(va(k),va(k+2),.5),va(k+1),.68);
  let v=mix(w,w2,f),b=u(cross(t,v)),a=u(cross(b,t)),r=clamp(mag(v),.34,1.45);
  let vertices=[];
  for(let k=0;k<nc;k++){
   let s=2*Math.PI*k/nc,x=Math.cos(s),y=Math.sin(s);
   vertices.push([add(p,add(mul(a,x*r),mul(b,y*.32))),u(add(mul(a,x/r),mul(b,y/.32)))])
  }
  rings.push([gAt(Math.round(i/ns)),vertices])
 }
 return rings
}
function makeMesh(m){
 const full=m.protein.length<500, nc=full?12:m.protein.length<1500?8:6, ns=full?6:m.protein.length<1500?4:2;
 m.paths=[];m.dots=[];
 let ci=0;
 for(let gs of m.chains.values()){
  let chunk=[];
  function flush(){if(chunk.length>1)m.paths.push([ci,tube(chunk,nc,ns)]);else if(chunk.length)m.dots.push(chunk[0]);chunk=[]}
  for(let g of gs){if(chunk.length&&d(g.ca.p,chunk.at(-1).ca.p)>4.65)flush();chunk.push(g)}
  flush();ci++
 }
}
function initRenderer(canvas){
 const context=canvas.getContext('2d',{alpha:true});
 let W,H,pix,frame,depth,ids,lookup,scale,focus=[0,0,0],R=ident(),extent=26,zoom=1,shift=[0,0],queued=0,scaleCss=1,opacity=255,edit=false,viewRad;
 let cx0=0,cy0=0;
 function viewport(){
  const phone=window.innerWidth<=680;
  return [canvas.clientWidth-(phone?32:0),canvas.clientHeight-(phone&&(isDemo||base.horse)?95:phone?55:0),phone?-14:0,phone&&(isDemo||base.horse)?22:0]
 }
 function size(){
  const cssW=canvas.clientWidth,cssH=canvas.clientHeight;
  const density=Math.min(2,Math.max(1.6,window.devicePixelRatio||1),Math.sqrt(2200000/(cssW*cssH)));
  let w=Math.round(cssW*density),h=Math.round(cssH*density);
  if(!w||!h)return false;
  if(w!==W||h!==H){
   W=canvas.width=w;H=canvas.height=h;
   frame=context.createImageData(W,H);pix=frame.data;depth=new Float32Array(W*H);ids=new Int32Array(W*H)
  }
  scaleCss=W/cssW;
  let [visW,visH,dx,dy]=viewport();cx0=W/2+dx*scaleCss;cy0=H/2+dy*scaleCss;
  scale=Math.min(visW*.88,visH*.93)*scaleCss*.5*zoom/extent;viewRad=extent*scale;
  return true
 }
 function project(p){
  let x=p[0]-focus[0],y=p[1]-focus[1],z=p[2]-focus[2];
  return [(R[0][0]*x+R[0][1]*y+R[0][2]*z+shift[0])*scale+cx0,(-R[1][0]*x-R[1][1]*y-R[1][2]*z+shift[1])*scale+cy0,(R[2][0]*x+R[2][1]*y+R[2][2]*z)*scale]
 }
 function shade(nx,ny,nz,z){
  const k=Math.max(0,-.35*nx+.54*ny+.76*nz);
  const hi=Math.max(0,-.21*nx+.3*ny+.931*nz);
  const rim=Math.max(0,.69*nx-.52*ny+.3*nz);
  return [(.47+.54*k+.17*rim)*clamp(.88+.27*z/viewRad,.55,1.1),68*hi**15+24*rim**6]
 }
 function color(i,z,c,k,s,id){
  if(z<=depth[i])return;
  depth[i]=z;ids[i]=id;
  let j=i*4;pix[j]=c[0]*k+s;pix[j+1]=c[1]*k+s;pix[j+2]=c[2]*k+s;pix[j+3]=opacity
 }
 function tri(a,b,c,col,id){
  const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0]))),x1=Math.min(W-1,Math.floor(Math.max(a[0],b[0],c[0])));
  if(x1<x0)return;
  const y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1]))),y1=Math.min(H-1,Math.floor(Math.max(a[1],b[1],c[1])));
  if(y1<y0)return;
  const bx=b[0]-a[0],by=b[1]-a[1],cx=c[0]-a[0],cy=c[1]-a[1],det=bx*cy-by*cx;
  if(Math.abs(det)<1e-6)return;
  let dx1=cy/det,dy1=-cx/det,dx2=-by/det,dy2=bx/det;
  for(let y=y0;y<=y1;y++){
   let t=(x0-a[0])*dx1+(y-a[1])*dy1,v=(x0-a[0])*dx2+(y-a[1])*dy2;
   for(let x=x0;x<=x1;x++,t+=dx1,v+=dx2){
    const q=1-t-v;
    if(q<-.00001||v<-.00001||t<-.00001)continue;
    let i=y*W+x,z=a[2]*q+b[2]*t+c[2]*v;
    if(z>depth[i])color(i,z,col,a[3]*q+b[3]*t+c[3]*v,a[4]*q+b[4]*t+c[4]*v,id)
   }
  }
 }
 function ball(p,r,col,id,zBias=0){
  const [cx,cy,cz]=p,x0=Math.max(0,Math.floor(cx-r)),x1=Math.min(W-1,Math.ceil(cx+r)),y0=Math.max(0,Math.floor(cy-r)),y1=Math.min(H-1,Math.ceil(cy+r));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const dx=(x-cx)/r,dy=(cy-y)/r,t=1-dx*dx-dy*dy;if(t<0)continue;
   let dz=Math.sqrt(t),z=cz+dz*r,i=y*W+x;if(z+zBias<=depth[i])continue;
   let [k,s]=shade(dx,dy,dz,z);color(i,z+zBias,col,k,s,id)
  }
 }
 function stick(a,b,r,ca,cb,id,bias=0){
  if((a[0]<-r&&b[0]<-r)||(a[1]<-r&&b[1]<-r)||(a[0]>W+r&&b[0]>W+r)||(a[1]>H+r&&b[1]>H+r))return;
  let n=Math.min(260,Math.max(2,Math.ceil(d(a,b)/Math.max(1,r*.47))));
  for(let i=0;i<=n;i++)ball(mix(a,b,i/n),r,i*2<n?ca:cb,id,bias)
 }
 const elems={O:[255,82,77],N:[84,153,255],S:[255,220,65],FE:[255,183,48],P:[255,167,64],F:[147,216,86],CL:[104,211,78],CA:[255,206,69],ZN:[169,157,249]};
 const radii={C:.76,N:.71,O:.66,S:1.05,P:1.07,FE:1.32,CL:1.02,F:.57};
 const yellow=[255,212,91],white=[247,253,255];
 function paint(s){
  const {model:m,tint,selection:g,partner,t,oxygenShift,active,markers}=s;
  if(!m.paths)makeMesh(m);
  const mapping=new Map();
  const idFor=r=>{if(!mapping.has(r))mapping.set(r,lookup.push({g:r,layer:s}));return mapping.get(r)};
  const high=new Set(markers||[]),nativeScores=colorConfidence&&!partner?visualSource(s.owner):null;
  for(let [i,path] of m.paths){
   let prev=null,pal=rgb(tint||baseColors[i%baseColors.length]);
   for(let j=0;j<path.length;j++){
    let [owner,vs]=path[j],id=idFor(owner),next=[],col=colorConfidence?colorForLocal(nativeScores,owner):owner===g?white:high.has(owner)?yellow:pal;
    let to=partner?.paths[i]?.[1][j]?.[1];
    for(let h=0;h<vs.length;h++){
     let [v,n]=vs[h];
     if(to){v=mix(v,to[h][0],t);n=u(mix(n,to[h][1],t))}
     let p=project(v);
     p.push(...shade(dot(R[0],n),dot(R[1],n),dot(R[2],n),p[2]));next.push(p)
    }
    if(prev)for(let l=0;l<next.length;l++){let q=(l+1)%next.length;tri(prev[l],prev[q],next[l],col,id);tri(next[l],prev[q],next[q],col,id)}
    prev=next
   }
  }
  function drawGroup(r){
   let id=idFor(r),ac=r===g,oxygen=r.res==='OXY',bias=ac?viewRad*2.2:0;
   let arr=r.a.map(a=>{
    let other=partner?.groups.get(r.k)?.by.get(a.name);
    let vp=other?mix(a.p,other.p,t):oxygen&&oxygenShift?add(a.p,oxygenShift):a.p;
    return [a,project(vp),colorConfidence&&r.aa?colorForLocal(nativeScores,r):tint&&!s.owner.crystal?rgb(tint):Object.hasOwn(elems,a.el)?elems[a.el]:r.res==='CFF'?[239,180,75]:r.res==='HEM'?[247,181,83]:ac?white:[214,227,243]]
   });
   if(arr.length<190)for(let i=0;i<arr.length;i++){
    const [a,p,c]=arr[i];
    for(let j=i+1;j<arr.length;j++){
     let [b,q,bc]=arr[j],len=d(a.p,b.p);
     if(len<.38||len>(radii[a.el]||.76)+(radii[b.el]||.76)+.26)continue;
     stick(p,q,Math.max(1.1,scale*(oxygen?.3:.136)),c,bc,id,bias)
    }
   }
   for(let [a,p,c] of arr){
    let sz=oxygen?.69:a.el==='FE'||arr.length===1?.69:ac?.32:.246;
    ball(p,Math.max(1.6,sz*scale),c,id,bias)
   }
  }
  if(!tint||s.showLigands)for(let r of m.other)if(r!==g)drawGroup(r);
  for(let r of m.dots)ball(project(r.ca.p),Math.max(1,.5*scale),colorConfidence?colorForLocal(nativeScores,r):rgb(tint||baseColors[0]),idFor(r));
  if(g)drawGroup(g);
  for(let r of high)if(!colorConfidence&&r!==g)ball(project(r.ca.p),Math.max(scale*.57,3*scaleCss),yellow,idFor(r),viewRad*2)
 }
 let work=document.createElement('canvas'),ctx=work.getContext('2d'),lastIds;
 function render(){
  queued=0;if(!size())return;
  lookup=[];context.clearRect(0,0,W,H);let list=scene();
  if(work.width!==W||work.height!==H){work.width=W;work.height=H}
  if(!lastIds||lastIds.length!==ids.length)lastIds=new Int32Array(ids.length);
  lastIds.fill(0);
  for(let i=0;i<list.length;i++){
   const s=list[i];
   depth.fill(-1e7);ids.fill(0);pix.fill(0);
   opacity=255;paint(s);ctx.putImageData(frame,0,0);context.globalAlpha=s.alpha??1;
   context.drawImage(work,0,0);
   for(let k=0;k<ids.length;k++)if(ids[k]&&(!lastIds[k]||s.alpha>=.65))lastIds[k]=ids[k]
  }
  context.globalAlpha=1;
  const length=[.1,.25,.5,1,2,5,10,20,50,100,200].filter(n=>n*scale/scaleCss<=70).at(-1)||.1;
  $('#scale').style.width=length*scale/scaleCss+'px';$('#scale').dataset.length=length+' Å';
  $('#canvas').dataset.drawn=String(lookup.length);
 }
 const redraw=()=>{if(!queued)queued=requestAnimationFrame(render)};
 function setWhole(models,orient=false){
  let arr=models.flatMap(m=>m.protein.map(g=>g.ca.p).concat(m.other.flatMap(r=>r.a.map(a=>a.p))));
  if(!arr.length)return;
  focus=mean(arr);shift=[0,0];zoom=1;
  if(orient)R=isDemo?product(product(axis(0,.10),axis(1,.56)),product(axis(2,-.33),viewFrom([.42,.88,-.65]))):ident();
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  for(let p of arr){
   let [x,y]=rot(R,sub(p,focus));minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)
  }
  focus=add(focus,add(mul(R[0],(minX+maxX)/2),mul(R[1],(minY+maxY)/2)));
  const [ww,hh]=viewport(),aspect=ww/hh||1;
  extent=Math.max(3,Math.max((maxY-minY+3)*Math.min(aspect,1),(maxX-minX+3)/Math.max(1,aspect))*.5);
  redraw()
 }
 function target(p,r=8){focus=p;extent=Math.max(2,r);shift=[0,0];zoom=1;redraw()}
 function magnify(k){zoom=clamp(zoom*k,.22,12);redraw()}
 let fingers=new Map(),start=null,drag=false;
 function hit(e){
  if(!lastIds)return;
  const b=canvas.getBoundingClientRect(),x=Math.floor((e.clientX-b.left)*W/b.width),y=Math.floor((e.clientY-b.top)*H/b.height);
  for(let r=0;r<6*scaleCss;r++)for(let i=-r;i<=r;i++)for(let j of [-r,r]){
   const id=lastIds[(y+j)*W+x+i]||lastIds[(y+i)*W+x+j];if(id)return lookup[id-1]
  }
 }
 canvas.addEventListener('pointerdown',e=>{if(e.isTrusted)canvas.setPointerCapture(e.pointerId);let p=[e.clientX,e.clientY];start=p;fingers.set(e.pointerId,p);drag=fingers.size>1});
 canvas.addEventListener('pointermove',e=>{
  if(!fingers.has(e.pointerId)){
   if(e.pointerType==='mouse'&&$('#inspect').hidden){
    let f=hit(e);canvas.style.cursor=f?'pointer':'grab';$('#hover').textContent=f?groupName(f.g)+' · '+hoverSource(f.g,f.layer):''
   }return
  }
  let q=[e.clientX,e.clientY],p=fingers.get(e.pointerId);
  if(Math.hypot(q[0]-start[0],q[1]-start[1])>4)drag=true;
  if(fingers.size>1){
   let other=[...fingers].find(([i])=>i!==e.pointerId)[1],len=a=>Math.hypot(a[0]-other[0],a[1]-other[1]);
   if(e.pointerType==='touch'&&Math.abs(len(q)-len(p))>.5)mobileCheck.pinch=true;
   magnify(len(q)/Math.max(1,len(p)))
  }else if(e.shiftKey||e.buttons===2){
   shift[0]+=(q[0]-p[0])*scaleCss/scale;shift[1]+=(q[1]-p[1])*scaleCss/scale
  }else {if(e.pointerType==='touch'&&drag)mobileCheck.drag=true;R=product(product(axis(0,(q[1]-p[1])*.011),axis(1,(q[0]-p[0])*.011)),R)}
  fingers.set(e.pointerId,q);$('#hover').textContent='';redraw()
 });
 canvas.addEventListener('pointerleave',()=>$('#hover').textContent='');
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('pointerup',e=>{
  if(!drag&&fingers.size===1){let f=hit(e);if(f){pick(f.g,f.layer);if(e.pointerType==='touch'&&pickInfo)mobileCheck.pick=true}else clearPick()}
  fingers.delete(e.pointerId)
 });
 canvas.addEventListener('pointercancel',e=>fingers.delete(e.pointerId));
 canvas.addEventListener('lostpointercapture',e=>fingers.delete(e.pointerId));
 canvas.addEventListener('wheel',e=>{e.preventDefault();magnify(Math.exp(-clamp(e.deltaY,-120,120)*.0025))},{passive:false});
 canvas.addEventListener('keydown',e=>{
  if(['ArrowRight','ArrowLeft','ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();R=product(axis(e.key==='ArrowLeft'||e.key==='ArrowRight'?1:0,['ArrowDown','ArrowRight'].includes(e.key)?.14:-.14),R);redraw()}
  if(['+','=','-'].includes(e.key))magnify(e.key==='-'?.8:1.25);
  if(e.key==='Home')reset(true)
 });
 new ResizeObserver(redraw).observe(canvas);
 return {setWhole,target,magnify,redraw}
}
