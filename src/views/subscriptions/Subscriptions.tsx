import { useState } from 'react';
import { Navigate } from 'react-router';
import { Alert, Button } from 'flowbite-react';
import { IconAlertCircle, IconRefresh } from '@tabler/icons-react';
import CardBox from '../../components/shared/CardBox';
import SubscriptionsTable from '../../components/subscriptions/SubscriptionsTable';
import SubscriptionDetailsModal from '../../components/subscriptions/SubscriptionDetailsModal';
import CancelSubscriptionModal from '../../components/subscriptions/CancelSubscriptionModal';
import ChangeProjectModal from '../../components/subscriptions/ChangeProjectModal';
import { useSubscriptionsData } from '../../hooks/useSubscriptionsData';
import { SubscriptionSummary } from '../../utils/api/subscriptionService';
import { isAdmin } from '../../utils/api/authService';

const AdminSubscriptionsView = () => {
  const {
    subscriptions,
    pagination,
    loading,
    error,
    filters,
    updateFilters,
    setPage,
    refetch
  } = useSubscriptionsData();

  const [detailsTarget, setDetailsTarget] = useState<SubscriptionSummary | null>(null);
  const [cancelTarget, setCancelTarget] = useState<SubscriptionSummary | null>(null);
  const [projectTarget, setProjectTarget] = useState<SubscriptionSummary | null>(null);

  if (error) {
    return (
      <div className="section-spacing">
        <Alert color="failure" icon={IconAlertCircle}>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold">Unable to load subscriptions</h3>
              <p className="text-sm text-gray-600">{error}</p>
            </div>
            <Button color="failure" size="sm" onClick={refetch}>
              Retry
            </Button>
          </div>
        </Alert>
      </div>
    );
  }

  return (
    <div className="section-spacing">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="heading-2">Subscriptions</h1>
          <p className="text-body mt-1">Full visibility into every recurring donation.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            color="light"
            onClick={refetch}
            disabled={loading}
            className="flex items-center gap-2"
          >
            <IconRefresh size={16} className={loading ? 'animate-spin' : ''} />
            Refresh
          </Button>
        </div>
      </div>

      <CardBox>
        <SubscriptionsTable
          data={subscriptions}
          loading={loading}
          pagination={pagination}
          filters={filters}
          updateFilters={updateFilters}
          setPage={setPage}
          onViewDetails={setDetailsTarget}
          onChangeProject={setProjectTarget}
          onCancel={setCancelTarget}
        />
      </CardBox>

      <SubscriptionDetailsModal
        subscription={detailsTarget}
        open={Boolean(detailsTarget)}
        onClose={() => setDetailsTarget(null)}
      />

      {cancelTarget && (
        <CancelSubscriptionModal
          subscription={cancelTarget}
          open={Boolean(cancelTarget)}
          onClose={() => setCancelTarget(null)}
          onSuccess={() => {
            setCancelTarget(null);
            refetch();
          }}
        />
      )}

      {projectTarget && (
        <ChangeProjectModal
          subscription={projectTarget}
          open={Boolean(projectTarget)}
          onClose={() => setProjectTarget(null)}
          onSuccess={() => {
            setProjectTarget(null);
            refetch();
          }}
        />
      )}
    </div>
  );
};

const Subscriptions = () => {
  if (!isAdmin()) {
    return <Navigate to="/dashboard" replace />;
  }

  return <AdminSubscriptionsView />;
};

export default Subscriptions;
