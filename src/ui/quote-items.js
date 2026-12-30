import { createElement } from "./dom.js";

/**
 * Render the selectable catalogue into a supplied container.
 * The caller owns state and pricing; this view only displays and emits quantities.
 */
export function renderQuoteItems({
  document,
  container,
  items,
  quantities = [],
  formatPrice = value => String(value),
  onQuantityChange = () => {},
  onStep = () => {}
}) {
  container.replaceChildren();

  items.forEach((item, index) => {
    const quantity = Math.max(0, Math.floor(Number(quantities[index]) || 0));
    const row = createElement(document, "div", null, "card row" + (quantity ? " on" : ""));
    const info = createElement(document, "div", null, "grow");
    const name = createElement(document, "b", item.n);
    const lineBreak = createElement(document, "br");
    const price = createElement(document, "small", formatPrice(item.p) + " each");
    info.append(name, lineBreak, price);

    const controls = createElement(document, "div", null, "row qty");
    const minus = createElement(document, "button", "−", "alt");
    const input = createElement(document, "input");
    const plus = createElement(document, "button", "+");

    input.type = "number";
    input.autocomplete = "off";
    input.min = "0";
    input.inputMode = "numeric";
    input.value = String(quantity);
    input.style.width = "64px";
    input.setAttribute("aria-label", "Quantity of " + item.n);
    minus.setAttribute("aria-label", "One less");
    plus.setAttribute("aria-label", "One more");

    const update = value => {
      const next = Math.max(0, Math.floor(Number(value) || 0));
      input.value = String(next);
      row.classList.toggle("on", next > 0);
      onQuantityChange(index, next);
    };

    input.addEventListener("input", () => update(input.value));
    minus.addEventListener("click", () => {
      const next = Math.max(0, Number(input.value) - 1);
      update(next);
      onStep(input, -1, next);
    });
    plus.addEventListener("click", () => {
      const next = Number(input.value) + 1;
      update(next);
      onStep(input, 1, next);
    });

    controls.append(minus, input, plus);
    row.append(info, controls);
    container.append(row);
  });
}
