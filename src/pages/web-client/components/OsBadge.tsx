import React from 'react';

export type OsKind =
  | 'windows'
  | 'macos'
  | 'ios'
  | 'linux'
  | 'android'
  | 'unknown';

export function detectOsKind(raw?: string): OsKind {
  if (!raw) return 'unknown';
  const value = raw.toLowerCase();
  if (
    value.includes('mac') ||
    value.includes('darwin') ||
    value.includes('osx') ||
    value.includes('os x')
  )
    return 'macos';
  if (
    /(^|[^a-z])ios([^a-z]|$)/.test(value) ||
    value.includes('iphone') ||
    value.includes('ipad')
  )
    return 'ios';
  if (value.includes('android')) return 'android';
  if (value.includes('windows') || /(^|[^a-z])win/.test(value))
    return 'windows';
  if (
    value.includes('linux') ||
    value.includes('ubuntu') ||
    value.includes('debian') ||
    value.includes('centos') ||
    value.includes('fedora') ||
    value.includes('arch') ||
    value.includes('alpine')
  )
    return 'linux';
  return 'unknown';
}

export function OsIcon({ os, size = 18 }: { os?: string; size?: number }) {
  const kind = detectOsKind(os);
  if (kind === 'windows') {
    return (
      <svg
        aria-hidden="true"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M3 5.5 10.8 4.4v7.1H3V5.5Zm8.9-1.25L21 3v8.5h-9.1V4.25ZM3 12.6h7.8v7L3 18.5v-5.9Zm8.9 0H21V21l-9.1-1.25V12.6Z" />
      </svg>
    );
  }
  if (kind === 'macos' || kind === 'ios') {
    return (
      <svg
        aria-hidden="true"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M16.6 12.6c0-2 1.6-3 1.7-3.1-.9-1.4-2.4-1.6-2.9-1.6-1.2-.1-2.4.7-3 .7-.6 0-1.6-.7-2.6-.7-1.3 0-2.6.8-3.3 2-1.4 2.4-.4 6 1 8 .7 1 1.5 2 2.5 2 1 0 1.4-.6 2.6-.6 1.2 0 1.5.6 2.6.6 1.1 0 1.8-1 2.4-2 .8-1.1 1.1-2.2 1.1-2.3 0 0-2.1-.8-2.1-3Zm-2-6.1c.6-.7.9-1.6.8-2.5-.8 0-1.8.5-2.4 1.2-.5.6-1 1.6-.8 2.5.9.1 1.8-.5 2.4-1.2Z" />
      </svg>
    );
  }
  if (kind === 'linux') {
    return (
      <svg
        aria-hidden="true"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="4" width="18" height="16" rx="3" />
        <path d="m7 9 3 3-3 3" />
        <path d="M12.5 15h4.5" />
      </svg>
    );
  }
  if (kind === 'android') {
    return (
      <svg
        aria-hidden="true"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6.5 11.5a5.5 5.5 0 0 1 11 0V17a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-5.5Z" />
        <path d="M9 5.5 7.5 3.5M15 5.5l1.5-2" />
        <circle cx="9.8" cy="10.2" r="0.8" fill="currentColor" stroke="none" />
        <circle cx="14.2" cy="10.2" r="0.8" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8M12 16v4" />
    </svg>
  );
}
