import React from 'react';

type FileKind =
  | 'drive'
  | 'folder'
  | 'image'
  | 'archive'
  | 'pdf'
  | 'word'
  | 'excel'
  | 'ppt'
  | 'code'
  | 'text'
  | 'media'
  | 'app'
  | 'cad'
  | 'generic';

const IMAGE_EXTS = new Set([
  'png',
  'jpg',
  'jpeg',
  'gif',
  'webp',
  'svg',
  'bmp',
  'ico',
  'heic',
  'tif',
  'tiff',
]);
const ARCHIVE_EXTS = new Set([
  'zip',
  'rar',
  '7z',
  'tar',
  'gz',
  'bz2',
  'xz',
  'tgz',
  'iso',
]);
const WORD_EXTS = new Set(['doc', 'docx', 'rtf', 'odt']);
const EXCEL_EXTS = new Set(['xls', 'xlsx', 'csv', 'ods']);
const PPT_EXTS = new Set(['ppt', 'pptx', 'odp']);
const CODE_EXTS = new Set([
  'ts',
  'tsx',
  'js',
  'jsx',
  'mjs',
  'cjs',
  'json',
  'yml',
  'yaml',
  'toml',
  'xml',
  'html',
  'htm',
  'css',
  'less',
  'scss',
  'py',
  'rs',
  'go',
  'java',
  'c',
  'cpp',
  'h',
  'hpp',
  'cs',
  'php',
  'rb',
  'sh',
  'ps1',
  'bat',
  'cmd',
  'sql',
]);
const TEXT_EXTS = new Set(['txt', 'md', 'log', 'ini', 'cfg', 'conf', 'env']);
const MEDIA_EXTS = new Set([
  'mp4',
  'mkv',
  'avi',
  'mov',
  'webm',
  'wmv',
  'flv',
  'mp3',
  'wav',
  'flac',
  'ogg',
  'm4a',
  'aac',
]);
const APP_EXTS = new Set([
  'exe',
  'msi',
  'dll',
  'sys',
  'dmg',
  'pkg',
  'deb',
  'rpm',
  'apk',
  'appimage',
]);
const CAD_EXTS = new Set(['dwg', 'dxf', 'rvt', 'skp', 'step', 'stp', 'iges']);

export function getFileExtension(name: string): string {
  const dot = name.lastIndexOf('.');
  if (dot <= 0 || dot === name.length - 1) return '';
  return name.slice(dot + 1).toLowerCase();
}

export function isDriveEntry(name: string, directory: boolean): boolean {
  return directory && /^[A-Za-z]:[\\/]?$/.test(name.trim());
}

function resolveFileKind(name: string, directory: boolean): FileKind {
  if (isDriveEntry(name, directory)) return 'drive';
  if (directory) return 'folder';
  const ext = getFileExtension(name);
  if (!ext) return 'generic';
  if (ext === 'pdf') return 'pdf';
  if (IMAGE_EXTS.has(ext)) return 'image';
  if (ARCHIVE_EXTS.has(ext)) return 'archive';
  if (WORD_EXTS.has(ext)) return 'word';
  if (EXCEL_EXTS.has(ext)) return 'excel';
  if (PPT_EXTS.has(ext)) return 'ppt';
  if (CODE_EXTS.has(ext)) return 'code';
  if (TEXT_EXTS.has(ext)) return 'text';
  if (MEDIA_EXTS.has(ext)) return 'media';
  if (APP_EXTS.has(ext)) return 'app';
  if (CAD_EXTS.has(ext)) return 'cad';
  return 'generic';
}

export function describeEntryType(
  name: string,
  directory: boolean,
  text: (key: string, fallback: string) => string,
): string {
  if (isDriveEntry(name, directory)) {
    return text('fileTypeDrive', 'Local disk');
  }
  if (directory) {
    return text('fileTypeFolder', 'File folder');
  }
  const ext = getFileExtension(name);
  if (!ext) {
    return text('fileTypeGeneric', 'File');
  }
  return text('fileTypeSuffix', '{ext} File').replace(
    '{ext}',
    ext.toUpperCase(),
  );
}

export function Win11FolderIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2.5 6.2C2.5 5.1 3.4 4.2 4.5 4.2H9.3C9.9 4.2 10.4 4.5 10.8 4.9L12.1 6.4H19.5C20.6 6.4 21.5 7.3 21.5 8.4V10H2.5V6.2Z"
        fill="#E09B1F"
      />
      <rect x="2" y="7.8" width="20" height="12.2" rx="2.3" fill="#F8C645" />
      <path
        d="M2 10.1C2 8.83 3.03 7.8 4.3 7.8H19.7C20.97 7.8 22 8.83 22 10.1V10.6H2V10.1Z"
        fill="#FFE38A"
        fillOpacity="0.65"
      />
      <path
        d="M2 17.8C2 19.02 2.98 20 4.2 20H19.8C21.02 20 22 19.02 22 17.8V18.4C22 19.5 21.1 20.4 20 20.4H4C2.9 20.4 2 19.5 2 18.4V17.8Z"
        fill="#D68E12"
        fillOpacity="0.45"
      />
    </svg>
  );
}

export function Win11DriveIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="2.5"
        y="6.5"
        width="19"
        height="11"
        rx="2.2"
        fill="#94A3B8"
        fillOpacity="0.28"
        stroke="#64748B"
        strokeWidth="1.4"
      />
      <rect x="4.5" y="13.5" width="15" height="2" rx="1" fill="#3B82F6" />
      <circle cx="17.5" cy="10.2" r="1.2" fill="#22C55E" />
    </svg>
  );
}

export function Win11PcIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="2.5"
        y="3.5"
        width="19"
        height="13.5"
        rx="2"
        fill="#3B82F6"
        fillOpacity="0.18"
        stroke="#2563EB"
        strokeWidth="1.6"
      />
      <path
        d="M8.5 20.5H15.5M12 17V20.5"
        stroke="#2563EB"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

const SHEET_BADGE: Record<
  Exclude<FileKind, 'drive' | 'folder' | 'archive'>,
  { accent: string; label?: string }
> = {
  image: { accent: '#0EA5E9', label: 'IMG' },
  pdf: { accent: '#EF4444', label: 'PDF' },
  word: { accent: '#2563EB', label: 'W' },
  excel: { accent: '#16A34A', label: 'X' },
  ppt: { accent: '#EA580C', label: 'P' },
  code: { accent: '#6366F1', label: '</>' },
  text: { accent: '#3B82F6' },
  media: { accent: '#9333EA', label: '▶' },
  app: { accent: '#0D9488', label: 'APP' },
  cad: { accent: '#DC2626', label: 'CAD' },
  generic: { accent: '#94A3B8' },
};

export function ExplorerEntryIcon({
  name,
  directory,
  size = 18,
}: {
  name: string;
  directory: boolean;
  size?: number;
}) {
  const kind = resolveFileKind(name, directory);
  if (kind === 'folder') return <Win11FolderIcon size={size} />;
  if (kind === 'drive') return <Win11DriveIcon size={size} />;
  if (kind === 'archive') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M2.5 6.2C2.5 5.1 3.4 4.2 4.5 4.2H9.3L11.5 6.4H19.5C20.6 6.4 21.5 7.3 21.5 8.4V10H2.5V6.2Z"
          fill="#C28127"
        />
        <rect x="2" y="7.8" width="20" height="12.2" rx="2.3" fill="#E4A94A" />
        <rect
          x="10.8"
          y="8.4"
          width="2.4"
          height="11"
          rx="1"
          fill="#FFFBEB"
          fillOpacity="0.85"
        />
        <path
          d="M11.2 10H12.8M11.2 12.2H12.8M11.2 14.4H12.8M11.2 16.6H12.8"
          stroke="#92400E"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  const badge = SHEET_BADGE[kind];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M5 3.8C5 2.8 5.8 2 6.8 2H14.2L19 6.8V20.2C19 21.2 18.2 22 17.2 22H6.8C5.8 22 5 21.2 5 20.2V3.8Z"
        fill="#FFFFFF"
        fillOpacity="0.92"
        stroke={badge.accent}
        strokeWidth="1.35"
      />
      <path
        d="M14 2.2V6.4C14 6.95 14.45 7.4 15 7.4H18.8"
        fill={badge.accent}
        fillOpacity="0.22"
        stroke={badge.accent}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {badge.label ? (
        <>
          <rect
            x="6.6"
            y="12.2"
            width="10.8"
            height="6.8"
            rx="1.6"
            fill={badge.accent}
          />
          <text
            x="12"
            y="17.1"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize={badge.label.length > 2 ? '5.4' : '6.4'}
            fontWeight="700"
            fontFamily="system-ui, sans-serif"
          >
            {badge.label}
          </text>
        </>
      ) : (
        <>
          <line
            x1="8"
            y1="11.5"
            x2="16"
            y2="11.5"
            stroke={badge.accent}
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeOpacity="0.7"
          />
          <line
            x1="8"
            y1="14.5"
            x2="16"
            y2="14.5"
            stroke={badge.accent}
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeOpacity="0.7"
          />
          <line
            x1="8"
            y1="17.5"
            x2="13.2"
            y2="17.5"
            stroke={badge.accent}
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeOpacity="0.7"
          />
        </>
      )}
    </svg>
  );
}
