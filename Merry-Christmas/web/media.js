
(() => {
  'use strict';

  const PHOTO = /^anh\/[^/]+\.(?:png|jpe?g|avif|webp|gif)$/i;
  const AUDIO = /^nhac\/[^/]+\.(?:mp3|m4a|wav|ogg|aac)$/i;

  const defaults = {
    photos: [1, 2, 3, 4, 5, 6].map(n => 'anh/0' + n + '.png'),
    song: 'nhac/noel.mp3'
  };

  function select(paths, version = '') {
    const sorted = paths
      .map(s => s.replace(/^\//, ''))
      .filter(s => !s.includes('/.'))
      .sort((a, b) => a.localeCompare(b, 'vi', {
        numeric: true
      }));

    const url = path =>
      path.split('/').map(encodeURIComponent).join('/') +
      (version ? '?v=' + encodeURIComponent(version) : '');

    const images = sorted.filter(s => PHOTO.test(s)).slice(0, 6);
    const music = sorted.find(s => AUDIO.test(s));

    return {
      photos: images.map(url),
      song: music ? url(music) : ''
    };
  }

  async function listing(dir) {
    const base = new URL('./' + dir + '/', location.href);
    const res = await fetch(base, { cache: 'no-store' });

    if (!res.ok) return [];

    const doc = new DOMParser().parseFromString(
      await res.text(),
      'text/html'
    );

    return Array.from(doc.querySelectorAll('a[href]')).flatMap(el => {
      try {
        const url = new URL(el.getAttribute('href'), base);

        if (
          url.origin !== base.origin ||
          !url.pathname.startsWith(base.pathname)
        ) return [];

        const file = decodeURIComponent(
          url.pathname.slice(base.pathname.length)
        );

        return file && !file.includes('/')
          ? [dir + '/' + file]
          : [];
      } catch {
        return [];
      }
    });
  }

  window.getChristmasMedia = async function () {

    if (location.protocol === 'file:') {
      return defaults;
    }

    try {
      const res = await fetch('./danh-sach.txt', {
        cache: 'no-cache'
      });

      if (res.ok) {
        const data = await res.json();

        if (Array.isArray(data.paths)) {
          const folder = decodeURIComponent(
            new URL('./', location.href).pathname
          ).split('/').filter(Boolean).pop();

          const paths = data.paths.map(p => {
            const clean = p.replace(/^\/+/, '');

            return folder && clean.startsWith(folder + '/')
              ? clean.slice(folder.length + 1)
              : clean;
          });

          const found = select(paths, data.version);

          return {
            photos: found.photos.length
              ? found.photos
              : defaults.photos,

            song: found.song || defaults.song
          };
        }
      }
    } catch {
      // Su dung danh sach mac dinh neu khong doc duoc.
    }

    if (
      ['localhost', '127.0.0.1', '[::1]', '0.0.0.0']
        .includes(location.hostname) ||
      /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/
        .test(location.hostname)
    ) {
      try {
        const paths = await Promise.all(
          ['anh', 'nhac'].map(listing)
        );

        if (
          paths.flat().some(p => PHOTO.test(p) || AUDIO.test(p))
        ) {
          return select(paths.flat(), Date.now());
        }
      } catch {
        // Su dung danh sach mac dinh.
      }
    }

    return defaults;
  };
})();
