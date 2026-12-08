export interface PathSegment {
  label: string;
  path: string;
}

export function formatBytes(bytes: number | undefined): string {
  if (bytes === undefined || !Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KiB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MiB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GiB`;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds)) return '00:00';
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function filterExplorerEntries<T extends { name: string }>(
  entries: T[],
  filterQuery: string,
): T[] {
  const query = filterQuery.trim().toLowerCase();
  if (!query) return entries;
  return entries.filter((item) => item.name.toLowerCase().includes(query));
}

export function buildPathSegments(rawPath: string): PathSegment[] {
  if (!rawPath) return [{ label: '/', path: '/' }];
  const slashPath = rawPath.replace(/\\/g, '/');
  const isUnc = slashPath.startsWith('//');
  const trimmed = slashPath.replace(/\/+$/, '');
  const parts = trimmed.split('/').filter(Boolean);
  if (!parts.length) return [{ label: '/', path: '/' }];

  if (isUnc && parts.length >= 2) {
    const root = `//${parts[0]}/${parts[1]}`;
    const segments: PathSegment[] = [{ label: root, path: root }];
    let acc = root;
    for (let i = 2; i < parts.length; i += 1) {
      acc = `${acc}/${parts[i]}`;
      segments.push({ label: parts[i], path: acc });
    }
    return segments;
  }

  if (slashPath.startsWith('/')) {
    const segments: PathSegment[] = [{ label: '/', path: '/' }];
    let acc = '';
    for (const part of parts) {
      acc += `/${part}`;
      segments.push({ label: part, path: acc });
    }
    return segments;
  }

  const segments: PathSegment[] = [];
  let acc = '';
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    if (i === 0 && /^[A-Za-z]:$/.test(part)) {
      acc = `${part}/`;
      segments.push({ label: part, path: acc });
    } else {
      acc = !acc
        ? part
        : acc.endsWith('/')
          ? `${acc}${part}`
          : `${acc}/${part}`;
      segments.push({ label: part, path: acc });
    }
  }
  return segments;
}
