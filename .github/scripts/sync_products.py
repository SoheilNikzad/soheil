#!/usr/bin/env python3
"""Stage public static product updates. Never deploy or execute source code."""
import argparse, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = ROOT / '.github/product-sources.json'
ALLOWED = {'.html','.css','.js','.mjs','.json','.svg','.png','.jpg','.jpeg','.webp','.gif','.ico','.woff','.woff2','.ttf','.txt','.webmanifest','.pdf','.avif','.xml','.map'}
# Repository documentation and CI are not public-site material.
def ignored(path):
    first = path.split('/')[0]
    return first in {'.github','tests','test','.gitignore','.gitattributes','README.md','LICENSE','LICENSE.md','LICENSE.txt','CONTRIBUTING.md','CHANGELOG.md','NOTICE','NOTICE.md','CODE_OF_CONDUCT.md','SECURITY.md','CNAME'} or (first.lower().startswith('readme') and '/' not in path)
def run(*args, cwd=ROOT):
    return subprocess.check_output(args, cwd=cwd, stderr=subprocess.PIPE)
def tracked(root):
    return [p.decode() for p in run('git','ls-files','-z',cwd=root).split(b'\0') if p]
def digest(data):
    return hashlib.sha256(data).hexdigest()
def safe_path(p):
    return not p.startswith('/') and all(s not in {'','.','..'} and (not s.startswith('.') or s=='.nojekyll') for s in p.split('/'))
def source(entry, temp):
    folder = temp / entry['path']
    env = dict(os.environ, GIT_TERMINAL_PROMPT='0')
    subprocess.run(['git','-c','credential.helper=','clone','--quiet','--depth','1','--single-branch','--branch',entry['branch'],'https://github.com/'+entry['repository']+'.git',str(folder)], check=True, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, timeout=120)
    raw = {}
    for f in tracked(folder):
        if ignored(f): continue
        p = folder/f
        if not safe_path(f) or p.is_symlink() or not p.is_file(): raise ValueError('unsafe or unsupported source file: '+f)
        if p.stat().st_size>20_000_000: raise ValueError('file exceeds size limit: '+f)
        raw[f]=p.read_bytes()
    if 'index.html' not in raw: raise ValueError('no static index.html')
    return raw,run('git','rev-parse','HEAD',cwd=folder).decode().strip()
def site_files(entry, files):
    path=entry['path']; prefix=path+'/'
    out={}
    for x in files:
        if not x.startswith(prefix): continue
        f=x[len(prefix):]
        if f=='SOURCE_COMMIT' and entry.get('source_commit_marker'):continue
        if ignored(f):continue
        p=ROOT/x
        if not safe_path(f) or p.is_symlink() or not p.is_file():raise ValueError('unsafe site path: '+f)
        out[f]=p.read_bytes()
    return out
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--initialize',action='store_true')
    ap.add_argument('--stage',action='store_true')
    args=ap.parse_args()
    manifest=json.loads(MANIFEST.read_text())
    files=tracked(ROOT)
    failures=0; updates=0
    with tempfile.TemporaryDirectory() as d:
        temp=Path(d)
        for entry in manifest['products']:
            path=entry['path']
            if entry['mode']!='review-sync':
                print(f'{path}: {entry["mode"]} (no changes)')
                continue
            try:
                remote, sha=source(entry,temp)
                current=site_files(entry,files)
                baseline=entry.get('baseline',{})
                old={k:digest(v) for k,v in current.items()}
                new={k:digest(v) for k,v in remote.items()}
                if args.initialize:
                    if old!=new: raise ValueError('initial parity not verified')
                    entry['baseline']=new
                    print(f'{path}: initialized ({len(new)} verified files)')
                    continue
                if old!=baseline: raise ValueError('site has independent changes; reconcile separately')
                deleted=set(baseline)-set(new)
                if deleted: raise ValueError('source removes files; explicit review required')
                added=set(new)-set(baseline)
                if any(Path(f).suffix.lower() not in ALLOWED and f!='.nojekyll' for f in added):
                    raise ValueError('source introduces unsupported files; explicit review required')
                changed=[f for f in new if baseline.get(f)!=new[f]]
                if not changed:
                    print(f'{path}: current ({len(new)} files)');continue
                # Block common credential formats before staging, never log matched values.
                patterns=[rb'-----BEGIN [A-Z ]*PRIVATE KEY-----',rb'gh[pousr]_[A-Za-z0-9]{30,}',rb'github_pat_[A-Za-z0-9_]{40,}',rb'AKIA[A-Z0-9]{16}',rb'AIza[A-Za-z0-9_-]{35}',rb'sk-(?:proj-)?[A-Za-z0-9_-]{32,}']
                if any(re.search(p,remote[f]) for f in changed for p in patterns):
                    raise ValueError('possible credential in changed source; manual inspection required')
                if args.stage:
                    for f in changed:
                        dest=ROOT/path/f
                        if not dest.resolve().is_relative_to((ROOT/path).resolve()):raise ValueError('destination escaped product directory')
                        dest.parent.mkdir(parents=True,exist_ok=True)
                        dest.write_bytes(remote[f])
                    entry['baseline']=new
                    if entry.get('source_commit_marker'):(ROOT/path/'SOURCE_COMMIT').write_text(sha+'\n')
                updates+=len(changed)
                print(f'{path}: {len(changed)} files to review')
            except Exception as exc:
                failures+=1
                print(f'{path}: HOLD — {type(exc).__name__}: {str(exc).splitlines()[0][:200]}')
    if args.initialize and failures: raise SystemExit('initialization failed; nothing published')
    if args.initialize or args.stage:
        MANIFEST.write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')
    print(f'Summary: {updates} files proposed; {failures} paths held. Main branch is never modified by this script.')
    if args.initialize and failures:raise SystemExit(1)
if __name__=='__main__':main()
