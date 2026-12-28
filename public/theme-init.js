(function () {
  var key = 'ruhan-last-theme';
  var prev = null;
  try {
    prev = localStorage.getItem(key);
  } catch (e) {}
  var theme = prev === 'light' ? 'dark' : 'light';
  try {
    localStorage.setItem(key, theme);
  } catch (e) {}
  try {
    document.documentElement.dataset.theme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#111210' : '#f4f4f0');

    var link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.type = 'image/avif';
    link.setAttribute('fetchpriority', 'high');
    link.href = theme === 'dark' ? '/images/hero-portrait-dark.avif' : '/images/hero-portrait.avif';
    document.head.appendChild(link);
  } catch (e) {}
})();
