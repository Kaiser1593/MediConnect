import { STATUS_LABELS } from "../../utils/appointments";

function StatusBadge({ status, children }) {
  return (
    <span className={`status-badge ${status}`}>{children || STATUS_LABELS[status]}</span>
  );
}

export default StatusBadge;
