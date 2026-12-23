/** to the top of the page, taking the keyboard's place on it along */
export function toTop(behavior: ScrollBehavior) {
  window.scrollTo({ top: 0, behavior });
  const { body } = document;
  body.tabIndex = -1;
  body.focus({ preventScroll: true });
  body.removeAttribute("tabindex");
}
