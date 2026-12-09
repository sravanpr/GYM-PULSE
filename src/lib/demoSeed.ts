import { Gym, Batch, Plan, Member, Subscription, Transaction } from '../types/database';
import { addDaysISO, todayISO } from './utils';

export interface DemoStore {
  gym: Gym;
  batches: Batch[];
  plans: Plan[];
  members: Member[];
  subscriptions: Subscription[];
  transactions: Transaction[];
}

const DEMO_STORAGE_KEY = 'gympulse_demo_store_v1';

export function getInitialDemoStore(): DemoStore {
  const cached = localStorage.getItem(DEMO_STORAGE_KEY);
  if (cached) {
    try {
      return JSON.parse(cached) as DemoStore;
    } catch {
      // ignore corrupted storage
    }
  }

  const today = todayISO();
  const gymId = 'demo-gym-001';

  const gym: Gym = {
    id: gymId,
    owner_id: 'demo-owner-001',
    name: 'IronCore Fitness Studio',
    phone: '+919876543210',
    currency: '₹',
    logo_url: null,
    theme_color: '#10B981',
    dark_mode: false,
    whatsapp_template:
      'Hi {member_name}, friendly reminder from {gym_name}! Your membership expires on {expiry_date} (Pending balance: {balance_due}). Reply or drop by the desk to renew!',
    created_at: new Date().toISOString(),
  };

  const batches: Batch[] = [
    {
      id: 'batch-1',
      gym_id: gymId,
      name: 'Morning Shred (6–8 AM)',
      start_time: '06:00',
      end_time: '08:00',
      trainer_name: 'Rahul Nair',
      capacity: 25,
      created_at: today,
    },
    {
      id: 'batch-2',
      gym_id: gymId,
      name: 'Ladies Fitness (10–11:30 AM)',
      start_time: '10:00',
      end_time: '11:30',
      trainer_name: 'Anjali Menon',
      capacity: 20,
      created_at: today,
    },
    {
      id: 'batch-3',
      gym_id: gymId,
      name: 'Evening Strength (6–8:30 PM)',
      start_time: '18:00',
      end_time: '20:30',
      trainer_name: 'Vikram Das',
      capacity: 30,
      created_at: today,
    },
  ];

  const plans: Plan[] = [
    { id: 'plan-1', gym_id: gymId, name: 'Monthly General', duration_days: 30, price: 1200, is_active: true, created_at: today },
    { id: 'plan-2', gym_id: gymId, name: 'Quarterly Transformation', duration_days: 90, price: 3200, is_active: true, created_at: today },
    { id: 'plan-3', gym_id: gymId, name: 'Annual Pro VIP', duration_days: 365, price: 10500, is_active: true, created_at: today },
  ];

  const members: Member[] = [
    { id: 'mem-1', gym_id: gymId, batch_id: 'batch-1', full_name: 'Arjun Krishnan', phone: '9876500011', photo_url: null, join_date: addDaysISO(today, -87), notes: 'Focus on hypertrophy', is_archived: false, created_at: today },
    { id: 'mem-2', gym_id: gymId, batch_id: 'batch-2', full_name: 'Sneha Varma', phone: '9876500022', photo_url: null, join_date: addDaysISO(today, -28), notes: 'Knee rehab friendly', is_archived: false, created_at: today },
    { id: 'mem-3', gym_id: gymId, batch_id: 'batch-3', full_name: 'Mohammed Faizal', phone: '9876500033', photo_url: null, join_date: addDaysISO(today, -34), notes: 'Powerlifting batch', is_archived: false, created_at: today },
    { id: 'mem-4', gym_id: gymId, batch_id: 'batch-1', full_name: 'Deepak Thomas', phone: '9876500044', photo_url: null, join_date: addDaysISO(today, -15), notes: '', is_archived: false, created_at: today },
    { id: 'mem-5', gym_id: gymId, batch_id: 'batch-3', full_name: 'Neha Pillai', phone: '9876500055', photo_url: null, join_date: addDaysISO(today, -60), notes: 'PT inquiry next month', is_archived: false, created_at: today },
  ];

  const subscriptions: Subscription[] = [
    { id: 'sub-1', gym_id: gymId, member_id: 'mem-1', plan_id: 'plan-2', plan_name: 'Quarterly Transformation', start_date: addDaysISO(today, -87), end_date: addDaysISO(today, 3), plan_price: 3200, discount: 0, amount_paid: 3200, created_at: today },
    { id: 'sub-2', gym_id: gymId, member_id: 'mem-2', plan_id: 'plan-1', plan_name: 'Monthly General', start_date: addDaysISO(today, -28), end_date: addDaysISO(today, 2), plan_price: 1200, discount: 0, amount_paid: 800, created_at: today },
    { id: 'sub-3', gym_id: gymId, member_id: 'mem-3', plan_id: 'plan-1', plan_name: 'Monthly General', start_date: addDaysISO(today, -34), end_date: addDaysISO(today, -4), plan_price: 1200, discount: 0, amount_paid: 1200, created_at: today },
    { id: 'sub-4', gym_id: gymId, member_id: 'mem-4', plan_id: 'plan-2', plan_name: 'Quarterly Transformation', start_date: addDaysISO(today, -15), end_date: addDaysISO(today, 75), plan_price: 3200, discount: 200, amount_paid: 3000, created_at: today },
    { id: 'sub-5', gym_id: gymId, member_id: 'mem-5', plan_id: 'plan-3', plan_name: 'Annual Pro VIP', start_date: addDaysISO(today, -60), end_date: addDaysISO(today, 305), plan_price: 10500, discount: 500, amount_paid: 10000, created_at: today },
  ];

  const transactions: Transaction[] = [
    { id: 'tx-1', gym_id: gymId, type: 'INCOME', category: 'MEMBERSHIP', amount: 3000, payment_mode: 'UPI', transaction_date: addDaysISO(today, -15), subscription_id: 'sub-4', member_id: 'mem-4', notes: 'Quarterly enrollment - Deepak', created_at: today },
    { id: 'tx-2', gym_id: gymId, type: 'INCOME', category: 'MEMBERSHIP', amount: 800, payment_mode: 'CASH', transaction_date: addDaysISO(today, -12), subscription_id: 'sub-2', member_id: 'mem-2', notes: 'Partial monthly fee - Sneha', created_at: today },
    { id: 'tx-3', gym_id: gymId, type: 'INCOME', category: 'SUPPLEMENTS', amount: 2400, payment_mode: 'UPI', transaction_date: addDaysISO(today, -6), subscription_id: null, member_id: null, notes: 'Whey packets & shaker sale', created_at: today },
    { id: 'tx-4', gym_id: gymId, type: 'EXPENSE', category: 'RENT', amount: 12000, payment_mode: 'BANK', transaction_date: addDaysISO(today, -10), subscription_id: null, member_id: null, notes: 'Monthly studio rent', created_at: today },
    { id: 'tx-5', gym_id: gymId, type: 'EXPENSE', category: 'UTILITIES', amount: 2150, payment_mode: 'UPI', transaction_date: addDaysISO(today, -4), subscription_id: null, member_id: null, notes: 'Electricity & water dispenser', created_at: today },
    { id: 'tx-6', gym_id: gymId, type: 'INCOME', category: 'MEMBERSHIP', amount: 18500, payment_mode: 'UPI', transaction_date: addDaysISO(today, -2), subscription_id: null, member_id: null, notes: 'Group corporate batch renewals', created_at: today },
    { id: 'tx-7', gym_id: gymId, type: 'INCOME', category: 'MEMBERSHIP', amount: 22000, payment_mode: 'UPI', transaction_date: addDaysISO(today, -36), subscription_id: null, member_id: null, notes: 'Previous month memberships', created_at: today },
    { id: 'tx-8', gym_id: gymId, type: 'EXPENSE', category: 'SALARY', amount: 14000, payment_mode: 'BANK', transaction_date: addDaysISO(today, -33), subscription_id: null, member_id: null, notes: 'Trainer stipend', created_at: today },
  ];

  const store: DemoStore = { gym, batches, plans, members, subscriptions, transactions };
  saveDemoStore(store);
  return store;
}

export function saveDemoStore(store: DemoStore) {
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(store));
}

export function clearDemoStore() {
  localStorage.removeItem(DEMO_STORAGE_KEY);
}
