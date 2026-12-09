import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  ArrowUpOutlined,
  DownloadOutlined,
  FolderOpenOutlined,
  ReloadOutlined,
  SearchOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import { Button, Input } from 'antd';
import { ExplorerAddressBar } from './components/ExplorerAddressBar';
import { ExplorerEntryList } from './components/ExplorerEntryList';
import { FileAuthBanner } from './components/FileAuthBanner';
import { FileTransferStatus } from './components/FileTransferStatus';
import {
  buildPathSegments,
  filterExplorerEntries,
} from './components/explorer-format';
import { Win11FolderIcon, Win11PcIcon } from './explorer-icons';
import styles from './styles/file-explorer.less';
import { safePath } from '@/features/web-client/files/transfer';
import {
  LocalDirectory,
  directoryDownload,
  LocalFileConflict,
  localDirectorySupported,
  type LocalDirectoryView,
  type LocalDirectoryHandle,
} from '@/features/web-client/files/local-directory';
import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { GrantLifecycle } from '@/features/web-client/core/grant-lifecycle';
import {
  createWebClientFileSession,
  endWebClientSession,
  reportWebClientEvent,
  webClientHttpStatus,
  handleWebClientAuthError,
} from '@/services/rustdesk-console/webClient';
import type { KxVersion } from '@/features/web-client/core/crypto';
import type { SessionState } from '@/features/web-client/core/session';
import {
  chooseDownload,
  type DownloadSink,
} from '@/features/web-client/files/download';
import type {
  FileCommand,
  FileProgress,
  RemoteEntry,
} from '@/features/web-client/files/transfer';
import type {
  SessionCommand,
  WorkerEvent,
} from '@/features/web-client/worker/contract';

type FileWorkerEvent = Extract<WorkerEvent, { fileGeneration: number }>;
const FILE_OPERATION_ERRORS = new Set([
  'files',
  'localFiles',
  'filePath',
  'fileSaveBlocked',
  'fileSaveDenied',
]);
export function fileErrorMessage(
  code: string,
  text: (key: string, fallback: string) => string,
) {
  const fallback =
    code === 'fileSaveBlocked'
      ? 'The browser blocked the save dialog. Click Save to this computer directly to try again.'
      : code === 'fileSaveDenied'
        ? 'Local file write access was denied. Choose a save location again and allow access.'
        : code === 'localFiles'
          ? 'Local folder access failed. Choose a folder again, or use upload and download.'
          : 'File operation failed or was denied. Try again.';
  return text(`error.${code}`, fallback);
}
export interface FilePanelStatus {
  state: SessionState;
  legacy: boolean;
  error: string;
  busy: boolean;
}
export interface FilePanelHandle {
  handle(event: FileWorkerEvent): void;
  dispose(): void;
  connect(): void;
  disconnect(): void;
}
export const FilePanel = forwardRef<
  FilePanelHandle,
  {
    enabled: boolean;
    parentGuid?: string;
    open?: boolean;
    onStatusChange?: (status: FilePanelStatus) => void;
    post: (command: SessionCommand) => void;
    text: (key: string, fallback: string) => string;
  }
>(function FilePanel(
  { enabled, parentGuid, open = false, post, text, onStatusChange },
  ref,
) {
  const [state, setState] = useState<SessionState>('idle');
  const [password, setPassword] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [passwordEntry, setPasswordEntry] = useState(false);
  const [security, setSecurity] = useState<KxVersion>();
  const [error, setError] = useState('');
  const [path, setPath] = useState('');
  const [draftPath, setDraftPath] = useState('');
  const [browsing, setBrowsing] = useState(false);
  const [selectedPath, setSelectedPath] = useState<string>();
  const [entries, setEntries] = useState<RemoteEntry[]>([]);
  const [progress, setProgress] = useState<FileProgress>();
  const [choosing, setChoosing] = useState(false);
  const [localFilter, setLocalFilter] = useState('');
  const [remoteFilter, setRemoteFilter] = useState('');
  const [remoteDropActive, setRemoteDropActive] = useState(false);
  const remotePathRef = useRef('');
  const localPathRef = useRef('');
  const pendingBrowse = useRef<((ok: boolean) => void) | undefined>(undefined);
  const settleBrowse = (ok: boolean) => {
    const resolve = pendingBrowse.current;
    pendingBrowse.current = undefined;
    resolve?.(ok);
  };
  const uploadInput = useRef<HTMLInputElement>(null);
  const uploadTarget = useRef<
    { path: string; generation: number; operation: number } | undefined
  >(undefined);
  const local = useRef(new LocalDirectory());
  const [localView, setLocalView] = useState<LocalDirectoryView>();
  const [localDraft, setLocalDraft] = useState('/');
  const [localSelected, setLocalSelected] = useState<string>();
  const [localLoading, setLocalLoading] = useState(false);
  const [localError, setLocalError] = useState(false);
  const localEpoch = useRef(0);
  const [localConflict, setLocalConflict] = useState<{
    entry: RemoteEntry;
    target: LocalDirectoryHandle;
    epoch: number;
    fileGeneration: number;
  }>();
  const downloadTarget = useRef<LocalDirectoryHandle | undefined>(undefined);
  const activeJob = useRef<number | undefined>(undefined);
  const generation = useRef(0);
  const grant = useRef(new GrantLifecycle(endWebClientSession));
  const requesting = useRef(false);
  const context = useRef({ enabled, parentGuid });
  context.current = { enabled, parentGuid };
  const auditJobs = useRef(
    new Map<
      number,
      {
        name: string;
        size: number;
        direction: 'upload' | 'download';
        finished?: boolean;
      }
    >(),
  );
  const reportAuth = (
    event: 'remote_auth_succeeded' | 'remote_auth_failed',
  ) => {
    const guid = grant.current.current()?.sessionGuid;
    if (guid) void reportWebClientEvent(guid, { event }).catch(() => {});
  };
  const operation = useRef(0);
  const sink = useRef<DownloadSink | undefined>(undefined);
  const connected = state === 'connected';
  const clearOperationError = () =>
    setError((current) => (FILE_OPERATION_ERRORS.has(current) ? '' : current));
  const busy =
    choosing ||
    !!localConflict ||
    (!!progress &&
      !['done', 'skipped', 'cancelled', 'error'].includes(progress.phase));
  useEffect(() => {
    onStatusChange?.({
      state,
      legacy: security === 0 && !['idle', 'closed', 'failed'].includes(state),
      error: error || (localError ? 'localFiles' : ''),
      busy,
    });
  }, [state, security, error, localError, busy, onStatusChange]);
  const command = (value: FileCommand) =>
    post({
      type: 'files-command',
      command: value,
      fileGeneration: generation.current,
    });
  const abortSink = () => {
    activeJob.current = undefined;
    downloadTarget.current = undefined;
    setLocalConflict(undefined);
    ++operation.current;
    uploadTarget.current = undefined;
    const current = sink.current;
    sink.current = undefined;
    if (current) void current.abort().catch(() => {});
    setChoosing(false);
  };
  const resetRemote = () => {
    settleBrowse(false);
    abortSink();
    remotePathRef.current = '';
    setState('closed');
    setPassword('');
    setTwoFactorCode('');
    setPasswordEntry(false);
    setSecurity(undefined);
    setEntries([]);
    setProgress(undefined);
    setPath('');
    setDraftPath('');
    setRemoteFilter('');
    setRemoteDropActive(false);
    setSelectedPath(undefined);
    setBrowsing(false);
  };
  const dispose = () => {
    // 撤权/父会话清理后，已排队的旧文件事件不得恢复状态。
    if (generation.current) {
      post({ type: 'files-disconnect', fileGeneration: generation.current });
      ++generation.current;
    }
    requesting.current = false;
    grant.current.cancel();
    auditJobs.current.clear();
    resetRemote();
    local.current.dispose();
    localPathRef.current = '';
    ++localEpoch.current;
    setLocalView(undefined);
    setLocalDraft('/');
    setLocalFilter('');
    setLocalSelected(undefined);
    setLocalError(false);
    setLocalLoading(false);
  };
  const refreshLocal = (afterTransfer = false) => {
    const view = local.current.current();
    if (view) void navigateLocal(view.path, afterTransfer);
  };
  useImperativeHandle(ref, () => ({
    dispose,
    connect: startConnection,
    disconnect: disconnectFiles,
    handle(event) {
      if (event.fileGeneration !== generation.current) return;
      if (event.type === 'files-auth') {
        reportAuth(
          event.succeeded ? 'remote_auth_succeeded' : 'remote_auth_failed',
        );
      } else if (event.type === 'files-state') {
        setState(event.state);
        if (event.state === 'closed' || event.state === 'failed') {
          resetRemote();
          setState(event.state);
          grant.current.cancel();
          requesting.current = false;
        }
        if (event.state === 'connected') {
          setPassword('');
          setTwoFactorCode('');
          setPasswordEntry(false);
        }
      } else if (event.type === 'files-security') setSecurity(event.kxVersion);
      else if (event.type === 'files-error') {
        if (event.code === 'authorization' || event.code === 'sessionExpired')
          handleWebClientAuthError({
            response: { status: event.code === 'sessionExpired' ? 401 : 403 },
          });
        setBrowsing(false);
        setError(event.code);
        if (event.code === 'password') setPasswordEntry(true);
        settleBrowse(false);
        abortSink();
      } else if (event.type === 'files-event') {
        const data = event.event;
        if (data.type === 'directory') {
          if (remotePathRef.current !== data.path) setRemoteFilter('');
          remotePathRef.current = data.path;
          setPath(data.path);
          setDraftPath(data.path);
          setSelectedPath(undefined);
          setBrowsing(false);
          setError('');
          setEntries(data.entries);
          settleBrowse(true);
        } else if (data.type === 'error') {
          setBrowsing(false);
          setError('files');
          settleBrowse(false);
          abortSink();
        } else if (data.type === 'progress') {
          const item = data.progress;
          const guid = grant.current.current()?.sessionGuid;
          const terminal = ['done', 'error', 'cancelled', 'skipped'].includes(
            item.phase,
          );
          const name = item.name.split(/[\\/]/).at(-1) || '';
          const validMetadata =
            name.length > 0 &&
            name.length <= 255 &&
            Number.isSafeInteger(item.total) &&
            item.total >= 0 &&
            item.total <= 16 * 1024 ** 3;
          if (
            guid &&
            validMetadata &&
            !auditJobs.current.has(item.id) &&
            auditJobs.current.size < 64
          ) {
            auditJobs.current.set(item.id, {
              name,
              size: item.total,
              direction: item.direction,
            });
            void reportWebClientEvent(guid, {
              event: 'file_started',
              fileName: name,
              size: item.total,
              direction: item.direction,
            }).catch(() => {});
          }
          const job = auditJobs.current.get(item.id);
          if (guid && terminal && job && !job.finished) {
            job.finished = true;
            void reportWebClientEvent(guid, {
              event: item.phase === 'done' ? 'file_completed' : 'file_failed',
              fileName: job.name,
              size: job.size,
              direction: job.direction,
            }).catch(() => {});
          }
          setChoosing(false);
          if (data.progress.phase === 'waiting')
            activeJob.current = data.progress.id;
          setProgress(data.progress);
          if (data.progress.phase === 'done') {
            clearOperationError();
            if (
              data.progress.direction === 'download' &&
              downloadTarget.current === local.current.current()?.handle
            )
              refreshLocal(true);
          }
          if (['cancelled', 'error', 'skipped'].includes(data.progress.phase))
            abortSink();
        } else {
          if (data.id !== activeJob.current) return;
          const current = sink.current;
          const epoch = operation.current;
          const fileGeneration = generation.current;
          void (async () => {
            let ok = false;
            try {
              if (!current) throw new Error();
              if (data.type === 'chunk') await current.write(data.bytes);
              else await current.close();
              ok = true;
            } catch {
              // 失败也先核对任务归属，旧写流不能取消后续下载。
            }
            if (
              fileGeneration === generation.current &&
              epoch === operation.current &&
              data.id === activeJob.current
            ) {
              post({
                type: 'files-command',
                fileGeneration,
                command: {
                  type: 'consumed',
                  id: data.id,
                  sequence: data.sequence,
                  ok,
                },
              });
              if (!ok) {
                setError('files');
                abortSink();
              } else if (data.type === 'download-done') {
                sink.current = undefined;
                activeJob.current = undefined;
                if (downloadTarget.current === local.current.current()?.handle)
                  refreshLocal(true);
                downloadTarget.current = undefined;
              }
            }
          })();
        }
      }
    },
  }));
  useEffect(() => {
    if (!enabled) {
      dispose();
    }
    return () => {
      const current = sink.current;
      sink.current = undefined;
      ++operation.current;
      if (current) void current.abort().catch(() => {});
      local.current.dispose();
      ++localEpoch.current;
      requesting.current = false;
      grant.current.cancel();
      if (generation.current) {
        post({ type: 'files-disconnect', fileGeneration: generation.current });
        ++generation.current;
      }
    };
  }, [enabled, parentGuid]);
  const startConnection = async () => {
    if (
      !enabled ||
      !parentGuid ||
      requesting.current ||
      !['idle', 'closed', 'failed'].includes(state)
    )
      return;
    requesting.current = true;
    resetRemote();
    setError('');
    ++generation.current;
    const attempt = generation.current;
    const parent = parentGuid;
    setState('connecting');
    try {
      const authorized = await grant.current.acquire(() =>
        createWebClientFileSession(parent),
      );
      if (
        !authorized ||
        attempt !== generation.current ||
        context.current.parentGuid !== parent ||
        !context.current.enabled
      ) {
        if (authorized) grant.current.cancel();
        return;
      }
      requesting.current = false;
      post({
        type: 'files-connect',
        fileGeneration: attempt,
        grant: authorized,
        origin: window.location.origin,
      });
    } catch (cause) {
      if (attempt !== generation.current) return;
      requesting.current = false;
      setState('failed');
      setError(
        webClientHttpStatus(cause) === 403
          ? 'authorization'
          : webClientHttpStatus(cause) === 401
            ? 'sessionExpired'
            : webClientHttpStatus(cause) === 429
              ? 'sessionLimit'
              : 'files',
      );
    }
  };
  useEffect(() => {
    if (open && enabled && ['idle', 'closed', 'failed'].includes(state))
      startConnection();
  }, [open, enabled, parentGuid]);
  const chooseLocal = async () => {
    if (!enabled || localLoading || busy) return;
    const epoch = ++localEpoch.current;
    setLocalLoading(true);
    setLocalError(false);
    try {
      const view = await local.current.choose();
      if (epoch === localEpoch.current && view) {
        localPathRef.current = view.path;
        setLocalView(view);
        setLocalDraft(view.path);
        setLocalSelected(undefined);
        setLocalFilter('');
      }
    } catch {
      if (epoch === localEpoch.current) setLocalError(true);
    } finally {
      if (epoch === localEpoch.current) setLocalLoading(false);
    }
  };
  const navigateLocal = async (
    next: string,
    refreshAfterTransfer = false,
  ): Promise<boolean> => {
    if (!enabled || (!refreshAfterTransfer && (localLoading || busy)))
      return false;
    const epoch = ++localEpoch.current;
    setLocalLoading(true);
    setLocalError(false);
    try {
      const view = await local.current.navigate(next);
      if (epoch === localEpoch.current && view) {
        if (localPathRef.current !== view.path) setLocalFilter('');
        localPathRef.current = view.path;
        setLocalView(view);
        setLocalDraft(view.path);
        setLocalSelected(undefined);
        return true;
      }
      return false;
    } catch {
      if (epoch === localEpoch.current) setLocalError(true);
      return false;
    } finally {
      if (epoch === localEpoch.current) setLocalLoading(false);
    }
  };
  const prepareDownload = async (
    entry: RemoteEntry,
    target?: LocalDirectoryHandle,
    overwrite = false,
    existingEpoch?: number,
  ) => {
    const epoch = existingEpoch ?? ++operation.current;
    const currentGeneration = generation.current;
    setLocalConflict(undefined);
    setChoosing(true);
    try {
      const next = target
        ? await directoryDownload(target, entry.name, entry.size, overwrite)
        : await chooseDownload(entry.name, entry.size);
      if (
        epoch !== operation.current ||
        currentGeneration !== generation.current
      ) {
        await next.abort();
        return;
      }
      sink.current = next;
      downloadTarget.current = target;
      clearOperationError();
      command({
        type: 'download',
        path: entry.path,
        name: entry.name,
        size: entry.size,
      });
    } catch (cause) {
      if (
        epoch !== operation.current ||
        currentGeneration !== generation.current
      )
        return;
      setChoosing(false);
      if (target && cause instanceof LocalFileConflict)
        setLocalConflict({
          entry,
          target,
          epoch,
          fileGeneration: currentGeneration,
        });
      else if (!(cause instanceof Error && cause.name === 'AbortError')) {
        const name = cause instanceof Error ? cause.name : '';
        setError(
          name === 'NotAllowedError'
            ? 'fileSaveDenied'
            : !target && name === 'SecurityError'
              ? 'fileSaveBlocked'
              : target
                ? 'localFiles'
                : 'files',
        );
      }
    }
  };
  const download = (entry: RemoteEntry) => {
    const target = local.current.current()?.handle;
    if (connected && !busy && !browsing && !localLoading && target)
      void prepareDownload(entry, target);
  };
  const visibleLocalEntries = filterExplorerEntries(
    localView?.entries || [],
    localFilter,
  );
  const visibleRemoteEntries = filterExplorerEntries(entries, remoteFilter);
  const uploadLocal = async () => {
    const entry = visibleLocalEntries.find(
      (item) => item.name === localSelected,
    );
    if (
      !connected ||
      busy ||
      browsing ||
      localLoading ||
      !entry ||
      entry.handle.kind !== 'file' ||
      !path ||
      path === '/'
    )
      return;
    const epoch = ++operation.current,
      fileGeneration = generation.current,
      destination = path;
    setChoosing(true);
    try {
      const file = await entry.handle.getFile();
      if (epoch !== operation.current || fileGeneration !== generation.current)
        return;
      command({ type: 'upload', path: destination, files: [file] });
    } catch {
      if (epoch === operation.current) {
        setError('localFiles');
        setChoosing(false);
      }
    }
  };
  const selected = visibleRemoteEntries.find(
    (entry) => entry.path === selectedPath,
  );
  const canNavigate =
    enabled && connected && !busy && !browsing && !localLoading;
  const canDropRemote = canNavigate && !!path && path !== '/';
  const browse = (next: string): Promise<boolean> => {
    if (!canNavigate) return Promise.resolve(false);
    try {
      const normalized = safePath(next);
      settleBrowse(false);
      setError('');
      setBrowsing(true);
      const pending = new Promise<boolean>((resolve) => {
        pendingBrowse.current = resolve;
      });
      command({ type: 'list', path: normalized });
      return pending;
    } catch {
      setError('filePath');
      return Promise.resolve(false);
    }
  };
  const parent =
    path === '/' || !path || /^[A-Z]:\/$/.test(path)
      ? '/'
      : path.slice(0, path.lastIndexOf('/')) || '/';
  const renderEntries = (localPane: boolean) => {
    const entriesList = localPane
      ? visibleLocalEntries.map((item) => ({
          name: item.name,
          directory: item.directory,
          path: item.name,
          size: undefined as number | undefined,
        }))
      : visibleRemoteEntries;
    const allowed = localPane
      ? enabled && !!localView && !localLoading && !busy
      : canNavigate;
    return (
      <ExplorerEntryList
        pane={localPane ? 'local' : 'remote'}
        entries={entriesList}
        hasFilter={(localPane ? localFilter : remoteFilter).trim().length > 0}
        selectedPath={localPane ? localSelected : selectedPath}
        allowed={allowed}
        loading={localPane ? localLoading : browsing}
        showChooseLocal={localPane && !localView && localDirectorySupported()}
        chooseLocalDisabled={!enabled || busy || localLoading}
        emptyMessage={text(
          localPane && !localDirectorySupported()
            ? 'localDirectoryUnavailable'
            : !localPane && !connected
              ? 'fileNotConnected'
              : 'fileEmpty',
          localPane && !localDirectorySupported()
            ? 'Folder access is unavailable. Use file upload and browser download.'
            : !localPane && !connected
              ? 'The file connection is not ready.'
              : 'This directory is empty',
        )}
        listAriaLabel={text(
          localPane ? 'localEntries' : 'fileEntries',
          localPane ? 'Local folder contents' : 'Remote directory contents',
        )}
        onSelect={(entryPath) =>
          localPane ? setLocalSelected(entryPath) : setSelectedPath(entryPath)
        }
        onOpenDirectory={(entry) => {
          if (localPane) {
            void navigateLocal(
              `${localView?.path === '/' ? '' : localView?.path}/${entry.name}`,
            );
          } else {
            void browse(entry.path);
          }
        }}
        onChooseLocal={() => void chooseLocal()}
        text={text}
      />
    );
  };
  const localFile = visibleLocalEntries.find(
    (entry) => entry.name === localSelected && !entry.directory,
  );
  const disconnectFiles = () => {
    post({ type: 'files-disconnect', fileGeneration: generation.current });
    ++generation.current;
    resetRemote();
    requesting.current = false;
    grant.current.cancel();
    auditJobs.current.clear();
  };
  useEffect(() => {
    const input = uploadInput.current;
    const cancel = () => {
      if (uploadTarget.current) {
        uploadTarget.current = undefined;
        setChoosing(false);
      }
    };
    input?.addEventListener('cancel', cancel);
    return () => input?.removeEventListener('cancel', cancel);
  }, []);
  return (
    <div
      className={styles.filePicker}
      onDragOver={(event) => {
        if (Array.from(event.dataTransfer?.types || []).includes('Files')) {
          event.preventDefault();
          event.dataTransfer.dropEffect = 'none';
        }
      }}
      onDrop={(event) => {
        const hasFiles =
          Array.from(event.dataTransfer?.types || []).includes('Files') ||
          (event.dataTransfer?.files?.length ?? 0) > 0;
        if (hasFiles) event.preventDefault();
      }}
    >
      <FileAuthBanner
        state={state}
        error={error}
        twoFactorCode={twoFactorCode}
        onTwoFactorCodeChange={(value) => {
          setTwoFactorCode(value);
          if (error === 'twoFactor') setError('');
        }}
        onSubmitTwoFactor={() => {
          if (error === 'twoFactor') setError('');
          post({
            type: 'files-2fa',
            code: twoFactorCode,
            fileGeneration: generation.current,
          });
          setTwoFactorCode('');
        }}
        passwordEntry={passwordEntry}
        onShowPasswordEntry={() => setPasswordEntry(true)}
        password={password}
        onPasswordChange={setPassword}
        onSubmitPassword={() => {
          post({
            type: 'files-password',
            password,
            fileGeneration: generation.current,
          });
          setPassword('');
        }}
        onCancel={disconnectFiles}
        text={text}
      />
      <div className={styles.filePanes}>
        <section
          className={styles.filePane}
          data-file-pane="local"
          aria-label={text('localFiles', 'Local files')}
        >
          <div className={styles.filePaneHeading}>
            <Win11PcIcon size={16} />
            <strong>{text('localFiles', 'Local files')}</strong>
            <span
              className={styles.explorerRootBadge}
              title={localView?.rootName}
            >
              {localView?.rootName ||
                text('localFolderNotChosen', 'No folder selected')}
            </span>
            <Button
              size="small"
              className={styles.fileChooseButton}
              icon={<FolderOpenOutlined />}
              aria-label={text(
                localView ? 'localChangeFolder' : 'localChooseFolder',
                localView ? 'Change folder' : 'Choose folder',
              )}
              title={text(
                'fileChooseHint',
                'Choose a local folder; only this authorized folder is accessible.',
              )}
              disabled={
                !enabled || !localDirectorySupported() || busy || localLoading
              }
              onClick={() => void chooseLocal()}
            >
              <span className={styles.fileChooseLabel}>
                {text(
                  localView ? 'localChangeFolder' : 'localChooseFolder',
                  localView ? 'Change folder' : 'Choose folder',
                )}
              </span>
            </Button>
          </div>
          <div className={styles.fileNavigation}>
            <Button
              type="text"
              className={styles.explorerNavBtn}
              icon={<ArrowUpOutlined />}
              aria-label={text('localUp', 'Parent local folder')}
              title={text('localUp', 'Parent local folder')}
              disabled={
                !enabled ||
                !localView ||
                localView.path === '/' ||
                localLoading ||
                busy
              }
              onClick={() => {
                if (localView) {
                  void navigateLocal(
                    localView.path.slice(0, localView.path.lastIndexOf('/')) ||
                      '/',
                  );
                }
              }}
            />
            <Button
              type="text"
              className={styles.explorerNavBtn}
              icon={<ReloadOutlined />}
              aria-label={text('localRefresh', 'Refresh local folder')}
              title={text('localRefresh', 'Refresh local folder')}
              disabled={!enabled || !localView || localLoading || busy}
              onClick={() => refreshLocal()}
            />
            <ExplorerAddressBar
              ariaLabel={text(
                'localPath',
                'Path within the selected local folder',
              )}
              breadcrumbsLabel={text(
                'localBreadcrumbs',
                'Local path breadcrumbs',
              )}
              path={localView?.path || ''}
              draft={localDraft}
              disabled={!enabled || !localView || localLoading || busy}
              segments={localView ? buildPathSegments(localView.path) : []}
              onDraftChange={setLocalDraft}
              onSubmit={() => navigateLocal(localDraft)}
              onNavigateSegment={(nextPath) => {
                void navigateLocal(nextPath);
              }}
              openLabel={text('fileOpenPath', 'Open')}
              editLabel={text('fileEditPath', 'Edit path')}
              isRoot={!localView || localView.path === '/'}
            />
            <Input
              className={styles.fileFilterInput}
              prefix={<SearchOutlined className={styles.explorerSearchIcon} />}
              allowClear
              aria-label={text('fileFilterLocal', 'Filter local files')}
              placeholder={text('fileSearchPlaceholder', 'Search…')}
              value={localFilter}
              disabled={!enabled || !localView}
              onChange={(event) => setLocalFilter(event.target.value)}
            />
          </div>
          {renderEntries(true)}
        </section>
        <div className={styles.fileDirections}>
          <Button
            icon={<ArrowRightOutlined />}
            aria-label={text('fileSendToRemote', 'Send to remote folder')}
            title={text('fileSendToRemote', 'Send to remote folder')}
            disabled={
              !canNavigate ||
              localLoading ||
              !localFile ||
              !path ||
              path === '/'
            }
            onClick={() => void uploadLocal()}
          />
          <Button
            icon={<ArrowLeftOutlined />}
            aria-label={text('fileReceiveHere', 'Receive in local folder')}
            title={text('fileReceiveHere', 'Receive in local folder')}
            disabled={
              !canNavigate ||
              !localView ||
              localLoading ||
              !selected ||
              selected.directory
            }
            onClick={() => {
              if (selected && !selected.directory) download(selected);
            }}
          />
        </div>
        <section
          className={styles.filePane}
          data-file-pane="remote"
          data-drop-active={remoteDropActive && canDropRemote}
          aria-label={text('remoteFiles', 'Remote files')}
          onDragOver={(event) => {
            const hasFiles = Array.from(
              event.dataTransfer?.types || [],
            ).includes('Files');
            if (!hasFiles) return;
            event.preventDefault();
            event.stopPropagation();
            if (!canDropRemote) {
              event.dataTransfer.dropEffect = 'none';
              if (remoteDropActive) setRemoteDropActive(false);
              return;
            }
            event.dataTransfer.dropEffect = 'copy';
            if (!remoteDropActive) setRemoteDropActive(true);
          }}
          onDragLeave={(event) => {
            if (
              !event.currentTarget.contains(event.relatedTarget as Node | null)
            ) {
              setRemoteDropActive(false);
            }
          }}
          onDrop={(event) => {
            setRemoteDropActive(false);
            const hasFiles =
              Array.from(event.dataTransfer?.types || []).includes('Files') ||
              (event.dataTransfer?.files?.length ?? 0) > 0;
            if (hasFiles) {
              event.preventDefault();
              event.stopPropagation();
            }
            if (!canDropRemote) return;
            const items = Array.from(event.dataTransfer?.items || []);
            const dropped = items.length
              ? items.flatMap((item) => {
                  if (item.kind !== 'file') return [];
                  const entry = (
                    item as DataTransferItem & {
                      webkitGetAsEntry?: () => { isDirectory?: boolean } | null;
                    }
                  ).webkitGetAsEntry?.();
                  if (entry?.isDirectory) return [];
                  const file = item.getAsFile();
                  return file ? [file] : [];
                })
              : Array.from(event.dataTransfer?.files || []);
            if (!dropped.length) return;
            clearOperationError();
            setChoosing(true);
            command({ type: 'upload', path, files: dropped });
          }}
        >
          {remoteDropActive && canDropRemote && (
            <div className={styles.dropOverlay} aria-hidden="true">
              <UploadOutlined style={{ fontSize: 28 }} />
              <span>{text('fileDropUpload', 'Drop files to upload here')}</span>
            </div>
          )}
          <div className={styles.filePaneHeading}>
            <Win11FolderIcon size={16} />
            <strong>{text('remoteFiles', 'Remote files')}</strong>
            <div className={styles.filePaneTools}>
              <Button
                size="small"
                className={styles.explorerCmdBtn}
                icon={<UploadOutlined />}
                aria-label={text('fileUploadFile', 'Upload files')}
                title={text(
                  'fileUploadHint',
                  'Choose local files and upload to the current remote folder.',
                )}
                disabled={!canNavigate || !path || path === '/'}
                onClick={() => {
                  if (!canNavigate || !path || path === '/') return;
                  uploadTarget.current = {
                    path,
                    generation: generation.current,
                    operation: ++operation.current,
                  };
                  setChoosing(true);
                  uploadInput.current?.click();
                }}
              >
                <span className={styles.explorerCmdLabel}>
                  {text('fileUploadFile', 'Upload files')}
                </span>
              </Button>
              <input
                ref={uploadInput}
                hidden
                type="file"
                multiple
                aria-label={text('fileUploadHere', 'Upload to this folder')}
                disabled={
                  !uploadTarget.current &&
                  (!canNavigate || !path || path === '/')
                }
                onChange={(event) => {
                  const files = Array.from(event.target.files || []);
                  event.target.value = '';
                  const target = uploadTarget.current;
                  uploadTarget.current = undefined;
                  if (
                    target &&
                    files.length &&
                    enabled &&
                    connected &&
                    target.generation === generation.current &&
                    target.operation === operation.current
                  )
                    command({ type: 'upload', path: target.path, files });
                  else setChoosing(false);
                }}
              />
              <Button
                size="small"
                className={styles.explorerCmdBtn}
                icon={<DownloadOutlined />}
                aria-label={text('fileSaveLocal', 'Save to this computer')}
                title={text(
                  'fileSaveHint',
                  'Save the selected remote file to this computer.',
                )}
                disabled={!canNavigate || !selected || selected.directory}
                onClick={() => {
                  if (selected && !selected.directory && canNavigate)
                    void prepareDownload(selected);
                }}
              >
                <span className={styles.explorerCmdLabel}>
                  {text('fileSaveLocal', 'Save to this computer')}
                </span>
              </Button>
            </div>
          </div>
          <div className={styles.fileNavigation}>
            <Button
              type="text"
              className={styles.explorerNavBtn}
              icon={<ArrowUpOutlined />}
              aria-label={text('fileUp', 'Parent directory')}
              title={text('fileUp', 'Parent directory')}
              disabled={!canNavigate}
              onClick={() => void browse(parent)}
            />
            <Button
              type="text"
              className={styles.explorerNavBtn}
              icon={<ReloadOutlined />}
              aria-label={text('fileRefresh', 'Refresh directory')}
              title={text('fileRefresh', 'Refresh directory')}
              disabled={!canNavigate}
              onClick={() => void browse(path)}
            />
            <ExplorerAddressBar
              ariaLabel={text('filePath', 'Remote directory')}
              breadcrumbsLabel={text(
                'remoteBreadcrumbs',
                'Remote path breadcrumbs',
              )}
              path={path}
              draft={draftPath}
              disabled={!canNavigate}
              segments={path ? buildPathSegments(path) : []}
              onDraftChange={setDraftPath}
              onSubmit={() => browse(draftPath)}
              onNavigateSegment={(nextPath) => void browse(nextPath)}
              openLabel={text('fileOpenPath', 'Open')}
              editLabel={text('fileEditPath', 'Edit path')}
              isRoot={!path || path === '/'}
            />
            <Input
              className={styles.fileFilterInput}
              prefix={<SearchOutlined className={styles.explorerSearchIcon} />}
              allowClear
              aria-label={text('fileFilterRemote', 'Filter remote files')}
              placeholder={text('fileSearchPlaceholder', 'Search…')}
              value={remoteFilter}
              disabled={!connected}
              onChange={(event) => setRemoteFilter(event.target.value)}
            />
          </div>
          {renderEntries(false)}
        </section>
      </div>
      {error && error !== 'twoFactor' && (
        <p className={styles.fileError} role="alert">
          {fileErrorMessage(error, text)}
        </p>
      )}
      {localError && (
        <p className={styles.fileError} role="alert">
          {text(
            'error.localFiles',
            'Local folder access failed. Choose a folder again, or use upload and download.',
          )}
        </p>
      )}
      <FileTransferStatus
        progress={progress}
        busy={busy}
        choosing={choosing}
        localConflictName={localConflict?.entry.name}
        onCancelTransfer={() => {
          abortSink();
          setProgress(undefined);
          command({ type: 'cancel' });
        }}
        onResolveRemoteConflict={(id, overwrite) =>
          command({ type: 'conflict', id, overwrite })
        }
        onKeepLocalConflict={() => {
          setLocalConflict(undefined);
          ++operation.current;
        }}
        onOverwriteLocalConflict={() => {
          const pending = localConflict;
          if (
            pending &&
            pending.epoch === operation.current &&
            pending.fileGeneration === generation.current
          )
            void prepareDownload(
              pending.entry,
              pending.target,
              true,
              pending.epoch,
            );
        }}
        text={text}
      />
    </div>
  );
});
