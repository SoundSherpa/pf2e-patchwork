// Keep choices local to the initiating client. No ChatMessage, whisper,
// serialized item data, or controls inside the editor form or message log.
function visible(element) {
  const view = element?.ownerDocument.defaultView;
  if (!view || view.closed || !element.isConnected || element.closest("[inert], [hidden], [aria-hidden=true]") ||
      element.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) === false) return false;
  const box = element.getBoundingClientRect();
  return box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < view.innerHeight &&
    box.right > 0 && box.left < view.innerWidth;
}

function chatForm() {
  const { chat, sidebar } = globalThis.ui ?? {};
  if (!chat) return;
  for (const log of [chat.popout, chat]) {
    if (!log || (log === chat && (sidebar?.expanded === false || chat.active === false))) continue;
    const forms = log.element?.querySelectorAll?.("form.chat-form") ?? [];
    for (const form of forms) {
      if (!form.closest(".chat-log, .chat-message, [data-message-id], #chat-notifications") &&
          form.querySelector("#chat-message") && visible(form)) return form;
    }
  }
}

// Undefined means the input is unavailable. Reuse the same live panel in
// the dialog in that case. An explicit cancellation returns null instead.
export async function showHandCard({ hooks, panel, buttons, bindApply, title, character, visibility, answer, cancel }) {
  let form = chatForm();
  if (!form) return;
  const doc = form.ownerDocument;
  const card = doc.createElement("aside");
  card.dataset.patchwork = "hand-card";
  card.setAttribute("aria-label", title);
  const heading = doc.createElement("div"), name = doc.createElement("b"), privacy = doc.createElement("small");
  name.textContent = character || title;
  privacy.textContent = visibility;
  heading.append(name, privacy);
  const actions = doc.createElement("div");
  card.append(heading, panel, actions);

  const events = new AbortController();
  const { signal } = events;
  for (const spec of buttons) {
    const button = doc.createElement("button");
    button.type = "button";
    button.dataset.handAction = spec.action;
    button.textContent = spec.label;
    button.addEventListener("click", spec.callback, { signal });
    if (spec.action === "apply") bindApply(button);
    actions.append(button);
  }
  card.addEventListener("keydown", event => {
    if (event.key === "Escape") { event.preventDefault(); cancel(); }
    event.stopPropagation();
  }, { signal });
  for (const type of ["click", "input", "change"]) {
    card.addEventListener(type, event => event.stopPropagation(), { signal });
  }

  const fallback = Promise.withResolvers();
  const onHide = () => fallback.resolve();
  const listeners = [];
  let observer, view;
  function place() {
    if (signal.aborted) return;
    const next = chatForm();
    const existing = next?.parentElement.querySelector(':scope > [data-patchwork="hand-card"]');
    if (!next || (existing && existing !== card)) return fallback.resolve();
    if (next.previousElementSibling !== card) next.before(card);
    if (!visible(card)) return fallback.resolve();
    if (form === next && view === next.ownerDocument.defaultView) return;
    form = next;
    observer?.disconnect();
    view?.removeEventListener("pagehide", onHide);
    view = form.ownerDocument.defaultView;
    view.addEventListener("pagehide", onHide, { once: true });
    observer = new view.ResizeObserver(place);
    observer.observe(card);
    observer.observe(form);
  }
  // Foundry can replace or adopt the input when the sidebar or popout changes.
  // Reattach this card only. Never scan messages or replace native controls.
  let queued = false;
  const sync = () => {
    if (queued || signal.aborted) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      place();
    });
  };
  try {
    place();
    for (const event of ["renderChatInput", "renderChatLog", "closeChatLog", "collapseSidebar"]) {
      if (hooks) listeners.push([event, hooks.on(event, sync)]);
    }
    return await Promise.race([answer, fallback.promise]);
  } finally {
    events.abort();
    observer?.disconnect();
    view?.removeEventListener("pagehide", onHide);
    for (const [event, id] of listeners) hooks.off(event, id);
    card.remove();
  }
}
