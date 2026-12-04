import { defineInterface } from '@directus/extensions-sdk';
import component from './interface.vue';

export default defineInterface({
  id: 'searchable-m2o-dropdown',
  name: 'Searchable M2O Dropdown',
  icon: 'search',
  description: 'Select an existing related item with searchable autocomplete.',
  component,
  types: ['uuid', 'string', 'text', 'integer', 'bigInteger'],
  localTypes: ['m2o'],
  relational: true,
  group: 'relational',
  recommendedDisplays: ['related-values'],
  options: ({ relations }) => [
    { field: 'template', name: '$t:display_template', type: 'string', meta: {
      interface: 'system-display-template', options: { collectionName: relations.m2o?.related_collection },
    } },
    { field: 'filter', name: '$t:filter', type: 'json', meta: {
      interface: 'system-filter', options: { collectionName: relations.m2o?.related_collection },
    } },
  ],
});
