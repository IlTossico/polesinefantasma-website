<script setup lang="ts">
import { useApi, useStores } from '@directus/extensions-sdk';
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, type Ref, watch } from 'vue';

defineOptions({ inheritAttrs: false });
type Row = Record<string, any>;
type Coordinates = [number, number];
type Camera = { jumpTo: (options: { center: Coordinates; zoom: number }) => unknown };
const props = withDefaults(defineProps<{
  collection: string; field: string; primaryKey?: string | number | null;
  value?: Row | null; fieldData?: Row; loading?: boolean; disabled?: boolean; nonEditable?: boolean;
  defaultView?: Row;
}>(), { value: null, primaryKey: '+', defaultView: () => ({}) });
const emit = defineEmits<{ input: [Row | null] }>();
const api = useApi();
const { useFieldsStore } = useStores();
const fields = useFieldsStore();
const values = inject<Ref<Row>>('values', ref({}));
const comune = computed(() => {
  const value = values.value.comune_id;
  return typeof value === 'object' && value !== null ? value.id : value;
});
const municipalities = ref<Record<string, Coordinates>>({});
const catalogError = ref(false);
let camera: Camera | undefined;
let alive = true;
let initialized = false;
let pending: 'initial' | 'comune' | null = 'initial';

function coordinates(point: Row | null | undefined): Coordinates | null {
  const c = point?.coordinates;
  return point?.type === 'Point' && Array.isArray(c) && c.length === 2 &&
    c.every(v => typeof v === 'number' && Number.isFinite(v)) && Math.abs(c[0]) <= 180 && Math.abs(c[1]) <= 90
    ? [c[0], c[1]] : null;
}

function syncView() {
  if (!alive || !camera || props.loading || pending === null) return;
  const marker = pending === 'initial' ? coordinates(props.value) : null;
  const center = marker ?? municipalities.value[comune.value];
  if (!center) return;
  // Camera movement alone never emits input or writes the geometry.
  camera.jumpTo({ center, zoom: marker ? 16 : 12 });
  pending = null;
  initialized = true;
}

// Directus passes defaultView to MapLibre. Its camera callback is invoked on
// the camera instance (MapLibre 6.9 / Directus 12.7); return no constraints.
// Keep the native map component, controls and geometry editing intact.
function captureCamera(this: Camera) {
  if (alive && this && typeof this.jumpTo === 'function' && camera !== this) {
    camera = this;
    void nextTick().then(syncView);
  }
  return {};
}
const nativeView = computed(() => ({ ...props.defaultView, transformCameraUpdate: captureCamera }));

watch([() => props.primaryKey, comune], ([key, id], previous) => {
  if (!previous || key !== previous[0]) {
    initialized = false;
    pending = 'initial';
  } else if (id !== previous[1] && (initialized || previous[1] != null)) {
    pending = 'comune';
  }
  syncView();
}, { immediate: true, flush: 'post' });
watch([() => props.value, () => props.loading], () => { if (!initialized) syncView(); }, { flush: 'post' });

async function loadMunicipalities() {
  catalogError.value = false;
  try {
    const points: Record<string, Coordinates> = {};
    // Load only public municipal coordinates, never precise article locations.
    for (let offset = 0; ; ) {
      const response = await api.get('/items/pf_comuni', { params: {
        fields: ['id', 'posizione'], limit: 100, offset, sort: ['id'],
      } });
      if (!alive) return;
      const rows: Row[] = response.data.data;
      if (!rows.length) break;
      for (const row of rows) {
        const point = coordinates(row.posizione);
        if (point) points[row.id] = point;
      }
      offset += rows.length;
    }
    municipalities.value = points;
    syncView();
  } catch { if (alive) catalogError.value = true; }
}

onMounted(loadMunicipalities);
onBeforeUnmount(() => { alive = false; camera = undefined; });
</script>

<template>
  <div>
    <v-notice v-if="catalogError" type="warning">
      Impossibile leggere le coordinate comunali. La mappa resta disponibile.
      <v-button small secondary @click="loadMunicipalities">{{ $t('retry') }}</v-button>
    </v-notice>
    <interface-map v-bind="$attrs" :value="value" type="geometry"
      :field-data="fieldData ?? fields.getField(collection, field)" geometry-type="Point"
      :default-view="nativeView" :loading="loading" :disabled="disabled" :non-editable="nonEditable"
      @input="emit('input', $event)" />
  </div>
</template>
