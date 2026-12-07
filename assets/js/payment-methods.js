/**
 * The payment methods CWR accepts. The one list for the whole site:
 *   - /pay (pay.html): the in-person QR page
 *   - client portal Pay now (client-portal.js)
 *   - invoice PDF footer (business-doc-shared.js)
 * Add or drop a method here only. QR files live in assets/images/payments/
 * (cropped QR, not the app screenshot). Bump this file's ?v= in index.html,
 * portal.html and pay.html after a change.
 */
(function () {
  'use strict';

  window.CwrPaymentMethods = [
    {
      id: 'zelle',
      label: 'Zelle',
      qr: '/assets/images/payments/zelle-qr.png',
      handle: 'ruben.jim.co@gmail.com or 559 653 7380',
      app: 'your bank or Zelle app'
    },
    {
      id: 'paypal',
      label: 'PayPal',
      qr: '/assets/images/payments/paypal-qr.png?v=full-20260820',
      handle: 'jruben447@gmail.com',
      app: 'PayPal'
    },
    {
      id: 'venmo',
      label: 'Venmo',
      qr: '/assets/images/payments/venmo-qr.png',
      handle: '@RubenDEV',
      app: 'Venmo'
    }
  ];
})();
