import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, handleFirestoreError, OperationType, storage } from '../lib/firebase';
import { ItemFormInput } from '../lib/validation';
import { ClaimRequest, ClaimStatus, ItemReport, ReportType, UserProfile } from '../types/foundly';

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) {
    return ts.toMillis();
  }
  if (ts && typeof ts === 'object' && 'seconds' in ts && typeof (ts as { seconds: number }).seconds === 'number') {
    return (ts as { seconds: number }).seconds * 1000;
  }
  return Date.now();
}

export async function ensureUserProfile(user: User, preferredName?: string): Promise<UserProfile | null> {
  if (!user.emailVerified || !user.email) {
    return null;
  }

  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const displayName = (preferredName || user.displayName || user.email.split('@')[0] || 'Student').trim().slice(0, 80);

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        name: displayName,
        email: user.email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return {
        uid: user.uid,
        name: displayName,
        email: user.email,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      };
    }

    const data = snap.data();
    if (preferredName && preferredName.trim().length >= 2 && preferredName.trim() !== data.name) {
      await updateDoc(userRef, {
        name: preferredName.trim().slice(0, 80),
        updatedAt: serverTimestamp(),
      });
    }

    return {
      uid: String(data.uid),
      name: String(data.name),
      email: String(data.email),
      createdAtMs: toMillis(data.createdAt),
      updatedAtMs: toMillis(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function fetchAllItems(): Promise<ItemReport[]> {
  const path = 'items';
  try {
    const q = query(
      collection(db, path),
      where('status', 'in', ['active', 'recovered']),
      limit(150),
    );
    const snapshot = await getDocs(q);
    const items: ItemReport[] = snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: String(data.id || docSnap.id),
        ownerId: String(data.ownerId),
        ownerName: String(data.ownerName || 'Campus Student'),
        itemName: String(data.itemName),
        category: data.category,
        description: String(data.description),
        colour: String(data.colour),
        location: String(data.location),
        date: String(data.date),
        reportType: data.reportType,
        imageUrl: String(data.imageUrl || ''),
        status: data.status,
        createdAtMs: toMillis(data.createdAt),
        updatedAtMs: toMillis(data.updatedAt),
      };
    });

    return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function uploadItemPhoto(userId: string, file: File): Promise<string> {
  const maxBytes = 5 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error('Photo must be smaller than 5 MB.');
  }
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (PNG, JPG, WebP).');
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 48);
  const storageRef = ref(storage, `items/${userId}/${Date.now()}_${safeName}`);
  await uploadBytes(storageRef, file, { contentType: file.type });
  const downloadUrl = await getDownloadURL(storageRef);
  if (downloadUrl.length > 1000) {
    throw new Error('Uploaded photo URL exceeds storage limit. Please paste a shorter HTTPS URL or skip photo.');
  }
  return downloadUrl;
}

export async function createItemReport(
  user: User,
  reportType: ReportType,
  input: ItemFormInput,
): Promise<ItemReport> {
  const newDocRef = doc(collection(db, 'items'));
  const path = `items/${newDocRef.id}`;
  const ownerName = (user.displayName || user.email?.split('@')[0] || 'Student').trim().slice(0, 80);

  const payload = {
    id: newDocRef.id,
    ownerId: user.uid,
    ownerName,
    itemName: input.itemName.trim().slice(0, 120),
    category: input.category,
    description: input.description.trim().slice(0, 1000),
    colour: input.colour.trim().slice(0, 50),
    location: input.location.trim().slice(0, 150),
    date: input.date.trim(),
    reportType,
    imageUrl: input.imageUrl.trim().slice(0, 1000),
    status: 'active' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(newDocRef, payload);
    return {
      ...payload,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateItemReport(itemId: string, input: ItemFormInput): Promise<void> {
  const path = `items/${itemId}`;
  try {
    await updateDoc(doc(db, 'items', itemId), {
      itemName: input.itemName.trim().slice(0, 120),
      category: input.category,
      description: input.description.trim().slice(0, 1000),
      colour: input.colour.trim().slice(0, 50),
      location: input.location.trim().slice(0, 150),
      date: input.date.trim(),
      imageUrl: input.imageUrl.trim().slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markItemRecovered(itemId: string): Promise<void> {
  const path = `items/${itemId}`;
  try {
    await updateDoc(doc(db, 'items', itemId), {
      status: 'recovered',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteItemReport(itemId: string): Promise<void> {
  const path = `items/${itemId}`;
  try {
    await deleteDoc(doc(db, 'items', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function mapClaimDoc(id: string, data: Record<string, unknown>): ClaimRequest {
  return {
    id: String(data.id || id),
    itemId: String(data.itemId),
    itemName: String(data.itemName),
    itemOwnerId: String(data.itemOwnerId),
    claimantId: String(data.claimantId),
    claimantName: String(data.claimantName || 'Student'),
    proofMessage: String(data.proofMessage),
    contactNote: String(data.contactNote),
    status: data.status as ClaimStatus,
    ownerResponseNote: String(data.ownerResponseNote || ''),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export async function fetchUserClaims(uid: string): Promise<{
  submittedClaims: ClaimRequest[];
  incomingClaims: ClaimRequest[];
}> {
  const path = 'claims';
  try {
    const submittedQuery = query(
      collection(db, path),
      where('claimantId', '==', uid),
      limit(50),
    );
    const incomingQuery = query(
      collection(db, path),
      where('itemOwnerId', '==', uid),
      limit(50),
    );

    const [submittedSnap, incomingSnap] = await Promise.all([
      getDocs(submittedQuery),
      getDocs(incomingQuery),
    ]);

    const submittedClaims = submittedSnap.docs
      .map((d) => mapClaimDoc(d.id, d.data()))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);

    const incomingClaims = incomingSnap.docs
      .map((d) => mapClaimDoc(d.id, d.data()))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);

    return { submittedClaims, incomingClaims };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createClaimRequest(
  user: User,
  item: ItemReport,
  proofMessage: string,
  contactNote: string,
): Promise<ClaimRequest> {
  const newClaimRef = doc(collection(db, 'claims'));
  const path = `claims/${newClaimRef.id}`;
  const claimantName = (user.displayName || user.email?.split('@')[0] || 'Student').trim().slice(0, 80);

  const payload = {
    id: newClaimRef.id,
    itemId: item.id,
    itemName: item.itemName.slice(0, 120),
    itemOwnerId: item.ownerId,
    claimantId: user.uid,
    claimantName,
    proofMessage: proofMessage.trim().slice(0, 800),
    contactNote: contactNote.trim().slice(0, 200),
    status: 'Pending' as const,
    ownerResponseNote: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(newClaimRef, payload);
    return {
      ...payload,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function respondToClaim(
  claim: ClaimRequest,
  decision: 'Approved' | 'Rejected',
  ownerResponseNote: string,
  markFoundItemRecovered: boolean,
): Promise<void> {
  const claimPath = `claims/${claim.id}`;
  const note = ownerResponseNote.trim().slice(0, 400);

  try {
    if (decision === 'Approved' && markFoundItemRecovered) {
      const batch = writeBatch(db);
      batch.update(doc(db, 'claims', claim.id), {
        status: decision,
        ownerResponseNote: note,
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'items', claim.itemId), {
        status: 'recovered',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      await updateDoc(doc(db, 'claims', claim.id), {
        status: decision,
        ownerResponseNote: note,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, claimPath);
  }
}

export async function withdrawClaim(claimId: string): Promise<void> {
  const path = `claims/${claimId}`;
  try {
    await deleteDoc(doc(db, 'claims', claimId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
