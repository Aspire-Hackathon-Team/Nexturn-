import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { TrackingPassCard } from './TrackingPassCard';

export function TrackingQRModal({ open, onClose, item, businessName = '' }) {
  if (!item) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={`Live Queue Pass · ${item.token}`}
      description="Customers can scan or open this link to track their turn without creating a NexTurn account."
      footer={
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <TrackingPassCard
        token={item.token}
        customerName={item.customerName}
        customerPhone={item.customerPhone || ''}
        serviceName={item.serviceName || ''}
        staffName={item.staffName || ''}
        businessId={item.businessId || ''}
        businessName={businessName}
        source={item.source || 'online'}
        refCode={item.ref || ''}
        showChannelActions
        onNavigate={onClose}
      />
    </Modal>
  );
}
