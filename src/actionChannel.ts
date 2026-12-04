import type { IconName } from './ui';

export type ItemAction = {
  label: string;
  icon: IconName;
  onPress: () => void;
  danger?: boolean;
};

export type ActionRequest = {
  title: string;
  subtitle?: string;
  actions: ItemAction[];
};

type Listener = (r: ActionRequest) => void;
let listener: Listener | null = null;

/** Global bridge to the long-press action sheet mounted once in the root layout. */
export const actionChannel = {
  attach(fn: Listener) {
    listener = fn;
    return () => {
      if (listener === fn) listener = null;
    };
  },
  open(r: ActionRequest) {
    listener?.(r);
    return !!listener;
  },
};

/** Show the dog action sheet for a long-pressed item. */
export const showActions = (r: ActionRequest) => actionChannel.open(r);
