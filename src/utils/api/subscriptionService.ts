import axios from 'axios';
import { API_BASE_URL } from '../../config';
import getAuthHeader from './getAuthHeader';

const API_URL = `${API_BASE_URL}/api/subscriptions`;

export type SubscriptionStatus = 'initiated' | 'active' | 'cancelled' | 'past_due' | 'expired';
export type SubscriptionInterval = 'day' | 'week' | 'month' | 'year';

export const VISIBLE_SUBSCRIPTION_STATUSES: SubscriptionStatus[] = ['active', 'past_due', 'cancelled'];

export interface SubscriptionSummary {
  id: number;
  donor_id: number;
  donor_name: string;
  donor_email: string;
  project_id: number | null;
  project_name: string | null;
  amount: number;
  currency: string;
  interval: SubscriptionInterval;
  status: SubscriptionStatus;
  stripe_subscription_id?: string;
  next_billing_date: string | null;
  created_at: string;
  updated_at: string;
  payment_count: number;
  total_donated: number;
}

export interface SubscriptionDetail extends SubscriptionSummary {
  stripe_customer_id?: string | null;
}

export interface SubscriptionPayment {
  id: number;
  amount: number;
  currency: string;
  status: 'completed' | 'refunded' | 'failed' | 'pending';
  stripe_payment_intent: string;
  created_at: string;
  project_name?: string | null;
}

export interface SubscriptionFilters {
  page?: number;
  limit?: number;
  status?: SubscriptionStatus;
  statuses?: SubscriptionStatus[];
  project_id?: number;
  donor_email?: string;
  search?: string;
  interval?: SubscriptionInterval;
  amount_min?: number;
  amount_max?: number;
  date_from?: string;
  date_to?: string;
  sort_by?: 'created_at' | 'amount' | 'next_billing_date' | 'status' | 'updated_at';
  sort_order?: 'asc' | 'desc';
}

export interface PaginatedSubscriptions {
  subscriptions: SubscriptionSummary[];
  pagination: {
    current_page: number;
    per_page: number;
    total_pages: number;
    total_count: number;
  };
}

export const fetchSubscriptions = async (
  filters?: SubscriptionFilters
): Promise<PaginatedSubscriptions> => {
  const params: Record<string, unknown> = {
    ...(filters || {})
  };

  if (filters?.statuses?.length) {
    params.statuses = filters.statuses.join(',');
  } else {
    delete params.statuses;
  }

  const response = await axios.get(API_URL, {
    headers: getAuthHeader(),
    params
  });
  return response.data;
};

export const fetchSubscriptionDetails = async (id: number) => {
  const response = await axios.get(`${API_URL}/${id}`, {
    headers: getAuthHeader()
  });
  return response.data as {
    subscription: SubscriptionDetail;
    payment_history: SubscriptionPayment[];
    stripe_dashboard_url: string | null;
  };
};

export const fetchSubscriptionPaymentHistory = async (id: number) => {
  const response = await axios.get(`${API_URL}/${id}/payment-history`, {
    headers: getAuthHeader()
  });
  return response.data as {
    subscription_id: number;
    payments: SubscriptionPayment[];
    total_amount: number;
    total_count: number;
  };
};

export const cancelSubscription = async (
  id: number,
  options?: {
    refundLatestPayment?: boolean;
  }
) => {
  const response = await axios.put(
    `${API_URL}/${id}/cancel`,
    { refund_latest_payment: Boolean(options?.refundLatestPayment) },
    { headers: getAuthHeader() }
  );
  return response.data;
};

export const updateSubscriptionProject = async (id: number, projectId: number | null) => {
  const response = await axios.put(
    `${API_URL}/${id}/project`,
    { project_id: projectId },
    { headers: getAuthHeader() }
  );
  return response.data;
};
