/**
 * Hash routes like #/level/turn. The part after # never reaches the server, so
 * reloading can't give a 404 on GitHub Pages.
 */
export function startRouter(routes, onMissing) {
  const go = () => {
    const [name = '', ...params] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
    const route = routes[name];
    if (route) route(...params);
    else onMissing();
  };
  addEventListener('hashchange', go);
  go();
}

export const navigate = (path) => { location.hash = `#/${path}`; };
