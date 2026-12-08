import { BaseEntity } from './BaseEntity.js';

/**
 * User domain model encapsulating campus role permissions and identity metadata.
 */
export class User extends BaseEntity {
  #fullName;
  #email;
  #role;
  #department;
  #campusId;
  #phone;
  #isActive;

  constructor(data = {}) {
    super(data);
    this.#fullName = data.full_name || data.fullName || 'Campus Member';
    this.#email = data.email || '';
    this.#role = (data.role || 'student').toLowerCase();
    this.#department = data.department || '';
    this.#campusId = data.campus_id || data.campusId || '';
    this.#phone = data.phone || '';
    this.#isActive = data.is_active !== false;
  }

  get fullName() {
    return this.#fullName;
  }

  get email() {
    return this.#email;
  }

  get role() {
    return this.#role;
  }

  get department() {
    return this.#department;
  }

  get campusId() {
    return this.#campusId;
  }

  get phone() {
    return this.#phone;
  }

  get isActive() {
    return this.#isActive;
  }

  isAdmin() {
    return this.#role === 'admin' && this.#isActive;
  }

  isFaculty() {
    return this.#role === 'faculty';
  }

  isStudent() {
    return this.#role === 'student';
  }

  canModerate() {
    return this.isAdmin();
  }

  getInitials() {
    return this.#fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');
  }

  getRoleLabel() {
    const labels = {
      admin: 'Administrator',
      faculty: 'Faculty Member',
      student: 'Student',
    };
    return labels[this.#role] || 'Campus Member';
  }

  getRoleBadgeClasses() {
    const styles = {
      admin: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      faculty: 'bg-sky-100 text-sky-800 border-sky-200',
      student: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    };
    return styles[this.#role] || 'bg-slate-100 text-slate-700 border-slate-200';
  }

  toJSON() {
    return {
      ...super.toJSON(),
      full_name: this.#fullName,
      email: this.#email,
      role: this.#role,
      department: this.#department,
      campus_id: this.#campusId,
      phone: this.#phone,
      is_active: this.#isActive,
    };
  }
}
