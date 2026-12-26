"""Fit the offline question router. All examples are hand-written interface text."""
from pathlib import Path
import json, sklearn
from sklearn.pipeline import make_pipeline
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.svm import LinearSVC
samples={
 "evidence":"what evidence is there|show data and evidence|what data is available|which sources support this|where did this come from|was this measured or predicted|what was actually measured|which experiments were used|is that experimental|where is the paper|can you show me the evidence|what do we know|are there measurements|show me studies and references|how was this obtained|what files are loaded|what does the literature say|what is the source for this result",
 "limits":"what is missing|what are the limitations|what does this not tell me|what are the gaps in the data|how might it fail|limitations of each software|what data is lacking|what else would we need|do we know that|what assumptions are we making|why might this be wrong|what is unknown|what are the caveats|what cannot be predicted|what don't we know|which results are unsupported|are we missing information|what could go wrong",
 "trust":"how reliable is this|what is the accuracy|how sure is it|what is the confidence level|can I trust it|what does the score mean|interpret this interval|how often is it correct|can i believe this prediction|why is that unrated|how accurate is this|why no percentage|how certain can I be|validation sample size|is it trustworthy|what about confidence intervals|show uncertainty|why is the rating so low|why did it get this rating",
 "conditions":"how does temperature affect the protein|pH in my sample|what if the solvent changes|oxygen pressure and concentration|compare conditions|what changed when I moved the slider|why does the signal decrease|what happens in the cell|how will the environment affect this|cellular environment and conditions|what is the effect of changing the temperature|effect of salt concentration|heat and urea|combined effect in solution|explain this response|why would pH change it|in a different buffer|saturation at this pressure|what is the change here",
 "binding":"explain oxygen binding|can it bind|is that bound|what is the binding site|how do I interpret binding|unknown binding pocket|affinity and occupancy|fraction bound|oxygen binding curve|does it bind tighter|saturation of myoglobin|is it likely to be bound|why does it bind oxygen|explain p50 and binding|is this a real animation|binding transition and dynamics|do we see real motion",
 "shape":"where does the structure come from|what does this model show|what am I seeing|explain what i am looking at|why is the molecule shaped like that|understand structure|explain the selected model|what is a conformation|what are these residues|what does the selected residue do|structural change|what is this part|explain this view|describe what I see|what is the difference in shape|tell me about this protein|what is the selected amino acid",
 "compare":"how different are the two|which method is best|what do they agree on|compare these predictions|compare models and differences|why do the methods disagree|how close are these structures|show a comparison|which output is preferred|what is the RMSD|explain the distance difference|are they the same|compare these results|does the experiment agree|why did you pick this one|which model would you use|what can I conclude from the comparison",
 "tools":"what does this tool do|how does the software work|what is alphafold|how does esmfold work|what has actually run|was this calculated here|explain plddt|what is a proxy|does energy predict binding|what did rosetta calculate|explain the model output|what is propka for|how does apbs work|what can openmm tell me|explain bioemu|what does vcell predict|why does charge matter|what does my tool measure|what does the software predict",
 "use":"how can I load files|how do I change the view|how do I open a new protein|upload a prediction|how do i use this|help with controls|how do i start over|where do i add my own results|how do i switch to another file|how to import a structure|how do I zoom|how do I get started|how can i add evidence|is this private|how do i ask astra|can I use my own data|what can you do"
}
X=[];Y=[]
for label,examples in samples.items():
    for s in examples.split('|'):
        X.append(s);Y.append(label)
p=make_pipeline(TfidfVectorizer(ngram_range=(1,2),token_pattern=r"(?u)\b[a-z0-9]{2,}\b"),
                LinearSVC(C=2,random_state=51,dual=True,tol=1e-7))
p.fit(X,Y)
v,m=p.steps[0][1],p.steps[1][1]
data={'terms':v.get_feature_names_out().tolist(),'idf':v.idf_.round(8).tolist(),'weights':m.coef_.round(8).tolist(),
      'bias':m.intercept_.round(8).tolist(),'labels':m.classes_.tolist(),'samples':len(X),'version':sklearn.__version__}
Path("router.json").write_text(json.dumps(data,separators=(',',':'))+'\n')
print(len(X),'hand-written training examples',len(data['terms']),'features',len(data['labels']),'intents. scikit-learn',sklearn.__version__)
