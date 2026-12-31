import type { Metadata } from "next";
import { LegalPage } from "@/components/site/legal";

export const metadata: Metadata = { title: "Financial Disclaimer", description: "Calculators and resources are educational estimates, not personalised financial advice.", alternates: { canonical: "/disclaimer" } };

export default function DisclaimerPage() {
  return (
    <LegalPage title="Financial Disclaimer" intro="Calculators and resources on this site are educational estimates. They are not personalised financial advice.">
      <h2>No personal advice</h2>
      <p>Nothing on this site takes your income, goals, debts, tax position or attitude to risk into account. LifeVerage does not recommend that you buy, sell or hold any product. Before a significant decision, speak to a qualified adviser who is registered where you live.</p>
      <h2>Estimates, not promises</h2>
      <p>Calculators apply a formula to the numbers you enter. They assume steady returns, interest or inflation, and real life is not steady. Taxes, fees and charges are left out unless a calculator says otherwise. No result is guaranteed, and actual results can be much higher or lower.</p>
      <h2>Investment risk</h2>
      <p>Investments can lose value, including the amount you put in. Past performance does not show what will happen in future.</p>
      <h2>Examples</h2>
      <p>People, salaries and balances in videos and files are illustrations unless stated otherwise.</p>
      <h2>Accuracy</h2>
      <p>Rates, tax rules and product terms change. Check current information with the official source or provider before you act.</p>
    </LegalPage>
  );
}
