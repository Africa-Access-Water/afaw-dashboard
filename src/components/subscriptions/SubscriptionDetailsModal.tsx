import { useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Button, Modal, Spinner, Table } from 'flowbite-react';
import SimpleBar from 'simplebar-react';
import { IconExternalLink } from '@tabler/icons-react';
import {
  fetchSubscriptionDetails,
  SubscriptionDetail,
  SubscriptionPayment,
  SubscriptionSummary
} from '../../utils/api/subscriptionService';

interface SubscriptionDetailsModalProps {
  subscription: SubscriptionSummary | null;
  open: boolean;
  onClose: () => void;
}

const statusColors: Record<string, 'success' | 'failure' | 'warning' | 'info' | 'dark'> = {
  active: 'success',
  cancelled: 'failure',
  past_due: 'warning',
  initiated: 'info',
  expired: 'dark'
};

const getStatusBadgeColor = (status?: string) => statusColors[status ?? ''] ?? 'info';

const formatCurrency = (amount?: number, currency?: string) => {
  if (amount === undefined || amount === null) {
    return '—';
  }

  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD'
    }).format(amount);
  } catch (error) {
    console.warn('Currency formatting failed', error);
    return `${currency ?? 'USD'} ${amount.toFixed(2)}`;
  }
};

const formatDateTime = (value?: string | null) => {
  if (!value) {
    return '—';
  }

  try {
    const date = new Date(value);
    return `${date.toLocaleDateString()} ${date.toLocaleTimeString()}`;
  } catch (error) {
    console.warn('Date parsing failed', error);
    return value;
  }
};

const SubscriptionDetailsModal = ({ subscription, open, onClose }: SubscriptionDetailsModalProps) => {
  const [details, setDetails] = useState<SubscriptionDetail | null>(null);
  const [payments, setPayments] = useState<SubscriptionPayment[]>([]);
  const [stripeDashboardUrl, setStripeDashboardUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeSubscription = useMemo(() => details || subscription, [details, subscription]);

  useEffect(() => {
    if (!open || !subscription) {
      return;
    }

    let isCancelled = false;

    const loadDetails = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await fetchSubscriptionDetails(subscription.id);
        if (isCancelled) {
          return;
        }
        setDetails(response.subscription);
        setPayments(response.payment_history);
        setStripeDashboardUrl(response.stripe_dashboard_url);
      } catch (err) {
        if (isCancelled) {
          return;
        }
        const message = err instanceof Error ? err.message : 'Failed to load subscription details';
        setError(message);
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    loadDetails();

    return () => {
      isCancelled = true;
    };
  }, [open, subscription]);

  useEffect(() => {
    if (!open) {
      setDetails(null);
      setPayments([]);
      setStripeDashboardUrl(null);
      setError(null);
    }
  }, [open]);

  return (
    <Modal show={open} size="5xl" onClose={onClose} popup>
      <Modal.Header>
        Subscription details
      </Modal.Header>
      <Modal.Body>
        {!subscription ? (
          <div className="py-10 text-center text-gray-500">
            Select a subscription to view its details.
          </div>
        ) : (
          <div className="space-y-6">
            {error && (
              <Alert color="failure">
                {error}
              </Alert>
            )}

            {loading && (
              <div className="flex items-center justify-center py-10">
                <Spinner size="lg" />
                <span className="ml-3 text-gray-600">Loading subscription data...</span>
              </div>
            )}

            {!loading && activeSubscription && (
              <>
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div>
                    <div className="flex items-center gap-3">
                      <h3 className="text-2xl font-semibold text-gray-900 dark:text-white">
                        {activeSubscription.donor_name || 'Unnamed donor'}
                      </h3>
                      <Badge color={getStatusBadgeColor(activeSubscription.status)}>
                        {activeSubscription.status?.replace(/_/g, ' ') ?? 'unknown'}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-gray-500">
                      {activeSubscription.donor_email || 'No donor email available'}
                    </p>
                    <p className="text-sm text-gray-500">
                      Subscription ID: #{activeSubscription.id}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {stripeDashboardUrl && (
                      <Button color="dark" onClick={() => window.open(stripeDashboardUrl, '_blank')}
                        className="flex items-center gap-2">
                        <IconExternalLink size={16} />
                        Open in Stripe
                      </Button>
                    )}
                    <Button color="light" onClick={onClose}>
                      Close
                    </Button>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
                    <h4 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                      Billing overview
                    </h4>
                    <div className="mt-3 space-y-2 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">Recurring amount</span>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {formatCurrency(activeSubscription.amount, activeSubscription.currency)} / {activeSubscription.interval}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">Total donated</span>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {formatCurrency(activeSubscription.total_donated, activeSubscription.currency)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">Payments collected</span>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {activeSubscription.payment_count ?? 0}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">Next billing date</span>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {formatDateTime(activeSubscription.next_billing_date)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
                    <h4 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                      Subscription metadata
                    </h4>
                    <dl className="mt-3 space-y-2 text-sm">
                      <div className="flex items-center justify-between">
                        <dt className="text-gray-500">Stripe subscription</dt>
                        <dd className="font-medium text-gray-900 dark:text-white">
                          {activeSubscription.stripe_subscription_id || '—'}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-gray-500">Stripe customer</dt>
                        <dd className="font-medium text-gray-900 dark:text-white">
                          {details?.stripe_customer_id || '—'}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-gray-500">Created</dt>
                        <dd className="font-medium text-gray-900 dark:text-white">
                          {formatDateTime(activeSubscription.created_at)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-gray-500">Last updated</dt>
                        <dd className="font-medium text-gray-900 dark:text-white">
                          {formatDateTime(activeSubscription.updated_at)}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>

                <div className="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
                  <h4 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                    Project association
                  </h4>
                  <div className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                    <p className="font-medium text-gray-900 dark:text-white">
                      {activeSubscription.project_name || 'Not assigned (General Fund)'}
                    </p>
                    {activeSubscription.project_id && (
                      <p className="text-xs text-gray-500">Project ID: {activeSubscription.project_id}</p>
                    )}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                      Payment history
                    </h4>
                    <span className="text-sm text-gray-500">
                      {payments.length} completed payments
                    </span>
                  </div>
                  <div className="mt-3 rounded-lg border border-gray-200 dark:border-gray-700">
                    {payments.length === 0 ? (
                      <div className="py-10 text-center text-sm text-gray-500">
                        No completed payments recorded for this subscription yet.
                      </div>
                    ) : (
                      <SimpleBar className="max-h-80">
                        <Table hoverable>
                          <Table.Head>
                            <Table.HeadCell>Date</Table.HeadCell>
                            <Table.HeadCell>Amount</Table.HeadCell>
                            <Table.HeadCell>Project</Table.HeadCell>
                            <Table.HeadCell>Payment ID</Table.HeadCell>
                            <Table.HeadCell>Status</Table.HeadCell>
                          </Table.Head>
                          <Table.Body className="divide-y">
                            {payments.map((payment) => (
                              <Table.Row key={payment.id}>
                                <Table.Cell>
                                  <div className="text-sm text-gray-900 dark:text-white">
                                    {formatDateTime(payment.created_at)}
                                  </div>
                                </Table.Cell>
                                <Table.Cell>
                                  <div className="font-medium text-gray-900 dark:text-white">
                                    {formatCurrency(payment.amount, payment.currency)}
                                  </div>
                                </Table.Cell>
                                <Table.Cell>{payment.project_name || 'General Fund'}</Table.Cell>
                                <Table.Cell className="text-xs text-gray-500">
                                  {payment.stripe_payment_intent || '—'}
                                </Table.Cell>
                                <Table.Cell>
                                  <Badge color={payment.status === 'completed' ? 'success' : payment.status === 'refunded' ? 'warning' : 'gray'}>
                                    {payment.status}
                                  </Badge>
                                </Table.Cell>
                              </Table.Row>
                            ))}
                          </Table.Body>
                        </Table>
                      </SimpleBar>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </Modal.Body>
    </Modal>
  );
};

export default SubscriptionDetailsModal;
