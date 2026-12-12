# GitHub Publisher

Flow Operation 1.0.0 nel container Directus esistente. Nessun servizio, porta o processo residente aggiuntivo. Codice e test sono trasferiti in `directus/extensions/src/github-publisher/`; `automation/` è rimossa. Frontend e altre tre estensioni rimangono invariati.

## Stato e installazione manuale

Il pacchetto compilato è in `directus/extensions/github-publisher/dist/`. Directus rileva l'operazione 1.0.0 installata e abilitata. Tre Flow sono configurati tramite API, tutti inattivi e con `dryRun: true`. Lo snapshot include l'estensione tra quelle installate; l'esecuzione nel container e l'accesso a GitHub restano da verificare.

1. Copiare esclusivamente manifest e dist di github-publisher nel volume estensioni esistente.
2. Installare nel pacchetto le dipendenze runtime dichiarate con `npm install --omit=dev --ignore-scripts`. Sharp richiede il binario della piattaforma del container: non copiare node_modules Windows.
3. Configurare l'ambiente e riavviare Directus per caricare l'operazione; poi riacquisire lo snapshot. Non esporre pubblicamente il CMS.

| Variabile | Uso |
| --- | --- |
| DIRECTUS_PUBLISH_URL | URL interno CMS, default http://127.0.0.1:8055 |
| DIRECTUS_PUBLISHER_TOKEN | Utenza tecnica con il solo ruolo Esportazione sito |
| GITHUB_PUBLISH_REPOSITORY | proprietario/repository |
| PUBLISH_BRANCH | Obbligatorio; main/master e riferimenti non validi rifiutati |
| GITHUB_PUBLISH_TOKEN | PAT dedicato al repository, Contents:read/write; proteggere i branch sensibili |
| GITHUB_PUBLISH_ENABLED | Solo true permette scritture, insieme a dryRun:false nel Flow |

I segreti restano fuori dal repository, dalle opzioni e dai log. L'operazione server legge l'ambiente, senza richiedere FLOWS_ENV_ALLOW_LIST. Non legge il database direttamente: riusa il client API con token limitato.

## Flow

- Automatico asincrono: tutte le collezioni esportabili, comprese Hero, Home/Impostazioni, pagine, comuni, luoghi, fotografie, gallerie, video, fonti, autori, fotografi, tag, associazioni e File. Il filtro dei campi scarta modifiche esclusivamente private; upload, cancellazioni e notifiche incomplete vengono riconciliati conservativamente.
- Manuale amministrativo dalla collezione Articoli: esporta tutto il sito, non soltanto la selezione.
- Riconciliazione completa giornaliera, cron `0 0 0 * * *` nel fuso del server. Programmazioni/scadenze senza eventi possono slittare fino alla riconciliazione e alla build successiva.

`node src/github-publisher/flows.mjs --apply`, dalla cartella directus/extensions, aggiorna via API lasciando i Flow inattivi. Prima del futuro avvio verificare il solo Flow manuale in simulazione. Nessuna pubblicazione è stata attivata o eseguita.

## Consistenza

Una sola esecuzione per volta nel singolo processo Directus; nessun coordinamento fra repliche/processi multipli. Snapshot remoto e cache sono temporanei, rimossi in finally. Whitelist, grafo pubblico, nomi per slug, cartelle semantiche, stemmi direttamente in comuni, deduplicazione e pulizia WebP sono quelli dell'esportatore esistente.

API GitHub: HEAD -> blob -> albero basato sull'albero precedente -> commit -> aggiornamento riferimento senza force-push. Se HEAD cambia, l'intera esportazione viene ricalcolata, fino a tre tentativi. Il branch cambia soltanto al passo finale; possono restare oggetti Git non referenziati dopo collisioni. Si scrivono esclusivamente i percorsi generati in frontend/content e frontend/media, senza eseguire o modificare codice frontend.

Nessun commit per proiezioni pubbliche invariate, anche se cambia soltanto il manifest tecnico/cache. Ritiri rimuovono i file obsoleti; rinomine aggiornano riferimenti e redirect. Un albero GitHub troncato interrompe il lavoro senza aggiornare il branch.

## Verifiche e limiti

Il workspace SDK segnala un peer Sharp opzionale 0.35.5 rispetto al runtime dichiarato 0.35.6. La compilazione ignora commenti di ottimizzazione Zod non interpretabili. Verificare Sharp e l'esportazione nel container in simulazione prima dell'attivazione; nessuna pubblicazione GitHub è stata eseguita.

Gli errori sono restituiti e registrati genericamente, senza contenuti privati. Ripetere manualmente o attendere la riconciliazione; nessuna notifica editoriale aggiunta. Occorrono connessioni in uscita a GitHub e, per miniature video non in cache, a YouTube. Non servono connessioni in ingresso al CMS.

La CLI locale rimane nel nuovo pacchetto (npm run export), con DIRECTUS_URL e DIRECTUS_PUBLISHER_TOKEN, senza commit o push. Il ripristino degli snapshot richiede l'estensione installata prima della creazione dei Flow.
