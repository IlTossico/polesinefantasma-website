const months = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

export function photoParts(value = '') {
  const iso = value.match(/^(\d{4})-(\d{2})(?:-|$)/);
  if (iso) return { year: iso[1], month: iso[2], iso: true };
  const parts = value.trim().toLowerCase().match(/^(?:(\S+)\s+)?(\d{4})$/);
  return parts && (!parts[1] || months.includes(parts[1]))
    ? { year: parts[2], month: parts[1] ? String(months.indexOf(parts[1]) + 1).padStart(2, '0') : '' }
    : { year: '', month: '' };
}

export function changePhotoDate(original, year, month) {
  if (/^\d{4}-\d{2}-\d{2}/.test(original)) {
    if (!year || !month) return original;
    return `${year}-${month}${original.slice(7)}`;
  }
  return year ? `${month ? `${months[Number(month) - 1]} ` : ''}${year}` : '';
}

export function registerDates(CMS) {
  const { createElement: h, useImperativeHandle } = CMS.React;
  const style = { minHeight: '44px', maxWidth: '100%', font: 'inherit' };
  function Calendar({ value = '', onChange, field, forID, ref }) {
    const raw = String(value || '');
    const date = raw.match(/^\d{4}-\d{2}-\d{2}/)?.[0] || '';
    const time = raw.match(/T(\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)/)?.[1] || '';
    const zone = raw.match(/(Z|[+-]\d{2}:\d{2})$/)?.[0] || '';
    useImperativeHandle(ref, () => ({ isValid: v => !v ? !field.get('required') :
      v === value || /^\d{4}-\d{2}-\d{2}/.test(v) && !Number.isNaN(Date.parse(v)) || { error: { message: 'Selezionare una data valida.' } } }), [field, value]);
    return h('div', null,
      h('input', { id: forID, type: 'date', value: date, style, onChange: e =>
        onChange(e.target.value ? e.target.value + raw.slice(10) : '') }),
      (field.get('with_time') || time) && h('label', null, ' Orario ', h('input', { type: 'time', step: 'any', value: time, style,
        onChange: e => { if (date) onChange(`${date}T${e.target.value || '00:00'}${zone}`); } })),
      raw && !date && h('p', null, `Valore originale conservato: ${raw}`),
    );
  }
  function PhotoDate({ value = '', onChange, forID, ref }) {
    const raw = String(value || '');
    const { year, month } = photoParts(raw);
    const complete = /^\d{4}-\d{2}-\d{2}/.test(raw);
    const lastYear = new Date().getFullYear() + 1;
    const years = [...new Set([
      ...Array.from({ length: lastYear - 1800 + 1 }, (_, index) => String(lastYear - index)),
      ...(year ? [year] : []),
    ])].sort((a, b) => Number(b) - Number(a));
    useImperativeHandle(ref, () => ({ isValid: v => {
      if (!/^\d{4}-\d{2}-\d{2}/.test(v || '')) return true;
      const [y, m, d] = v.slice(0, 10).split('-').map(Number);
      return d >= 1 && d <= new Date(y, m, 0).getDate() || { error: { message: 'Il giorno originale non esiste nel mese selezionato.' } };
    } }), []);
    return h('div', null,
      h('label', null, 'Anno ', h('select', { id: forID, value: year, style,
        onChange: e => onChange(changePhotoDate(raw, e.target.value, month)) },
      h('option', { value: '', disabled: complete }, 'Non specificato'),
      ...years.map(item => h('option', { key: item, value: item }, item)))),
      h('label', null, ' Mese (facoltativo) ', h('select', { value: month, disabled: !year, style,
        onChange: e => { if (year) onChange(changePhotoDate(raw, year, e.target.value)); } },
      h('option', { value: '', disabled: complete }, 'Non specificato'),
      ...months.map((label, index) => h('option', { key: label, value: String(index + 1).padStart(2, '0') }, label)))),
      raw && (complete || !year) && h('p', null, `Valore originale conservato: ${raw}`),
    );
  }
  CMS.registerFieldType('pf-calendar', Calendar, undefined, { properties: { with_time: { type: 'boolean' } } });
  CMS.registerFieldType('pf-photo-date', PhotoDate);
}
