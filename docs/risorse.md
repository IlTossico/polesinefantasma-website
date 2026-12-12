# Risorse e manutenzione tecnica

Il sito statico Astro è in `frontend/`; Directus rimane privato e indipendente dalla consultazione pubblica. Il [README](../README.md) riassume stato e attività aperte; questa pagina descrive la manutenzione. Pipeline e ripristino sono documentati in [pipeline-directus.md](pipeline-directus.md) e [disaster-recovery.md](disaster-recovery.md).

Il volume uploads deve essere scrivibile dall'utente Directus. Lo schema corrente di riferimento è `directus/config/schema.json`. Gli snapshot in `directus/exports/`, ignorati da Git, sono storici e possono contenere dati: non copiarli nel repository. Queste esportazioni non sostituiscono un backup completo di database e file.

## Manutenzione Directus

- Home e Impostazioni sono singleton: l'importatore distingue il record assente (`id: null`) e blocca le sovrascritture. Il default articolo usa l'apostrofo tipografico per evitare l'escape esposto da Directus 12.7.
- La configurazione di riferimento è acquisita dal live in `directus/config/schema.json` e `directus/config/instance.json`. Per acquisizione e riproduzione usare `directus/config.mjs`, come descritto sotto; i vecchi generatori TypeScript restano storici e la loro esecuzione remota è disabilitata.
- Articoli mantiene Tutti gli articoli (Confortevole) e Workflow editoriale; Mappa articoli è riservata al CMS. I preset personali possono prevalere sul default. `lastmod` usa il comportamento nativo `date-updated`, readonly: le date storiche rimangono invariate fino alla successiva modifica.
- Il Kanban usa `draft`, `review` e `published`; `archived` è lo stato di archiviazione nativo di articoli ed esplorazioni. Il filtro modificabile include tutte le bozze/revisioni e i pubblicati con `date` fra `$NOW(-3 months)` e `$NOW`. Il trascinamento rispetta policy e Flow del workflow; il limite configurato è 1000 schede.
- Unico repertorio: `pf_comuni`, con i 50 comuni di Rovigo e Cavarzere. Articoli usa `comune_id` obbligatorio e `frazione_localita` testuale facoltativo; la relazione inversa Articoli associati è nella scheda comunale. Luoghi e fotografie conservano i riferimenti comunali. `pf_frazioni`, `pf_fotografie_frazioni` e `pf_geografia` sono eliminate.
- La mappa degli articoli legge `pf_articoli.posizione_mappa`: i tre Flow nativi «Mappa articoli» preferiscono `posizione_privata`, altrimenti usano `comune_id.posizione`. Si aggiornano alla creazione/modifica dell'articolo, alla modifica del comune o con il comando manuale. La mappa comunale continua a usare `pf_comuni.posizione`, readonly nell'interfaccia. Per Bottrighe scegliere Adria e compilare Frazione/località; il punto privato esatto è facoltativo e non cambia la località comunale.
- Catalogo e selettore fotografico usano la galleria nativa. Per le anteprime servono MIME e dimensioni corretti; l'anteprima File non ritaglia l'immagine.
- Limiti nativi: anteprime M2O senza dimensioni configurabili, finestre laterali, nessun pulsante toolbar per alternare Confortevole/Compatta. I campi tecnici nascosti restano selezionabili nel menu colonne degli amministratori. Le interfacce personalizzate richiedono installazione sul NAS e collaudo UI.

- **Comuni:** campi tecnici SVG, Tipo e Autore restano nascosti, con dati e attribuzioni conservati. Descrizione e Note sul simbolo sono eliminati: non riattivare l'importatore storico senza adeguarlo.
- **Luoghi e gallerie:** slug nascosti e automatici. Creare gallerie, video e fonti dalla scheda del luogo per compilare il padre; gli articoli si selezionano tra gli esistenti. Le gallerie mantengono fotografie riordinabili, metadati contestuali facoltativi e descrizione pubblica. I Flow sincronizzano hero/anteprima sulle nuove selezioni e compilano luogo/comune mancanti sulle nuove associazioni fotografiche, senza migrare i dati storici.
- **Fotografie:** usare la libreria File; `pf_fotografie` resta nascosta e conserva metadati e relazioni. Caricamento multiplo in File, poi selezione dei record dalla galleria. Hero resta collegata al catalogo, non direttamente a File. Le anteprime richiedono MIME e dimensioni corretti.
- **Cartelle:** Stemmi territoriali, Foto sito/Hero, Foto sito/Articoli e Altro. Fotografie Polesine Fantasma deve restare vuota: integrazione NAS rinviata. I Flow automatico e manuale catalogano solo Foto sito e discendenti. La deduplicazione riguarda lo stesso UUID File, non upload distinti dello stesso binario. Dopo spostamenti di intere cartelle usare il comando manuale per i file non catalogati. Gli snapshot non includono le assegnazioni file-cartella: conservarle nel backup.
- **Percorsi pubblici:** immagini e contenuti sono esportati in `frontend/media/` e `frontend/content/`. I percorsi storici Hugo non sono più sorgenti del branch; i riferimenti Markdown devono usare gli asset Directus autorizzati, come descritto sotto.
- **Gestione sito:** paragrafi Home in array JSON di oggetti `{text}`, gestiti dal ripetitore nativo. Il layout storico delle pagine resta tecnico e nascosto. Editor modifica Home, Impostazioni globali e contenuti delle pagine senza eliminarli o cambiare slug/layout. Le conferme personalizzate di salvataggio restano rinviate. La sezione Storia e i suoi campi sono eliminati.

### Ruoli e protezioni del CMS

Policy native `PF Editor`, `PF Contributor` e `PF Viewer`. I permessi si sommano: evitare policy aggiuntive e ruoli genitori non revisionati. Administrator e Public invariati; registrazione pubblica disabilitata, account creati dagli amministratori, 2FA facoltativa.

| Ruolo | Accesso |
| --- | --- |
| Editor | Gestione editoriale completa, fotografie, cataloghi, luoghi, esplorazioni, Gestione sito, dashboard e futuro Wiki. Nessuna amministrazione tecnica; solo Flow manuali operativi. |
| Contributor | Articoli pubblicati, proprie bozze/revisioni, cataloghi e dashboard editoriale. Crea e modifica proprie bozze, le invia in revisione e le riprende cambiando solo lo stato. Nessuna pubblicazione, esplorazione o Gestione sito. |
| Viewer | Sola lettura editoriale e operativa, senza coordinate private/derivate, metadati storici o note organizzative riservate. Nessuna modifica o commento. |

- **Workflow:** `pf_articoli.user_created` è automatico e non modificabile; gli importati restano senza proprietario. I Flow proteggono la revisione e le associazioni, consentite solo sulle proprie bozze. Scollegare non elimina i materiali. I nuovi articoli Contributor non creano esplorazioni.
- **Contenuti protetti:** identità, slug, codici e centro dei comuni riservati ad Administrator; Editor gestisce contenuti editoriali, stemmi e attribuzioni. Home/Impostazioni non eliminabili; pagine modificabili da Editor solo in titolo e corpo. Articoli/esplorazioni si archiviano; solo Administrator li elimina definitivamente.
- **Fotografie:** Contributor carica JPEG, PNG, WebP, AVIF e TIFF in **Foto sito/Articoli**, con catalogazione asincrona; associa foto senza alterare file o metadati condivisi. Editor elimina foto/file inutilizzati, protetti dai riferimenti strutturati e dagli URL Markdown riconosciuti. Contributor/Viewer leggono solo i file autorizzati, senza EXIF o percorsi di storage nell'API. Gli originali conservano eventuali metadati GPS: definirne il trattamento prima del NAS.
- **Storico:** Editor consulta le revisioni applicative; Contributor solo i metadati delle proprie attività, Viewer quelli delle collezioni autorizzate. `data`/`delta` esclusi per Contributor/Viewer; versioni alternative disabilitate. Restano preferenze/preset personali nativi e commenti dei ruoli editoriali. I blocchi Run Script possono restituire HTTP 500 generico.
- **LAN/Tailscale:** `ip_access` amministrativo resta vuoto. Prima di limitare a `10.10.0.0/24`, verificare l'IP visto da Directus anche tramite Tailscale/proxy; ammettere solo gli indirizzi remoti necessari, separare le utenze API e mantenere un accesso di recupero. Non autorizzare l'intero `100.64.0.0/10`.
- **Rimandati:** NAS, Wiki reale, miglioramenti delle estensioni, conferme di salvataggio/protezioni avanzate e obbligo 2FA.

### Configurazione riproducibile di Directus

Fonte autorevole: istanza live. `config/schema.json` conserva lo schema; `config/instance.json` conserva Flow/operazioni, ruoli/policy/permessi, assegnazioni ruolo-policy, preset, cartelle, dashboard/pannelli, traduzioni e impostazioni selezionate. Preset personali anonimizzati; niente account, credenziali, contenuti, binari, revisioni o valori geografici privati. Conservare separatamente un backup riservato di dati, utenti, file, storico e configurazione del servizio/proxy/Tailscale.

Dalla cartella `directus/`, con `DIRECTUS_URL` e `DIRECTUS_TOKEN` nell'ambiente:

```powershell
npm.cmd run capture
npm.cmd run plan
```

`capture` legge la configurazione tramite GET e l'ID di `/users/me` per anonimizzare i preset; blocca assegnazioni personali di policy e operazioni non riconosciute. Conservare i riferimenti di campo `user_created`/`user_updated` nei permessi. `plan` stampa offline l'impronta da confermare. I generatori TypeScript storici non rappresentano più il live; i relativi comandi remoti sono disabilitati.

Per ripristinare: stessa versione Directus, PostgreSQL/PostGIS, estensioni registrate in `instance.json` e nessuna collezione applicativa preesistente. Importare prima via API i file grafici referenziati dalle impostazioni, con gli stessi UUID e i binari del backup riservato.

```powershell
npm.cmd run restore
npm.cmd run restore -- --execute --confirm IMPRONTA
```

Il ripristino usa diff/apply nativo, rimappa ruoli/policy anche nei Flow e ripristina lo stato acquisito dopo averle collegate. I Flow del publisher restano inattivi secondo lo snapshot. I preset `capture_operator` vanno all'amministratore che ripristina; altri binding richiedono `DIRECTUS_PRESET_USERS` nell'ambiente (JSON binding → UUID). Ricreare separatamente utenti e assegnazioni ai ruoli; i contenuti non sono importati.

La procedura non aggiorna il live e non è idempotente: un errore può lasciare un ripristino parziale. Ripristino su seconda istanza non collaudato. Gli hash delle estensioni riguardano i compilati locali; le API verificano nome/versione/stato, senza confronto dei binari installati. Segreti e configurazione infrastrutturale restano fuori dal repository.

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

Le coordinate precise restano nel CMS: l'accesso Public agli articoli è negato. Il ruolo **Esportazione sito**, con policy **Esportazione sito - senza coordinate private**, legge soltanto il grafo editoriale autorizzato mediante whitelist e filtri relazionali. Sono esclusi `posizione_privata`, `posizione_mappa`, metadati storici e collezioni operative. La cache `posizione_mappa` è riservata perché può copiare le coordinate esatte. Usare un'utenza tecnica dedicata con questo solo ruolo, senza altre policy né credenziali amministrative. Account e token non sono esportati negli snapshot; backup amministrativi possono invece contenere coordinate e dati personali.

Esplorazioni è presente nell'area privata e usa un proprio Point riservato. Non esportare né i punti originali né le cache geografiche derivate. La ricerca geografica nativa resta indisponibile senza chiave Mapbox; nessun nuovo servizio geografico è configurato.

### Mappa privata collegata al Comune

L'interfaccia `commune-linked-map` 1.0.0 è installata e abilitata sul NAS, assegnata a `pf_articoli.posizione_privata` e `pf_esplorazioni.posizione_privata`, conservando note e opzioni. Il pacchetto in `directus/extensions/commune-linked-map/` contiene soli `package.json` e `dist/` da copiare sul NAS; i sorgenti sono in `directus/extensions/src/commune-linked-map/`.

Il componente riusa integralmente `interface-map`: all'apertura preferisce il marker salvato (zoom 16), altrimenti il centro comunale (zoom 12); cambiare Comune nel modulo ricentra subito la vista, anche prima del salvataggio, senza modificare il Point. Legge soltanto `id` e `posizione` dei comuni con l'API autenticata del CMS; non introduce ricerca separata, servizi o dipendenze aggiuntive. Errori di lettura non impediscono di usare la mappa nativa. L'integrazione della vista usa `defaultView.transformCameraUpdate` del MapLibre 6.9 incluso in Directus 12.7: verificarne la compatibilità quando si aggiorna Directus. Per compilare: `npm.cmd run build -- commune-linked-map` dalla radice delle estensioni. Permessi del Point, policy di esportazione e Flow geografici rimangono invariati.

### GitHub Publisher

La quarta estensione è un'operazione Flow con due compilati, `dist/app.js` e `dist/api.js`; i sorgenti sono in `directus/extensions/src/github-publisher/`. `extension.config.js` serve alla compilazione per mantenere Sharp esterno al bundle: conservarlo nel repository, senza copiarlo sul NAS. Le dipendenze runtime vanno installate nel container per la sua piattaforma; non trasferire `node_modules` da Windows. I dettagli sono in [pipeline-directus.md](pipeline-directus.md).

### Interfacce Searchable Dropdown

Monorepo in `directus/extensions/`: dipendenze, lockfile, TypeScript e compilazione sono centralizzati. I sorgenti sono in `src/searchable-m2o-dropdown/` e `src/searchable-m2m-dropdown/`. Le cartelle `searchable-m2o-dropdown/` e `searchable-m2m-dropdown/` contengono soltanto `package.json` e `dist/`, pronte da copiare sul NAS. I manifest puntano ai sorgenti con `../src/NOME-ESTENSIONE/index.ts`; conservare questa proprietà anche sul server, dove non serve copiare i sorgenti. La cartella `extension-sources` è eliminata. Codice, ID, opzioni e assegnazioni delle interfacce restano invariati.

Le due estensioni sono installate e abilitate sul NAS. Searchable M2O Dropdown è applicata a `pf_articoli.comune_id`; Searchable M2M Dropdown (`searchable-m2m-dropdown`) è utilizzata per autori, fotografi e tag degli articoli. La M2M apre il menu al clic senza digitare, mantiene aperta la selezione multipla ed esclude le voci già selezionate. Gli elementi rimossi spariscono subito dal modulo; la rimozione dell’associazione viene salvata insieme all’articolo. Non mostra «Nessun elemento». Usa componenti grafici nativi e permessi sulle tabelle ponte. Conservare il template `{{item.title}}` per le M2M e `{{title}}` per Comune, che resta obbligatorio.

Searchable M2M 1.0.4 è installata e abilitata. L'opzione `enableCreate`, disabilitata di default, mostra «+ Crea nuovo» accanto al campo quando abilitata. Richiede creazione nel catalogo e nella tabella ponte, oltre alla lettura. Il drawer nativo crea subito il record tramite API; l'associazione viene salvata con il contenuto principale. Annullare successivamente l'articolo non elimina il record già creato.

Le versioni installate M2O 1.0.1 e M2M 1.0.4 caricano tutte le opzioni consentite con paginazione. La ricerca locale normalizza maiuscole, accenti e spazi; l'etichetta esatta ha precedenza ed è selezionabile con Invio. Permessi e filtri restano applicati dal server; le M2M escludono gli elementi già selezionati. Conservare `enableSelect: true` come default del selettore interno M2M: un `false` esplicito o il blocco dei permessi restano rispettati. Il costo del caricamento cresce con il catalogo.

Dalla radice `directus/extensions/`: `npm.cmd ci --ignore-scripts`, `npm.cmd run check`, `npm.cmd run build`. Per compilare una sola estensione: `npm.cmd run build -- searchable-m2m-dropdown`. Per aggiungerne una, creare una sottocartella con manifest Directus e destinazione `dist`, e i sorgenti sotto `src/NOME-ESTENSIONE/`: workspaces e compilazione la rilevano automaticamente. Per installarla singolarmente sul NAS copiare la cartella dell'estensione con il suo `package.json` e `dist/`; non copiare la radice del monorepo, `node_modules` o `src`. Il collaudo UI resta separato dalla compilazione.

Non modificare gli output come sorgenti: `frontend/dist/`, `frontend/.astro/` e le dipendenze `node_modules/` sono ignorati da Git. Per verifiche temporanee usare directory con pulizia finale anche in caso di errore; non lasciare copie o build in `.local-preview/`.

Le operazioni mail presenti nel live mantengono configurazione e stato; i destinatari personali sono sostituiti negli snapshot da binding `$private`. Per ripristinarli impostare `DIRECTUS_CONFIG_PRIVATE` come JSON binding → valore originale, custodito nel backup riservato. La risoluzione avviene prima di qualsiasi modifica remota. L'acquisizione non esegue né modifica i Flow mail.

## Frontend Astro

Il repository usa Astro come unico generatore del sito. Template, configurazione, contenuti duplicati e output Hugo sono rimossi dal branch di lavoro; le versioni precedenti rimangono nella cronologia Git. Le sorgenti storiche dell'importatore in `directus/src/` sono conservate come strumenti CMS, senza comandi npm di importazione o generazione del sito. Gli snapshot live, non quei generatori storici, restano autorevoli per Directus.

- `frontend/src/`: layout, componenti, CSS e interazioni vanilla. Identità e comportamenti ripresi dal sito precedente, senza framework UI.
- `frontend/content/`: articoli `<slug>.md`, pagine Markdown, cataloghi, associazioni, manifest e storico URL generati dall'esportatore. Non modificare manualmente i contenuti editoriali in questa directory.
- `frontend/media/`: immagini con nomi originali normalizzati, in `articoli/<slug>/`, `gallerie/<slug>/`, `hero/`, `luoghi/<slug>/` e `video/`. Gli stemmi sono direttamente in `comuni/`, senza una sottocartella per comune. Niente originali ad alta risoluzione o varianti responsive committate.
- `frontend/public/`: logo, icone, font con licenze e mappe riutilizzabili. Il fallback fotografico tecnico è in `frontend/src/assets/`.
- `cartography/` e `tools/cartography/`: sorgenti geografiche pubbliche e manutenzione delle sole sagome/etichette. I pin leggono i centri dei 51 comuni esportati da Directus, senza un secondo catalogo editoriale.

Dalla cartella `frontend/`:

```powershell
$env:ASTRO_TELEMETRY_DISABLED='1'
npm.cmd ci --ignore-scripts
npm.cmd run dev
npm.cmd run check
npm.cmd run build
```

La build produce `dist/`, ignorato da Git. Node fissato in `.node-version`: 26.15.0 LTS; compatibilità minima dichiarata 26.13.0. TypeScript 6 è usato perché il controllo Astro corrente non accetta ancora TypeScript 7. Le dipendenze sono fissate nei lockfile; nessuna funzionalità sperimentale è abilitata.

Il lockfile ufficiale Astro contiene `get-tsconfig` beta, eccezione concordata, e anche runtime WASM transitivi `@emnapi/core`/`@emnapi/runtime` 2.0.0-beta.3, emersi nell'installazione. Non sono stati forzati override incompatibili. Questa ulteriore eccezione rimane da risolvere o accettare prima della produzione.

### Contenuti, routing e immagini

UUID per identità e relazioni, slug per gli URL. Restano `/articoli/<slug>/`, `/esplora/<comune>/<luogo>/<galleria>/`, informative e `/articoli/index.xml`. Le frazioni sono testo. La Home usa i tre articoli più recenti; filtri e popup mantengono fallback con link. La ricerca resta rinviata.

Le immagini Markdown devono riferirsi a `/assets/UUID-FILE` e appartenere al catalogo fotografico autorizzato. L'esportatore sostituisce questi riferimenti con percorsi locali; un'immagine irrisolta blocca l'export. Le associazioni fotografiche sono necessarie per il controllo dei riferimenti. La sintassi `{.article-sources}` e il richiamo ai crediti degli stemmi sono gestiti dal processore Markdown; altri shortcode non sono ammessi. Un solo H1 per pagina.

WebP statici fino a 2560 px già orientati correttamente: eliminazione dei metadati EXIF/XMP e descrittivi senza ricompressione, preservando il profilo tecnico dei colori. Altri formati o trasformazioni necessarie passano da Sharp. Astro genera miniature e varianti responsive in build; tutti gli asset ordinari rimangono locali anche nella lightbox. Le miniature video sono acquisite dall'esportatore, non durante la build o nel browser.

### Esportazione manuale

Installare le dipendenze dalla radice `directus/extensions/` con `npm.cmd ci --ignore-scripts`, usando il lockfile del workspace. Eseguire poi i comandi seguenti da `directus/extensions/github-publisher/`. Servono `DIRECTUS_URL` e `DIRECTUS_PUBLISHER_TOKEN`: usare un'utenza tecnica con il solo ruolo **Esportazione sito**. `FRONTEND_ROOT` è facoltativa; il default è `frontend/` nel repository.

```powershell
npm.cmd run export -- --dry-run
npm.cmd run export
npm.cmd test
```

L'export legge tramite API, valuta pubblicazione/programmazione/scadenza in Europe/Rome, prepara solo campi pubblici e controlla che la sorgente non cambi durante la lettura. Riusa asset invariati e produce risultati deterministici. Sostituisce soltanto `content/` e `media/`, con rollback locale in caso di errore. Non effettua commit, push o chiamate Cloudflare.

`npm.cmd run configure -- --apply` richiede invece `DIRECTUS_TOKEN` amministrativo: applica le whitelist al ruolo esportatore e normalizza gli URL immagine legacy senza creare Flow, servizi o estensioni. Non è un comando editoriale ordinario.

I permessi dell'esportatore escludono utenti, revisioni, coordinate private, dati operativi e percorsi di storage. Soltanto fotografie e file raggiungibili dal grafo autorizzato sono leggibili; i materiali effettivamente esportati vengono ulteriormente selezionati in base alla pubblicazione corrente. I nomi editoriali e i contatti intenzionalmente pubblici restano esportabili.

Il manifest conserva UUID → URL, hash, proprietario canonico e percorso delle immagini. Gli UUID restano nei metadati delle Content Collections, indipendenti dai nomi dei file. Un contenuto condiviso ha una sola copia fisica: priorità articoli, gallerie, comuni, hero, luoghi e video; a parità di categoria prevale l'UUID del proprietario, senza usarlo nel percorso. Collisioni nello stesso percorso ricevono suffissi `-2`, `-3`, assegnati secondo identità stabili. Le modifiche agli slug ricalcolano cartelle e riferimenti; la sostituzione dello snapshot elimina i percorsi obsoleti. Un cambio di slug genera un redirect; il riuso ambiguo di un vecchio URL blocca l'export. Ritiri e scadenze rimuovono i file correnti, senza cancellarli dalla cronologia Git. Le modifiche editoriali diventano pubbliche soltanto dopo export e successiva pubblicazione.

La Flow Operation **github-publisher 1.0.0 è installata e abilitata** nel container Directus esistente, senza servizi, container o porte aggiuntivi. I tre Flow nativi restano **inattivi**, con `dryRun: true`: automatico su tutte le 25 collezioni esportabili e sugli eventi File, manuale dalla collezione Articoli e riconciliazione completa giornaliera (`0 0 0 * * *`, fuso del server). Il filtro esclude aggiornamenti ai soli campi privati; eventi incompleti vengono riconciliati conservativamente. Nessun commit per un'esportazione pubblica invariata, anche se cambia soltanto il manifest tecnico. Gli aggiornamenti GitHub sono atomici e senza force-push. Variabili e limiti sono in [pipeline-directus.md](pipeline-directus.md). L'esecuzione nel container, Sharp e l'accesso GitHub restano da collaudare in simulazione prima dell'attivazione.

## Cloudflare Pages: configurazione manuale

Nessun intervento sulla piattaforma è eseguito dagli strumenti locali. Predisporre manualmente integrazione Git e ambiente separato da quello precedente, root `frontend`, output `dist` e Node coerente con `.node-version`. Con `SKIP_DEPENDENCY_INSTALL=1`, usare `npm ci --ignore-scripts && npm run check && npm run build` come comando di build.

`SITE_URL` è il canonico HTTPS, di default `https://polesinefantasma.it`; `SITE_MODE` è `preview` per default. Solo `SITE_MODE=production` abilita indicizzazione e sitemap sul dominio approvato. Le anteprime hanno noindex HTML e HTTP; la 404 resta noindex. Nessuna credenziale CMS è necessaria alla build e nessun dato è letto da Directus a runtime.

Header, robots e redirect vengono prodotti nell'output di build. Gli asset con hash hanno caching immutabile. Il controllo di build rifiuta output oltre 20.000 file o un singolo asset oltre 25 MiB, limiti da rivalutare secondo il piano Pages. I vecchi redirect delle sezioni e del feed sono preservati.

La destinazione della Flow Operation si configura con `GITHUB_PUBLISH_REPOSITORY` e `PUBLISH_BRANCH`, senza default implicito e rifiutando `main`/`master`. La pubblicazione resta disabilitata; installazione e ambiente sono descritti in [pipeline-directus.md](pipeline-directus.md).

## Cartografia e attribuzioni

Le sagome di Polesine/Cavarzere e i 15 centri etichettati sono preservati. La proiezione dei pin usa i centri comunali Directus e gli stessi parametri EPSG:32632 delle sagome; nessun punto privato entra nel frontend. Le etichette statiche sono elementi grafici, non il catalogo dei contenuti.

Per rigenerare le sole risorse grafiche, `python tools/cartography/genera-mappa.py` richiede pyproj e Shapely; `--solo-centri` richiede soltanto pyproj. Non serve Python per build o pubblicazione. Questo strumento di manutenzione non è stato eseguito durante la migrazione.

Conservare attribuzioni e licenze: confini ISTAT/OnData CC BY 4.0, coordinate dei centri GeoNames/OSM e relativi obblighi, idrografia ARPAV con condizioni di riuso da chiarire. Provenienza della grafica originaria e autorizzazioni di alcune fotografie restano da documentare: gli snapshot non attestano i diritti. Gli stemmi e i loro crediti vengono da Directus; mantenere licenze dei font e `COPYRIGHT.md`. Fotografie, loghi e testi non acquisiscono la licenza MIT del codice.

## Ripristino e attività manuali

[Disaster recovery](disaster-recovery.md) distingue sito da Git, recupero completo CMS e configurazione vuota. Nessun sistema di backup è installato. Duplicati sarà configurato manualmente, escludendo tutte le fotografie da Google Drive, compresi i binari presenti nella storia Git.

Restano manuali: predisposizione o verifica dell'utenza/token tecnico e delle variabili del publisher, simulazione nel container, futura attivazione esplicita dei Flow, configurazione Cloudflare e dominio, collaudo visivo/funzionale, revisione delle demo prima del lancio, protezione fotografica separata e prove di recupero. Restano sospesi originali/Tunnel, Wiki, miglioramenti delle estensioni, protezioni avanzate e obbligo 2FA. Nessuna notifica editoriale di errore è stata aggiunta.
