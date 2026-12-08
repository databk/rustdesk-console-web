/** @jest-environment jsdom */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, jest, test } from '@jest/globals';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import React from 'react';
import {
  describeEntryType,
  ExplorerEntryIcon,
  getFileExtension,
  isDriveEntry,
} from '../explorer-icons';
import { FileDialog } from '../toolbar';
import { ExplorerAddressBar } from './ExplorerAddressBar';
import { ExplorerEntryList, type ExplorerListEntry } from './ExplorerEntryList';
import {
  buildPathSegments,
  formatBytes,
  formatDuration,
} from './explorer-format';
import { FileAuthBanner } from './FileAuthBanner';
import {
  FileTransferStatus,
  formatTransferRate,
  recordTransferSample,
} from './FileTransferStatus';

const text = (_key: string, fallback: string) => fallback;

afterEach(() => {
  cleanup();
  jest.restoreAllMocks();
});

describe('explorer-format utilities', () => {
  test('formatBytes handles invalid, B, KiB, MiB, GiB ranges', () => {
    expect(formatBytes(undefined)).toBe('—');
    expect(formatBytes(-5)).toBe('—');
    expect(formatBytes(Number.NaN)).toBe('—');
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1536)).toBe('1.5 KiB');
    expect(formatBytes(2.5 * 1024 ** 2)).toBe('2.5 MiB');
    expect(formatBytes(1.25 * 1024 ** 3)).toBe('1.25 GiB');
  });

  test('formatDuration formats mm:ss, h:mm:ss, and non-finite values', () => {
    expect(formatDuration(Number.NaN)).toBe('00:00');
    expect(formatDuration(Number.POSITIVE_INFINITY)).toBe('00:00');
    expect(formatDuration(-3)).toBe('00:00');
    expect(formatDuration(5)).toBe('00:05');
    expect(formatDuration(125)).toBe('02:05');
    expect(formatDuration(3661)).toBe('1:01:01');
  });

  test('buildPathSegments handles POSIX, Windows, UNC, root, and relative paths', () => {
    expect(buildPathSegments('')).toEqual([{ label: '/', path: '/' }]);
    expect(buildPathSegments('/')).toEqual([{ label: '/', path: '/' }]);
    expect(buildPathSegments('\\\\')).toEqual([{ label: '/', path: '/' }]);
    expect(buildPathSegments('\\var\\log')).toEqual([
      { label: '/', path: '/' },
      { label: 'var', path: '/var' },
      { label: 'log', path: '/var/log' },
    ]);
    expect(buildPathSegments('\\\\fileserver\\public\\specs\\')).toEqual([
      { label: '//fileserver/public', path: '//fileserver/public' },
      { label: 'specs', path: '//fileserver/public/specs' },
    ]);
    expect(buildPathSegments('/home/alice/docs/')).toEqual([
      { label: '/', path: '/' },
      { label: 'home', path: '/home' },
      { label: 'alice', path: '/home/alice' },
      { label: 'docs', path: '/home/alice/docs' },
    ]);
    expect(buildPathSegments('C:\\Users\\Alice\\Desktop\\')).toEqual([
      { label: 'C:', path: 'C:/' },
      { label: 'Users', path: 'C:/Users' },
      { label: 'Alice', path: 'C:/Users/Alice' },
      { label: 'Desktop', path: 'C:/Users/Alice/Desktop' },
    ]);
    expect(buildPathSegments('C:/')).toEqual([{ label: 'C:', path: 'C:/' }]);
    expect(buildPathSegments('docs/specs')).toEqual([
      { label: 'docs', path: 'docs' },
      { label: 'specs', path: 'docs/specs' },
    ]);
  });
});

describe('explorer-icons classification', () => {
  test('getFileExtension and isDriveEntry handle edge cases', () => {
    expect(getFileExtension('report.PDF')).toBe('pdf');
    expect(getFileExtension('archive.tar.gz')).toBe('gz');
    expect(getFileExtension('.bashrc')).toBe('');
    expect(getFileExtension('Makefile')).toBe('');
    expect(getFileExtension('trailing.')).toBe('');

    expect(isDriveEntry('C:', true)).toBe(true);
    expect(isDriveEntry('D:\\', true)).toBe(true);
    expect(isDriveEntry('C:/', true)).toBe(true);
    expect(isDriveEntry('C:', false)).toBe(false);
    expect(isDriveEntry('Documents', true)).toBe(false);
  });

  test('describeEntryType and ExplorerEntryIcon cover major categories', () => {
    expect(describeEntryType('C:', true, text)).toBe('Local disk');
    expect(describeEntryType('Projects', true, text)).toBe('File folder');
    expect(describeEntryType('README', false, text)).toBe('File');
    expect(describeEntryType('blueprint.dwg', false, text)).toBe('DWG File');
    expect(describeEntryType('budget.xlsx', false, text)).toBe('XLSX File');

    const samples: Array<[string, boolean]> = [
      ['C:', true],
      ['Folder', true],
      ['doc.pdf', false],
      ['pic.png', false],
      ['pack.zip', false],
      ['spec.docx', false],
      ['sheet.xlsx', false],
      ['deck.pptx', false],
      ['app.ts', false],
      ['notes.md', false],
      ['clip.mp4', false],
      ['setup.exe', false],
      ['plan.dwg', false],
      ['README', false],
    ];
    for (const [name, directory] of samples) {
      const { container, unmount } = render(
        <ExplorerEntryIcon name={name} directory={directory} size={18} />,
      );
      const svg = container.querySelector('svg');
      expect(svg).toBeTruthy();
      expect(svg?.getAttribute('aria-hidden')).toBe('true');
      unmount();
    }
  });
});

describe('ExplorerAddressBar', () => {
  test('renders breadcrumbs, switches to edit mode, submits on Enter, and exits on Escape or disable', () => {
    const onDraftChange = jest.fn();
    const onSubmit = jest.fn<() => void>();
    const onNavigateSegment = jest.fn();
    const segments = buildPathSegments('C:/Users/Alice');

    const { rerender } = render(
      <ExplorerAddressBar
        ariaLabel="Remote directory"
        breadcrumbsLabel="Remote path breadcrumbs"
        path="C:/Users/Alice"
        draft="C:/Users/Alice"
        disabled={false}
        segments={segments}
        onDraftChange={onDraftChange}
        onSubmit={onSubmit}
        onNavigateSegment={onNavigateSegment}
        openLabel="Open"
        editLabel="Edit path"
      />,
    );

    const nav = screen.getByRole('navigation', {
      name: 'Remote path breadcrumbs',
    });
    expect(nav).toBeTruthy();
    const input = screen.getByLabelText('Remote directory');
    expect(input.getAttribute('tabindex')).toBe('-1');
    fireEvent.click(screen.getByRole('button', { name: 'Users' }));
    expect(onNavigateSegment).toHaveBeenCalledWith('C:/Users');

    const editButtons = screen.getAllByRole('button', { name: 'Edit path' });
    fireEvent.click(editButtons[editButtons.length - 1]);
    expect(
      screen.queryByRole('navigation', { name: 'Remote path breadcrumbs' }),
    ).toBeNull();
    expect(input.getAttribute('tabindex')).toBe('0');

    // Focusing Open button inside the address bar keeps edit mode open
    const openBtn = screen.getByRole('button', { name: 'Open' });
    fireEvent.blur(input, { relatedTarget: openBtn });
    expect(screen.getByRole('button', { name: 'Open' })).toBeTruthy();

    fireEvent.change(input, { target: { value: 'D:/Work' } });
    expect(onDraftChange).toHaveBeenCalledWith('D:/Work');

    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole('navigation', { name: 'Remote path breadcrumbs' }),
    ).toBeTruthy();

    // Re-enter edit mode via focus and exit via Escape (reverting draft to path)
    fireEvent.focus(input);
    expect(
      screen.queryByRole('navigation', { name: 'Remote path breadcrumbs' }),
    ).toBeNull();
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(onDraftChange).toHaveBeenLastCalledWith('C:/Users/Alice');
    expect(
      screen.getByRole('navigation', { name: 'Remote path breadcrumbs' }),
    ).toBeTruthy();

    // Re-enter edit mode and verify disabled automatically exits edit mode
    fireEvent.focus(input);
    rerender(
      <ExplorerAddressBar
        ariaLabel="Remote directory"
        breadcrumbsLabel="Remote path breadcrumbs"
        path="C:/Users/Alice"
        draft="C:/Users/Alice"
        disabled={true}
        segments={segments}
        onDraftChange={onDraftChange}
        onSubmit={onSubmit}
        onNavigateSegment={onNavigateSegment}
        openLabel="Open"
        editLabel="Edit path"
      />,
    );
    expect(
      screen.getByRole('navigation', { name: 'Remote path breadcrumbs' }),
    ).toBeTruthy();
  });

  test('keeps edit mode and focus when onSubmit rejects invalid path, blurs on success', () => {
    const onSubmit = jest
      .fn<() => boolean>()
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true);
    const segments = buildPathSegments('C:/Users/Alice');

    render(
      <ExplorerAddressBar
        ariaLabel="Remote directory"
        breadcrumbsLabel="Remote path breadcrumbs"
        path="C:/Users/Alice"
        draft="not-a-valid-path"
        disabled={false}
        segments={segments}
        onDraftChange={jest.fn()}
        onSubmit={onSubmit}
        onNavigateSegment={jest.fn()}
        openLabel="Open"
        editLabel="Edit path"
      />,
    );

    const input = screen.getByLabelText('Remote directory') as HTMLInputElement;
    fireEvent.focus(input);
    input.focus();
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });
    fireEvent.keyUp(input, { key: 'Enter', code: 'Enter' });

    // Validation failed: stays in edit mode with input focused
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByRole('navigation', { name: 'Remote path breadcrumbs' }),
    ).toBeNull();
    expect(document.activeElement).toBe(input);

    // Next submit succeeds: exits edit mode and releases focus from hidden input
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });
    fireEvent.keyUp(input, { key: 'Enter', code: 'Enter' });
    expect(onSubmit).toHaveBeenCalledTimes(2);
    expect(
      screen.getByRole('navigation', { name: 'Remote path breadcrumbs' }),
    ).toBeTruthy();
    expect(document.activeElement).not.toBe(input);
  });

  test('async invalid-path submit restores edit mode and focus after disabled toggles false -> true -> false', async () => {
    let resolveNav!: (ok: boolean) => void;
    const onSubmit = jest.fn(
      () =>
        new Promise<boolean>((resolve) => {
          resolveNav = resolve;
        }),
    );
    const segments = buildPathSegments('/root/docs');
    const rafSpy = jest
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((cb) => {
        cb(0);
        return 1;
      });
    try {
      const baseProps = {
        ariaLabel: 'Local path',
        breadcrumbsLabel: 'Local path breadcrumbs',
        path: '/root/docs',
        draft: '/bad/path',
        segments,
        onDraftChange: jest.fn(),
        onSubmit,
        onNavigateSegment: jest.fn(),
        openLabel: 'Open',
        editLabel: 'Edit path',
      };
      const { rerender } = render(
        <ExplorerAddressBar {...baseProps} disabled={false} />,
      );
      const input = screen.getByLabelText('Local path') as HTMLInputElement;
      fireEvent.focus(input);
      input.focus();
      fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });
      fireEvent.keyUp(input, { key: 'Enter', code: 'Enter' });
      expect(onSubmit).toHaveBeenCalledTimes(1);

      // Loading starts -> disabled flips true and browser blurs disabled input
      rerender(<ExplorerAddressBar {...baseProps} disabled={true} />);
      fireEvent.blur(input, { relatedTarget: null });

      // Async navigate fails and loading finishes
      await act(async () => {
        resolveNav(false);
        await Promise.resolve();
      });
      rerender(<ExplorerAddressBar {...baseProps} disabled={false} />);

      // Edit mode and input focus must be restored for correction
      expect(
        screen.queryByRole('navigation', { name: 'Local path breadcrumbs' }),
      ).toBeNull();
      expect(document.activeElement).toBe(input);
    } finally {
      rafSpy.mockRestore();
    }
  });

  test('Escape cancels editing without bubbling to parent dialog even when Open button is focused', () => {
    const parentEscape = jest.fn();
    const onDraftChange = jest.fn();
    const segments = buildPathSegments('C:/Users/Alice');

    render(
      <div
        onKeyDown={(event) => {
          if (event.key === 'Escape') parentEscape();
        }}
      >
        <ExplorerAddressBar
          ariaLabel="Remote directory"
          breadcrumbsLabel="Remote path breadcrumbs"
          path="C:/Users/Alice"
          draft="C:/missing"
          disabled={false}
          segments={segments}
          onDraftChange={onDraftChange}
          onSubmit={jest.fn<() => void>()}
          onNavigateSegment={jest.fn()}
          openLabel="Open"
          editLabel="Edit path"
        />
      </div>,
    );

    const input = screen.getByLabelText('Remote directory') as HTMLInputElement;
    fireEvent.focus(input);
    const openBtn = screen.getByRole('button', { name: 'Open' });
    openBtn.focus();
    fireEvent.keyDown(openBtn, { key: 'Escape' });

    expect(parentEscape).not.toHaveBeenCalled();
    expect(onDraftChange).toHaveBeenLastCalledWith('C:/Users/Alice');
    expect(
      screen.getByRole('navigation', { name: 'Remote path breadcrumbs' }),
    ).toBeTruthy();

    // Outside edit mode, Escape still reaches parent dialog
    fireEvent.keyDown(screen.getByRole('button', { name: 'Alice' }), {
      key: 'Escape',
    });
    expect(parentEscape).toHaveBeenCalledTimes(1);
  });
});

describe('ExplorerEntryList', () => {
  const entries: ExplorerListEntry[] = [
    { name: 'Projects', directory: true, path: '/Projects' },
    { name: 'report.pdf', directory: false, path: '/report.pdf', size: 2048 },
    { name: 'notes.txt', directory: false, path: '/notes.txt', size: 120 },
  ];

  test('filters rows, preserves header/list data contracts, and shows footer summary', () => {
    const onSelect = jest.fn();
    const onOpenDirectory = jest.fn();
    const { container, rerender } = render(
      <ExplorerEntryList
        pane="remote"
        entries={entries}
        filterQuery=""
        selectedPath="/report.pdf"
        allowed={true}
        loading={false}
        emptyMessage="Empty"
        listAriaLabel="Remote files"
        onSelect={onSelect}
        onOpenDirectory={onOpenDirectory}
        text={text}
      />,
    );

    expect(container.querySelector('[data-file-header="remote"]')).toBeTruthy();
    expect(container.querySelector('[data-file-list="remote"]')).toBeTruthy();
    expect(screen.getByText('3 items')).toBeTruthy();
    expect(screen.getByText('1 item selected · 2.0 KiB')).toBeTruthy();
    expect(screen.getByText('PDF File')).toBeTruthy();

    const dirBtn = screen.getByRole('button', { name: 'Projects' });
    fireEvent.click(dirBtn);
    expect(onSelect).toHaveBeenCalledWith('/Projects');
    fireEvent.doubleClick(dirBtn);
    expect(onOpenDirectory).toHaveBeenCalledWith(entries[0]);
    fireEvent.keyDown(dirBtn, { key: 'Enter' });
    expect(onOpenDirectory).toHaveBeenCalledTimes(2);

    rerender(
      <ExplorerEntryList
        pane="remote"
        entries={entries}
        filterQuery="NOTE"
        selectedPath="/report.pdf"
        allowed={true}
        loading={false}
        emptyMessage="Empty"
        listAriaLabel="Remote files"
        onSelect={onSelect}
        onOpenDirectory={onOpenDirectory}
        text={text}
      />,
    );
    expect(screen.getByText('1 item')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'report.pdf' })).toBeNull();
    expect(screen.getByRole('button', { name: 'notes.txt' })).toBeTruthy();

    rerender(
      <ExplorerEntryList
        pane="remote"
        entries={entries}
        filterQuery="no-such-file"
        selectedPath="/report.pdf"
        allowed={true}
        loading={false}
        emptyMessage="Empty"
        listAriaLabel="Remote files"
        onSelect={onSelect}
        onOpenDirectory={onOpenDirectory}
        text={text}
      />,
    );
    expect(screen.getByText('No matching items')).toBeTruthy();
    expect(screen.getByText('0 items')).toBeTruthy();
  });

  test('renders choose-local CTA when showChooseLocal is true and empty', () => {
    const onChooseLocal = jest.fn();
    render(
      <ExplorerEntryList
        pane="local"
        entries={[]}
        filterQuery=""
        allowed={true}
        loading={false}
        showChooseLocal={true}
        emptyMessage="No folder"
        listAriaLabel="Local files"
        onSelect={jest.fn()}
        onOpenDirectory={jest.fn()}
        onChooseLocal={onChooseLocal}
        text={text}
      />,
    );
    const btn = screen.getByRole('button', { name: 'Choose a local folder' });
    fireEvent.click(btn);
    expect(onChooseLocal).toHaveBeenCalledTimes(1);
  });
});

describe('FileTransferStatus & FileAuthBanner', () => {
  test('formatTransferRate computes windowed speed/ETA and drops stale ETA on stall', () => {
    const base = {
      id: 1,
      direction: 'upload' as const,
      name: 'demo.bin',
      transferred: 2 * 1024 ** 2,
      total: 10 * 1024 ** 2,
      phase: 'transferring' as const,
    };
    const samples = [
      { at: 0, bytes: 0 },
      { at: 2000, bytes: 2 * 1024 ** 2 },
    ];
    expect(formatTransferRate(base, [], 2000)).toBe('');
    expect(formatTransferRate(base, [{ at: 1900, bytes: 0 }], 2000)).toBe('');
    expect(
      formatTransferRate({ ...base, phase: 'waiting' }, samples, 2000),
    ).toBe('');
    expect(formatTransferRate(base, samples, 2000)).toBe(
      ' · 1.0 MiB/s · 00:08',
    );
    // Stalled >= 2s with no new bytes: reports 0 B/s without frozen ETA
    expect(formatTransferRate(base, samples, 4100)).toBe(' · 0 B/s');

    // High-throughput LAN transfer (60 × 128 KiB chunks in 600 ms = ~12.5 MiB/s)
    // retains a full window instead of evicting the anchor under 250 ms
    let lanSamples = recordTransferSample([], 0, 0);
    for (let i = 1; i <= 60; i += 1) {
      lanSamples = recordTransferSample(lanSamples, i * 10, i * 128 * 1024);
    }
    expect(lanSamples.length).toBeLessThanOrEqual(8);
    expect(
      formatTransferRate(
        {
          ...base,
          transferred: 60 * 128 * 1024,
          total: 200 * 128 * 1024,
        },
        lanSamples,
        600,
      ),
    ).toMatch(/MiB\/s · 00:01/);
  });

  test('FileTransferStatus updates stalled transfer via internal timer and cleans up', () => {
    jest.useFakeTimers();
    let now = 1000;
    const perfSpy = jest
      .spyOn(performance, 'now')
      .mockImplementation(() => now);
    try {
      const common = {
        busy: true,
        choosing: false,
        onCancelTransfer: jest.fn(),
        onResolveRemoteConflict: jest.fn(),
        onKeepLocalConflict: jest.fn(),
        onOverwriteLocalConflict: jest.fn(),
        text,
      };
      const { rerender, unmount } = render(
        <FileTransferStatus
          {...common}
          progress={{
            id: 9,
            direction: 'upload',
            name: 'video.mp4',
            transferred: 0,
            total: 10 * 1024 ** 2,
            phase: 'transferring',
          }}
        />,
      );
      now = 2000;
      rerender(
        <FileTransferStatus
          {...common}
          progress={{
            id: 9,
            direction: 'upload',
            name: 'video.mp4',
            transferred: 2 * 1024 ** 2,
            total: 10 * 1024 ** 2,
            phase: 'transferring',
          }}
        />,
      );
      expect(screen.getByText(/2\.0 MiB\/s · 00:04/)).toBeTruthy();

      // Transfer stalls: timer advances without new progress updates
      act(() => {
        now = 4500;
        jest.advanceTimersByTime(2500);
      });
      expect(screen.getByText(/0 B\/s/)).toBeTruthy();
      expect(screen.queryByText(/00:04/)).toBeNull();
      unmount();
    } finally {
      perfSpy.mockRestore();
      jest.useRealTimers();
    }
  });

  test('FileDialog prevents browser file navigation on accidental header drop', () => {
    render(
      <FileDialog
        open={true}
        target="283818172"
        onClose={jest.fn()}
        text={text}
      >
        <div>body</div>
      </FileDialog>,
    );
    const dialog = screen.getByRole('dialog');
    const dragOverEvent = new Event('dragover', {
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(dragOverEvent, 'dataTransfer', {
      value: { types: ['Files'], dropEffect: 'copy' },
    });
    dialog.dispatchEvent(dragOverEvent);
    expect(dragOverEvent.defaultPrevented).toBe(true);
    expect(
      (dragOverEvent as unknown as { dataTransfer: { dropEffect: string } })
        .dataTransfer.dropEffect,
    ).toBe('none');

    const dropEvent = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(dropEvent, 'dataTransfer', {
      value: { types: ['Files'], files: [new File(['x'], 'a.txt')] },
    });
    dialog.dispatchEvent(dropEvent);
    expect(dropEvent.defaultPrevented).toBe(true);
  });

  test('FileTransferStatus renders progress, cancel, and conflict controls', () => {
    const onCancel = jest.fn();
    const onResolveRemote = jest.fn();
    const onKeepLocal = jest.fn();
    const onOverwriteLocal = jest.fn();
    render(
      <FileTransferStatus
        progress={{
          id: 7,
          direction: 'upload',
          name: 'bundle.zip',
          transferred: 512,
          total: 1024,
          phase: 'conflict',
        }}
        busy={true}
        choosing={false}
        localConflictName="local.zip"
        onCancelTransfer={onCancel}
        onResolveRemoteConflict={onResolveRemote}
        onKeepLocalConflict={onKeepLocal}
        onOverwriteLocalConflict={onOverwriteLocal}
        text={text}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cancel transfer' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Keep remote file' }));
    expect(onResolveRemote).toHaveBeenCalledWith(7, false);
    fireEvent.click(
      screen.getByRole('button', { name: 'Overwrite remote file' }),
    );
    expect(onResolveRemote).toHaveBeenCalledWith(7, true);
    fireEvent.click(screen.getByRole('button', { name: 'Keep local file' }));
    expect(onKeepLocal).toHaveBeenCalledTimes(1);
    fireEvent.click(
      screen.getByRole('button', { name: 'Overwrite local file' }),
    );
    expect(onOverwriteLocal).toHaveBeenCalledTimes(1);
  });

  test('FileAuthBanner renders 2FA error state and password prompt', () => {
    const onSubmitTwoFactor = jest.fn();
    const onShowPassword = jest.fn();
    const { rerender } = render(
      <FileAuthBanner
        state="twoFactor"
        error="twoFactor"
        twoFactorCode="123456"
        onTwoFactorCodeChange={jest.fn()}
        onSubmitTwoFactor={onSubmitTwoFactor}
        passwordEntry={false}
        onShowPasswordEntry={onShowPassword}
        password=""
        onPasswordChange={jest.fn()}
        onSubmitPassword={jest.fn()}
        onCancel={jest.fn()}
        text={text}
      />,
    );
    expect(screen.getByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Verify' }));
    expect(onSubmitTwoFactor).toHaveBeenCalledTimes(1);

    rerender(
      <FileAuthBanner
        state="awaitingApproval"
        error=""
        twoFactorCode=""
        onTwoFactorCodeChange={jest.fn()}
        onSubmitTwoFactor={onSubmitTwoFactor}
        passwordEntry={false}
        onShowPasswordEntry={onShowPassword}
        password=""
        onPasswordChange={jest.fn()}
        onSubmitPassword={jest.fn()}
        onCancel={jest.fn()}
        text={text}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Use password' }));
    expect(onShowPassword).toHaveBeenCalledTimes(1);
  });

  test('compiled Less stylesheets preserve forward address-bar hiding, non-shrinking HUD cards, and bounded 2FA scroll', async () => {
    const less = require('less') as {
      render: (
        input: string,
        options: { filename: string },
      ) => Promise<{ css: string }>;
    };
    const stylesDir = join(__dirname, '..', 'styles');
    const explorerPath = join(stylesDir, 'file-explorer.less');
    const qualityPath = join(stylesDir, 'quality-monitor.less');

    const { css: explorerCss } = await less.render(
      readFileSync(explorerPath, 'utf8'),
      { filename: explorerPath },
    );
    expect(explorerCss).toMatch(
      /\.filePicker\s+\.explorerAddressBar\[data-editing=['"]false['"]\]\s+\.explorerAddressInput\s*\{[^}]*opacity:\s*0;[^}]*pointer-events:\s*none;/,
    );
    expect(explorerCss).not.toMatch(
      /\.explorerAddressBar\[data-editing=['"]false['"]\]\s+\.filePicker/,
    );
    expect(explorerCss).toMatch(
      /\.filePicker\s+\.fileAuthentication\s*\{[^}]*max-height:\s*min\(100%,\s*max\(55%,\s*160px\)\);[^}]*overflow-y:\s*auto;/,
    );
    // Verify Less kept `.filePicker` inside every `@container` block
    const containerBlocks =
      explorerCss.match(/@container\s+[^{]+\{[\s\S]*?\n\}/g) || [];
    expect(containerBlocks.length).toBeGreaterThanOrEqual(4);
    for (const block of containerBlocks) {
      expect(block).toContain('.filePicker');
    }

    const { css: qualityCss } = await less.render(
      readFileSync(qualityPath, 'utf8'),
      { filename: qualityPath },
    );
    expect(qualityCss).toMatch(
      /\.qualityContent\s*>\s*\*\s*\{[^}]*flex-shrink:\s*0;/,
    );
  });
});
