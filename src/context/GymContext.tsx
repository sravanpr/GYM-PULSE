import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import {
  Gym,
  Batch,
  Plan,
  Member,
  Subscription,
  Transaction,
  EnrichedMember,
  PaymentMode,
  TransactionType,
  TrainingType,
} from '../types/database';
import { applyGymTheme } from '../lib/theme';
import { compressImageToDataUrl, compressImageToWebP } from '../lib/imageCompressor';
import { DEFAULT_WELCOME_TEMPLATE, enrichMembers, formatTrainingType, todayISO } from '../lib/utils';
import { DemoStore, getInitialDemoStore, saveDemoStore } from '../lib/demoSeed';

interface EnrollOrRenewInput {
  memberId: string;
  planId: string | null;
  planName: string;
  startDate: string;
  endDate: string;
  planPrice: number;
  membershipFee?: number;
  discount: number;
  amountPaidNow: number;
  paymentMode: PaymentMode;
  notes?: string;
}

interface CreateMemberWithPlanInput {
  fullName: string;
  phone: string;
  trainingType: TrainingType;
  batchId: string | null;
  joinDate: string;
  notes: string;
  photoFile?: File | null;
  planId: string | null;
  planName: string;
  startDate: string;
  endDate: string;
  planPrice: number;
  membershipFee: number;
  discount: number;
  amountPaidNow: number;
  paymentMode: PaymentMode;
}

interface GymContextValue {
  loading: boolean;
  isDemo: boolean;
  session: Session | null;
  gym: Gym | null;
  batches: Batch[];
  plans: Plan[];
  members: Member[];
  enrichedMembers: EnrichedMember[];
  subscriptions: Subscription[];
  transactions: Transaction[];
  enterDemoMode: () => void;
  signOut: () => Promise<void>;
  refreshAll: () => Promise<void>;
  createGymOnboarding: (input: {
    name: string;
    phone: string;
    currency: string;
    theme_color: string;
    dark_mode: boolean;
    logoFile?: File | null;
  }) => Promise<void>;
  updateGymSettings: (
    updates: Partial<
      Pick<
        Gym,
        | 'name'
        | 'phone'
        | 'currency'
        | 'theme_color'
        | 'dark_mode'
        | 'whatsapp_template'
        | 'welcome_whatsapp_template'
      >
    >,
    logoFile?: File | null
  ) => Promise<void>;
  saveBatch: (batch: Partial<Batch> & { name: string; start_time: string; end_time: string; capacity: number }) => Promise<void>;
  deleteBatch: (id: string) => Promise<void>;
  savePlan: (plan: Partial<Plan> & { name: string; duration_days: number; price: number }) => Promise<void>;
  deletePlan: (id: string) => Promise<void>;
  createMemberWithSubscription: (input: CreateMemberWithPlanInput) => Promise<void>;
  updateMember: (id: string, updates: Partial<Member>, photoFile?: File | null) => Promise<void>;
  deleteMember: (id: string) => Promise<void>;
  renewOrAddSubscription: (input: EnrollOrRenewInput) => Promise<void>;
  collectBalanceDue: (subscriptionId: string, amount: number, paymentMode: PaymentMode) => Promise<void>;
  addTransaction: (tx: {
    type: TransactionType;
    category: string;
    amount: number;
    payment_mode: PaymentMode;
    transaction_date: string;
    notes: string;
  }) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
}

const GymContext = createContext<GymContextValue | undefined>(undefined);

const uid = () => crypto.randomUUID();

export const GymProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState<boolean>(() => localStorage.getItem('gympulse_demo_active') === '1');
  const [session, setSession] = useState<Session | null>(null);

  const [gym, setGym] = useState<Gym | null>(null);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  const syncFromDemo = (store: DemoStore) => {
    const hydratedGym: Gym = {
      ...store.gym,
      welcome_whatsapp_template: store.gym.welcome_whatsapp_template || DEFAULT_WELCOME_TEMPLATE,
    };
    setGym(hydratedGym);
    setBatches(store.batches);
    setPlans(store.plans);
    setMembers(store.members);
    setSubscriptions(store.subscriptions);
    setTransactions(store.transactions);
    applyGymTheme(hydratedGym.theme_color, hydratedGym.dark_mode, hydratedGym.name, hydratedGym.logo_url);
  };

  const persistDemo = (updater: (prev: DemoStore) => DemoStore) => {
    const current = getInitialDemoStore();
    const next = updater(current);
    saveDemoStore(next);
    syncFromDemo(next);
  };

  const fetchSupabaseData = async (activeSession: Session) => {
    setLoading(true);
    try {
      const { data: gymRow, error: gymErr } = await supabase
        .from('gyms')
        .select('*')
        .eq('owner_id', activeSession.user.id)
        .maybeSingle();

      if (gymErr) throw gymErr;

      if (!gymRow) {
        setGym(null);
        setBatches([]);
        setPlans([]);
        setMembers([]);
        setSubscriptions([]);
        setTransactions([]);
        return;
      }

      const loadedGym: Gym = {
        ...(gymRow as Gym),
        welcome_whatsapp_template: gymRow.welcome_whatsapp_template || DEFAULT_WELCOME_TEMPLATE,
      };
      setGym(loadedGym);
      applyGymTheme(loadedGym.theme_color, loadedGym.dark_mode, loadedGym.name, loadedGym.logo_url);

      const [bRes, pRes, mRes, sRes, tRes] = await Promise.all([
        supabase.from('batches').select('*').eq('gym_id', gymRow.id).order('start_time', { ascending: true }),
        supabase.from('plans').select('*').eq('gym_id', gymRow.id).order('duration_days', { ascending: true }),
        supabase.from('members').select('*').eq('gym_id', gymRow.id).eq('is_archived', false).order('created_at', { ascending: false }),
        supabase.from('subscriptions').select('*').eq('gym_id', gymRow.id).order('end_date', { ascending: false }),
        supabase.from('transactions').select('*').eq('gym_id', gymRow.id).order('transaction_date', { ascending: false }),
      ]);

      setBatches((bRes.data || []) as Batch[]);
      setPlans((pRes.data || []) as Plan[]);
      setMembers((mRes.data || []) as Member[]);
      setSubscriptions((sRes.data || []) as Subscription[]);
      setTransactions((tRes.data || []) as Transaction[]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isDemo) {
      const store = getInitialDemoStore();
      syncFromDemo(store);
      setLoading(false);
      return;
    }

    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      if (s) {
        fetchSupabaseData(s);
      } else {
        setLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (s) {
        fetchSupabaseData(s);
      } else {
        setGym(null);
        setLoading(false);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [isDemo]);

  const enterDemoMode = () => {
    localStorage.setItem('gympulse_demo_active', '1');
    setIsDemo(true);
    const store = getInitialDemoStore();
    syncFromDemo(store);
  };

  const signOut = async () => {
    if (isDemo) {
      localStorage.removeItem('gympulse_demo_active');
      setIsDemo(false);
      setGym(null);
      return;
    }
    await supabase.auth.signOut();
    setGym(null);
    setSession(null);
  };

  const refreshAll = async () => {
    if (isDemo) {
      syncFromDemo(getInitialDemoStore());
      return;
    }
    if (session) {
      await fetchSupabaseData(session);
    }
  };

  const uploadAsset = async (gymId: string, folder: string, file: File): Promise<string> => {
    if (isDemo) {
      return compressImageToDataUrl(file, 320);
    }
    const blob = await compressImageToWebP(file, 400, 0.78);
    const filePath = `${gymId}/${folder}/${Date.now()}.webp`;
    const { error: upErr } = await supabase.storage
      .from('gym-assets')
      .upload(filePath, blob, { contentType: 'image/webp', upsert: true });
    if (upErr) throw upErr;
    const { data } = supabase.storage.from('gym-assets').getPublicUrl(filePath);
    return data.publicUrl;
  };

  const createGymOnboarding: GymContextValue['createGymOnboarding'] = async (input) => {
    if (!session && !isDemo) throw new Error('Not authenticated');
    if (isDemo) {
      const logoUrl = input.logoFile ? await compressImageToDataUrl(input.logoFile) : null;
      persistDemo((prev) => ({
        ...prev,
        gym: {
          ...prev.gym,
          name: input.name,
          phone: input.phone,
          currency: input.currency,
          theme_color: input.theme_color,
          dark_mode: input.dark_mode,
          logo_url: logoUrl || prev.gym.logo_url,
        },
      }));
      return;
    }

    const { data: created, error } = await supabase
      .from('gyms')
      .insert({
        owner_id: session!.user.id,
        name: input.name,
        phone: input.phone,
        currency: input.currency,
        theme_color: input.theme_color,
        dark_mode: input.dark_mode,
      })
      .select('*')
      .single();

    if (error) throw error;

    let finalGym = created as Gym;

    if (input.logoFile) {
      const url = await uploadAsset(finalGym.id, 'branding', input.logoFile);
      const { data: updated } = await supabase
        .from('gyms')
        .update({ logo_url: url })
        .eq('id', finalGym.id)
        .select('*')
        .single();
      if (updated) finalGym = updated as Gym;
    }

    await Promise.all([
      supabase.from('plans').insert([
        { gym_id: finalGym.id, name: 'Monthly Plan', duration_days: 30, price: 1000 },
        { gym_id: finalGym.id, name: 'Quarterly Plan', duration_days: 90, price: 2700 },
        { gym_id: finalGym.id, name: 'Annual Plan', duration_days: 365, price: 9500 },
      ]),
      supabase.from('batches').insert([
        { gym_id: finalGym.id, name: 'Morning Batch (6–8 AM)', start_time: '06:00', end_time: '08:00', trainer_name: 'General', capacity: 30 },
        { gym_id: finalGym.id, name: 'Evening Batch (6–8 PM)', start_time: '18:00', end_time: '20:00', trainer_name: 'General', capacity: 30 },
      ]),
    ]);

    await fetchSupabaseData(session!);
  };

  const updateGymSettings: GymContextValue['updateGymSettings'] = async (updates, logoFile) => {
    if (!gym) return;
    let logoUrl = gym.logo_url;
    if (logoFile) {
      logoUrl = await uploadAsset(gym.id, 'branding', logoFile);
    }

    const payload = { ...updates, logo_url: logoUrl };

    if (isDemo) {
      persistDemo((prev) => ({
        ...prev,
        gym: { ...prev.gym, ...payload },
      }));
      return;
    }

    const { data, error } = await supabase
      .from('gyms')
      .update(payload)
      .eq('id', gym.id)
      .select('*')
      .single();
    if (error) throw error;
    const updatedGym = data as Gym;
    setGym(updatedGym);
    applyGymTheme(updatedGym.theme_color, updatedGym.dark_mode, updatedGym.name, updatedGym.logo_url);
  };

  const saveBatch: GymContextValue['saveBatch'] = async (batch) => {
    if (!gym) return;
    if (isDemo) {
      persistDemo((prev) => {
        if (batch.id) {
          return {
            ...prev,
            batches: prev.batches.map((b) => (b.id === batch.id ? ({ ...b, ...batch } as Batch) : b)),
          };
        }
        const created: Batch = {
          id: uid(),
          gym_id: gym.id,
          name: batch.name,
          start_time: batch.start_time,
          end_time: batch.end_time,
          trainer_name: batch.trainer_name || '',
          capacity: batch.capacity,
          created_at: new Date().toISOString(),
        };
        return { ...prev, batches: [...prev.batches, created] };
      });
      return;
    }

    if (batch.id) {
      const { error } = await supabase
        .from('batches')
        .update({
          name: batch.name,
          start_time: batch.start_time,
          end_time: batch.end_time,
          trainer_name: batch.trainer_name || '',
          capacity: batch.capacity,
        })
        .eq('id', batch.id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('batches').insert({
        gym_id: gym.id,
        name: batch.name,
        start_time: batch.start_time,
        end_time: batch.end_time,
        trainer_name: batch.trainer_name || '',
        capacity: batch.capacity,
      });
      if (error) throw error;
    }
    await refreshAll();
  };

  const deleteBatch = async (id: string) => {
    if (isDemo) {
      persistDemo((prev) => ({
        ...prev,
        batches: prev.batches.filter((b) => b.id !== id),
        members: prev.members.map((m) => (m.batch_id === id ? { ...m, batch_id: null } : m)),
      }));
      return;
    }
    const { error } = await supabase.from('batches').delete().eq('id', id);
    if (error) throw error;
    await refreshAll();
  };

  const savePlan: GymContextValue['savePlan'] = async (plan) => {
    if (!gym) return;
    if (isDemo) {
      persistDemo((prev) => {
        if (plan.id) {
          return {
            ...prev,
            plans: prev.plans.map((p) => (p.id === plan.id ? ({ ...p, ...plan } as Plan) : p)),
          };
        }
        const created: Plan = {
          id: uid(),
          gym_id: gym.id,
          name: plan.name,
          duration_days: plan.duration_days,
          price: plan.price,
          is_active: plan.is_active ?? true,
          created_at: new Date().toISOString(),
        };
        return { ...prev, plans: [...prev.plans, created] };
      });
      return;
    }

    if (plan.id) {
      const { error } = await supabase
        .from('plans')
        .update({
          name: plan.name,
          duration_days: plan.duration_days,
          price: plan.price,
          is_active: plan.is_active ?? true,
        })
        .eq('id', plan.id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('plans').insert({
        gym_id: gym.id,
        name: plan.name,
        duration_days: plan.duration_days,
        price: plan.price,
        is_active: true,
      });
      if (error) throw error;
    }
    await refreshAll();
  };

  const deletePlan = async (id: string) => {
    if (isDemo) {
      persistDemo((prev) => ({
        ...prev,
        plans: prev.plans.filter((p) => p.id !== id),
      }));
      return;
    }
    const { error } = await supabase.from('plans').delete().eq('id', id);
    if (error) throw error;
    await refreshAll();
  };

  // Helper to split total paid today into itemized Membership Fee vs Training Fee ledger entries
  const buildSplitIncomeRows = (params: {
    gymId: string;
    memberId: string;
    subscriptionId: string;
    memberName: string;
    planName: string;
    trainingType?: TrainingType;
    membershipFee: number;
    amountPaidNow: number;
    paymentMode: PaymentMode;
  }) => {
    const rows: Omit<Transaction, 'id' | 'created_at'>[] = [];
    if (params.amountPaidNow <= 0) return rows;

    const memFee = Math.max(0, Number(params.membershipFee || 0));
    const paidForMembership = Math.min(params.amountPaidNow, memFee);
    const paidForTraining = Math.max(0, params.amountPaidNow - paidForMembership);
    const trainingLabel = formatTrainingType(params.trainingType);

    if (paidForMembership > 0) {
      rows.push({
        gym_id: params.gymId,
        type: 'INCOME',
        category: 'MEMBERSHIP_FEE',
        amount: paidForMembership,
        payment_mode: params.paymentMode,
        transaction_date: todayISO(),
        subscription_id: params.subscriptionId,
        member_id: params.memberId,
        notes: `Admission / Membership Fee — ${params.memberName}`,
      });
    }

    if (paidForTraining > 0) {
      rows.push({
        gym_id: params.gymId,
        type: 'INCOME',
        category: 'TRAINING_FEE',
        amount: paidForTraining,
        payment_mode: params.paymentMode,
        transaction_date: todayISO(),
        subscription_id: params.subscriptionId,
        member_id: params.memberId,
        notes: `${params.planName} (${trainingLabel}) — ${params.memberName}`,
      });
    }

    return rows;
  };

  const createMemberWithSubscription: GymContextValue['createMemberWithSubscription'] = async (input) => {
    if (!gym) return;
    let photoUrl: string | null = null;
    if (input.photoFile) {
      photoUrl = await uploadAsset(gym.id, 'members', input.photoFile);
    }

    if (isDemo) {
      const memberId = uid();
      const subId = uid();
      const newMember: Member = {
        id: memberId,
        gym_id: gym.id,
        batch_id: input.batchId,
        full_name: input.fullName,
        phone: input.phone,
        training_type: input.trainingType,
        photo_url: photoUrl,
        join_date: input.joinDate,
        notes: input.notes,
        is_archived: false,
        created_at: new Date().toISOString(),
      };
      const newSub: Subscription = {
        id: subId,
        gym_id: gym.id,
        member_id: memberId,
        plan_id: input.planId,
        plan_name: input.planName,
        start_date: input.startDate,
        end_date: input.endDate,
        plan_price: input.planPrice,
        membership_fee: input.membershipFee,
        discount: input.discount,
        amount_paid: input.amountPaidNow,
        created_at: new Date().toISOString(),
      };
      const txRows = buildSplitIncomeRows({
        gymId: gym.id,
        memberId,
        subscriptionId: subId,
        memberName: input.fullName,
        planName: input.planName,
        trainingType: input.trainingType,
        membershipFee: input.membershipFee,
        amountPaidNow: input.amountPaidNow,
        paymentMode: input.paymentMode,
      }).map((r) => ({ ...r, id: uid(), created_at: new Date().toISOString() }));

      persistDemo((prev) => ({
        ...prev,
        members: [newMember, ...prev.members],
        subscriptions: [newSub, ...prev.subscriptions],
        transactions: [...txRows, ...prev.transactions],
      }));
      return;
    }

    const { data: createdMember, error: mErr } = await supabase
      .from('members')
      .insert({
        gym_id: gym.id,
        batch_id: input.batchId,
        full_name: input.fullName,
        phone: input.phone,
        training_type: input.trainingType,
        photo_url: photoUrl,
        join_date: input.joinDate,
        notes: input.notes,
      })
      .select('*')
      .single();

    if (mErr) throw mErr;

    const { data: createdSub, error: sErr } = await supabase
      .from('subscriptions')
      .insert({
        gym_id: gym.id,
        member_id: createdMember.id,
        plan_id: input.planId,
        plan_name: input.planName,
        start_date: input.startDate,
        end_date: input.endDate,
        plan_price: input.planPrice,
        membership_fee: input.membershipFee,
        discount: input.discount,
        amount_paid: input.amountPaidNow,
      })
      .select('*')
      .single();

    if (sErr) throw sErr;

    const txRows = buildSplitIncomeRows({
      gymId: gym.id,
      memberId: createdMember.id,
      subscriptionId: createdSub.id,
      memberName: input.fullName,
      planName: input.planName,
      trainingType: input.trainingType,
      membershipFee: input.membershipFee,
      amountPaidNow: input.amountPaidNow,
      paymentMode: input.paymentMode,
    });

    if (txRows.length > 0) {
      await supabase.from('transactions').insert(txRows);
    }

    await refreshAll();
  };

  const updateMember: GymContextValue['updateMember'] = async (id, updates, photoFile) => {
    if (!gym) return;
    let photoUrl = updates.photo_url;
    if (photoFile) {
      photoUrl = await uploadAsset(gym.id, 'members', photoFile);
    }
    const payload = { ...updates, ...(photoUrl !== undefined ? { photo_url: photoUrl } : {}) };

    if (isDemo) {
      persistDemo((prev) => ({
        ...prev,
        members: prev.members.map((m) => (m.id === id ? { ...m, ...payload } : m)),
      }));
      return;
    }

    const { error } = await supabase.from('members').update(payload).eq('id', id);
    if (error) throw error;
    await refreshAll();
  };

  const deleteMember = async (id: string) => {
    if (isDemo) {
      persistDemo((prev) => ({
        ...prev,
        members: prev.members.filter((m) => m.id !== id),
        subscriptions: prev.subscriptions.filter((s) => s.member_id !== id),
      }));
      return;
    }
    const { error } = await supabase.from('members').delete().eq('id', id);
    if (error) throw error;
    await refreshAll();
  };

  const renewOrAddSubscription: GymContextValue['renewOrAddSubscription'] = async (input) => {
    if (!gym) return;
    const member = members.find((m) => m.id === input.memberId);
    const memFee = Number(input.membershipFee || 0);

    if (isDemo) {
      const subId = uid();
      const newSub: Subscription = {
        id: subId,
        gym_id: gym.id,
        member_id: input.memberId,
        plan_id: input.planId,
        plan_name: input.planName,
        start_date: input.startDate,
        end_date: input.endDate,
        plan_price: input.planPrice,
        membership_fee: memFee,
        discount: input.discount,
        amount_paid: input.amountPaidNow,
        created_at: new Date().toISOString(),
      };
      const txRows = buildSplitIncomeRows({
        gymId: gym.id,
        memberId: input.memberId,
        subscriptionId: subId,
        memberName: member?.full_name || '',
        planName: `Renewal: ${input.planName}`,
        trainingType: member?.training_type,
        membershipFee: memFee,
        amountPaidNow: input.amountPaidNow,
        paymentMode: input.paymentMode,
      }).map((r) => ({ ...r, id: uid(), created_at: new Date().toISOString() }));

      persistDemo((prev) => ({
        ...prev,
        subscriptions: [newSub, ...prev.subscriptions],
        transactions: [...txRows, ...prev.transactions],
      }));
      return;
    }

    const { data: createdSub, error: sErr } = await supabase
      .from('subscriptions')
      .insert({
        gym_id: gym.id,
        member_id: input.memberId,
        plan_id: input.planId,
        plan_name: input.planName,
        start_date: input.startDate,
        end_date: input.endDate,
        plan_price: input.planPrice,
        membership_fee: memFee,
        discount: input.discount,
        amount_paid: input.amountPaidNow,
      })
      .select('*')
      .single();

    if (sErr) throw sErr;

    const txRows = buildSplitIncomeRows({
      gymId: gym.id,
      memberId: input.memberId,
      subscriptionId: createdSub.id,
      memberName: member?.full_name || '',
      planName: `Renewal: ${input.planName}`,
      trainingType: member?.training_type,
      membershipFee: memFee,
      amountPaidNow: input.amountPaidNow,
      paymentMode: input.paymentMode,
    });

    if (txRows.length > 0) {
      await supabase.from('transactions').insert(txRows);
    }

    await refreshAll();
  };

  const collectBalanceDue: GymContextValue['collectBalanceDue'] = async (subscriptionId, amount, paymentMode) => {
    if (!gym || amount <= 0) return;
    const sub = subscriptions.find((s) => s.id === subscriptionId);
    if (!sub) return;
    const member = members.find((m) => m.id === sub.member_id);
    const updatedPaid = Number(sub.amount_paid) + Number(amount);

    if (isDemo) {
      persistDemo((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.map((s) =>
          s.id === subscriptionId ? { ...s, amount_paid: updatedPaid } : s
        ),
        transactions: [
          {
            id: uid(),
            gym_id: gym.id,
            type: 'INCOME',
            category: 'DUE_COLLECTION',
            amount,
            payment_mode: paymentMode,
            transaction_date: todayISO(),
            subscription_id: subscriptionId,
            member_id: sub.member_id,
            notes: `Balance payment — ${member?.full_name || ''}`,
            created_at: new Date().toISOString(),
          },
          ...prev.transactions,
        ],
      }));
      return;
    }

    const { error } = await supabase
      .from('subscriptions')
      .update({ amount_paid: updatedPaid })
      .eq('id', subscriptionId);
    if (error) throw error;

    await supabase.from('transactions').insert({
      gym_id: gym.id,
      type: 'INCOME',
      category: 'DUE_COLLECTION',
      amount,
      payment_mode: paymentMode,
      transaction_date: todayISO(),
      subscription_id: subscriptionId,
      member_id: sub.member_id,
      notes: `Balance payment — ${member?.full_name || ''}`,
    });

    await refreshAll();
  };

  const addTransaction: GymContextValue['addTransaction'] = async (tx) => {
    if (!gym) return;
    if (isDemo) {
      persistDemo((prev) => ({
        ...prev,
        transactions: [
          {
            id: uid(),
            gym_id: gym.id,
            ...tx,
            subscription_id: null,
            member_id: null,
            created_at: new Date().toISOString(),
          },
          ...prev.transactions,
        ],
      }));
      return;
    }

    const { error } = await supabase.from('transactions').insert({
      gym_id: gym.id,
      ...tx,
    });
    if (error) throw error;
    await refreshAll();
  };

  const deleteTransaction = async (id: string) => {
    if (isDemo) {
      persistDemo((prev) => ({
        ...prev,
        transactions: prev.transactions.filter((t) => t.id !== id),
      }));
      return;
    }
    const { error } = await supabase.from('transactions').delete().eq('id', id);
    if (error) throw error;
    await refreshAll();
  };

  const enrichedMembers = useMemo(
    () => enrichMembers(members, subscriptions, batches),
    [members, subscriptions, batches]
  );

  return (
    <GymContext.Provider
      value={{
        loading,
        isDemo,
        session,
        gym,
        batches,
        plans,
        members,
        enrichedMembers,
        subscriptions,
        transactions,
        enterDemoMode,
        signOut,
        refreshAll,
        createGymOnboarding,
        updateGymSettings,
        saveBatch,
        deleteBatch,
        savePlan,
        deletePlan,
        createMemberWithSubscription,
        updateMember,
        deleteMember,
        renewOrAddSubscription,
        collectBalanceDue,
        addTransaction,
        deleteTransaction,
      }}
    >
      {children}
    </GymContext.Provider>
  );
};

export function useGym() {
  const ctx = useContext(GymContext);
  if (!ctx) throw new Error('useGym must be used within GymProvider');
  return ctx;
}
