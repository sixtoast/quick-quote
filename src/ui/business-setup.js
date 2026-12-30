import { createElement } from "./dom.js";

const SVG_NS = "http://www.w3.org/2000/svg";

const ICONS = {
  caterer: [
    ["path", { d: "M7 3v7M4 3v4a3 3 0 0 0 6 0V3M7 10v11" }],
    ["path", { d: "M17 3v18M17 3c-3 3-3 8 0 10" }]
  ],
  painter: [
    ["path", { d: "M4 4h16v8H4zM8 12v3a2 2 0 0 0 2 2h2v4" }],
    ["path", { d: "M7 4V2h10v2" }]
  ],
  cleaner: [
    ["path", { d: "M8 7h8l1 14H7L8 7zM10 7V4h4v3" }],
    ["path", { d: "M12 4V2h5M17 2h3M18 5l2-1" }]
  ],
  photographer: [
    ["path", { d: "M3 8h4l2-3h6l2 3h4v12H3z" }],
    ["circle", { cx: "12", cy: "14", r: "4" }]
  ],
  other: [
    ["rect", { x: "3", y: "7", width: "18", height: "13", rx: "2" }],
    ["path", { d: "M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" }]
  ]
};

/** Build a small, self-contained line icon without relying on an external icon font. */
function createBusinessIcon(document, name) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "20");
  svg.setAttribute("height", "20");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.classList.add("business-icon");

  (ICONS[name] || ICONS.other).forEach(([tag, attributes]) => {
    const shape = document.createElementNS(SVG_NS, tag);
    Object.entries(attributes).forEach(([key, value]) => shape.setAttribute(key, value));
    svg.append(shape);
  });

  return svg;
}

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

    const icon = createBusinessIcon(document, presentation[type]?.icon);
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
