import type { EventStatus, EventType } from '../types';

/** Screen labels. The stored values are older than these names and are fixed by firestore.rules. */
export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  larp: 'Event',
  workshop: 'Workshop',
  social: 'Meetup',
  prep: 'Prep',
};

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  planned: 'Planned',
  confirmed: 'Confirmed',
  packed: 'Ready',
  done: 'Done',
};
