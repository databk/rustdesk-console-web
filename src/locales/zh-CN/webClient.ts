import communication from './webClient/communication';
import connection from './webClient/connection';
import fileTransfer from './webClient/fileTransfer';
import lobby from './webClient/lobby';
import sessionSettings from './webClient/sessionSettings';

export default {
  ...connection,
  ...fileTransfer,
  ...communication,
  ...lobby,
  ...sessionSettings,
};
