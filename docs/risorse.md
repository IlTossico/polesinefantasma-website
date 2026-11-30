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
| `layouts/informational.html`, `coming-soon.html`, `404.html` | Informative, Esplora provvisoria ed errore 404. |
| `content/articoli/`, `archetypes/articoli.md` | Articoli Markdown e modello per nuove bozze. |
| `content/privacy.md`, `disclaimer.md`, `esplora.md` | Contenuti delle altre pagine. |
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
- **Esplora:** `content/esplora.md` usa `layout = 'coming-soon'`.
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

Home, Coming Soon e informative usano la hero completa; archivio Articoli e singoli articoli quella compatta. Negli articoli `data-fit-title` abilita sotto 768 px parole intere, righe bilanciate e riduzione del font solo se necessaria. Il calcolo richiede JavaScript, si aggiorna dopo i font e al resize e non modifica il sottotitolo o il desktop.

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
| Oswald | Menu, H1 degli articoli, titoli dell’archivio e della sidebar, Chi sono/Contatti, informative, Coming Soon, numero e link Home della 404, scritta «La Storia». | SIL OFL |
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

`scripts/genera-mappa-polesine.py` usa senza rete gli snapshot in `data/mappa/`: confini ISTAT/OnData 2026 di Rovigo e Cavarzere, idrografia ARPAV e `centri.json`. Conservare dati e `mappa-polesine-originale.svg`. Le coordinate provengono da GeoNames (CC BY 4.0), salvo Boara Polesine da OpenStreetMap, nodo 1241255220 (ODbL).

```powershell
python scripts/genera-mappa-polesine.py                # Entrambi i livelli
python scripts/genera-mappa-polesine.py --solo-centri  # Solo pallini ed etichette
```

Serve Python con pyproj; la generazione completa richiede anche Shapely >= 2.1. Sono strumenti di manutenzione, non dipendenze di Hugo. Per la copia esterna dello script passare `--root` con il percorso del repository.

Gli SVG in `assets/images/` sono trasparenti e condividono dimensioni 2400 × 967, viewBox, scala e proiezione UTM 32N (EPSG:32632): **non ritagliarli separatamente**. `mappa-polesine.svg` contiene sagoma e idrografia; `mappa-centri.svg` contiene i 18 centri, con ocra originale `#A1741D`. `layouts/home.html` li sovrappone tramite `.map-layers`, mantenendo proporzioni e scorrimento mobile. `--solo-centri` legge il viewBox dalla mappa esistente senza riscriverla.

Per aggiungere, rimuovere o modificare un centro, intervenire sul relativo oggetto in `data/mappa/centri.json`:

- `label`: nome; `latitude`/`longitude`: coordinate reali WGS84 del pallino.
- `dx`/`dy`: spostamento della sola etichetta in unità SVG; `dx` negativo la dispone a sinistra del punto.
- `geonameid` oppure `osm_node`: identificativo numerico positivo e univoco; genera gli ID `centro-…` e `nome-…` (prefisso `osm-` per OSM).

Evitare nomi e ID duplicati; per rimuovere un centro basta eliminarne l’oggetto. Rigenerare con `--solo-centri` e verificare etichette, margini e sovrapposizione nel browser, anche su mobile: il posizionamento non è automatico e i punti fuori viewBox vengono rifiutati. Se cambia il numero di centri o l’estensione comune, aggiornare testo alternativo o dimensioni in `layouts/home.html`, poi ricompilare Hugo.
