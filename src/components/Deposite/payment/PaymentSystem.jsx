// Deposit page (/deposite): the shared payment UI with an amount the user types.
// When the admin has turned the Dynamic Deposit System off, the admin's message is shown instead.
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Landmark, Bitcoin } from 'lucide-react';
import PaymentFlow, { postProof } from '../../payment/PaymentFlow';
import { useAccess } from '../../AccessGate';
import { useUserAuth } from '../../../context/UserAuthContext';
import { API_BASE_URL } from '../../../api/config';
import { Page, Panel, Button, Loading } from '../../products/ui';

const INSTRUCTIONS = {
  title: "Let's Proceed with that Deposit",
  intro: 'To make a deposit, please follow these simple steps:',
  steps: [
    'Payment Information: Initiate the payment by transferring the funds to the provided payment details.',
    'Proof of Payment: After making the payment, upload the proof of payment in the designated section. This ensures a seamless update to your account.'
  ],
  outro: 'Once completed, our team will verify the payment and credit the amount to your account promptly. For any assistance, our dedicated support team is available to help you.'
};

export function useDepositSystem(token) {
  const [state, setState] = useState(undefined); // undefined = loading
  useEffect(() => {
    if (!token) return;
    axios.get(`${API_BASE_URL}/payments/deposit-system`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => setState(r.data.data))
      .catch(() => setState({ enabled: true, message: '' })); // never block deposits on a failed check
  }, [token]);
  return state;
}

export default function PaymentSystem() {
  const { token } = useUserAuth();
  const access = useAccess();
  const navigate = useNavigate();
  const system = useDepositSystem(token);

  if (system === undefined) return <Page title="Deposit funds" icon={Landmark}><Loading rows={3} /></Page>;
  if (!system.enabled) {
    return (
      <Page title="Deposit funds" icon={Landmark}>
        <Panel className="max-w-[560px]">
          <div className="flex flex-col items-center text-center py-6 px-2">
            <span className="w-12 h-12 rounded-2xl bg-amber-500/12 text-amber-400 flex items-center justify-center mb-4"><Landmark className="w-5 h-5" /></span>
            <p className="text-[15px] font-semibold">Bank & payment methods unavailable</p>
            <p className="text-[13px] text-neutral-400 mt-2 whitespace-pre-line max-w-[420px]">{system.message}</p>
            <div className="flex flex-wrap justify-center gap-2 mt-6">
              <Button variant="secondary" onClick={() => navigate(-1)}>Go back</Button>
              <Button onClick={() => navigate('/deposit/crypto')}><Bitcoin className="w-3.5 h-3.5" />Deposit crypto instead</Button>
            </div>
          </div>
        </Panel>
      </Page>
    );
  }

  return (
    <PaymentFlow
      purpose="Deposit"
      heading="Deposit funds"
      subheading="Send money with any method below, then upload your receipt. It is added to your balance once we confirm it."
      editableAmount
      minAmount={access.data?.minDeposit?.amount || 0}
      amountPlaceholder={(cur) => `Deposit Amount (${cur})`}
      instructions={INSTRUCTIONS}
      onSubmit={async ({ method, file, amount, currency }) => {
        await postProof('/payments/deposit', token, { paymentMethodId: method.methodId, amount, currency, paymentProof: file });
        return 'Deposit submitted. It is added to your balance once we confirm it.';
      }}
    />
  );
}
