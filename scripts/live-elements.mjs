// Iterate owned nodes on teardown, even when a card is detached or adopted
// by another document. A discarded node must never keep its chat tree alive.
const expired = new FinalizationRegistry(({ refs, ref }) => refs.delete(ref));

export function liveElements() {
  const refs = new Set(), members = new WeakMap();
  return {
    add(element) {
      if (members.has(element)) return;
      const ref = new WeakRef(element);
      members.set(element, ref);
      refs.add(ref);
      expired.register(element, { refs, ref }, ref);
    },
    delete(element) {
      const ref = members.get(element);
      if (!ref) return;
      members.delete(element);
      refs.delete(ref);
      expired.unregister(ref);
    },
    *[Symbol.iterator]() {
      for (const ref of refs) {
        const element = ref.deref();
        if (element) yield element;
        else refs.delete(ref);
      }
    }
  };
}
