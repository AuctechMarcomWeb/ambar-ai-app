// One photo for a form: pick → upload starts at once (compressed) → status.
// Forms use `uploading` / `ready` to keep Submit disabled until the photo is
// really uploaded, and `url` when submitting (no second upload).
//
//   const photo = usePhotoUpload();
//   photo.pick('Invoice Photo')  ·  photo.retry()  ·  photo.clear()
//   disabled={submitting || photo.uploading || (required && !photo.ready)}
import { useCallback, useRef, useState } from 'react';

import { askForPhoto, uploadGatePhoto } from '../utils/gateTrip';

// uploader(uri) → Promise<url|null>; default = trips folder (cached per file)
const usePhotoUpload = (uploader = uploadGatePhoto) => {
  const [uri, setUri] = useState('');
  const [url, setUrl] = useState('');
  // '' (none) | 'uploading' | 'done' | 'failed'
  const [status, setStatus] = useState('');
  const current = useRef('');

  // Use a local file (or remote URL) and upload it right away
  const start = useCallback(nextUri => {
    current.current = nextUri || '';
    setUri(nextUri || '');
    setUrl('');
    if (!nextUri) {
      setStatus('');
      return;
    }
    setStatus('uploading');
    Promise.resolve(uploader(nextUri))
      .catch(() => null)
      .then(result => {
      if (current.current !== nextUri) return; // another photo was picked
      setUrl(result || '');
      setStatus(result ? 'done' : 'failed');
    });
  }, [uploader]);

  const pick = useCallback(
    async (title = 'Photo') => {
      const picked = await askForPhoto(title);
      if (picked) start(picked);
      return picked;
    },
    [start],
  );

  const retry = useCallback(() => {
    if (current.current) start(current.current);
  }, [start]);

  const clear = useCallback(() => start(''), [start]);

  return {
    uri,
    url,
    status,
    hasPhoto: !!uri,
    uploading: status === 'uploading',
    ready: status === 'done',
    failed: status === 'failed',
    pick,
    start,
    retry,
    clear,
  };
};

export default usePhotoUpload;
