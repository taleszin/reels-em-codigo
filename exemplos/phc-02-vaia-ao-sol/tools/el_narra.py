"""Gera a narração inteira numa ÚNICA chamada (with-timestamps). Cache: se build/el/full.json existir, não chama a API de novo."""
import sys, os, json, base64
sys.path.insert(0, os.path.dirname(__file__)); import el
from el_texto import TEXT, VOICE, MODEL, SETTINGS
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); out = P + '/build/el/full.json'
if os.path.exists(out): sys.exit('já gerado (cache) — não chamo a API de novo: ' + out)
r = el.tts_ts(VOICE, TEXT, model=MODEL, settings=SETTINGS, lang='pt', fmt='mp3_44100_128')
open(P + '/build/el/full.mp3', 'wb').write(base64.b64decode(r['audio_base64']))
json.dump({'text': TEXT, 'alignment': r.get('alignment'), 'normalized_alignment': r.get('normalized_alignment')}, open(out, 'w'), ensure_ascii=False)
print('ok', len(TEXT), 'caracteres')
