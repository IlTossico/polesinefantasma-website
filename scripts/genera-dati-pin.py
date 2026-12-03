"""Valida l'archivio JSONC e prepara le coordinate per Hugo, senza rete.

Uso: python scripts/genera-dati-pin.py [--check] [--root CARTELLA]
Dipendenza di manutenzione: pyproj, come genera-mappa-polesine.py.
Non modifica gli SVG o gli articoli. Non serve eseguirlo per pubblicare articoli.
"""
import argparse
import hashlib
import json
import math
import re
import runpy
import sys
import unicodedata
import xml.etree.ElementTree as ET
from pathlib import Path


def read_jsonc(path):
    """Rimuove commenti e virgole finali preservando stringhe, URL ed escape."""
    source = path.read_text(encoding='utf-8-sig')
    output = []
    i = 0
    quoted = False
    while i < len(source):
        char = source[i]
        if quoted:
            output.append(char)
            if char == '\\':
                i += 1
                if i < len(source):
                    output.append(source[i])
            elif char == '"':
                quoted = False
        elif char == '"':
            quoted = True
            output.append(char)
        elif source[i:i + 2] == '//':
            end = source.find('\n', i)
            i = len(source) if end < 0 else end
            output.append('\n')
            continue
        elif source[i:i + 2] == '/*':
            end = source.find('*/', i + 2)
            if end < 0:
                raise ValueError('Commento JSONC non terminato')
            output.append(' ' + '\n' * source[i:end].count('\n'))
            i = end + 2
            continue
        else:
            output.append(char)
        i += 1

    def unique_keys(pairs):
        result = {}
        for key, value in pairs:
            if key in result:
                raise ValueError('Campo JSON duplicato: ' + key)
            result[key] = value
        return result

    # Secondo passaggio: anche una virgola seguita da un commento può essere finale.
    cleaned = re.sub(r'("(?:\\.|[^"\\])*")|,\s*(?=[}\]])',
                     lambda match: match.group(1) or '', ''.join(output))
    return json.loads(cleaned, object_pairs_hook=unique_keys)


def normalize(value):
    # Stessa normalizzazione di layouts/partials/mappa/normalizza-localita.html.
    value = unicodedata.normalize('NFD', value.lower())
    return re.sub('[^a-z0-9]', '', value)


def contains(geometry, x, y):
    def ring_contains(ring):
        inside = False
        for (ax, ay), (bx, by) in zip(ring, ring[1:]):
            if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax:
                inside = not inside
        return inside

    polygons = geometry['coordinates'] if geometry['type'] == 'MultiPolygon' else [geometry['coordinates']]
    return any(ring_contains(p[0]) and not any(ring_contains(r) for r in p[1:]) for p in polygons)


def generate(root):
    data = root / 'data/mappa'
    archive = read_jsonc(data / 'archivio-localita-geografiche.jsonc')
    centers = json.loads((data / 'centri-layer-mappa.json').read_text(encoding='utf-8'))
    by_name = {c['label']: c for c in centers}
    if len(by_name) != len(centers):
        raise ValueError('Nomi duplicati nel layer dei centri')
    module = runpy.run_path(str(root / 'scripts/genera-mappa-polesine.py'))
    original = ET.parse(data / 'mappa-polesine-originale.svg').getroot()
    transform = original.find("{*}g[@id='confini']/{*}g").get('transform')
    ox, oy = map(float, re.search(r'translate\(([-\d.]+),([-\d.]+)\)', transform).groups())
    project = module['projection'](ox, oy)
    svg = ET.parse(root / 'assets/images/mappa-polesine.svg').getroot()
    centers_svg = ET.parse(root / 'assets/images/mappa-centri.svg').getroot()
    for attribute in ('viewBox', 'width', 'height'):
        if svg.get(attribute) != centers_svg.get(attribute):
            raise ValueError('Livelli geografici non allineati: ' + attribute)
    viewbox = list(map(float, svg.get('viewBox').split()))
    left, top, width, height = viewbox
    territory = [json.loads((data / name).read_text(encoding='utf-8'))['features'][0]['geometry']
                 for name in ('rovigo-istat-20260101.geojson', 'cavarzere-istat-20260101.geojson')]
    municipalities = json.loads((data / 'comuni-rovigo-istat-20260101.geojson').read_text(encoding='utf-8'))['features']
    municipalities += json.loads((data / 'cavarzere-istat-20260101.geojson').read_text(encoding='utf-8'))['features']
    municipal_boundaries = {f['properties']['comune']: f['geometry'] for f in municipalities}
    municipal_seats = set()
    locations = {}
    lookup = {}
    linked_centers = set()
    coordinates = {}
    catalog = json.loads((root / 'data/archivio.json').read_text(encoding='utf-8'))['comuni']
    expected_seats = {r['title']: r['id'] for r in catalog}
    if set(expected_seats) != set(municipal_boundaries):
        raise ValueError('Catalogo comunale incoerente con i confini ISTAT')
    for record in archive['localita']:
        if record.get('name') != record.get('comune') or expected_seats.get(record.get('name')) != record.get('id'):
            raise ValueError('Sono ammessi soltanto i comuni del catalogo')
        ident = record['id']
        name = record['name']
        if not isinstance(ident, str) or not re.fullmatch('[a-z0-9-]+', ident) or ident in locations:
            raise ValueError('ID non valido o duplicato: ' + str(ident))
        if not isinstance(name, str) or not normalize(name):
            raise ValueError('Nome non valido: ' + ident)
        if 'centro_layer' in record:
            if any(key in record for key in ('latitude', 'longitude')):
                raise ValueError('Non duplicare le coordinate del layer: ' + ident)
            center = by_name.get(record['centro_layer'])
            if not center or record['centro_layer'] in linked_centers:
                raise ValueError('Riferimento al centro mancante o ripetuto: ' + ident)
            linked_centers.add(record['centro_layer'])
            lat, lon = center['latitude'], center['longitude']
        else:
            lat, lon = record.get('latitude'), record.get('longitude')
            if not record.get('source', '').startswith('https://'):
                raise ValueError('Fonte delle coordinate mancante: ' + ident)
        if any(isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v) for v in (lat, lon)):
            raise ValueError('Coordinate non numeriche o mancanti: ' + ident)
        if not (-90 <= lat <= 90 and -180 <= lon <= 180):
            raise ValueError('Coordinate WGS84 non valide: ' + ident)
        if not any(contains(g, lon, lat) for g in territory):
            raise ValueError('Località fuori dal territorio rappresentato: ' + name)
        comune = record.get('comune')
        if comune and comune not in municipal_boundaries:
            raise ValueError('Comune di appartenenza incoerente: ' + name)
        if record.get('comune_capoluogo'):
            seat = record['comune_capoluogo']
            if seat != comune or seat in municipal_seats:
                raise ValueError('Sede comunale non valida o duplicata: ' + name)
            municipal_seats.add(seat)
        pair = (lat, lon)
        if pair in coordinates:
            raise ValueError('Coordinate duplicate: usare gli alias per ' + name + ' / ' + coordinates[pair])
        coordinates[pair] = name
        x, y = project(lon, lat)
        if not (left <= x <= left + width and top <= y <= top + height):
            raise ValueError('Località fuori viewBox: ' + name)
        locations[ident] = dict(id=ident, name=name, comune=record.get('comune', ''),
                                latitude=lat, longitude=lon, x=round(x, 8), y=round(y, 8))
        aliases = record.get('aliases', [])
        if not isinstance(aliases, list) or any(not isinstance(a, str) or not normalize(a) for a in aliases):
            raise ValueError('Alias non validi: ' + ident)
        names = [name, *aliases]
        if record.get('comune'):
            names += [f"{value} ({record['comune']})" for value in names]
        for value in names:
            key = normalize(value)
            lookup.setdefault(key, set()).add(ident)
    if linked_centers != set(by_name):
        raise ValueError('Centri grafici non referenziati: ' + ', '.join(sorted(set(by_name) - linked_centers)))
    if municipal_seats != set(municipal_boundaries):
        raise ValueError('Comuni senza sede geografica: ' + ', '.join(sorted(set(municipal_boundaries) - municipal_seats)))
    # Verifica anche che le coordinate del layer attuale corrispondano ancora ai dati.
    for dot in centers_svg.findall("{*}g[@id='citta']/{*}g[@id='pallini']/{*}circle"):
        center = by_name.get(dot.find('{*}title').text)
        if not center or (center['latitude'], center['longitude']) != (float(dot.get('data-lat')), float(dot.get('data-lon'))):
            raise ValueError('Coordinate del layer obsolete: rigenerare mappa-centri.svg prima dei dati pin')
        x, y = project(float(dot.get('data-lon')), float(dot.get('data-lat')))
        if abs(x - float(dot.get('cx'))) > 0.00001 or abs(y - float(dot.get('cy'))) > 0.00001:
            raise ValueError('Proiezione diversa dal layer dei centri: ' + dot.get('id'))
    inputs = ['data/archivio.json', 'data/mappa/archivio-localita-geografiche.jsonc', 'data/mappa/centri-layer-mappa.json',
              'data/mappa/mappa-polesine-originale.svg', 'data/mappa/rovigo-istat-20260101.geojson',
              'data/mappa/cavarzere-istat-20260101.geojson', 'assets/images/mappa-polesine.svg',
              'data/mappa/comuni-rovigo-istat-20260101.geojson',
              'assets/images/mappa-centri.svg', 'scripts/genera-mappa-polesine.py', 'scripts/genera-dati-pin.py']
    return dict(projection='EPSG:32632', viewbox=svg.get('viewBox'), width=int(svg.get('width')),
                height=int(svg.get('height')), locations=locations,
                lookup={k: sorted(v) for k, v in sorted(lookup.items())},
                source_hashes={name: hashlib.sha256((root / name).read_text(encoding='utf-8').encode('utf-8')).hexdigest() for name in inputs})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument('--check', action='store_true', help='Valida senza scrivere; fallisce se i dati derivati sono obsoleti')
    args = parser.parse_args()
    root = args.root.resolve()
    result = generate(root)
    output = root / 'data/mappa/localita-pin.json'
    serialized = json.dumps(result, ensure_ascii=False, indent=2, sort_keys=True) + '\n'
    if args.check:
        if not output.exists() or output.read_text(encoding='utf-8') != serialized:
            raise ValueError('Dati pin obsoleti: eseguire python scripts/genera-dati-pin.py')
    else:
        output.write_text(serialized, encoding='utf-8')
    ambiguous = [key for key, ids in result['lookup'].items() if len(ids) > 1]
    print(f"{len(result['locations'])} comuni validi; {len(ambiguous)} nomi ambigui.")


if __name__ == '__main__':
    try:
        main()
    except (ValueError, KeyError, TypeError, OSError) as error:
        sys.exit('Errore archivio geografico: ' + str(error))
