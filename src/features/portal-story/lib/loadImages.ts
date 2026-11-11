const clamp01 = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);

/**
 * Fetches each URL with byte-level progress, then decodes it.
 * Resolves with object URLs (in input order) for images that loaded; failures are logged and skipped.
 * Callers that unmount mid-load should set a `cancelled` flag and ignore the result
 * (and revoke the returned object URLs).
 */
export async function loadImages(
  urls: string[],
  onProgress: (n: number) => void,
): Promise<string[]> {
  const total = urls.length;
  if (total === 0) {
    onProgress(1);
    return [];
  }

  const loaded = new Array<number>(total).fill(0); // bytes received per file
  const sizes = new Array<number>(total).fill(0); // Content-Length per file (0 = unknown)
  const done = new Array<boolean>(total).fill(false);

  const report = () => {
    let sum = 0;
    for (let i = 0; i < total; i++) {
      if (done[i]) sum += 1;
      else if (sizes[i] > 0) sum += Math.min(1, loaded[i] / sizes[i]);
    }
    onProgress(clamp01(sum / total));
  };

  const results = await Promise.all(
    urls.map(async (url, i): Promise<string | null> => {
      let objectUrl: string | null = null;
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        sizes[i] = Number(res.headers.get("Content-Length")) || 0;
        const chunks: Uint8Array[] = [];

        if (res.body) {
          const reader = res.body.getReader();
          for (;;) {
            const { done: finished, value } = await reader.read();
            if (finished) break;
            if (value) {
              chunks.push(value);
              loaded[i] += value.byteLength;
              report();
            }
          }
        } else {
          chunks.push(new Uint8Array(await res.arrayBuffer()));
        }

        const blob = new Blob(chunks as BlobPart[], {
          type: res.headers.get("Content-Type") ?? undefined,
        });
        objectUrl = URL.createObjectURL(blob);
        const img = new Image();
        img.src = objectUrl;
        await img.decode();
        return objectUrl;
      } catch (error) {
        console.error(`[portal-story] failed to load image: ${url}`, error);
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        return null;
      } finally {
        done[i] = true;
        report();
      }
    }),
  );

  onProgress(1);
  return results.filter((u): u is string => u !== null);
}
