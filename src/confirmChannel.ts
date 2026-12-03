/** Lets confirm() (in ui.tsx) open the styled sheet mounted by <ConfirmHost/>, without a circular import. */
export type ConfirmRequest = { title: string; message: string; onYes: () => void; yesLabel: string };

let show: ((r: ConfirmRequest) => void) | null = null;

export const confirmChannel = {
  /** Returns false when no sheet is mounted (caller falls back to the system dialog). */
  open(r: ConfirmRequest) {
    if (!show) return false;
    show(r);
    return true;
  },
  attach(fn: (r: ConfirmRequest) => void) {
    show = fn;
    return () => {
      if (show === fn) show = null;
    };
  },
};
