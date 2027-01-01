export type CountryCode = "US" | "CA";

export const COUNTRY_COOKIE = "lv_country";

export function parseCountry(value: string | undefined | null): CountryCode {
  return value === "CA" ? "CA" : "US";
}

export type CountryMeta = {
  code: CountryCode;
  name: string;
  shortLabel: string;
  currency: "USD" | "CAD";
  symbol: "$" | "C$";
  locale: "en-US" | "en-CA";
  taxLabel: string;
  href: "/usa" | "/canada";
  accounts: { name: string; summary: string }[];
  officialSources: { label: string; url: string }[];
};

export const COUNTRIES: Record<CountryCode, CountryMeta> = {
  US: {
    code: "US",
    name: "United States",
    shortLabel: "USA · USD",
    currency: "USD",
    symbol: "$",
    locale: "en-US",
    taxLabel: "Federal & State Tax",
    href: "/usa",
    accounts: [
      { name: "401(k) & Employer Match", summary: "Tax-advantaged workplace retirement plan with pre-tax or Roth options." },
      { name: "Roth IRA", summary: "After-tax contributions with qualified tax-free growth and retirement withdrawals." },
      { name: "Traditional IRA", summary: "Potential pre-tax deduction today with tax-deferred compounding." },
      { name: "Social Security", summary: "Federal retirement benefit based on lifetime covered earnings and claiming age." },
    ],
    officialSources: [
      { label: "IRS Retirement Plans", url: "https://www.irs.gov/retirement-plans" },
      { label: "Social Security Administration (SSA)", url: "https://www.ssa.gov/benefits/retirement/" },
      { label: "Consumer Financial Protection Bureau (CFPB)", url: "https://www.consumerfinance.gov/" },
    ],
  },
  CA: {
    code: "CA",
    name: "Canada",
    shortLabel: "Canada · CAD",
    currency: "CAD",
    symbol: "C$",
    locale: "en-CA",
    taxLabel: "Federal & Provincial Tax",
    href: "/canada",
    accounts: [
      { name: "RRSP", summary: "Registered Retirement Savings Plan offering tax-deductible contributions and tax-deferred growth." },
      { name: "TFSA", summary: "Tax-Free Savings Account with tax-free compounding and flexible tax-free withdrawals." },
      { name: "FHSA", summary: "First Home Savings Account combining RRSP-style deductions with TFSA-style tax-free qualifying home withdrawals." },
      { name: "CPP & OAS", summary: "Canada Pension Plan and Old Age Security federal retirement benefits." },
    ],
    officialSources: [
      { label: "Canada Revenue Agency (CRA) — Savings & Pension Plans", url: "https://www.canada.ca/en/services/taxes/savings-and-pension-plans.html" },
      { label: "Service Canada — CPP & OAS", url: "https://www.canada.ca/en/services/benefits/publicpensions.html" },
      { label: "Financial Consumer Agency of Canada (FCAC)", url: "https://www.canada.ca/en/financial-consumer-agency.html" },
    ],
  },
};

const usdFmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const cadFmt = new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 });

export function formatMoney(value: number, country: CountryCode = "US"): string {
  const safe = Object.is(Math.round(value), -0) ? 0 : Math.round(value);
  return country === "CA" ? `C${cadFmt.format(safe)}` : usdFmt.format(safe);
}

export function formatMoneyShort(value: number, country: CountryCode = "US"): string {
  const prefix = country === "CA" ? "C$" : "$";
  const abs = Math.abs(value);
  const short = (n: number, unit: string) => `${prefix}${n.toFixed(Math.abs(n) >= 100 ? 0 : 1).replace(/\.0$/, "")}${unit}`;
  if (abs >= 1e9) return short(value / 1e9, "B");
  if (abs >= 1e6) return short(value / 1e6, "M");
  if (abs >= 1e3) return short(value / 1e3, "K");
  return `${prefix}${Math.round(value)}`;
}
