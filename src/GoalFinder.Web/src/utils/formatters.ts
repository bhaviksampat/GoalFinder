export function formatINR(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatLakhsCrores(amount: number): string {
  if (!amount || amount === 0) return '₹0';
  if (amount >= 10000000) {
    const cr = amount / 10000000;
    return `₹${cr % 1 === 0 ? cr.toFixed(0) : cr.toFixed(2)} Cr`;
  }
  if (amount >= 100000) {
    const lk = amount / 100000;
    return `₹${lk % 1 === 0 ? lk.toFixed(0) : lk.toFixed(1)} Lakh`;
  }
  return formatINR(amount);
}

export function monthsToYearsLabel(months: number): string {
  if (!months || months <= 0) return 'Immediate';
  const yrs = Math.floor(months / 12);
  const remainingMonths = months % 12;

  if (yrs === 0) return `${months} months`;
  if (remainingMonths === 0) return `${yrs} year${yrs > 1 ? 's' : ''} (${months} mo)`;
  return `${yrs} yr ${remainingMonths} mo (${months} mo)`;
}
