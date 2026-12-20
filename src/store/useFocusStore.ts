import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type FocusStatus = 'idle' | 'running' | 'paused' | 'completed';

interface FocusStoreState {
  taskId: string | null;
  durationSec: number;
  remainingSec: number;
  status: FocusStatus;
  /** Exact wall-clock epoch ms when the active timer finishes (zero drift) */
  endAtMs: number | null;
  openStage: (taskId: string) => void;
  closeStage: () => void;
  setDurationMinutes: (minutes: number) => void;
  start: () => void;
  pause: () => void;
  resume: () => void;
  extendMinutes: (minutes?: number) => void;
  markCompleted: () => void;
  reset: () => void;
}

const DEFAULT_DURATION_SEC = 25 * 60;

export const useFocusStore = create<FocusStoreState>()(
  persist(
    (set, get) => ({
      taskId: null,
      durationSec: DEFAULT_DURATION_SEC,
      remainingSec: DEFAULT_DURATION_SEC,
      status: 'idle',
      endAtMs: null,

      openStage: (taskId) => {
        const state = get();
        if (state.taskId === taskId) return;
        set({
          taskId,
          durationSec: state.durationSec || DEFAULT_DURATION_SEC,
          remainingSec: state.durationSec || DEFAULT_DURATION_SEC,
          status: 'idle',
          endAtMs: null,
        });
      },

      closeStage: () => {
        const state = get();
        // If running, pause cleanly and close stage
        if (state.status === 'running' && state.endAtMs) {
          const left = Math.max(0, Math.ceil((state.endAtMs - Date.now()) / 1000));
          set({
            taskId: null,
            remainingSec: left,
            status: left > 0 ? 'paused' : 'completed',
            endAtMs: null,
          });
          return;
        }
        set({
          taskId: null,
          status: 'idle',
          remainingSec: state.durationSec,
          endAtMs: null,
        });
      },

      setDurationMinutes: (minutes) => {
        const secs = Math.max(60, Math.round(minutes * 60));
        set({
          durationSec: secs,
          remainingSec: secs,
          status: 'idle',
          endAtMs: null,
        });
      },

      start: () => {
        const { durationSec } = get();
        const secs = durationSec > 0 ? durationSec : DEFAULT_DURATION_SEC;
        set({
          status: 'running',
          remainingSec: secs,
          endAtMs: Date.now() + secs * 1000,
        });
      },

      pause: () => {
        const { endAtMs, remainingSec } = get();
        const left = endAtMs
          ? Math.max(0, Math.ceil((endAtMs - Date.now()) / 1000))
          : remainingSec;
        set({
          status: left > 0 ? 'paused' : 'completed',
          remainingSec: left,
          endAtMs: null,
        });
      },

      resume: () => {
        const { remainingSec, durationSec } = get();
        const secs = remainingSec > 0 ? remainingSec : durationSec;
        set({
          status: 'running',
          remainingSec: secs,
          endAtMs: Date.now() + secs * 1000,
        });
      },

      extendMinutes: (minutes = 5) => {
        const extra = minutes * 60;
        const { durationSec, remainingSec, status, endAtMs } = get();
        const currentLeft =
          status === 'running' && endAtMs
            ? Math.max(0, Math.ceil((endAtMs - Date.now()) / 1000))
            : remainingSec;
        const nextLeft = currentLeft + extra;
        set({
          durationSec: Math.max(durationSec + extra, nextLeft),
          remainingSec: nextLeft,
          status: 'running',
          endAtMs: Date.now() + nextLeft * 1000,
        });
      },

      markCompleted: () => {
        set({
          status: 'completed',
          remainingSec: 0,
          endAtMs: null,
        });
      },

      reset: () => {
        const { durationSec } = get();
        set({
          status: 'idle',
          remainingSec: durationSec,
          endAtMs: null,
        });
      },
    }),
    {
      name: 'kairos-focus-v1',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
