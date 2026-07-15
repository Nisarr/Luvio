import React from 'react';
import { LegalPage } from '@/src/components/LegalPage';

export default function Privacy() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="June 2026"
      sections={[
        {
          heading: 'Overview',
          body: 'Luvio ("we", "our", "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, and safeguard your personal information when you use the Luvio mobile app and any related services.',
        },
        {
          heading: 'Information We Collect',
          body: 'We collect: (a) account information (name, username, email, phone number, password hash, profile photo, city, country); (b) content you create (job posts, marketplace listings, messages, reviews); (c) location data (only with your permission, to show nearby jobs and listings); (d) usage data (screens visited, features used, device type); (e) payment metadata handled by our payment processor Stripe.',
        },
        {
          heading: 'How We Use Your Information',
          body: 'To operate the Luvio platform, connect you with nearby users, deliver notifications, process payments, prevent fraud, comply with legal obligations, and improve the service. We never sell your data to third parties.',
        },
        {
          heading: 'Sharing Your Information',
          body: 'We share limited information: with other Luvio users you interact with (your public profile, ratings, posts); with service providers (Stripe for payments, Twilio/SendGrid for verification, cloud hosting, analytics); when required by law or to protect safety.',
        },
        {
          heading: 'Your Rights',
          body: 'You can access, edit, or delete your profile at any time in the Profile tab. You can request full data export or account deletion by contacting us at support@luvio.it.',
        },
        {
          heading: 'Data Retention',
          body: 'We keep your account data as long as your account is active. Deleted accounts and their content are permanently removed within 30 days, except where retention is required by law.',
        },
        {
          heading: 'Children',
          body: 'Luvio is not intended for users under 18. We do not knowingly collect information from children.',
        },
        {
          heading: 'Changes',
          body: 'We may update this policy from time to time. Material changes will be notified in the app.',
        },
        {
          heading: 'Contact',
          body: 'Questions? Email us at support@luvio.it.',
        },
      ]}
    />
  );
}
