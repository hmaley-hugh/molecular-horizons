// TF-IDF and multiclass linear SVM. Mirrors the preprocessing in train.py.
// Scores rank help topics only. They have no molecular or confidence meaning.
const positions=new Map(router.terms.map((k,i)=>[k,i]));
function classifyQuestion(q){
 const words=q.toLowerCase().match(/[a-z0-9]{2,}/g)||[],counts=new Map();
 const terms=words.concat(words.slice(1).map((s,i)=>words[i]+' '+s));
 for(const term of terms){const i=positions.get(term);if(i!==undefined)counts.set(i,1+(counts.get(i)||0))}
 const vec=[...counts].map(([i,n])=>[i,n*router.idf[i]]);
 const length=Math.sqrt(vec.reduce((t,[,x])=>t+x*x,0))||1;
 const results=router.bias.map((b,j)=>[router.labels[j],b+vec.reduce((t,[i,x])=>t+x*router.weights[j][i]/length,0)]).sort((a,b)=>b[1]-a[1]);
 const [top,second]=results;
 return {guess:top[0],topic:vec.length&&top[1]>-.65&&top[1]-second[1]>.05?top[0]:'other'}
}
function questionTopic(q){
 let t=q.toLowerCase();
 if(/\b(plddt|propka|apbs|rosetta|vcell|bioemu|openmm|esmfold|proxy)\b/.test(t)&&!/reliable|accuracy|limit|missing|compared|evidence/.test(t))return 'tools';
 if(/what.{0,10}(missing|unknown|limitations)|caveat|what (?:can't|can’t|can.t|cannot)/.test(t))return 'limits';
 if(/reliab|accura|benchmark|confiden|uncertain|unrated|interval|trust|percent correct/.test(t))return 'trust';
 if(/what.{0,5}(?:data|evidence)|sources?|actual data|literature|citation/.test(t))return 'evidence';
 if(/p50|p₅₀|affinity|binding site|animat|saturat|occupan/.test(t))return 'binding';
 if(/\bph\b|temperature|cellular|environment|pressur|conditions?|solvent|concentration/.test(t))return 'conditions';
 if(/rmsd|differen|compar|which model|disagree|averag/.test(t))return 'compare';
 if(/residue|where am i|this view|amino acid|selected|seeing/.test(t))return 'shape';
 return classifyQuestion(q).topic
}
const concepts={
 trust:'A test hit rate depends on what counted as correct. Four successes out of a small sample provide much less precision than the same proportion in a large independent sample. The Wilson interval quantifies uncertainty in that rate. Related proteins, reused measurements and mismatched settings can make it overoptimistic. A confidence score for atom positions cannot validate the direction of a response.',
 evidence:'Start with the exact construct, ligand and preparation. A paper may describe a similar protein at a different temperature. That is useful context, but only a like-for-like comparison tests a prediction here. Two figures from the same sample do not count as independent tests.',
 limits:'A single observed shape can be consistent with several populations in solution. If only one state is measured, a second state could exist without being visible in that experiment. Near equal populations, a small measurement error can reverse which state appears dominant.',
 binding:'A population average describes many molecules. At half-saturation, about half the binding sites are occupied under that assay model. It does not mean that each molecule is half bound. A crystallographic endpoint gives a geometry. A titration supplies evidence about occupancy. An animation cannot establish the route or its timing.',
 shape:'A Cα is one backbone atom per residue. A rigid fit removes translation and rotation before calculating coordinate RMSD. The radius of gyration describes how far those atoms spread around their center. A hinge can move even when the overall radius barely changes, and a small average can hide a large local shift.',
 compare:'Compare like quantities on exactly the same residues. Two methods can share an error even when they agree closely. Averaging their internal distances can reduce error, but the average need not describe any realizable three-dimensional structure. Check whether independent measurements support the specific change you care about.',
 conditions:'A response needs the same observable in two settings. Temperature, pH, salt, ligand state and preparation can change together. If more than one changes, the observed difference cannot be assigned to a single factor. Two single-factor measurements alone do not determine their joint effect.',
 tools:'An output can be a structure, an ensemble, an energy score or a proxy. A pKₐ estimate, for instance, concerns ionization. A change in ionization may alter interactions, but without an independent link to shape or binding it cannot tell us whether a molecule switches conformations.',
 use:'The assistant sees this open session only. New study restarts the questions. Open file replaces the starting reference. Add overlay keeps the original. View isolates one model and the eye can overlay two. Add result records evidence for two settings.'
};
