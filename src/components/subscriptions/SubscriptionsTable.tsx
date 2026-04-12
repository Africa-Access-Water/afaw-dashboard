import { useEffect, useMemo, useState } from 'react';
import { Badge, Button, Dropdown, Select, Spinner, Table } from 'flowbite-react';
import SimpleBar from 'simplebar-react';
import DataTableFilters, { FilterConfig } from '../shared/DataTableFilters';
import {
  PaginatedSubscriptions,
  SubscriptionFilters,
  SubscriptionStatus,
  SubscriptionSummary,
  VISIBLE_SUBSCRIPTION_STATUSES
} from '../../utils/api/subscriptionService';
import { fetchProjects } from '../../utils/api/projectService';

interface SubscriptionsTableProps {
  data: SubscriptionSummary[];
  loading: boolean;
  pagination?: PaginatedSubscriptions['pagination'];
  filters: SubscriptionFilters;
  updateFilters: (newFilters: Partial<SubscriptionFilters>, resetPage?: boolean) => void;
  setPage: (page: number) => void;
  onViewDetails: (subscription: SubscriptionSummary) => void;
  onChangeProject: (subscription: SubscriptionSummary) => void;
  onCancel: (subscription: SubscriptionSummary) => void;
}

type StatusFilterValue = '' | SubscriptionStatus;

interface DraftFilters {
  status: StatusFilterValue;
  project_id: string;
  interval: string;
}

const defaultDraftFilters: DraftFilters = {
  status: '',
  project_id: '',
  interval: ''
};

const statusColors: Record<string, 'success' | 'failure' | 'warning' | 'info' | 'dark'> = {
  active: 'success',
  cancelled: 'failure',
  past_due: 'warning',
  initiated: 'info',
  expired: 'dark'
};

const statusOptions = [
  { value: 'active', label: 'Active' },
  { value: 'past_due', label: 'Past Due' },
  { value: 'cancelled', label: 'Cancelled' }
];

const visibleStatusSet = new Set(VISIBLE_SUBSCRIPTION_STATUSES);

const intervalOptions = [
  { value: 'day', label: 'Daily' },
  { value: 'week', label: 'Weekly' },
  { value: 'month', label: 'Monthly' },
  { value: 'year', label: 'Yearly' }
];

const formatCurrency = (amount: number, currency: string) => {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD'
    }).format(amount);
  } catch (error) {
    console.warn('Currency formatting error', error);
    return `${currency} ${amount.toFixed(2)}`;
  }
};

const formatDate = (value: string | null) => {
  if (!value) {
    return '—';
  }
  try {
    const date = new Date(value);
    return date.toLocaleDateString();
  } catch (error) {
    console.warn('Date formatting error', error);
    return value;
  }
};

const isUsingAllVisibleStatuses = (statuses?: SubscriptionStatus[]) => {
  if (!statuses || statuses.length !== VISIBLE_SUBSCRIPTION_STATUSES.length) {
    return false;
  }
  return VISIBLE_SUBSCRIPTION_STATUSES.every((status) => statuses.includes(status));
};

const resolveStatusDraftValue = (filters: SubscriptionFilters): StatusFilterValue => {
  if (filters.status && visibleStatusSet.has(filters.status)) {
    return filters.status as SubscriptionStatus;
  }

  if (isUsingAllVisibleStatuses(filters.statuses)) {
    return '';
  }

  return '';
};

const buildDraftFilters = (filters: SubscriptionFilters): DraftFilters => ({
  status: resolveStatusDraftValue(filters),
  project_id: filters.project_id ? String(filters.project_id) : '',
  interval: filters.interval ?? ''
});

const SubscriptionsTable = ({
  data,
  loading,
  pagination,
  filters,
  updateFilters,
  setPage,
  onViewDetails,
  onChangeProject,
  onCancel
}: SubscriptionsTableProps) => {
  const [draftFilters, setDraftFilters] = useState<DraftFilters>(buildDraftFilters(filters));
  const [searchValue, setSearchValue] = useState(filters.search ?? '');
  const [pageSize, setPageSize] = useState(filters.limit ?? 20);
  const [projects, setProjects] = useState<Array<{ id: number; name: string }>>([]);

  useEffect(() => {
    const loadProjects = async () => {
      try {
        const response = await fetchProjects();
        setProjects(response || []);
      } catch (error) {
        console.error('Failed to load projects for filters', error);
      }
    };

    loadProjects();
  }, []);

  useEffect(() => {
    setDraftFilters(buildDraftFilters(filters));
    setSearchValue(filters.search ?? '');
    setPageSize(filters.limit ?? 20);
  }, [filters]);

  const filterConfigs: FilterConfig[] = useMemo(() => [
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      options: statusOptions
    },
    {
      key: 'project_id',
      label: 'Project',
      type: 'select',
      options: projects.map((project) => ({ value: String(project.id), label: project.name }))
    },
    {
      key: 'interval',
      label: 'Interval',
      type: 'select',
      options: intervalOptions
    }
  ], [projects]);

  const handleFilterChange = (key: keyof DraftFilters, value: string) => {
    setDraftFilters((prev) => ({
      ...prev,
      [key]: value
    }));
  };

  const handleApplyFilters = () => {
    const payload: Partial<SubscriptionFilters> = {
      search: searchValue.trim() || undefined,
      status: draftFilters.status || undefined,
      statuses: draftFilters.status ? undefined : [...VISIBLE_SUBSCRIPTION_STATUSES],
      project_id: draftFilters.project_id ? Number(draftFilters.project_id) : undefined,
      interval: (draftFilters.interval as SubscriptionFilters['interval']) || undefined,
      limit: pageSize || 20
    };

    updateFilters(payload, true);
  };

  const handleClearFilters = () => {
    setDraftFilters({ ...defaultDraftFilters });
    setSearchValue('');
    setPageSize(20);
    updateFilters({
      search: undefined,
      status: undefined,
      statuses: [...VISIBLE_SUBSCRIPTION_STATUSES],
      project_id: undefined,
      interval: undefined,
      limit: 20
    }, true);
  };

  const handlePageSizeChange = (value: number) => {
    setPageSize(value);
    updateFilters({ limit: value, page: 1 });
  };

  const handlePageChange = (nextPage: number) => {
    if (!pagination || nextPage < 1 || nextPage > pagination.total_pages || nextPage === pagination.current_page) {
      return;
    }
    setPage(nextPage);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Subscription overview
            </h3>
            <p className="text-sm text-gray-500">
              Filter subscriptions by donor, status, interval, or project.
            </p>
          </div>
          <div className="text-sm text-gray-500">
            Total records: {pagination?.total_count ?? data.length}
          </div>
        </div>

        <DataTableFilters
          filters={filterConfigs}
          filterValues={draftFilters}
          onFilterChange={(key, value) => handleFilterChange(key as keyof DraftFilters, value)}
          onClearFilters={handleClearFilters}
          onApplyFilters={handleApplyFilters}
          searchValue={searchValue}
          onSearchChange={setSearchValue}
          searchPlaceholder="Search by donor name, email, or subscription ID"
          showApplyButton
        />
      </div>

      <div className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Spinner size="lg" />
            <span className="ml-3 text-gray-600">Loading subscriptions...</span>
          </div>
        ) : (
          <SimpleBar className="subscriptions-simplebar">
            <Table hoverable>
              <Table.Head>
                <Table.HeadCell>Donor</Table.HeadCell>
                <Table.HeadCell>Amount</Table.HeadCell>
                <Table.HeadCell>Status</Table.HeadCell>
                <Table.HeadCell>Project</Table.HeadCell>
                <Table.HeadCell>Next Billing</Table.HeadCell>
                <Table.HeadCell>Totals</Table.HeadCell>
                <Table.HeadCell className="w-40">Actions</Table.HeadCell>
              </Table.Head>
              <Table.Body className="divide-y">
                {data.length === 0 ? (
                  <Table.Row>
                    <Table.Cell colSpan={7} className="py-10 text-center text-sm text-gray-500">
                      No subscriptions match your filters. Adjust filters or refresh to try again.
                    </Table.Cell>
                  </Table.Row>
                ) : (
                  data.map((subscription) => (
                    <Table.Row key={subscription.id}>
                      <Table.Cell>
                        <div className="font-medium text-gray-900 dark:text-white">
                          {subscription.donor_name || 'Unknown donor'}
                        </div>
                        <div className="text-sm text-gray-500">
                          {subscription.donor_email || 'No email on file'}
                        </div>
                        <div className="text-xs text-gray-400">
                          #{subscription.id}
                        </div>
                      </Table.Cell>
                      <Table.Cell>
                        <div className="font-semibold text-gray-900 dark:text-white">
                          {formatCurrency(subscription.amount, subscription.currency)} / {subscription.interval}
                        </div>
                        <div className="text-xs text-gray-500 uppercase">
                          {subscription.currency}
                        </div>
                      </Table.Cell>
                      <Table.Cell>
                        <Badge color={statusColors[subscription.status] ?? 'info'}>
                          {subscription.status.replace(/_/g, ' ')}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell>
                        <div className="text-sm text-gray-900 dark:text-white">
                          {subscription.project_name || 'General Fund'}
                        </div>
                        {subscription.project_id && (
                          <div className="text-xs text-gray-500">Project #{subscription.project_id}</div>
                        )}
                      </Table.Cell>
                      <Table.Cell>
                        <div className="text-sm text-gray-900 dark:text-white">
                          {formatDate(subscription.next_billing_date)}
                        </div>
                        <div className="text-xs text-gray-500">
                          Created {formatDate(subscription.created_at)}
                        </div>
                      </Table.Cell>
                      <Table.Cell>
                        <div className="font-medium text-gray-900 dark:text-white">
                          {subscription.payment_count} payments
                        </div>
                        <div className="text-xs text-gray-500">
                          {formatCurrency(subscription.total_donated, subscription.currency)} lifetime
                        </div>
                      </Table.Cell>
                      <Table.Cell>
                        <Dropdown
                          label="Manage subscription"
                          renderTrigger={() => (
                            <Button color="light" size="xs">
                              Actions
                            </Button>
                          )}
                        >
                          <Dropdown.Item onClick={() => onViewDetails(subscription)}>
                            View details
                          </Dropdown.Item>
                          {subscription.status !== 'cancelled' && (
                            <>
                              <Dropdown.Item onClick={() => onChangeProject(subscription)}>
                                Change project
                              </Dropdown.Item>
                              <Dropdown.Divider />
                              <Dropdown.Item onClick={() => onCancel(subscription)} className="text-red-600">
                                Cancel subscription
                              </Dropdown.Item>
                            </>
                          )}
                        </Dropdown>
                      </Table.Cell>
                    </Table.Row>
                  ))
                )}
              </Table.Body>
            </Table>
          </SimpleBar>
        )}
      </div>

      <div className="flex flex-col gap-4 border-t border-gray-100 pt-4 dark:border-gray-700 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <span>Rows per page:</span>
          <Select
            value={String(pageSize)}
            onChange={(event) => handlePageSizeChange(Number(event.target.value))}
          >
            {[10, 20, 50, 100].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </Select>
        </div>

        {pagination && pagination.total_pages > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
            <span>
              Page {pagination.current_page} of {pagination.total_pages}
            </span>
            <div className="flex items-center gap-2">
              <Button size="xs" color="light" onClick={() => handlePageChange(1)} disabled={pagination.current_page === 1}>
                First
              </Button>
              <Button
                size="xs"
                color="light"
                onClick={() => handlePageChange((pagination.current_page || 1) - 1)}
                disabled={pagination.current_page === 1}
              >
                Previous
              </Button>
              <Button
                size="xs"
                color="light"
                onClick={() => handlePageChange((pagination.current_page || 1) + 1)}
                disabled={pagination.current_page === pagination.total_pages}
              >
                Next
              </Button>
              <Button
                size="xs"
                color="light"
                onClick={() => handlePageChange(pagination.total_pages)}
                disabled={pagination.current_page === pagination.total_pages}
              >
                Last
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SubscriptionsTable;
