/**
 * On narrow screens the site nav is one row that can scroll sideways
 * (global.css). Keep the current page's link in view, and fade the right edge
 * only while more links are hidden there.
 */
const list = document.querySelector<HTMLUListElement>('.site-nav ul');

if (list) {
  const current = list.querySelector<HTMLElement>('a[aria-current]');
  if (current && current.offsetLeft + current.offsetWidth > list.clientWidth) {
    list.scrollLeft = current.offsetLeft;
  }

  const update = (): void => {
    const hidden = list.scrollWidth - list.clientWidth - list.scrollLeft;
    list.classList.toggle('has-more', hidden > 1);
  };
  update();
  list.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
}
