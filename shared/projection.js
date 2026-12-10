export function projectSavings({ principal, contribution, rate, months, product }) {
  if (!Number.isSafeInteger(principal) || principal < 0 || !Number.isSafeInteger(contribution) || contribution < 0 ||
      !Number.isInteger(months) || months < 1 || months > 600 ||
      !Number.isFinite(rate) || rate < 0 || rate > 100 || !['fd', 'monthly'].includes(product)) return null;
  const recurring = product === 'monthly' ? contribution : 0;
  if (!principal && !recurring) return null;
  const monthlyLog = product === 'fd' ? Math.log1p(rate / 400) / 3 : Math.log1p(rate / 1200);
  const at = month => {
    const gain = Math.expm1(monthlyLog * month);
    const paid = principal + recurring * month;
    const total = Math.round(paid + principal * gain +
      (monthlyLog ? recurring * (gain / Math.expm1(monthlyLog) - month) : 0));
    return { month, paid, total, interest: total - paid };
  };
  const end = at(months);
  if (!Number.isSafeInteger(end.total)) return null;
  const columns = Math.min(6, months);
  const points = Array.from({ length: columns + 1 }, (_, index) => at(Math.round(index * months / columns)));
  return { ...end, points };
}
