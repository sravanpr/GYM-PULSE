import { EnrichedMember, Member, Subscription, Batch, MemberStatus, TrainingType } from '../types/database';

export const DEFAULT_WELCOME_TEMPLATE =
  "Welcome to {gym_name}, {member_name}! 💪 Your enrollment ({training_type}) is confirmed. Membership Fee: {membership_fee} | Training Fee: {training_fee} | Total Paid: {amount_paid} | Valid till: {expiry_date}. Let's crush your goals!";

export function formatTrainingType(type?: TrainingType): string {
  if (type === 'CARDIO') return 'Cardio Only';
  if (type === 'STRENGTH') return 'Strength Training Only';
  return 'Cardio + Strength';
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(startDateISO: string, days: number): string {
  const [y, m, d] = startDateISO.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function diffDaysFromToday(targetDateISO: string): number {
  const [ty, tm, td] = targetDateISO.split('-').map(Number);
  const target = new Date(ty, (tm || 1) - 1, td || 1);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((target.getTime() - today.getTime()) / msPerDay);
}

export function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatMoney(amount: number, currency = '₹'): string {
  const val = Number(amount || 0);
  return `${currency}${val.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function enrichMembers(
  members: Member[],
  subscriptions: Subscription[],
  batches: Batch[]
): EnrichedMember[] {
  const batchMap = new Map(batches.map((b) => [b.id, b.name]));
  const subsByMember = new Map<string, Subscription[]>();

  for (const sub of subscriptions) {
    const arr = subsByMember.get(sub.member_id) || [];
    arr.push(sub);
    subsByMember.set(sub.member_id, arr);
  }

  return members.map((member) => {
    const mSubs = (subsByMember.get(member.id) || []).sort((a, b) =>
      b.end_date.localeCompare(a.end_date)
    );
    const latestSub = mSubs[0] || null;
    const totalBalanceDue = mSubs.reduce((acc, s) => {
      const totalPayable =
        Number(s.plan_price) + Number(s.membership_fee || 0) - Number(s.discount || 0);
      const due = Math.max(0, totalPayable - Number(s.amount_paid));
      return acc + due;
    }, 0);

    let status: MemberStatus = 'NO_PLAN';
    let daysLeft: number | null = null;

    if (latestSub) {
      daysLeft = diffDaysFromToday(latestSub.end_date);
      if (daysLeft < 0) {
        status = 'EXPIRED';
      } else if (daysLeft <= 5) {
        status = 'EXPIRING_SOON';
      } else {
        status = 'ACTIVE';
      }
    }

    return {
      ...member,
      training_type: member.training_type || 'BOTH',
      latestSub,
      status,
      daysLeft,
      totalBalanceDue,
      batchName: member.batch_id ? batchMap.get(member.batch_id) || null : null,
    };
  });
}

function normalizePhone(phone: string): string {
  let digits = phone.replace(/[^0-9]/g, '');
  if (digits.length === 10) {
    digits = `91${digits}`;
  }
  return digits;
}

export function buildWhatsAppLink(params: {
  phone: string;
  template: string;
  memberName: string;
  gymName: string;
  expiryDate: string;
  balanceDueFormatted: string;
  trainingType?: TrainingType;
}): string {
  const digits = normalizePhone(params.phone);
  const msg = params.template
    .replace(/\{member_name\}/g, params.memberName)
    .replace(/\{gym_name\}/g, params.gymName)
    .replace(/\{expiry_date\}/g, params.expiryDate)
    .replace(/\{balance_due\}/g, params.balanceDueFormatted)
    .replace(/\{training_type\}/g, formatTrainingType(params.trainingType));

  return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
}

export function buildWelcomeWhatsAppLink(params: {
  phone: string;
  template?: string;
  memberName: string;
  gymName: string;
  planName: string;
  trainingType?: TrainingType;
  membershipFeeFormatted: string;
  trainingFeeFormatted: string;
  amountPaidFormatted: string;
  balanceDueFormatted: string;
  startDate: string;
  expiryDate: string;
}): string {
  const digits = normalizePhone(params.phone);
  const rawTemplate = params.template?.trim() ? params.template : DEFAULT_WELCOME_TEMPLATE;

  const msg = rawTemplate
    .replace(/\{member_name\}/g, params.memberName)
    .replace(/\{gym_name\}/g, params.gymName)
    .replace(/\{plan_name\}/g, params.planName)
    .replace(/\{training_type\}/g, formatTrainingType(params.trainingType))
    .replace(/\{membership_fee\}/g, params.membershipFeeFormatted)
    .replace(/\{training_fee\}/g, params.trainingFeeFormatted)
    .replace(/\{amount_paid\}/g, params.amountPaidFormatted)
    .replace(/\{balance_due\}/g, params.balanceDueFormatted)
    .replace(/\{start_date\}/g, params.startDate)
    .replace(/\{expiry_date\}/g, params.expiryDate);

  return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
}

export function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
