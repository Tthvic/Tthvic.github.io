const sections = new Map([
  ['experience', 'Experience'], ['projects', 'Projects'],
  ['service', 'Academic Service'], ['awards', 'Awards']
]);
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function renderExtras(entries) {
  if (!Array.isArray(entries)) throw new Error('extras.json must contain an array.');
  const groups = new Map([...sections.keys()].map(id => [id, []]));
  for (const [i, row] of entries.entries()) {
    const { section, title, date = '', detail = '', url = '' } = row ?? {};
    const error = 'Invalid extras.json item ' + (i + 1);
    if (!sections.has(section) || ![title, date, detail, url].every(s => typeof s === 'string') || !title.trim()) {
      throw new Error(error + '. Check the section, title and optional text fields.');
    }
    let label = escape(title.trim());
    if (url) {
      const link = new URL(url);
      if (!['https:', 'http:'].includes(link.protocol)) throw new Error(error + ' URL.');
      label = '<a href="' + escape(link.href) + '" target="_blank" rel="noopener noreferrer">' + label + '</a>';
    }
    const stamp = date.trim() ? '<span class="extra-date">' + escape(date.trim()) + '</span>' : '';
    const note = detail.trim() ? '<p>' + escape(detail.trim()) + '</p>' : '';
    groups.get(section).push('<li>' + stamp + '<div><strong>' + label + '</strong>' + note + '</div></li>');
  }
  return [...groups].filter(([, rows]) => rows.length).map(([id, rows]) =>
    `<section class="extra-section wrap" id="${id}" aria-labelledby="${id}-title">
      <h2 id="${id}-title">${sections.get(id)}</h2>
      <ul role="list">${rows.join('')}</ul>
    </section>`
  ).join('\n');
}
