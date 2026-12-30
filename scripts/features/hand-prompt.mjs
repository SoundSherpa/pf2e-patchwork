import { showHandCard } from "./hand-chat.mjs";

// Both surfaces use the same controls and return only indices. The caller
// rechecks the inventory and permissions before applying a choice.
export async function promptForHands({ game, hooks, display, character, target, required, limit, occupied, items, signal }) {
  if (signal?.aborted) return null;
  const loc = key => game.i18n.localize(`PATCHWORK.Hands.${key}`);
  const format = (key, data) => game.i18n.format(`PATCHWORK.Hands.${key}`, data);
  function node(tag, text) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    return el;
  }

  const panel = node("section");
  panel.dataset.patchwork = "hand-prompt";
  panel.append(node("strong", format(required === 1 ? "PromptOne" : "PromptMany", { target, required })),
    node("small", format("PromptUsed", { occupied, limit })));
  const rows = node("div");
  const controls = items.map(({ name, hands, options }, index) => {
    const label = node("label"), description = node("span"), select = node("select");
    description.append(node("b", name), node("small", loc(hands === 1 ? "PromptOneHeld" : "PromptTwoHeld")));
    select.dataset.handIndex = String(index);
    for (const [i, { label, free }] of options.entries()) {
      const el = node("option", free ? format("PromptOption", { label, free }) : label);
      el.value = String(i);
      select.append(el);
    }
    label.append(description, select);
    rows.append(label);
    return select;
  });
  if (!controls.length) rows.append(node("p", loc("PromptNone")));
  const status = node("div"), count = node("b");
  status.setAttribute("role", "status");
  status.setAttribute("aria-atomic", "true");
  status.append(node("span", loc("PromptSelected")), count);
  panel.append(rows, status, node("small", loc("PromptIgnoreHint")));

  const answer = Promise.withResolvers();
  let apply;
  function refresh() {
    const choices = controls.map(control => control.selectedIndex);
    const free = choices.reduce((sum, i, row) => sum + items[row].options[i]?.free, 0);
    count.textContent = `${free} / ${required}`;
    apply.disabled = !(free >= required);
    return apply.disabled ? null : choices;
  }
  function submit() {
    const choices = refresh();
    if (choices) answer.resolve({ choices });
  }
  const cancel = () => answer.resolve(null);
  const buttons = [
    { action: "apply", label: loc("PromptApply"), type: "button", disabled: true, callback: submit },
    { action: "ignore", label: loc("PromptIgnore"), type: "button", callback: () => answer.resolve({ ignore: true }) },
    { action: "cancel", label: loc("PromptCancel"), default: true, callback: cancel }
  ];
  const title = loc("PromptTitle");
  const bindApply = button => { apply = button; refresh(); };
  panel.addEventListener("change", refresh);
  panel.addEventListener("input", refresh);
  signal?.addEventListener("abort", cancel, { once: true });
  try {
    if (display === "chat") {
      const choice = await showHandCard({ hooks, panel, buttons, bindApply, title, character,
        visibility: loc("OnlyYou"), answer: answer.promise, cancel });
      if (signal?.aborted) return null;
      if (choice !== undefined) return choice;
    }
    const choice = await showDialog({ panel, buttons, bindApply, title, answer, cancel });
    return signal?.aborted ? null : choice;
  } finally {
    signal?.removeEventListener("abort", cancel);
    panel.removeEventListener("input", refresh);
    panel.removeEventListener("change", refresh);
  }
}

async function showDialog({ panel, buttons, bindApply, title, answer, cancel }) {
  const Dialog = globalThis.foundry?.applications?.api?.DialogV2;
  if (typeof Dialog !== "function") throw Error("Hand Management requires DialogV2");
  let closed = false;
  const onClose = () => { closed = true; cancel(); };

  // DialogV2 serializes the inner HTML of a plain outer div. Reuse the live
  // panel across renders to keep the selections and their labels together.
  const wrapper = document.createElement("div");
  wrapper.append(panel.cloneNode(true));
  const dialog = new Dialog({
    window: { title }, position: { width: 480 },
    classes: ["patchwork-hand-prompt"], content: wrapper, form: { closeOnSubmit: false }, buttons
  });
  function mount() {
    const slot = dialog.element.querySelector('[data-patchwork="hand-prompt"]');
    const apply = dialog.element.querySelector('button[data-action="apply"]');
    if (!slot || !apply) return answer.reject(Error("Hand Management dialog could not be mounted"));
    if (slot !== panel) slot.replaceWith(panel);
    bindApply(apply);
  }
  dialog.addEventListener("render", mount);
  dialog.addEventListener("close", onClose);
  try {
    const [choice] = await Promise.all([answer.promise, dialog.render({ force: true })]);
    return choice;
  } finally {
    dialog.removeEventListener("render", mount);
    dialog.removeEventListener("close", onClose);
    if (!closed) await dialog.close();
  }
}
