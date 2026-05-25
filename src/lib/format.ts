export function formatRs(amount: number): string {
  return "Rs. " + amount.toLocaleString("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatRsCompact(amount: number): string {
  return "Rs. " + Math.round(amount).toLocaleString("en-LK");
}