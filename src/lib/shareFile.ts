import { isNativePlatform } from '../services/platformService';

export type ShareResult = 'shared' | 'saved' | 'cancelled';

const toBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1]);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });

const isCancel = (err: unknown) => err instanceof Error && (err.name === 'AbortError' || /cancel/i.test(err.message));

/** The Android app has no downloads or web share inside its window, so it goes through the phone's own share sheet. */
async function shareNative(blob: Blob, filename: string, title: string, text?: string): Promise<ShareResult> {
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
  const { uri } = await Filesystem.writeFile({ path: filename, data: await toBase64(blob), directory: Directory.Cache });
  try {
    await Share.share({ title, text, files: [uri] });
    return 'shared';
  } catch (err) {
    if (isCancel(err)) return 'cancelled';
    throw err;
  }
}

export async function saveImage(blob: Blob, filename: string, title: string): Promise<ShareResult> {
  if (isNativePlatform()) return shareNative(blob, filename, title);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'saved';
}

/** Opens the share sheet where there is one, and saves the picture where there is not. */
export async function shareImage(blob: Blob, filename: string, title: string, text?: string): Promise<ShareResult> {
  if (isNativePlatform()) return shareNative(blob, filename, title, text);
  const file = new File([blob], filename, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title, text });
      return 'shared';
    } catch (err) {
      if (isCancel(err)) return 'cancelled';
      throw err;
    }
  }
  return saveImage(blob, filename, title);
}
