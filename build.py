"""docs/의 내용이 바뀌면 실행: 오프라인용 파일 목록(files.json)과 sw.js를 새로 만든다."""
import hashlib, json, pathlib
R = pathlib.Path(__file__).parent; D = R / 'docs'
audio = sorted((D / 'audio').glob('*.mp3'))
def digest(ps):
    h = hashlib.sha256()
    for p in ps: h.update(p.relative_to(D).as_posix().encode()); h.update(p.read_bytes())
    return h.hexdigest()[:10]
name = 'audio-' + digest(audio)
(D / 'files.json').write_text(json.dumps(dict(cache=name, mb=round(sum(p.stat().st_size for p in audio) / 1e6), audio=[p.name for p in audio]), separators=(',', ':')))
shell = [p for p in sorted(D.rglob('*')) if p.is_file() and p.parent.name != 'audio' and p.name not in ('sw.js', '.nojekyll') and p.suffix != '.txt']
s = (R / 'sw.template.js').read_text()
s = s.replace('__SHELL__', digest(shell + [R / 'docs' / 'files.json'])).replace('__AUDIO__', name).replace('__FILES__', json.dumps([p.relative_to(D).as_posix() for p in shell]))
(D / 'sw.js').write_text(s)
print(name, len(audio), len(shell))
