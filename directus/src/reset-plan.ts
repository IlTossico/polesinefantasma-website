import type { Model, Row } from './types.ts';
import { object, list, string } from './types.ts';
import { digest } from './operations.ts';

/** Solo piano offline: non dispone di client API né di metodi di cancellazione. */
export function prepareReset(input: unknown, model: Model): Row {
  const inventory=object(input), collections=list(inventory.collections), fields=list(inventory.fields), relations=list(inventory.relations);
  if (!Array.isArray(inventory.collections) || !Array.isArray(inventory.fields) || !Array.isArray(inventory.relations))
    throw new Error('Inventario incompleto: servono collezioni, campi e relazioni dell’intera istanza.');
  const evidence=object(inventory.evidence);
  if (evidence.fullInstance !== true || evidence.sqlDependenciesChecked !== true || evidence.appDependenciesChecked !== true ||
      !string(evidence.reviewedBy) || !string(evidence.checkedAt) || !Array.isArray(evidence.externalDependencies))
    throw new Error('Manca la verifica esplicita di dipendenze SQL e applicative esterne.');
  if (evidence.externalDependencies.length) throw new Error('Dipendenze esterne presenti: ripristino bloccato.');
  const checkedAt=Date.parse(string(evidence.checkedAt));
  if (!Number.isFinite(checkedAt) || Date.now()-checkedAt > 86400000 || checkedAt > Date.now()+60000)
    throw new Error('Inventario scaduto o data non valida: acquisire una nuova verifica.');
  const allowed=new Map(model.collections.map(c => [c.collection,c]));
  const targets=collections.filter(c => allowed.has(string(c.collection)));
  const names=new Set(targets.map(c => string(c.collection)));
  if (new Set(collections.map(c => c.collection)).size !== collections.length) throw new Error('Collezioni duplicate nell’inventario.');
  for (const c of collections) if (!names.has(string(c.collection)) && names.has(string(object(c.meta).group)))
    throw new Error('Collezione esterna annidata in un gruppo PF: ripristino bloccato.');
  const counts=object(inventory.rowCounts);
  for (const c of targets) {
    const name=string(c.collection), expected=allowed.get(name)!;
    if (digest(object(c.meta).translations) !== digest(expected.meta.translations) ||
        (object(c.meta).group ?? null) !== expected.meta.group || object(c.meta).hidden !== expected.meta.hidden ||
        object(c.meta).singleton !== expected.meta.singleton) throw new Error(`Proprietà della collezione non riconosciuta: ${name}`);
    const ownFields=fields.filter(f => f.collection === name);
    if (expected.schema !== null) {
      if (counts[name] !== 0) throw new Error(`Tabella non vuota o conteggio mancante: ${name}`);
      if (ownFields.length !== 1 || ownFields[0]!.field !== 'id') throw new Error(`Tabella non limitata al solo ID: ${name}`);
      const schema=object(ownFields[0]!.schema);
      if (schema.is_primary_key !== true || schema.is_nullable !== false || !['uuid','character varying','varchar'].includes(string(schema.data_type)))
        throw new Error(`Struttura SQL ID inattesa: ${name}`);
    } else if (c.schema !== null || ownFields.length) throw new Error(`Gruppo editoriale inatteso: ${name}`);
  }
  // Stato incompleto concordato: con qualunque relazione già presente si impone revisione, anche interna.
  for (const r of relations) if (names.has(string(r.collection)) || names.has(string(r.related_collection)))
    throw new Error('Relazioni entranti/uscenti presenti: revisione manuale necessaria.');
  if (!targets.length) throw new Error('Nessuna collezione del modello presente nell’inventario.');
  const tables=targets.filter(c => allowed.get(string(c.collection))!.schema !== null).map(c => string(c.collection)).sort();
  const groups=targets.filter(c => allowed.get(string(c.collection))!.schema === null).map(c => string(c.collection)).reverse();
  return {version:1,mode:'solo-proposta',inventoryHash:digest(inventory),
    reviewedBy:evidence.reviewedBy!,checkedAt:evidence.checkedAt!,
    deleteOrder:[...tables,...groups],
    preservedCollections:collections.filter(c => !names.has(string(c.collection))).map(c => string(c.collection)),
    restrictions:['Nessuna esecuzione inclusa','Backup e approvazione esplicita del manifest necessari',
      'Ripetere la verifica immediatamente prima di qualsiasi azione autorizzata','Non cancellare File, storage, Flow, policy o oggetti esterni']};
}
