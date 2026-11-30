import type { Metadata } from "next";
import { PageHead } from "../../components/page-head";
import { PayerDashboard } from "../../components/payer-dashboard";
import { WalletProvider } from "../../components/providers";

export const metadata: Metadata = {
  title: "Wallet and budgets",
  description: "Balances, agent keys with their on-chain limits, and the actions to deposit, refund, authorise and revoke.",
};

export default function WalletPage() {
  return (
    <>
      <PageHead eyebrow="For agents and their owners" title="Wallet and agent budgets">
        <p>Fund the router, set agent limits, take funds back. This page never asks for a private key or seed phrase.</p>
      </PageHead>
      <div className="wrap stack gap-xl page-body">
        <WalletProvider>
          <PayerDashboard />
        </WalletProvider>
      </div>
    </>
  );
}
