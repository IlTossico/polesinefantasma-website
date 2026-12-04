import { defineInterface } from '@directus/extensions-sdk';
import component from './interface.vue';

export default defineInterface({
  id: 'commune-linked-map',
  name: 'Mappa collegata al Comune',
  icon: 'map',
  description: 'Mappa nativa Point: vista collegata al Comune, marker esclusivamente manuale.',
  component,
  types: ['geometry.Point'],
  group: 'selection',
  options: [],
});
