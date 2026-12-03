# CMS Directus — prima versione

Strumenti TypeScript strict separati dal sito Hugo. Nessuna estensione Directus, nessuna migrazione Astro e nessun collegamento fra CMS e sito pubblico. Gli script sono predisposti per il servizio `http://10.10.0.20:8055`, ma la preparazione e il comando `plan` non lo contattano.

## Ambiente

Node >= 22.18, npm e Git. Dipendenze runtime: SDK ufficiale `@directus/sdk` e `smol-toml` per leggere correttamente il TOML. TypeScript e tipi Node servono soltanto al controllo statico. Tutti i pacchetti sono confinati in questa cartella; installazione riproducibile con lockfile:

```powershell
Set-Location C:\Users\Phil\Desktop\polesinefantasma-website\directus
npm.cmd ci --ignore-scripts
npm.cmd run check
npm.cmd test
npm.cmd run plan
```

Check, test e piano non richiedono token e non accedono alla rete. Lo script legge il branch di lavoro e, con `git show`, `feat/sveltia-cms`: non effettua checkout. Il riferimento locale Sveltia deve essere disponibile. Il modello richiede PostgreSQL, ma non apre connessioni SQL né configura il database. Le operazioni Run Script sono scritte come funzioni TypeScript strict e convertite in JavaScript per il sandbox nativo di Directus; non richiedono moduli o estensioni server. Node può segnalare come sperimentale l’API di rimozione dei tipi utilizzata per questa conversione.

## Menu e modello

| Voce | Collezioni |
| --- | --- |
| Articoli | `pf_articoli` |
| Archivio Polesine → Catalogo territoriale | `pf_comuni`, frazioni modificabili nel campo annidato `frazioni` |
| Archivio Polesine → Luoghi documentati | `pf_luoghi`, materiali modificabili nei campi annidati |
| Cataloghi | `pf_fotografie`, `pf_fotografi`, `pf_autori`, `pf_tag` |
| Gestione sito | `pf_home` e `pf_impostazioni` singleton; `pf_hero`, `pf_pagine` |

`pf_frazioni`, `pf_geografia`, `pf_gallerie`, `pf_video`, `pf_fonti` e le tabelle ponte sono nascoste dal menu, non dai selettori relazionali. Non esiste una collezione editoriale per altre località. `pf_geografia` conserva il repertorio tecnico con nomi qualificati, coordinate, alias e provenienza originali.

Comuni → frazioni e comuni → luoghi sono relazioni 1:N; la frazione del luogo è facoltativa e filtrata dal comune con il template nativo `{{comune_id}}`. Cambiando comune occorre svuotare la vecchia frazione: il filtro dell’interfaccia non è un vincolo SQL trasversale. Il repertorio geografico degli articoli è separato dall’appartenenza archivistica del luogo.

Luoghi ↔ articoli è N:N con identificativi originali delle associazioni e relativo `published`. Gallerie, video e fonti appartengono a un luogo. Non è obbligatorio associarvi un articolo. Le regole di visibilità del sito (territorio/luogo pubblicato e almeno un materiale valido) restano requisiti della futura integrazione, non automazioni che cancellano record nel CMS.

Articoli ↔ autori/fotografi/tag sono N:N con creazione e selezione native. L’ordine delle sezioni è Informazioni generali, Hero e anteprima, Crediti e catalogazione, Programmazione, Contenuto articolo. I campi di posizione Hero desktop/mobile non sono esposti: restano eventualmente nei metadati originali nascosti. Anno e mese scatto sono separati; la data originale completa resta in `legacy`. I nuovi contenuti sono bozze; pubblicazione programmata e scadenza conservano data e ora in due campi distinti.

Il Markdown è preservato letteralmente, inclusi shortcode, attributi Hugo e H1 nel corpo. Il valore predefinito proviene dall’archetipo Sveltia con il titolo dinamico sostituito da “Titolo articolo”. L’anteprima nativa non esegue Hugo: shortcode e attributi non devono essere riscritti per adattarli all’anteprima.

## Fotografie e caricamenti multipli

Il catalogo `pf_fotografie` contiene un riferimento a `directus_files`; articoli, Hero, copertine e gallerie riutilizzano quel record e il medesimo file. I file locali importati sono deduplicati per SHA-256, compresi quelli usati sia come hero sia in galleria. Gli stemmi sono file separati dal catalogo fotografico. I metadati generali alt/didascalia/crediti sono distinti dai corrispondenti valori contestuali nella tabella ponte della galleria. Il campo `sort` governa l’ordinamento manuale nativo; rimuovere un’associazione non elimina il file.

Le foto possono essere associate a più luoghi, comuni, frazioni, fotografi e tag. Nell’importazione i riferimenti territoriali vengono ricavati dai luoghi degli articoli e delle gallerie; non si attribuiscono arbitrariamente a ogni foto tutti i fotografi elencati nell’articolo. Le relazioni consentono filtri nativi per territorio, luogo, fotografo, data e tag. `comune_id`, `frazione_id` e `luogo_id` sono riferimenti principali facoltativi; le relazioni multiple gestiscono il riuso. Per nuovi caricamenti impostare territorio e riferimenti dopo il caricamento, anche con modifica multipla; l’ereditarietà dai luoghi è una regola di lettura quando i riferimenti principali sono vuoti, non una sincronizzazione automatica fra campi.

Il lavoro editoriale ordinario è interamente grafico, dopo la configurazione iniziale:

1. Aprire **File → Fotografie Polesine Fantasma** e trascinare/selezionare 40–100 fotografie insieme.
2. Il Flow **Catalogare automaticamente gli upload fotografici** crea i record in **Cataloghi → Fotografie**, uno per file. Attendere la conclusione delle automazioni e aggiornare l’elenco, se già aperto.
3. Selezionare più fotografie nel catalogo e usare la modifica multipla nativa per compilare i metadati comuni, territorio, luogo, fotografo, data e tag. I dati specifici possono essere completati singolarmente.
4. Aprire un luogo e la sua galleria, usare **Fotografie ordinate → Seleziona esistenti**, selezionare le fotografie e ordinarle manualmente. Rimuovere una voce dalla galleria elimina soltanto l’associazione.

Se i file sono caricati altrove, spostarli con la selezione multipla nella cartella fotografica: anche gli aggiornamenti dei file attivano il Flow. Per riprendere una catalogazione interrotta, selezionare i file nella libreria e avviare il Flow manuale **Catalogare fotografie selezionate**. Non occorre il terminale. Le azioni e i campi disponibili dipendono dalle policy del redattore: concedere lettura della cartella/File e creazione/modifica del catalogo, dei metadati e delle associazioni alle gallerie.

La cartella è una classificazione editoriale esplicita, non un riconoscimento del soggetto dell’immagine. Il Flow ammette soltanto JPEG, PNG, WebP, AVIF e TIFF nella cartella dedicata (non nelle eventuali sottocartelle); esclude SVG, PDF, font, video e file collocati altrove. Stemmi, loghi e materiali tecnici devono restare fuori da questa cartella, anche quando sono PNG/WebP. Non impostare questa cartella come destinazione degli stemmi. Non vengono modificati default globali o file preesistenti. L’importatore usa la cartella separata **Importazione storica Polesine Fantasma**, evitando di attivare il Flow mentre importa stemmi e record fotografici originali.

L’ID del nuovo record fotografico deriva dall’ID del file, il campo `file` ha un vincolo SQL univoco e il Flow legge i riferimenti già presenti. Un evento ripetuto non crea un secondo record. In caso di concorrenza, il ramo di recupero verifica i riferimenti creati dall’altra esecuzione; se la catalogazione è incompleta segnala il recupero dal Flow manuale. Un nuovo caricamento dello stesso binario con un diverso ID Directus è invece un file distinto: la deduplicazione binaria SHA-256 resta propria dell’importazione iniziale. Per riusare fotografie già presenti selezionarle dal catalogo, senza ricaricarle.

Gli upload non convertono o ridimensionano gli originali; dimensioni e tempi effettivi dipendono da Directus, storage e proxy. Il Flow usa soltanto lettura dati, script, condizione, creazione dati e trasformazione native. Nessuna estensione o servizio esterno. Le automazioni fotografiche sono asincrone: 100 upload reali e le autorizzazioni vanno collaudati sull’istanza prima dell’uso editoriale.

Nel Markdown si può riutilizzare un file esistente tramite il selettore nativo delle immagini o il suo URL `/assets/ID`, senza duplicarlo. Associare anche il record in “Fotografie nel contenuto”: i riferimenti testuali Markdown non sono chiavi esterne. L’importazione prepara queste associazioni per le immagini già presenti. Non incorporare token negli URL delle immagini. I percorsi originali Hugo restano nel testo e nei metadati, da risolvere nel futuro frontend.

Tutte le relazioni reali usano `ON DELETE RESTRICT`: foto utilizzate da schede, gallerie o Hero non si eliminano accidentalmente; il file è protetto finché esiste il record Fotografia. La protezione non copre URL scritti a mano senza associazione né operazioni amministrative dirette sullo storage. Prima dell’uso editoriale definire policy native che neghino la cancellazione di file e foto ai redattori; questi script non alterano ruoli o policy già presenti.

## Sorgenti e conservazione

L’importazione usa i contenuti correnti del branch di lavoro come fonte dei dati; dal branch Sveltia recupera configurazione editoriale, cataloghi di persone/tag, Home e archetipo. Non importa automaticamente modifiche divergenti agli articoli o al catalogo territoriale di Sveltia. Il piano esportabile include la configurazione originale Sveltia per revisione.

| Dato | Conservazione |
| --- | --- |
| Comuni e frazioni | ID, stati, denominazioni, codici ISTAT, fonti amministrative, stemmi e attribuzioni separate |
| Luoghi | ID, stato, descrizione, copertina, preferenza hero e territorio originale |
| Articoli | ID derivato dal percorso originale, Markdown, stati, crediti, date, tag; front matter integrale in `legacy` |
| Associazioni articolo | ID originale e stato della singola associazione |
| Gallerie | ID, titolo, descrizione, stato, sequenza e metadati contestuali |
| Video/fonti | ID, titoli, descrizioni, stati e URL |
| Geografia | 525 località; dati originali e provenienza, senza geocodifica online |
| Hero | Sette riferimenti fotografici, didascalie e stato |
| Home | Titoli e paragrafi da Sveltia; contatti nelle impostazioni globali |
| Pagine statiche | Titolo, layout e Markdown, compreso lo shortcode dei Crediti |

I sei articoli demo e il test CMS sono marcati `demo`, pur preservandone lo stato pubblicato. I relativi luoghi/materiali e le prove riconoscibili sono marcati; gli identificativi non vengono rinominati. Le fotografie condivise non vengono considerate eliminabili solo perché usate in una demo. Nessuna cancellazione automatica delle demo è prevista.

I cataloghi di autori/fotografi/tag conservano nome salvato e nome visualizzato. Gli ID tecnici sono deterministici per l’importazione e generati nativamente per le nuove voci.

## Identificativi e indirizzi

In precedenza l’ID richiedeva compilazione manuale in articoli, comuni, frazioni, luoghi, pagine statiche e repertorio geografico. Ora **tutte le nuove voci ricevono un ID tecnico UUID**, nascosto e non modificabile nel modulo. I valori importati restano identici, anche quando non sono UUID: la colonna rimane testuale e la generazione nativa interviene sui valori mancanti.

Gli indirizzi sono separati dagli ID tecnici. Articoli, comuni, frazioni, luoghi, gallerie e pagine statiche hanno il campo **Slug / indirizzo personalizzato**:

- Alla creazione si può lasciarlo vuoto: il Flow bloccante lo ricava dal titolo, normalizzando accenti, spazi e punteggiatura; viene assegnato al salvataggio.
- Si può personalizzarlo nel modulo senza intervenire sul terminale. Se il valore normalizzato è già occupato, il salvataggio viene rifiutato con un messaggio; scegliere un altro indirizzo.
- Per gli slug automatici già occupati vengono provati suffissi `-2`, `-3`, ecc. La colonna univoca è l’ultima protezione contro collisioni simultanee: se due salvataggi competono sullo stesso slug, uno può essere rifiutato dal database; ripeterlo ricalcola il suffisso, senza sovrascrivere l’altro contenuto.
- Modificare il titolo non rigenera lo slug. Per modificarlo occorre intervenire esplicitamente sul campo, un contenuto alla volta. Non è consentito svuotare uno slug già assegnato.
- L’importazione imposta `slug` all’ID pubblico originale senza normalizzarlo o rinominarlo: ad esempio `test_pages_cms` mantiene gli underscore. ID delle associazioni, relazioni e percorsi originali sono conservati.

Il vincolo SQL univoco è per collezione; i Flow controllano anche gli slug dell’altra collezione per comuni e frazioni, che condividono il livello territoriale degli URL attuali. Salvataggi esattamente simultanei nelle due tabelle non condividono un indice SQL: questo raro caso richiede revisione prima di pubblicare. Il futuro frontend dovrà usare gli slug per i segmenti pubblici e gli ID per le relazioni, mantenendo la struttura dei percorsi originali; per gli importati coincidono. Cambiare uno slug già pubblicato richiederà un redirect nella futura integrazione: questi script non modificano URL o redirect Hugo.

## Piano, configurazione e importazione

Tutti i comandi tranne `snapshot` sono locali per impostazione predefinita. Il riepilogo contiene l’impronta SHA-256 del modello, dei dati, dei 14 Flow e delle cartelle gestite. `--output` esporta il piano completo, incluse le operazioni native dei Flow, e rifiuta file già esistenti; usare `exports/`, ignorata da Git. Nessun Flow viene installato eseguendo soltanto il piano.

```powershell
npm.cmd run plan -- --output exports/piano.json
```

Per le operazioni remote, solo quando autorizzate all’esecuzione, impostare `DIRECTUS_URL` e `DIRECTUS_TOKEN` nell’ambiente del processo. Per un inserimento locale del token senza eco né cronologia PowerShell:

```powershell
$env:DIRECTUS_URL = 'http://10.10.0.20:8055'
$tokenLocale = Read-Host 'Token amministrativo Directus' -AsSecureString
$env:DIRECTUS_TOKEN = [System.Net.NetworkCredential]::new('', $tokenLocale).Password
try {
  npm.cmd run configure -- --execute --confirm IMPRONTA
  if ($LASTEXITCODE -ne 0) { throw 'Configurazione interrotta' }
  npm.cmd run import -- --execute --confirm IMPRONTA
  if ($LASTEXITCODE -ne 0) { throw 'Importazione interrotta' }
  npm.cmd run snapshot -- --execute --output exports/schema-final.json
} finally {
  Remove-Item Env:DIRECTUS_TOKEN -ErrorAction SilentlyContinue
  $tokenLocale.Dispose()
}
```

Sostituire IMPRONTA con quella del piano corrente. Non passare il token sulla riga di comando, non salvarlo in file e non attivare log HTTP dettagliati. Le richieste non seguono redirect e gli errori remoti vengono sintetizzati senza header o payload. La conferma è un blocco degli script, non una richiesta di autorizzazione ulteriore da parte dell’agente.

`configure` crea collezioni, campi, relazioni, cartelle e Flow mancanti. I Flow vengono creati inattivi e attivati solo dopo il completamento delle operazioni. L’unica `PATCH` di configurazione completa l’operazione iniziale e attiva un Flow gestito, verificato e creato inattivo: non aggiorna contenuti o Flow estranei. Un Flow disattivato manualmente non viene riattivato automaticamente. Su elementi preesistenti differenti si ferma; non cancella dati. La configurazione precedente non è stata applicata al CMS: questi strumenti preparano la prima installazione, non una migrazione automatica di uno schema già usato. `import` rileva conflitti prima degli upload, salta i record identici e crea quelli mancanti. La prima importazione va eseguita prima delle modifiche editoriali.

Non è una transazione unica: un errore può lasciare parte dello schema o alcuni file/record già creati. Ripetere lo stesso comando riprende la creazione degli elementi mancanti; le divergenze richiedono revisione manuale. Un ID file già esistente viene riutilizzato solo se porta l’impronta dell’importatore. File caricati in precedenza con altri ID non sono deduplicati automaticamente contro lo storage: non vengono adottati silenziosamente.

`snapshot` usa l’endpoint ufficiale dello schema e scrive un nuovo JSON, senza applicarlo. Include lo schema dell’istanza, anche eventuali collezioni estranee a questo progetto: rivederlo prima di condividerlo. Non è un backup di contenuti, file, utenti, Flow o policy. La specifica riproducibile dei Flow è inclusa nel piano; per conservarne modifiche effettuate dal CMS usare anche l’esportazione nativa dei Flow. Lo snapshot finale autentico potrà esistere soltanto dopo l’esecuzione sul CMS; non viene simulato da un file locale.

I Flow sono 2 per fotografie (automatico e recupero manuale) e 12 per gli slug (creazione e aggiornamento di 6 collezioni). Le operazioni leggono/scrivono solo collezioni fisse del progetto e File. Usano accountability di sistema per poter rilevare duplicati e collisioni anche nei record non visibili al redattore; l’amministrazione dei Flow resta riservata agli amministratori. La registrazione è limitata all’attività, senza salvare il payload completo dei Flow.

## Controlli locali

`npm.cmd run check` verifica TypeScript strict. `npm.cmd test` esegue controlli senza connessione al CMS: conservazione degli ID e del Markdown importati, generazione e stabilità degli slug, collisioni, preparazione di 100 record fotografici, eventi ripetuti, ramo di recupero della concorrenza e integrità del grafo Flow. Gli script generati vengono eseguiti in un sandbox locale senza moduli. Questi controlli non simulano PostgreSQL o la UI Directus e non sostituiscono il collaudo remoto degli eventi, delle transazioni e degli upload reali.

## Limiti della prima versione

- Nessuna verifica remota della versione Directus installata, della UI, delle policy o dei limiti dello storage: collaudo necessario prima dell’uso ordinario.
- I gruppi e i selettori usano interfacce native; le etichette dei campi sono italiane. Per avere anche i pulsanti del sistema in italiano selezionare la lingua italiana nel profilo Directus.
- Pubblicazione programmata/scadenza memorizzano dati: non cambiano autonomamente il sito Hugo e non avviano build. La futura integrazione dovrà applicare le stesse regole temporali di Hugo.
- I campi relazionali proteggono riferimenti reali; il filtro comune/frazione e l’ereditarietà territoriale non sostituiscono validazioni trasversali o policy. Le automazioni predisposte sono esclusivamente i Flow nativi descritti sopra.
- Gli articoli con immagini esterne o bundle non presenti nei dati correnti richiedono una mappatura esplicita: l’importatore si ferma su file mancanti senza inventare percorsi o scaricare risorse esterne.
- La gestione editoriale conserva `demo` separato dallo stato e non considera i dati di prova pronti per la pubblicazione definitiva.

## Riferimenti ufficiali

- [SDK TypeScript](https://directus.com/docs/guides/connect/sdk)
- [Collezioni](https://directus.com/docs/api/collections), [campi](https://directus.com/docs/api/fields), [relazioni](https://directus.com/docs/api/relations)
- [File](https://directus.com/docs/api/files), [snapshot dello schema](https://directus.com/docs/api/schema)
- [Interfacce native](https://directus.com/docs/guides/data-model/interfaces)
- [Trigger dei Flow](https://directus.com/docs/guides/automate/triggers), [API Flow](https://directus.com/docs/api/flows) e [operazioni](https://directus.com/docs/api/operations)

Il modello locale è una specifica di creazione via API, non uno snapshot server da applicare con `/schema/apply`.
