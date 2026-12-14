"""Gera dados/espacos.json (espaços com música ao vivo e coordenadas) a partir de ../../mapa-artistas-espacos.csv.
Geocodifica pelo Nominatim (OpenStreetMap), 1 pedido por segundo. Rodar de novo quando o CSV mudar:
    python -I site/dados/geocodificar.py
"""
import csv, json, re, time, urllib.parse, urllib.request, pathlib, sys
sys.stdout.reconfigure(encoding='utf-8')
aqui = pathlib.Path(__file__).resolve().parent
csvp = aqui.parent.parent / 'mapa-artistas-espacos.csv'
saida = aqui / 'espacos.json'
cache = {e['nome']: e for e in json.loads(saida.read_text(encoding='utf-8'))} if saida.exists() else {}

def busca(q):
    url = 'https://nominatim.openstreetmap.org/search?' + urllib.parse.urlencode({'q': q, 'format': 'json', 'limit': 1, 'countrycodes': 'br'})
    req = urllib.request.Request(url, headers={'User-Agent': 'procuromusicos-mapa-geocoder/1.0'})
    time.sleep(1.1)
    r = json.loads(urllib.request.urlopen(req, timeout=20).read())
    return (float(r[0]['lat']), float(r[0]['lon'])) if r else None

out = []
for x in csv.DictReader(open(csvp, encoding='utf-8-sig')):
    if x['tipo'] != 'espaco': continue
    nome = re.sub(r'\s*\(.*?\)\s*', ' ', x['nome']).strip()
    m = re.match(r'\s*([^-/\[(]+?)-(SP|PR)', x['cidade'])
    if not m: continue
    cidade, uf = m.group(1).strip(), m.group(2)
    if nome in cache: out.append(cache[nome]); continue
    end = x['contato_publico'].split(';')[0].strip()
    end = end if re.search(r'\b(R\.|Rua|Av\.|Avenida|Pça|Praça|Al\.|Rod)', end) else ''
    pos, prec = None, ''
    for q, p in ([(f'{end}, {cidade}, {uf}, Brasil', 'endereço')] if end else []) + [(f'{nome}, {cidade}, {uf}, Brasil', 'nome'), (f'{cidade}, {uf}, Brasil', 'cidade')]:
        try: pos = busca(q)
        except Exception as e: print('erro', q, e); pos = None
        if pos: prec = p; break
    if not pos: continue
    e = {'nome': nome, 'cidade': cidade, 'uf': uf, 'lat': round(pos[0], 5), 'lon': round(pos[1], 5), 'precisao': prec, 'endereco': end, 'instagram': x['instagram'].strip()}
    print(prec.ljust(9), cidade, '|', nome)
    out.append(e)
saida.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
print(len(out), 'espaços em', saida)
