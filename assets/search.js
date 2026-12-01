const field = document.getElementById('search');
const list = document.getElementById('search-results');
const status = document.getElementById('result-count');

function normalize(value) {
  return value.toLocaleLowerCase('vi').normalize('NFD')
    .replace(/\p{M}/gu, '').replaceAll('đ', 'd')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

const terms = lessonIndex.map(([title, href, context]) =>
  ({title, href, context, key: normalize(title), parent: normalize(context)}));

function search() {
  const phrase = normalize(field.value);
  if (!phrase) {
    status.textContent = '';
    list.replaceChildren();
    return;
  }
  const words = phrase.split(' ');
  const results = terms.map(entry => {
    const titleHits = words.filter(word => entry.key.includes(word)).length;
    const hasAllWords = words.every(word => entry.key.includes(word) || entry.parent.includes(word));
    const score = hasAllWords && titleHits > 0
      ? titleHits * 2 + (entry.key.includes(phrase) ? 4 : 0) + (entry.key === phrase ? 8 : 0) : 0;
    return {entry, score};
  }).filter(result => result.score > 0).sort((a, b) => b.score - a.score);
  const shown = results.slice(0, 30);
  status.textContent = results.length === 0 ? 'Không tìm thấy bài phù hợp.' :
    (shown.length < results.length ? shown.length + ' trên ' : '') + results.length + ' kết quả';
  list.replaceChildren(...shown.map(({entry}) => {
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.href = entry.href;
    link.textContent = entry.title;
    li.append(link);
    if (entry.context) {
      const source = document.createElement('small');
      source.textContent = entry.context;
      li.append(source);
    }
    return li;
  }));
}

field.addEventListener('input', search);
search();
