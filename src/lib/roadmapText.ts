/** Turns pasted text into the steps, topics and links of a roadmap chart. */
export interface RoadmapLink {
  title: string;
  url: string;
}
export interface RoadmapTopic {
  title: string;
  links: RoadmapLink[];
}
export interface RoadmapStage {
  title: string;
  notes: string[];
  links: RoadmapLink[];
  topics: RoadmapTopic[];
}

const BARE_SITE =
  /^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)*\.(com|org|net|edu|io|dev|ai|pub|sh|co|us|app|me|eg|uk|info|tech)(\/\S*)?$/;

type Kind = 'heading' | 'number' | 'bullet' | 'plain' | 'link';
interface Line {
  kind: Kind;
  level: number;
  indent: number;
  title: string;
  links: RoadmapLink[];
  /** A blank line, or nothing, comes before it. */
  first: boolean;
}

function safeUrl(raw: string): string {
  const trimmed = raw.replace(/[.,;:!?'"»”]+$/, '');
  // Keep a closing bracket only when the link opened one.
  const url =
    trimmed.endsWith(')') && !trimmed.includes('(') ? trimmed.slice(0, -1) : trimmed;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '';
  } catch {
    return '';
  }
}

function takeLinks(text: string): { title: string; links: RoadmapLink[] } {
  const links: RoadmapLink[] = [];
  const add = (title: string, raw: string) => {
    const url = safeUrl(raw);
    if (url && !links.some((l) => l.url === url)) links.push({ title: title.trim(), url });
    return Boolean(url);
  };
  const rest = text
    .replace(/!?\[([^\]]*)\]\((\S+?)\)/g, (all, name, url) => (add(name, url) ? name : all))
    .replace(/<?(https?:\/\/[^\s<>]+)>?/g, (all, url) => (add('', url) ? ' ' : all));
  const title = rest
    .replace(/(\*\*|__|`)/g, '')
    .replace(/\(\s*\)|\[\s*\]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^[\s:|–—-]+|[\s:|–—(-]+$/g, '');
  return { title, links };
}

function readLines(text: string): Line[] {
  const out: Line[] = [];
  let first = true;
  // PDFs often put an item's number on a line of its own.
  const joined = text.replace(/\r/g, '').replace(/^[ \t]*(\d{1,3})[.)]?[ \t]*\n+(?=[ \t]*\S)/gm, '$1. ');
  for (const raw of joined.split('\n')) {
    const body = raw.trim();
    if (!body || /^[-*_=]{3,}$/.test(body)) {
      first = true;
      continue;
    }
    const indent = raw.replace(/\t/g, '    ').search(/\S/);
    let kind: Kind = 'plain';
    let level = 0;
    let rest = body;
    const hash = /^(#{1,6})\s+(.*)$/.exec(body);
    const bullet = /^(?:[-*+•◦▪●○‣→✓✔☐☑]|\[[ xX]?\])\s+(?:\[[ xX]?\]\s+)?(.*)$/.exec(body);
    const number = /^(?:\d{1,3}[.)]|0\d)\s+(.*)$/.exec(body) ?? /^\d{2}\s+(?=[A-Z])(.*)$/.exec(body);
    if (hash) {
      kind = 'heading';
      level = hash[1].length;
      rest = hash[2];
    } else if (bullet) {
      kind = 'bullet';
      rest = bullet[1];
    } else if (number) {
      kind = 'number';
      rest = number[1];
    } else if (/^(\*\*|__)[^*_]+\1:?$/.test(body) || (/:$/.test(body) && body.length <= 80)) {
      kind = 'heading';
      level = 7;
    }
    const { title, links } = takeLinks(rest);
    if (!title && links.length) {
      out.push({ kind: 'link', level, indent, title: '', links, first });
    } else if (kind === 'plain' && BARE_SITE.test(body) && out.length) {
      const url = safeUrl(`https://${body}`);
      out.push({ kind: 'link', level, indent, title: '', links: [{ title: '', url }], first });
    } else if (title) {
      out.push({ kind, level, indent, title: title.slice(0, 300), links, first });
    }
    first = false;
  }
  return out;
}

export function parseRoadmap(text: string): { title: string; stages: RoadmapStage[] } {
  const lines = readLines(text);
  const hashes = lines.filter((l) => l.kind === 'heading' && l.level < 7);
  const top = Math.min(...hashes.map((l) => l.level));
  const hasTitle =
    hashes.length > 1 &&
    lines[0]?.kind === 'heading' &&
    lines[0].level === top &&
    hashes.filter((l) => l.level === top).length === 1;
  const title = hasTitle ? lines[0].title : '';
  const body = hasTitle ? lines.slice(1) : lines;
  const structured = body.some((l) => l.kind !== 'plain' && l.kind !== 'link');
  const headed = body.some((l) => l.kind === 'heading');
  // One plain list with no gaps: every line is a step.
  const flat = !structured && body.slice(1).every((l) => !l.first);
  const opening: string[] = [];

  const stages: RoadmapStage[] = [];
  let from: { kind: Kind; indent: number } | null = null;
  let last: RoadmapTopic | RoadmapStage | null = null;

  const named = (links: RoadmapLink[], name: string) =>
    links.map((l) => ({ ...l, title: l.title || name }));

  body.forEach((line, i) => {
    if (line.kind === 'link') {
      if (last) last.links.push(...named(line.links, last.title));
      return;
    }
    const next = body.slice(i + 1).find((l) => l.kind !== 'link');
    const parent =
      Boolean(next) &&
      (next!.indent > line.indent ||
        (line.kind !== 'bullet' && next!.kind === 'bullet') ||
        (line.kind === 'plain' && next!.kind === 'number'));
    const sibling = from !== null && from.kind === line.kind && line.indent <= from.indent;

    let isStage: boolean;
    if (line.kind === 'heading') isStage = true;
    else if (line.kind === 'number') isStage = parent || !from || sibling;
    else if (line.kind === 'bullet') {
      isStage = !from || sibling || (parent && from.kind === 'bullet' && line.indent <= from.indent);
    } else {
      if (headed && !from) {
        // An introduction above the first heading belongs to the first step.
        opening.push(line.title);
        return;
      }
      isStage =
        line.title.length <= 100 &&
        (flat ||
          !from || parent || (!structured && line.first && Boolean(next) && !next!.first));
    }

    if (isStage) {
      const stage: RoadmapStage = {
        title: line.title,
        notes: opening.splice(0),
        links: named(line.links, line.title),
        topics: [],
      };
      stages.push(stage);
      from = { kind: line.kind, indent: line.indent };
      last = stage;
      return;
    }
    const stage = stages[stages.length - 1];
    if (!stage) return;
    if (line.title.length > 140) {
      // Long sentences explain a step; they aren't something to tick.
      stage.notes.push(line.title);
      stage.links.push(...named(line.links, stage.title));
      last = stage;
      return;
    }
    const same = stage.topics.find((t) => t.title === line.title);
    if (same) {
      same.links.push(...named(line.links, line.title));
      last = same;
      return;
    }
    const topic = { title: line.title, links: named(line.links, line.title) };
    stage.topics.push(topic);
    last = topic;
  });
  return { title, stages: stages.slice(0, 100) };
}

/** What can be ticked in a step: its topics, or the step itself when it has none. */
export function stageKeys(stage: RoadmapStage): string[] {
  return stage.topics.length
    ? stage.topics.map((t) => `${stage.title}/${t.title}`)
    : [`${stage.title}/`];
}
