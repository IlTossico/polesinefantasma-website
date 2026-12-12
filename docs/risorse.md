# Risorse e manutenzione tecnica

Gli strumenti del CMS sono in [`directus/`](../directus/). Directus resta indipendente dal sito Hugo. Il piano storico d'importazione comprende 196 record e 63 file; gli ID originali sono conservati in `source_id`, con PK/FK UUID native e UUIDv5 deterministici per gli importati. Il modello comunale è descritto anche nel [README di Directus](../directus/README.md).

Il volume uploads deve essere scrivibile dall'utente Directus. Lo schema corrente di riferimento è `directus/config/schema.json`. Gli snapshot in `directus/exports/`, ignorati da Git, sono storici e possono contenere dati: non copiarli nel repository. Queste esportazioni non sostituiscono un backup completo di database e file.

## Manutenzione Directus

- Home e Impostazioni sono singleton: l'importatore distingue il record assente (`id: null`) e blocca le sovrascritture. Il default articolo usa l'apostrofo tipografico per evitare l'escape esposto da Directus 12.7.
- La configurazione di riferimento è acquisita dal live in `directus/config/schema.json` e `directus/config/instance.json`. Per acquisizione e riproduzione usare `directus/config.mjs`, come descritto sotto; i vecchi generatori TypeScript restano storici e la loro esecuzione remota è disabilitata.
- Articoli mantiene Tutti gli articoli (Confortevole) e Workflow editoriale; Mappa articoli è riservata al CMS. I preset personali possono prevalere sul default. `lastmod` usa il comportamento nativo `date-updated`, readonly: le date storiche rimangono invariate fino alla successiva modifica.
- Il Kanban usa `draft`, `review` e `published`; `archived` è lo stato di archiviazione nativo di articoli ed esplorazioni. Il filtro modificabile include tutte le bozze/revisioni e i pubblicati con `date` fra `$NOW(-3 months)` e `$NOW`. Il trascinamento rispetta policy e Flow del workflow; il limite configurato è 1000 schede.
- Unico repertorio: `pf_comuni`, con i 50 comuni di Rovigo e Cavarzere. Articoli usa `comune_id` obbligatorio e `frazione_localita` testuale facoltativo; la relazione inversa Articoli associati è nella scheda comunale. Luoghi e fotografie conservano i riferimenti comunali. `pf_frazioni`, `pf_fotografie_frazioni` e `pf_geografia` sono eliminate.
- La mappa degli articoli legge `pf_articoli.posizione_mappa`: i tre Flow nativi «Mappa articoli» preferiscono `posizione_privata`, altrimenti usano `comune_id.posizione`. Si aggiornano alla creazione/modifica dell'articolo, alla modifica del comune o con il comando manuale. La mappa comunale continua a usare `pf_comuni.posizione`, readonly nell'interfaccia. Per Bottrighe scegliere Adria e compilare Frazione/località; il punto privato esatto è facoltativo e non cambia la località comunale.
- Catalogo e selettore fotografico usano la galleria nativa. Per le anteprime servono MIME e dimensioni corretti: i metadati delle 12 fotografie importate sono stati corretti senza cambiare i binari. L'anteprima del File non ritaglia l'immagine; la nota sul fallback resta solo sotto Miniatura.
- Limiti nativi: anteprime M2O senza dimensioni configurabili, finestre laterali, nessun pulsante toolbar per alternare Confortevole/Compatta. I campi tecnici nascosti restano selezionabili nel menu colonne degli amministratori. Le interfacce personalizzate richiedono installazione sul NAS e collaudo UI.

- **Comuni:** campi SVG, Tipo e Autore restano nascosti fino ad Astro, preservando attribuzioni e dati storici. Descrizione e Note sul simbolo sono eliminati: non riattivare il vecchio importatore senza adeguarlo.
- **Luoghi e gallerie:** slug nascosti e automatici. Creare gallerie, video e fonti dalla scheda del luogo per compilare il padre; gli articoli si selezionano tra gli esistenti. Le gallerie mantengono fotografie riordinabili, metadati contestuali facoltativi e descrizione pubblica. I Flow sincronizzano hero/anteprima sulle nuove selezioni e compilano luogo/comune mancanti sulle nuove associazioni fotografiche, senza migrare i dati storici.
- **Fotografie:** usare la libreria File; `pf_fotografie` resta nascosta e conserva metadati e relazioni. Caricamento multiplo in File, poi selezione dei record dalla galleria. Hero resta collegata al catalogo, non direttamente a File. Le anteprime richiedono MIME e dimensioni corretti.
- **Cartelle:** Stemmi territoriali, Foto sito/Hero, Foto sito/Articoli e Altro. Fotografie Polesine Fantasma deve restare vuota: integrazione NAS dopo Astro. I Flow automatico e manuale catalogano solo Foto sito e discendenti. La deduplicazione riguarda lo stesso UUID File, non upload distinti dello stesso binario. Dopo spostamenti di intere cartelle usare il comando manuale per i file non catalogati. Gli snapshot non includono le assegnazioni file-cartella: conservarle nel backup.
- **Percorsi Hugo:** mantenere `static/images/comuni`. `static/images/articoli` contiene URL diretti nel Markdown; `assets/images/articoli` risorse elaborate da Hugo. Hero generali e didascalie restano in `assets/images/hero`. Un consolidamento richiede aggiornamento dei riferimenti e verifica degli URL; nessuna esportazione GitHub attiva.
- **Gestione sito:** paragrafi Home in array JSON di oggetti `{text}`, gestiti dal ripetitore nativo. Layout originale delle pagine nascosto fino ad Astro. Editor modifica Home, Impostazioni globali e contenuti delle pagine, senza eliminarli o cambiare slug/layout delle pagine. La conferma personalizzata sul normale Salva resta rimandata. La Storia, relativo campo, parametro e grafica sono eliminati definitivamente e non vanno riproposti in Astro.

### Ruoli e protezioni del CMS

Policy native `PF Editor`, `PF Contributor` e `PF Viewer`. I permessi si sommano: evitare policy aggiuntive e ruoli genitori non revisionati. Administrator e Public invariati; registrazione pubblica disabilitata, account creati dagli amministratori, 2FA facoltativa.

| Ruolo | Accesso |
| --- | --- |
| Editor | Gestione editoriale completa, fotografie, cataloghi, luoghi, esplorazioni, Gestione sito, dashboard e futuro Wiki. Nessuna amministrazione tecnica; solo Flow manuali operativi. |
| Contributor | Articoli pubblicati, proprie bozze/revisioni, cataloghi e dashboard editoriale. Crea e modifica proprie bozze, le invia in revisione e le riprende cambiando solo lo stato. Nessuna pubblicazione, esplorazione o Gestione sito. |
| Viewer | Sola lettura editoriale e operativa, senza coordinate private/derivate, metadati storici o note organizzative riservate. Nessuna modifica o commento. |

- **Workflow:** `pf_articoli.user_created` ? automatico e non modificabile; gli importati restano senza proprietario. I Flow proteggono la revisione e le associazioni, consentite solo sulle proprie bozze. Scollegare non elimina i materiali. I nuovi articoli Contributor non creano esplorazioni.
- **Contenuti protetti:** identit?, slug, codici e centro dei comuni riservati ad Administrator; Editor gestisce contenuti editoriali, stemmi e attribuzioni. Home/Impostazioni non eliminabili; pagine modificabili da Editor solo in titolo e corpo. Articoli/esplorazioni si archiviano; solo Administrator li elimina definitivamente.
- **Fotografie:** Contributor carica JPEG, PNG, WebP, AVIF e TIFF in **Foto sito/Articoli**, con catalogazione asincrona; associa foto senza alterare file o metadati condivisi. Editor elimina foto/file inutilizzati, protetti dai riferimenti strutturati e dagli URL Markdown riconosciuti. Contributor/Viewer leggono solo i file autorizzati, senza EXIF o percorsi di storage nell'API. Gli originali conservano eventuali metadati GPS: definirne il trattamento prima del NAS.
- **Storico:** Editor consulta le revisioni applicative; Contributor solo i metadati delle proprie attivit?, Viewer quelli delle collezioni autorizzate. `data`/`delta` esclusi per Contributor/Viewer; versioni alternative disabilitate. Restano preferenze/preset personali nativi e commenti dei ruoli editoriali. I blocchi Run Script possono restituire HTTP 500 generico.
- **LAN/Tailscale:** `ip_access` amministrativo resta vuoto. Prima di limitare a `10.10.0.0/24`, verificare l'IP visto da Directus anche tramite Tailscale/proxy; ammettere solo gli indirizzi remoti necessari, separare le utenze API e mantenere un accesso di recupero. Non autorizzare l'intero `100.64.0.0/10`.
- **Rimandati:** NAS, Wiki reale, miglioramenti delle estensioni, conferme di salvataggio/protezioni avanzate e obbligo 2FA.

### Configurazione riproducibile di Directus

Fonte autorevole: istanza live. `config/schema.json` conserva lo schema; `config/instance.json` conserva Flow/operazioni, ruoli/policy/permessi, assegnazioni ruolo-policy, preset, cartelle, dashboard/pannelli, traduzioni e impostazioni selezionate. Preset personali anonimizzati; niente account, credenziali, contenuti, binari, revisioni o valori geografici privati. Conservare separatamente un backup riservato di dati, utenti, file, storico e configurazione del servizio/proxy/Tailscale.

Dalla cartella `directus/`, con `DIRECTUS_URL` e `DIRECTUS_TOKEN` nell'ambiente:

```powershell
npm.cmd run capture
npm.cmd run plan
```

`capture` legge la configurazione tramite GET e l'ID di `/users/me` per anonimizzare i preset; blocca assegnazioni personali di policy e operazioni non riconosciute. Conservare i riferimenti di campo `user_created`/`user_updated` nei permessi. `plan` stampa offline l'impronta da confermare. I generatori TypeScript storici non rappresentano pi? il live; i relativi comandi remoti sono disabilitati.

Per ripristinare: stessa versione Directus, PostgreSQL/PostGIS, estensioni registrate in `instance.json` e nessuna collezione applicativa preesistente. Importare prima via API i file grafici referenziati dalle impostazioni, con gli stessi UUID e i binari del backup riservato.

```powershell
npm.cmd run restore
npm.cmd run restore -- --execute --confirm IMPRONTA
```

Il ripristino usa diff/apply nativo, rimappa ruoli/policy anche nei Flow e attiva le automazioni dopo averle collegate. I preset `capture_operator` vanno all'amministratore che ripristina; altri binding richiedono `DIRECTUS_PRESET_USERS` nell'ambiente (JSON binding?UUID). Ricreare separatamente utenti e assegnazioni ai ruoli; i contenuti non sono importati.

La procedura non aggiorna il live e non ? idempotente: un errore pu? lasciare un ripristino parziale. Ripristino su seconda istanza non collaudato. Gli hash delle estensioni riguardano i compilati locali; le API verificano nome/versione/stato, senza confronto dei binari installati. Segreti e configurazione infrastrutturale restano fuori dal repository.

### Dashboard Insights

Polesine Fantasma usa 16 pannelli nativi: Attività editoriale ed Esplorazioni affiancate, ciascuna con tre contatori e una lista; Archivio sotto, con contatori, copertura su 51 comuni e due grafici territoriali. Griglia da 18 px, coordinate da 1, circa 1.296 px di larghezza. Intestazioni giallo PF; barre articoli in ocra scuro. Il pannello a barre 12.7 non espone l'ordinamento per quantità: resta quello nativo; la dimensione dei caratteri degli assi non è configurabile.

Le liste mostrano massimo 8 record: articoli modificati negli ultimi 30 giorni (titolo, data, utente Directus) e prossime programmate (luogo, comune, data, assegnatari). `pf_articoli.user_updated` usa lo special nativo `user-updated` e una relazione a `directus_users`, non ad Autori: compilazione dalle prossime modifiche, senza attribuzioni retroattive o variazioni di `lastmod`. Il contatore completamenti usa `data_completamento` negli ultimi tre mesi, senza ricostruire date storiche. Comuni con contenuti e copertura contano comuni con almeno un articolo o luogo pubblicato tramite `pf_comuni.luoghi_documentati`; GraphQL non accetta `$FOLLOW`. I confronti territoriali restano distinti per articoli e luoghi pubblicati. Query GraphQL validate, resa visiva da collaudare manualmente.

Dashboard e pannelli sono acquisiti e ripristinati da `config.mjs`. Il vecchio segnaposto Dashboard è nascosto; Wiki resta in sospeso. Accesso: `/admin/insights/20b06a64-4cfc-486f-b7e2-97a77b8539e4`. `last_page` ricorda l'ultima pagina visitata, non imposta una home fissa; nessuna preferenza personale modificata.

### Area di lavoro privata

`pf_area_lavoro` raggruppa `pf_esplorazioni` e il segnaposto Wiki (Dashboard nascosto, sostituito da Insights). Esplorazioni ha tabella, mappa, Kanban a sei stati e calendario sulla data programmata; assegnatari M2M verso il catalogo Autori (`pf_autori`), tramite Searchable M2M + Create e articoli associati tramite `pf_articoli.esplorazione_id`. I due Flow gestiscono il punto della mappa (privato con fallback comunale) e la creazione/associazione dell'esplorazione Completata nella transazione dei soli nuovi articoli, senza elaborare le demo esistenti. Solo il nome dell'esplorazione è obbligatorio. Collezioni e relazioni dell'Area di lavoro non hanno permessi pubblici né permessi per il ruolo di esportazione sito. La colorazione dei punti per stato non è prevista dalla mappa nativa; il calendario omette le schede senza data programmata.

La tabella Esplorazioni mostra Comune per nome e Assegnatari, conservando le altre colonne e lo storico completo. La nuova chiave `autore_id` della tabella ponte alimenta il selettore; la precedente `utente_id` resta conservata (nessuna associazione presente al cambio). Il Kanban include tutti i non completati e soltanto i completati con `data_completamento` negli ultimi tre mesi, tramite `$NOW(-3 months)`. Il Flow registra il passaggio a Completate, conserva la data nelle modifiche successive e la azzera alla riapertura; nessuna retrodatazione dei record storici, che restano consultabili in tabella. Aggiornamenti massivi che mescolano record gia completati e nuovi completamenti sono rifiutati per preservare le date: dividerli in due operazioni. La mappa parte dal centro del Polesine (11.875, 45.05), zoom 9, senza limiti di navigazione. Configurazione acquisita via API; creazione di nominativi, trascinamento Kanban e vista mappa richiedono collaudo manuale.

La scheda Esplorazioni usa cinque gruppi nativi: Informazioni sul luogo e Programmazione aperti; Posizione geografica privata, Note e riferimenti e Dati di completamento chiusi. `stato_luogo`, `fotografato`, `da_rivisitare`, `motivo_prossima_visita` e `note_organizzative` sono facoltativi, filtrabili e senza default: i record esistenti restano senza valori attribuiti. Stato del luogo, stato esplorazione (`status`) e documentazione fotografica sono distinti; nessun automatismo li allinea. Articoli associati resta nascosto con relazione e dati conservati. Mappa, M2M Assegnatari, editor Markdown e Flow di completamento restano invariati; nessuna nuova colonna in tabella.

### PostGIS e coordinate riservate

Il CMS usa l'immagine PostGIS `17-3.7` (PostgreSQL 17), con PostGIS 3.7.0 attivo nel database `directus`. L'estensione va abilitata nel database effettivamente usato dal CMS, non soltanto in `postgres`; il suo schema deve essere nel `search_path` dell'utente applicativo. `pf_articoli.posizione_privata` è un vero `geometry(Point, 4326)`, facoltativo, con nome «Posizione geografica privata» e interfaccia nativa a mappa sotto Comune e Frazione/località. Le coordinate sono WGS84 in ordine `[longitudine, latitudine]`.

PostGIS rende disponibili:

- Coordinate geografiche native tramite geometrie `Point` con sistema di riferimento esplicito.
- Calcolo delle distanze tra luoghi con [`ST_Distance`](https://postgis.net/docs/ST_Distance.html).
- Ricerca dei luoghi entro un raggio con [`ST_DWithin`](https://postgis.net/docs/ST_DWithin.html), che può sfruttare indici spaziali.
- Gestione di aree, confini territoriali e percorsi tramite poligoni e linee.
- Interrogazioni geografiche avanzate, come appartenenza a un'area e intersezioni, tramite i [predicati spaziali](https://postgis.net/docs/using_postgis_query.html).

Oltre al Point e alla mappa editoriale già configurati, distanze, raggi, aree e percorsi sono capacità disponibili nel database, non funzioni aggiunte all'interfaccia. Su `geometry` EPSG:4326 le distanze sono espresse in gradi: per misure in metri usare `geography` oppure una proiezione metrica appropriata.

Le coordinate precise restano nel CMS: l'accesso pubblico agli articoli è negato. Il ruolo «Esportazione sito», con policy «Esportazione sito - senza coordinate private», è predisposto senza utenti assegnati: consente solo la lettura di un elenco esplicito di campi e ne esclude `posizione_privata`, `posizione_mappa` e i metadati storici (`legacy`, `source_path`, `source_id`). La cache `posizione_mappa` è riservata quanto il Point originale, perché può copiarne le coordinate esatte. La futura integrazione dovrà usare un account dedicato con questo ruolo, senza altre policy che amplino l'accesso, e non credenziali amministrative. Le esportazioni amministrative e i backup possono comunque contenere le coordinate; nascondere un campo nell'editor non ne protegge l'accesso API. Queste regole sono incluse nella configurazione acquisita dal live; i generatori TypeScript storici non devono essere riattivati.

Per la futura sezione Esplorazioni riutilizzare `posizione_privata` tramite relazione all'articolo, senza duplicare le coordinate; la sezione non è implementata. Nessuna modifica a Luoghi documentati, Comune o Frazione/località. Mapbox e altri servizi geografici nuovi non configurati; la ricerca geografica nativa resta indisponibile senza la chiave Mapbox. Le mappe usano la configurazione di base già esistente.

### Mappa privata collegata al Comune

L'interfaccia `commune-linked-map` 1.0.0 è installata e abilitata sul NAS, assegnata a `pf_articoli.posizione_privata` e `pf_esplorazioni.posizione_privata`, conservando note e opzioni. Il pacchetto in `directus/extensions/commune-linked-map/` contiene soli `package.json` e `dist/` da copiare sul NAS; i sorgenti sono in `directus/extensions/src/commune-linked-map/`.

Il componente riusa integralmente `interface-map`: all'apertura preferisce il marker salvato (zoom 16), altrimenti il centro comunale (zoom 12); cambiare Comune nel modulo ricentra subito la vista, anche prima del salvataggio, senza modificare il Point. Legge soltanto `id` e `posizione` dei comuni con l'API autenticata del CMS; non introduce ricerca separata, servizi o dipendenze aggiuntive. Errori di lettura non impediscono di usare la mappa nativa. L'integrazione della vista usa `defaultView.transformCameraUpdate` del MapLibre 6.9 incluso in Directus 12.7: verificarne la compatibilità quando si aggiorna Directus. Per compilare: `npm.cmd run build -- commune-linked-map` dalla radice delle estensioni. Permessi del Point, policy di esportazione e Flow geografici rimangono invariati.

### Interfacce Searchable Dropdown

Monorepo in `directus/extensions/`: dipendenze, lockfile, TypeScript e compilazione sono centralizzati. I sorgenti sono in `src/searchable-m2o-dropdown/` e `src/searchable-m2m-dropdown/`. Le cartelle `searchable-m2o-dropdown/` e `searchable-m2m-dropdown/` contengono soltanto `package.json` e `dist/`, pronte da copiare sul NAS. I manifest puntano ai sorgenti con `../src/NOME-ESTENSIONE/index.ts`; conservare questa proprietà anche sul server, dove non serve copiare i sorgenti. La cartella `extension-sources` è eliminata. Codice, ID, opzioni e assegnazioni delle interfacce restano invariati.

Le due estensioni sono installate e abilitate sul NAS. Searchable M2O Dropdown è applicata a `pf_articoli.comune_id`; Searchable M2M Dropdown (`searchable-m2m-dropdown`) è utilizzata per autori, fotografi e tag degli articoli. La M2M apre il menu al clic senza digitare, mantiene aperta la selezione multipla ed esclude le voci già selezionate. Gli elementi rimossi spariscono subito dal modulo; la rimozione dell’associazione viene salvata insieme all’articolo. Non mostra «Nessun elemento». Usa componenti grafici nativi e permessi sulle tabelle ponte. Conservare il template `{{item.title}}` per le M2M e `{{title}}` per Comune, che resta obbligatorio.

La M2M 1.0.4 introduce l’opzione `enableCreate`, disabilitata di default e configurabile per campo: mostra «+ Crea nuovo» a destra del nome del campo, fuori dal menu. Un `enableCreate: true` già salvato abilita il pulsante. Servono lettura e creazione nel catalogo e creazione nella tabella ponte; il campo deve essere modificabile. Il drawer nativo raccoglie e valida i dati; la conferma crea subito il record tramite API, aggiorna il selettore e aggiunge la selezione conservando quelle precedenti. L’associazione viene salvata con l’articolo: annullare successivamente l’articolo non elimina il record dal catalogo. Annullare il drawer prima della conferma non crea record; dopo un errore API i dati restano disponibili per riprovare. Installare sul server manifest e compilato 1.0.4 per rendere disponibile la funzione.

Le build locali M2O 1.0.1 e M2M 1.0.3 caricano tutte le opzioni consentite, paginando fino a una risposta vuota: i 51 comuni non sono limitati alla prima pagina. La ricerca filtra localmente il testo del template, con normalizzazione di maiuscole, accenti e spazi esterni; non usa la ricerca globale Directus, che può trovare corrispondenze nei metadati non mostrati. L'etichetta esatta ha precedenza ed è selezionabile con Invio. Filtri configurati e permessi restano applicati dal server prima del caricamento; in M2M vengono esclusi gli elementi già selezionati. Il selettore interno M2M deve avere `enableSelect: true` come default esplicito: Vue converte altrimenti il Boolean omesso in `false`, disabilitando input e menu prima del clic. Un `false` esplicito e i blocchi di permesso restano rispettati. Le due implementazioni restano autonome. Il caricamento completo è proporzionale alla dimensione del catalogo. Copiare manifest e compilato aggiornati sul NAS e riavviare Directus per attivare queste build.

Dalla radice `directus/extensions/`: `npm.cmd ci --ignore-scripts`, `npm.cmd run check`, `npm.cmd run build`. Per compilare una sola estensione: `npm.cmd run build -- searchable-m2m-dropdown`. Per aggiungerne una, creare una sottocartella con manifest Directus e destinazione `dist`, e i sorgenti sotto `src/NOME-ESTENSIONE/`: workspaces e compilazione la rilevano automaticamente. Per installarla singolarmente sul NAS copiare la cartella dell'estensione con il suo `package.json` e `dist/`; non copiare la radice del monorepo, `node_modules` o `src`. Il collaudo UI resta separato dalla compilazione.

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
| Oswald | Menu, H1 degli articoli, titoli dell’archivio e della sidebar, Chi sono/Contatti, informative, numero e link Home della 404. | SIL OFL |
| Inter | Footer. | SIL OFL |

Usare i file locali in `static/fonts/` e conservarne le licenze. Roboto è presente nella cartella ma non utilizzato dal CSS.

### Immagini e icone

- **Logo:** mantenere il PNG trasparente. `.brand-logo` usa una maschera CSS per colorarlo insieme al nome; dimensionarlo dal CSS.
- **Icone e favicon:** mantenere SVG locali; la favicon è richiamata come `/favicon.svg`, anche su URL annidati.
- **Mappa:** conservare proporzioni e scorrimento nel solo `.map-scroll`, utilizzabile da tastiera.
- **Palette:** `main.css` imposta lo schema chiaro; ocra delle barre `#b58b20`, hover condiviso `--menu-hover`. Verificare il contrasto quando si cambiano colori o sfondi.

### Layout condiviso

Le regole responsive sono in `main.css`: mantenere distinte Home, Articoli e livelli dell’Archivio. La mappa scorre soltanto in `.map-scroll`, utilizzabile da tastiera. Il footer usa tre colonne su desktop e si riordina su mobile; `body` e `.page-surface` in flexbox lo mantengono a fondo finestra nelle pagine corte, senza posizionamento fisso.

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

`layouts/404.html` genera `public/404.html`, con header/footer ma senza hero fotografica. `/404.html` serve per l’anteprima locale; sul deploy verificare un URL inesistente annidato, che deve rispondere **HTTP 404 senza redirect** e caricare le risorse. Non introdurre fallback SPA.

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

`scripts/genera-mappa-polesine.py` usa senza rete gli snapshot in `data/mappa/`: confini ISTAT/OnData 2026 di Rovigo e Cavarzere, idrografia ARPAV e `centri-layer-mappa.json`. Conservare dati e `mappa-polesine-originale.svg`. Le coordinate dei centri disegnati provengono da GeoNames (CC BY 4.0).

```powershell
python scripts/genera-mappa-polesine.py                # Entrambi i livelli
python scripts/genera-mappa-polesine.py --solo-centri  # Solo pallini ed etichette
```

Serve Python con pyproj; la generazione completa richiede anche Shapely >= 2.1. Sono strumenti di manutenzione, non dipendenze di Hugo. Per la copia esterna dello script passare `--root` con il percorso del repository.

Gli SVG in `assets/images/` sono trasparenti e condividono dimensioni 2400 × 967, viewBox, scala e proiezione UTM 32N (EPSG:32632): **non ritagliarli separatamente**. `mappa-polesine.svg` contiene sagoma e idrografia; `mappa-centri.svg` contiene 15 centri comunali, con ocra originale `#A1741D`. `layouts/home.html` li sovrappone tramite `.map-layers`, mantenendo proporzioni e scorrimento mobile. `--solo-centri` legge il viewBox dalla mappa esistente senza riscriverla.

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
| `data/mappa/centri-layer-mappa.json` | I 15 centri comunali disegnati, con coordinate GeoNames e offset delle etichette. |
| `data/mappa/archivio-localita-geografiche.jsonc` | Soltanto i 51 centri comunali, con ID coincidenti con `data/archivio.json`; nessuna frazione o posizione di edifici. |
| `data/mappa/comuni-rovigo-istat-20260101.geojson` | Snapshot ISTAT/OnData dei 50 comuni, usato per verificare copertura e nomi comunali. |
| `data/mappa/localita-pin.json` | Conversione generata: coordinate SVG, indice di nomi/alias e hash delle sorgenti. Non modificare manualmente. |
| `data/mappa/pin.toml` | Impostazioni del simbolo e dei raggruppamenti. |

Fonti: nodi `place` di [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL, estrazione Overpass del 30 novembre 2026), ritagliati sui confini ISTAT di Rovigo e Cavarzere distribuiti da [OnData](https://www.confini-amministrativi.it/api/v2/it/20260101/unita-territoriali-sovracomunali/29/comuni.geo.json) (CC BY 4.0). Provenienza, attribuzioni ed esclusioni sono registrate in `sources`; le singole voci riportano la fonte delle coordinate.

`centro_layer` riutilizza le coordinate dei centri già disegnati, senza duplicarle. Le note dell'archivio documentano la discrepanza di confine di Frassinelle, verificata sulla fonte comunale, e l'esclusione di un nodo Papozze con coordinate approssimative. Il repertorio copre tutti i comuni del progetto e non si aggiorna dalla rete.

#### Correggere un centro comunale

Modificare il JSONC mantenendo una voce per comune: `id` come nel catalogo, `name` e `comune` uguali al nome comunale, `comune_capoluogo`, `aliases` e coordinate con `source`, oppure `centro_layer`. Usare coordinate pubbliche del centro comunale da OSM o fonti istituzionali: WGS84/EPSG:4326, gradi decimali numerici con punto. Non inserire frazioni o coordinate degli edifici esplorati.

Negli articoli Hugo `comune` deve corrispondere al nome di un comune del catalogo; un valore vuoto o non valido blocca la build. `frazione_localita` è testo facoltativo e non influenza pin o filtri. Ad esempio: `comune = 'Adria'`, `frazione_localita = 'Bottrighe'`.

Per disegnare anche un'etichetta comunale, inserire il centro in `centri-layer-mappa.json` con gli offset, aggiornare la voce JSONC a `centro_layer` eliminando le coordinate duplicate, poi rigenerare il layer dei centri e i dati pin. Un cambio del punto comunale in Directus va applicato anche a `pf_comuni.posizione`: non esiste sincronizzazione automatica con Hugo.

```powershell
python -m pip install pyproj                         # Solo se manca nell'ambiente di manutenzione
python scripts/genera-mappa-polesine.py --solo-centri # Solo dopo modifiche al layer grafico
python scripts/genera-dati-pin.py                    # Dopo modifiche a località, centri o proiezione
python scripts/genera-dati-pin.py --check            # Controlla senza scrivere
hugo --minify
```

La conversione riutilizza `projection` di `scripts/genera-mappa-polesine.py`: EPSG:32632, metri divisi per 100 e origine dello SVG originale. Valida coordinate, fonti, unicità, copertura comunale e coerenza dei livelli. Hugo verifica gli hash delle sorgenti, compatibili tra Windows e Cloudflare Pages, e blocca dati obsoleti indicando come rigenerarli. Versionare insieme archivio e JSON derivato; per la normale build Pages basta Hugo, senza Python.

#### Articoli, simboli e interazione

`layouts/partials/mappa/dati-pin.html` usa `articles-pages.html`: include i demo pubblicati ed esclude bozze, date future e contenuti scaduti. Dal solo campo `comune` raggruppa gli articoli sul centro comunale, comprese tutte le relative frazioni testuali. Le modifiche agli articoli richiedono soltanto una build Hugo.

`data/mappa/pin.toml` centralizza forma, dimensioni, colori, tipografia, area interattiva, offset e soglia `single_pin_from`. Il simbolo riutilizzabile mostra un pallino per 1 articolo, pin sovrapposti per 2–3 e un solo pin numerato da 4 in poi. La punta anteriore resta sulla coordinata geografica; i numeri si adattano alle cifre.

Senza JavaScript i pin rimandano all’articolo o all’archivio. `assets/js/map-popup.js` apre una sola anteprima, gestisce tastiera, chiusura e focus; sotto 768 px usa un pannello inferiore e nasconde il Back to Top.

`data-articles-src` indica `data/mappa-articoli.<hash>.json`, prodotto da `dati-pin.html` con soli articoli/località pubblicati e miniature. Il JSON viene scaricato alla prima apertura e riutilizzato; le immagini sono create per il popup selezionato. In caso di errore restano link originale e possibilità di ritentare. Il catalogo geografico completo non viene inviato al frontend.

Stili popup e animazioni sono nei blocchi `.map-popup` e `.map-pins` di `main.css`; la geometria dei simboli resta in `data/mappa/pin.toml`. `map-popup.js` converte gli spostamenti in unità SVG, mantiene la punta ancorata e i numeri leggibili. Preservare area interattiva fissa, `aria-expanded`, hover limitato ai puntatori precisi e `prefers-reduced-motion`.

#### Verificare e risolvere problemi

```powershell
python scripts/verifica-pin-mappa.py
```

Richiede Hugo nel PATH e pyproj; verifica selezione, raggruppamenti comunali, località testuali e dati invalidi in una copia temporanea eliminata automaticamente. Per comuni mancanti o non validi correggere il campo `comune`; convertire se cambia il JSONC e ricompilare. Dopo modifiche geografiche o di stile verificare anche allineamento, scorrimento mobile e focus nel browser.

### Feed RSS degli articoli

`layouts/articoli/rss.xml` usa la stessa selezione di `articles-pages.html`. Link RSS in Home e autodiscovery in `baseof.html` derivano dall’output della sezione, senza dominio hardcoded.

## Archivio del Polesine

`/esplora/` segue Archivio → comune → luogo → materiali, senza sidebar. Soltanto i comuni sono elencati alfabeticamente, con i rispettivi stemmi e solo con materiale pubblicato. Il contenitore e le griglie dei vari livelli sono definiti in `main.css`; il breadcrumb è nei livelli successivi.

### Catalogo e pubblicazione

Fonte unica: `data/archivio.json`. Gli ID usano minuscole, numeri e trattini; sono stabili e univoci fra tutti i territori, oppure nella singola collezione per le altre entità.

| Entità | Campi e collegamenti |
| --- | --- |
| `comuni` | `id`, `title`, `tipo`, `published`, `subtitle`, `fonte_amministrativa`, `stemma`, `stemma_crediti`; `description` e `hero_image` facoltativi. |
| `luoghi` | `id`, `title`, `published`, `territorio_id`, `cover`, `description`, eventuale `hero_image`. |
| `articoli` | `id`, `luogo_id`, `published`, `page`: percorso del Markdown originale, senza copiarne il contenuto. |
| `gallerie` | `id`, `luogo_id`, `title`, `published`, `description`, `images` con `src`, `alt` e `thumbnail` facoltativa. |
| `video`, `fonti` | `id`, `luogo_id`, `title`, `published`, `description`, `url`. |

Pubblicare territorio, luogo e almeno una risorsa valida: articolo non in bozza/futuro/scaduto, galleria non vuota, video o fonte con URL. Il modello `layouts/partials/archivio/model.html` valida ID e riferimenti; `content/esplora/_content.gotmpl` genera automaticamente pagine HTML di territori, luoghi e gallerie. Non è obbligatorio avere un articolo; il solo upload di immagini non pubblica pagine.

`hugo.toml` monta `data/archivio.json` come risorsa virtuale `assets/data/archivio.json`, mantenendo gli asset esistenti. Il modello usa `resources.Get` per rigenerare anche con `hugo server`: non sostituirlo con `readFile`, che non attiva l’aggiornamento dell’adapter. Il JSON resta nella posizione originale e non viene pubblicato come asset.

Il catalogo contiene esclusivamente i 50 comuni di Rovigo e Cavarzere, per un totale di 51. I luoghi fanno riferimento direttamente al comune; frazioni e località non generano livelli o pagine geografiche autonome.

Gli ID determinano gli URL sotto `/esplora/`: rinominare i titoli non richiede nuovi ID. `territorio_id` sostituisce il vecchio `comune_id` dei progetti; cambiarlo sposta la scheda Archivio e richiede un redirect se già pubblicata, senza cambiare l’URL dell’articolo. Il catalogo è predisposto per Sveltia CMS, non installato; mappa e pin Home restano indipendenti.

### Hero e gallerie

Esplora mantiene titolo, sottotitolo e foto casuali da `assets/images/hero/*.webp`, con il fallback condiviso. Tutti i livelli usano la hero compatta; `baseof.html` richiama l’header dedicato `archivio/header.html`.

Le gallerie mostrano nella hero soltanto «Fotografie», senza sottotitolo. Nei livelli territorio, luogo e galleria il titolo non viene ripetuto sotto il breadcrumb; nei livelli luogo e galleria è omessa anche la descrizione introduttiva, conservata nei dati.

**Hero di territori e luoghi esclusivamente dalle immagini degli articoli associati**, mai dalle gallerie esterne: prima foto locale disponibile fra `hero_image`, `thumbnail` e immagini Markdown. `hero_image` nei dati può scegliere solo fra queste; senza foto pertinenti resta lo sfondo neutro. I percorsi con o senza `/` iniziale sono equivalenti. Il sottotitolo del territorio usa `subtitle`; quello del luogo deriva dal primo articolo con `hero_subtitle`, altrimenti è assente.

Le gallerie accettano immagini locali in `assets/` o `static/`, oppure URL HTTPS. Hugo genera anteprime WebP locali; `thumbnail` consente un’anteprima separata. Per URL esterni senza `thumbnail`, la griglia carica direttamente `src`: fornire una miniatura per rimandare il download dell’originale alla lightbox.

`assets/js/gallery.js` gestisce dialog, frecce, Esc, swipe, focus e ripristino dello scorrimento. Carica solo l’originale selezionato e rimuove `src` alla chiusura; senza JavaScript il link apre l’originale. Le immagini mantengono le proporzioni. `ResizeObserver` e `load` aggiornano i bordi effettivi: frecce laterali desktop, inferiori mobile, didascalia sotto la foto e spazio di sicurezza quando necessario. Storage S3/NAS e caricamenti CMS restano da integrare.

Video e fonti aprono il collegamento esterno, senza embed. Il template ricava l’ID dagli URL YouTube `watch`, `shorts`, `embed`, `live` o `youtu.be` e usa `https://i.ytimg.com/vi/ID/hqdefault.jpg` con lazy loading; per URL non riconosciuti conserva la copertina del luogo.

### Stemmi e Crediti

Per il simbolo comunale compilare `stemma` e `stemma_crediti`. Con `stemma` vuoto si usa `static/images/comuni/simbolo-territorio.svg`, segnaposto non araldico. Non esiste più ereditarietà geografica fra simboli.

`stemma_crediti` separa `autore`, `provenienza`, `url_provenienza`, `url_originale`, `licenza`, `url_licenza`, `modifiche` e `note`. Dati ignoti restano vuoti o esplicitamente non documentati. Il vecchio `stemma_source` è sostituito da questi campi, da esporre anche nel futuro CMS senza duplicare attribuzioni.

`crediti-stemmi.html` riusa `(partial "archivio/model.html" .Page).towns`: **solo i simboli visibili** entrano in `/crediti/`, collegata dal footer. Gli stemmi ereditati conservano nome e metadati del comune anche se non visibile; il percorso deduplica i simboli condivisi. Il segnaposto è escluso. Il catalogo completo rimane nel repository: aggiornare i dati e ricompilare, senza modificare la pagina.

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
| `centri-layer-mappa.json` | [GeoNames](https://download.geonames.org/export/dump/readme.txt), CC BY 4.0. Conservare ID e attribuzioni. |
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
| `screenshot/`, `docs/inspiration.md` | Materiale di sviluppo non pubblicato da Hugo; non trasferirne implicitamente licenze o attribuzioni al sito. |

`COPYRIGHT.md` esclude le immagini dalla MIT ma non prova titolarità o autorizzazioni. Le varianti WebP non acquisiscono nuove licenze. Metadati e autorizzazioni non sono stati verificati sistematicamente.

### Software e librerie

Hugo: [Apache 2.0](https://github.com/gohugoio/hugo/blob/master/LICENSE). Gli script cartografici usano pyproj ([MIT](https://github.com/pyproj4/pyproj/blob/main/LICENSE)), basato su PROJ ([MIT](https://proj.org/en/stable/about.html)), e Shapely ([BSD 3-Clause](https://github.com/shapely/shapely/blob/main/LICENSE.txt)), basato su GEOS. Librerie ed eseguibili non sono distribuiti nel sito: se si ridistribuisce l’ambiente, verificare licenze delle versioni effettive e dipendenze transitive, includendo i relativi avvisi. La licenza degli strumenti non si trasferisce all’output.

I quattro script in `assets/js/` sono vanilla: nessuna libreria frontend, CDN di font, dipendenza npm o modulo Hugo rilevato. YouTube e gli altri servizi sono link esterni; le anteprime video caricano immagini da `i.ytimg.com`. Nessun lockfile documenta l’intero ambiente: questo inventario non certifica le dipendenze dei binari installati.

## Simboli territoriali: manutenzione

Le fonti puntuali sono in `stemma_crediti`: preservare attribuzioni e incertezze sui diritti. In `static/images/comuni/` usare SVG ottimizzati o WebP senza ridisegnare i simboli. Raster: rimuovere soltanto i margini esterni, lato massimo 512 px senza ingrandimenti, qualità WebP 94 e trasparenza preservata. SVG: mantenere proporzioni, tracciati, copyright e metadati, eliminando soltanto dati editor e definizioni inutilizzate.

I campi facoltativi `stemma_viewbox`, `stemma_width`, `stemma_height` restano supportati dal renderer, ma non servono ai file già ritagliati. Originali piccoli o monocromatici, come Bagnolo di Po, richiedono risorse migliori dagli enti: non sono stati ricolorati o ricostruiti. Il futuro CMS potrà sostituire file e metadati senza cambiare template.


Il manifest deve conservare `directus:extension.source` (`../src/NOME-ESTENSIONE/index.ts`): il validatore di Directus 12.7 lo richiede anche nei pacchetti compilati. Il file sorgente resta nel repository; il server carica soltanto `path: dist/index.js`. I manifest delle singole estensioni non contengono dipendenze o script di sviluppo.
