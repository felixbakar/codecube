/**
 * Tiny element builder: el('button.primary', { onclick }, 'Run', icon).
 * Text is always added as text, never as HTML.
 */
export function el(selector, props = {}, ...children) {
  const [tag, ...classes] = selector.split('.');
  const node = document.createElement(tag || 'div');
  if (classes.length) node.className = classes.join(' ');
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key in node && key !== 'list' && typeof value !== 'string') node[key] = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat().filter((child) => child !== null && child !== undefined && child !== false));
  return node;
}

const PATHS = {
  back: 'M15 5l-7 7 7 7',
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  erase: 'M20 6H9l-6 6 6 6h11zM16 10l-4 4M12 10l4 4',
  undo: 'M4 9h10a5 5 0 010 10h-4M8 5L4 9l4 4',
  reset: 'M4 12a8 8 0 108-8 8 8 0 00-6 2.7M5 3v4h4',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 00-3.6 10.8c.5.4.6 1 .6 1.7h6c0-.7.1-1.3.6-1.7A6 6 0 0012 3z',
  play: 'M7 5l12 7-12 7z',
  pause: 'M8 5v14M16 5v14',
  close: 'M6 6l12 12M18 6L6 18',
  chevron: 'M6 9l6 6 6-6',
  lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3',
  step: 'M5 5l9 7-9 7zM18 5v14',
  gear: 'M12 9a3 3 0 100 6 3 3 0 000-6zM19 12l2-1.5-2-3.4-2.4.9a7 7 0 00-1.7-1L14.500 4.500h-4l-.4 2.500a7 7 0 00-1.700 1L6 7.100l-2 3.400L6 12l-2 1.500 2 3.400 2.400-.9a7 7 0 001.700 1l.4 2.500h4l.4-2.500a7 7 0 001.700-1l2.400.9 2-3.400z',
  house: 'M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6',
  book: 'M5 4h6a2 2 0 012 2v14a2 2 0 00-2-2H5zM21 4h-6a2 2 0 00-2 2v14a2 2 0 012-2h6z',
};
export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', PATHS[name]);
  svg.append(path);
  return svg;
}

export const star = (filled) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', filled ? 'star filled' : 'star');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M12 3l2.700 5.800 6.300.8-4.600 4.400 1.200 6.300L12 17.200 6.400 20.300l1.200-6.300L3 9.600l6.300-.8z');
  svg.append(path);
  return svg;
};
