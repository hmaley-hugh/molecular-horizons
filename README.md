# Molecular Horizons

Molecular Horizons is an interactive 3D viewer for comparing experimental protein structures and computational models side by side. Load a PDB or mmCIF file or start with an included example. Inspect residues, align structures, and follow the sources behind the comparisons.

[Try the live Molecular Horizons beta](https://astramax-molecular-lab.pink-robin-6638.chatgpt.site)

## Build the standalone viewer

With Python 3 and Node.js installed, run `python3 build.py` from the repository root, then open `dist/index.html` in a browser. No API key is required. Bundled examples and local file import work without hosted services.

This is the standalone viewer source, derived from release commit `de886d45bd1a4d1508e3c06115e12677d1dcd6e1`. It includes the browser guide, not the hosted Gemma service, local Qwen launcher, or server-side archive integrations from the live beta. It visualizes deposited or precomputed structures; it does not predict new structures or establish how a protein will respond to new conditions.

## License and data

The original viewer code is MIT-licensed. Coordinate and sequence inputs, published data, and vendored assets retain their own terms and credits. See [SOURCES.md](SOURCES.md). Files starting with `inputs--` are example data; files starting with `vendor--` are third-party assets or notices.
