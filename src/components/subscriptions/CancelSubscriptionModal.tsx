import { useEffect, useState } from 'react';
import { Alert, Button, Checkbox, Label, Modal } from 'flowbite-react';
import { cancelSubscription, SubscriptionSummary } from '../../utils/api/subscriptionService';

interface CancelSubscriptionModalProps {
  subscription: SubscriptionSummary;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const CancelSubscriptionModal = ({
  subscription,
  open,
  onClose,
  onSuccess
}: CancelSubscriptionModalProps) => {
  const [refundLatestPayment, setRefundLatestPayment] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canRefund = (subscription.payment_count ?? 0) > 0;

  useEffect(() => {
    if (open) {
      setRefundLatestPayment(false);
      setError(null);
    }
  }, [open, subscription]);

  useEffect(() => {
    if (!canRefund) {
      setRefundLatestPayment(false);
    }
  }, [canRefund]);

  const handleCancel = async () => {
    try {
      setLoading(true);
      setError(null);
      await cancelSubscription(subscription.id, {
        refundLatestPayment: refundLatestPayment && canRefund
      });
      onSuccess();
      onClose();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to cancel subscription';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal show={open} size="md" onClose={loading ? undefined : onClose} popup>
      <Modal.Header />
      <Modal.Body>
        <div className="space-y-4">
          <div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
              Cancel subscription
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {subscription.donor_name} - {subscription.currency.toUpperCase()} {subscription.amount.toFixed(2)} / {subscription.interval}
            </p>
          </div>

          <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            This immediately stops future recurring donations. The donor will not be charged again.
          </div>

          <div className="flex items-start gap-3 rounded-md border border-gray-200 p-3 dark:border-gray-700">
            <Checkbox
              id="refund-latest-payment"
              checked={refundLatestPayment && canRefund}
              disabled={!canRefund || loading}
              onChange={(event) => setRefundLatestPayment(event.target.checked)}
            />
            <div>
              <Label htmlFor="refund-latest-payment" className="font-medium">
                Refund latest donation
              </Label>
              <p className="text-sm text-gray-500">
                {canRefund
                  ? `Issue a refund for the most recent payment (${subscription.currency.toUpperCase()} ${subscription.amount.toFixed(2)}).`
                  : 'No completed donations are available to refund yet.'}
              </p>
            </div>
          </div>

          {error && (
            <Alert color="failure">
              {error}
            </Alert>
          )}

          <div className="flex justify-end gap-3">
            <Button color="light" onClick={onClose} disabled={loading}>
              Close
            </Button>
            <Button color="failure" onClick={handleCancel} isProcessing={loading}>
              Confirm cancel
            </Button>
          </div>
        </div>
      </Modal.Body>
    </Modal>
  );
};

export default CancelSubscriptionModal;
