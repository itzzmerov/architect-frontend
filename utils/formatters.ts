export const formatBudget = (
  value: string | number | null | undefined,
): string => {
  if (!value) return "0";

  const num = typeof value === "string" ? parseFloat(value) : value;

  if (num >= 1000000) {
    return (num / 1000000).toFixed(num % 1000000 === 0 ? 0 : 1) + "M";
  } else if (num >= 1000) {
    return (num / 1000).toFixed(num % 1000 === 0 ? 0 : 1) + "K";
  }

  return num.toString();
};
