# Polesine Fantasma

Progetto dedicato alle storie, alle immagini e ai luoghi del Polesine che resistono allo scorrere del tempo.

## Stato attuale del progetto

| Voce | Stato attuale |
| --- | --- |
| Versione | **v0.5.0** <br> Homepage, Articoli e Archivio del Polesine disponibili in locale. |
| Ultimo aggiornamento di questa panoramica | **12 dicembre 2026**. |
| Sito | **In sviluppo.** <br>Homepage, Articoli e Archivio `/esplora/` ricostruiti. Catalogo di 51 comuni, con soli contenuti pubblici esportati. Ricerca e originali fotografici NAS rinviati. |
| Ultimi interventi completati | Ricostruzione statica in Astro e rimozione di Hugo dal branch attuale, con asset e URL preservati. Configurazione Directus acquisita dal live, ruoli e workflow protetti tramite API. GitHub Publisher 1.0.0 installata e abilitata nel container esistente; Flow automatico, manuale e giornaliero predisposti ma inattivi e in simulazione. |
| Lingue | IT |
| Pubblicazione definitiva | **Incompleta.** <br>Versione Astro su test.polesinefantasma.it e dominio definitivo con coming-soon. |

## Tecnologie e struttura

| Ambito | Implementazione attuale |
| --- | --- |
| Pagina | HTML statico generato da Astro 7.5.1, Content Collections e contenuti Markdown esportati da Directus. |
| Presentazione | CSS responsive e palette chiara. Hero completa in Home, compatta in Archivio, Articoli, Privacy, Disclaimer e Crediti. Archivio senza sidebar. Sidebar e filtri dedicati ad Articoli. Accenti marrone PF e giallo elettrico; ocra originale nella mappa. |
| Interazioni | JavaScript vanilla per foto casuali, titolo animato, menu mobile, filtri con conteggi e stato nell’URL, copia email in Home e ritorno in alto. Adattamento dei titoli hero mobile e delle barre H1 negli articoli. Pin della mappa con anteprime cliccabili: popup su desktop e pannello inferiore su mobile. Senza JavaScript il singolo pin apre l'articolo e il gruppo l'archivio. Lightbox delle gallerie con tastiera, swipe, adattamento alla rotazione e ripristino dello scorrimento. |
| Risorse | Immagini locali WebP e varianti responsive generate in build; icone SVG, logo e font locali. Mappa geografica con centri comunali e pin dai soli contenuti pubblici. Feed RSS degli articoli. Nessun accesso al CMS durante la consultazione del sito. |
| Architettura | Astro statico in `frontend/`, output `frontend/dist/`, compatibile con Cloudflare Pages. Directus 12.7.0 privato sul NAS con PostgreSQL 17/PostGIS 3.7. GitHub Publisher opera nel container Directus esistente, senza servizi aggiuntivi. Hugo rimane recuperabile dalla cronologia Git. |

```text
polesinefantasma-website/
├── README.md                     # Panoramica, stato, attività e idee
├── AGENTS.md                     # Regole per gli interventi
├── .gitignore                    # Output, dipendenze e segreti esclusi
├── .vscode/tasks.json            # Task manuale del server Astro
├── frontend/
│   ├── astro.config.mjs          # Build statica, SEO, redirect e header
│   ├── package.json              # Comandi e dipendenze del frontend
│   ├── .node-version            # Versione Node del frontend
│   ├── src/                     # Pagine, componenti, stili e script
│   ├── content/                 # Markdown, cataloghi e manifest esportati
│   ├── media/                   # Fotografie e stemmi pubblici esportati
│   ├── public/                  # Logo, icone, font e mappe
│   └── dist/                    # Output generato, ignorato da Git
├── cartography/                  # Sorgenti e attribuzioni geografiche
├── tools/cartography/            # Manutenzione delle sagome e delle etichette
├── directus/
│   ├── config.mjs               # Acquisizione e ripristino tramite API native
│   ├── config/                  # Snapshot schema e configurazione del CMS
│   ├── extensions/              # Quattro estensioni, sorgenti e compilati
│   └── src/                     # Strumenti storici del CMS, non fonte del live
└── docs/
    ├── risorse.md               # Manutenzione tecnica
    ├── pipeline-directus.md     # GitHub Publisher e variabili d'ambiente
    ├── disaster-recovery.md     # Requisiti e procedure di ripristino
    └── inspiration.md           # Riferimenti e idee
```

## Versione locale attuale — Astro

**Astro 7.5.1**, Node **26.15.0**, dipendenze fissate nel lockfile. Template Astro con HTML, CSS e JavaScript vanilla; nessun framework UI aggiuntivo.

**Da implementare auto avvio server Astro ad avvio di VS Code.**

### Noindex provvisorio — da rivedere prima della pubblicazione definitiva

Prima della pubblicazione definitiva controllare questi tre punti:

- **`SITE_MODE`:** il default è `preview`, con noindex HTML e HTTP. Solo `production` abilita indicizzazione e sitemap; la 404 resta noindex.
- **`SITE_URL`:** verificare l'URL HTTPS canonico; la produzione è consentita soltanto per `polesinefantasma.it`.
- **Cloudflare Pages:** configurare manualmente root `frontend`, output `dist`, Node e variabili d'ambiente. Validare redirect, header, sitemap e dominio prima del passaggio pubblico.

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
| CMS | **Parziale** | Directus 12.7.0 sul NAS. Completare il collaudo manuale una volta online. Da sistemare: estensioni, funzioni extra, estetica, archivio fotografico, backup offsite e limitare administrator a rete LAN e Tailscale con check. Da Aggiungere 2FA a tutti ruoli, email di errore varie. Da fare un check finale a codex.  |
| Framework Engine | **Da verificare** | Check visivo e funzionale da effettuare. |
| Foto NAS | **Da pianificare** | Quando la struttura funzionerà, configureremo la gestione condivisa delle fotografie su Unraid e l'accesso pubblico alle versioni grandi. Poi collegheremo la lightbox sia agli articoli sia alla sezione Esplora. CMS accede ad archivio foto sul NAS, via filesystem sola lettura o bucket S3. Indicizzare le foto sul CMS "Fotografie PF" mantenendo la gerarchia originale delle cartelle sul NAS. Rilevare in automatico nuove foto aggiunge al NAS.  |
| ~~Email~~ | Completo | ~~Collegare Gmail a Alias Cloudflare per miglior sicurezza, abilita "Email Address Obfuscation" di Cloudflare.~~ |

### 2. SEO e indicizzazione

| Attività | Stato | Criterio di completamento |
| --- | --- | --- |
| Metadati SEO | **Parziale** | Titoli, descrizioni e canonical presenti; verificare contenuti reali, URL e modalità produzione prima del lancio. **togliendo o limitando il noindex globale prima della pubblicazione.** |
| Sitemap e robots.txt | **Parziale** | Da controllare ed eventualmente rifare, non si capisce. |
| Dati strutturati JSON-LD | **Parziale** | Da controllare ed eventualmente rifare. |
| Anteprime social | **Parziale** | Open Graph e Twitter Card con metadati e immagine locale. Da verificare. |
| ~~Favicon e identità browser~~ | Completo | ~~SVG originale in `frontend/public/favicon.svg`, incluso nel layout condiviso.~~ |
| Google Search Console | **Da verificare** | Dominio verificato, sitemap inviata e indicizzazione controllata. |

### 3. Cloudflare e infrastruttura

| Attività | Stato | Criterio di completamento |
| --- | --- | --- |
| Hosting e distribuzione | **Da verificare** | Compatibilità Cloudflare Pages predisposta. |
| Dominio, DNS e HTTPS | **Da verificare** | `polesinefantasma.it` funzionante in HTTPS, certificato valido e redirect permanente da www. |
| Sicurezza Cloudflare | **Da verificare** | WAF, protezione bot e header HTTP controllati, senza blocchi indesiderati o incompatibilità. |
| Cloudflare Web Analytics | **Da verificare** | Analytics attivato, integrato e raccolta delle visite verificata. |

### 4. Privacy e conformità

| Attività | Stato | Criterio di completamento |
| --- | --- | --- |
| Privacy e cookie | **Completo** | `/privacy/` e collegamento nel footer disponibili; verificare contenuti e servizi effettivi prima della pubblicazione. |
| Consenso e servizi esterni | **Da verificare** | Allineare la Privacy ai servizi effettivamente attivi e rivalutare il consenso per nuove integrazioni. |
| Pagina Disclaimer | **Completo** | `/disclaimer/` e collegamento nel footer disponibili; revisionare il testo prima del lancio. |

### 5. Qualità tecnica e prestazioni

| Attività | Stato | Criterio di completamento |
| --- | --- | --- |
| Responsive e compatibilità | **Verifiche locali parziali** | Completare i controlli locali Edge con test nei principali browser e su dispositivi fisici. |
| Accessibilità | **Da verificare** | HTML semantico, navigazione da tastiera, contrasto, etichette accessibili e gestione delle eventuali animazioni. |
| Immagini, font e risorse | **Parziale** | Asset locali e font con licenze; immagini responsive in build. WebP già adeguati preservati senza ricompressione nell'export, con rimozione automatica dei metadati descrittivi. |
| Preload dei font | **Da verificare** | Special Elite e Source Sans 3 precaricati nel head condiviso; valutare prestazioni e stabilità visiva su caricamento reale. |
| JavaScript, link e percorsi | **Da verificare** | Nessun errore rilevante in console, collegamento rotto o comportamento imprevisto. |
| Lighthouse e Core Web Vitals | **Da pianificare** | Test mobile e desktop eseguiti; LCP, CLS e INP valutati e criticità documentate. |
| Pagina 404 | **Implementato** | `frontend/src/pages/404.astro`, senza hero fotografica e con noindex; verificare la risposta HTTP dopo il deployment. |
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
- [Risorse e manutenzione tecnica](docs/risorse.md): responsabilità dei file, modifica delle risorse e workflow di manutenzione; [cartografia e pin pubblici](docs/risorse.md#cartografia-e-attribuzioni).
- [Manutenzione Directus](docs/risorse.md#manutenzione-directus): modello comunale, mappa nativa dei comuni e limiti editoriali.
- [Pipeline Directus e GitHub Publisher](docs/pipeline-directus.md): configurazione, limiti e attivazione ancora sospesa.
- [Disaster recovery](docs/disaster-recovery.md): requisiti e procedure; backup non implementato, fotografie escluse dal futuro backup Google Drive.
- [Inspiration](docs/inspiration.md): raccolta di riferimenti per grafica e contenuti.
- [AGENTS.md](AGENTS.md): regole per gli interventi sul repository.
