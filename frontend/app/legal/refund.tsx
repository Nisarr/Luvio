import React from 'react';
import { LegalPage } from '@/src/components/LegalPage';

export default function Refund() {
  return (
    <LegalPage
      title="Refund Policy"
      updated="June 2026"
      sections={[
        {
          heading: 'Scope',
          body: 'This policy applies to in-app payments made through Luvio (Stripe). Cash payments are between users and are not refundable through Luvio.',
        },
        {
          heading: 'When a refund can be requested',
          body: 'You may request a refund within 7 days of payment if: (a) the worker did not perform the agreed work; (b) the item sold was materially different from the listing; (c) the transaction was fraudulent.',
        },
        {
          heading: 'How to request a refund',
          body: 'Open the payment record from Profile \u2192 Activity \u2192 Payments, tap "Request refund", and describe the issue. Provide any supporting photos or chat screenshots. We aim to review within 5 business days.',
        },
        {
          heading: 'Decision',
          body: 'Refunds are granted at Luvio\u2019s discretion after reviewing evidence from both parties. Approved refunds return to your original payment method within 5\u201310 business days depending on your bank.',
        },
        {
          heading: 'Chargebacks',
          body: 'If you initiate a chargeback with your bank without contacting us first, your account may be suspended pending investigation.',
        },
        {
          heading: 'Contact',
          body: 'Questions? Email refunds@luvio.it.',
        },
      ]}
    />
  );
}
