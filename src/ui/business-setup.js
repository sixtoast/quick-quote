import { createElement } from "./dom.js";

/** Render business-type choices without embedding state or persistence logic. */
export function renderBusinessTypes({
  document,
  container,
  types,
  selectedType,
  presentation = {},
  onSelect = () => {}
}) {
  container.replaceChildren();

  types.forEach(type => {
    const button = createElement(document, "button", null);
    const colour = presentation[type]?.accent || "#64706A";
    button.style.setProperty("--c", colour);
    button.setAttribute("aria-pressed", String(type === selectedType));

    const icon = createElement(document, "i");
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = presentation[type]?.icon || type.slice(0, 1);
    button.append(icon, document.createTextNode(type));
    button.addEventListener("click", () => onSelect(type));
    container.append(button);
  });

  return container;
}

/** Render editable catalogue rows. The caller owns validation and persistence. */
export function renderBusinessEditor({
  document,
  container,
  items,
  onChange = () => {},
  onRemove = () => {}
}) {
  container.replaceChildren();

  items.forEach((item, index) => {
    const card = createElement(document, "div", null, "card");
    const fields = [
      ["Item name", "n", "text"],
      ["Selling price (R)", "p", "number"],
      ["Your cost (R)", "c", "number"]
    ];

    fields.forEach(([labelText, key, type]) => {
      const label = createElement(document, "label", labelText);
      const input = createElement(document, "input");
      input.type = type;
      input.autocomplete = "off";
      input.value = String(item[key] ?? "");
      if (type === "number") {
        input.min = "0";
        input.inputMode = "decimal";
      }
      input.addEventListener("input", () => onChange(index, key, input.value, type));
      label.append(input);
      card.append(label);
    });

    const remove = createElement(document, "button", "Remove item", "alt");
    remove.type = "button";
    remove.addEventListener("click", () => onRemove(index));
    card.append(remove);
    container.append(card);
  });

  return container;
}
