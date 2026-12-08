// Optional demo data. Safe to run once; it does nothing if items already exist.
import { randomBytes } from 'node:crypto';
import { get, insert, run, transaction } from '../server/db.js';
import { hashPassword } from '../server/auth.js';

if (get('SELECT id FROM items LIMIT 1')) {
  console.log('Items already exist; nothing seeded.');
  process.exit(0);
}

const daysAgo = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
const ITEMS = [
  ['electronics', 'Silver MacBook Pro 14-inch Charger & USB-C Cable', 'found', 'Found a 67W Apple USB-C power adapter with a braided white cable left near the quiet study outlets on the 2nd floor.', 'Has a small blue tape marker wrapped near the MagSafe connector.', 'Main Library - 2nd Floor Study Hall', 2, 'library-desk@university.edu', 'approved'],
  ['id-cards-keys', 'University Student ID Card & Brass Dorm Key', 'lost', 'Lost my university smart ID card inside a navy blue silicone sleeve attached to a single brass key.', 'Lanyard has an Engineering Society pin attached.', 'Science & Engineering Building - Room 204', 1, 'student.support@university.edu', 'approved'],
  ['bags-backpacks', 'Charcoal North Face Borealis Backpack', 'lost', 'Left my charcoal gray backpack near the cafeteria courtyard tables after afternoon seminar. Contains calculus notes.', 'Front mesh pocket holds a green highlighter and mechanical pencil.', 'Student Union Cafeteria', 3, 'campus.safety@university.edu', 'approved'],
  ['books-notes', 'Introduction to Algorithms (4th Ed.) Hardcover', 'found', 'Hardcover CLRS algorithms textbook left on the front row bench of Lecture Theatre B after CS301.', 'Bookmark inside chapter 15 with handwritten recursion tree notes.', 'Computer Science Block - Lecture Theatre B', 4, 'cs.office@university.edu', 'recovered'],
  ['accessories-jewelry', 'Matte Black Hydro Flask 32oz Water Bottle', 'found', 'Insulated matte black water bottle with straw lid found outside the athletic complex lockers.', 'Two university robotics club stickers on the bottom half.', 'Campus Sports & Recreation Center', 5, 'recreation@university.edu', 'pending'],
];

const email = 'demo.admin@university.edu';
const password = `Demo1-${randomBytes(6).toString('hex')}`;
let created = false;

transaction(() => {
  let user = get('SELECT id FROM profiles ORDER BY created_at LIMIT 1');
  if (!user) {
    user = insert('profiles', { email, full_name: 'Demo Administrator', role: 'admin' });
    run('INSERT INTO credentials (user_id, password_hash) VALUES (?,?)', user.id, hashPassword(password));
    created = true;
  }
  for (const [slug, title, type, description, details, location, ago, contact, status] of ITEMS) {
    insert('items', {
      user_id: user.id,
      category_id: get('SELECT id FROM categories WHERE slug = ?', slug).id,
      title, item_type: type, description, identifying_details: details, location,
      event_date: daysAgo(ago), contact_info: contact, status,
      recovered_at: status === 'recovered' ? new Date().toISOString() : null,
    });
  }
});

console.log(`Seeded ${ITEMS.length} demo items.`);
if (created) console.log(`Demo admin login:\n  email:    ${email}\n  password: ${password}\n(Shown only once.)`);
