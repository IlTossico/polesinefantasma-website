"""Mappa vettoriale riproducibile da snapshot ISTAT, ARPAV, GeoNames e OSM.
Uso: python scripts/genera-mappa-polesine.py [--root CARTELLA_PROGETTO] [--solo-centri]
Dipendenze: pyproj; shapely >= 2.1 solo per la mappa geografica. Nessuna rete.
"""
import argparse
import copy
import math
import hashlib
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path
from pyproj import Transformer

NS = 'http://www.w3.org/2000/svg'
ET.register_namespace('', NS)
ET.register_namespace('inkscape', 'http://www.inkscape.org/namespaces/inkscape')
def el(parent, tag, attrs=None, text=None):
    node = ET.SubElement(parent, '{'+NS+'}'+tag, attrs or {})
    node.text = text
    return node
def parts(g, kind):
    if g.geom_type == kind:
        yield g
    elif hasattr(g, 'geoms'):
        for p in g.geoms:
            yield from parts(p, kind)
def projection(ox, oy):
    transformer = Transformer.from_crs(4326, 32632, always_xy=True)
    def project(x, y, z=None):
        a, b = transformer.transform(x, y)
        if hasattr(a, '__iter__'):
            return [v/100+ox for v in a], [-oy-v/100 for v in b]
        return a/100+ox, -oy-b/100
    return project

def generate_centers(svg, data, project, root):
    centers = ET.Element('{'+NS+'}svg', dict(svg.attrib))
    el(centers,'title',{'id':'titolo'},'Centri abitati del Polesine')
    el(centers,'desc',{'id':'descrizione'},'Pallini ed etichette, sovrapponibili alla mappa geografica; sfondo trasparente.')
    left,top,width,height=map(float,svg.get('viewBox').split())
    seen=set()
    cities=json.loads((data/'centri-layer-mappa.json').read_text(encoding='utf8'))
    assert len(cities)==len({c['label'] for c in cities}), 'Nomi duplicati'
    city_layer=copy.deepcopy(ET.parse(data/'mappa-polesine-originale.svg').getroot().find("{*}g[@id='citta']"))
    centers.append(city_layer)
    city_layer=centers.find("{*}g[@id='citta']")
    markers=city_layer.find("{*}g[@id='pallini']");labels=city_layer.find("{*}g[@id='etichette']")
    for group in [markers,labels]:
        for child in list(group):group.remove(child)
    for c in cities:
        x,y=project(c['longitude'],c['latitude'])
        assert all(math.isfinite(v) for v in (x,y,c['dx'],c['dy'])), c['label']
        assert left <= x <= left+width and top <= y <= top+height, 'Centro fuori viewBox: '+c['label']
        source_id=c.get('geonameid', c.get('osm_node'))
        assert isinstance(source_id,int) and source_id>0, 'ID sorgente non valido: '+c['label']
        ident=str(source_id) if 'geonameid' in c else 'osm-'+str(source_id)
        assert ident not in seen, 'Identificativo duplicato: '+ident
        seen.add(ident)
        highlighted=c['label'] in ('Rovigo','Adria')
        dot=el(markers,'circle',{'id':'centro-'+ident,'cx':f'{x:.5f}','cy':f'{y:.5f}','r':'4' if highlighted else '3.1','data-lat':str(c['latitude']),'data-lon':str(c['longitude'])})
        el(dot,'title',text=c['label'])
        el(labels,'text',{'id':'nome-'+ident,'x':f"{x+c['dx']:.5f}",'y':f"{y+c['dy']:.5f}",'text-anchor':'end' if c['dx']<0 else 'start','font-size':'15.5' if highlighted else '12.5'},c['label'])
    el(centers,'metadata',text=json.dumps({'projection':'EPSG:32632', 'cities':cities, 'source':'GeoNames CC BY 4.0; Boara Polesine: OSM node 1241255220, ODbL', 'centri_sha256':hashlib.sha256((data/'centri-layer-mappa.json').read_bytes()).hexdigest()},ensure_ascii=False))
    output=root/'assets/images/mappa-centri.svg'
    output.write_text(ET.tostring(centers,encoding='unicode')+'\n',encoding='utf8')
    print(f'{output}: {len(cities)} centri; ocra recuperato dalla mappa originale.')

def centers_only(root):
    data=root/'data/mappa'
    svg=ET.parse(root/'assets/images/mappa-polesine.svg').getroot()
    original=ET.parse(data/'mappa-polesine-originale.svg').getroot()
    group=original.find("{*}g[@id='confini']/{*}g")
    ox,oy=map(float,re.search(r'translate\(([-\d.]+),([-\d.]+)\)',group.get('transform')).groups())
    generate_centers(svg,data,projection(ox,oy),root)

def run(root):
    from shapely.geometry import shape, box
    from shapely import transform
    from shapely.ops import unary_union
    data = root / 'data/mappa'
    original = data / 'mappa-polesine-originale.svg'
    svg = ET.parse(original).getroot()
    meta = json.loads(svg.find('{'+NS+'}metadata').text)
    boundaries = svg.find("{*}g[@id='confini']")
    original_polygon = boundaries.find('.//{*}polygon')
    outline_style = {k: original_polygon.get(k) for k in ('fill', 'stroke', 'fill-rule')}
    group = boundaries.find('{*}g')
    ox, oy = map(float, re.search(r'translate\(([-\d.]+),([-\d.]+)\)', group.get('transform')).groups())
    project = projection(ox, oy)
    def geo(name):
        return shape(json.loads((data/name).read_text(encoding='utf8'))['features'][0]['geometry'])
    rovigo, cavarzere = geo('rovigo-istat-20260101.geojson'), geo('cavarzere-istat-20260101.geojson')
    union = unary_union([rovigo, cavarzere])
    assert union.is_valid
    assert cavarzere.difference(union).area < 1e-12 and rovigo.difference(union).area < 1e-12
    territory = transform(union, project, interleaved=False)
    # Same UTM/100 scale as the original; a single union removes the shared border.
    def path(coords, closed=False):
        return 'M '+' L '.join(f'{x:.5f},{y:.5f}' for x,y,*_ in coords)+(' Z' if closed else '')
    boundaries.clear();boundaries.set('id','confini')
    rings = [r for p in parts(territory,'Polygon') for r in [p.exterior, *p.interiors]]
    el(boundaries,'path',dict(outline_style,d=' '.join(path(r.coords,True) for r in rings)))
    old_left, old_top, old_width, old_height = map(float,svg.get('viewBox').split())
    xmin,ymin,xmax,ymax=territory.bounds
    left,top=min(old_left,xmin-36),min(old_top,ymin-28)
    right,bottom=max(old_left+old_width,xmax+36),max(old_top+old_height,ymax+28)
    width,height=right-left,bottom-top
    svg.set('viewBox',f'{left:.5f} {top:.5f} {width:.5f} {height:.5f}')
    svg.set('height',str(round(2400*height/width)))
    frame=box(left+2,top+2,right-2,bottom-2)
    water=svg.find("{*}g[@id='idrografia']")
    # Retain original labels/styles. Rebuild geographical paths from extended ARPAV data.
    river_labels=water.find("{*}g[@id='nomi-fiumi']")
    for child in list(water):water.remove(child)
    old_names={w['name'] for w in meta['water_features']}
    extra={'CANALE GORZONE','CANALE CUORI','CANALE PRINCIPALE TARTARO OSELIN','FOSSA MONSELESANA'}
    records=[]
    for f in json.loads((data/'idrografia-arpav.geojson').read_text(encoding='utf8'))['features']:
        props=f['properties'];name=props['legenda']
        if name not in old_names|extra:continue
        g=transform(shape(f['geometry']),project,interleaved=False)
        if name not in {'FIUME PO','FIUME ADIGE'} and g.distance(territory)>20:continue
        g=g.intersection(frame)
        if g.is_empty:continue
        thickness=3.6 if name=='FIUME PO' else 2.9 if name=='FIUME ADIGE' else 2.2 if 'FIUME PO DI ' in name else 2.1 if 'CANALBIANCO' in name else 1.15
        node=el(water,'g',{'id':f"acqua-{props['hydroid']}",'data-name':name,'data-source-id':str(props['hydroid'])})
        el(node,'title',text=name)
        for line in parts(g,'LineString'):el(node,'path',{'d':path(line.coords),'stroke-width':str(thickness)})
        records.append({'hydroid':props['hydroid'],'name':name})
    water.append(river_labels)
    generate_centers(svg, data, project, root)
    svg.remove(svg.find("{*}g[@id='citta']"))
    svg.find('{*}desc').text='Polesine del progetto: provincia di Rovigo e intero comune di Cavarzere, uniti senza confine interno. Idrografia ARPAV. Centri abitati nel livello separato mappa-centri.svg. Sfondo trasparente.'
    meta.update(boundary_geometry_unchanged=False,boundary_sources=['https://www.confini-amministrativi.it/api/v2/it/20260101/unita-territoriali-sovracomunali/29.geo.json','https://www.confini-amministrativi.it/api/v2/it/20260101/comuni/027006.geo.json'],hydrography_bbox_crs84=[11.14,44.77,12.6,45.30],water_features=records,osm_source='https://www.openstreetmap.org/node/1241255220',osm_license='ODbL 1.0 - OpenStreetMap contributors')
    meta['source_sha256']={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(data.iterdir()) if p.is_file()}
    meta['boundary_svg']='data/mappa/mappa-polesine-originale.svg'
    meta['boundary_sha256']=hashlib.sha256(original.read_bytes()).hexdigest()
    meta['coordinate_transform']='UTM EPSG:32632 metres / 100, same original SVG origin; geographical union of ISTAT polygons'
    meta.pop('cities', None)
    svg.find('{*}metadata').text=json.dumps(meta,ensure_ascii=False)
    output=root/'assets/images/mappa-polesine.svg'
    output.write_text(ET.tostring(svg,encoding='unicode')+'\n',encoding='utf8')
    print(f'{output}: 2400 x {svg.get("height")}; {len(records)} tratti; sagoma valida, Cavarzere interamente incluso.')
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1])
    parser.add_argument('--solo-centri',action='store_true',help='Rigenera solo mappa-centri.svg usando il viewBox della mappa esistente')
    args=parser.parse_args()
    (centers_only if args.solo_centri else run)(args.root.resolve())
