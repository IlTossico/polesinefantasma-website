# Risorse e manutenzione tecnica

Il [README](../README.md) contiene panoramica e attività aperte. Qui sono raccolte le istruzioni di manutenzione. `public/`, `resources/` e `.local-preview/` sono output o strumenti locali ignorati da Git: non modificarli come sorgenti.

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

L’anteprima è normalmente su `http://localhost:1313/`; la build scrive in `public/` e non pubblica il sito. La task VS Code **Hugo: server di sviluppo** parte all’apertura della cartella se Hugo è nel PATH, la cartella è attendibile e le task automatiche sono abilitate. Evitare server duplicati; per fermarla o riavviarla usare **Tasks: Terminate Task** e **Tasks: Run Task**.

Se l’avvio automatico è disabilitato, usare **Tasks: Manage Automatic Tasks in Folder → Allow Automatic Tasks in Folder**. Un server avviato manualmente è indipendente dalla task; se la porta 1313 è occupata, controllare nel terminale quale porta usa Hugo. La prima elaborazione delle fotografie può richiedere più tempo; le build successive sfruttano la cache.

## Pagine e articoli

### Pagine condivise

- **Home:** testi, mappa e Contatti in `layouts/home.html`; anteprime condivise con Articoli.
- **Informative:** modificare i rispettivi Markdown mantenendo `layout = 'informational'`. Il campo `title` genera l’H1: non duplicarlo nel corpo.
- **Esplora:** `content/esplora/` e `data/archivio.json` generano l’[Archivio del Polesine](#archivio-del-polesine).
- **Header e footer:** intervenire nei partial condivisi, senza duplicarne il markup nelle pagine.

### Creare un articolo

```powershell
hugo new content articoli/nome/index.md
```

Compilare l’archetipo, scrivere il contenuto e rimuovere `draft = true` per pubblicare. Mantenere il front matter **TOML delimitato da `+++`**, anche nel futuro CMS.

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

I crediti vengono generati dopo contenuto e fonti: © automatico, data di aggiornamento in italiano e voci vuote omesse. Non duplicarli nel Markdown. Per distinguere `lastmod` esplicito dal valore automatico di Hugo, il template legge il front matter TOML. Sotto 768 px le intestazioni dei crediti vanno a capo, con 10 px tra i blocchi.

Esempio di compilazione dei crediti nel front matter:

```toml
photographers = ['Nome fotografo', 'Altro fotografo']
photo_date = 'gennaio 2024'
authors = ['Nome autore']
lastmod = '2026-11-21'
```

Per ometterli usare elenchi vuoti (`[]`) e stringhe vuote (`''`). `photo_date` viene mostrato insieme ai fotografi, non come voce autonoma. Su desktop intestazione e contenuto restano sulla stessa riga quando lo spazio lo consente.

### Titoli, fonti e separatori

H1/H2/H3 mantengono parole intere e usano `text-wrap: balance`. L’H1 misura 30,685 px sotto 768 px; su desktop usa `clamp(34px, 3.5vw, 48px)`.

La barra H1 è fissa, spessa 5 px e larga quanto la riga più lunga. `main.js` misura il testo con `Range` e aggiorna `--heading-line-width` tramite `ResizeObserver`, resize e caricamento dei font. Senza JavaScript usa la larghezza del contenitore del titolo. H2/H3 condividono le barre del feed: 112 px a riposo, 224 px in hover/focus e spessore 3 px.

Le barre usano `#b58b20`, con il bordo inferiore posizionato a `bottom: -8px` rispetto al titolo. H2/H3 si estendono con `scaleX(.5)` → `scaleX(1)` in 220 ms, senza spostare il testo; H1 non ha animazioni. Le regole interessano il corpo `.articles-story`, escludendo il titolo nascosto e la hero.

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

Le didascalie riprendono la tipografia della data iniziale: 16 px, interlinea 1,7 e colore attenuato. Conservare dimensioni o proporzioni delle immagini per evitare spostamenti del layout; i file in `static/` vengono pubblicati direttamente, senza la pipeline delle risorse Hugo.

### Archivio e filtri

`articles-pages.html` esclude bozze, articoli futuri e scaduti, ordinando per data decrescente. La Home mostra i primi tre; il feed RSS degli articoli è `/articoli/index.xml`. Per eliminare le demo rimuovere i relativi Markdown e rigenerare il sito.

`archive.js` combina luogo e periodo, aggiorna conteggi e URL, ad esempio `/articoli/?luogo=Adria&periodo=2025-11`. Negli articoli i filtri rimandano all’archivio; senza JavaScript resta l’elenco completo. Sotto 768 px il pannello è inizialmente chiuso; senza JavaScript i filtri restano espansi.

Nell’archivio mobile la selezione aggiorna i risultati senza chiudere il pannello, che si richiude dalla barra dei filtri. I vecchi parametri URL `tag` vengono rimossi. Archivio e articoli condividono la griglia di `articles.html`: da 1200 px lo spazio a destra compensa la sidebar per centrare la colonna del testo.

## Hero e interazioni

### Foto e titoli hero

Aggiungere le foto WebP in `assets/images/hero/` e ricompilare. Hugo genera varianti responsive senza ingrandire gli originali. La selezione casuale evita, quando possibile, l’ultima foto salvata in `sessionStorage` (`polesine-hero-last`). Conservare `hero/background.webp` e `static/images/hero-fallback.webp` come fallback.

Le varianti della hero sono larghe 768, 1440 e 2560 px, con qualità WebP 84; `width`, `height` e `srcset` sono ricavati dalle immagini. Un `<template>` evita il download della foto non scelta. Senza JavaScript si usa il fallback; senza storage la scelta resta casuale ma può ripetersi.

Home usa la hero completa; Privacy, Disclaimer, Crediti, Archivio del Polesine, archivio Articoli e singoli articoli quella compatta. Negli articoli `data-fit-title` abilita sotto 768 px parole intere, righe bilanciate e riduzione del font solo se necessaria. Il calcolo richiede JavaScript, si aggiorna dopo i font e al resize e non modifica il sottotitolo o il desktop.

Da 960 px `.hero--home` usa `calc(clamp(480px, calc(100vh - 440px), 1000px) * .94)`; sotto 960 px l’altezza è 390 px, sotto 640 px è 340 px. La hero compatta desktop usa `clamp(310px, 40vh, 510px)`; su mobile l’altezza si adatta al contenuto. Titolo e sottotitolo desktop condividono `--hero-text-scale`, con fallback per browser che non supportano il relativo calcolo CSS.

L’animazione del titolo usa `data-typewriter="pending"` e `.title-ink`: non estenderla ai titoli del corpo articolo, delle informative o della 404.

### Ritorno in alto e navigazione

Il partial condiviso `layouts/partials/back-to-top.html`, incluso da `baseof.html`, espone il pulsante su tutte le pagine. CSS e JavaScript sono centralizzati in `assets/css/main.css` e `assets/js/main.js`. Il pulsante resta nascosto finché la hero è visibile; oltre la hero compare dopo 12 px verso l’alto e scompare dopo 8 px verso il basso. Senza hero la soglia è metà finestra, al massimo 450 px. Quando nascosto è `inert`; il clic sposta il focus al logo e torna in alto senza riapparire durante il ritorno automatico.

| Finestra | Dimensione SVG | Posizione orizzontale | Spessore SVG |
| --- | --- | --- | --- |
| Da 1200 px | 60 × 60 px | 24 px dopo il limite del testo | `1.28` |
| 768–1199 px | 30 × 30 px | 24 px dal bordo destro | `1.6` |
| Sotto 768 px | 35 × 35 px | 10 px dal bordo destro | `2` |

Il cerchio ha diametro 64 px da 1200 px, 44 px sotto; lo chevron mantiene dimensioni e spessori indicati sopra. La distanza inferiore è 24 px (20 px sotto 768 px), rispettando la safe area; JavaScript aggiunge lo spazio occupato dal footer visibile e ricalcola al resize. Dissolvenza di 250 ms; design condiviso con le icone dei Contatti tramite la classe `social-circle`, senza modificare le icone esistenti. Hover attivo solo con puntatore preciso; focus da tastiera visibile. Con movimento ridotto non ci sono transizioni e il ritorno in alto è immediato. Le icone social restano indipendenti.

Il menu usa `details/summary`; JavaScript gestisce Escape, clic esterno, selezione dei link e cambio di breakpoint. La busta nei Contatti copia l’email con Clipboard API su HTTPS/localhost; senza supporto resta il link `mailto:`.

Il menu diventa espandibile sotto 1200 px. La copia email mostra «Copiato!» o «Copia non riuscita» per due secondi. Le ancore di sezione usano `scroll-margin-top: 24px`.

Animazioni e scorrimento fluido rispettano `prefers-reduced-motion`. Preservare focus visibile, etichette accessibili e aree cliccabili di almeno 44 × 44 px.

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

### Riferimenti di layout

| Componente | Indicazioni di manutenzione |
| --- | --- |
| Feed Home e Chi sono/Contatti | Da 960 px condividono `.content-layout--home`, massimo 1180 px e margini di almeno 32 px. |
| Anteprime | Da 960 px foto 260 × 173 px e titoli 30 px; sotto 960 px foto larghe 190 px; sotto 640 px foto da 100 px e titoli 25 px. Mantenere le regole responsive separate. |
| Mappa | Due SVG sovrapposti 2400 × 967, massimo 1600 px. Su mobile conserva una larghezza minima di 1128 px e scorre solo dentro `.map-scroll`. |
| Logo e icone | PNG originale usato come maschera; senza supporto resta visibile il logo bianco. Icone header 25 × 25 px dentro controlli 44 × 44 px. |
| Footer | Tre colonne desktop; sotto 640 px ritorno alla Home sopra copyright e informative. Link condivisi a Privacy, Disclaimer e credito autore. |

`--menu-hover: #f2ca68` governa hover/focus condivisi; il menu aperto su bianco usa `#8a6516`.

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

`layouts/404.html` genera `public/404.html`, senza hero fotografica. In locale aprire `/404.html` per l’anteprima. Dopo il deploy controllare anche un URL inesistente annidato:

```powershell
curl.exe -I https://DOMINIO-DEL-SITO/percorso/inesistente/
```

Deve rispondere HTTP 404 senza redirect; verificare nel browser che le risorse si carichino. Aprire direttamente `/404.html` non verifica lo stato HTTP degli URL inesistenti.

La pagina riusa header e footer, ma esclude foto, testi della hero e triangolo storico. Il metatag noindex dipende da `.Kind == "404"`. Non sono previsti redirect della pagina 404 o fallback SPA: verificare il comportamento effettivo sul deploy.

### Indicizzazione provvisoria

**Da rivedere prima della pubblicazione definitiva:**

| Sorgente | Stato e intervento |
| --- | --- |
| `layouts/baseof.html` | Noindex HTML globale: rimuoverlo o limitarlo sulle pagine definitive, preservando 404 e sviluppo. |
| `static/_headers` | `X-Robots-Tag: noindex, nofollow` solo su `https://test.polesinefantasma.it/*`; mantenerlo o aggiornarlo secondo l’uso del test, senza estenderlo alla produzione. |
| `hugo.toml` | Sitemap disabilitata e `baseURL = '/'`: rivalutare la sitemap e impostare l’URL assoluto. |

`_headers` viene copiato nella build ma applicato da Pages, non da `hugo server`. Dopo il deploy verificare gli header di Home e informative sul test e la loro assenza sui domini principali. Controllare separatamente gli URL effettivi `pages.dev`, senza presumerne la protezione.

Non aggiungere un blocco generale `Disallow: /` sul test: impedirebbe ai crawler di leggere il noindex. Non esiste un `robots.txt` nei sorgenti; controllare anche eventuali regole gestite da Cloudflare. I controlli locali non dimostrano che le impostazioni siano già attive online.

Comandi di controllo dopo il deploy:

```powershell
curl.exe -I https://test.polesinefantasma.it/
curl.exe -I https://test.polesinefantasma.it/privacy/
curl.exe -I https://polesinefantasma.it/
curl.exe -I https://www.polesinefantasma.it/
```

Le prime due risposte devono includere `X-Robots-Tag: noindex, nofollow`; i domini principali non devono riceverlo dalla regola del test. Il metatag HTML globale resta comunque indipendente dagli header HTTP: verificarli entrambi. Per gli URL `pages.dev` controllare separatamente preview e dominio di produzione del progetto.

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

La homepage sovrappone `assets/images/mappa-polesine.svg` (territorio e acque), `assets/images/mappa-centri.svg` (pallini e nomi) e lo SVG dei pin generato da `layouts/partials/mappa/pin.html`. I tre livelli condividono dimensioni e viewBox; `.map-pins` in `assets/css/main.css` ne mantiene l'allineamento anche durante lo scorrimento mobile. Non ritagliarli separatamente.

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

I pin mantengono i link all?articolo o all?archivio senza JavaScript. Con JavaScript, clic/tocco o Invio/Spazio aprono una sola anteprima alla volta; stesso pin, X, Esc o interazione esterna la chiudono. Il focus passa alla chiusura e torna al pin quando necessario. Il popup desktop ? ancorato al pin e riposizionato nella finestra; sotto 768 px diventa un pannello inferiore con elenco scorrevole, intestazione fissa e safe area. Il Back to Top viene nascosto mentre il pannello mobile ? aperto.

`data-articles-src` indica `data/mappa-articoli.<hash>.json`, con sole localit? pubblicate e articoli (`title`, `url`, `thumbnail`, `description`, `date`, `date_label`, `comune`). `dati-pin.html` ricava descrizione e data dai contenuti e riutilizza le miniature WebP 480?320. `assets/js/map-popup.js`, caricato da `pin.html` soltanto sulla mappa, scarica il JSON alla prima apertura e riutilizza la stessa richiesta; crea le immagini soltanto per il popup selezionato. In caso di errore offre il link originale e permette di ritentare. Archivio completo e indice geografico restano esclusi dal frontend.

Gli stili sono centralizzati nel blocco `.map-popup` di `assets/css/main.css`: larghezza desktop 360 px, altezza mobile massima 65dvh, soglia 767 px, avorio `--section-bg`, dettagli ocra `#A1741D`, font Oswald e transizioni 160?180 ms disabilitate con `prefers-reduced-motion`. La geometria e il contorno dei pin restano configurati separatamente in `data/mappa/pin.toml`.

L?animazione dei pin usa il gruppo SVG `.map-pin-motion`, separato dall?area interattiva fissa. I parametri sono in `.map-pins` di `assets/css/main.css`: `--pin-lift: 8` (pixel schermo), `--pin-zoom: 1.09`, `--pin-duration: 260ms`, `--pin-easing: cubic-bezier(.22, 1, .36, 1)`. `map-popup.js` converte lo spostamento nelle unit? SVG, imposta l?origine sulla punta anteriore e porta il pin interagito in primo piano. L?hover ? limitato ai puntatori precisi su desktop; `aria-expanded` mantiene lo stato durante l?apertura del popup anche su mobile. Il gruppo `.map-pin-number` segue il centro della testa con la sola traslazione, mantenendo la dimensione originale del numero anche durante lo zoom. Il triangolo segue la testa animata tramite aggiornamenti per fotogramma durante la transizione. Con `prefers-reduced-motion` il cambio di stato ? immediato.

#### Verificare e risolvere problemi

```powershell
python scripts/verifica-pin-mappa.py
```

Richiede Hugo nel PATH e pyproj; verifica selezione, raggruppamenti, aggiornamenti, alias e dati invalidi in una copia temporanea sotto `.local-preview`. Per nomi sconosciuti o ambigui, l'avviso indica località e articolo: controllare `comune` e archivio, convertire se cambia il JSONC e ricompilare. Correggere coordinate sulla fonte, senza pin di ripiego. Dopo modifiche geografiche o di stile verificare anche allineamento, scorrimento mobile e focus nel browser.


### Feed RSS degli articoli

Il feed `/articoli/index.xml` viene aggiornato automaticamente a ogni build tramite il formato RSS nativo di Hugo e il template `layouts/articoli/rss.xml`. Riutilizza `articles-pages.html` per includere soltanto gli articoli pubblicati, escludendo bozze, date future e contenuti scaduti anche nelle anteprime con bozze abilitate. Ordina per data di pubblicazione decrescente e include titolo, descrizione, data e link completo. L?icona RSS della homepage e il riferimento di scoperta automatica in `layouts/baseof.html` usano l?output RSS della sezione, senza dominio hardcoded.

## Archivio del Polesine

`/esplora/` usa la gerarchia Archivio → territorio → luogo/progetto → materiali, senza sidebar. Comuni, frazioni e località compaiono alla pari, in ordine alfabetico, **solo con materiale pubblicato**. Il contenitore segue la mappa Home: massimo 1600 px, margini 32 px desktop e 20 px sotto 768 px. Griglia: una colonna mobile, tre tablet, quattro da 1024 px e cinque da 1440 px; breadcrumb nei livelli successivi.

### Catalogo e pubblicazione

Fonte unica: `data/archivio.json`. Gli ID usano minuscole, numeri e trattini; sono stabili e univoci fra tutti i territori, oppure nella singola collezione per le altre entità.

| Entità | Campi e collegamenti |
| --- | --- |
| `comuni`, `frazioni`, `localita` | `id`, `title`, `tipo`, `published`, `subtitle`, eventuale `comune_id`, `fonte_amministrativa`, `stemma`, `stemma_crediti`; `description` e `hero_image` facoltativi. |
| `luoghi` | `id`, `title`, `published`, `territorio_id`, `cover`, `description`, eventuale `hero_image`. |
| `articoli` | `id`, `luogo_id`, `published`, `page`: percorso del Markdown originale, senza copiarne il contenuto. |
| `gallerie` | `id`, `luogo_id`, `title`, `published`, `description`, `images` con `src`, `alt` e `thumbnail` facoltativa. |
| `video`, `fonti` | `id`, `luogo_id`, `title`, `published`, `description`, `url`. |

Per aggiungere materiale creare o aggiornare territorio e progetto, collegare i materiali, impostare `published` e ricompilare con `hugo`. L’upload delle immagini da solo non pubblica pagine. Il modello `layouts/partials/archivio/model.html` valida riferimenti e ID ed esclude articoli in bozza, futuri o scaduti, gallerie vuote e video/fonti senza URL. L’adapter `content/esplora/_content.gotmpl` genera solo HTML; `layouts/esplora/` e i partial `archivio/` lo visualizzano.

Il catalogo contiene i 50 comuni di Rovigo, Cavarzere e otto frazioni di Adria: Baricetta, Bellombra, Bottrighe, Ca’ Emo, Cavanella Po, Fasana, Mazzorno Sinistro e Valliera, documentate dal [Piano performance comunale 2017–2019](https://myp3.comune.adria.ro.it/myportal/C_A059/api/content/download?id=5db2cdd43ea4f000db95e686). Passetto e Voltascirocco sono elencate come località nel precedente piano di Protezione Civile, non aggiunte come frazioni; Panarella e Lama Pezzoli non appartengono all’elenco. Attualmente sono visibili sei territori, sette progetti e sette gallerie, comprese demo e prova CMS.

Gli ID determinano gli URL sotto `/esplora/`: rinominare i titoli non richiede nuovi ID. `territorio_id` sostituisce il vecchio `comune_id` dei progetti; cambiarlo sposta la scheda Archivio e richiede un redirect se già pubblicata, senza cambiare l’URL dell’articolo. Il catalogo è predisposto per Sveltia CMS, non installato; mappa e pin Home restano indipendenti.

### Hero e gallerie

Esplora mantiene titolo, sottotitolo e foto casuali da `assets/images/hero/*.webp`, con il fallback condiviso. Tutti i livelli usano la hero compatta; `baseof.html` richiama l’header dedicato `archivio/header.html`.

**Hero di territori e luoghi esclusivamente dalle immagini degli articoli associati**, mai dalle gallerie esterne: prima foto locale disponibile fra `hero_image`, `thumbnail` e immagini Markdown. `hero_image` nei dati può scegliere solo fra queste; senza foto pertinenti resta lo sfondo neutro. I percorsi con o senza `/` iniziale sono equivalenti. Il sottotitolo del territorio usa `subtitle`; quello del luogo deriva dal primo articolo con `hero_subtitle`, altrimenti è assente.

Le gallerie accettano file in `assets/` o `static/` e URL HTTPS indipendenti dal provider. `thumbnail` può indicare una miniatura esterna; altrimenti si usa `src`. Hugo genera le varianti WebP locali e pubblica gli originali senza copie nei sorgenti. `assets/js/gallery.js`, caricato solo nelle gallerie, gestisce dialog, frecce, Esc e ritorno del focus; senza JavaScript si aprono gli originali. Storage S3/NAS e caricamenti CMS restano da integrare.

Fabbris riutilizza `assets/images/hero/dji_0973-copia.webp` e `static/images/articoli/fabbris/f1.webp`, `f2.webp`, `f3.webp`; le altre schede le proprie foto in `assets/images/hero/` e `assets/images/articoli/volkswagen-golf-gti.webp`. Video YouTube e fonte del Carlino aprono direttamente una nuova scheda, senza embed o pagina intermedia.

### Stemmi e Crediti

Per un simbolo proprio compilare `stemma` e `stemma_crediti`. Con `stemma` vuoto si eredita da `simbolo_comune_id` o `comune_id`; altrimenti si usa `static/images/comuni/simbolo-territorio.svg`, segnaposto non araldico. Le frazioni di Adria ereditano il simbolo comunale: documentazione storica e [fonte locale di Bottrighe](https://www.bontemponi.it/il-gruppo/bottrighe/) non hanno fornito riproduzioni storiche verificate da riutilizzare; nessuno stemma è stato ridisegnato.

`stemma_crediti` separa `autore`, `provenienza`, `url_provenienza`, `url_originale`, `licenza`, `url_licenza`, `modifiche` e `note`. Dati ignoti restano vuoti o esplicitamente non documentati. Il vecchio `stemma_source` è sostituito da questi campi, da esporre anche nel futuro CMS senza duplicare attribuzioni.

`crediti-stemmi.html` riusa `(partial "archivio/model.html" .Page).towns`: **solo i simboli visibili** entrano in `/crediti/`, collegata dal footer. Gli stemmi ereditati conservano nome e metadati del comune anche se non visibile; il percorso deduplica i simboli condivisi. Il segnaposto è escluso. Il catalogo completo rimane nel repository: aggiornare i dati e ricompilare, senza modificare la pagina.

## Footer nelle pagine corte

Flexbox su `body` e `.page-surface`, con altezza minima `100dvh` e fallback `100vh`, espande il contenuto nelle pagine corte. Header e footer mantengono le proprie dimensioni; nelle pagine lunghe il flusso resta naturale, senza posizionamento fisso o spazi compensativi.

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

[OFL 1.1](https://openfontlicense.org/open-font-license-official-text/) richiede copyright e licenza nelle copie e rispetto dei nomi riservati per i derivati, non un credito su ogni pagina. [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0), sezione 4: licenza, avvisi applicabili, modifiche e NOTICE se fornito. I Crediti non sostituiscono tali file. Ricevute, versioni/hash upstream e cronologia dei subset non sono disponibili; corrispondenza binaria non verificata (`fontTools` assente).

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

`COPYRIGHT.md` esclude le immagini dalla MIT ma non prova titolarità o autorizzazioni. Le varianti WebP non acquisiscono nuove licenze. EXIF/IPTC non analizzati sistematicamente (`Pillow` assente); le incertezze derivano dalla documentazione disponibile, non da una verifica completa dei file.

### Software e librerie

Hugo: [Apache 2.0](https://github.com/gohugoio/hugo/blob/master/LICENSE). Gli script cartografici usano pyproj ([MIT](https://github.com/pyproj4/pyproj/blob/main/LICENSE)), basato su PROJ ([MIT](https://proj.org/en/stable/about.html)), e Shapely ([BSD 3-Clause](https://github.com/shapely/shapely/blob/main/LICENSE.txt)), basato su GEOS. Librerie ed eseguibili non sono distribuiti nel sito: se si ridistribuisce l’ambiente, verificare licenze delle versioni effettive e dipendenze transitive, includendo i relativi avvisi. La licenza degli strumenti non si trasferisce all’output.

I quattro script in `assets/js/` sono vanilla: nessuna libreria frontend, CDN di font, dipendenza npm o modulo Hugo rilevato. YouTube e gli altri servizi sono link esterni. Nessun lockfile documenta l’intero ambiente: questo inventario non certifica le dipendenze dei binari installati.

## Simboli territoriali: provenienza e inventario

I sei simboli preesistenti conservano le attribuzioni. I nuovi provengono dai portali ufficiali; Fiesso Umbertiano e Stienta dalle pagine file di Wikipedia. Per Canda, con portale in errore, è usata una copia dell’archivio Wikimedia: rappresentazione attuale e diritti da confermare. Ulteriori SVG non erano recuperabili; nessun raster è stato ridisegnato in vettoriale. Fonte ufficiale non equivale a licenza libera: le condizioni sconosciute restano indicate nel catalogo.

In `static/images/comuni/` si conservano soltanto SVG ottimizzati e WebP, più il segnaposto condiviso. Raster: margini esterni rimossi, WebP qualità 94, lato massimo 512 px, nessun ingrandimento, alpha conservato dove presente; per gli originali opachi si elimina solo il bordo uniforme. SVG: viewBox sui limiti visibili, rimozione dei dati editor e delle definizioni inutilizzate, tracciati a tre decimali; vettori, proporzioni, copyright e metadati preservati.

I campi facoltativi `stemma_viewbox`, `stemma_width`, `stemma_height` restano supportati dal renderer, ma non servono ai file già ritagliati. Originali piccoli o monocromatici, come Bagnolo di Po, richiedono risorse migliori dagli enti: non sono stati ricolorati o ricostruiti. Il futuro CMS potrà sostituire file e metadati senza cambiare template.

