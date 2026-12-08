import React from 'react';
import {
  describeEntryType,
  ExplorerEntryIcon,
  Win11FolderIcon,
} from '../explorer-icons';
import styles from '../styles/file-explorer.less';
import { filterExplorerEntries, formatBytes } from './explorer-format';

export interface ExplorerListEntry {
  name: string;
  directory: boolean;
  path: string;
  size?: number;
}

export function ExplorerEntryList({
  pane,
  entries,
  filterQuery = '',
  hasFilter,
  selectedPath,
  allowed,
  loading,
  showChooseLocal,
  chooseLocalDisabled,
  emptyMessage,
  listAriaLabel,
  onSelect,
  onOpenDirectory,
  onChooseLocal,
  text,
}: {
  pane: 'local' | 'remote';
  entries: ExplorerListEntry[];
  filterQuery?: string;
  hasFilter?: boolean;
  selectedPath?: string;
  allowed: boolean;
  loading: boolean;
  showChooseLocal?: boolean;
  chooseLocalDisabled?: boolean;
  emptyMessage: string;
  listAriaLabel: string;
  onSelect: (path: string) => void;
  onOpenDirectory: (entry: ExplorerListEntry) => void;
  onChooseLocal?: () => void;
  text: (key: string, fallback: string) => string;
}) {
  const filterActive = hasFilter ?? filterQuery.trim().length > 0;
  const rows = filterQuery
    ? filterExplorerEntries(entries, filterQuery)
    : entries;
  const selectedEntry = rows.find((item) => item.path === selectedPath);
  const countLabel =
    rows.length === 1
      ? text('fileItemCountOne', '1 item')
      : text('fileItemsCount', '{count} items').replace(
          '{count}',
          String(rows.length),
        );

  return (
    <>
      <div
        className={styles.fileColumns}
        aria-hidden="true"
        data-file-header={pane}
      >
        <span>{text('fileName', 'Name')}</span>
        <span className={styles.fileTypeCol}>{text('fileType', 'Type')}</span>
        <span>{text('fileSize', 'Size')}</span>
      </div>
      <div
        className={styles.fileList}
        aria-busy={loading}
        data-file-list={pane}
      >
        {!rows.length && (
          <div className={styles.emptyFiles}>
            <Win11FolderIcon size={34} />
            {showChooseLocal && onChooseLocal ? (
              <button
                type="button"
                disabled={chooseLocalDisabled}
                onClick={onChooseLocal}
              >
                {text('fileChooseLocal', 'Choose a local folder')}
              </button>
            ) : (
              <span>
                {filterActive
                  ? text('fileFilterEmpty', 'No matching items')
                  : emptyMessage}
              </span>
            )}
          </div>
        )}
        <ul aria-label={listAriaLabel}>
          {rows.map((entry) => (
            <li key={entry.path}>
              <button
                type="button"
                className={styles.fileRow}
                aria-label={entry.name}
                aria-pressed={entry.path === selectedPath}
                disabled={!allowed}
                title={entry.name}
                onClick={() => onSelect(entry.path)}
                onDoubleClick={() => {
                  if (entry.directory) onOpenDirectory(entry);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && entry.directory) {
                    event.preventDefault();
                    onOpenDirectory(entry);
                  }
                }}
              >
                <span className={styles.fileName} data-dir={entry.directory}>
                  <ExplorerEntryIcon
                    name={entry.name}
                    directory={entry.directory}
                    size={18}
                  />
                  <span>{entry.name}</span>
                </span>
                <span className={styles.fileType}>
                  {describeEntryType(entry.name, entry.directory, text)}
                </span>
                <span className={styles.fileSize}>
                  {entry.directory || entry.size === undefined
                    ? ''
                    : formatBytes(entry.size)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className={styles.explorerPaneFooter} aria-hidden="true">
        <span>{countLabel}</span>
        {selectedEntry && (
          <>
            <span className={styles.explorerFooterDivider} />
            <span>
              {text('fileSelectedOne', '1 item selected')}
              {!selectedEntry.directory && selectedEntry.size !== undefined
                ? ` · ${formatBytes(selectedEntry.size)}`
                : ''}
            </span>
          </>
        )}
      </div>
    </>
  );
}
