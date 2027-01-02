/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signOut,
  type User,
} from 'firebase/auth';
import {
  auth,
  clearCalendarAccessToken,
  connectGoogleCalendar,
  getCalendarAccessToken,
  signInWithGoogle,
  testConnection,
} from './lib/firebase';
import {
  CalendarApiError,
  createGoogleCalendarEvent,
  fetchCalendarList,
  fetchUpcomingGoogleEvents,
  isGoogleEventInQuestline,
  type GoogleCalendarListItem,
  type PushableCalendarItem,
  type SyncedGoogleEvent,
} from './lib/googleCalendar';
import { addDaysStr, clampMonthCount, getRangeDaysAhead, todayStr } from './lib/dates';
import { clearGoogleEvents, readGoogleEvents, writeGoogleEvents } from './lib/googleEventCache';
import {
  batchAddCertificates,
  batchAddProjects,
  deleteOwnerItem,
  deleteOwnerItemsBatch,
  ensureUserProfile,
  loadWorkspaceData,
  saveAiInsight,
  saveAssignment,
  saveBook,
  saveCertificate,
  saveEvent,
  saveProject,
  seedSampleWorkspace,
  toggleCertificateEarned,
  updateAssignmentStatus,
  updateBookProgress,
  updateCertificateProgress,
  updateEventStatus,
  updateProjectStatusProgress,
} from './lib/firestoreService';
import { fetchQuestBriefing } from './lib/aiClient';
import { findDuplicateCertificate, findDuplicateProject } from './lib/dedupe';
import type {
  AiBriefingResponse,
  AiInsight,
  AssignmentTask,
  BookEntry,
  CertificateGoal,
  EventStatus,
  NavSection,
  ParsedCertificateItem,
  ParsedProjectItem,
  ProjectIdea,
  QuickCreateKind,
  ScheduleEvent,
  UserProfile,
  WorkspaceData,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SignInScreen } from './components/SignInScreen';
import { AppShell } from './components/AppShell';
import { BrandMark } from './components/Brand';
import { OverviewView } from './components/OverviewView';
import { EventsView } from './components/EventsView';
import { BooksView } from './components/BooksView';
import { CertificatesView } from './components/CertificatesView';
import { AssignmentsView } from './components/AssignmentsView';
import { ProjectsView } from './components/ProjectsView';
import { hasTerminalInbox, saveTerminalInbox } from './lib/terminalInbox';
import {
  loadStudyPlan,
  planTasks,
  saveStudyTicks,
  type StudyDone,
  type StudyPlan,
} from './lib/studyPlan';
import { FinalsView } from './components/FinalsView';
import { PhotoImportDrawer } from './components/PhotoImportDrawer';
import { draftDates, type ScheduleDraft } from './lib/scheduleImport';
import { RoadmapsView } from './components/RoadmapsView';
import { RollingCalendar } from './components/RollingCalendar';
import { CalendarSyncDrawer } from './components/CalendarSyncDrawer';
import { AdvisorView } from './components/AdvisorView';
import { EntityFormDrawer, type DrawerTarget } from './components/EntityFormDrawer';
import { OfflineBanner } from './components/DesktopPwaUi';

const EMPTY_DATA: WorkspaceData = {
  events: [],
  books: [],
  certificates: [],
  assignments: [],
  projects: [],
  aiInsights: [],
};

const AUTO_UPDATE_MS = 5 * 60 * 1000;
const AUTO_UPDATE_MIN_GAP_MS = 20 * 1000;

// Safe non-secret UI preferences (never stores access tokens).
const PREF_GCAL_ENABLED = 'questline_gcal_enabled';
const PREF_GCAL_CAL_ID = 'questline_gcal_calendar_id';
const PREF_CAL_MONTHS = 'questline_calendar_months';
const PREF_LOGIN_HINT = 'questline_login_hint';

function readPref(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writePref(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private browsing errors.
  }
}

function QuestlineApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  const [data, setData] = useState<WorkspaceData>(EMPTY_DATA);
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [drawer, setDrawer] = useState<DrawerTarget | null>(null);
  const [toast, setToast] = useState<string>('');
  const [confirmDelete, setConfirmDelete] = useState<{
    label: string;
    run: () => Promise<void>;
  } | null>(null);

  const [briefing, setBriefing] = useState<AiBriefingResponse | null>(null);
  const [briefingLoading, setBriefingLoading] = useState(false);
  const [briefingError, setBriefingError] = useState('');

  // Google Calendar sync state (access is kept by lib/calendarToken.ts)
  const [calendarConnected, setCalendarConnected] = useState(false);
  const [calendarRemembered, setCalendarRemembered] = useState(
    () => readPref(PREF_GCAL_ENABLED) === '1',
  );
  const [calendarConnecting, setCalendarConnecting] = useState(false);
  const [calendarSyncing, setCalendarSyncing] = useState(false);
  const [calendarRefreshing, setCalendarRefreshing] = useState(false);
  const [calendarSyncError, setCalendarSyncError] = useState('');
  const [syncDrawerOpen, setSyncDrawerOpen] = useState(false);
  const [googleCalendars, setGoogleCalendars] = useState<GoogleCalendarListItem[]>([]);
  const [selectedCalendarId, setSelectedCalendarId] = useState(
    () => readPref(PREF_GCAL_CAL_ID) || 'primary',
  );
  const [googleEvents, setGoogleEvents] = useState<SyncedGoogleEvent[]>([]);
  const [googleEventsSavedAt, setGoogleEventsSavedAt] = useState<number | null>(null);
  const [calendarMonths, setCalendarMonths] = useState<number>(() => {
    const raw = Number(readPref(PREF_CAL_MONTHS) || '1');
    return clampMonthCount(raw);
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 3200);
  }, []);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshAll = useCallback(async (uid: string) => {
    const next = await loadWorkspaceData(uid);
    setData(next);
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setProfile(null);
      setData(EMPTY_DATA);
      setBriefing(null);
      return;
    }

    let cancelled = false;
    setLoadingData(true);
    (async () => {
      try {
        const prof = await ensureUserProfile(user);
        if (cancelled) return;
        setProfile(prof);
        const loaded = await loadWorkspaceData(user.uid);
        if (!cancelled) setData(loaded);
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          showToast(err instanceof Error ? err.message : 'Unable to load workspace data.');
        }
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, user, showToast]);

  // The study plan lives in a private file on this computer, not in the account.
  const [study, setStudy] = useState<{ plan: StudyPlan; done: StudyDone } | null>(null);
  useEffect(() => {
    if (!hasTerminalInbox || !user) return;
    const load = () => void loadStudyPlan().then(setStudy).catch(console.error);
    load();
    window.addEventListener('focus', load);
    return () => window.removeEventListener('focus', load);
  }, [user]);

  const handleToggleStudy = async (id: string) => {
    if (!study) return;
    const before = study.done;
    const next = { ...before };
    if (before[id]) delete next[id];
    else next[id] = todayStr();
    const changes: Record<string, string | null> = { [id]: before[id] ? null : todayStr() };
    // Once a course is half done, its midterm practice stays unlocked.
    for (const c of study.plan.courses) {
      const own = planTasks(study.plan).filter((t) => t.course === c.id);
      if (own.filter((t) => next[t.id]).length * 2 >= own.length && !next[`u_${c.id}`]) {
        next[`u_${c.id}`] = todayStr();
        changes[`u_${c.id}`] = todayStr();
      }
    }
    setStudy({ ...study, done: next });
    try {
      await saveStudyTicks(changes);
    } catch (err) {
      console.error(err);
      showToast("That tick couldn't be saved, so it was undone. Try again.");
      setStudy((current) => {
        if (!current) return current;
        const undone = { ...current.done };
        for (const key of Object.keys(changes)) {
          if (before[key]) undone[key] = before[key];
          else delete undone[key];
        }
        return { ...current, done: undone };
      });
    }
  };

  // Pick up items added from the terminal while the app is open.
  useEffect(() => {
    if (!hasTerminalInbox || !user || !profile) return;
    let busy = false;
    const check = async () => {
      if (busy) return;
      busy = true;
      try {
        const { saved, failed } = await saveTerminalInbox(user.uid);
        if (saved > 0) await refreshAll(user.uid);
        if (failed > 0) {
          showToast(`${failed} item${failed === 1 ? '' : 's'} from the terminal couldn't be saved.`);
        } else if (saved > 0) {
          showToast(`Added ${saved} item${saved === 1 ? '' : 's'} from the terminal.`);
        }
      } catch (err) {
        console.error(err);
      } finally {
        busy = false;
      }
    };
    void check();
    const timer = window.setInterval(() => void check(), 4000);
    return () => window.clearInterval(timer);
  }, [user, profile, refreshAll, showToast]);

  // Show the events from last time straight away, without asking for Google again.
  useEffect(() => {
    const saved = user ? readGoogleEvents(user.uid) : null;
    setGoogleEvents(saved?.events ?? []);
    setGoogleEventsSavedAt(saved?.savedAt ?? null);
  }, [user]);

  const keepGoogleEvents = useCallback((events: SyncedGoogleEvent[]) => {
    const savedAt = Date.now();
    setGoogleEvents(events);
    setGoogleEventsSavedAt(savedAt);
    const uid = auth.currentUser?.uid;
    if (uid) writeGoogleEvents(uid, { savedAt, events });
  }, []);

  const forgetGoogleEvents = () => {
    setGoogleEvents([]);
    setGoogleEventsSavedAt(null);
    if (user) clearGoogleEvents(user.uid);
  };

  const loadGoogleCalendarData = useCallback(
    async (token: string, calendarIdOverride?: string): Promise<boolean> => {
      setCalendarSyncing(true);
      setCalendarSyncError('');
      try {
        const list = await fetchCalendarList(token);
        setGoogleCalendars(list);
        const preferredId =
          calendarIdOverride && list.some((c) => c.id === calendarIdOverride)
            ? calendarIdOverride
            : list.find((c) => c.primary)?.id ?? list[0]?.id ?? 'primary';
        setSelectedCalendarId(preferredId);
        writePref(PREF_GCAL_CAL_ID, preferredId);
        // Always all six months, so every calendar range also works offline.
        const daysAhead = getRangeDaysAhead(6);
        keepGoogleEvents(await fetchUpcomingGoogleEvents(token, preferredId, daysAhead, true));
        setCalendarConnected(true);
        setCalendarRemembered(true);
        writePref(PREF_GCAL_ENABLED, '1');
        return true;
      } catch (err) {
        if (err instanceof CalendarApiError && (err.status === 401 || err.status === 403)) {
          clearCalendarAccessToken();
          setCalendarConnected(false);
        }
        setCalendarSyncError(
          err instanceof Error ? err.message : 'Unable to sync with Google Calendar.',
        );
        return false;
      } finally {
        setCalendarSyncing(false);
      }
    },
    [keepGoogleEvents],
  );

  // After a restart, carry on with Google if its access is still good.
  useEffect(() => {
    if (!user || !navigator.onLine) return;
    const token = getCalendarAccessToken();
    if (!token) return;
    setCalendarConnected(true);
    void loadGoogleCalendarData(token, readPref(PREF_GCAL_CAL_ID) ?? undefined);
  }, [user, loadGoogleCalendarData]);

  // Keep every page up to date without a click: every five minutes, when the user
  // comes back to the window, and when the internet returns.
  const dataRef = useRef(data);
  dataRef.current = data;
  const calendarIdRef = useRef(selectedCalendarId);
  calendarIdRef.current = selectedCalendarId;
  useEffect(() => {
    if (!user || !profile) return;
    let busy = false;
    let last = Date.now();
    const update = async (minGapMs: number) => {
      if (busy || !navigator.onLine || document.hidden || Date.now() - last < minGapMs) return;
      busy = true;
      last = Date.now();
      try {
        const before = dataRef.current;
        const next = await loadWorkspaceData(user.uid);
        // If the user changed something meanwhile, theirs is newer. Leave it alone.
        setData((current) => (current === before ? next : current));
        // Without access this waits for Refresh; a sign-in window must follow a click.
        const token = getCalendarAccessToken();
        if (token) await loadGoogleCalendarData(token, calendarIdRef.current);
      } catch (err) {
        console.error(err);
      } finally {
        busy = false;
      }
    };
    const onReturn = () => void update(AUTO_UPDATE_MIN_GAP_MS);
    const timer = window.setInterval(() => void update(0), AUTO_UPDATE_MS);
    window.addEventListener('focus', onReturn);
    window.addEventListener('online', onReturn);
    document.addEventListener('visibilitychange', onReturn);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onReturn);
      window.removeEventListener('online', onReturn);
      document.removeEventListener('visibilitychange', onReturn);
    };
  }, [user, profile, loadGoogleCalendarData]);

  const handleConnectGoogleCalendar = async (): Promise<boolean> => {
    setCalendarConnecting(true);
    setCalendarSyncError('');
    try {
      const hint = user?.email || readPref(PREF_LOGIN_HINT) || undefined;
      const token = await connectGoogleCalendar(hint);
      setCalendarConnected(true);
      setCalendarRemembered(true);
      writePref(PREF_GCAL_ENABLED, '1');
      if (user?.email) writePref(PREF_LOGIN_HINT, user.email);
      const loaded = await loadGoogleCalendarData(token, selectedCalendarId);
      if (loaded) showToast('Connected to Google Calendar.');
      return loaded;
    } catch (err) {
      setCalendarSyncError(
        err instanceof Error ? err.message : 'Google Calendar connection was cancelled or blocked.',
      );
      return false;
    } finally {
      setCalendarConnecting(false);
    }
  };

  const handleDisconnectGoogleCalendar = () => {
    clearCalendarAccessToken();
    setCalendarConnected(false);
    setCalendarRemembered(false);
    writePref(PREF_GCAL_ENABLED, null);
    writePref(PREF_GCAL_CAL_ID, null);
    setGoogleCalendars([]);
    forgetGoogleEvents();
    setSelectedCalendarId('primary');
    setCalendarSyncError('');
    showToast('Disconnected Google Calendar.');
  };

  const handleSelectGoogleCalendar = async (nextId: string) => {
    setSelectedCalendarId(nextId);
    writePref(PREF_GCAL_CAL_ID, nextId);
    const token = getCalendarAccessToken();
    if (!token) return;
    setCalendarSyncing(true);
    setCalendarSyncError('');
    try {
      const daysAhead = getRangeDaysAhead(6);
      keepGoogleEvents(await fetchUpcomingGoogleEvents(token, nextId, daysAhead, true));
    } catch (err) {
      if (err instanceof CalendarApiError && (err.status === 401 || err.status === 403)) {
        clearCalendarAccessToken();
        setCalendarConnected(false);
      }
      setCalendarSyncError(err instanceof Error ? err.message : 'Unable to load calendar events.');
    } finally {
      setCalendarSyncing(false);
    }
  };

  const handleChangeCalendarMonths = (nextMonths: number) => {
    const clamped = clampMonthCount(nextMonths);
    setCalendarMonths(clamped);
    writePref(PREF_CAL_MONTHS, String(clamped));
  };

  const [photoOpen, setPhotoOpen] = useState(false);
  const closePhoto = useCallback(() => setPhotoOpen(false), []);

  /** Save the rows checked in the photo drawer. Returns rows that failed, with the weeks that did save. */
  const handleSaveFromPhoto = async (drafts: ScheduleDraft[]): Promise<Record<string, number>> => {
    if (!user) return Object.fromEntries(drafts.map((d) => [d.key, 0]));
    const failed: Record<string, number> = {};
    let saved = 0;
    for (const d of drafts) {
      let weeksSaved = 0;
      try {
        for (const { start, end } of draftDates(d)) {
          const existingId = d.action === 'update' ? d.match?.id : undefined;
          if (d.kind === 'event') {
            const before = data.events.find((e) => e.id === existingId);
            await saveEvent(
              user.uid,
              {
                ...before,
                title: d.title,
                startDate: start,
                endDate: end,
                timeLabel: d.timeLabel || before?.timeLabel,
                location: d.location || before?.location,
                notes: d.notes || before?.notes,
              },
              existingId,
            );
          } else {
            const before = data.assignments.find((a) => a.id === existingId);
            await saveAssignment(
              user.uid,
              {
                ...before,
                title: d.title,
                dueDate: start,
                courseOrProject: d.course || before?.courseOrProject,
                notes: d.notes || before?.notes,
              },
              existingId,
            );
          }
          saved += 1;
          weeksSaved += 1;
        }
      } catch (err) {
        console.error(err);
        failed[d.key] = weeksSaved;
      }
    }
    if (saved > 0) {
      await refreshAll(user.uid).catch(console.error);
      showToast(`Saved ${saved} item${saved === 1 ? '' : 's'} to your calendar.`);
    }
    return failed;
  };

  // The sync drawer lists only the months the calendar is showing.
  const drawerEnd = addDaysStr(getRangeDaysAhead(calendarMonths));
  const drawerGoogleEvents = googleEvents.filter((ev) => ev.startDate <= drawerEnd);

  const handleRefreshGoogleCalendar = async () => {
    const token = getCalendarAccessToken();
    if (!token) {
      setCalendarConnected(false);
      setCalendarSyncError('Please reconnect Google Calendar to refresh events.');
      return;
    }
    await loadGoogleCalendarData(token, selectedCalendarId);
  };

  const handleRefreshCalendarPage = async () => {
    if (!user) return;
    setCalendarRefreshing(true);
    try {
      if (!navigator.onLine) {
        await refreshAll(user.uid);
        showToast("You're offline. Showing what was saved on this computer.");
        return;
      }
      // Google first: its sign-in window only opens straight after a click.
      let googleOk = true;
      const token = getCalendarAccessToken();
      if (token) googleOk = await loadGoogleCalendarData(token, selectedCalendarId);
      else if (calendarRemembered) googleOk = await handleConnectGoogleCalendar();
      await refreshAll(user.uid);
      showToast(
        googleOk
          ? 'Calendar refreshed.'
          : "Google Calendar couldn't be refreshed. Showing the last saved events.",
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to refresh calendar.');
    } finally {
      setCalendarRefreshing(false);
    }
  };

  const handleImportGoogleEvents = async (incoming: SyncedGoogleEvent[]) => {
    if (!user || incoming.length === 0) return;
    let added = 0;
    let skipped = 0;
    for (const gEv of incoming) {
      if (isGoogleEventInQuestline(gEv, data.events)) {
        skipped += 1;
        continue;
      }
      await saveEvent(user.uid, {
        title: gEv.title,
        type: 'larp',
        startDate: gEv.startDate,
        endDate: gEv.endDate,
        timeLabel: gEv.timeLabel === 'All day' ? 'All day' : gEv.timeLabel,
        location: gEv.location,
        status: 'confirmed',
        notes: gEv.description.slice(0, 1500),
      });
      added += 1;
    }
    await refreshAll(user.uid);
    if (added > 0 && skipped > 0) {
      showToast(`Imported ${added} event${added === 1 ? '' : 's'} (skipped ${skipped} duplicate${skipped === 1 ? '' : 's'}).`);
    } else if (added > 0) {
      showToast(`Imported ${added} event${added === 1 ? '' : 's'} from Google Calendar.`);
    } else {
      showToast('Selected events are already in Questline.');
    }
  };

  const handlePushToGoogleCalendar = async (items: PushableCalendarItem[]) => {
    const token = getCalendarAccessToken();
    if (!token) {
      setCalendarConnected(false);
      setCalendarSyncError('Your Google Calendar session expired. Please reconnect.');
      return;
    }
    setCalendarSyncError('');
    try {
      let pushed = 0;
      for (const item of items) {
        await createGoogleCalendarEvent(token, selectedCalendarId, item);
        pushed += 1;
      }
      await loadGoogleCalendarData(token, selectedCalendarId);
      showToast(`Added ${pushed} event${pushed === 1 ? '' : 's'} to Google Calendar.`);
    } catch (err) {
      if (err instanceof CalendarApiError && (err.status === 401 || err.status === 403)) {
        clearCalendarAccessToken();
        setCalendarConnected(false);
      }
      setCalendarSyncError(
        err instanceof Error ? err.message : 'Unable to add events to Google Calendar.',
      );
    }
  };

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError('');
    try {
      const hint = readPref(PREF_LOGIN_HINT) || undefined;
      const { user: signedInUser, accessToken } = await signInWithGoogle(hint);
      if (signedInUser.email) {
        writePref(PREF_LOGIN_HINT, signedInUser.email);
      }
      if (accessToken) {
        setCalendarConnected(true);
        setCalendarRemembered(true);
        writePref(PREF_GCAL_ENABLED, '1');
        void loadGoogleCalendarData(accessToken, selectedCalendarId);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setAuthError(msg);
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    clearCalendarAccessToken();
    setCalendarConnected(false);
    setCalendarRemembered(false);
    writePref(PREF_GCAL_ENABLED, null);
    writePref(PREF_GCAL_CAL_ID, null);
    writePref(PREF_LOGIN_HINT, null);
    setGoogleCalendars([]);
    forgetGoogleEvents();
    setSelectedCalendarId('primary');
    setCalendarSyncError('');
    await signOut(auth);
    setActiveNav('overview');
  };

  const handleSeedSample = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      await seedSampleWorkspace(user.uid);
      setProfile((prev) => (prev ? { ...prev, demoSeeded: true } : prev));
      await refreshAll(user.uid);
      showToast('Sample workspace loaded.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load sample data.');
    } finally {
      setSeeding(false);
    }
  };

  const handleGenerateBriefing = async (focus = 'overall balance') => {
    setBriefingLoading(true);
    setBriefingError('');
    try {
      const result = await fetchQuestBriefing(data, focus);
      setBriefing(result);
      if (user) {
        await saveAiInsight(
          user.uid,
          'briefing',
          result.headline,
          result.summary,
          [...result.priorities, ...result.suggestions].slice(0, 8),
        );
        await refreshAll(user.uid);
      }
    } catch (err) {
      setBriefingError(err instanceof Error ? err.message : 'Could not reach AI advisor.');
    } finally {
      setBriefingLoading(false);
    }
  };

  const openQuickCreate = (kind: QuickCreateKind, defaultDate?: string) => {
    setDrawer({ kind, record: null, defaultDate });
  };

  /**
   * For changes that show on screen before they are saved. If the save fails,
   * say so and reload, so nothing looks saved when it isn't.
   */
  const saveOrUndo = async (save: () => Promise<void>) => {
    try {
      await save();
    } catch (err) {
      console.error(err);
      showToast("That change couldn't be saved, so it was undone. Try again.");
      if (user) await refreshAll(user.uid).catch(console.error);
    }
  };

  // --- CRUD Handlers ---
  const submitEvent = async (input: Partial<ScheduleEvent> & { title: string }, id?: string) => {
    if (!user) return;
    await saveEvent(user.uid, input, id);
    await refreshAll(user.uid);
    showToast(id ? 'Event updated.' : 'Event scheduled.');
  };

  const submitBook = async (input: Partial<BookEntry> & { title: string }, id?: string) => {
    if (!user) return;
    await saveBook(user.uid, input, id);
    await refreshAll(user.uid);
    showToast(id ? 'Book updated.' : 'Book added.');
  };

  const submitCertificate = async (input: Partial<CertificateGoal> & { title: string }, id?: string) => {
    if (!user) return;
    const dup = findDuplicateCertificate(input, data.certificates, id);
    if (dup) {
      throw new Error(`Already in your certificates list: "${dup.title}".`);
    }
    await saveCertificate(user.uid, input, id);
    await refreshAll(user.uid);
    showToast(id ? 'Certificate updated.' : 'Certificate added.');
  };

  const submitAssignment = async (input: Partial<AssignmentTask> & { title: string }, id?: string) => {
    if (!user) return;
    await saveAssignment(user.uid, input, id);
    await refreshAll(user.uid);
    showToast(id ? 'Task updated.' : 'Task created.');
  };

  const submitProject = async (input: Partial<ProjectIdea> & { title: string }, id?: string) => {
    if (!user) return;
    const dup = findDuplicateProject(input, data.projects, id);
    if (dup) {
      throw new Error(`Already in your projects list: "${dup.title}".`);
    }
    await saveProject(user.uid, input, id);
    await refreshAll(user.uid);
    showToast(id ? 'Project updated.' : 'Project added.');
  };

  const handleChangeEventStatus = async (ev: ScheduleEvent, nextStatus: EventStatus) => {
    if (!user) return;
    setData((prev) => ({
      ...prev,
      events: prev.events.map((e) => (e.id === ev.id ? { ...e, status: nextStatus } : e)),
    }));
    await saveOrUndo(() => updateEventStatus(user.uid, ev.id, nextStatus));
  };

  const handleBumpPages = async (book: BookEntry, delta: number) => {
    if (!user) return;
    const nextPages = Math.min(book.totalPages, book.pagesRead + delta);
    const nextStatus = nextPages >= book.totalPages ? 'finished' : 'reading';
    setData((prev) => ({
      ...prev,
      books: prev.books.map((b) =>
        b.id === book.id ? { ...b, pagesRead: nextPages, status: nextStatus } : b,
      ),
    }));
    await saveOrUndo(() => updateBookProgress(user.uid, book.id, nextPages, nextStatus));
  };

  const handleLogStudy = async (cert: CertificateGoal, progressDelta: number, hoursDelta: number) => {
    if (!user) return;
    const prevCert = cert;
    const nextProgress = Math.min(100, cert.progress + progressDelta);
    const nextHours = Math.round((cert.hoursLogged + hoursDelta) * 10) / 10;
    const nextStatus =
      nextProgress >= 100 ? 'earned' : cert.status === 'wishlist' ? 'studying' : cert.status;
    setData((prev) => ({
      ...prev,
      certificates: prev.certificates.map((c) =>
        c.id === cert.id
          ? { ...c, progress: nextProgress, hoursLogged: nextHours, status: nextStatus }
          : c,
      ),
    }));
    try {
      await updateCertificateProgress(
        user.uid,
        cert.id,
        nextProgress,
        nextHours,
        nextStatus,
        cert.url,
      );
      if (nextStatus === 'earned' && prevCert.status !== 'earned') {
        showToast(`Marked "${cert.title}" as earned.`);
      }
    } catch (err) {
      setData((prev) => ({
        ...prev,
        certificates: prev.certificates.map((c) => (c.id === prevCert.id ? prevCert : c)),
      }));
      showToast(err instanceof Error ? err.message : 'Could not save study progress.');
    }
  };

  const handleToggleCertificateEarned = async (cert: CertificateGoal) => {
    if (!user) return;
    const prevCert = cert;
    const nextEarned = cert.status !== 'earned';
    setData((prev) => ({
      ...prev,
      certificates: prev.certificates.map((c) =>
        c.id === cert.id
          ? {
              ...c,
              status: nextEarned ? 'earned' : 'studying',
              progress: nextEarned ? 100 : 0,
            }
          : c,
      ),
    }));
    try {
      await toggleCertificateEarned(user.uid, cert.id, nextEarned, cert.url);
      showToast(
        nextEarned
          ? `Saved "${cert.title}" as earned.`
          : `Moved "${cert.title}" back to studying.`,
      );
    } catch (err) {
      setData((prev) => ({
        ...prev,
        certificates: prev.certificates.map((c) => (c.id === prevCert.id ? prevCert : c)),
      }));
      showToast(err instanceof Error ? err.message : 'Could not save certificate status.');
    }
  };

  const handleBatchAddCertificates = async (items: ParsedCertificateItem[]) => {
    if (!user) return;
    const { added, skipped } = await batchAddCertificates(user.uid, items, data.certificates);
    await refreshAll(user.uid);
    if (added === 0 && skipped > 0) {
      showToast(`Skipped ${skipped} duplicate certificate${skipped === 1 ? '' : 's'}.`);
    } else if (skipped > 0) {
      showToast(
        `Added ${added} certificate${added === 1 ? '' : 's'} (skipped ${skipped} duplicate${skipped === 1 ? '' : 's'}).`,
      );
    } else {
      showToast(`Added ${added} certificate${added === 1 ? '' : 's'} to your checklist.`);
    }
  };

  const handleRemoveDuplicateCertificates = async (ids: string[]) => {
    if (!user || ids.length === 0) return;
    const removed = await deleteOwnerItemsBatch(user.uid, 'certificates', ids);
    await refreshAll(user.uid);
    showToast(`Removed ${removed} duplicate certificate${removed === 1 ? '' : 's'}.`);
  };

  const handleToggleAssignmentDone = async (task: AssignmentTask) => {
    if (!user) return;
    const isDone = task.status === 'done';
    const nextStatus = isDone ? 'in_progress' : 'done';
    const nextProgress = isDone ? Math.min(90, task.progress || 50) : 100;
    setData((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) =>
        a.id === task.id ? { ...a, status: nextStatus, progress: nextProgress } : a,
      ),
    }));
    await saveOrUndo(() => updateAssignmentStatus(user.uid, task.id, nextStatus, nextProgress));
  };

  const handleToggleProjectBuilt = async (proj: ProjectIdea) => {
    if (!user) return;
    const nextBuilt = proj.status !== 'built';
    const nextStatus = nextBuilt ? 'built' : 'idea';
    const nextProgress = nextBuilt ? 100 : 0;
    setData((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === proj.id ? { ...p, status: nextStatus, progress: nextProgress } : p,
      ),
    }));
    await saveOrUndo(() => updateProjectStatusProgress(user.uid, proj.id, nextStatus, nextProgress));
  };

  const handleBumpProjectProgress = async (proj: ProjectIdea, delta: number) => {
    if (!user) return;
    const nextProgress = Math.max(0, Math.min(100, proj.progress + delta));
    const nextStatus = nextProgress >= 100 ? 'built' : 'building';
    setData((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === proj.id ? { ...p, status: nextStatus, progress: nextProgress } : p,
      ),
    }));
    await saveOrUndo(() => updateProjectStatusProgress(user.uid, proj.id, nextStatus, nextProgress));
  };

  const handleBatchAddProjects = async (items: ParsedProjectItem[]) => {
    if (!user) return;
    const { added, skipped } = await batchAddProjects(user.uid, items, data.projects);
    await refreshAll(user.uid);
    if (added === 0 && skipped > 0) {
      showToast(`Skipped ${skipped} duplicate project${skipped === 1 ? '' : 's'}.`);
    } else if (skipped > 0) {
      showToast(
        `Added ${added} project${added === 1 ? '' : 's'} (skipped ${skipped} duplicate${skipped === 1 ? '' : 's'}).`,
      );
    } else {
      showToast(`Added ${added} project${added === 1 ? '' : 's'} to your build list.`);
    }
  };

  const handleRemoveDuplicateProjects = async (ids: string[]) => {
    if (!user || ids.length === 0) return;
    const removed = await deleteOwnerItemsBatch(user.uid, 'projects', ids);
    await refreshAll(user.uid);
    showToast(`Removed ${removed} duplicate project${removed === 1 ? '' : 's'}.`);
  };

  const requestDelete = (sub: string, id: string, label: string) => {
    if (!user) return;
    setConfirmDelete({
      label,
      run: async () => {
        await deleteOwnerItem(user.uid, sub, id);
        await refreshAll(user.uid);
        showToast(`Deleted "${label}".`);
      },
    });
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <BrandMark className="w-12 h-12 text-accent" />
        <span className="sr-only" role="status">Loading Questline</span>
      </div>
    );
  }

  if (!user) {
    return (
      <SignInScreen
        onSignIn={handleSignIn}
        signingIn={signingIn}
        error={authError}
      />
    );
  }

  const displayName = profile?.displayName || user.displayName || 'Your account';
  const navCounts: Partial<Record<NavSection, number>> = {
    events: data.events.filter((e) => e.status !== 'done').length,
    assignments: data.assignments.filter((a) => a.status !== 'done').length,
    projects: data.projects.filter((p) => p.status !== 'built').length,
    certificates: data.certificates.filter((c) => c.status !== 'earned').length,
    books: data.books.filter((b) => b.status === 'reading').length,
    finals: study ? planTasks(study.plan).filter((t) => !study.done[t.id]).length : 0,
  };

  return (
    <AppShell
      active={activeNav}
      onSelect={setActiveNav}
      onQuickCreate={(kind) => openQuickCreate(kind)}
      userName={displayName}
      userPhoto={profile?.photoURL || user.photoURL || ''}
      onSignOut={handleSignOut}
      counts={navCounts}
      hidden={study ? [] : ['finals']}
    >
      {loadingData ? (
        <div className="space-y-4 animate-pulse">
          <div className="h-36 bg-surface border border-line rounded-xl" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-surface border border-line rounded-xl" />
            ))}
          </div>
          <div className="h-72 bg-surface border border-line rounded-xl" />
        </div>
      ) : (
        <>
          {activeNav === 'overview' && (
            <OverviewView
              data={data}
              demoSeeded={Boolean(profile?.demoSeeded)}
              onSeedSample={handleSeedSample}
              seeding={seeding}
              onNavigate={setActiveNav}
              onAddEventOnDate={(d) => openQuickCreate('event', d)}
              onToggleAssignmentDone={handleToggleAssignmentDone}
              briefing={briefing}
              briefingLoading={briefingLoading}
              briefingError={briefingError}
              onGenerateBriefing={() => handleGenerateBriefing()}
            />
          )}

          {activeNav === 'events' && (
            <EventsView
              events={data.events}
              onCreate={() => openQuickCreate('event')}
              onEdit={(ev) => setDrawer({ kind: 'event', record: ev })}
              onDelete={(ev) => requestDelete('events', ev.id, ev.title)}
              onChangeStatus={handleChangeEventStatus}
              googleConnected={calendarConnected}
              onOpenSync={() => setSyncDrawerOpen(true)}
            />
          )}

          {activeNav === 'books' && (
            <BooksView
              books={data.books}
              onCreate={() => openQuickCreate('book')}
              onEdit={(book) => setDrawer({ kind: 'book', record: book })}
              onDelete={(book) => requestDelete('books', book.id, book.title)}
              onBumpPages={handleBumpPages}
            />
          )}

          {activeNav === 'certificates' && (
            <CertificatesView
              certificates={data.certificates}
              onCreate={() => openQuickCreate('certificate')}
              onEdit={(cert) => setDrawer({ kind: 'certificate', record: cert })}
              onDelete={(cert) => requestDelete('certificates', cert.id, cert.title)}
              onLogStudy={handleLogStudy}
              onToggleEarned={handleToggleCertificateEarned}
              onBatchAdd={handleBatchAddCertificates}
              onRemoveDuplicates={handleRemoveDuplicateCertificates}
            />
          )}

          {activeNav === 'roadmaps' && <RoadmapsView onNotice={showToast} />}

          {activeNav === 'finals' && study && (
            <FinalsView
              plan={study.plan}
              done={study.done}
              onToggle={(id) => void handleToggleStudy(id)}
            />
          )}

          {activeNav === 'assignments' && (
            <AssignmentsView
              assignments={data.assignments}
              onCreate={() => openQuickCreate('assignment')}
              onEdit={(task) => setDrawer({ kind: 'assignment', record: task })}
              onDelete={(task) => requestDelete('assignments', task.id, task.title)}
              onToggleDone={handleToggleAssignmentDone}
            />
          )}

          {activeNav === 'projects' && (
            <ProjectsView
              projects={data.projects}
              onCreate={() => openQuickCreate('project')}
              onEdit={(proj) => setDrawer({ kind: 'project', record: proj })}
              onDelete={(proj) => requestDelete('projects', proj.id, proj.title)}
              onToggleBuilt={handleToggleProjectBuilt}
              onBumpProgress={handleBumpProjectProgress}
              onBatchAdd={handleBatchAddProjects}
              onRemoveDuplicates={handleRemoveDuplicateProjects}
            />
          )}

          {activeNav === 'calendar' && (
            <RollingCalendar
              onAddFromPhoto={() => setPhotoOpen(true)}
              data={data}
              onNavigate={setActiveNav}
              onAddEventOnDate={(d) => openQuickCreate('event', d)}
              monthsCount={calendarMonths}
              onChangeMonthsCount={handleChangeCalendarMonths}
              onRefresh={handleRefreshCalendarPage}
              refreshing={calendarRefreshing}
              googleEvents={googleEvents}
              googleConnected={calendarConnected}
              googleRemembered={calendarRemembered}
              googleSavedAt={googleEventsSavedAt}
              googleSyncing={calendarSyncing}
              onOpenSync={() => setSyncDrawerOpen(true)}
              onImportGoogleEvent={(ev) => handleImportGoogleEvents([ev])}
            />
          )}

          {activeNav === 'advisor' && (
            <AdvisorView
              data={data}
              briefing={briefing}
              briefingLoading={briefingLoading}
              briefingError={briefingError}
              onGenerateBriefing={handleGenerateBriefing}
              onSaveInsight={async (title, summaryText, items, kind) => {
                if (!user) return;
                await saveAiInsight(user.uid, kind, title, summaryText, items);
                await refreshAll(user.uid);
              }}
              onDeleteInsight={(insight: AiInsight) =>
                requestDelete('aiInsights', insight.id, insight.title)
              }
            />
          )}
        </>
      )}

      <EntityFormDrawer
        target={drawer}
        onClose={() => setDrawer(null)}
        onSubmitEvent={submitEvent}
        onSubmitBook={submitBook}
        onSubmitCertificate={submitCertificate}
        onSubmitAssignment={submitAssignment}
        onSubmitProject={submitProject}
      />

      <PhotoImportDrawer
        open={photoOpen}
        onClose={closePhoto}
        data={data}
        onSave={handleSaveFromPhoto}
      />

      <CalendarSyncDrawer
        open={syncDrawerOpen}
        onClose={() => setSyncDrawerOpen(false)}
        data={data}
        monthsCount={calendarMonths}
        connected={calendarConnected}
        remembered={calendarRemembered}
        connecting={calendarConnecting}
        syncing={calendarSyncing}
        syncError={calendarSyncError}
        calendars={googleCalendars}
        selectedCalendarId={selectedCalendarId}
        onSelectCalendar={(id) => void handleSelectGoogleCalendar(id)}
        googleEvents={drawerGoogleEvents}
        onConnect={async () => {
          await handleConnectGoogleCalendar();
        }}
        onDisconnect={handleDisconnectGoogleCalendar}
        onRefresh={handleRefreshGoogleCalendar}
        onImportFromGoogle={handleImportGoogleEvents}
        onPushToGoogle={handlePushToGoogleCalendar}
      />

      {/* Non-blocking confirm delete modal */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-scrim"
            onClick={() => setConfirmDelete(null)}
          />
          <div className="relative z-10 w-full max-w-sm glass glass-thick rounded-[28px] p-6">
            <h3 className="text-base font-semibold text-ink">Delete entry?</h3>
            <p className="mt-1.5 text-sm text-muted">
              Remove &ldquo;{confirmDelete.label}&rdquo; permanently from your workspace.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-3.5 py-2 text-xs font-medium text-body bg-surface border border-line-strong hover:bg-canvas rounded-full"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const run = confirmDelete.run;
                  setConfirmDelete(null);
                  try {
                    await run();
                  } catch (err) {
                    showToast(err instanceof Error ? err.message : 'Delete failed.');
                  }
                }}
                className="px-3.5 py-2 text-xs font-medium text-on-accent bg-danger-fill hover:bg-danger rounded-full"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast notification */}
      {toast && (
        <div role="status"
          className="fixed bottom-5 inset-x-5 sm:left-auto z-50 flex items-center gap-3 glass glass-thick text-ink text-sm font-semibold px-5 py-3.5 rounded-full">
          <span className="needle w-2.5 h-4 shrink-0" aria-hidden="true" />
          {toast}
        </div>
      )}
      <OfflineBanner />
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <QuestlineApp />
    </ErrorBoundary>
  );
}
