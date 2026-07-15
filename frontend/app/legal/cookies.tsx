import React from 'react';
import { LegalPage } from '@/src/components/LegalPage';

export default function Cookies() {
  return (
    <LegalPage
      title="Cookie Policy"
      updated="June 2026"
      sections={[
        {
          heading: 'What are cookies?',
          body: 'Cookies are small text files stored on your device that help apps and websites remember your preferences. In the Luvio mobile app, we use secure device storage (SecureStore/AsyncStorage) instead of browser cookies to hold your login token and preferences.',
        },
        {
          heading: 'What we store on your device',
          body: '(1) Your login token (kept secure); (2) Your language preference; (3) Your currency preference; (4) Your theme (light/dark); (5) Cached data to speed up the app.',
        },
        {
          heading: 'Third-party storage',
          body: 'Stripe (when you make a payment) and Google Maps / Apple Maps (when you view maps) may set their own cookies or storage as governed by their own policies.',
        },
        {
          heading: 'Managing storage',
          body: 'You can clear Luvio\u2019s stored data at any time by logging out or uninstalling the app. Clearing this data will sign you out and reset preferences.',
        },
      ]}
    />
  );
}
