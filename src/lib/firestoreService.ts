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
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  ASSIGNMENT_PRIORITIES,
  ASSIGNMENT_SCOPES,
  ASSIGNMENT_STATUSES,
  BOOK_STATUSES,
  CERT_STATUSES,
  CHARACTER_STATUSES,
  cleanDate,
  cleanEnum,
  cleanFloat,
  cleanId,
  cleanInt,
  cleanOptionalDate,
  cleanSafeUrl,
  cleanSkills,
  cleanStats,
  cleanText,
  EVENT_STATUSES,
  EVENT_TYPES,
  INVENTORY_CATEGORIES,
  INVENTORY_CONDITIONS,
  makeDocId,
  PROJECT_DIFFICULTIES,
  PROJECT_STATUSES,
} from './validation';
import { todayStr } from './dates';
import { buildSampleStarterData } from './sampleData';
import { filterUniqueBatch, isSameCertificate, isSameProject } from './dedupe';
import type {
  AiInsight,
  AiInsightKind,
  AssignmentTask,
  BookEntry,
  CertificateGoal,
  CharacterSheet,
  InventoryItem,
  ProjectIdea,
  ScheduleEvent,
  UserProfile,
  WorkspaceData,
} from '../types';

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const profile: UserProfile = {
      ownerId: user.uid,
      displayName: cleanText(user.displayName || user.email?.split('@')[0] || 'Adventurer', 120, 'Adventurer'),
      photoURL: cleanSafeUrl(user.photoURL || '', 500),
      demoSeeded: false,
    };
    await setDoc(ref, {
      ...profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return profile;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

async function fetchOwnerSubcollection<T>(uid: string, sub: string, maxRows = 100): Promise<T[]> {
  const path = `users/${uid}/${sub}`;
  try {
    const q = query(collection(db, 'users', uid, sub), where('ownerId', '==', uid), limit(maxRows));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<T, 'id'>), id: d.id } as T));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function loadWorkspaceData(uid: string): Promise<WorkspaceData> {
  const [characters, inventory, events, books, certificates, projects, assignments, aiInsights] =
    await Promise.all([
      fetchOwnerSubcollection<CharacterSheet>(uid, 'characters', 50),
      fetchOwnerSubcollection<InventoryItem>(uid, 'inventory', 150),
      fetchOwnerSubcollection<ScheduleEvent>(uid, 'events', 100),
      fetchOwnerSubcollection<BookEntry>(uid, 'books', 100),
      fetchOwnerSubcollection<CertificateGoal>(uid, 'certificates', 60),
      fetchOwnerSubcollection<ProjectIdea>(uid, 'projects', 100),
      fetchOwnerSubcollection<AssignmentTask>(uid, 'assignments', 120),
      fetchOwnerSubcollection<AiInsight>(uid, 'aiInsights', 20),
    ]);

  return {
    characters: characters.sort((a, b) => a.name.localeCompare(b.name)),
    inventory: inventory.sort((a, b) => a.name.localeCompare(b.name)),
    events: events.sort((a, b) => a.startDate.localeCompare(b.startDate)),
    books: books.sort((a, b) => a.title.localeCompare(b.title)),
    certificates: certificates.sort((a, b) => {
      if (a.targetDate && b.targetDate) return a.targetDate.localeCompare(b.targetDate);
      if (a.targetDate) return -1;
      if (b.targetDate) return 1;
      return a.title.localeCompare(b.title);
    }),
    projects: projects.sort((a, b) => {
      const rank = (s: ProjectIdea['status']) => (s === 'building' ? 0 : s === 'idea' ? 1 : 2);
      const diff = rank(a.status) - rank(b.status);
      return diff !== 0 ? diff : a.title.localeCompare(b.title);
    }),
    assignments: assignments.sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    aiInsights: aiInsights.sort((a, b) => {
      const ta = a.createdAt && 'toMillis' in a.createdAt ? a.createdAt.toMillis() : 0;
      const tb = b.createdAt && 'toMillis' in b.createdAt ? b.createdAt.toMillis() : 0;
      return tb - ta;
    }),
  };
}

export async function seedSampleWorkspace(uid: string): Promise<void> {
  const profileRef = doc(db, 'users', uid);
  const path = `users/${uid}`;
  try {
    const sample = buildSampleStarterData(uid);
    const batch = writeBatch(db);

    for (const c of sample.characters) {
      const { id, ...rest } = c;
      batch.set(doc(db, 'users', uid, 'characters', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const i of sample.inventory) {
      const { id, ...rest } = i;
      batch.set(doc(db, 'users', uid, 'inventory', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const e of sample.events) {
      const { id, ...rest } = e;
      batch.set(doc(db, 'users', uid, 'events', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const b of sample.books) {
      const { id, ...rest } = b;
      batch.set(doc(db, 'users', uid, 'books', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const cert of sample.certificates) {
      const { id, ...rest } = cert;
      batch.set(doc(db, 'users', uid, 'certificates', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const a of sample.assignments) {
      const { id, ...rest } = a;
      batch.set(doc(db, 'users', uid, 'assignments', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const p of sample.projects) {
      const { id, ...rest } = p;
      batch.set(doc(db, 'users', uid, 'projects', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(profileRef, {
      demoSeeded: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// --- Characters ---
export async function saveCharacter(
  uid: string,
  input: Partial<CharacterSheet> & { name: string },
  existingId?: string,
): Promise<string> {
  const id = existingId && cleanId(existingId) ? existingId : makeDocId('char');
  const path = `users/${uid}/characters/${id}`;
  const hpMax = cleanInt(input.hpMax, 1, 9999, 20);
  const energyMax = cleanInt(input.energyMax, 0, 9999, 10);
  const payload = {
    name: cleanText(input.name, 100, 'Unnamed Character'),
    system: cleanText(input.system, 80, 'Custom LARP'),
    role: cleanText(input.role, 80, 'Adventurer'),
    faction: cleanText(input.faction, 80, ''),
    level: cleanInt(input.level, 1, 100, 1),
    status: cleanEnum(input.status, CHARACTER_STATUSES, 'active'),
    hpCurrent: cleanInt(input.hpCurrent, 0, 9999, hpMax),
    hpMax,
    energyCurrent: cleanInt(input.energyCurrent, 0, 9999, energyMax),
    energyMax,
    stats: cleanStats(input.stats),
    skills: cleanSkills(input.skills ?? []),
    backstory: cleanText(input.backstory, 2000, ''),
    campaignNotes: cleanText(input.campaignNotes, 2000, ''),
    portraitUrl: cleanSafeUrl(input.portraitUrl, 300),
  };

  try {
    const ref = doc(db, 'users', uid, 'characters', id);
    if (existingId) {
      await updateDoc(ref, { ...payload, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function updateCharacterVitals(
  uid: string,
  id: string,
  hpCurrent: number,
  energyCurrent: number,
): Promise<void> {
  const path = `users/${uid}/characters/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'characters', id), {
      hpCurrent: cleanInt(hpCurrent, 0, 9999, 0),
      energyCurrent: cleanInt(energyCurrent, 0, 9999, 0),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteOwnerItem(uid: string, sub: string, id: string): Promise<void> {
  const path = `users/${uid}/${sub}/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, sub, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function deleteOwnerItemsBatch(uid: string, sub: string, ids: string[]): Promise<number> {
  const uniqueIds = Array.from(new Set(ids.filter((id) => Boolean(cleanId(id)))));
  if (uniqueIds.length === 0) return 0;
  const path = `users/${uid}/${sub}`;
  try {
    let deleted = 0;
    for (let i = 0; i < uniqueIds.length; i += 400) {
      const chunk = uniqueIds.slice(i, i + 400);
      const batch = writeBatch(db);
      for (const id of chunk) {
        batch.delete(doc(db, 'users', uid, sub, id));
      }
      await batch.commit();
      deleted += chunk.length;
    }
    return deleted;
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// --- Inventory ---
export async function saveInventoryItem(
  uid: string,
  input: Partial<InventoryItem> & { name: string },
  existingId?: string,
): Promise<string> {
  const id = existingId && cleanId(existingId) ? existingId : makeDocId('inv');
  const path = `users/${uid}/inventory/${id}`;
  const payload = {
    name: cleanText(input.name, 120, 'New Item'),
    category: cleanEnum(input.category, INVENTORY_CATEGORIES, 'prop'),
    characterId: cleanId(input.characterId),
    quantity: cleanInt(input.quantity, 0, 9999, 1),
    weightKg: cleanFloat(input.weightKg, 0, 500, 0.5),
    condition: cleanEnum(input.condition, INVENTORY_CONDITIONS, 'ready'),
    packed: Boolean(input.packed),
    location: cleanText(input.location, 160, ''),
    notes: cleanText(input.notes, 1000, ''),
  };

  try {
    const ref = doc(db, 'users', uid, 'inventory', id);
    if (existingId) {
      await updateDoc(ref, { ...payload, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function toggleInventoryPacked(uid: string, id: string, packed: boolean): Promise<void> {
  const path = `users/${uid}/inventory/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'inventory', id), {
      packed: Boolean(packed),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// --- Events ---
export async function saveEvent(
  uid: string,
  input: Partial<ScheduleEvent> & { title: string },
  existingId?: string,
): Promise<string> {
  const id = existingId && cleanId(existingId) ? existingId : makeDocId('evt');
  const path = `users/${uid}/events/${id}`;
  const startDate = cleanDate(input.startDate, todayStr());
  const rawEnd = cleanDate(input.endDate, startDate);
  const endDate = rawEnd >= startDate ? rawEnd : startDate;
  const payload = {
    title: cleanText(input.title, 140, 'Untitled Event'),
    type: cleanEnum(input.type, EVENT_TYPES, 'larp'),
    startDate,
    endDate,
    timeLabel: cleanText(input.timeLabel, 60, ''),
    location: cleanText(input.location, 160, ''),
    characterId: cleanId(input.characterId),
    status: cleanEnum(input.status, EVENT_STATUSES, 'planned'),
    notes: cleanText(input.notes, 1500, ''),
  };

  try {
    const ref = doc(db, 'users', uid, 'events', id);
    if (existingId) {
      await updateDoc(ref, { ...payload, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function updateEventStatus(
  uid: string,
  id: string,
  status: ScheduleEvent['status'],
): Promise<void> {
  const path = `users/${uid}/events/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'events', id), {
      status: cleanEnum(status, EVENT_STATUSES, 'planned'),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// --- Books ---
export async function saveBook(
  uid: string,
  input: Partial<BookEntry> & { title: string },
  existingId?: string,
): Promise<string> {
  const id = existingId && cleanId(existingId) ? existingId : makeDocId('book');
  const path = `users/${uid}/books/${id}`;
  const totalPages = cleanInt(input.totalPages, 1, 10000, 250);
  const pagesRead = cleanInt(input.pagesRead, 0, totalPages, 0);
  const payload = {
    title: cleanText(input.title, 140, 'Untitled Book'),
    author: cleanText(input.author, 120, 'Unknown Author'),
    genre: cleanText(input.genre, 60, ''),
    status: cleanEnum(input.status, BOOK_STATUSES, 'to_read'),
    pagesRead,
    totalPages,
    targetDate: cleanOptionalDate(input.targetDate),
    rating: cleanInt(input.rating, 0, 5, 0),
    notes: cleanText(input.notes, 1500, ''),
  };

  try {
    const ref = doc(db, 'users', uid, 'books', id);
    if (existingId) {
      await updateDoc(ref, { ...payload, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function updateBookProgress(
  uid: string,
  id: string,
  pagesRead: number,
  status: BookEntry['status'],
): Promise<void> {
  const path = `users/${uid}/books/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'books', id), {
      pagesRead: cleanInt(pagesRead, 0, 10000, 0),
      status: cleanEnum(status, BOOK_STATUSES, 'reading'),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// --- Certificates ---
export async function saveCertificate(
  uid: string,
  input: Partial<CertificateGoal> & { title: string },
  existingId?: string,
): Promise<string> {
  const id = existingId && cleanId(existingId) ? existingId : makeDocId('cert');
  const path = `users/${uid}/certificates/${id}`;
  const payload = {
    title: cleanText(input.title, 140, 'Untitled Certificate'),
    provider: cleanText(input.provider, 100, 'Independent'),
    category: cleanText(input.category, 60, ''),
    status: cleanEnum(input.status, CERT_STATUSES, 'wishlist'),
    progress: cleanInt(input.progress, 0, 100, 0),
    hoursLogged: cleanFloat(input.hoursLogged, 0, 10000, 0),
    targetDate: cleanOptionalDate(input.targetDate),
    costNote: cleanText(input.costNote, 80, ''),
    url: cleanSafeUrl(input.url, 500),
    notes: cleanText(input.notes, 1500, ''),
  };

  try {
    const ref = doc(db, 'users', uid, 'certificates', id);
    if (existingId) {
      await updateDoc(ref, { ...payload, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function batchAddCertificates(
  uid: string,
  items: Array<{
    title: string;
    provider: string;
    category: string;
    url: string;
    costNote: string;
    notes: string;
  }>,
  existing: Array<{ title: string; url?: string }> = [],
): Promise<{ added: number; skipped: number }> {
  if (items.length === 0) return { added: 0, skipped: 0 };
  const { unique, skippedCount } = filterUniqueBatch(items, existing, isSameCertificate);
  if (unique.length === 0) return { added: 0, skipped: skippedCount };
  const path = `users/${uid}/certificates`;
  try {
    const batch = writeBatch(db);
    const toWrite = unique.slice(0, 40);
    for (const item of toWrite) {
      const id = makeDocId('cert');
      batch.set(doc(db, 'users', uid, 'certificates', id), {
        ownerId: uid,
        title: cleanText(item.title, 140, 'Untitled Certificate'),
        provider: cleanText(item.provider, 100, 'Independent'),
        category: cleanText(item.category, 60, ''),
        status: 'wishlist',
        progress: 0,
        hoursLogged: 0,
        targetDate: '',
        costNote: cleanText(item.costNote, 80, ''),
        url: cleanSafeUrl(item.url, 500),
        notes: cleanText(item.notes, 1500, ''),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return { added: toWrite.length, skipped: skippedCount + Math.max(0, unique.length - toWrite.length) };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateCertificateProgress(
  uid: string,
  id: string,
  progress: number,
  hoursLogged: number,
  status: CertificateGoal['status'],
  url?: string,
): Promise<void> {
  const path = `users/${uid}/certificates/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'certificates', id), {
      progress: cleanInt(progress, 0, 100, 0),
      hoursLogged: cleanFloat(hoursLogged, 0, 10000, 0),
      status: cleanEnum(status, CERT_STATUSES, 'studying'),
      url: cleanSafeUrl(url ?? '', 500),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function toggleCertificateEarned(
  uid: string,
  id: string,
  earned: boolean,
  url?: string,
): Promise<void> {
  const path = `users/${uid}/certificates/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'certificates', id), {
      status: earned ? 'earned' : 'studying',
      progress: earned ? 100 : 0,
      url: cleanSafeUrl(url ?? '', 500),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// --- Assignments ---
export async function saveAssignment(
  uid: string,
  input: Partial<AssignmentTask> & { title: string },
  existingId?: string,
): Promise<string> {
  const id = existingId && cleanId(existingId) ? existingId : makeDocId('asg');
  const path = `users/${uid}/assignments/${id}`;
  const payload = {
    title: cleanText(input.title, 140, 'Untitled Task'),
    scope: cleanEnum(input.scope, ASSIGNMENT_SCOPES, 'class'),
    courseOrProject: cleanText(input.courseOrProject, 100, 'General'),
    dueDate: cleanDate(input.dueDate, todayStr()),
    priority: cleanEnum(input.priority, ASSIGNMENT_PRIORITIES, 'medium'),
    status: cleanEnum(input.status, ASSIGNMENT_STATUSES, 'todo'),
    progress: cleanInt(input.progress, 0, 100, 0),
    notes: cleanText(input.notes, 1500, ''),
  };

  try {
    const ref = doc(db, 'users', uid, 'assignments', id);
    if (existingId) {
      await updateDoc(ref, { ...payload, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function updateAssignmentStatus(
  uid: string,
  id: string,
  status: AssignmentTask['status'],
  progress: number,
): Promise<void> {
  const path = `users/${uid}/assignments/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'assignments', id), {
      status: cleanEnum(status, ASSIGNMENT_STATUSES, 'todo'),
      progress: cleanInt(progress, 0, 100, 0),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// --- Projects to Build ---
export async function saveProject(
  uid: string,
  input: Partial<ProjectIdea> & { title: string },
  existingId?: string,
): Promise<string> {
  const id = existingId && cleanId(existingId) ? existingId : makeDocId('proj');
  const path = `users/${uid}/projects/${id}`;
  const payload = {
    title: cleanText(input.title, 140, 'Untitled Project'),
    category: cleanText(input.category, 60, ''),
    stack: cleanText(input.stack, 140, ''),
    difficulty: cleanEnum(input.difficulty, PROJECT_DIFFICULTIES, 'intermediate'),
    status: cleanEnum(input.status, PROJECT_STATUSES, 'idea'),
    progress: cleanInt(input.progress, 0, 100, 0),
    url: cleanSafeUrl(input.url, 500),
    notes: cleanText(input.notes, 1500, ''),
  };

  try {
    const ref = doc(db, 'users', uid, 'projects', id);
    if (existingId) {
      await updateDoc(ref, { ...payload, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function batchAddProjects(
  uid: string,
  items: Array<{
    title: string;
    category: string;
    stack: string;
    difficulty: ProjectIdea['difficulty'];
    url: string;
    notes: string;
  }>,
  existing: Array<{ title: string; url?: string }> = [],
): Promise<{ added: number; skipped: number }> {
  if (items.length === 0) return { added: 0, skipped: 0 };
  const { unique, skippedCount } = filterUniqueBatch(items, existing, isSameProject);
  if (unique.length === 0) return { added: 0, skipped: skippedCount };
  const path = `users/${uid}/projects`;
  try {
    const batch = writeBatch(db);
    const toWrite = unique.slice(0, 40);
    for (const item of toWrite) {
      const id = makeDocId('proj');
      batch.set(doc(db, 'users', uid, 'projects', id), {
        ownerId: uid,
        title: cleanText(item.title, 140, 'Untitled Project'),
        category: cleanText(item.category, 60, ''),
        stack: cleanText(item.stack, 140, ''),
        difficulty: cleanEnum(item.difficulty, PROJECT_DIFFICULTIES, 'intermediate'),
        status: 'idea',
        progress: 0,
        url: cleanSafeUrl(item.url, 500),
        notes: cleanText(item.notes, 1500, ''),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return { added: toWrite.length, skipped: skippedCount + Math.max(0, unique.length - toWrite.length) };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function updateProjectStatusProgress(
  uid: string,
  id: string,
  status: ProjectIdea['status'],
  progress: number,
): Promise<void> {
  const path = `users/${uid}/projects/${id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'projects', id), {
      status: cleanEnum(status, PROJECT_STATUSES, 'idea'),
      progress: cleanInt(progress, 0, 100, 0),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// --- Saved AI Insights ---
export async function saveAiInsight(
  uid: string,
  kind: AiInsightKind,
  title: string,
  summaryText: string,
  items: string[],
): Promise<string> {
  const id = makeDocId('ai');
  const path = `users/${uid}/aiInsights/${id}`;
  const cleanItems = items.map((s) => cleanText(s, 400)).filter(Boolean).slice(0, 12);
  try {
    await setDoc(doc(db, 'users', uid, 'aiInsights', id), {
      ownerId: uid,
      kind,
      title: cleanText(title, 140, 'Quest Briefing'),
      summaryText: cleanText(summaryText, 4000, 'No summary generated.'),
      items: cleanItems,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}
