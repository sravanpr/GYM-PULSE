import { EnrichedMember, Member, Subscription, Batch, MemberStatus } from '../types/database';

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
      const due = Math.max(0, Number(s.plan_price) - Number(s.discount || 0) - Number(s.amount_paid));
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
      latestSub,
      status,
      daysLeft,
      totalBalanceDue,
      batchName: member.batch_id ? batchMap.get(member.batch_id) || null : null,
    };
  });
}

export function buildWhatsAppLink(params: {
  phone: string;
  template: string;
  memberName: string;
  gymName: string;
  expiryDate: string;
  balanceDueFormatted: string;
}): string {
  let digits = params.phone.replace(/[^0-9]/g, '');
  if (digits.length === 10) {
    // Default 10-digit numbers to +91 if country code omitted
    digits = `91${digits}`;
  }

  const msg = params.template
    .replace(/\{member_name\}/g, params.memberName)
    .replace(/\{gym_name\}/g, params.gymName)
    .replace(/\{expiry_date\}/g, params.expiryDate)
    .replace(/\{balance_due\}/g, params.balanceDueFormatted);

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
