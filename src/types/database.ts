export type TransactionType = 'INCOME' | 'EXPENSE';

export type PaymentMode = 'UPI' | 'CASH' | 'CARD' | 'BANK';

export type TrainingType = 'CARDIO' | 'STRENGTH' | 'BOTH';

export interface Gym {
  id: string;
  owner_id: string;
  name: string;
  phone: string;
  currency: string;
  logo_url: string | null;
  theme_color: string;
  dark_mode: boolean;
  whatsapp_template: string;
  welcome_whatsapp_template?: string;
  created_at: string;
}

export interface Batch {
  id: string;
  gym_id: string;
  name: string;
  start_time: string;
  end_time: string;
  trainer_name: string;
  capacity: number;
  created_at: string;
}

export interface Plan {
  id: string;
  gym_id: string;
  name: string;
  duration_days: number;
  price: number;
  is_active: boolean;
  created_at: string;
}

export interface Member {
  id: string;
  gym_id: string;
  batch_id: string | null;
  full_name: string;
  phone: string;
  training_type?: TrainingType;
  photo_url: string | null;
  join_date: string;
  notes: string;
  is_archived: boolean;
  created_at: string;
}

export interface Subscription {
  id: string;
  gym_id: string;
  member_id: string;
  plan_id: string | null;
  plan_name: string;
  start_date: string;
  end_date: string;
  plan_price: number;
  membership_fee?: number;
  discount: number;
  amount_paid: number;
  created_at: string;
}

export interface Transaction {
  id: string;
  gym_id: string;
  type: TransactionType;
  category: string;
  amount: number;
  payment_mode: PaymentMode;
  transaction_date: string;
  subscription_id: string | null;
  member_id: string | null;
  notes: string;
  created_at: string;
}

export type MemberStatus = 'ACTIVE' | 'EXPIRING_SOON' | 'EXPIRED' | 'NO_PLAN';

export interface EnrichedMember extends Member {
  latestSub: Subscription | null;
  status: MemberStatus;
  daysLeft: number | null;
  totalBalanceDue: number;
  batchName: string | null;
}
