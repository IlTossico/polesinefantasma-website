# Polesine Fantasma

Progetto dedicato alle storie, alle immagini e ai luoghi del Polesine che resistono allo scorrere del tempo.

## Stato attuale del progetto

| Voce | Stato attuale |
| --- | --- |
| Versione | **v0.5.0** <br> Homepage, Articoli e Archivio del Polesine disponibili in locale. |
| Ultimo aggiornamento di questa panoramica | **3 dicembre 2026**. |
| Sito | **In sviluppo.** <br>Articoli con sei demo e una prova CMS; Archivio `/esplora/` con dodici luoghi e sette gallerie, comprese le prove. Catalogo limitato ai 51 comuni (50 di Rovigo più Cavarzere): compaiono solo i comuni con materiale pubblicato, con i rispettivi stemmi. Da finalizzare contenuti, storage esterno e ricerca. |
| Ultimi interventi completati | Geografia semplificata in Hugo e Directus: solo comuni, Comune obbligatorio negli articoli e Frazione/località testuale facoltativa. Mappe pubbliche sui centri comunali; eliminate frazioni come entità. Nel CMS, Point privato PostGIS per articolo e mappa con fallback comunale, esclusi dalla policy di esportazione sito. Contenuti e metadati fotografici conservati. Il sito Hugo resta indipendente dal CMS. |
| Lingue | IT |
| Pubblicazione definitiva | **Incompleta.** <br>Versione Hugo su test.polesinefantasma.it e dominio definitivo con coming-soon. |

## Tecnologie e struttura

| Ambito | Implementazione attuale |
| --- | --- |
| Pagina | HTML statico generato da Hugo, con articoli Markdown e front matter TOML. |
| Presentazione | CSS responsive e palette chiara. Hero completa in Home, compatta in Archivio, Articoli, Privacy, Disclaimer e Crediti. Archivio senza sidebar. Sidebar e filtri dedicati ad Articoli. Accenti marrone PF e giallo elettrico; ocra originale nella mappa. |
| Interazioni | JavaScript vanilla per foto casuali, titolo animato, menu mobile, filtri con conteggi e stato nell’URL, copia email in Home e ritorno in alto. Adattamento dei titoli hero mobile e delle barre H1 negli articoli. Pin della mappa con anteprime cliccabili: popup su desktop e pannello inferiore su mobile. Senza JavaScript il singolo pin apre l'articolo e il gruppo l'archivio. Lightbox delle gallerie con tastiera, swipe, adattamento alla rotazione e ripristino dello scorrimento. |
| Risorse | Foto WebP responsive con fallback locale; mappa di Rovigo e Cavarzere con due SVG geografici, 18 centri abitati e pin raggruppati per località, generati da Hugo dai soli articoli pubblicati; icone SVG e logo PNG. Feed RSS degli articoli aggiornato automaticamente a ogni build. Font locali: Oswald, Inter, Source Sans 3 e Special Elite. Nessuna libreria frontend esterna. |
| Architettura | Hugo 0.169.0 Extended come generatore statico, senza backend o framework frontend per il sito pubblico. Build in `public/`, predisposta per Cloudflare Pages. Directus sul NAS con PostgreSQL 17, aggiornato all'immagine PostGIS 17-3.7, gestisce il CMS separato; SDK, TypeScript e dipendenze npm sono confinati in `directus/`. Nessuna integrazione CMS → Hugo attiva. |

```text
polesinefantasma-website/
├── README.md               # Panoramica, stato, attività e idee
├── AGENTS.md               # Regole per gli interventi
├── hugo.toml               # Configurazione del sito Hugo
├── .gitignore              # Esclusione di output e cache generati
├── .vscode/tasks.json      # Avvio automatico del server Hugo
├── layouts/
│   ├── baseof.html         # Struttura HTML condivisa
│   ├── home.html           # Homepage
│   ├── esplora/            # Archivio del Polesine generato dai dati
│   ├── articoli/           # Archivio, articoli e feed RSS della sezione
│   ├── _markup/           # Immagini Markdown responsive
│   ├── informational.html  # Template condiviso di Privacy, Disclaimer e Crediti
│   ├── 404.html            # Errore nativo Hugo, senza hero fotografica
│   └── partials/           # Header, foto hero, footer, feed, icone, history-corner.html e use-home-hero.html
├── content/articoli/        # Archivio, sei demo e test_pages_cms.md
├── content/esplora/         # Indice e content adapter dell’Archivio
├── content/privacy.md      # Testo provvisorio di /privacy/
├── content/disclaimer.md   # Testo provvisorio di /disclaimer/
├── archetypes/articoli.md   # Modello in bozza con titolo, sottotitolo, fonti e campi dei crediti
├── assets/
│   ├── css/main.css        # Stili responsive
│   ├── js/archive.js       # Filtri, conteggi e URL di Articoli
│   ├── js/main.js          # Interazioni condivise; map-popup.js per i pin e gallery.js per la lightbox
│   └── images/
│       ├── hero/          # Sette foto WebP, inclusa background.webp
│       ├── mappa-polesine.svg # Sagoma con Cavarzere e idrografia
│       ├── mappa-centri.svg # Pallini ed etichette dei centri abitati
│       ├── il-polesine.jpg # Foto originale della piega «La Storia»
│       └── logo.png       # Logo PNG originale
├── static/
│   ├── _headers           # Noindex HTTP limitato a test.polesinefantasma.it
│   ├── _redirects         # Redirect 301 delle sezioni e dei vecchi articoli
│   ├── favicon.svg        # Favicon originale, pubblicata in /favicon.svg
│   ├── icons.svg          # Sprite SVG locale
│   ├── images/hero-fallback.webp # Foto di sicurezza se la cartella hero è vuota
│   ├── images/articoli/    # Fotografie degli articoli, inclusa la scheda Fabbris
│   └── fonts/             # Font WOFF2 locali con licenze
├── data/mappa/            # centri-layer-mappa.json, archivio-localita-geografiche.jsonc, indice pin, stile e fonti geografiche
├── scripts/genera-mappa-polesine.py # Due SVG; genera-dati-pin.py converte le località, verifica-pin-mappa.py esegue i controlli
├── directus/              # Modello, importatore e configurazione editoriale TypeScript del CMS separato
├── public/                # Sito generato, ignorato da Git
├── resources/             # Cache delle risorse Hugo, ignorata da Git
└── docs/
    ├── risorse.md          # Risorse e istruzioni tecniche di manutenzione
    └── inspiration.md      # Riferimenti per il futuro sito
```

## Versione locale attuale — Hugo

**Hugo 0.169.0 Extended**

La versione locale usa template originali, HTML, CSS e JavaScript vanilla. 

Con cartella attendibile, task automatiche abilitate e Hugo nel PATH, VS Code avvia `hugo server -D` all’apertura tramite `.vscode/tasks.json`. Lo stesso comando può essere eseguito manualmente; anteprima su http://localhost:1313/. La build si esegue con `hugo build`, con output in `public/`; nessun comando locale esegue un deploy.

### Noindex provvisorio — da rivedere prima della pubblicazione definitiva

Prima della pubblicazione definitiva controllare questi tre punti:

- **`static/_headers`:** applica `X-Robots-Tag: noindex, nofollow` solo a `https://test.polesinefantasma.it/*`. Mantenere o aggiornare la regola secondo il futuro utilizzo dell’ambiente di test.
- **`layouts/baseof.html`:** il metatag noindex riguarda tutte le pagine HTML. Rimuoverlo o limitarlo per la produzione, preservando la 404 e la protezione del test.
- **`hugo.toml`:** rivalutare la sitemap ora disabilitata e impostare/passare l’URL assoluto corretto al posto di `baseURL = '/'`.

## Feature flags

Interruttori booleani nativi di Hugo; l’unico disponibile è il triangolo Wikipedia con scritta «La Storia». 

Con `false` il componente non viene generato; i sorgenti restano disponibili. Le modifiche online richiedono build e deploy. Dettagli in [Risorse](docs/risorse.md#feature-flags).

## Idee struttura

Proposte per le funzionalità definitive

| Ambito | Proposta |
| --- | --- |
| Contatti | Aggiungere modulo email a pagina dedicata? |
| Ricerca | Implementare futuro motore di ricerca, con icona (che apre barra bianca) (vedi screenshot) su header e sezione ricerca sulla sidebar di articoli? |
| Mappa Home | **Ora ogni luogo esplorato ha solo pin relativi al comune, implementare pin relativi a posizione reale? o posizone frazione? coordinate?** |

## Checklist — Sviluppo e pubblicazione di Polesine Fantasma

Attività tecniche e operative per realizzare il sito. Le proposte di contenuto e funzionalità da valutare sono raccolte separatamente nelle idee.

### 1. Progettazione e sviluppo

| Attività | Stato | Criterio di completamento |
| --- | --- | --- |
| CMS | **Work in progress** | Directus 12.7.0 sul NAS con contenuti importati, UUID nativi e modello comunale aggiornato negli script. Da consolidare le altre regolazioni editoriali via API e completare il collaudo manuale. Integrazione con Hugo ancora da progettare; nessuna migrazione di framework avviata. |
| CMS Addon | **Da pianificare** | Vedi file [inspiration](docs/inspiration.md) per la lista di estensioni da valutare e creare. |
| CMS Addon | **Da pianificare** | Da affiungere in futuro, sezione Area di Lavoro, con organizzazione attivita future, luoghi da esplorare e wiki. Vedi file PDF su PC. |
| Esplora e NAS | **Da pianificare** | Quando la struttura funzionerà, configureremo la gestione condivisa delle fotografie su Unraid e l'accesso pubblico alle versioni grandi. Poi collegheremo la lightbox sia agli articoli sia alla sezione Esplora. |
| ~~Email~~ | Completo | ~~Collegare Gmail a Alias Cloudflare per miglior sicurezza, abilita "Email Address Obfuscation" di Cloudflare.~~ |

### 2. SEO e indicizzazione

| Attività | Stato | Criterio di completamento |
| --- | --- | --- |
| Metadati SEO | **Parziale** | Title presente e description globale condivisa; predisporre descrizioni per pagina, canonical e URL definitivi, **togliendo o limitando il noindex globale prima della pubblicazione.** |
| Sitemap e robots.txt | **Da verificare** | Sitemap ora disabilitata; rivalutarla per la produzione. Controllare anche il robots.txt gestito da Cloudflare, senza bloccare la lettura del noindex sul test. |
| Dati strutturati JSON-LD | **Da implementare** | Nessun JSON-LD nel template attuale; definire dati pertinenti e coerenti con i contenuti. |
| Anteprime social | **Da implementare** | Aggiungere Open Graph e Twitter Card con titolo, descrizione e immagine corretti. |
| ~~Favicon e identità browser~~ | Completo | ~~SVG originale in `static/favicon.svg`, incluso nel head condiviso.~~ |
| Google Search Console | **Da verificare** | Dominio verificato, sitemap inviata e indicizzazione controllata. |

### 3. Cloudflare e infrastruttura

| Attività | Stato | Criterio di completamento |
| --- | --- | --- |
| Hosting e distribuzione | **Da verificare** | Cloudflare Pages collegato a GitHub, deploy funzionante e modalità di pubblicazione configurata. |
| Dominio, DNS e HTTPS | **Da verificare** | `polesinefantasma.it` funzionante in HTTPS, certificato valido e redirect permanente da www. |
| Sicurezza Cloudflare | **Da verificare** | WAF, protezione bot e header HTTP controllati, senza blocchi indesiderati o incompatibilità. |
| Cloudflare Web Analytics | **Da verificare** | Analytics attivato, integrato e raccolta delle visite verificata. |

### 4. Privacy e conformità

| Attività | Stato | Criterio di completamento |
| --- | --- | --- |
| Privacy e cookie | **Completo** | ~~`/privacy/` e collegamento nel footer presenti; verificare il testo prima della pubblicazione.~~ |
| Consenso e servizi esterni | **Da verificare** | Allineare la Privacy ai servizi effettivamente attivi e rivalutare il consenso per nuove integrazioni. |
| Pagina Disclaimer | **Completo** | ~~`/disclaimer/` e collegamento nel footer presenti; verificare il testo prima della pubblicazione.~~ |

### 5. Qualità tecnica e prestazioni

| Attività | Stato | Criterio di completamento |
| --- | --- | --- |
| Responsive e compatibilità | **Verifiche locali parziali** | Completare i controlli locali Edge con test nei principali browser e su dispositivi fisici. |
| Accessibilità | **Da verificare** | HTML semantico, navigazione da tastiera, contrasto, etichette accessibili e gestione delle eventuali animazioni. |
| Immagini, font e risorse | **Parziale** | Simboli territoriali ottimizzati, attribuzioni pubbliche e inventario tecnico disponibili. Da verificare con check finale. Sfondi hero non compressi. |
| Preload dei font | **Da verificare** | Special Elite e Source Sans 3 precaricati nel head condiviso; valutare prestazioni e stabilità visiva su caricamento reale. |
| JavaScript, link e percorsi | **Da verificare** | Nessun errore rilevante in console, collegamento rotto o comportamento imprevisto. |
| Lighthouse e Core Web Vitals | **Da pianificare** | Test mobile e desktop eseguiti; LCP, CLS e INP valutati e criticità documentate. |
| Pagina 404 | **Implementato** | Template nativo `layouts/404.html`, senza hero fotografica; da verificare a deploy effettivo. |
| Audit tecnico e sicurezza | **Da pianificare** | Revisione di codice, configurazioni, dipendenze e dati sensibili, con problemi prioritari risolti o documentati. |
| Logo BIMI | **Incompleto** | Verificare il problema DMARC segnalato e i requisiti del servizio prima di intervenire. |

### 6. Verifica finale

| Attività | Stato | Criterio di completamento |
| --- | --- | --- |
| Verifica finale in produzione | **Da pianificare** | Dominio, HTTPS, redirect, SEO, 404, link, risorse, mobile e anteprime social verificati sul sito pubblico. |

## Idee per il sito e funzionalità da valutare

Vedi [Inspiration](docs/inspiration.md).

| Idea | Possibile sviluppo |
| --- | --- |
| Archivio dei luoghi | Schede dedicate ai luoghi del Polesine, con fotografie, descrizioni e memoria storica. |
| Racconti e testimonianze | Storie legate al territorio, ricordi e contributi delle persone. |
| Confronti tra passato e presente | Affiancare immagini storiche e fotografie attuali, quando disponibili e utilizzabili. |
| Esplorazione del territorio | Valutare una mappa dei luoghi o percorsi tematici, tenendo conto della semplicità di manutenzione. |
| Collaborazione | Pagina per proposte collaborative? |
| Storia | Riferimenti storici al Polesine come zona geografica. - pagina storia sul Polesine |

## Licenza e copyright

Il codice sorgente del sito web **Polesine Fantasma** è distribuito sotto [licenza MIT](LICENSE).

Le fotografie, le immagini, i testi originali, i loghi e gli elementi dell'identità visiva del progetto **sono esclusi dalla licenza MIT** e rimangono protetti dal diritto d'autore.

**Tutti i diritti riservati.** La riproduzione, la redistribuzione, la modifica o l'utilizzo di questi materiali richiedono la preventiva autorizzazione scritta dei rispettivi titolari dei diritti.

## Documentazione e manutenzione

- [README principale](README.md): panoramica corrente, stato, attività e idee.
- [Risorse e manutenzione tecnica](docs/risorse.md): responsabilità dei file, modifica delle risorse e workflow di manutenzione; [generazione della mappa e aggiornamento dei centri](docs/risorse.md#rigenerare-la-mappa-del-polesine), [pin automatici e archivio delle località](docs/risorse.md#mappa-dinamica-pin-degli-articoli).
- [Manutenzione Directus](docs/risorse.md#manutenzione-directus): modello comunale, mappa nativa dei comuni e limiti editoriali.
- [Inspiration](docs/inspiration.md): raccolta di riferimenti per grafica e contenuti.
- [AGENTS.md](AGENTS.md): regole per gli interventi sul repository.
