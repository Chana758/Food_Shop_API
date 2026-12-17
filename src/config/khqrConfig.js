
// Fake by default, so nobody can send real money from the demo.
export const BAKONG_ACCOUNT_ID = import.meta.env.VITE_BAKONG_ACCOUNT_ID || 'demo_fake@abaa';
export const IS_DEMO_KHQR = !import.meta.env.VITE_BAKONG_ACCOUNT_ID;
export const MERCHANT_NAME = 'KHMER FRESH';
export const MERCHANT_CITY = 'Phnom Penh';

export const SUPPORTED_BANKS = [
  { code: 'ABA', label: 'ABA Bank' },
  { code: 'ACLEDA', label: 'ACLEDA Bank' },
  { code: 'WING', label: 'Wing Bank' },
  { code: 'CANADIA', label: 'Canadia Bank' },
  { code: 'VATTANAC', label: 'Vattanac Bank' },
  { code: 'BAKONG', label: 'Bakong' },
];

export const ENABLE_TEST_PAYMENT = import.meta.env.DEV;