import sys, json, base64, os
sys.path.insert(0, os.path.dirname(__file__)); import el
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TXT = "Em mil novecentos e quarenta e dois, na Praça do Ferreira, muita gente olhava para o céu. Quando o sol venceu as nuvens, Fortaleza fez uma coisa que pouca gente acredita: vaiou o sol."
ST = {'stability': 0.55, 'similarity_boost': 0.75, 'style': 0.15, 'use_speaker_boost': True, 'speed': 0.95}
V = {'george': 'JBFqnCBsd6RMkjVDRZzb', 'eric': 'cjVigY5qzO86Huf0OWal', 'river': 'SAz9YHcvj6GT2YYXdXww'}
model = os.environ.get('MODEL', 'eleven_multilingual_v2')
names = sys.argv[1:] or list(V)
print('chars por amostra:', len(TXT))
for n in names:
    fn = f'{P}/voz-amostras/11labs-{n}{"-" + model if model != "eleven_multilingual_v2" else ""}.mp3'
    if os.path.exists(fn): print('já existe', fn); continue
    r = el.tts_ts(V[n], TXT, model=model, settings=ST, lang='pt')
    open(fn, 'wb').write(base64.b64decode(r['audio_base64']))
    json.dump(r.get('alignment'), open(f'{P}/build/el/amostra-{n}-{model}.json', 'w'))
    print('ok', fn)
