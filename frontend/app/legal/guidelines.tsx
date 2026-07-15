import React from 'react';
import { LegalPage } from '@/src/components/LegalPage';

export default function Guidelines() {
  return (
    <LegalPage
      title="Community Guidelines"
      updated="June 2026"
      sections={[
        {
          heading: 'Be kind and respectful',
          body: 'Luvio is a community of neighbors helping neighbors. Treat every user the way you would like to be treated.',
        },
        {
          heading: 'Be honest',
          body: 'Post accurate job descriptions, listings, and prices. Use real photos. Do not exaggerate skills or ratings.',
        },
        {
          heading: 'Stay safe',
          body: 'Meet in public places for item exchanges when possible. Tell a friend where you are going. Verify identity via phone/email verification badges before hiring.',
        },
        {
          heading: 'No hate speech, harassment, or violence',
          body: 'Content that attacks people based on race, religion, gender, orientation, disability, or nationality is not allowed. Threats and harassment lead to immediate account suspension.',
        },
        {
          heading: 'No illegal activity',
          body: 'Do not post jobs or items that are illegal in your country. Do not sell stolen goods, weapons, drugs, or counterfeit products.',
        },
        {
          heading: 'No spam or scams',
          body: 'Do not create fake accounts, post duplicate listings, or send phishing/scam messages. Report any suspicious behavior using the Report button.',
        },
        {
          heading: 'Respect privacy',
          body: 'Do not share personal information about other users (address, phone number, photos) without their permission.',
        },
        {
          heading: 'Reporting',
          body: 'If you see content that breaks these guidelines, tap the report icon on the post or user profile. Our team reviews reports within 48 hours.',
        },
      ]}
    />
  );
}
