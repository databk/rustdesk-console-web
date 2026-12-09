import communication from './webClient/communication';
import connection from './webClient/connection';
import fileTransfer from './webClient/fileTransfer';
import lobby from './webClient/lobby';
import sessionSettings from './webClient/sessionSettings';
import workspace from './webClient/workspace';

export default {
  ...connection,
  ...fileTransfer,
  ...communication,
  ...lobby,
  ...sessionSettings,
  ...workspace,
};
