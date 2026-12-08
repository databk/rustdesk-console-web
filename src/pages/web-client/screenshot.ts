export interface CapturedScreenshot {
  blob: Blob;
  previewUrl: string;
  fileName: string;
  width: number;
  height: number;
}

function buildFileName(targetId: string): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    '-',
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
  ].join('');
  const safeId =
    targetId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'remote';
  return `rustdesk-${safeId}-${stamp}.png`;
}

export async function captureCanvasScreenshot(
  canvas: HTMLCanvasElement,
  targetId: string,
): Promise<CapturedScreenshot | undefined> {
  if (
    !canvas ||
    canvas.width <= 0 ||
    canvas.height <= 0 ||
    typeof canvas.toBlob !== 'function' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    return undefined;
  }
  const { width, height } = canvas;
  const blob = await new Promise<Blob | null>((resolve) => {
    try {
      canvas.toBlob((result) => resolve(result), 'image/png');
    } catch {
      resolve(null);
    }
  });
  if (!blob) return undefined;
  const previewUrl = URL.createObjectURL(blob);
  return {
    blob,
    previewUrl,
    fileName: buildFileName(targetId),
    width,
    height,
  };
}

export function triggerScreenshotDownload(shot: CapturedScreenshot) {
  const link = document.createElement('a');
  link.href = shot.previewUrl;
  link.download = shot.fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function copyScreenshotBlob(blob: Blob): Promise<boolean> {
  try {
    const ClipboardItemCtor = (
      globalThis as unknown as {
        ClipboardItem?: new (items: Record<string, Blob>) => ClipboardItem;
      }
    ).ClipboardItem;
    if (!navigator.clipboard?.write || !ClipboardItemCtor) return false;
    await navigator.clipboard.write([
      new ClipboardItemCtor({ 'image/png': blob }),
    ]);
    return true;
  } catch {
    return false;
  }
}
