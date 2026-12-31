// Several photos for one form (e.g. 1–5 loading photos). Each picked photo
// uploads at once; Submit uses `urls` and waits while any is uploading.
//
//   const photos = useMultiPhotoUpload(5);
//   photos.pick('Loading Photo') · photos.retry(id) · photos.remove(id)
//   photos.setExisting(urls) – edit: start with the already uploaded photos
import { useCallback, useRef, useState } from 'react';

import { askForPhoto, uploadGatePhoto } from '../utils/gateTrip';

let seq = 0;

const useMultiPhotoUpload = (max = 5, uploader = uploadGatePhoto) => {
  // [{ id, uri, url, status: 'uploading' | 'done' | 'failed' }]
  const [items, setItems] = useState([]);
  const alive = useRef(new Set());

  const upload = useCallback(
    (id, uri) => {
      alive.current.add(id);
      setItems(list =>
        list.map(p => (p.id === id ? { ...p, url: '', status: 'uploading' } : p)),
      );
      Promise.resolve(uploader(uri))
        .catch(() => null)
        .then(result => {
          if (!alive.current.has(id)) return; // removed meanwhile
          setItems(list =>
            list.map(p =>
              p.id === id
                ? { ...p, url: result || '', status: result ? 'done' : 'failed' }
                : p,
            ),
          );
        });
    },
    [uploader],
  );

  const pick = useCallback(
    async (title = 'Photo') => {
      if (items.length >= max) return null;
      const uri = await askForPhoto(title);
      if (!uri) return null;
      const id = `p${++seq}`;
      setItems(list =>
        list.length >= max ? list : [...list, { id, uri, url: '', status: 'uploading' }],
      );
      upload(id, uri);
      return uri;
    },
    [items.length, max, upload],
  );

  const retry = useCallback(
    id => {
      const p = items.find(x => x.id === id);
      if (p) upload(id, p.uri);
    },
    [items, upload],
  );

  const remove = useCallback(id => {
    alive.current.delete(id);
    setItems(list => list.filter(p => p.id !== id));
  }, []);

  const clear = useCallback(() => {
    alive.current.clear();
    setItems([]);
  }, []);

  // Start with photos that are already uploaded (edit screens): shown as done
  const setExisting = useCallback(
    (list = []) => {
      alive.current.clear();
      setItems(
        [...new Set((list || []).filter(Boolean))].slice(0, max).map(url => ({
          id: `p${++seq}`,
          uri: url,
          url,
          status: 'done',
        })),
      );
    },
    [max],
  );

  const urls = items.filter(p => p.status === 'done').map(p => p.url);
  return {
    items,
    urls,
    max,
    count: items.length,
    full: items.length >= max,
    uploading: items.some(p => p.status === 'uploading'),
    failed: items.some(p => p.status === 'failed'),
    // every photo uploaded and at least one
    ready: items.length > 0 && items.every(p => p.status === 'done'),
    pick,
    retry,
    remove,
    clear,
    setExisting,
  };
};

export default useMultiPhotoUpload;
