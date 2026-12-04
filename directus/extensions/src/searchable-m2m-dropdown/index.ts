import { defineInterface } from '@directus/extensions-sdk';
import component from './m2m.vue';

export default defineInterface({
  id: 'searchable-m2m-dropdown', name: 'Searchable M2M Dropdown', icon: 'playlist_add',
  description: 'Search and select multiple related items with immediate removal.',
  component, types: ['alias'], localTypes: ['m2m'], relational: true, group: 'relational',
  options: ({ relations }) => [
    { field: 'enableCreate', name: 'Mostra «+ Crea nuovo»', type: 'boolean', schema: { default_value: false },
      meta: { interface: 'boolean', width: 'full' } },
    { field: 'template', name: '$t:display_template', type: 'string', meta: { interface: 'input' } },
    { field: 'filter', name: '$t:filter', type: 'json', meta: { interface: 'system-filter',
      options: { collectionName: relations.m2o?.related_collection } } },
  ],
});
