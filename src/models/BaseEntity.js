/**
 * BaseEntity demonstrates Object-Oriented encapsulation using ES2022 private fields.
 * All domain models inherit common identity and timestamp management from this base class.
 */
export class BaseEntity {
  #id;
  #createdAt;
  #updatedAt;

  constructor({ id = null, created_at = null, updated_at = null } = {}) {
    this.#id = id;
    this.#createdAt = created_at ? new Date(created_at) : null;
    this.#updatedAt = updated_at ? new Date(updated_at) : null;
  }

  get id() {
    return this.#id;
  }

  get createdAt() {
    return this.#createdAt;
  }

  get updatedAt() {
    return this.#updatedAt;
  }

  getFormattedCreatedDate() {
    if (!this.#createdAt || Number.isNaN(this.#createdAt.getTime())) return 'Recently';
    return this.#createdAt.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  toJSON() {
    return {
      id: this.#id,
      created_at: this.#createdAt ? this.#createdAt.toISOString() : null,
      updated_at: this.#updatedAt ? this.#updatedAt.toISOString() : null,
    };
  }
}
