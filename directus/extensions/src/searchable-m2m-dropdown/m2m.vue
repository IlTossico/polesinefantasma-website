<script setup lang="ts">
import { useApi, useStores } from '@directus/extensions-sdk';
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import Dropdown from './search-dropdown.vue';
type Row = Record<string, any>;
const props = defineProps<{
  collection: string; field: string; primaryKey?: string | number | null;
  value?: Row | (string | number | Row)[]; disabled?: boolean; nonEditable?: boolean;
  template?: string; filter?: Row; width?: string; version?: Row | null; enableCreate?: boolean;
}>();
const emit = defineEmits<{ input: [Row | (string | number | Row)[]] }>();
const api = useApi();
const { useRelationsStore, useFieldsStore, usePermissionsStore } = useStores();
const relations = useRelationsStore(), fields = useFieldsStore(), permissions = usePermissionsStore();
const owner = computed(() => relations.relations.find((r: any) => r.related_collection === props.collection && r.meta?.one_field === props.field));
const junction = computed(() => owner.value?.collection);
const relatedField = computed(() => owner.value?.meta?.junction_field);
const related = computed(() => relations.relations.find((r: any) => r.collection === junction.value && r.field === relatedField.value));
const relatedPk = computed(() => fields.getPrimaryKeyFieldForCollection(related.value?.related_collection)?.field);
const junctionPk = computed(() => fields.getPrimaryKeyFieldForCollection(junction.value)?.field);
const saved = ref<Row[]>([]), loading = ref(false), failed = ref(false), labels = ref<Row>({});
let generation = 0;
const locked = computed(() => props.disabled || props.nonEditable || loading.value || failed.value || !related.value ||
  !permissions.hasPermission(junction.value, 'create') || !permissions.hasPermission(related.value?.related_collection, 'read'));
const createActive = ref(false), creating = ref(false), createError = ref(''), creationEdits = ref<Row>({});
const canCreate = computed(() => props.enableCreate === true && !locked.value &&
  permissions.hasPermission(related.value?.related_collection, 'create'));
function openCreate() {
  if (!canCreate.value || creating.value) return;
  createError.value = '';
  createActive.value = true;
}
function setCreateActive(active: boolean) {
  createActive.value = active;
  if (!active && !creating.value) creationEdits.value = {};
}
async function createItem(edits: Row) {
  if (!canCreate.value || creating.value) return;
  const context = generation, collection = related.value.related_collection;
  creationEdits.value = { ...edits };
  creating.value = true;
  createError.value = '';
  try {
    const response = await api.post(`/items/${encodeURIComponent(collection)}`, edits, { params: {
      fields: [...new Set([relatedPk.value, ...displayFields.value])],
    } });
    creationEdits.value = {};
    if (context === generation) add(response.data.data);
  } catch (error: any) {
    if (context === generation) createError.value = error?.response?.data?.errors?.[0]?.message || 'Creazione non riuscita. Riprova.';
  } finally { creating.value = false; }
}
watch([() => props.primaryKey, () => props.collection, () => props.field], () => {
  createActive.value = false;
  creationEdits.value = {};
  createError.value = '';
});
watch(canCreate, allowed => { if (!allowed) createActive.value = false; });
const searchTemplate = computed(() => props.template?.replace(/{{\s*([\w.]+)\s*}}/g, (match, path: string) =>
  path.startsWith(relatedField.value + '.') ? '{{' + path.slice(relatedField.value.length + 1) + '}}' : match));
const displayTemplate = computed(() => searchTemplate.value || '{{' + relatedPk.value + '}}');
const displayFields = computed(() => [...displayTemplate.value.matchAll(/{{\s*([\w.]+)\s*}}/g)].map(m => m[1]!));
const canRemove = computed(() => !props.disabled && !props.nonEditable && !loading.value && !failed.value &&
  permissions.hasPermission(junction.value, owner.value?.meta?.one_deselect_action === 'delete' ? 'delete' : 'update'));
watch([() => props.primaryKey, junction, () => props.version], async () => {
  const current = ++generation; saved.value = []; failed.value = false; loading.value = true;
  try {
    const rows: Row[] = [];
    if (junction.value && props.primaryKey != null && props.primaryKey !== '+') {
      for (let offset = 0; ; offset += 100) {
        const response = await api.get(`/items/${encodeURIComponent(junction.value)}`, { params: {
          fields: [junctionPk.value, ...new Set([relatedPk.value, ...displayFields.value].map(field => relatedField.value + '.' + field)), ...(owner.value.meta?.sort_field ? [owner.value.meta.sort_field] : [])],
          filter: { [owner.value.field]: { _eq: props.primaryKey } }, limit: 100, offset,
          ...(props.version?.key ? { version: props.version.key } : {}),
        } });
        rows.push(...response.data.data);
        if (response.data.data.length < 100) break;
      }
    }
    if (current === generation) saved.value = rows;
  } catch { if (current === generation) failed.value = true; }
  finally { if (current === generation) loading.value = false; }
}, { immediate: true });
const idOf = (row: Row) => typeof row[relatedField.value] === 'object' ? row[relatedField.value]?.[relatedPk.value] : row[relatedField.value];
const staged = computed(() => Array.isArray(props.value) ? props.value.filter(v => typeof v === 'object') as Row[] : props.value?.create ?? []);
const deleted = computed(() => Array.isArray(props.value) ? [] : props.value?.delete ?? []);
const visible = computed<Row[]>(() => {
  if (Array.isArray(props.value)) return props.value.map(value => typeof value === 'object'
    ? { ...saved.value.find(row => row[junctionPk.value] === value[junctionPk.value]), ...value }
    : saved.value.find(row => row[junctionPk.value] === value)).filter(Boolean) as Row[];
  const updates = props.value?.update ?? [];
  return [...saved.value.filter(row => !deleted.value.includes(row[junctionPk.value])).map(row =>
    ({ ...row, ...updates.find((update: Row) => update[junctionPk.value] === row[junctionPk.value]) })), ...staged.value];
});
const selected = computed(() => visible.value.map(idOf).filter(id => id != null));
const selectionFilter = computed(() => selected.value.length
  ? { _and: [props.filter ?? {}, { [relatedPk.value]: { _nin: selected.value } }] } : props.filter ?? {});
const readPath = (row: Row, path: string): any => path.split('.').reduce((value, part) => value?.[part], row);
function title(row: Row) {
  const item = { ...(typeof row[relatedField.value] === 'object' ? row[relatedField.value] : {}), ...labels.value[idOf(row)] };
  return displayTemplate.value.replace(/{{\s*([\w.]+)\s*}}/g, (_: string, path: string) => String(readPath(item, path) ?? '')).trim() || String(idOf(row) ?? '');
}
function add(item: Row) {
  const id = item[relatedPk.value];
  if (id == null || locked.value || selected.value.includes(id)) return;
  labels.value = { ...labels.value, [id]: item };
  const existing = saved.value.find(row => idOf(row) === id);
  const row: Row = { [relatedField.value]: { [relatedPk.value]: id } };
  if (props.primaryKey != null && props.primaryKey !== '+') row[owner.value.field] = props.primaryKey;
  const sort = owner.value.meta?.sort_field;
  if (sort) row[sort] = Math.max(0, ...saved.value.map(r => Number(r[sort]) || 0), ...staged.value.map((r: Row) => Number(r[sort]) || 0)) + 1;
  if (Array.isArray(props.value)) emit('input', [...props.value, existing ?? row]);
  else {
    const value = { create: [], update: [], delete: [], ...props.value };
    if (existing && deleted.value.includes(existing[junctionPk.value])) emit('input', { ...value, delete: deleted.value.filter((key: any) => key !== existing[junctionPk.value]) });
    else emit('input', { ...value, create: [...(value.create ?? []), row] });
  }

}
function remove(row: Row) {
  if (!canRemove.value) return;
  const id = row[junctionPk.value];
  if (Array.isArray(props.value)) {
    emit('input', props.value.filter(value => typeof value === 'object'
      ? value !== row && (id != null ? value[junctionPk.value] !== id : idOf(value) !== idOf(row))
      : value !== id));
    return;
  }
  const value = { create: [], update: [], delete: [], ...props.value };
  if (id != null && saved.value.some(savedRow => savedRow[junctionPk.value] === id)) {
    emit('input', { ...value, update: value.update.filter((update: Row) => update[junctionPk.value] !== id), delete: [...new Set([...value.delete, id])] });
  } else emit('input', { ...value, create: value.create.filter((item: Row) => idOf(item) !== idOf(row)) });
}
onBeforeUnmount(() => { ++generation; });
</script>

<template>
  <div class="m2m-control">
    <button v-if="canCreate" type="button" class="create" :disabled="creating" @click="openCreate">
      + Crea nuovo
    </button>
    <v-notice v-if="failed" type="warning">{{ $t('unexpected_error') }}</v-notice>
    <v-notice v-if="createError" type="danger">{{ createError }}</v-notice>
    <Dropdown v-if="related" :collection="junction" :field="relatedField"
      :disabled="locked" :non-editable="nonEditable" :filter="selectionFilter" :template="searchTemplate" @selected="add" />
    <v-list v-if="visible.length" class="selections">
      <v-list-item v-for="(row, index) in visible" :key="row[junctionPk] ?? idOf(row) ?? index" block>
        <v-list-item-content>{{ title(row) }}</v-list-item-content>
        <button v-if="canRemove" type="button" class="remove" :aria-label="$t('deselect') + ': ' + title(row)" @click="remove(row)">
          <v-icon name="close" />
        </button>
      </v-list-item>
    </v-list>
    <drawer-item v-if="related && canCreate" :active="createActive" @update:active="setCreateActive"
      :collection="related.related_collection" primary-key="+" :edits="creationEdits"
      :disabled="creating" :prevent-cancel-with-edits="true" @input="createItem" />
  </div>
</template>

<style scoped>
.m2m-control { position: relative; }
.create { position: absolute; inset-inline-end: 0; inset-block-end: calc(100% + 8px); padding: 0; border: 0; background: transparent; color: var(--theme--foreground-subdued); font: inherit; font-size: 12px; line-height: 20px; cursor: pointer; }
.create:hover { color: var(--theme--foreground); }
.create:disabled { opacity: 0.5; cursor: wait; }
.create:focus-visible { outline: 2px solid var(--theme--primary); outline-offset: 3px; }
.selections { margin-block-start: 8px; }
.remove { display: flex; padding: 8px; border: 0; background: transparent; color: var(--theme--foreground-subdued); cursor: pointer; }
.remove:hover { color: var(--theme--foreground); }
.remove:focus-visible { outline: 2px solid var(--theme--primary); }
</style>
