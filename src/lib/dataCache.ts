type Listener = () => void;

const store = new Map<string, unknown>();
const listeners = new Map<string, Set<Listener>>();

export const CACHE_KEYS = {
  ADMIN_DASHBOARD: 'admin:dashboard',
  ADMIN_ACCOUNTS: 'admin:accounts',
  ADMIN_ASSOCIATES: 'admin:associates',
  ASSOCIATE_DASHBOARD: 'associate:dashboard',
  ASSOCIATE_LEARNING: 'associate:learning',
  ASSOCIATE_DIAGNOSTIC: 'associate:diagnostic',
  ASSOCIATE_INTERVIEW: 'associate:interview',
  ASSOCIATE_ASSESSMENT: 'associate:assessment',
  ASSOCIATE_PRESENTATION: 'associate:presentation',
  ASSOCIATE_READINESS: 'associate:readiness',
  agentActivity: (associateId?: string) => `agent-activity:${associateId || 'all'}`,
  report: (key: string) => `report:${key}`,
};

export const dataCache = {
  get<T>(key: string): T | undefined {
    return store.get(key) as T | undefined;
  },

  set<T>(key: string, value: T): void {
    store.set(key, value);
    listeners.get(key)?.forEach((fn) => fn());
  },

  invalidate(key: string): void {
    store.delete(key);
    listeners.get(key)?.forEach((fn) => fn());
  },

  subscribe(key: string, listener: Listener): () => void {
    let set = listeners.get(key);
    if (!set) {
      set = new Set();
      listeners.set(key, set);
    }
    set.add(listener);
    return () => {
      set?.delete(listener);
    };
  },

  clear(): void {
    store.clear();
    listeners.forEach((set) => set.forEach((fn) => fn()));
  },
};
