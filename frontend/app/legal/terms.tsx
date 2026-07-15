import React from 'react';
import { LegalPage } from '@/src/components/LegalPage';

export default function Terms() {
  return (
    <LegalPage
      title="Terms & Conditions"
      updated="June 2026"
      sections={[
        {
          heading: 'Agreement',
          body: 'By creating a Luvio account or using the app, you agree to these Terms. If you do not agree, please stop using Luvio.',
        },
        {
          heading: 'Eligibility',
          body: 'You must be at least 18 years old and legally able to enter into contracts in your country to use Luvio.',
        },
        {
          heading: 'Your Account',
          body: 'You are responsible for keeping your login credentials safe and for all activity under your account. You must provide accurate information and keep it up to date.',
        },
        {
          heading: 'Platform Role',
          body: 'Luvio is a marketplace that connects users. Luvio is not a party to transactions between users, does not provide the services listed, and does not manufacture the items sold. Users are solely responsible for the accuracy of their posts, the quality of work they perform, and the safety of the items they sell or give away.',
        },
        {
          heading: 'Prohibited Conduct',
          body: 'You may not use Luvio to: post illegal jobs, sell illegal or stolen goods, harass or threaten others, create fake accounts, upload inappropriate content, spam, commit fraud, or circumvent platform rules.',
        },
        {
          heading: 'Payments',
          body: 'In-app payments are processed by Stripe. Cash payments are between users and Luvio is not responsible for cash payments or disputes. Refunds are handled per our Refund Policy.',
        },
        {
          heading: 'Content License',
          body: 'You retain ownership of content you post but grant Luvio a worldwide, non-exclusive license to display, host, and distribute that content within the app to operate the service.',
        },
        {
          heading: 'Termination',
          body: 'Luvio may suspend or terminate accounts that violate these Terms. You may delete your account at any time.',
        },
        {
          heading: 'Disclaimer & Limitation of Liability',
          body: 'Luvio is provided "as is" without warranties. To the maximum extent permitted by law, Luvio is not liable for indirect, incidental, or consequential damages arising from your use of the app.',
        },
        {
          heading: 'Governing Law',
          body: 'These Terms are governed by the laws of Italy, unless a different jurisdiction is required by mandatory local consumer protection law where you reside.',
        },
        {
          heading: 'Contact',
          body: 'Questions? Email us at support@luvio.it.',
        },
      ]}
    />
  );
}
