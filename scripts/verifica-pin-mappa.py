"""Verifiche dei pin in una copia temporanea; non modifica gli articoli originali.

Uso: python scripts/verifica-pin-mappa.py
Richiede Hugo nel PATH e pyproj. Non usa la rete.
"""
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
import tempfile


class PinsHTML(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.pins = []
        self.current = None
        self.cards = []
        self.card = None
        self.data_url = None
        self.feed(html)

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag == 'article' and 'post-preview' in attrs.get('class', '').split():
            self.card = {'comune': attrs.get('data-luogo', '')}
            self.cards.append(self.card)
        if tag == 'a' and self.card is not None and 'url' not in self.card:
            self.card['url'] = attrs.get('href')
        if 'map-pins' in attrs.get('class', '').split():
            self.data_url = attrs['data-articles-src']
        if tag == 'a' and 'map-pin' in attrs.get('class', '').split():
            self.current = dict(attrs, uses=0, numbers=[])
            self.pins.append(self.current)
        if self.current and tag == 'use':
            self.current['uses'] += 1
        if self.current and tag == 'text':
            self.current['numbers'].append(attrs)

    def handle_endtag(self, tag):
        if tag == 'a':
            self.current = None
        if tag == 'article':
            self.card = None


def main():
    root = Path(__file__).resolve().parents[1]
    helper = runpy.run_path(str(root / 'scripts/genera-dati-pin.py'))
    generated = helper['generate'](root)
    expected = json.loads((root / 'data/mappa/localita-pin.json').read_text(encoding='utf-8'))
    assert generated == expected, 'JSON geografico obsoleto'
    assert helper['normalize']('  ARQUÀ-PÓLESINE ') == helper['normalize']('Arqua\u0300 Polesine')
    original_files = list((root / 'content/articoli').glob('*.md')) + [root / 'assets/images/mappa-polesine.svg', root / 'assets/images/mappa-centri.svg']
    hashes = {p: hashlib.sha256(p.read_bytes()).hexdigest() for p in original_files}
    preview = root / '.local-preview'
    preview.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='verifica-pin-', dir=preview) as temporary:
        fixture = Path(temporary).resolve()
        assert fixture.is_relative_to(preview.resolve())
        for directory in ('layouts', 'assets', 'content', 'data', 'static'):
            shutil.copytree(root / directory, fixture / directory)
        shutil.copy2(root / 'hugo.toml', fixture / 'hugo.toml')
        (fixture / 'scripts').mkdir()
        for name in ('genera-dati-pin.py', 'genera-mappa-polesine.py'):
            shutil.copy2(root / 'scripts' / name, fixture / 'scripts' / name)
        articles = fixture / 'content/articoli'
        output = fixture / 'public'

        def build(*flags, success=True):
            run = subprocess.run(['hugo', '--source', str(fixture), '--minify', *flags], capture_output=True, text=True, encoding='utf-8')
            logs = run.stdout + run.stderr
            if not success:
                assert run.returncode != 0, logs
                return logs
            assert run.returncode == 0, logs
            parsed = PinsHTML((output / 'index.html').read_text(encoding='utf-8'))
            data = json.loads((output / parsed.data_url.lstrip('/')).read_text(encoding='utf-8'))
            return parsed, data['locations'], logs

        def article(name, place, extra=''):
            path = articles / ('pin-test-' + name + '.md')
            path.write_text('+++\ntitle = "Verifica pin ' + name + '"\ndate = "2020-01-01"\ncomune = ' + json.dumps(place, ensure_ascii=False) + '\n' + extra + '\n+++\nContenuto di verifica.\n', encoding='utf-8')
            return path

        parsed, groups, logs = build()
        archive_cards = PinsHTML((output / 'articoli/index.html').read_text(encoding='utf-8')).cards
        recognized_urls = {card['url'] for card in archive_cards
                           if len(expected['lookup'].get(helper['normalize'](card['comune']), [])) == 1}
        assert {a['url'] for g in groups for a in g['articles']} == recognized_urls
        for group in groups:
            target = expected['locations'][group['id']]
            assert (group['x'], group['y']) == (target['x'], target['y'])
            for item in group['articles']:
                assert all(item.get(key) for key in ('title', 'url', 'thumbnail', 'date'))
                assert (output / item['thumbnail'].lstrip('/')).is_file()
        print(f'OK: {len(recognized_urls)} articoli riconosciuti in {len(groups)} località; coordinate esatte e miniature esistenti.')
        # Da qui si usano soltanto contenuti sintetici nella copia, così i casi
        # restano validi anche dopo nuove pubblicazioni sul sito reale.
        for file in articles.rglob('*.md'):
            if file.name != '_index.md':
                file.unlink()

        for count in (1, 2, 3, 4, 12, 105):
            for file in articles.glob('pin-test-*.md'):
                file.unlink()
            for number in range(count):
                article(str(number), ' BÓTTRIGHE ' if number % 2 else 'Bottrighe (Adria)')
            parsed, groups, _ = build()
            group = next(g for g in groups if g['name'] == 'Bottrighe')
            assert len(group['articles']) == count
            pin = next(p for p in parsed.pins if p['data-location-id'] == group['id'])
            assert pin['uses'] == (count if count < 4 else 1), pin
            assert len(pin['numbers']) == (0 if count == 1 else 1)
            if pin['numbers']:
                number = pin['numbers'][0]
                assert number['text-anchor'] == 'middle' and float(number['font-size']) > 0
        print('OK: 1, 2, 3, 4, 12, 105 articoli; raggruppamento varianti e pin posteriori corretti.')

        for file in articles.glob('pin-test-*.md'):
            file.unlink()
        changed = article('variazione', 'Rottanova')
        _, groups, _ = build()
        assert any(g['name'] == 'Rottanova' for g in groups)
        article('variazione', 'Valliera')
        _, groups, _ = build()
        assert any(g['name'] == 'Valliera' for g in groups) and not any(g['name'] == 'Rottanova' for g in groups)
        changed.unlink()
        _, groups, _ = build()
        assert not any(g['name'] in ('Valliera', 'Rottanova') for g in groups)
        print('OK: aggiunta, modifica, eliminazione e frazioni senza etichetta geografica.')

        article('bozza', 'Bottrighe', 'draft = true')
        article('futuro', 'Bottrighe', 'publishDate = "2999-01-01"')
        article('data-futura', 'Bottrighe', 'date = "2999-01-01"')
        # Evita due campi date nel front matter dell'ultima fixture.
        future = articles / 'pin-test-data-futura.md'
        future.write_text(future.read_text(encoding='utf-8').replace('date = "2020-01-01"\n', ''), encoding='utf-8')
        article('scaduto', 'Bottrighe', 'expiryDate = "2021-01-01"')
        _, groups, _ = build('--buildDrafts', '--buildFuture', '--buildExpired')
        assert not any(g['name'] == 'Bottrighe' for g in groups)
        article('sconosciuto', 'Localita sicuramente inesistente')
        ambiguous = next(key for key, ids in expected['lookup'].items() if len(ids) > 1)
        article('ambiguo', ambiguous)
        _, groups, logs = build()
        assert 'non riconosciuta' in logs and 'pin-test-sconosciuto.md' in logs
        assert 'ambigua' in logs and 'pin-test-ambiguo.md' in logs
        assert sum(len(g['articles']) for g in groups) == 0
        print('OK: bozze, futuro e scadenze esclusi; avvisi per nomi mancanti e ambigui.')

        ambiguous_ids = {ident for ids in expected['lookup'].values() if len(ids) > 1 for ident in ids}
        for ident in sorted(ambiguous_ids):
            place = expected['locations'][ident]
            qualified = f"{place['name']} ({place['comune']})"
            if len(expected['lookup'].get(helper['normalize'](qualified), [])) == 1:
                article('ambiguo', qualified)
                _, groups, logs = build()
                assert 'pin-test-ambiguo.md' not in logs
                assert any(a['title'] == 'Verifica pin ambiguo' for g in groups for a in g['articles'])
                break
        else:
            raise AssertionError('Manca un caso di omonimia risolvibile col comune')
        print('OK: omonimia risolta con Nome (Comune), senza assegnazioni arbitrarie.')

        jsonc = fixture / 'data/mappa/archivio-localita-geografiche.jsonc'
        original = jsonc.read_text(encoding='utf-8')
        jsonc.write_text(original + '\n// Modifica non convertita\n', encoding='utf-8')
        assert 'dati geografici obsoleti' in build(success=False)
        probe = fixture / 'jsonc-prova.jsonc'
        probe.write_text('/* testa */ {"url":"https://example.org/a//b", "testo":"/*stringa*/", "array":[1,2,], // commento\n}', encoding='utf-8')
        assert helper['read_jsonc'](probe)['array'] == [1, 2]
        assert helper['read_jsonc'](probe)['url'] == 'https://example.org/a//b'
        print('OK: JSONC con URL, commenti e virgole finali; build bloccata sui dati obsoleti.')

        archive = helper['read_jsonc'](root / 'data/mappa/archivio-localita-geografiche.jsonc')
        for kind in ('duplicato', 'coordinate', 'fuori-confine', 'riferimento'):
            invalid = json.loads(json.dumps(archive))
            if kind == 'duplicato':
                invalid['localita'].append(invalid['localita'][0].copy())
            else:
                record = next(r for r in invalid['localita'] if 'latitude' in r)
                if kind == 'coordinate':
                    record['latitude'] = None
                elif kind == 'fuori-confine':
                    record.update(latitude=0, longitude=0)
                else:
                    record['centro_layer'] = 'Centro inesistente'
            jsonc.write_text(json.dumps(invalid), encoding='utf-8')
            try:
                helper['generate'](fixture)
            except ValueError:
                pass
            else:
                raise AssertionError('Dati invalidi accettati: ' + kind)
        print('OK: rifiutati ID duplicati, coordinate mancanti/fuori confine e riferimenti incoerenti.')

    assert all(hashlib.sha256(p.read_bytes()).hexdigest() == value for p, value in hashes.items())
    print('OK: articoli originali e SVG geografici non modificati dalle simulazioni.')


if __name__ == '__main__':
    main()
