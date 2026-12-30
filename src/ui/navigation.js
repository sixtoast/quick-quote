import { setHidden } from "./dom.js";

export const APP_SCREENS = Object.freeze(["list", "setup", "build", "send", "customers", "quotes", "payments", "expenses", "reports", "settings"]);

export function createNavigationController({
  document,
  screenIds = APP_SCREENS,
  navSelector = "nav.app-nav button",
  onEnter = () => {},
  scrollToTop = () => {}
}) {
  if (!document?.getElementById) throw new TypeError("A document is required");

  const buttons = [...document.querySelectorAll(navSelector)];

  function show(screen) {
    if (!screenIds.includes(screen)) {
      throw new RangeError("Unknown application screen: " + screen);
    }

    for (const id of screenIds) {
      const element = document.getElementById(id);
      if (element) setHidden(element, id !== screen);
    }

    for (const button of buttons) {
      const activeScreen = screen === "send" ? "build" : screen;
      button.setAttribute("aria-current", String(button.dataset.go === activeScreen));
    }

    onEnter(screen);
    scrollToTop();
  }

  function bind() {
    for (const button of buttons) {
      button.addEventListener("click", () => show(button.dataset.go));
    }
    return show;
  }

  return { show, bind };
}
