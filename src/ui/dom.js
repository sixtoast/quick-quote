/** Small DOM helpers. A document is injected so rendering stays testable. */
export function createElement(document, tag, text = null, className = "") {
  const node = document.createElement(tag);
  if (text !== null && text !== undefined) node.textContent = String(text);
  if (className) node.className = className;
  return node;
}

export function replaceChildren(node, ...children) {
  node.replaceChildren(...children);
  return node;
}

export function setHidden(node, hidden) {
  node.hidden = Boolean(hidden);
  return node;
}

export function setText(node, value) {
  node.textContent = value == null ? "" : String(value);
  return node;
}
