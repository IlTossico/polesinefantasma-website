# Disaster recovery

Procedura e requisiti; nessun sistema di backup è installato o configurato da questo progetto. Duplicati/Google Drive saranno predisposti manualmente. **Tutte le fotografie sono escluse dal backup Google Drive**, sia originali sia copie editoriali.

## Cosa conservare

| Fonte | Recupero possibile |
| --- | --- |
| Repository GitHub o sua copia completa | Codice Astro, snapshot pubblici, immagini editoriali versionate, storico URL, configurazione Directus, sorgenti e compilati delle estensioni |
| Dump riservato PostgreSQL | Contenuti completi, bozze, utenti, ruoli, revisioni, coordinate private e metadati dei file |
| Copia separata dei volumi e dell'archivio fotografico | Binari originali, fotografie e permessi dei file; il database non contiene questi binari |
| Archivio riservato delle configurazioni | Versioni/digest delle immagini container esistenti, volumi, reti, ambiente, credenziali, chiavi Directus, SMTP, GitHub e futuro Tunnel |
| Configurazione Cloudflare documentata | Repository/branch collegati, root `frontend`, comando di build, versione Node, variabili, DNS e domini |

Le immagini editoriali Git non sostituiscono gli originali. Se GitHub e le copie locali vengono persi insieme, il backup Drive previsto non recupera le fotografie: occorre una protezione fotografica separata, da scegliere e configurare manualmente.

Un mirror Git contiene le fotografie anche nella cronologia. **Non inviare un mirror completo a Google Drive.** Per il backup Drive del codice usare un archivio di lavoro che escluda `frontend/media/`, `frontend/src/assets/`, upload e ogni altro percorso fotografico; escludere anche `.git/`, che conserva i binari storici. Questo archivio non sostituisce un backup Git completo. Escludere dipendenze, cache e build.

I segreti devono essere cifrati; la passphrase e le istruzioni di accesso vanno custodite anche fuori dal NAS e dal backup cifrato. Definire capacità, conservazione e obiettivi RPO/RTO prima dell'attivazione. Nessuna promessa di recupero completo è valida senza una prova reale.

## Ripristinare il solo sito

1. Recuperare un commit completo con `frontend/content/` e `frontend/media/` corrispondenti.
2. Predisporre la versione Node fissata e installare con `npm ci --ignore-scripts` nella cartella `frontend`.
3. Eseguire `npm run check` e `npm run build`, inizialmente con `SITE_MODE=preview`.
4. Verificare pagine, immagini e redirect. Nessuna credenziale Directus è necessaria.
5. Configurare manualmente Cloudflare Pages e ripristinare il dominio solo dopo la verifica. Nessun deployment è eseguito dagli strumenti locali.

## Ripristinare l'intero CMS

1. Sospendere scritture e automazioni; recuperare database e file appartenenti allo stesso punto di ripristino.
2. Predisporre inizialmente le stesse versioni Directus e PostgreSQL/PostGIS documentate negli snapshot. Non combinare il recupero con un aggiornamento di versione.
3. Ripristinare ruoli PostgreSQL necessari e dump con gli strumenti ufficiali; non modificare manualmente tabelle, schema o policy applicative.
4. Ripristinare upload e fotografie con gli stessi percorsi/UUID e permessi di lettura/scrittura richiesti dal servizio.
5. Ripristinare ambiente, chiavi e le estensioni esistenti. Avviare Directus in rete privata, con eventuali automazioni di pubblicazione disabilitate.
6. Verificare autenticazione, separazione dei ruoli, relazioni, file e dati privati tramite API native.
7. Eseguire un export locale con la sola utenza esportatrice; confrontare snapshot e URL prima di un'eventuale pubblicazione manuale.

Un dump completo ripristina già la configurazione: **non eseguire anche `config.mjs restore` sul database recuperato**. Un dump coerente si ottiene con gli strumenti PostgreSQL, non copiando a caldo il volume dati come unica strategia. Coordinare dump e file con una pausa delle scritture o snapshot coerenti del filesystem.

## Ricreare una configurazione vuota

`directus/config.mjs restore` è un percorso distinto, per un'istanza senza collezioni applicative. Richiede versione compatibile, PostGIS, estensioni registrate e file grafici referenziati già ripristinati con gli stessi UUID. Usare prima `plan`, poi confermare l'impronta come descritto in `risorse.md`. Predisporre anche `DIRECTUS_PRESET_USERS` per binding personali diversi da `capture_operator` e `DIRECTUS_CONFIG_PRIVATE` per i destinatari mail anonimizzati.

Questa procedura non importa contenuti, account, binari, revisioni o coordinate. Gli hash delle estensioni verificano i compilati locali, non confrontano byte per byte il codice installato sul NAS.

## Prova e rollback

Provare il recupero in un ambiente isolato prima della produzione e dopo cambiamenti infrastrutturali significativi. Annotare soltanto esito, versione e problemi utili, senza credenziali o contenuti privati. Il ripristino completo su una seconda istanza non è stato eseguito durante questa migrazione.

Per un rollback Cloudflare usare un deployment di produzione ancora conservato oppure ricostruire il commit scelto. Le preview non sono target di rollback. Il rollback del sito non ripristina Directus; il ritiro di una pagina non cancella la cronologia Git o le copie già distribuite.

Riferimenti: [backup PostgreSQL 17](https://www.postgresql.org/docs/17/backup-dump.html), [recupero Duplicati](https://docs.duplicati.com/getting-started/restoring-files), [rollback Pages](https://developers.cloudflare.com/pages/configuration/rollbacks/).
