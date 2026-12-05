"""Cliente mínimo ElevenLabs. A chave vem SÓ do ambiente (ELEVENLABS_API_KEY); nunca é impressa nem gravada."""
import os, json, urllib.request, urllib.error
BASE = 'https://api.elevenlabs.io'
def _req(method, path, body=None):
    key = os.environ['ELEVENLABS_API_KEY']
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(BASE + path, data=data, method=method,
        headers={'xi-api-key': key, 'Content-Type': 'application/json', 'Accept': 'application/json'})
    try:
        with urllib.request.urlopen(r, timeout=180) as f: return json.loads(f.read())
    except urllib.error.HTTPError as e:
        raise SystemExit(f'HTTP {e.code} em {path}: {e.read().decode()[:400]}')
def sub(): s = _req('GET', '/v1/user/subscription'); return {k: s.get(k) for k in ('tier', 'character_count', 'character_limit', 'next_character_count_reset_unix')}
def voices(): return _req('GET', '/v2/voices?page_size=100&voice_type=default')
def models(): return _req('GET', '/v1/models')
def tts_ts(voice_id, text, model='eleven_multilingual_v2', settings=None, lang=None, prev=None, nxt=None, fmt='mp3_44100_128', seed=None):
    body = {'text': text, 'model_id': model}
    if settings: body['voice_settings'] = settings
    if lang: body['language_code'] = lang
    if prev: body['previous_text'] = prev
    if nxt: body['next_text'] = nxt
    if seed is not None: body['seed'] = seed
    return _req('POST', f'/v1/text-to-speech/{voice_id}/with-timestamps?output_format={fmt}', body)
if __name__ == '__main__':
    import sys
    if sys.argv[1] == 'sub': print(sub())
    elif sys.argv[1] == 'voices':
        for v in voices()['voices']:
            l = v.get('labels') or {}
            print(v['voice_id'], '|', v['name'], '|', v.get('category'), '|', l.get('gender'), l.get('age'), l.get('accent'), l.get('descriptive') or l.get('description'), l.get('use_case') or l.get('use case'), '|', (v.get('description') or '')[:90])
    elif sys.argv[1] == 'models':
        for m in models(): print(m['model_id'], m.get('can_do_text_to_speech'), [l['language_id'] for l in m.get('languages', [])][:40] if 'pt' in [l['language_id'] for l in m.get('languages', [])] else 'sem pt', m.get('maximum_text_length_per_request'))
