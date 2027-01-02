import { useEffect, useState } from 'react';
import { parseRoadmap, stageKeys, type RoadmapStage } from './roadmapText';

export type TopicStatus = 'done' | 'learning' | 'skip';

/** A roadmap as the user pasted it. The chart is worked out from the text. */
export interface MyRoadmap {
  id: string;
  title: string;
  text: string;
  progress: Record<string, TopicStatus>;
}

/** Skipped topics don't count, so a roadmap can still reach 100%. */
export function roadmapCounts(stages: RoadmapStage[], progress: MyRoadmap['progress']) {
  const keys = [...new Set(stages.flatMap(stageKeys))];
  const count = (s: TopicStatus) => keys.filter((k) => progress[k] === s).length;
  const total = keys.length - count('skip');
  const done = count('done');
  return {
    total,
    done,
    learning: count('learning'),
    percent: total ? Math.round((100 * done) / total) : 0,
  };
}

export const stagesOf = (roadmap: MyRoadmap) => parseRoadmap(roadmap.text).stages;

/** The user's roadmaps, kept in .questline/roadmaps.json on this computer. */
export function useMyRoadmaps(onNotice: (message: string) => void) {
  const [roadmaps, setRoadmaps] = useState<MyRoadmap[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    fetch('/api/roadmaps')
      .then(async (res) => {
        if (!res.ok) throw new Error(`Roadmaps: ${res.status}`);
        const { roadmaps: saved } = (await res.json()) as { roadmaps: MyRoadmap[] };
        if (current) setRoadmaps(saved);
      })
      .catch((err) => {
        console.error(err);
        if (current) setFailed(true);
      });
    return () => {
      current = false;
    };
  }, []);

  const send = async (method: 'PUT' | 'DELETE', id: string, body?: MyRoadmap) => {
    const res = await fetch(`/api/roadmaps/${id}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body ?? {}),
    });
    if (!res.ok) throw new Error(`Roadmaps: ${res.status}`);
  };

  /** Shows the change at once and takes it back if it can't be saved. */
  const save = async (roadmap: MyRoadmap): Promise<boolean> => {
    const before = roadmaps?.find((r) => r.id === roadmap.id);
    setRoadmaps((all) =>
      before
        ? (all ?? []).map((r) => (r.id === roadmap.id ? roadmap : r))
        : [...(all ?? []), roadmap],
    );
    try {
      await send('PUT', roadmap.id, roadmap);
      return true;
    } catch (err) {
      console.error(err);
      setRoadmaps((all) =>
        before
          ? (all ?? []).map((r) => (r.id === roadmap.id ? before : r))
          : (all ?? []).filter((r) => r.id !== roadmap.id),
      );
      onNotice("The roadmap couldn't be saved. Try again.");
      return false;
    }
  };

  const remove = async (id: string): Promise<boolean> => {
    try {
      await send('DELETE', id);
      setRoadmaps((all) => (all ?? []).filter((r) => r.id !== id));
      return true;
    } catch (err) {
      console.error(err);
      onNotice("The roadmap couldn't be deleted. Try again.");
      return false;
    }
  };

  return { roadmaps, failed, save, remove };
}
