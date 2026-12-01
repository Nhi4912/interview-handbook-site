async function renderDiagrams() {
  const bundle = globalThis.mermaid;
  const mermaid = bundle?.default ?? bundle;
  if (!mermaid) return;

  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: 'neutral',
    htmlLabels: false,
  });

  for (const [index, source] of [...document.querySelectorAll('.diagram-source')].entries()) {
    const figure = document.createElement('figure');
    figure.className = 'diagram';
    try {
      const result = await mermaid.render('diagram-' + (index + 1), source.textContent);
      figure.innerHTML = result.svg;
      const svg = figure.querySelector('svg');
      const caption = document.createElement('figcaption');
      caption.textContent = 'Cuộn ngang để xem toàn bộ sơ đồ';
      caption.hidden = true;
      figure.append(caption);
      figure.style.setProperty('--diagram-width', svg.viewBox.baseVal.width + 'px');
      source.replaceWith(figure);
      const resize = new ResizeObserver(() => {
        const overflows = figure.scrollWidth > figure.clientWidth + 1;
        caption.hidden = !overflows;
        figure.tabIndex = overflows ? 0 : -1;
      });
      resize.observe(figure);
    } catch (error) {
      console.warn('Using the Mermaid source as a fallback.', error);
    }
  }
}

renderDiagrams();
