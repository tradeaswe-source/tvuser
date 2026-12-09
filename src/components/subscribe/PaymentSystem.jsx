// /payment: the shared payment UI for account upgrades (default) and AI Smart Trader subscriptions (?mode=bot). The amount comes
// from the page that sent the user here; the server prices every payment itself.
import { useSearchParams } from 'react-router-dom';
import PaymentFlow, { postProof } from '../payment/PaymentFlow';
import { useUserAuth } from '../../context/UserAuthContext';

const UPGRADE_INSTRUCTIONS = {
  title: "Let's Proceed with that Upgrade",
  intro: 'To make a Upgrade, please follow these simple steps:'
};

export default function PaymentSystem() {
  const { token } = useUserAuth();
  const [params] = useSearchParams();
  const mode = params.get('mode');
  const amount = params.get('amount') || undefined;


  if (mode === 'reward') {
    const id = params.get('rewardClaim');
    return (
      <PaymentFlow
        purpose="Reward claim fee"
        heading="Pay your reward claim fee"
        subheading="Your reward invoice is reviewed once this payment is received."
        amount={amount}
        instructions={{ title: "Let's claim your reward", intro: 'To pay the claim fee, please follow these simple steps:' }}
        successRedirect="/rewards"
        onSubmit={async ({ method, file }) => {
          if (!id) throw new Error('Missing reward claim');
          await postProof(`/rewards/claims/${id}/pay`, token, { paymentMethod: method.methodId, paymentProof: file });
          return 'Fee paid. Your reward invoice is being reviewed and the reward is credited once approved.';
        }}
      />
    );
  }

  if (mode === 'bot') {
    const id = params.get('botSubscription');
    return (
      <PaymentFlow
        purpose="AI Smart Trader"
        heading="Start your AI Smart Trader"
        subheading="Your bot starts trading as soon as this payment is approved."
        amount={amount}
        instructions={{ title: "Let's start your bot", intro: 'To subscribe, please follow these simple steps:' }}
        successRedirect="/ai-trader"
        onSubmit={async ({ method, file }) => {
          if (!id) throw new Error('Missing bot subscription');
          await postProof(`/smart-bots/subscriptions/${id}/pay`, token, { paymentMethod: method.methodId, paymentProof: file });
          return 'Payment submitted. Your bot starts trading once it is approved.';
        }}
      />
    );
  }

  // Account upgrade
  const packageId = params.get('packageId');
  return (
    <PaymentFlow
      purpose="Account upgrade"
      heading="Upgrade your account"
      subheading="Your account upgrades as soon as this payment is approved."
      amount={amount}
      editableAmount={!amount}
      amountPlaceholder={(cur) => `upgrade Amount (${cur})`}
      instructions={UPGRADE_INSTRUCTIONS}
      onSubmit={async ({ method, file, amount: amt, currency }) => {
        await postProof('/upgradeinvoices', token, {
          paymentMethod: method.methodId,
          amount: parseFloat(String(amt ?? '').replace(/[^\d.]/g, '')) || undefined,
          currency,
          packageId: packageId || undefined,
          paymentProof: file
        });
        return 'Payment submitted. Your account upgrades as soon as it is approved.';
      }}
    />
  );
}
