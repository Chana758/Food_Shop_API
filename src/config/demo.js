// Demo accounts for visitors. The API creates them with database/seeders/DemoUserSeeder.php
// and stops them from deleting or exporting data (ProtectDemo middleware).
// Shown on the hosted site; on your computer only with VITE_DEMO=true.
export const IS_DEMO = import.meta.env.VITE_DEMO ? import.meta.env.VITE_DEMO === 'true' : import.meta.env.PROD;

export const DEMO_ACCOUNTS = [
  { role: 'customer', email: 'demo-user@example.com',  password: 'DemoUser@2026' },
  { role: 'staff',    email: 'demo-staff@example.com', password: 'DemoStaff@2026' },
  { role: 'admin',    email: 'demo-admin@example.com', password: 'DemoAdmin@2026' },
];
