import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { TrackingPassCard } from './TrackingPassCard';

export function TrackingQRModal({ visit, onClose, businessName }) {
  return (
    <Modal
      open={Boolean(visit)}
      onClose={onClose}
      size="lg"
      title={`Live queue pass · ${visit?.token}`}
      description="The customer can scan or open this link to follow their turn without an account."
      footer={<Button variant="secondary" onClick={onClose}>Close</Button>}
    >
      {visit && <TrackingPassCard visit={visit} businessName={businessName} onNavigate={onClose} />}
    </Modal>
  );
}
