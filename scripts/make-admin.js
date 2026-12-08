import { get, update } from '../server/db.js';

const email = (process.argv[2] || '').trim().toLowerCase();
const user = email && get('SELECT id FROM profiles WHERE email = ?', email);

if (!user) {
  console.error('Usage: npm run make-admin -- you@university.edu   (register that account in the app first)');
  process.exit(1);
}
update('profiles', user.id, { role: 'admin', is_active: true });
console.log(`${email} is now an administrator. Refresh the app to see the Admin Console.`);
