import { ITEM_CATEGORIES, ItemCategory } from '../types/foundly';

export const BLUEPRINT_LIMITS = {
  userNameMin: 2,
  userNameMax: 80,
  emailMin: 5,
  emailMax: 160,
  emailPattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  itemNameMin: 2,
  itemNameMax: 120,
  descriptionMin: 10,
  descriptionMax: 1000,
  colourMin: 2,
  colourMax: 50,
  locationMin: 2,
  locationMax: 150,
  datePattern: /^\d{4}-\d{2}-\d{2}$/,
  imageUrlMax: 1000,
  proofMessageMin: 10,
  proofMessageMax: 800,
  contactNoteMin: 3,
  contactNoteMax: 200,
  ownerResponseMax: 400,
} as const;

export interface ItemFormInput {
  itemName: string;
  category: ItemCategory;
  description: string;
  colour: string;
  location: string;
  date: string;
  imageUrl: string;
}

export function validateItemForm(input: ItemFormInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const itemName = input.itemName.trim();
  const description = input.description.trim();
  const colour = input.colour.trim();
  const location = input.location.trim();
  const date = input.date.trim();
  const imageUrl = input.imageUrl.trim();

  if (itemName.length < BLUEPRINT_LIMITS.itemNameMin || itemName.length > BLUEPRINT_LIMITS.itemNameMax) {
    errors.itemName = `Item name must be between ${BLUEPRINT_LIMITS.itemNameMin} and ${BLUEPRINT_LIMITS.itemNameMax} characters.`;
  }

  if (!ITEM_CATEGORIES.includes(input.category)) {
    errors.category = 'Please choose a valid category.';
  }

  if (
    description.length < BLUEPRINT_LIMITS.descriptionMin ||
    description.length > BLUEPRINT_LIMITS.descriptionMax
  ) {
    errors.description = `Description must be between ${BLUEPRINT_LIMITS.descriptionMin} and ${BLUEPRINT_LIMITS.descriptionMax} characters.`;
  }

  if (colour.length < BLUEPRINT_LIMITS.colourMin || colour.length > BLUEPRINT_LIMITS.colourMax) {
    errors.colour = `Colour must be between ${BLUEPRINT_LIMITS.colourMin} and ${BLUEPRINT_LIMITS.colourMax} characters.`;
  }

  if (location.length < BLUEPRINT_LIMITS.locationMin || location.length > BLUEPRINT_LIMITS.locationMax) {
    errors.location = `Location must be between ${BLUEPRINT_LIMITS.locationMin} and ${BLUEPRINT_LIMITS.locationMax} characters.`;
  }

  if (!BLUEPRINT_LIMITS.datePattern.test(date)) {
    errors.date = 'Please enter a valid date (YYYY-MM-DD).';
  }

  if (imageUrl.length > BLUEPRINT_LIMITS.imageUrlMax) {
    errors.imageUrl = `Image URL cannot exceed ${BLUEPRINT_LIMITS.imageUrlMax} characters.`;
  } else if (imageUrl.length > 0 && !/^https?:\/\/.+/i.test(imageUrl)) {
    errors.imageUrl = 'Image URL must start with http:// or https://.';
  }

  return errors;
}

export function validateClaimForm(proofMessage: string, contactNote: string): Record<string, string> {
  const errors: Record<string, string> = {};
  const proof = proofMessage.trim();
  const contact = contactNote.trim();

  if (proof.length < BLUEPRINT_LIMITS.proofMessageMin || proof.length > BLUEPRINT_LIMITS.proofMessageMax) {
    errors.proofMessage = `Proof details must be between ${BLUEPRINT_LIMITS.proofMessageMin} and ${BLUEPRINT_LIMITS.proofMessageMax} characters.`;
  }

  if (contact.length < BLUEPRINT_LIMITS.contactNoteMin || contact.length > BLUEPRINT_LIMITS.contactNoteMax) {
    errors.contactNote = `Pickup / contact note must be between ${BLUEPRINT_LIMITS.contactNoteMin} and ${BLUEPRINT_LIMITS.contactNoteMax} characters.`;
  }

  return errors;
}

export function validateAuthForm(
  mode: 'login' | 'register',
  name: string,
  email: string,
  password: string,
): Record<string, string> {
  const errors: Record<string, string> = {};
  const trimmedName = name.trim();
  const trimmedEmail = email.trim();

  if (mode === 'register') {
    if (trimmedName.length < BLUEPRINT_LIMITS.userNameMin || trimmedName.length > BLUEPRINT_LIMITS.userNameMax) {
      errors.name = `Full name must be between ${BLUEPRINT_LIMITS.userNameMin} and ${BLUEPRINT_LIMITS.userNameMax} characters.`;
    }
  }

  if (
    trimmedEmail.length < BLUEPRINT_LIMITS.emailMin ||
    trimmedEmail.length > BLUEPRINT_LIMITS.emailMax ||
    !BLUEPRINT_LIMITS.emailPattern.test(trimmedEmail)
  ) {
    errors.email = 'Please enter a valid student email address.';
  }

  if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters long.';
  }

  return errors;
}

export function formatReadableFirestoreError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error) {
      if (String(parsed.error).toLowerCase().includes('permission')) {
        return 'Permission denied. Make sure you are signed in with a verified email account and own this record.';
      }
      if (String(parsed.error).toLowerCase().includes('quota')) {
        return 'Database daily quota exceeded. Please try again tomorrow.';
      }
      return String(parsed.error);
    }
  } catch {
    // Not JSON
  }
  return raw || 'An unexpected error occurred.';
}
