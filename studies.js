// Each record is a reviewed claim and a fixed public identifier. A bibliographic match never adds new measurements.
const studioStudies={
 oxy:{pmid:'30442991',doi:'10.1038/s41598-018-34984-6',name:'Isogai et al. · 2018 · Fig. 5d',href:'https://www.nature.com/articles/s41598-018-34984-6.pdf#page=7',fact:'Recombinant sperm whale myoglobin, 25 °C, pH 7.0, 0.1 M sodium phosphate. Measured oxygen P₅₀ of 0.52 mmHg. Saturation away from that point is a one-site estimate.'},
 alt:{pmid:'3993939',doi:'10.1016/0003-2697(85)90427-0',name:'Gas depletion study · 1985 · Abstract',href:'https://pubmed.ncbi.nlm.nih.gov/3993939/',fact:'Sperm whale myoglobin, pH 8.0 and 25 °C. P₅₀ of 0.90 mmHg and Hill slope of one. The preparation and assay differ from the pH 7 study. Comparing studies does not isolate pH.'},
 acid:{pmid:'31920',doi:'10.1016/0005-2795(78)90510-x',name:'Acid Bohr study · 1978 · Abstract',href:'https://pubmed.ncbi.nlm.nih.gov/31920/',fact:'Below pH 7 the direction of oxygen affinity change in sperm whale myoglobin depended on temperature. It increased at 0 °C and decreased at 37 °C. No detectable pH dependence at 25 °C in that experiment.'},
 crystals:{pmid:'10512835',doi:'10.1016/s0006-3495(99)77056-6',name:'Myoglobin crystals · 1999',href:'https://pubmed.ncbi.nlm.nih.gov/10512835/',fact:'1A6M and 1A6N are X-ray snapshots of oxygen-bound and deoxygenated myoglobin. They establish endpoints only. The animation is illustrative.'},
 thermal:{pmid:'34068693',doi:'10.3390/molecules26092807',name:'Parray et al. · 2021 · Table 2, Fig. 6',href:'https://www.mdpi.com/1420-3049/26/9/2807#tbl2',fact:'Ferric horse heart myoglobin, pH 7, phosphate, PEG 400 and ethylene glycol. Heating changes absorbance at 409 nm. The optical fit cannot establish binding. Recovery with PEG was incomplete or absent.'},
 chemical:{pmid:'32210191',doi:'10.3390/biom10030490',name:'Nasreen et al. · 2020 · Table 1, Fig. 2',href:'https://www.mdpi.com/2218-273X/10/3/490#tbl1',fact:'Ferric horse heart myoglobin, urea with Ficoll 70, pH 6, 7 or 8, 25 °C, KCl and cacodylate. The 222 nm circular dichroism signal tracks unfolding. It does not identify a specific shape.'},
 calcium:{pmid:'1902469',doi:'10.1016/s0021-9258(18)92938-8',name:'Linse et al. · 1991',href:'https://pubmed.ncbi.nlm.nih.gov/1902469/',fact:'Calcium binding to purified bovine calmodulin and its domains varies with ionic strength. This is related evidence only. It cannot assign the shape or state fraction in a human cell.'},
 a2aCheng:{pmid:'28712806',doi:'10.1016/j.str.2017.06.012',name:'Cheng et al. · 2017 · 5MZP',href:'https://pubmed.ncbi.nlm.nih.gov/28712806/',fact:'Stabilized human A2A receptor with a BRIL fusion and caffeine, 2.10 Å X-ray structure. The two caffeine orientations come from one crystal. Their refined occupancies cannot establish pose populations in a cell.'},
 a2aDore:{pmid:'21885291',doi:'10.1016/j.str.2011.06.014',name:'Doré et al. · 2011 · 3RFM',href:'https://pubmed.ncbi.nlm.nih.gov/21885291/',fact:'A different stabilized human A2A construct with caffeine, 3.60 Å X-ray structure. These preparations do not isolate the effect of the membrane.'},
 camHuman:{pmid:'1474585',doi:'10.1016/0022-2836(92)90324-d',name:'Chattopadhyaya et al. · 1CLL',href:'https://pubmed.ncbi.nlm.nih.gov/1474585/',fact:'Human calmodulin with four calcium ions in an extended X-ray structure at 1.70 Å. No cellular occupancy was measured here.'},
 camCow:{pmid:'14527397',doi:'10.1016/j.str.2003.09.004',name:'Fallon & Quiocho · 1PRW',href:'https://pubmed.ncbi.nlm.nih.gov/14527397/',fact:'Bovine brain calmodulin with four calcium ions in a compact crystal structure at 1.70 Å. A separate preparation from the binding assay.'},
 ubq:{pmid:'3041007',doi:'10.1016/0022-2836(87)90679-6',name:'Vijay-Kumar et al. · 1UBQ',href:'https://pubmed.ncbi.nlm.nih.gov/3041007/',fact:'Human ubiquitin, an isolated 76-residue chain observed by X-ray crystallography at 1.80 Å. No conjugated partner is present.'},
 insulin:{pmid:'12595704',doi:'10.1107/s0907444902023685',name:'Smith et al. · 1MSO',href:'https://pubmed.ncbi.nlm.nih.gov/12595704/',fact:'T6 human insulin crystal at 1.00 Å. The deposited asymmetric unit has two insulin molecules and zinc. This view does not reconstruct the complete hexamer.'},
 h31:{name:'AlphaFold DB · P68431',href:'https://alphafold.ebi.ac.uk/entry/P68431',fact:'Human H3.1, a computed isolated chain. No DNA, partner or cellular condition is modeled.'},
 h32:{name:'AlphaFold DB · Q71DI3',href:'https://alphafold.ebi.ac.uk/entry/Q71DI3',fact:'Human H3.2, a computed isolated chain. Local pLDDT does not measure condition-specific occupancy.'}
};
const fileDirectory={
 "1AO6": {
  "name": "Human serum albumin",
  "state": "Human · uncomplexed",
  "res": "2.50",
  "desc": "Two chains in the crystal asymmetric unit. Each is annotated as a monomer.",
  "pmid": "10388840"
 },
 "4F5S": {
  "name": "Bovine serum albumin",
  "state": "Bovine · crystal",
  "res": "2.47",
  "desc": "Two crystal copies of bovine serum albumin. The crystallization additive is omitted from the view.",
  "pmid": "22993082"
 },
 "1HHO": {
  "name": "Human oxyhemoglobin",
  "state": "Human · oxygen-bound",
  "res": "2.10",
  "desc": "One oxygenated alpha and beta pair in the asymmetric unit. The viewer does not build the tetramer.",
  "pmid": "6644819"
 },
 "2HHB": {
  "name": "Human deoxyhemoglobin",
  "state": "Human · deoxygenated",
  "res": "1.74",
  "desc": "Two alpha and two beta chains with heme and no bound oxygen.",
  "pmid": "6726807"
 },
 "2CBA": {
  "name": "Human carbonic anhydrase II",
  "state": "Human · zinc-bound",
  "res": "1.54",
  "desc": "This crystal contains zinc. Waters are omitted in the displayed structure.",
  "pmid": "1433293"
 },
 "1HRC": {
  "name": "Horse cytochrome c",
  "state": "Equine heart · heme c",
  "res": "1.90",
  "desc": "The isolated chain contains heme c. No redox response is measured here.",
  "pmid": "2166170"
 },
 "1BEB": {
  "name": "Bovine beta-lactoglobulin",
  "state": "Bovine · lattice X",
  "res": "1.80",
  "desc": "The deposited unit contains two protein chains. This alone cannot establish the solution assembly.",
  "pmid": "9115437"
 },
 "1EMA": {
  "name": "Green fluorescent protein",
  "state": "Aequorea victoria · modified GFP",
  "res": "1.90",
  "desc": "The crystal contains a modified GFP construct with a mature chromophore. It is not a wild-type measurement.",
  "pmid": "8703075"
 },
 "1LYZ": {
  "name": "Hen egg-white lysozyme",
  "state": "Chicken · isolated chain",
  "res": "2.00",
  "desc": "The crystal shows a single lysozyme chain. No substrate is modeled here.",
  "pmid": "4856347"
 }
};
for(const [id,e] of Object.entries(fileDirectory)){
 studioStudies[id]={name:e.name+' · '+id,href:'https://pubmed.ncbi.nlm.nih.gov/'+e.pmid+'/',fact:e.name+' · X-ray · '+e.res+' Å. '+e.desc}
}
function studyIds(ctx,question){
 if(Object.hasOwn(fileDirectory,ctx))return [ctx];
 const q=String(question).toLowerCase();
 if(ctx==='a2a')return ['a2aCheng','a2aDore'];
 if(['camHuman','camCow','ubq','insulin'].includes(ctx))return [ctx];
 if(ctx==='whale'){
  if(/acid|ph\b|alkalin|buffer|temperatur|pressure|mmhg|affinity/.test(q))return ['oxy','alt','acid'];
  if(/shape|crystal|structur|motion|animation|moving|path\b/.test(q))return ['crystals','oxy'];
  return ['oxy','crystals','alt']
 }
 if(ctx==='horse'){
  const chem=/urea|ficoll|chemical|cacodylate/.test(q),heat=/heat|thermal|peg|glycol/.test(q);
  return chem&&!heat?['chemical']:heat&&!chem?['thermal']:['thermal','chemical']
 }
 if(ctx==='histone')return /h3\.1|p68431/.test(q)&&!/h3\.2|q71di3/.test(q)?['h31']:/h3\.2|q71di3/.test(q)&&!/h3\.1|p68431/.test(q)?['h32']:['h31','h32'];
 return ctx==='calmodulin'?['calcium']:[]
}
function reviewedContext(ids){
 return ids.map(k=>{const s=studioStudies[k];return s.name+(s.pmid?' · PMID '+s.pmid:'')+' — '+s.fact}).join('\n')
}
