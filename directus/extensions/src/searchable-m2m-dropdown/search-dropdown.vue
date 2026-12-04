<script setup lang="ts">
import { useApi, useStores } from '@directus/extensions-sdk';
import { computed, inject, nextTick, onBeforeUnmount, ref, watch } from 'vue';

declare module 'vue' { interface ComponentCustomProperties { $t: (key: string) => string } }

type Key = string | number;
type Item = Record<string, any>;
const props = withDefaults(defineProps<{
  collection: string; field: string; value?: Key | Item | null;
  disabled?: boolean; nonEditable?: boolean; template?: string;
  filter?: Item; enableSelect?: boolean;
}>(), { enableSelect: true });
const emit = defineEmits<{ input: [Key | null]; selected: [Item] }>();
const api = useApi();
const { useRelationsStore, useFieldsStore, useCollectionsStore } = useStores();
const relations = useRelationsStore(), fields = useFieldsStore(), collections = useCollectionsStore();
const values = inject('values', ref<Item>({}));
const relation = computed(() => relations.relations.find((r: any) => r.collection === props.collection && r.field === props.field));
const target = computed(() => relation.value?.related_collection);
const primary = computed(() => fields.getPrimaryKeyFieldForCollection(target.value)?.field);
const fieldInfo = computed(() => fields.getField(props.collection, props.field));
const required = computed(() => fieldInfo.value?.meta?.required === true || fieldInfo.value?.schema?.is_nullable === false);
const locked = computed(() => props.disabled || props.nonEditable || props.enableSelect === false || !target.value || !primary.value);
const template = computed(() => props.template || collections.getCollection(target.value)?.meta?.display_template || `{{${primary.value}}}`);
const templateFields = computed(() => [...template.value.matchAll(/{{\s*([\w.]+)\s*}}/g)].map(m => m[1]!));
const key = computed(() => typeof props.value === 'object' && props.value !== null ? props.value[primary.value] : props.value);
const open = ref(false), search = ref(''), label = ref(''), options = ref<Item[]>([]), active = ref(-1);
const loading = ref(false), failed = ref(false), input = ref<HTMLInputElement>();
const uid = `m2o-${Math.random().toString(36).slice(2)}`;
let generation = 0, labelGeneration = 0;
const readPath = (row: Item, path: string): any => path.split('.').reduce((value, part) => value?.[part], row);
const text = (row: Item) => template.value.replace(/{{\s*([\w.]+)\s*}}/g, (_: string, path: string) => String(readPath(row, path) ?? '')).trim() || String(row[primary.value]);
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().trim();
const rows = computed(() => {
  const query = normalize(search.value);
  return options.value.filter(row => !query || normalize(text(row)).includes(query)).sort((a, b) => {
    const exact = Number(normalize(text(b)) === query) - Number(normalize(text(a)) === query);
    return exact || text(a).localeCompare(text(b), 'it', { sensitivity: 'base', numeric: true });
  });
});
// Resolve native field filter templates against the current unsaved form values.
function resolveFilter(value: any): any {
  if (typeof value === 'string') {
    const match = /^{{\s*([\w.]+)\s*}}$/.exec(value);
    if (match) return readPath(values.value, match[1]!) ?? null;
    return value.replace(/{{\s*([\w.]+)\s*}}/g, (_, path) => String(readPath(values.value, path) ?? ''));
  }
  if (Array.isArray(value)) return value.map(resolveFilter);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolveFilter(v)]));
  return value;
}
const filter = computed(() => resolveFilter(props.filter));
async function load() {
  const version = ++generation;
  if (locked.value || !open.value) return;
  loading.value = true; failed.value = false; options.value = []; active.value = -1;
  const result: Item[] = [], seen = new Set<Key>();
  const path = `/items/${encodeURIComponent(target.value)}`;
  const params = { fields: [...new Set([primary.value, ...templateFields.value])], filter: filter.value, limit: 100, sort: [primary.value] };
  try {
    // Continue until an empty page, including servers with a smaller configured page limit.
    for (let offset = 0; ; ) {
      const response = await api.get(path, { params: { ...params, offset } });
      if (version !== generation) return;
      const batch: Item[] = response.data.data;
      if (!batch.length) break;
      for (const row of batch) {
        if (seen.has(row[primary.value])) throw new Error('Pagination did not advance.');
        seen.add(row[primary.value]); result.push(row);
      }
      offset += batch.length;
    }
    options.value = result;
    active.value = normalize(search.value) && rows.value.length ? 0 : -1;
  } catch { if (version === generation) { failed.value = true; options.value = []; } }
  finally { if (version === generation) loading.value = false; }
}
watch([key, target, template], async () => {
  const version = ++labelGeneration;
  label.value = ''; search.value = '';
  if (key.value === null || key.value === undefined || !target.value || !primary.value) return;
  try {
    const response = await api.get(`/items/${encodeURIComponent(target.value)}/${encodeURIComponent(String(key.value))}`, {
      params: { fields: [...new Set([primary.value, ...templateFields.value])] },
    });
    if (version === labelGeneration) label.value = text(response.data.data);
  } catch { if (version === labelGeneration) label.value = String(key.value); }
}, { immediate: true });
watch(open, (value) => { if (value) { load(); } else { ++generation; loading.value = false; search.value = ''; } });
watch(search, () => { active.value = normalize(search.value) && rows.value.length ? 0 : -1; });
watch([filter, target, primary, template], () => {
  ++generation; options.value = []; active.value = -1;
  if (open.value) load();
}, { deep: true });
watch(locked, value => { if (value) open.value = false; });
async function select(row: Item) {
  if (locked.value) return;
  emit('selected', row);
  search.value = ''; active.value = -1;
  await nextTick();
  input.value?.focus();
}
function clear() { if (!locked.value && !required.value) { emit('input', null); open.value = false; input.value?.focus(); } }
function keyboard(event: KeyboardEvent) {
  if (locked.value) return;
  if (event.key === 'Escape' || event.key === 'Tab') { open.value = false; return; }
  if (['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) {
    event.preventDefault();
    if (!open.value) { open.value = true; return; }
    if (event.key === 'Enter') { if (rows.value[active.value]) select(rows.value[active.value]!); return; }
    active.value = Math.max(0, Math.min(rows.value.length - 1, active.value + (event.key === 'ArrowDown' ? 1 : -1)));
    document.getElementById(`${uid}-${active.value}`)?.scrollIntoView({ block: 'nearest' });
  }
}
onBeforeUnmount(() => { ++generation; ++labelGeneration; });
</script>

<template>
  <v-menu v-model="open" attached :disabled="locked" :close-on-content-click="false">
    <template #activator>
      <div class="control" :class="{ locked }" @click.stop="!locked && (open = true)">
        <input ref="input" :value="open ? search : label" :disabled="locked" role="combobox"
          aria-autocomplete="list" aria-haspopup="listbox" :aria-expanded="open" :aria-controls="uid"
          :aria-label="fieldInfo?.meta?.translations?.find((t: any) => t.language === 'it-IT')?.translation || field"
          :aria-required="required" :aria-activedescendant="open && active >= 0 ? `${uid}-${active}` : undefined"
          :placeholder="$t('select_an_item')" autocomplete="off" @click.stop="open = true" @keydown="keyboard"
          @input="search = ($event.target as HTMLInputElement).value; open = true">
        <button v-if="key != null && !required && !locked" type="button" :aria-label="$t('deselect')" @click.stop="clear"><v-icon name="close" /></button>
        <button type="button" :disabled="locked" :aria-label="$t('select_an_item')" @click.stop="open = !open; input?.focus()"><v-icon name="expand_more" /></button>
      </div>
    </template>
    <v-list :id="uid" role="listbox" aria-multiselectable="true" :aria-busy="loading">
      <v-list-item v-for="(row, index) in rows" :id="`${uid}-${index}`" :key="row[primary]" role="option"
        :aria-selected="row[primary] === key" :active="index === active" clickable @mousedown.prevent @click="select(row)">
        <v-list-item-content>{{ text(row) }}</v-list-item-content>
      </v-list-item>
      <v-list-item v-if="loading || failed" role="status">
        <v-list-item-content>{{ loading ? $t('loading') : $t('unexpected_error') }}</v-list-item-content>
      </v-list-item>
      <v-list-item v-if="failed" clickable @click="load()"><v-list-item-content>{{ $t('retry') }}</v-list-item-content></v-list-item>
    </v-list>
  </v-menu>
</template>

<style scoped>
.control { display: flex; align-items: center; min-height: var(--theme--form--field--input--height, 60px); background: var(--theme--form--field--input--background); border: var(--theme--border-width) solid var(--theme--form--field--input--border-color); border-radius: var(--theme--border-radius); color: var(--theme--foreground); }
.control:focus-within { border-color: var(--theme--primary); }
.control.locked { background: var(--theme--form--field--input--background-subdued); color: var(--theme--foreground-subdued); }
input { width: 100%; min-width: 0; padding: 14px; background: transparent; color: inherit; border: 0; outline: 0; font: inherit; }
button { display: flex; padding: 10px; color: inherit; background: transparent; border: 0; cursor: pointer; }
button:focus-visible { outline: 2px solid var(--theme--primary); }
button:disabled { cursor: default; }
</style>
