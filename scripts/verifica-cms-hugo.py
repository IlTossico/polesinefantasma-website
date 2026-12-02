"""Regressioni CMS/Archivio in una copia temporanea, senza modifiche o commit al progetto."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
from html.parser import HTMLParser

ROOT = Path(__file__).resolve().parents[1]
ARTIFACTS = Path(tempfile.gettempdir()) / 'polesinefantasma-cms-tests'


class GalleryLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == 'a' and 'data-gallery-image' in values:
            self.links.append(values)


with tempfile.TemporaryDirectory(prefix='polesinefantasma-cms-hugo-') as temp:
    source = Path(temp) / 'source'
    source.mkdir()
    for folder in ('assets', 'static', 'content', 'layouts', 'data', 'scripts'):
        shutil.copytree(ROOT / folder, source / folder)
    shutil.copy2(ROOT / 'hugo.toml', source / 'hugo.toml')
    output = Path(temp) / 'public'

    def build():
        run = subprocess.run(['hugo', '--source', str(source), '--destination', str(output),
                              '--cacheDir', str(Path(temp) / 'cache')],
                             capture_output=True, text=True, encoding='utf-8')
        assert run.returncode == 0, run.stdout + run.stderr

    def page(url):
        return (output / url.strip('/') / 'index.html').read_text(encoding='utf-8')

    archive_path = source / 'data/archivio.json'
    data = json.loads(archive_path.read_text(encoding='utf-8'))
    # Se il test browser è già stato eseguito, compilare anche i file realmente serializzati dal CMS.
    if (ARTIFACTS / 'archive-photos.json').exists():
        data = json.loads((ARTIFACTS / 'archive-photos.json').read_text(encoding='utf-8'))
        for photo in ARTIFACTS.glob('cms-prova-*.webp'):
            shutil.copy2(photo, source / 'assets/images/articoli' / photo.name)
        shutil.copy2(ARTIFACTS / 'article-roundtrip.md', source / 'content/articoli/test_pages_cms.md')
        if (ARTIFACTS / 'home-roundtrip.json').exists():
            shutil.copy2(ARTIFACTS / 'home-roundtrip.json', source / 'data/home.json')
            shutil.copy2(ARTIFACTS / 'credits-roundtrip.md', source / 'content/crediti.md')
        archive_path.write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
        build()
        assert 'Verifica round-trip TOML' in page('/articoli/test_pages_cms/')
        assert '/images/articoli/cms-prova-' in page('/esplora/rovigo/fabbris/fotografie-fabbris/')
        if (ARTIFACTS / 'home-roundtrip.json').exists():
            assert 'Chi sono verifica CMS' in page('/')
            assert 'Crediti verifica CMS' in page('/crediti/')
        print('PASS build Hugo dei contenuti salvati realmente da Sveltia nel test browser')

    used = {item['territorio_id'] for item in data['luoghi']}
    town = next(item for item in data['comuni'] if item['published'] and item['id'] not in used)
    fraction = next(item for item in data['frazioni'] if item['published'] and item['id'] not in used)
    for kind in ('articoli', 'gallerie', 'video', 'fonti', 'vuoto', 'bozza', 'galleria-vuota', 'url-vuoto'):
        place_id = f'cms-{kind}'
        data['luoghi'].append(dict(id=place_id, title=place_id, published=kind != 'bozza',
                                   territorio_id=town['id'], cover='', hero_image='', description=''))
        material = dict(id=f'risorsa-{kind}', luogo_id=place_id, published=True, title='Verifica')
        if kind == 'articoli':
            data[kind].append(dict(material, page='/articoli/demo-01'))
        elif kind in ('gallerie', 'galleria-vuota'):
            data['gallerie'].append(dict(material, images=[dict(src='/images/articoli/fabbris/f2.webp')]
                                               if kind == 'gallerie' else []))
        elif kind in ('fonti', 'bozza', 'url-vuoto'):
            data['fonti'].append(dict(material, url='' if kind == 'url-vuoto' else 'https://example.com/'))
        elif kind == 'video':
            data[kind].append(dict(material, url='https://www.youtube.com/watch?v=0Il1gRpt4Kg'))
    data['luoghi'].append(dict(id='cms-frazione', title='Verifica frazione', published=True,
                              territorio_id=fraction['id'], cover='', hero_image='', description=''))
    data['fonti'].append(dict(id='fonte-cms-frazione', luogo_id='cms-frazione', published=True,
                             title='Fonte', url='https://example.com/'))

    gallery = data['gallerie'][0]
    src = gallery['images'][0]['src']
    gallery['credits'] = 'Crediti generali'
    gallery['images'] = [dict(src=src, alt='Didascalia precedente'),
                         dict(src=src, alt='Testo alternativo', caption='Didascalia distinta', credits='Autore A'),
                         dict(src=src, alt='Solo accessibilità', caption='', credits=''), dict(src=src)]
    archive_path.write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
    build()
    for kind in ('articoli', 'gallerie', 'video', 'fonti'):
        assert f'/esplora/{town["id"]}/cms-{kind}/' in page(f'/esplora/{town["id"]}/')
        page(f'/esplora/{town["id"]}/cms-{kind}/')
    for kind in ('vuoto', 'bozza', 'galleria-vuota', 'url-vuoto'):
        assert f'/cms-{kind}/' not in page(f'/esplora/{town["id"]}/')
    assert f'/esplora/{fraction["id"]}/' in page('/esplora/')
    page(f'/esplora/{fraction["id"]}/cms-frazione/')
    print('PASS pubblicazione con ciascuna risorsa, esclusione dei casi non pubblicabili e pagina automatica della frazione')

    parser = GalleryLinks()
    parser.feed(page('/esplora/rovigo/fabbris/fotografie-fabbris/'))
    assert len(parser.links) == 4
    assert parser.links[0]['data-caption'] == 'Didascalia precedente'
    assert parser.links[1]['data-caption'] == 'Didascalia distinta'
    assert parser.links[1]['data-alt'] == 'Testo alternativo'
    assert parser.links[1]['data-credits'] == 'Autore A'
    assert parser.links[2]['data-caption'] == ''
    assert parser.links[2]['data-alt'] == 'Solo accessibilità'
    assert parser.links[3]['data-caption'] == ''
    assert all(link['data-gallery-credits'] == 'Crediti generali' for link in parser.links)
    print('PASS didascalia precedente, didascalia distinta, alt separato, foto senza dettagli e crediti generali')

    # Output isolato per il collaudo della lightbox con i casi di metadati sopra.
    if os.environ.get('PF_CMS_KEEP_ARTIFACTS') == '1':
        shutil.rmtree(ARTIFACTS / 'site', ignore_errors=True)
        shutil.copytree(output, ARTIFACTS / 'site')

    data['luoghi'].append(dict(data['luoghi'][0]))
    archive_path.write_text(json.dumps(data), encoding='utf-8')
    run = subprocess.run(['hugo', '--source', str(source), '--destination', str(output),
                          '--cacheDir', str(Path(temp) / 'cache')],
                         capture_output=True, text=True, encoding='utf-8')
    assert run.returncode != 0 and 'duplicato' in run.stderr + run.stdout
    print('PASS dati manuali invalidi rifiutati da Hugo')
