import { StatusText } from '../ui/StatusText';
import { VISIT_STATUSES } from '../../utils/constants';

export function VisitStatus({ status, className }) {
  const meta = VISIT_STATUSES[status] || { label: status, tone: 'slate' };
  return <StatusText status={status} label={meta.label} tone={meta.tone} className={className} />;
}
