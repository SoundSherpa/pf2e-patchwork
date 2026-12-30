import { MODULE_ID } from "../constants.mjs";
import { grip, gripChanges, handLimit, handPlan, occupied, selectedReleases } from "./hand-options.mjs";
import { promptForHands } from "./hand-prompt.mjs";

const SETTING = "handManagement";

export function registerHandManagementSetting(settings, onChange) {
  settings.register(MODULE_ID, SETTING, {
    name: "PATCHWORK.Hands.Name", hint: "PATCHWORK.Hands.Hint",
    scope: "world", restricted: true, config: true, type: Boolean, default: false,
    onChange
  });
  settings.register(MODULE_ID, "handManagementDisplay", {
    name: "PATCHWORK.Hands.DisplayName", hint: "PATCHWORK.Hands.DisplayHint",
    scope: "client", config: true, type: String, default: "chat", requiresReload: false,
    choices: { chat: "PATCHWORK.Hands.Chat", dialog: "PATCHWORK.Hands.Dialog" }
  });
}

// PF2e continues to chat or invest after awaiting a carry change, including a
// cancelled update. Check these two native controls before PF2e starts them.
function requestedGrip(app, target) {
  const control = target?.closest?.('button[data-action="auxiliary-action"], [data-action="toggle-invested"]');
  if (!control) return;
  const inventory = app.actor.inventory;
  if (control.dataset.action === "toggle-invested") {
    const row = control.closest("[data-item-id], [data-subitem-id]");
    const item = inventory.get(row?.dataset.itemId);
    const usage = item?.system?.usage;
    if (item?.traits?.has("invested") && !item.isInvested && !item.isEquipped && usage?.type === "held") {
      return { item, handsHeld: usage.hands, control, run: () => app.actor.toggleInvested(item.id) };
    }
  } else {
    const index = Number(control.dataset.auxiliaryActionIndex);
    if (!Number.isInteger(index) || index < 0) return;
    const action = app.getAttackActionFromDOM?.(control)?.auxiliaryActions?.[index];
    if (action?.carryType !== "held" || action.weapon?.rule || action.weapon?.parentItem) return;
    const item = inventory.get(action.weapon?.id);
    if (item) return { item, handsHeld: action.hands, control, action, run: () => action.execute() };
  }
}

// A per-item preUpdate hook cannot see sibling updates and could reject only
// part of a legal swap. Guard PF2e's public batch methods on the initiating client.
function wrapBatch(game, method, guard) {
  const cls = globalThis.CONFIG?.Item?.documentClass;
  const original = cls?.[method];
  let active = true;
  if (typeof original !== "function") throw Error("Missing PF2e item batch method");
  if (game.modules.get("lib-wrapper")?.active) {
    const library = globalThis.libWrapper;
    const path = "CONFIG.Item.documentClass." + method;
    if (typeof library?.unregister !== "function") throw Error("Unsupported libWrapper");
    const id = library.register(MODULE_ID, path,
      (wrapped, ...args) => active ? guard(wrapped, ...args) : wrapped(...args), "MIXED");
    return () => {
      active = false;
      library.unregister(MODULE_ID, Number.isInteger(id) ? id : path, false);
    };
  }

  // Without libWrapper, shadow only PF2e's own class. Keep inherited methods
  // inherited on teardown, and never undo a later module's replacement.
  const descriptor = Object.getOwnPropertyDescriptor(cls, method);
  function guarded(...args) {
    return active ? guard(original.bind(this), ...args) : original.apply(this, args);
  }
  Object.defineProperty(cls, method, { configurable: true, writable: true, value: guarded });
  return () => {
    active = false;
    if (cls[method] !== guarded) return;
    if (descriptor) Object.defineProperty(cls, method, descriptor);
    else delete cls[method];
  };
}

export function createHandManagement({ hooks, getGame, prompt = promptForHands }) {
  const sheets = new Map(), removers = [];
  const dialogs = new Map();
  const pending = new WeakMap();
  let running = false, generation = 0;
  const eligible = actor => running && removers.length > 0 && actor?.type === "character" && actor.isOwner === true &&
    actor.inventory?.get && actor.inventory?.values && getGame().modules.get(MODULE_ID)?.active !== false;
  const warn = key => globalThis.ui?.notifications?.warn?.(key, { localize: true });
  const used = actor => occupied(actor) + (pending.get(actor)?.hands ?? 0);

  const excessHands = (actor, extra) => extra > 0 ? Math.max(0, used(actor) + extra - handLimit(actor)) : 0;
  const canPrompt = () => prompt !== promptForHands || typeof globalThis.foundry?.applications?.api?.DialogV2 === "function" ||
    !!globalThis.ui?.chat?.element;
  function warnFull(excess) {
    if (excess === 1) warn("PATCHWORK.Hands.FreeOne");
    else globalThis.ui?.notifications?.warn?.(getGame().i18n.format("PATCHWORK.Hands.FreeSeveral", { count: excess }));
  }

  async function choose(actor, item, handsHeld, app, apply) {
    if (dialogs.has(actor) || pending.has(actor)) { warn("PATCHWORK.Hands.Pending"); return []; }
    const game = getGame(), userId = game.user.id;
    const controller = new AbortController();
    const { signal } = controller;
    dialogs.set(actor, { controller, app });
    try {
      const plan = handPlan(game, actor, item, handsHeld);
      const before = JSON.stringify(plan);
      let answer;
      try {
        const display = game.settings.get(MODULE_ID, "handManagementDisplay");
        answer = await prompt({ game, hooks, ...plan, display, character: actor.name, signal });
      } catch {
        if (!signal.aborted) warn("PATCHWORK.Hands.Unavailable");
        return [];
      }
      if (!answer || signal.aborted) return [];
      if (!eligible(actor) || pending.has(actor) || getGame().user.id !== userId ||
          actor.inventory.get(item.id) !== item || game.settings.get(MODULE_ID, SETTING) !== true ||
          (app && (app.actor !== actor || app.isEditable === false))) {
        warn("PATCHWORK.Hands.Stale");
        return [];
      }
      const current = handPlan(game, actor, item, handsHeld);
      const releases = selectedReleases(current, answer);
      if (!releases || JSON.stringify(current) !== before) {
        warn("PATCHWORK.Hands.Stale");
        return [];
      }
      return await apply(releases);
    } finally {
      if (dialogs.get(actor)?.controller === controller) dialogs.delete(actor);
    }
  }

  // A second local draw can arrive before the first document update resolves.
  // Never rely on a pending release succeeding or let two swaps both claim it.
  async function reserve(actor, extra, releases, apply) {
    const state = pending.get(actor) ?? { hands: 0, releases: new Set() };
    pending.set(actor, state);
    state.hands += extra;
    for (const id of releases) state.releases.add(id);
    try { return await apply(); }
    finally {
      state.hands -= extra;
      for (const id of releases) state.releases.delete(id);
      if (!state.hands && !state.releases.size) pending.delete(actor);
    }
  }

  function update(wrapped, updates, operation, ...rest) {
    const actor = operation?.parent;
    const apply = () => wrapped(updates, operation, ...rest);
    if (!eligible(actor) || operation.dryRun || !Array.isArray(updates)) return apply();
    const { delta, increasing, releases, changes } = gripChanges(actor, updates);
    if (!increasing) return apply();
    const [item, next] = changes.entries().next().value;
    const single = updates.length === 1 && next.carryType === "held" && [1, 2].includes(next.handsHeld);
    const exchange = selected => {
      const requested = gripChanges(actor, updates).changes.get(item);
      if (operation.parent !== actor || updates.length !== 1 || requested?.carryType !== "held" ||
          requested.handsHeld !== next.handsHeld) {
        warn("PATCHWORK.Hands.Stale");
        return Promise.resolve([]);
      }
      // Submit the requested change first, together with all the releases.
      // Return just the requested document to the original caller.
      const batch = [...updates, ...selected];
      const projected = gripChanges(actor, batch);
      const destinations = new Map(selected.map(update => [update._id, update.system.containerId]));
      return reserve(actor, Math.max(0, projected.delta), projected.releases, async () => {
        const result = await wrapped(batch, operation, ...rest);
        const docs = new Map(Array.isArray(result) ? result.map(doc => [doc.id ?? doc._id, doc]) : []);
        for (const [entry, state] of projected.changes) {
          const doc = docs.get(entry.id);
          const stow = destinations.get(entry.id);
          if (!doc || doc.system?.equipped?.carryType !== state.carryType || grip(doc) !== grip(entry, state) ||
              (stow && doc.system.containerId !== stow)) {
            warn("PATCHWORK.Hands.Failed");
            return [];
          }
        }
        return [docs.get(item.id)];
      });
    };
    // A native auxiliary action waits for its carry update before posting chat.
    // Only that exact call may consume this choice. A failed update must also
    // stop the native action before it posts or invests.
    const session = dialogs.get(actor);
    const request = session?.request;
    if (single && request?.item === item && request.handsHeld === next.handsHeld) {
      const { selected } = session;
      session.request = undefined;
      // Another wrapper deferred the update. We can no longer distinguish
      // that call from a second draw, so stop before chat or investment.
      if (!selected) {
        warn("PATCHWORK.Hands.Failed");
        return Promise.reject(cancelled);
      }
      return exchange(selected).then(result => {
        if (!result.length) throw cancelled;
        return result;
      });
    }
    if (session) {
      warn("PATCHWORK.Hands.Pending");
      return Promise.resolve([]);
    }
    if (releases.some(id => pending.get(actor)?.releases.has(id))) {
      warn("PATCHWORK.Hands.Pending");
      return Promise.resolve([]);
    }
    const excess = excessHands(actor, delta);
    if (excess) {
      if (single && canPrompt()) return choose(actor, item, next.handsHeld, null, exchange);
      warnFull(excess);
      return Promise.resolve([]);
    }
    return reserve(actor, Math.max(0, delta), releases, apply);
  }

  async function create(wrapped, sources, operation, ...rest) {
    const actor = operation?.parent;
    if (!eligible(actor) || operation.dryRun || !Array.isArray(sources) || !sources.some(item => grip(item))) {
      return wrapped(sources, operation, ...rest);
    }
    // Crafting can have spent a resource already. Keep every new item, changing
    // only the incoming grips that do not fit, in the requested order.
    const current = used(actor), started = generation, overflow = [];
    let extra = 0;
    const data = sources.map((item, index) => {
      const hands = grip(item);
      if (!hands || current + extra + hands <= handLimit(actor)) {
        extra += hands;
        return item;
      }
      const source = item.toObject?.() ?? item;
      const equipped = { ...source.system.equipped, carryType: "worn", handsHeld: 0 };
      const worn = { ...source, system: { ...source.system, equipped } };
      // PF2e replaces entries in the input array during migration, then assigns
      // the new document ID to the original source object.
      overflow.push({ worn, index });
      return worn;
    });
    const apply = () => wrapped(data, operation, ...rest);
    const result = await (extra ? reserve(actor, extra, [], apply) : apply());
    if (started === generation && eligible(actor) && overflow.length && Array.isArray(result)) {
      const stored = overflow.some(({ worn, index }) => {
        const created = worn._id ? result.find(item => (item.id ?? item._id) === worn._id)
          : result.length === sources.length ? result[index] : null;
        return created?.system?.equipped?.carryType === "worn";
      });
      if (stored) warn("PATCHWORK.Hands.CreatedWorn");
    }
    return result;
  }

  const cancelled = Symbol("cancelled equipment change");
  function resume(app, request, selected) {
    const { control, item, handsHeld, action } = request;
    const current = requestedGrip(app, control);
    if (!control.isConnected || current?.item !== item || current.handsHeld !== handsHeld || current.action !== action) {
      warn("PATCHWORK.Hands.Stale");
      return;
    }
    // Both PF2e sheet methods synchronously start the held-item update. Scope
    // the exception to that call stack, never to a later event or another user.
    const session = dialogs.get(app.actor);
    session.request = request;
    session.selected = selected;
    try { return current.run(); }
    finally { session.selected = undefined; }
  }
  function close(app) {
    for (const entry of dialogs.values()) if (entry.app === app) entry.controller.abort();
    sheets.get(app)?.();
    sheets.delete(app);
  }
  function render(app, html) {
    close(app);
    const root = html?.addEventListener ? html : html?.[0];
    if (!root?.addEventListener || app.isEditable === false || !eligible(app.actor)) return;
    function click(event) {
      if (!eligible(app.actor) || app.isEditable === false) return;
      const request = requestedGrip(app, event.target);
      if (!request) return;
      const { item, handsHeld } = request;
      const extra = grip(item, { carryType: "held", handsHeld }) - grip(item);
      if (extra <= 0) return;
      const excess = excessHands(app.actor, extra);
      if (excess || dialogs.has(app.actor)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!canPrompt()) { warnFull(excess); return; }
        void choose(app.actor, item, handsHeld, app, selected => resume(app, request, selected))
          .catch(error => { if (error !== cancelled) warn("PATCHWORK.Hands.Failed"); });
      }
    }
    root.addEventListener("click", click, true);
    sheets.set(app, () => root.removeEventListener("click", click, true));
  }

  function detach() {
    generation++;
    for (const entry of dialogs.values()) entry.controller.abort();
    dialogs.clear();
    for (const app of sheets.keys()) close(app);
    for (const remove of removers.splice(0).reverse()) {
      try { remove(); } catch { warn("PATCHWORK.Hands.Unavailable"); }
    }
  }
  function sync() {
    if (!running) return;
    const game = getGame();
    if (game.settings.get(MODULE_ID, SETTING) !== true) { detach(); return; }
    if (removers.length) return;
    try {
      removers.push(wrapBatch(game, "updateDocuments", update));
      removers.push(wrapBatch(game, "createDocuments", create));
      const abort = actor => dialogs.get(actor)?.controller.abort();
      for (const [name, fn] of [["renderActorSheetPF2e", render], ["closeActorSheetPF2e", close],
        ["deleteActor", abort], ["deleteToken", token => abort(token.actor)]]) {
        const id = hooks.on(name, fn);
        removers.push(() => hooks.off(name, id));
      }
      for (const app of Object.values(globalThis.ui?.windows ?? {})) {
        if (app.rendered && app.getAttackActionFromDOM) render(app, app.element);
      }
    } catch { detach(); warn("PATCHWORK.Hands.Unavailable"); }
  }
  return {
    start() { running = true; sync(); },
    sync,
    stop() { running = false; detach(); }
  };
}
