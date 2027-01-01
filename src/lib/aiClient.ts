import type {
  AiAskResponse,
  AiBriefingResponse,
  AiCharacterHooksResponse,
  CharacterSheet,
  InventoryItem,
  ParsedCertificateItem,
  ParsedProjectItem,
  WorkspaceData,
} from '../types';

function summarizeContext(data: WorkspaceData) {
  return {
    characters: data.characters.map((c) => ({
      name: c.name,
      system: c.system,
      role: c.role,
      faction: c.faction,
      level: c.level,
      status: c.status,
      hp: `${c.hpCurrent}/${c.hpMax}`,
      notes: c.campaignNotes.slice(0, 160),
    })),
    inventory: {
      totalItems: data.inventory.length,
      packedCount: data.inventory.filter((i) => i.packed).length,
      repairNeeded: data.inventory.filter((i) => i.condition === 'repair').map((i) => i.name),
      missing: data.inventory.filter((i) => i.condition === 'missing').map((i) => i.name),
      totalWeightKg: Math.round(data.inventory.reduce((s, i) => s + i.weightKg * i.quantity, 0) * 10) / 10,
    },
    events: data.events.slice(0, 15).map((e) => ({
      title: e.title,
      type: e.type,
      startDate: e.startDate,
      endDate: e.endDate,
      location: e.location,
      status: e.status,
    })),
    books: data.books.slice(0, 15).map((b) => ({
      title: b.title,
      author: b.author,
      status: b.status,
      progress: `${b.pagesRead}/${b.totalPages}`,
      targetDate: b.targetDate,
    })),
    certificates: data.certificates.slice(0, 12).map((c) => ({
      title: c.title,
      provider: c.provider,
      status: c.status,
      progressPct: c.progress,
      hoursLogged: c.hoursLogged,
      targetDate: c.targetDate,
    })),
    projects: data.projects.slice(0, 15).map((p) => ({
      title: p.title,
      category: p.category,
      stack: p.stack,
      difficulty: p.difficulty,
      status: p.status,
      progressPct: p.progress,
    })),
    assignments: data.assignments.slice(0, 20).map((a) => ({
      title: a.title,
      scope: a.scope,
      courseOrProject: a.courseOrProject,
      dueDate: a.dueDate,
      priority: a.priority,
      status: a.status,
      progressPct: a.progress,
    })),
  };
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof payload?.error === 'string' ? payload.error : `Request failed (${res.status})`);
  }
  return payload as T;
}

export function fetchQuestBriefing(data: WorkspaceData, focus = 'overall balance'): Promise<AiBriefingResponse> {
  return postJson<AiBriefingResponse>('/api/ai/briefing', {
    focus,
    context: summarizeContext(data),
  });
}

export function askQuestAdvisor(data: WorkspaceData, question: string): Promise<AiAskResponse> {
  return postJson<AiAskResponse>('/api/ai/ask', {
    question,
    context: summarizeContext(data),
  });
}

export function fetchCharacterHooks(
  character: CharacterSheet,
  assignedInventory: InventoryItem[],
): Promise<AiCharacterHooksResponse> {
  return postJson<AiCharacterHooksResponse>('/api/ai/character-hooks', {
    character: {
      name: character.name,
      system: character.system,
      role: character.role,
      faction: character.faction,
      level: character.level,
      skills: character.skills,
      backstory: character.backstory,
      campaignNotes: character.campaignNotes,
    },
    inventory: assignedInventory.map((i) => ({
      name: i.name,
      category: i.category,
      condition: i.condition,
      packed: i.packed,
    })),
  });
}

export function parseCertificatesFromText(text: string): Promise<{
  certificates: ParsedCertificateItem[];
}> {
  return postJson<{ certificates: ParsedCertificateItem[] }>('/api/ai/parse-certificates', {
    text,
  });
}

export function parseProjectsFromText(text: string): Promise<{
  projects: ParsedProjectItem[];
}> {
  return postJson<{ projects: ParsedProjectItem[] }>('/api/ai/parse-projects', {
    text,
  });
}

export function transcribeFile(
  fileBase64: string,
  mimeType: string,
  mode: 'verbatim' | 'list' = 'verbatim',
): Promise<{ transcript: string }> {
  return postJson<{ transcript: string }>('/api/ai/transcribe-file', {
    fileBase64,
    mimeType,
    mode,
  });
}

export function transcribeImage(
  imageBase64: string,
  mimeType: string,
  mode: 'verbatim' | 'list' = 'verbatim',
): Promise<{ transcript: string }> {
  return transcribeFile(imageBase64, mimeType, mode);
}
