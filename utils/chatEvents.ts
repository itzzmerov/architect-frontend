type Listener = () => void;

let listeners: Listener[] = [];

export const chatEvents = {
  subscribe: (listener: Listener) => {
    listeners.push(listener);
    return () => {
      listeners = listeners.filter((l) => l !== listener);
    };
  },
  emit: () => {
    listeners.forEach((listener) => listener());
  },
};
