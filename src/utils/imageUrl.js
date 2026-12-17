// src/utils/imageUrl.js
import { API_URL } from '../api/serverWake';

const STORAGE_URL = `${(import.meta.env.VITE_API_BASE_URL || API_URL.replace(/\/api\/?$/, '')).replace(/\/$/, '')}/storage`;

export const FALLBACK_IMG = 'https://placehold.co/400x300?text=Khmer+Fresh';

// "public/products/a.jpg" or "/storage/products/a.jpg" -> "products/a.jpg"
const cleanPath = (image) =>
  image.replace(/^\/+/, '').replace(/^(public|storage)\//, '');

/** File uploaded to the backend (payment receipts, delivery photos). */
export const getStorageUrl = (path) =>
  /^(https?:|blob:|data:)/.test(path) ? path : `${STORAGE_URL}/${cleanPath(path)}`;

/**
 * Product and category images: "products/a.jpg" -> "/products/a.jpg".
 * The frontend's public/ folder comes first, because the free backend loses
 * its uploaded files when it restarts. A new upload is only on the backend;
 * installImageFallback() loads it from there.
 */
export const getImageUrl = (image, fallback = FALLBACK_IMG) => {
  if (!image) return fallback;
  if (/^(https?:|blob:|data:)/.test(image)) return image;
  return `/${cleanPath(image)}`;
};

/** Try the backend once before an <img> shows its own onError fallback. */
export const installImageFallback = () => {
  window.addEventListener('error', (event) => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement)) return;

    const { origin, pathname } = new URL(img.src, window.location.href);
    if (origin !== window.location.origin || !/^\/(products|categories)\//.test(pathname)) return;

    event.stopImmediatePropagation();
    img.src = `${STORAGE_URL}${pathname}`;
  }, true);
};
