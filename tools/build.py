#!/usr/bin/env python3
"""Create a dependency-free static distribution without legacy screenshots."""
import pathlib, shutil, sys
root=pathlib.Path(__file__).resolve().parent.parent
out=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else root/'dist').resolve()
if out==root:
    raise SystemExit('choose an output directory other than the source root')
out.mkdir(parents=True,exist_ok=True)
for f in ('index.html','favicon.ico','favicon.svg','apple-touch-icon.png','ATTRIBUTION.md'):
    shutil.copy2(root/f,out/f)
for d in ('lib','js','assets'):
    dest=out/d
    dest.mkdir(exist_ok=True)
    for f in (root/d).iterdir():
        if f.is_file():
            shutil.copy2(f,dest/f.name)
print(f'Static build: {out}')
