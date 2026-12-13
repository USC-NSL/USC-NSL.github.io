---
---
import { startCover } from "./banner.js?v={{ site.time | date: '%s' }}"

const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const abstractDialog = document.querySelector('.abstract-dialog')
const mast = document.querySelector('.mast')
const menu = [...document.querySelectorAll('.mast nav a')]
const pages = new Map()
const pending = new Map()
let path = location.pathname
let request = 0
let transition
let subnav
let lead
let peopleLinks = []

function markPeopleSection(resized = false) {
  if (!peopleLinks.length) return
  const top = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) + 1
  const active = peopleLinks.findLast((link) =>
    document.getElementById(link.hash.slice(1)).getBoundingClientRect().top <= top,
  ) || peopleLinks[0]
  if (!resized && active.hasAttribute('aria-current')) return
  for (const link of peopleLinks) link.removeAttribute('aria-current')
  active.setAttribute('aria-current', 'location')
  subnav.style.setProperty('--line-x', active.offsetLeft + 'px')
  subnav.style.setProperty('--line-top', active.offsetTop + active.offsetHeight - 9 + 'px')
  subnav.style.setProperty('--line-width', active.offsetWidth + 'px')
}

// Measure the actual rows, including wrapped menus and larger text settings.
function sizeNavigation() {
  const root = document.documentElement
  root.style.setProperty('--mast-height', mast.getBoundingClientRect().height + 'px')
  root.style.setProperty('--sub-height', (subnav?.getBoundingClientRect().height || 0) + 'px')
  if (lead) lead.style.setProperty('--lead-height', lead.getBoundingClientRect().height + 'px')
  markPeopleSection(true)
}

const barObserver = new ResizeObserver(sizeNavigation)
window.addEventListener('scroll', () => markPeopleSection(), { passive: true })

// Keep the rendered nodes so history restores open abstracts and banner playback.
function remember(pathname, doc) {
  const active = doc.querySelector('.mast nav [aria-current]')
  const page = {
    main: doc.querySelector('main#main'),
    title: doc.title,
    description: doc.querySelector('meta[name="description"]').content,
    canonical: doc.querySelector('link[rel="canonical"]').href,
    section: active?.getAttribute('href'),
    current: active?.getAttribute('aria-current'),
  }
  if (!page.main || !doc.querySelector('.mast')) throw new Error('Different page layout')
  // Scholar emits adjacent headings and lists. Bound each sticky year to its own list.
  const years = page.main.querySelector('.publication-nav select')
  for (const heading of page.main.querySelectorAll('.publications h2.bibliography')) {
    const group = doc.createElement('section')
    const year = heading.textContent.trim()
    group.id = 'year-' + year
    years.add(new Option(year, group.id))
    heading.before(group)
    group.append(heading, heading.nextElementSibling)
  }
  if (years && years.options.length > 1) {
    years.parentElement.hidden = false
    years.addEventListener('change', () => {
      location.hash = years.value
      years.selectedIndex = 0
    })
  }
  pages.set(pathname, page)
  return page
}

function activate(page, menuScroll = 0) {
  barObserver.disconnect()
  subnav = page.main.querySelector('.directory, .people-links, .news-year > h2, .publications h2.bibliography')
  lead = page.main.querySelector('.program .lead')
  peopleLinks = [...page.main.querySelectorAll('.people-links a')]
  sizeNavigation()
  barObserver.observe(mast)
  if (subnav) barObserver.observe(subnav)
  if (lead) barObserver.observe(lead)
  // On narrow screens reveal the current link without moving the page vertically.
  const tabs = page.main.querySelector('.directory div')
  if (tabs && tabs.scrollWidth > tabs.clientWidth) {
    const current = tabs.querySelector('[aria-current]')
    const inset = tabs.firstElementChild.offsetLeft
    const left = current.offsetLeft - inset
    const right = current.offsetLeft + current.offsetWidth + inset
    tabs.scrollLeft = Math.max(right - tabs.clientWidth, Math.min(left, menuScroll))
  }
  const cover = page.main.querySelector('.cover')
  if (cover) {
    page.banner ??= startCover(cover)
    page.banner(true)
  }
}

activate(remember(path, document))

async function load(pathname) {
  if (pages.has(pathname)) return pages.get(pathname)
  if (!pending.has(pathname)) {
    const task = fetch(pathname).then(async (response) => {
      if (
        !response.ok ||
        response.redirected ||
        !response.headers.get('content-type')?.includes('text/html')
      ) {
        throw new Error('Use normal navigation')
      }
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html')
      return remember(pathname, doc)
    })
    pending.set(
      pathname,
      task.finally(() => pending.delete(pathname)),
    )
  }
  return pending.get(pathname)
}

function render(url, page) {
  if (abstractDialog.open) abstractDialog.close()
  const previous = pages.get(path)
  const menuScroll = previous.main.querySelector('.directory div')?.scrollLeft
  previous.banner?.(false)
  previous.main.replaceWith(page.main)
  path = url.pathname
  document.title = page.title
  document.querySelector('meta[name="description"]').content = page.description
  document.querySelector('link[rel="canonical"]').href = page.canonical
  for (const link of menu) {
    if (link.getAttribute('href') === page.section) link.setAttribute('aria-current', page.current)
    else link.removeAttribute('aria-current')
  }
  activate(page, menuScroll)
  page.main.focus({ preventScroll: true })
  window.ga?.('send', 'pageview', path)
}

function destination(event) {
  const link = event.target.closest('a[href]')
  if (!link || link.target || link.hasAttribute('download') || link.relList.contains('external'))
    return
  const url = new URL(link.href)
  if (url.origin !== location.origin || url.search || !/\/$|\.html$/.test(url.pathname)) return
  return url
}

// Match the selected index entry to its detail page, including on the return trip.
function researchLink(link, next) {
  const current = pages.get(path)
  if (link.matches('.index .row, .cover .category')) {
    const lead = next.main.querySelector('.program .lead')
    if (lead) {
      current.indexScroll = scrollY
      // The banner caption links to the same area but has no summary of its own.
      const row = [...current.main.querySelectorAll('.index .row')].find(
        (item) => item.href === link.href,
      )
      const rect = row?.querySelector('.area-summary').getBoundingClientRect()
      const visible = rect && rect.top < innerHeight && rect.bottom > 0
      return { origin: visible ? row : link, target: lead }
    }
  }
  if (link.matches('.back-research')) {
    const row = [...next.main.querySelectorAll('.index .row')].find(
      (item) => item.getAttribute('href') === path,
    )
    if (row)
      return { origin: current.main.querySelector('.program .lead'), target: row, returning: true }
  }
}

function profileLink(link, next) {
  const returning = link.matches('.profile .back-link')
  if (!returning && !link.matches('.people :is(.faculty, .students, .listing) a')) return
  const current = pages.get(path)
  const profile = (returning ? current : next).main.querySelector('.profile .lead')
  const card = returning
    ? [...next.main.querySelectorAll('.people a')].find((item) => item.getAttribute('href') === path)
    : link
  if (!profile || !card) return
  if (!returning) current.indexScroll = scrollY
  return {
    origin: returning ? profile : card,
    target: returning ? card : profile,
    returning,
    portrait: !!card.querySelector('.portrait'),
  }
}

async function switchArea(tabs, link, page, swap, id) {
  // Animate only the changing article and underline. Never layer two sets of text.
  const current = tabs.querySelector('[aria-current]')
  const offset = link.offsetLeft < current.offsetLeft ? -12 : 12
  const article = pages.get(path).main.querySelector('.program')
  const style = getComputedStyle(article)
  await article.animate(
    { opacity: [style.opacity, 0], transform: [style.transform, `translateX(${-offset / 2}px)`] },
    { duration: 80, easing: 'ease-in' },
  ).finished
  if (id !== request) return
  const before = current.querySelector('.marker').getBoundingClientRect()
  const selectedLeft = link.getBoundingClientRect().left
  swap()
  const nextTabs = page.main.querySelector('.directory div')
  const marker = nextTabs.querySelector('[aria-current] .marker')
  const after = marker.getBoundingClientRect()
  const easing = 'cubic-bezier(0.22, 0.75, 0.2, 1)'
  const timing = { duration: 240, easing }
  // A partially visible link may need to slide into view on a phone.
  const shift = selectedLeft - after.left
  if (shift) {
    for (const item of nextTabs.children)
      item.animate({ transform: [`translateX(${shift}px)`, 'none'] }, timing)
  }
  const x = before.left - selectedLeft
  const scale = before.width / after.width
  marker.animate(
    { transform: [`translateX(${x}px) scaleX(${scale})`, 'none'] },
    timing,
  )
  page.main.querySelector('.program').animate(
    { opacity: [0, 1], transform: [`translateX(${offset}px)`, 'none'] },
    { duration: 200, easing },
  )
}

// Keep short abstracts inline, even on a phone. Measure with the paper's own type
// and column width so wrapping, text zoom and the visible viewport are respected.
document.addEventListener('click', (event) => {
  const summary = event.target.closest('.paper details:not([open]) > summary')
  if (!summary || event.defaultPrevented || !abstractDialog.showModal) return
  if (!matchMedia('(max-width: 47.5rem), (max-height: 32rem)').matches) return
  const abstract = summary.parentElement.querySelector('.abstract')
  if (!abstract) return

  const paper = summary.closest('.paper')
  const copy = abstract.cloneNode(true)
  summary.closest('.links').append(copy)
  const textHeight = copy.offsetHeight + parseFloat(getComputedStyle(copy).marginTop)
  copy.remove()
  const spaceBelow = (window.visualViewport?.height ?? innerHeight) - paper.getBoundingClientRect().bottom
  if (textHeight <= spaceBelow) return

  event.preventDefault()
  copy.querySelector('[aria-hidden]').remove()
  abstractDialog.querySelector('h2').textContent = paper.querySelector('h3').textContent.trim()
  abstractDialog.querySelector('p').replaceChildren(...copy.childNodes)
  summary.focus({ preventScroll: true })
  abstractDialog.showModal()
  abstractDialog.querySelector('div').scrollTop = 0
})

// Also support backdrop dismissal in browsers without the closedby attribute.
abstractDialog.addEventListener('click', (event) => {
  if (event.target === abstractDialog) abstractDialog.close()
})

// Begin fetching on press, including touch, without preloading the whole archive.
document.addEventListener('pointerdown', (event) => {
  const url = destination(event)
  if (url && url.pathname !== path && event.button === 0) load(url.pathname).catch(() => {})
})

document.addEventListener('click', async (event) => {
  if (
    event.defaultPrevented ||
    event.button ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return
  const url = destination(event)
  if (!url) return
  const link = event.target.closest('a')
  const tabs = link.closest('.directory div')
  const id = ++request
  transition?.skipTransition()
  if (url.pathname === path) {
    if (link.matches('.people-links a, .people .back-link')) {
      const target = document.getElementById(url.hash.slice(1))
      if (!target) return
      event.preventDefault()
      if (location.hash !== url.hash) history.pushState(null, '', url)
      const behavior = reduce.matches ? 'instant' : 'smooth'
      if (url.hash === '#people') window.scrollTo({ top: 0, behavior })
      else target.scrollIntoView({ behavior, block: 'start' })
      if (event.detail === 0) {
        target.tabIndex = -1
        target.focus({ preventScroll: true })
      }
      return
    }
    if (url.hash || location.search) return
    event.preventDefault()
    if (location.hash) history.pushState(null, '', url)
    if (!tabs) window.scrollTo(0, 0)
    return
  }

  event.preventDefault()
  try {
    const page = await load(url.pathname)
    if (id !== request) return
    const shared = researchLink(link, page) || profileLink(link, page)
    const swap = () => {
      if (id !== request) return
      history.pushState(null, '', url)
      render(url, page)
      const anchor = document.getElementById(decodeURIComponent(url.hash.slice(1)))
      if (tabs) {
        window.scrollTo(0, 0)
        if (event.detail === 0)
          page.main.querySelector('.directory [aria-current]').focus({ preventScroll: true })
      } else if (shared?.returning) {
        window.scrollTo(0, page.indexScroll ?? 0)
        shared.target.scrollIntoView({ block: 'nearest' })
        if (event.detail === 0) shared.target.focus({ preventScroll: true })
      } else if (anchor) anchor.scrollIntoView()
      else window.scrollTo(0, 0)
    }
    if (tabs && !reduce.matches) {
      await switchArea(tabs, link, page, swap, id)
    } else if (!reduce.matches && document.startViewTransition && (!url.hash || shared)) {
      const parts = shared ? [shared.origin, shared.target] : []
      for (const part of parts) {
        part.classList.add('connecting')
        if (shared.portrait) part.classList.add('with-portrait')
      }
      transition = document.startViewTransition(swap)
      // A second click or Back can skip the animation before the snapshots are ready.
      transition.ready.catch(() => {})
      const move = transition
      try {
        await move.finished
      } finally {
        for (const part of parts) part.classList.remove('connecting', 'with-portrait')
      }
    } else {
      swap()
      if (!reduce.matches) page.main.animate({ opacity: [0.55, 1] }, 150)
    }
  } catch {
    if (id === request) location.assign(url)
  }
})

// Swap synchronously so the browser can restore scroll after popstate.
window.addEventListener('popstate', () => {
  request++
  transition?.skipTransition()
  if (location.pathname === path) return
  const page = pages.get(location.pathname)
  if (!page) return location.reload()
  render(new URL(location.href), page)
})
