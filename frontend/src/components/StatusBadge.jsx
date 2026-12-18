import { statusLabel, statusTone } from '../utils/format';

const StatusBadge = ({ status }) => (
  <span className={statusTone(status)}>{statusLabel(status)}</span>
);

export default StatusBadge;
