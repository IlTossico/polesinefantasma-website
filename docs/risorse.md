# Risorse e manutenzione tecnica

Il [README](../README.md) contiene panoramica e attività aperte. Qui sono raccolte le istruzioni di manutenzione. `public/`, `resources/` e `.local-preview/` sono output o strumenti locali ignorati da Git: non modificarli come sorgenti. `.local-preview/` è eliminabile: per nuove verifiche usare cartelle temporanee con pulizia finale, anche in caso di errore.

## Mappa dei sorgenti

| File o directory | Responsabilità |
| --- | --- |
| `hugo.toml` | Configurazione, lingua, funzionalità opzionali e output. |
| `layouts/baseof.html` | Head, metadati, CSS/JS minificati con fingerprint e struttura condivisa. |
| `layouts/home.html` | Home, mappa, Chi sono e Contatti. |
| `layouts/articoli/`, `layouts/partials/articles.html` | Archivio, articoli, crediti e pulsante per tornare in alto. |
| `layouts/partials/articles-pages.html`, `recent-posts.html`, `post-preview.html` | Selezione degli articoli, feed Home e anteprime condivise. |
| `layouts/partials/archive-sidebar.html`, `archive-option.html` | Filtri generati dai metadati. |
| `layouts/partials/header.html`, `footer.html`, `header-socials.html` | Navigazione, social e footer condivisi. |
| `layouts/partials/hero-image.html`, `hero-image-data.html`, `use-home-hero.html` | Foto, varianti responsive e selezione delle pagine con hero animata. |
| `layouts/_markup/render-image.html` | Immagini Markdown e didascalie. |
| `layouts/informational.html`, `404.html` | Informative ed errore 404. |
| `content/articoli/`, `archetypes/articoli.md` | Articoli Markdown e modello per nuove bozze. |
| `content/privacy.md`, `disclaimer.md`, `esplora/` | Contenuti delle altre pagine. |
| `assets/css/main.css` | Stili responsive e animazioni. |
| `assets/js/main.js`, `archive.js` | Interazioni condivise e filtri dell’archivio. |
| `assets/images/`, `static/images/articoli/` | Risorse grafiche e fotografie degli articoli. |
| `static/images/hero-fallback.webp` | Foto di sicurezza della hero. |
| `layouts/partials/icon.html`, `static/icons.svg`, `static/favicon.svg` | Icone locali e favicon. |
| `static/fonts/` | Font WOFF2 e licenze. |
| `layouts/partials/history-corner.html` | Triangolo storico opzionale. |
| `static/_headers` | Header HTTP di Cloudflare Pages. |
| `.vscode/tasks.json`, `.gitignore` | Anteprima automatica ed esclusione degli output. |

I nomi di file abbreviati nella mappa condividono la directory del primo percorso della riga.

## Anteprima e build

Usare **Hugo 0.169.0 Extended**, senza npm:

```powershell
hugo server -D
hugo build
```

L’anteprima usa normalmente `http://localhost:1313/`; la build scrive in `public/` senza deploy. La task VS Code **Hugo: server di sviluppo** si avvia con cartella attendibile, Hugo nel PATH e task automatiche abilitate (**Tasks: Manage Automatic Tasks in Folder**). Per fermarla o riavviarla usare **Tasks: Terminate Task / Run Task**. Evitare server duplicati; se la porta 1313 è occupata, controllare quella indicata nel terminale.

## Pagine e articoli

### Pagine condivise

- **Home:** testi di Chi sono e Contatti in `data/home.json`, struttura e mappa in `layouts/home.html`; anteprime condivise con Articoli. Il JSON è montato come risorsa Hugo per aggiornarsi anche con `hugo server`.
- **Informative:** modificare i rispettivi Markdown mantenendo `layout = 'informational'`. Il campo `title` genera l’H1: non duplicarlo nel corpo.
- **Esplora:** `content/esplora/` e `data/archivio.json` generano l’[Archivio del Polesine](#archivio-del-polesine).
- **Header e footer:** intervenire nei partial condivisi, senza duplicarne il markup nelle pagine.

### Creare un articolo

```powershell
hugo new content articoli/nome/index.md
```

Compilare l’archetipo, scrivere il contenuto e rimuovere `draft = true` per pubblicare. Mantenere il front matter **TOML delimitato da `+++`**, anche dal CMS. I nuovi articoli del CMS sono file `.md` direttamente in `content/articoli/`, come richiesto dal modello dell’Archivio.

| Campo | Uso |
| --- | --- |
| `title`, `date`, `description`, `comune` | Titolo, anteprima, data e filtri per luogo/periodo. |
| `hero_image`, `hero_title`, `hero_subtitle` | Foto e testi della hero dell’articolo. |
| `thumbnail` | Anteprima facoltativa; ripiega su `hero_image`. |
| `hero_position`, `hero_position_mobile` | Inquadratura, ad esempio `'center 35%'`. |
| `tags` | Conservati per usi futuri; non partecipano ai filtri. |
| `photographers`, `authors` | Elenchi di nomi per fotografie e testo/ricerca. |
| `photo_date` | Periodo fotografico in italiano, ad esempio `'gennaio 2024'`. |
| `lastmod` | Aggiornamento in formato ISO, ad esempio `'2026-11-21'`. |

Il titolo del front matter resta accessibile tramite un H1 nascosto; il titolo visibile si scrive nel Markdown con `#`. Il sottotitolo usa `***grassetto e corsivo***`.

I crediti sono generati dopo contenuto e fonti: © automatico, aggiornamento in italiano e voci vuote omesse. Non duplicarli nel Markdown. Il template legge il TOML per distinguere `lastmod` esplicito da quello automatico di Hugo. Per omettere i crediti usare elenchi e stringhe vuoti; `photo_date` compare solo insieme ai fotografi.

### Titoli, fonti e separatori

I titoli nel corpo `.articles-story` mantengono parole intere e righe bilanciate. `main.js` misura la barra H1 con `Range` e `ResizeObserver`, aggiornando `--heading-line-width` dopo font e resize; senza JavaScript usa la larghezza del contenitore. Barre H2/H3 e separatori sono definiti in `main.css`, senza coinvolgere hero e titolo nascosto.

Aprire la sezione **finale** delle fonti con:

```markdown
## Fonti e riferimenti {.article-sources}
```

La classe esclude dalle barre quel titolo e tutti gli H2/H3 successivi. I separatori `---` diventano `<hr>` ocra, larghi quanto il testo, spessi 3 px e con margini verticali di 24 px.

### Immagini e didascalie

Le immagini elaborabili da Hugo possono stare in `assets/` o nel bundle accanto a `index.md`; le immagini pubblicate direttamente possono stare in `static/images/articoli/`.

```markdown
![Testo alternativo](/images/articoli/fabbris/f1.webp "Didascalia della foto")
```

Il render hook aggiunge dimensioni e varianti responsive quando disponibili. La didascalia usa il titolo tra virgolette, oppure il testo alternativo; se entrambi mancano, è omessa.

Conservare dimensioni o proporzioni delle immagini per evitare spostamenti del layout. I file in `static/` sono pubblicati direttamente; l’elaborazione delle anteprime dipende dal render hook o dal partial utilizzato.

### Archivio e filtri

`articles-pages.html` esclude bozze, articoli futuri e scaduti, ordinando per data decrescente. La Home mostra i primi tre; il feed RSS degli articoli è `/articoli/index.xml`. Per eliminare le demo rimuovere i relativi Markdown e rigenerare il sito.

`archive.js` combina luogo e periodo, aggiorna conteggi e URL, ad esempio `/articoli/?luogo=Adria&periodo=2025-11`. Negli articoli i filtri rimandano all’archivio; senza JavaScript resta l’elenco completo. Sotto 768 px il pannello è inizialmente chiuso; senza JavaScript i filtri restano espansi.

Nell’archivio mobile la selezione aggiorna i risultati senza chiudere il pannello, che si richiude dalla barra dei filtri. I vecchi parametri URL `tag` vengono rimossi. Archivio e articoli condividono la griglia di `articles.html`: da 1200 px lo spazio a destra compensa la sidebar per centrare la colonna del testo.

## Hero e interazioni

### Foto e titoli hero

`assets/images/hero/captions.json` associa il percorso sorgente della fotografia al solo nome del luogo. Le voci vuote non mostrano nulla: non ricavare nomi dai contenuti dimostrativi. La didascalia segue la foto selezionata, anche casuale e nel fallback senza JavaScript; è esclusa da articoli, singoli luoghi dell’Archivio e relative gallerie. Nelle pagine territoriali descrive la fotografia, non necessariamente il territorio della pagina.

Aggiungere le foto WebP in `assets/images/hero/` e ricompilare. Hugo genera varianti responsive senza ingrandire gli originali. La selezione casuale evita, quando possibile, l’ultima foto salvata in `sessionStorage` (`polesine-hero-last`). Conservare `hero/background.webp` e `static/images/hero-fallback.webp` come fallback.

Le varianti della hero sono larghe 768, 1440 e 2560 px, con qualità WebP 84; `width`, `height` e `srcset` sono ricavati dalle immagini. Un `<template>` evita il download della foto non scelta. Senza JavaScript si usa il fallback; senza storage la scelta resta casuale ma può ripetersi.

Home usa la hero completa; Privacy, Disclaimer, Crediti, Archivio del Polesine, archivio Articoli e singoli articoli quella compatta. Negli articoli `data-fit-title` abilita sotto 768 px parole intere, righe bilanciate e riduzione del font solo se necessaria. Il calcolo richiede JavaScript, si aggiorna dopo i font e al resize e non modifica il sottotitolo o il desktop.

Le altezze responsive sono definite in `main.css`; la hero compatta mobile si adatta al contenuto. L’animazione usa `data-typewriter="pending"` e `.title-ink`: non estenderla al corpo degli articoli, alle informative o alla 404.

### Ritorno in alto e navigazione

`back-to-top.html` è incluso da `baseof.html`; stile e comportamento sono in `main.css` e `main.js`. Il pulsante compare oltre la hero scorrendo verso l’alto, è `inert` quando nascosto e al clic riporta il focus al logo. Posizione e safe area tengono conto del footer visibile; senza hero la soglia dipende dalla finestra.

Il menu `details/summary` diventa espandibile sotto 1200 px; JavaScript gestisce Escape, clic esterno e cambio di breakpoint. Nei Contatti, Clipboard API copia l’email su HTTPS/localhost; senza supporto resta `mailto:`.

Preservare focus, etichette accessibili e controlli di almeno 44 × 44 px. Animazioni e scorrimento fluido rispettano `prefers-reduced-motion`.

## Risorse grafiche

### Font utilizzati

| Font | Impiego | Licenza |
| --- | --- | --- |
| Special Elite | Nome del sito, titolo della hero e messaggio principale della 404. | Apache 2.0 |
| Source Sans 3 | Contenuti, titoli delle anteprime, H2/H3 degli articoli e sottotitolo corsivo della hero. | SIL OFL |
| Oswald | Menu, H1 degli articoli, titoli dell’archivio e della sidebar, Chi sono/Contatti, informative, numero e link Home della 404, scritta «La Storia». | SIL OFL |
| Inter | Footer. | SIL OFL |

Usare i file locali in `static/fonts/` e conservarne le licenze. Roboto è presente nella cartella ma non utilizzato dal CSS.

### Immagini e icone

- **Logo:** mantenere il PNG trasparente. `.brand-logo` usa una maschera CSS per colorarlo insieme al nome; dimensionarlo dal CSS.
- **Icone e favicon:** mantenere SVG locali; la favicon è richiamata come `/favicon.svg`, anche su URL annidati.
- **Mappa:** conservare proporzioni e scorrimento nel solo `.map-scroll`, utilizzabile da tastiera.
- **Palette:** `main.css` imposta lo schema chiaro; ocra delle barre `#b58b20`, hover condiviso `--menu-hover`. Verificare il contrasto quando si cambiano colori o sfondi.

### Layout condiviso

Le regole responsive sono in `main.css`: mantenere distinte Home, Articoli e livelli dell’Archivio. La mappa scorre soltanto in `.map-scroll`, utilizzabile da tastiera. Il footer usa tre colonne su desktop e si riordina su mobile; `body` e `.page-surface` in flexbox lo mantengono a fondo finestra nelle pagine corte, senza posizionamento fisso.

## Feature flags

In `hugo.toml`:

```toml
[params.features]
  wikipediaTriangle = false
```

`true` abilita il triangolo Wikipedia; `false` ne omette l’HTML. La 404 lo esclude sempre. Il componente usa `history-corner.html`, `assets/images/il-polesine.jpg` e lo sticky CSS dentro `.page-surface`, fermandosi sopra il footer. Il flag non modifica la mappa.

Usare booleani senza virgolette. Il server Hugo rileva il salvataggio della configurazione; per vedere il cambiamento online servono build e deploy. Il ritaglio della foto, tooltip e focus del componente sono gestiti in CSS.

## Cloudflare Pages e pubblicazione

Configurazione di riferimento, da confermare nel pannello Pages:

| Impostazione | Valore |
| --- | --- |
| Directory progetto | Radice del repository |
| Build di test | `hugo build --baseURL "$CF_PAGES_URL/"` |
| Output | `public` |
| Ambiente | `HUGO_VERSION=0.169.0` |

Per la produzione usare il dominio assoluto corretto con `--baseURL` o in `hugo.toml`: anche i link RSS dipendono da questo valore. Il feed generale `/index.xml` include le informative; per i soli articoli usare quello di Articoli. Il push sul branch collegato pubblica solo se i deploy automatici sono attivi.

### Redirect delle sezioni

`static/_redirects` viene copiato nella build e applicato da Cloudflare Pages: `/galleria` e `/galleria/` rimandano a `/esplora/` con stato 301. I vecchi percorsi dei singoli articoli sotto `/esplora/` e il feed `/esplora/index.xml` hanno redirect 301 espliciti verso `/articoli/`. Nessuna regola intercetta `/esplora/` o tutti i suoi sottopercorsi: la nuova pagina Esplora rimane indipendente. Conservare le regole dei vecchi articoli anche se si rimuovono le demo; evitare di riutilizzare quei percorsi per nuove pagine. Hugo in locale non applica queste regole HTTP.

### Pagina 404

`layouts/404.html` genera `public/404.html`, con header/footer ma senza hero fotografica o triangolo storico. `/404.html` serve per l’anteprima locale; sul deploy verificare un URL inesistente annidato, che deve rispondere **HTTP 404 senza redirect** e caricare le risorse. Non introdurre fallback SPA.

```powershell
curl.exe -I https://DOMINIO-DEL-SITO/percorso/inesistente/
```

### Indicizzazione provvisoria

**Da rivedere prima della pubblicazione definitiva:**

| Sorgente | Stato e intervento |
| --- | --- |
| `layouts/baseof.html` | Noindex HTML globale: rimuoverlo o limitarlo sulle pagine definitive, preservando 404 e sviluppo. |
| `static/_headers` | `X-Robots-Tag: noindex, nofollow` solo su `https://test.polesinefantasma.it/*`; mantenerlo o aggiornarlo secondo l’uso del test, senza estenderlo alla produzione. |
| `hugo.toml` | Sitemap disabilitata e `baseURL = '/'`: rivalutare la sitemap e impostare l’URL assoluto. |

`_headers` viene copiato nella build ma applicato da Pages, non da `hugo server`. Dopo il deploy verificare gli header di Home e informative sul test e la loro assenza sui domini principali. Controllare separatamente gli URL effettivi `pages.dev`, senza presumerne la protezione.

Non aggiungere un blocco generale `Disallow: /` sul test: impedirebbe ai crawler di leggere il noindex. Non esiste un `robots.txt` nei sorgenti; controllare anche eventuali regole gestite da Cloudflare. I controlli locali non dimostrano che le impostazioni siano già attive online.

Dopo il deploy usare `curl.exe -I` su Home e informative del test, domini principali e URL `pages.dev`: il noindex HTTP deve restare limitato al test. Verificare anche il metatag HTML, indipendente dagli header.

### Rigenerare la mappa del Polesine

`scripts/genera-mappa-polesine.py` usa senza rete gli snapshot in `data/mappa/`: confini ISTAT/OnData 2026 di Rovigo e Cavarzere, idrografia ARPAV e `centri-layer-mappa.json`. Conservare dati e `mappa-polesine-originale.svg`. Le coordinate provengono da GeoNames (CC BY 4.0), salvo Boara Polesine da OpenStreetMap, nodo 1241255220 (ODbL).

```powershell
python scripts/genera-mappa-polesine.py                # Entrambi i livelli
python scripts/genera-mappa-polesine.py --solo-centri  # Solo pallini ed etichette
```

Serve Python con pyproj; la generazione completa richiede anche Shapely >= 2.1. Sono strumenti di manutenzione, non dipendenze di Hugo. Per la copia esterna dello script passare `--root` con il percorso del repository.

Gli SVG in `assets/images/` sono trasparenti e condividono dimensioni 2400 × 967, viewBox, scala e proiezione UTM 32N (EPSG:32632): **non ritagliarli separatamente**. `mappa-polesine.svg` contiene sagoma e idrografia; `mappa-centri.svg` contiene i 18 centri, con ocra originale `#A1741D`. `layouts/home.html` li sovrappone tramite `.map-layers`, mantenendo proporzioni e scorrimento mobile. `--solo-centri` legge il viewBox dalla mappa esistente senza riscriverla.

Per aggiungere, rimuovere o modificare un centro, intervenire sul relativo oggetto in `data/mappa/centri-layer-mappa.json`:

- `label`: nome; `latitude`/`longitude`: coordinate reali WGS84 del pallino.
- `dx`/`dy`: spostamento della sola etichetta in unità SVG; `dx` negativo la dispone a sinistra del punto.
- `geonameid` oppure `osm_node`: identificativo numerico positivo e univoco; genera gli ID `centro-…` e `nome-…` (prefisso `osm-` per OSM).

Evitare nomi e ID duplicati; per rimuovere un centro basta eliminarne l’oggetto. Rigenerare con `--solo-centri` e verificare etichette, margini e sovrapposizione nel browser, anche su mobile: il posizionamento non è automatico e i punti fuori viewBox vengono rifiutati. Se cambia il numero di centri o l’estensione comune, aggiornare testo alternativo o dimensioni in `layouts/home.html`, poi ricompilare Hugo.

### Mappa dinamica: pin degli articoli

La Home sovrappone i due SVG geografici e i pin generati da `layouts/partials/mappa/pin.html`. Mantenere viewBox e dimensioni comuni, senza ritagli separati.

#### Archivi e fonti

| File | Funzione |
| --- | --- |
| `data/mappa/centri-layer-mappa.json` | Ex `centri.json`: soltanto i 18 centri disegnati, con coordinate GeoNames/OSM e offset delle etichette. |
| `data/mappa/archivio-localita-geografiche.jsonc` | Archivio modificabile dei luoghi riconosciuti dai pin: 525 località, comprese le sedi dei 50 comuni di Rovigo e di Cavarzere, frazioni, quartieri e località minori. |
| `data/mappa/comuni-rovigo-istat-20260101.geojson` | Snapshot ISTAT/OnData dei 50 comuni, usato per verificare copertura e nomi comunali. |
| `data/mappa/localita-pin.json` | Conversione generata: coordinate SVG, indice di nomi/alias e hash delle sorgenti. Non modificare manualmente. |
| `data/mappa/pin.toml` | Impostazioni del simbolo e dei raggruppamenti. |

Fonti: nodi `place` di [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL, estrazione Overpass del 30 novembre 2026), ritagliati sui confini ISTAT di Rovigo e Cavarzere distribuiti da [OnData](https://www.confini-amministrativi.it/api/v2/it/20260101/unita-territoriali-sovracomunali/29/comuni.geo.json) (CC BY 4.0). Provenienza, attribuzioni ed esclusioni sono registrate in `sources`; le singole voci riportano la fonte delle coordinate.

`centro_layer` riutilizza le coordinate dei centri già disegnati, senza duplicarle. Le note dell'archivio documentano la discrepanza di confine di Frassinelle, verificata sulla fonte comunale, e l'esclusione di un nodo Papozze con coordinate approssimative. L'archivio non è esaustivo e non si aggiorna dalla rete.

#### Aggiungere o correggere una località

Modificare il JSONC, seguendo istruzioni ed esempio nel commento iniziale. Prima cercare il luogo esistente; per una variante del nome basta `aliases`. Una nuova voce richiede `id` univoco e stabile, `name`, `comune`, `aliases`, `latitude`, `longitude` e `source`. Usare coordinate del centro abitato da OSM o fonti istituzionali: WGS84/EPSG:4326, gradi decimali numerici con punto. Non usare coordinate dell'edificio esplorato o centroidi amministrativi.

Maiuscole, accenti italiani, spazi e punteggiatura sono normalizzati automaticamente. Gli alias indicano lo stesso luogo, non frazioni vicine. Per gli omonimi usare `Nome località (Comune)` nel campo `comune` dell'articolo oppure alias univoci documentati: i nomi ancora ambigui non generano pin.

Per aggiungere anche un pallino e un'etichetta alla mappa, inserire il centro in `centri-layer-mappa.json` con gli offset, aggiornare la località JSONC a `centro_layer` eliminando le coordinate duplicate, poi rigenerare il layer dei centri e i dati pin. `comune_capoluogo` identifica una sede comunale e non va aggiunto alle normali frazioni.

```powershell
python -m pip install pyproj                         # Solo se manca nell'ambiente di manutenzione
python scripts/genera-mappa-polesine.py --solo-centri # Solo dopo modifiche al layer grafico
python scripts/genera-dati-pin.py                    # Dopo modifiche a località, centri o proiezione
python scripts/genera-dati-pin.py --check            # Controlla senza scrivere
hugo --minify
```

La conversione riutilizza `projection` di `scripts/genera-mappa-polesine.py`: EPSG:32632, metri divisi per 100 e origine dello SVG originale. Valida coordinate, fonti, unicità, copertura comunale e coerenza dei livelli. Hugo verifica gli hash delle sorgenti, compatibili tra Windows e Cloudflare Pages, e blocca dati obsoleti indicando come rigenerarli. Versionare insieme archivio e JSON derivato; per la normale build Pages basta Hugo, senza Python.

#### Articoli, simboli e interazione

`layouts/partials/mappa/dati-pin.html` usa `articles-pages.html`: include i demo pubblicati ed esclude bozze, date future e contenuti scaduti. Dal solo campo `comune` raggruppa gli articoli per località, senza unire luoghi vicini. Le modifiche agli articoli richiedono soltanto una build Hugo.

`data/mappa/pin.toml` centralizza forma, dimensioni, colori, tipografia, area interattiva, offset e soglia `single_pin_from`. Il simbolo riutilizzabile mostra un pallino per 1 articolo, pin sovrapposti per 2–3 e un solo pin numerato da 4 in poi. La punta anteriore resta sulla coordinata geografica; i numeri si adattano alle cifre.

Senza JavaScript i pin rimandano all’articolo o all’archivio. `assets/js/map-popup.js` apre una sola anteprima, gestisce tastiera, chiusura e focus; sotto 768 px usa un pannello inferiore e nasconde il Back to Top.

`data-articles-src` indica `data/mappa-articoli.<hash>.json`, prodotto da `dati-pin.html` con soli articoli/località pubblicati e miniature. Il JSON viene scaricato alla prima apertura e riutilizzato; le immagini sono create per il popup selezionato. In caso di errore restano link originale e possibilità di ritentare. Il catalogo geografico completo non viene inviato al frontend.

Stili popup e animazioni sono nei blocchi `.map-popup` e `.map-pins` di `main.css`; la geometria dei simboli resta in `data/mappa/pin.toml`. `map-popup.js` converte gli spostamenti in unità SVG, mantiene la punta ancorata e i numeri leggibili. Preservare area interattiva fissa, `aria-expanded`, hover limitato ai puntatori precisi e `prefers-reduced-motion`.

#### Verificare e risolvere problemi

```powershell
python scripts/verifica-pin-mappa.py
```

Richiede Hugo nel PATH e pyproj (gli strumenti locali conservati in `%TEMP%/polesinefantasma-map-tools` si usano con `$env:PYTHONPATH = Join-Path $env:TEMP 'polesinefantasma-map-tools'`); verifica selezione, raggruppamenti, aggiornamenti, alias e dati invalidi in una copia nella cartella temporanea di sistema, rimossa automaticamente anche in caso di errore. Per nomi sconosciuti o ambigui, l'avviso indica località e articolo: controllare `comune` e archivio, convertire se cambia il JSONC e ricompilare. Correggere coordinate sulla fonte, senza pin di ripiego. Dopo modifiche geografiche o di stile verificare anche allineamento, scorrimento mobile e focus nel browser.

### Feed RSS degli articoli

`layouts/articoli/rss.xml` usa la stessa selezione di `articles-pages.html`. Link RSS in Home e autodiscovery in `baseof.html` derivano dall’output della sezione, senza dominio hardcoded.

## Archivio del Polesine

`/esplora/` segue Archivio → territorio → luogo → materiali, senza sidebar. Comuni, frazioni e località sono elencati alfabeticamente solo con materiale pubblicato. Il contenitore e le griglie dei vari livelli sono definiti in `main.css`; il breadcrumb è nei livelli successivi.

### Catalogo e pubblicazione

Fonte unica: `data/archivio.json`. Gli ID usano minuscole, numeri e trattini; sono stabili e univoci fra tutti i territori, oppure nella singola collezione per le altre entità.

| Entità | Campi e collegamenti |
| --- | --- |
| `comuni`, `frazioni`, `localita` | `id`, `title`, `tipo`, `published`, `subtitle`, eventuale `comune_id`, `fonte_amministrativa`, `stemma`, `stemma_crediti`; `description` e `hero_image` facoltativi. |
| `luoghi` | `id`, `title`, `published`, `territorio_id`, `cover`, `description`, eventuale `hero_image`. |
| `articoli` | `id`, `luogo_id`, `published`, `page`: percorso del Markdown originale, senza copiarne il contenuto. |
| `gallerie` | `id`, `luogo_id`, `title`, `published`, `description`, `credits` generali facoltativi; `images` con solo `src` obbligatorio e `alt`, `caption`, `credits`, `thumbnail` facoltativi. |
| `video`, `fonti` | `id`, `luogo_id`, `title`, `published`, `description`, `url`. |

Pubblicare territorio, luogo e almeno una risorsa valida: articolo non in bozza/futuro/scaduto, galleria non vuota, video o fonte con URL. Il modello `layouts/partials/archivio/model.html` valida ID e riferimenti; `content/esplora/_content.gotmpl` genera automaticamente pagine HTML di territori, luoghi e gallerie. Non è obbligatorio avere un articolo; il solo upload di immagini non pubblica pagine.

`hugo.toml` monta `data/archivio.json` come risorsa virtuale `assets/data/archivio.json`, mantenendo gli asset esistenti. Il modello usa `resources.Get` per rigenerare anche con `hugo server`: non sostituirlo con `readFile`, che non attiva l’aggiornamento dell’adapter. Il JSON resta nella posizione originale e non viene pubblicato come asset.

Il catalogo contiene i 50 comuni di Rovigo, Cavarzere e otto frazioni di Adria: Baricetta, Bellombra, Bottrighe, Ca’ Emo, Cavanella Po, Fasana, Mazzorno Sinistro e Valliera, documentate dal [Piano performance comunale 2017–2019](https://myp3.comune.adria.ro.it/myportal/C_A059/api/content/download?id=5db2cdd43ea4f000db95e686). Passetto e Voltascirocco sono elencate come località nel precedente piano di Protezione Civile, non aggiunte come frazioni; Panarella e Lama Pezzoli non appartengono all’elenco.

Gli ID determinano gli URL sotto `/esplora/`: rinominare i titoli non richiede nuovi ID. Cambiare `territorio_id` sposta la scheda Archivio e richiede un redirect se già pubblicata, senza cambiare l’URL dell’articolo. Il CMS modifica lo stesso catalogo JSON; mappa e pin Home restano indipendenti.

### Hero e gallerie

Esplora mantiene titolo, sottotitolo e foto casuali da `assets/images/hero/*.webp`, con il fallback condiviso. Tutti i livelli usano la hero compatta; `baseof.html` richiama l’header dedicato `archivio/header.html`.

Le gallerie mostrano nella hero soltanto «Fotografie», senza sottotitolo. Nei livelli territorio, luogo e galleria il titolo non viene ripetuto sotto il breadcrumb; nei livelli luogo e galleria è omessa anche la descrizione introduttiva, conservata nei dati.

**Hero di territori e luoghi esclusivamente dalle immagini degli articoli associati**, mai dalle gallerie esterne: prima foto locale disponibile fra `hero_image`, `thumbnail` e immagini Markdown. `hero_image` nei dati può scegliere solo fra queste; senza foto pertinenti resta lo sfondo neutro. I percorsi con o senza `/` iniziale sono equivalenti. Il sottotitolo del territorio usa `subtitle`; quello del luogo deriva dal primo articolo con `hero_subtitle`, altrimenti è assente.

Le gallerie accettano immagini locali in `assets/` o `static/`, oppure URL HTTPS. Hugo genera anteprime WebP locali; `thumbnail` consente un’anteprima separata. Per URL esterni senza `thumbnail`, la griglia carica direttamente `src`: fornire una miniatura per rimandare il download dell’originale alla lightbox.

`assets/js/gallery.js` gestisce dialog, frecce, Esc, swipe, focus e ripristino dello scorrimento. Carica solo l’originale selezionato e rimuove `src` alla chiusura; senza JavaScript il link apre l’originale. Le immagini mantengono le proporzioni. `ResizeObserver` e `load` aggiornano i bordi effettivi: frecce laterali desktop, inferiori mobile, didascalia sotto la foto e spazio di sicurezza quando necessario. La lightbox distingue `alt` da `caption` e aggiunge i crediti presenti nella stessa area del contatore. Solo per i vecchi oggetti senza proprietà `caption` usa ancora `alt` come didascalia; una `caption` esplicitamente vuota resta nascosta. Storage S3/NAS escluso dall’integrazione attuale.

Video e fonti aprono il collegamento esterno, senza embed. Il template ricava l’ID dagli URL YouTube `watch`, `shorts`, `embed`, `live` o `youtu.be` e usa `https://i.ytimg.com/vi/ID/hqdefault.jpg` con lazy loading; per URL non riconosciuti conserva la copertina del luogo.

### Stemmi e Crediti

Per un simbolo proprio compilare `stemma` e `stemma_crediti`. Con `stemma` vuoto si eredita da `simbolo_comune_id` o `comune_id`; altrimenti si usa `static/images/comuni/simbolo-territorio.svg`, segnaposto non araldico. Le frazioni di Adria ereditano il simbolo comunale: documentazione storica e [fonte locale di Bottrighe](https://www.bontemponi.it/il-gruppo/bottrighe/) non hanno fornito riproduzioni storiche verificate da riutilizzare; nessuno stemma è stato ridisegnato.

`stemma_crediti` separa `autore`, `provenienza`, `url_provenienza`, `url_originale`, `licenza`, `url_licenza`, `modifiche` e `note`, modificabili anche nel CMS. Dati ignoti restano vuoti o esplicitamente non documentati.

`crediti-stemmi.html` riusa `(partial "archivio/model.html" .Page).towns`: **solo i simboli visibili** entrano in `/crediti/`, collegata dal footer. Gli stemmi ereditati conservano nome e metadati del comune anche se non visibile; il percorso deduplica i simboli condivisi. Il segnaposto è escluso. Il catalogo completo rimane nel repository: aggiornare i dati e ricompilare, senza modificare la pagina.

## Amministrazione Sveltia CMS

`/admin/` è servito da `static/admin/`, indipendente dal layout del sito. `index.html` fissa **Sveltia CMS 5.1.0**; `app.js` registra per tutti gli utenti i campi di `fields.js` e avvia il CMS con `config.js`. Immutable.js **5.2.1**, richiesto dagli hook Sveltia, viene caricato prima dell’avvio: se il CDN non risponde, l’editor non si apre senza validazione. Non sostituire gli URL con `latest` o versioni non fissate; per aggiornare ripetere i controlli sotto.

La configurazione pubblica punta esclusivamente a `IlTossico/polesinefantasma-website`, branch **`feat/sveltia-cms`**, con salvataggio diretto. Non usare il branch predefinito remoto `coming-soon`. Nessuna dipendenza npm nella build del sito; il CMS e le sue dipendenze CDN sono caricati solo nell’admin.

Durante lo sviluppo, `hugo.toml` imposta `Cache-Control: no-store` su `/admin/**` tramite `server.headers`, applicato esclusivamente da `hugo server`. Su `localhost`, `127.0.0.1` e `[::1]`, il bootstrap assegna inoltre un identificatore `dev` a ogni avvio, propagato da `app.js` a `config.js` e `fields.js`, e da questo a `photos.js`: evita anche il riuso di moduli già memorizzati prima della regola HTTP. Un normale ricaricamento aggiorna l’intero grafo; non servono cambi di porta o cancellazioni dello storage. Sui domini di produzione gli URL restano privi del parametro `dev`; `_headers`, sessioni, preferenze e bozze non vengono modificati. Il pannello Developer mostra la configurazione acquisita all’avvio. Non attivare ricaricamenti automatici mentre si modifica un contenuto.

### Uso e limiti

- Articoli in TOML; pagine statiche in Markdown; Home in JSON; Archivio nello stesso JSON esistente. I file restano modificabili a mano. L’editor Markdown usa la [modalità sorgente nativa](https://sveltiacms.app/docs/fields/richtext#modes) per conservare shortcode e sintassi Hugo. Il CMS può normalizzare spaziatura e terminatori di riga.
- Gli articoli sono eliminabili, anche con selezione multipla. Sveltia blocca l’operazione se un articolo è ancora associato nell’Archivio tramite il campo obbligatorio `page`: rimuovere o sostituire prima le associazioni e salvare il catalogo. Il blocco riguarda tutta la selezione, evitando eliminazioni parziali e riferimenti interrotti.
- Il catalogo è un documento unico con elenchi richiudibili. `pf-reference` riusa il selettore nativo e legge i dati correnti: nomi visibili, ID salvati, senza duplicare comuni o frazioni. Gli hook rifiutano ID duplicati e riferimenti inesistenti. Non rinominare gli ID esistenti; coordinare modifiche simultanee allo stesso file.
- `pf-gallery` riusa il selettore multiplo nativo e conserva `images` come oggetti, senza migrazioni. I dettagli degli scatti sono facoltativi e chiusi inizialmente; ordine e campi preesistenti vengono conservati. Caricare WebP già preparati, senza ridimensionamento distruttivo. I nuovi file vanno in `assets/images/articoli/`; i file precedenti in `static/` restano selezionabili in sola lettura.
- Caricare le hero WebP nella libreria Hero e associare il percorso sorgente al nome del luogo nel dizionario delle didascalie. Le rinomine richiedono l’aggiornamento della chiave. Non usare URL esterni per le hero degli articoli, non supportati dal relativo template.
- I controlli delle bozze e delle date restano quelli di Hugo; `published` da solo non rende visibile un luogo senza risorse valide. L’anteprima CMS non esegue Hugo: verificare su anteprima locale o Pages.
- Sveltia usa la lingua del browser; per fissare l’italiano scegliere **Impostazioni → Lingua → Italiano**. I controlli personalizzati non dipendono dall’account o dalla modalità locale.

### Cataloghi di fotografi, autori e tag

Le date dell'editor Articoli usano calendari HTML in `static/admin/dates.js`. Date di pubblicazione e aggiornamento conservano eventuali orari preesistenti; programmazione e scadenza espongono anche l'orario. Le modifiche al giorno preservano secondi e fuso del valore originale. `photo_date` resta una stringa: i selettori anno/mese scrivono anno o mese italiano e anno; un valore ISO completo conserva giorno e suffisso temporale e non permette di eliminare il mese perdendo precisione. Valori storici non riconosciuti restano visibili e invariati finché non vengono sostituiti. Nessun formato pubblico viene modificato.

**Cataloghi**, subito dopo Articoli, apre Fotografi, Autori e Tag. I dati permanenti sono gli array JSON in `data/cataloghi/`. I tre file vuoti in `static/admin/cataloghi/` servono soltanto come ingressi di navigazione: `pf-catalog-link` apre il relativo elenco nativo. Le raccolte restano abilitate per consentire la creazione dalle relazioni; `fields.js` nasconde solo i duplicati nel menu laterale tramite l'attributo `hidden`, rispettato anche dalla navigazione a tastiera. Il CSS locale dell'admin ne assicura la visibilità corretta. Ricontrollare questi adattatori aggiornando Sveltia.

Negli articoli i tre campi sono relazioni native multiple con ricerca. **Aggiungi** crea una voce insieme al salvataggio dell'articolo; annullando l'articolo non viene creata una voce isolata. I valori salvati restano elenchi di stringhe TOML, senza ID aggiunti agli articoli. I nomi identici sono rifiutati dalla validazione `unique`; evitare varianti dello stesso nome per maiuscole o accenti.

`title` conserva il nome usato nei riferimenti e `identity` ne impedisce la modifica dopo la creazione; `label` modifica il nome visualizzato nel CMS senza cambiare gli articoli o i nomi pubblici. Per sostituire un nome pubblico, creare la voce corretta e sostituirla negli articoli interessati. L'eliminazione nativa mostra i riferimenti coinvolti e rimuove la voce dai relativi elenchi nello stesso salvataggio. Non eliminare o rinominare manualmente i valori del catalogo ignorando i riferimenti.

`python scripts/sincronizza-cataloghi.py` recupera le voci degli articoli esistenti, preservando etichette personalizzate e voci non utilizzate. Non riscrive gli articoli e non elimina voci. L'importazione confronta Unicode normalizzato e maiuscole/minuscole; si ferma sulle varianti ambigue prima di scrivere. Ripeterla dopo aggiunte manuali di nomi fuori dal CMS; le aggiunte dall'editor sono già registrate dalla relazione nativa.

### Libreria Fotografie

Dalla pagina **Articoli**, il collegamento **Fotografie dell’Archivio** apre il catalogo con la libreria filtrabile. La terza icona dopo **Ordina** apre invece il pannello media nativo sulla cartella `/static/images/articoli`, con URL pubblici `/images/articoli`. Hero e anteprime mantengono i selettori precedenti; il campo Markdown dichiara esplicitamente `/assets/images/articoli` e `/images/articoli` per conservare la destinazione dei caricamenti. La raccolta separata delle foto preesistenti resta in sola lettura; il pannello Articoli usa gli stessi file, senza copie.

### Pagine dell'Archivio

**Archivio del Polesine** apre tre ingressi nativi: Catalogo territoriale, Luoghi documentati e Libreria fotografica. I JSON vuoti in `static/admin/archivio/` sono esclusivamente ingressi di navigazione. `pf-archive-route` apre la pagina richiesta nel controllo `pf-archive` di `static/admin/archive.js`. La raccolta tecnica `archivio-dati`, nascosta nel menu, continua a leggere e salvare solo `data/archivio.json`; il vecchio collegamento `#/collections/archivio/entries/catalogo` viene reindirizzato. Le sottopagine condividono la stessa bozza e il pulsante nativo Salva: navigare tra loro non salva implicitamente.

La bozza di lavoro risiede nel campo temporaneo `_archive`. Prima del salvataggio, lo hook valida e trasferisce il suo contenuto nella radice del documento, eliminando i campi temporanei. Lo schema originale rimane dichiarato in `config.js`, con i controlli nascosti solo nell'interfaccia, per riconoscere i riferimenti e i file caricati. Non cambiare questo schema senza verificare serializzazione e protezioni native. Le modifiche concorrenti riguardano ancora un solo documento: coordinare gli interventi, anche se effettuati in sottopagine diverse.

I comuni sono ordinati alfabeticamente. Frazioni e località preesistenti si gestiscono dalla scheda del comune, senza una sezione separata Altre località e senza cambiare il tipo o gli ID salvati. I nuovi ID sono generati dal nome, con suffisso numerico in caso di collisione; quelli presenti non sono modificabili nell'interfaccia. Luoghi e risorse vengono creati nel contesto geografico corrente. Gli articoli associati si scelgono fra i percorsi già usati nell'Archivio oppure inserendo il percorso `/articoli/slug` di un altro articolo esistente. Lo hook verifica la sintassi; non verifica l'esistenza di nuovi percorsi inseriti manualmente. Le eliminazioni che introducono riferimenti territoriali interrotti sono rifiutate; rimuovere prima le associazioni e poi salvare.

La libreria fotografica deriva dai dati correnti della bozza: gallerie, copertine dei luoghi e preferenze hero del catalogo, comprese le bozze. Un percorso condiviso compare una volta, con i suoi utilizzi. Ricerca e filtri Comune, Frazione, Luogo e Fotografo usano tali associazioni, senza copiare riferimenti geografici nelle fotografie. I file non associati e le immagini presenti soltanto nei corpi degli articoli restano nella libreria media nativa. Sono renderizzate inizialmente al massimo 60 miniature con `loading="lazy"`; Mostra altre aggiunge i successivi 60 elementi.

Dalla libreria si sceglie una galleria di destinazione per caricare più fotografie o riutilizzarle. Lo stesso controllo resta nelle schede dei luoghi. `author`, crediti, testo alternativo, didascalia e miniatura sono facoltativi; il riuso conserva gli oggetti esistenti senza ricopiare i file. Il fotografo offre suggerimenti dal catalogo: Hugo espone una copia JSON di `data/cataloghi/` sotto `/admin/cataloghi/data/`, aggiornata dal server locale o dal deploy; i salvataggi dei fotografi nella sessione notificano i selettori aperti. In remoto, modifiche di altre sessioni possono comparire nei suggerimenti soltanto dopo il deploy. La scelta resta un nome testuale, senza aggiungere ID o registrazioni automatiche al catalogo. Senza suggerimenti disponibili resta possibile inserire il nome manualmente. I crediti preesistenti restano ricercabili senza essere convertiti automaticamente in fotografi.

I sottocampi immagine `src` e `thumbnail` dichiarano i riferimenti al motore nativo Sveltia: l'eliminazione di un file referenziato da una galleria resta bloccata. La miniatura rimane facoltativa nell'editor. Rimuovere una fotografia elimina solo l'associazione; per campi facoltativi e Markdown restano gli avvisi nativi. Le cancellazioni esterne al CMS non sono protette. Nessun dato, percorso o metadato preesistente viene migrato. Gli URL HTTPS restano compatibili con una futura migrazione verso S3, che non è implementata.

Il collaudo visivo e funzionale delle nuove pagine va effettuato manualmente. Gli script browser preesistenti descrivono il precedente modulo unico: non costituiscono una verifica di questa interfaccia e richiedono un aggiornamento separato prima di essere riutilizzati.

### Completare autenticazione e anteprima remota

Il login remoto **non è configurato**: `backend.base_url` contiene intenzionalmente `https://configurare-authenticator.invalid`. I salvataggi su GitHub e il deploy non sono verificabili finché non vengono completati questi passaggi manuali:

1. Distribuire [Sveltia CMS Authenticator](https://github.com/sveltia/sveltia-cms-auth) in un Worker separato, tramite il pulsante ufficiale Deploy to Cloudflare; annotare l’URL HTTPS del Worker. Non integrare Additions o Zero Trust.
2. Registrare una GitHub App nell’account proprietario: callback **`<URL_WORKER>/callback`**, Contents **Read and write**, Metadata **Read-only**; Pull requests e Workflows **No access** per il workflow diretto. Abilitare scadenza dei token; disabilitare webhook, Device Flow e autorizzazione OAuth durante l’installazione. Installare l’app **solo su questo repository**.
3. Nel Worker impostare `GITHUB_CLIENT_ID` e il secret cifrato `GITHUB_CLIENT_SECRET`. Non usare App ID o una chiave privata al posto del Client ID. Non mettere credenziali in questo repository, nel frontend o nelle variabili della build Pages.
4. Copiare dal pannello Pages l’hostname dell’alias stabile dell’anteprima di `feat/sveltia-cms` e inserirlo in `ALLOWED_DOMAINS` del Worker. Usare hostname senza schema, percorso o porta; evitare wildcard generali `*.pages.dev`. Aggiungere solo gli altri domini che devono realmente ospitare l’admin.
5. Sostituire esclusivamente `backend.base_url` in `static/admin/config.js` con l’URL del Worker. `auth_methods: [oauth]` abilita la GitHub App tramite Authenticator, senza PAT. Il branch resta `feat/sveltia-cms`; nessun client secret deve comparire nel file.
6. Su Cloudflare Pages verificare repository collegato, anteprime automatiche abilitate per quel branch, Hugo **0.169.0**, build `hugo build --baseURL "$CF_PAGES_URL/"` e output `public`. Non cambiare branch o dominio di produzione/coming-soon. Commit e push per distribuire questi file richiedono autorizzazione separata.
7. Sull’alias di anteprima aprire `/admin/`: provare login/logout, rinnovo sessione, account con e senza scrittura e un salvataggio seguito dal deploy automatico. I controlli locali non sostituiscono questa verifica. Un branch che vieta push diretti rende incompatibile il salvataggio semplice.

Il pannello admin è pubblico, ma le modifiche remote richiedono i permessi GitHub: nascondere campi nell’interfaccia non limita l’accesso al codice del repository. L’Authenticator resta ufficialmente disponibile; il progetto upstream propone anche Additions, non incluso in questa integrazione.

### Verifiche ripetibili

I primi due comandi non richiedono npm; Python/Hugo lavorano in una copia temporanea. Le prove browser usano il backend nativo `test-repo` nell’OPFS, senza commit né accesso GitHub. Non usare il workflow locale su questo checkout per tali prove: Sveltia può creare commit locali se l’utente lo ha abilitato.

```powershell
node scripts/verifica-cms.mjs
python scripts/verifica-cms-hugo.py

# Dipendenze di collaudo soltanto nella cartella temporanea, non nel progetto.
$env:PF_CMS_TOOLS = Join-Path $env:TEMP 'polesinefantasma-cms-tools'
npm.cmd install --prefix $env:PF_CMS_TOOLS --no-package-lock --no-audit --no-fund playwright @sveltia/cms@5.1.0 immutable@5.2.1 @sveltia/ui@0.97.0
$env:PF_CMS_KEEP_ARTIFACTS = '1'
try {
    hugo --destination "$env:TEMP/polesinefantasma-cms-check" --cacheDir "$env:TEMP/polesinefantasma-cms-check/cache"
    node scripts/verifica-cms-browser.cjs
    python scripts/verifica-cms-hugo.py
    node scripts/verifica-cms-browser.cjs
} finally {
    Remove-Item Env:PF_CMS_KEEP_ARTIFACTS
    Remove-Item -LiteralPath "$env:TEMP/polesinefantasma-cms-tests", "$env:TEMP/polesinefantasma-cms-check" -Recurse -Force -ErrorAction SilentlyContinue
}
```

Le prove browser richiedono Edge installato; usano i bundle esatti del pacchetto fissato anziché dipendere dalla disponibilità del CDN. La copia Hugo viene rimossa automaticamente; il browser elimina i propri artefatti salvo `PF_CMS_KEEP_ARTIFACTS=1`, necessario per passarli tra le prove. Il blocco sopra pulisce gli output condivisi alla fine. Le dipendenze di collaudo sono riutilizzabili e non sono copie del sito. Eseguire anche un controllo dell’admin su Firefox/Safari e su dispositivo fisico prima dell’uso editoriale definitivo.

## Risorse di terze parti: inventario e obblighi

Inventario documentale al 1 dicembre 2026; non certifica autorizzazioni mancanti. I Crediti pubblici sono in `content/crediti.md`, con gli stemmi generati dal catalogo.

### Font locali

Conservare copyright e licenze in `static/fonts/`, pubblicate sotto `/fonts/LICENSE-*.txt`.

| Famiglia e file | Licenza e titolare documentato |
| --- | --- |
| `special-elite-latin.woff2` | Apache 2.0, Brian J. Bonislawsky / Astigmatic: [metadati ufficiali](https://github.com/google/fonts/blob/main/apache/specialelite/METADATA.pb), `LICENSE-special-elite.txt` con copyright. NOTICE della famiglia non presente. |
| `source-sans-3-latin.woff2`, variante italic | OFL 1.1, Adobe; Reserved Font Name «Source». `LICENSE-source-sans-3.txt`. |
| `oswald-latin.woff2` | OFL 1.1, Oswald Project Authors. `LICENSE-oswald.txt`. |
| `inter-latin.woff2` | OFL 1.1, Inter Project Authors. `LICENSE-inter.txt`. |
| `roboto-latin.woff2`, variante italic | OFL 1.1 secondo `LICENSE-roboto.txt`, Roboto Project Authors. Distribuito da Hugo ma non usato dal CSS. |

[OFL 1.1](https://openfontlicense.org/open-font-license-official-text/) richiede copyright e licenza nelle copie e rispetto dei nomi riservati per i derivati, non un credito su ogni pagina. [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0), sezione 4: licenza, avvisi applicabili, modifiche e NOTICE se fornito. I Crediti non sostituiscono tali file. Provenienza dei subset e corrispondenza binaria non verificate.

### Cartografia e dati

| Risorsa in `data/mappa/` | Fonte, licenza e obblighi |
| --- | --- |
| `rovigo-istat-20260101.geojson`, `cavarzere-istat-20260101.geojson`, `comuni-rovigo-istat-20260101.geojson` | [ISTAT](https://www.istat.it/dati/open-data/), distribuzione [OnData](https://www.confini-amministrativi.it/), CC BY 4.0: citare fonte, distributore, licenza e trasformazioni. Non confondere licenza del software e dei dati. |
| `centri-layer-mappa.json` | [GeoNames](https://download.geonames.org/export/dump/readme.txt), CC BY 4.0; Boara Polesine da OSM, nodo 1241255220. Conservare ID, attribuzioni e distinzione delle fonti. |
| `archivio-localita-geografiche.jsonc`, `localita-pin.json` | [OpenStreetMap](https://www.openstreetmap.org/copyright), Overpass 30 novembre 2026, ODbL 1.0: attribuzione e avviso della licenza; per database derivati distribuiti verificare condivisione e disponibilità. Non assegnare una CC o MIT unica all’archivio misto. |
| `idrografia-arpav.geojson` | ARPAV WFS `https://gaia.arpa.veneto.it/geoserver/ows`, layer `geonode:v_idrografia_rete`: licenza specifica non recuperata. Il [regolamento 2017](https://www.arpa.veneto.it/api/arpav/amministrazione-trasparente/file-e-allegati/accesso-telematico-e-riuso-dei-dati/regolamento_accesso_telematico_e_riutilizzo-dei_dati_2017.pdf/%40%40display-file/file/%40actions) prevede CC BY 3.0 salvo eccezioni: ottenere la scheda del layer, senza dedurre la licenza dall’accesso WFS o da altri dataset. |
| `sources.comune_frassinelle` nel JSONC | Fonte comunale e data di consultazione conservate; licenza specifica delle coordinate non documentata. |
| `mappa-polesine-originale.svg` | Sagoma precedente `sagoma-provincia-rovigo.svg` non presente: provenienza iniziale irrisolta. Lo script ricostruisce i confini ISTAT ma conserva stile e riferimento geometrico precedenti. |

Gli SVG in `assets/images/mappa-*.svg` combinano queste fonti: conservare attribuzioni e indicazioni delle elaborazioni, senza presumere una licenza unica. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) richiede fonte, licenza e modifiche. Secondo le [linee guida OSMF](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines), i Crediti da soli non dimostrano la conformità della mappa: restano da valutare attribuzione nelle sue vicinanze e disponibilità dell’eventuale database derivato.

### Immagini, stemmi e icone

| Risorse | Provenienza e limiti |
| --- | --- |
| Stemmi territoriali | Fonti puntuali in `stemma_crediti`. Adria/Rovigo: CC BY-SA 4.0, attribuzione, link, modifiche e ShareAlike sugli adattamenti; Cavarzere: pubblico dominio secondo la fonte. Per molti simboli istituzionali autore e riuso non sono documentati: verificare licenze e condizioni degli enti. |
| `static/icons.svg` | Nessun set, autore o licenza documentati: non attribuire per somiglianza a librerie note. Distinguere copyright delle forme e marchi social. |
| `assets/images/logo.png`, `static/favicon.svg`, `bimi/logo.svg` | Identità del progetto esclusa da MIT; componenti terze non documentate. BIMI non è caricato dal sito. |
| Foto Fabbris in `static/images/articoli/fabbris/` e relativa hero | `demo-01.md` cita Nicolò Raimondi, Filippo Guidi e Matteo Franzosi, senza attribuzione per file o autorizzazioni allegate. Non estendere i nomi ad altre immagini. |
| `assets/images/hero/*.webp`, `static/images/hero-fallback.webp`, `assets/images/articoli/volkswagen-golf-gti.webp` | Registro puntuale di fonte/licenza incompleto; nomi nei demo e prova CMS non attestano i diritti. Acquisire crediti e autorizzazioni. |
| `assets/images/il-polesine.jpg` | Fonte/licenza ignote; componente «La Storia» disabilitato. Il collegamento a Wikipedia non prova la provenienza dell’immagine. |
| `screenshot/`, `docs/inspiration.md` | Materiale di sviluppo non pubblicato da Hugo; non trasferirne implicitamente licenze o attribuzioni al sito. |

`COPYRIGHT.md` esclude le immagini dalla MIT ma non prova titolarità o autorizzazioni. Le varianti WebP non acquisiscono nuove licenze. Metadati e autorizzazioni non sono stati verificati sistematicamente.

### Software e librerie

Hugo: [Apache 2.0](https://github.com/gohugoio/hugo/blob/master/LICENSE). Gli script cartografici usano pyproj ([MIT](https://github.com/pyproj4/pyproj/blob/main/LICENSE)), basato su PROJ ([MIT](https://proj.org/en/stable/about.html)), e Shapely ([BSD 3-Clause](https://github.com/shapely/shapely/blob/main/LICENSE.txt)), basato su GEOS. Librerie ed eseguibili non sono distribuiti nel sito: se si ridistribuisce l’ambiente, verificare licenze delle versioni effettive e dipendenze transitive, includendo i relativi avvisi. La licenza degli strumenti non si trasferisce all’output.

I quattro script pubblici in `assets/js/` sono vanilla. Solo `/admin/` carica Sveltia CMS (MIT) e le relative dipendenze da UNPKG, con versioni fissate. YouTube e gli altri servizi sono link esterni; le anteprime video caricano immagini da `i.ytimg.com`. Nessun lockfile documenta l’intero ambiente: questo inventario non certifica le dipendenze dei binari installati.

## Simboli territoriali: manutenzione

Le fonti puntuali sono in `stemma_crediti`: preservare attribuzioni e incertezze sui diritti. In `static/images/comuni/` usare SVG ottimizzati o WebP senza ridisegnare i simboli. Raster: rimuovere soltanto i margini esterni, lato massimo 512 px senza ingrandimenti, qualità WebP 94 e trasparenza preservata. SVG: mantenere proporzioni, tracciati, copyright e metadati, eliminando soltanto dati editor e definizioni inutilizzate.

I campi facoltativi `stemma_viewbox`, `stemma_width`, `stemma_height` restano supportati dal renderer, ma non servono ai file già ritagliati. Originali piccoli o monocromatici, come Bagnolo di Po, richiedono risorse migliori dagli enti: non sono stati ricolorati o ricostruiti. Il CMS consente di sostituire file e metadati senza cambiare template.

