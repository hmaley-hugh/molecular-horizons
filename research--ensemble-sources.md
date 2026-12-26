# Additional public ensembles and assay context

## Decision and scope

This targeted review on 26 December 2026 considered sources beyond the existing wwPDB, UniProt, AlphaFold DB, PDBe and 3D-Beacons integration. The question was whether a public record provides actual alternative coordinates for the same chain, or independent evidence about the circumstances of a measurement. This was a source and data-integrity check, not an accuracy benchmark or a systematic review.

The viewer offers [Protein Ensemble Database](https://proteinensemble.org/) samples as additional conformations. A subset with traceable simulation inputs can be offered for the settings entered by the user. [BMRB](https://bmrb.io/) and [EMDB](https://www.ebi.ac.uk/emdb/) provide related evidence. They never replace conditions from the coordinate record or supply invented coordinates. A model constrained by data is still a model. There is no new inference, folding, docking or calibration in this feature.

## Evidence checked

| Record or method | Evidence inspected | Use and limitation |
| --- | --- | --- |
| [PED20241](https://proteinensemble.org/entries/PED20241), [PED35958](https://proteinensemble.org/entries/PED35958), [PED18362](https://proteinensemble.org/entries/PED18362) | [von Bülow et al.](https://doi.org/10.1002/pro.70694), [methods](https://pmc.ncbi.nlm.nih.gov/articles/PMC13351942/). Each entry's description.md_calculation specifies 293.15 K, pH 7.5, ionic strength or salt concentration 150 mM, implicit solvent and Langevin dynamics. description.structural_ensembles_calculation identifies AF-CALVADOS and CG2ALL reconstruction. | Two P37840 deposits and one P0DP23 deposit. Each sample contains 10 of 100 models. The same study is counted once. Settings describe inputs to a coarse-grained simulation. Reconstructed atomic positions and the response to changing one variable have no calibrated accuracy here. |
| [PED00024](https://proteinensemble.org/entries/PED00024) | [Allison et al.](https://pubmed.ncbi.nlm.nih.gov/20028147/), PED description of NMR restraints, sampling protocol and model selection. | 10 of 576 models for P37840. A sampling temperature in a fitted method is not necessarily an assay temperature. No condition match. |
| [PED00232](https://proteinensemble.org/entries/PED00232) | [Chen et al.](https://pubmed.ncbi.nlm.nih.gov/34015255/), PED description of FRET measurements and simulation clustering. | 8 of 8 models for P37840. The measurement buffer alone cannot assign all simulation conditions or an occupancy to each representative. |
| [PED00477](https://proteinensemble.org/entries/PED00477) | [Janson et al.](https://pubmed.ncbi.nlm.nih.gov/36774359/), ensemble e003 and machine learning method in the deposition. | 10 of 1,000 idpGAN models for P37840. No environmental prediction from this record. |
| [BMRB 5744](https://bmrb.io/data_library/summary/?bmrbId=5744) and [1XQ8](https://www.rcsb.org/structure/1XQ8) | BMRB sample condition variables give pH 7.4 and 298 K. The PDB NMR sample reports 298.2 K. | Show both amounts in their own context. A difference can reflect reporting precision. No claim of a biological effect. |
| [BMRB 5387](https://bmrb.io/data_library/summary/?bmrbId=5387) and [1D3Z](https://www.rcsb.org/structure/1D3Z) | Link in [BMRB mappings](https://api.bmrb.io/v2/mappings/pdb/bmrb). The reverse micelle sample has its own pH and temperature. | Never transfer those settings to the PDB ensemble. |
| [EMD-7618](https://www.ebi.ac.uk/emdb/EMD-7618) and [6CU7](https://www.rcsb.org/structure/6CU7) | Reciprocal entry references and EMDB preparation buffer pH 3. | Map sample metadata only. Neither an additional atomic model nor proof of a pH-driven structural change. |

Molecular Horizons uses PED sample files under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Entries identify their contributors. Source links in the viewer lead to the full deposit. A sample may omit important states. Neither its frequency nor agreement between related deposits establishes a population, confidence interval or binding probability.

## Selection and safeguards

* A supported public record supplies an accession or a PDB identifier. No local file, private sequence, user-entered condition or prompt is forwarded to any of these three archives.
* The PED index uses pages of 100, checks the reported accession, single-chain coverage, construct annotations and declared region. A short fragment can have nominal coverage of 1.0. For instance PED17038 must not be presented as full length. On opening, require the canonical sequence from UniProt, the PED chain and every member's Cα sequence to agree. Check fit against the open reference and reject unsupported files. These checks do not validate a force field.
* Automatic matching is limited to compatible single-chain AlphaFold references and published AF-CALVADOS records with documented fields, not mixtures or bound complexes. Compare specified numeric settings and medium exactly. Display the other simulation assumptions before opening. Do not interpolate. Prefer a verified matching experiment. Additional unmatched models are separately labeled references. A request without a verified hit keeps the original visible.
* The service considers at most six AF-CALVADOS details per page, up to three linked NMR studies and the explicitly cross-referenced map records. It flags incomplete searches and supports retry. Archive limits, timeouts, missing metadata, mixed constructs, unverified methods, noncanonical residues and the viewer's file or size limits can reduce coverage. Additional candidates from PED have index-level provenance before opening. They have not each been independently validated against experiments.
* No proxy measurement, cryo-EM map, SAS curve, or assignment list is treated as an atomic conformation. The existing 3D-Beacons links remain separate. No joint cell response or new structures are computed.

## Reproducibility

The archive queries and reference links are in [ensemble-urls.json](ensemble-urls.json). The [checksums](ensemble-snapshots.sha256) identify the public response snapshots used for the six samples, index and linked-assay tests. The site package contains no downloaded PED datasets. Future database revisions may differ.

From the studio directory, place the raw public responses under the filenames in the checksum list in a temporary directory. Set HORIZONS_PUBLIC_CACHE to that directory and run `node qa/ensembles.mjs`. The test replays these through the Worker and parses all 58 members. With `--verify-live`, it requests the P37840 list, PED20241 detail, sample and UniProt sequence from the live providers, retaining the other local public responses. It writes qa-* fixtures for the browser tests. The browser suite uses simulated service and Gemma responses. It does not send a user prompt to a hosted model.

## Literature search log

The following focused web searches supplemented direct queries of PED, UniProt, RCSB, EMDB, BMRB and the papers above. Study IDs and source records were checked separately from the search snippets.

- `site:proteinensemble.org PED alpha synuclein P37840 ensembles pH temperature human conditions free ensemble ID`
- `site:proteinensemble.org calmodulin CaM ensemble temperatures pH PED entry SAXS`
- `site:proteinensemble.org docs PED REST API downloads coordinates PDB licence noncommercial`
- `site:bmrb.io ubiquitin 1D3Z sample conditions temperature ph assignment entry BMRB`
- `site:bmrb.io alpha synuclein human conditions pH temperature NMR P37840 monomer human 1XQ8`
- `site:bmrb.io API mapping PDB accession conditions data entry BMRB`
- `site:ebi.ac.uk PDBe graph API PDB accession mapping BMRB emdb PDB sample conditions solution structure`
- `site:modelarchive.org structure models download API citation license individual archives coordinate data`
- `site:proteinensemble.org Protein Ensemble Database PED 2024 paper NAR sample conditions ensembles database data quality`
- `"proteinensemble.org" /api/ REST PED database URL get ensemble PDB downloads PED000`
- `PED REST API GET /proteinensemble.org/ ensemble metadata download pdb PED database 2026 GitHub`
- `protein ensemble database PED API PED00024 ensembles PED00024e001 download .pdb .tar.gz`
- `site:bmrb.io BMRB API mapping PDB UniProt detailed sample conditions use research sequence tags`
- `site:rcsb.org pdbx_database_related emdb BMRB pdb archive field`
- `site:ebi.ac.uk electron microscopy data bank fits PDB model maps about emdb`
- `"deposition.proteinensemble.org/v1" "download" file ensembles pdb assets API PED REST links`
- `site:proteinensemble.org/api "Download Assets" GET PDB ensemble entry filename download`
- `site:proteinensemble.org/api GET download PDB tgz assets "identifier"`
- `"alpha-synuclein" "pH" "PED" ensemble database pH 3 conditions alpha synuclein SAXS NMR ensemble at neutral acidic pH coordinates proteinensemble.org`
- `site:proteinensemble.org/entries "alpha-synuclein" "pH" 7.4 temperature structural ensembles physiological conditions`
- `site:proteinensemble.org/entries "ubiquitin" "pH" temperature`
- `"alpha-synuclein" "SLAS" pH temperature "Rao" EPR NMR 2010 2011 protein ensemble micelle sodium lauroyl sample solution`
- `"alpha-synuclein" "Chen" pH FRET DMD ensemble discrete molecular dynamics experiments solution sample conditions temperature monomer Jiaxing`
- `"C36m" "Borthakur" alpha synuclein temperature SAXS pH reweighting ensembles`
- `"AF-CALVADOS" ensembles temperature pH salt single chain condition Protein Ensemble Database "AF-CALVADOS" default`
- `site:pmc.ncbi.nlm.nih.gov "AFX-IDPCG" temperature pH models ensembles conditions`
- `"AF-CALVADOS" "pH" "temperature" human proteome conformational ensembles pH 7.5 300 K`
- `site:pmc.ncbi.nlm.nih.gov "alpha-synuclein" "DMD" "Chen" "pH" smFRET monomer pH 7 temperature structural ensemble`
- `site:pmc.ncbi.nlm.nih.gov "alpha-synuclein" "SLAS" "pH" micelles Rao NMR temperature EPR sample`
- `site:pmc.ncbi.nlm.nih.gov "Borthakur" synuclein "SAXS" "temperature" "pH" simulations`
