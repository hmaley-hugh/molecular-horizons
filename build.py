from pathlib import Path
from base64 import b64encode
from json import dumps,loads
import re,subprocess,ast
def P(name):
 return Path(name if name in ('dist', 'dist/index.html') else name.replace('/', '--', 1))
P('dist').mkdir(exist_ok=True)
def read(n):return P(n).read_text()
def b64(n):return b64encode(P(n).read_bytes()).decode()
page=read('index.in.html')
styles=read('styles.css')+read('confidence.css')+read('horizons.css')
for w,f in ((400,'400Regular'),(700,'700Bold')):
 styles="@font-face{font-family:Inter;font-weight:"+str(w)+";font-display:swap;src:url(data:font/woff;base64,"+b64('vendor/'+f+'.woff')+") format('woff')}\n"+styles
styles+="\n/* "+read("vendor/potion.txt")+"*/"
styles+="\n/* "+read('vendor/inter.txt')+"\n"+read('vendor/lucide.txt')+"*/"
names=sorted(set(re.findall(r'\[\[(\w+)\]\]',page)+'Eye EyeOff ExternalLink ChevronDown Trash2 Crosshair X Minimize Maximize'.split()))
if not P("vendor/icons.json").exists():
 code='const l=require("lucide"); console.log(JSON.stringify(Object.fromEntries('+dumps(names)+'.map(n=>[n,l[n]]))))'
 P("vendor/icons.json").write_bytes(subprocess.check_output(['node','-e',code]))
raw=loads(read('vendor/icons.json'))
def svg(k):
 parts=[]
 for t,data in raw[k]:
  attrs=' '.join(f'{n}="{v}"' for n,v in data.items() if n!='key')
  parts.append(f'<{t} {attrs}/>')
 return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+''.join(parts)+'</svg>'
icons={k:svg(k) for k in names}
for k,v in icons.items():page=page.replace('[['+k+']]',v)
records={}
for id in ('1A6M','1A6N','AF-P02185','1MOB','1YMB','1MYG','1A6K'):
 # Omit crystal sulfate, waters, hydrogens and metadata from the embedded display set.
 rows=[l.rstrip() for l in read('inputs/'+id+'.pdb').splitlines() if l.startswith(('ATOM  ','HELIX ')) or (l.startswith('HETATM') and l[17:20] in ('HEM','OXY'))]
 if id in ('1A6K','1MYG'):
  rows=[l for l in rows if l.startswith('ATOM  ') and l[21]=='A' and l[12:16].strip()=='CA']
 records[id]='\n'.join(rows)
for acc in ['P68431','Q71DI3']:
 records[acc]=read('inputs/af-'+acc+'.cif')
 records[acc+'_seq']=''.join(read('inputs/uniprot-'+acc+'.fasta').splitlines()[1:])
# Retain one experimental coordination water only. Its oxygen position is in 1A6K LINK.
for id in ('1A6K','1U7R'):
 rows=[l.rstrip() for l in read('inputs/'+id+'.pdb').splitlines() if l.startswith(('ATOM  ','HELIX ')) or (l.startswith('HETATM') and (l[17:20] in ('HEM','IMD') or (id=='1A6K' and l[17:20]=='HOH' and l[21:26]=='A1001')))]
 records['water' if id=='1A6K' else 'imidazole']='\n'.join(rows)

# Experimental reference set. Keep the two resolved CFF altLocs separate.
# Protein alternates use blank/A consistently for both ligand views.
for code,keep in {'5MZP':{'CFF'},'3RFM':{'CFF'},'1CLL':{'CA'},'1PRW':{'CA','M3L'},'1MSO':{'ZN'},'1UBQ':set(),'1AO6':set(),'4F5S':set(),'1HHO':{'HEM','OXY'},'2HHB':{'HEM'},'2CBA':{'ZN'},'1HRC':{'HEC','ACE'},'1BEB':set(),'1EMA':{'MSE','CRO'},'1LYZ':set()}.items():
 rows=read('inputs/'+code+'.pdb').splitlines()
 assert code in rows[0] and any(s.startswith('EXPDTA') and 'X-RAY' in s for s in rows)
 def keepRow(line):
  return line.startswith(('ATOM  ','HELIX ')) or (line.startswith('HETATM') and line[17:20].strip() in keep)
 for alt in ('A','B') if code=='5MZP' else ['A']:
  model=[]
  for line in rows:
   if not keepRow(line):continue
   if not line.startswith('HELIX ') and line[16]!=' ' and line[16]!=(alt if line[17:20]=='CFF' else 'A'):continue
   model.append(line.rstrip())
  if 'CFF' in keep:assert len([l for l in model if l[17:20]=='CFF'])==14
  records[code+alt if code=='5MZP' else code]='\n'.join(model)

sequence="".join(read("inputs/P68082.fasta").splitlines()[1:])
assert sequence.startswith("MG") and len(sequence)==154
original=next(ast.literal_eval(node.value) for node in ast.parse(read("train.py")).body if isinstance(node,ast.Assign) and getattr(node.targets[0],"id","")=="samples")
language=[read('vendor/vocab.txt').splitlines(),b64('vendor/potion.bin'),original,loads(read('goals.json'))]
script="const languagePack="+dumps(language)+";\nconst router="+read("router.json").strip()+";\nconst horseSequence="+dumps(sequence[1:])+",labData="+read("inputs/assays.json").strip()+",records="+dumps(records)+",icons="+dumps(icons)+";\n"+"\n".join(map(read,['core.js','render.js','fold.js','signal.js','studies.js','research.js','references.js','app.js','confidence.js','quality.js','evidence.js','horse.js','intake.js','brain.js','language.js','changes.js','focus.js','conversation.js','prompt-start.js','assistant.js','horizons.js','conditions.js']))
subprocess.run(['node','--check'],input=script,text=True,check=True)
assert '</script' not in script.lower()
out=page.replace('/*STYLE*/',styles).replace('/*SCRIPT*/',script)
assert '[[' not in page
P('dist/index.html').write_text(out)
P('Molecular-Studio-sequence.html').write_text(out)
print('HTML bytes',len(out.encode()))
