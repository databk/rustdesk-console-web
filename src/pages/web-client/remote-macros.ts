import { hbb } from '@/features/web-client/protocol';
import type { SessionCommand } from '@/features/web-client/worker/contract';

export type RemoteMacroId =
  | 'ctrlAltDel'
  | 'lockScreen'
  | 'taskManager'
  | 'showDesktop'
  | 'runDialog'
  | 'altTab'
  | 'printScreen'
  | 'metaKey'
  | 'fileExplorer'
  | 'closeWindow'
  | 'closeTab'
  | 'newTab';

export interface RemoteMacroSpec {
  id: RemoteMacroId;
  shortcut: string;
  labelKey: string;
  fallbackLabel: string;
  requiresSas?: boolean;
}

export const REMOTE_MACROS: RemoteMacroSpec[] = [
  {
    id: 'ctrlAltDel',
    shortcut: 'Ctrl+Alt+Del',
    labelKey: 'macroCtrlAltDel',
    fallbackLabel: 'Ctrl+Alt+Del',
    requiresSas: true,
  },
  {
    id: 'lockScreen',
    shortcut: 'Win+L',
    labelKey: 'lockScreen',
    fallbackLabel: 'Lock remote screen',
  },
  {
    id: 'taskManager',
    shortcut: 'Ctrl+Shift+Esc',
    labelKey: 'macroTaskManager',
    fallbackLabel: 'Task Manager',
  },
  {
    id: 'showDesktop',
    shortcut: 'Win+D',
    labelKey: 'macroShowDesktop',
    fallbackLabel: 'Show desktop',
  },
  {
    id: 'runDialog',
    shortcut: 'Win+R',
    labelKey: 'macroRunDialog',
    fallbackLabel: 'Run dialog',
  },
  {
    id: 'altTab',
    shortcut: 'Alt+Tab',
    labelKey: 'macroAltTab',
    fallbackLabel: 'Switch window',
  },
  {
    id: 'printScreen',
    shortcut: 'PrtSc',
    labelKey: 'macroPrintScreen',
    fallbackLabel: 'Print Screen',
  },
  {
    id: 'metaKey',
    shortcut: 'Win',
    labelKey: 'macroWinKey',
    fallbackLabel: 'Win key',
  },
  {
    id: 'fileExplorer',
    shortcut: 'Win+E',
    labelKey: 'macroFileExplorer',
    fallbackLabel: 'File Explorer',
  },
  {
    id: 'closeWindow',
    shortcut: 'Alt+F4',
    labelKey: 'macroCloseWindow',
    fallbackLabel: 'Close window',
  },
  {
    id: 'closeTab',
    shortcut: 'Ctrl+W',
    labelKey: 'macroCloseTab',
    fallbackLabel: 'Close tab',
  },
  {
    id: 'newTab',
    shortcut: 'Ctrl+T',
    labelKey: 'macroNewTab',
    fallbackLabel: 'New tab',
  },
];

function sendKeyChord(
  post: (command: SessionCommand) => void,
  modifiers: hbb.ControlKey[],
  key: hbb.IKeyEvent,
) {
  post({
    type: 'raw-input',
    input: {
      keyEvent: {
        ...key,
        press: true,
        mode: hbb.KeyboardMode.Legacy,
        ...(modifiers.length > 0 ? { modifiers } : {}),
      },
    },
  });
}

export function executeRemoteMacro(
  macroId: RemoteMacroId,
  post: (command: SessionCommand) => void,
) {
  switch (macroId) {
    case 'ctrlAltDel':
      post({
        type: 'raw-input',
        input: {
          keyEvent: {
            controlKey: hbb.ControlKey.CtrlAltDel,
            down: true,
            mode: hbb.KeyboardMode.Legacy,
          },
        },
      });
      return;
    case 'lockScreen':
      post({
        type: 'raw-input',
        input: {
          keyEvent: {
            controlKey: hbb.ControlKey.LockScreen,
            down: true,
            mode: hbb.KeyboardMode.Legacy,
          },
        },
      });
      return;
    case 'taskManager':
      sendKeyChord(post, [hbb.ControlKey.Control, hbb.ControlKey.Shift], {
        controlKey: hbb.ControlKey.Escape,
      });
      return;
    case 'showDesktop':
      sendKeyChord(post, [hbb.ControlKey.Meta], {
        chr: 'd'.codePointAt(0),
      });
      return;
    case 'runDialog':
      sendKeyChord(post, [hbb.ControlKey.Meta], {
        chr: 'r'.codePointAt(0),
      });
      return;
    case 'altTab':
      sendKeyChord(post, [hbb.ControlKey.Alt], {
        controlKey: hbb.ControlKey.Tab,
      });
      return;
    case 'printScreen':
      sendKeyChord(post, [], { controlKey: hbb.ControlKey.Snapshot });
      return;
    case 'metaKey':
      post({
        type: 'raw-input',
        input: {
          keyEvent: {
            controlKey: hbb.ControlKey.Meta,
            down: true,
            mode: hbb.KeyboardMode.Legacy,
          },
        },
      });
      post({
        type: 'raw-input',
        input: {
          keyEvent: {
            controlKey: hbb.ControlKey.Meta,
            down: false,
            mode: hbb.KeyboardMode.Legacy,
          },
        },
      });
      return;
    case 'fileExplorer':
      sendKeyChord(post, [hbb.ControlKey.Meta], {
        chr: 'e'.codePointAt(0),
      });
      return;
    case 'closeWindow':
      sendKeyChord(post, [hbb.ControlKey.Alt], {
        controlKey: hbb.ControlKey.F4,
      });
      return;
    case 'closeTab':
      sendKeyChord(post, [hbb.ControlKey.Control], {
        chr: 'w'.codePointAt(0),
      });
      return;
    case 'newTab':
      sendKeyChord(post, [hbb.ControlKey.Control], {
        chr: 't'.codePointAt(0),
      });
      return;
  }
}
