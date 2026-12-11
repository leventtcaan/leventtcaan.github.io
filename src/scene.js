import { clamp, createSequence, cut, dressStage, measureLabel, moveLabel } from './choreography.js';

const duration = {
  opening: 1.82,
  gallery: 6.45,
  contract: 2.1,
  pipeline: 2.7,
  bank: 1.83,
  archive: 1.48,
  contact: 1.06,
};

// Land on a readable frame, including when the browser loads a fragment directly.
const anchors = {
  main: ['opening', 0],
  top: ['opening', 0],
  about: ['opening', 0],
  work: ['gallery', .16, 'next-title'],
  nextcall: ['gallery', .16, 'next-title'],
  'project-one': ['gallery', .16, 'next-title'],
  'project-one-notes': ['contract', .85, 'architecture-title'],
  how: ['contract', .85, 'architecture-title'],
  nutriscan: ['pipeline', .2, 'nutri-title'],
  'project-two': ['pipeline', .2, 'nutri-title'],
  'project-two-notes': ['pipeline', .94, 'pipeline-title'],
  experience: ['bank', .76, 'experience-title'],
  garanti: ['bank', .76, 'bank-title'],
  contact: ['contact', .78, 'contact-title'],
};

export function startFilm() {
  const root = document.documentElement;
  const header = document.querySelector('.site-header');
  const footer = document.querySelector('.site-footer');
  const viewportProbe = document.querySelector('.viewport-measure');
  const toggle = header.querySelector('.motion-toggle');
  const progressBar = header.querySelector('.film-progress');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 45rem)');
  const stages = Array.from(document.querySelectorAll('[data-film]'), track => {
    const name = track.dataset.film;
    const stage = track.querySelector('.film-stage');
    dressStage(stage, name);
    return { name, track, stage, entry: -1, time: -1 };
  });
  const chapters = Array.from(document.querySelectorAll('[data-chapter]'), section => ({
    section,
    link: header.querySelector(`.site-nav a[href="#${section.id}"]`),
    top: 0,
  }));
  let activeChapter;
  let enabled;
  let narrow;
  let frame = 0;
  let dirty = true;
  let height = 0;
  let view = 0;
  let end = 1;
  let measureWidth = 0;
  let measureView = 0;
  let handlingFocus = false;

  function rebuildSequences() {
    narrow = compact.matches;
    for (const scene of stages) {
      scene.sequence?.context.revert();
      scene.sequence = createSequence(scene.stage, scene.name, narrow);
      scene.time = -1;
      scene.entry = -1;
    }
  }

  function measure() {
    height = header.getBoundingClientRect().height;
    view = viewportProbe.getBoundingClientRect().height;
    measureWidth = root.clientWidth;
    measureView = view;
    root.style.setProperty('--header', `${height}px`);
    root.style.setProperty('--footer', `${footer.getBoundingClientRect().height}px`);
    if (enabled) {
      if (narrow !== compact.matches || !stages[0].sequence) rebuildSequences();
      const windowFrame = Math.max(288, view - height);
      const transition = windowFrame * (narrow ? .52 : .56);
      const stageHeights = stages.map(scene => scene.stage.getBoundingClientRect().height);
      let overlap = 0;
      for (const [index, scene] of stages.entries()) {
        const stageHeight = stageHeights[index];
        const spill = Math.max(0, stageHeight - windowFrame);
        scene.length = Math.round(windowFrame * duration[scene.name]);
        scene.track.style.setProperty('--overlap', `${-overlap}px`);
        scene.track.style.setProperty('--pin-top', `${height - spill}px`);
        scene.track.style.setProperty('--travel', `${scene.length + (index < stages.length - 1 ? transition : 0)}px`);
        // The outgoing shot stays pinned under the incoming mask.
        overlap = Math.min(stageHeight, windowFrame) + transition;
        scene.spill = spill;
        // A tall shot first travels under the header so that its full copy can be read.
        scene.entryLength = spill > 1 ? Math.min(transition, windowFrame * .028) : transition;
      }
      const y = window.scrollY;
      for (const scene of stages) {
        scene.start = scene.track.getBoundingClientRect().top + y - height;
        if (scene.name === 'pipeline') {
          scene.route = measureLabel(scene.stage);
          scene.time = -1;
        }
      }
    }
    const y = window.scrollY;
    for (const chapter of chapters) {
      chapter.top = chapter.section.getBoundingClientRect().top + y;
    }
    end = Math.max(1, root.scrollHeight - window.innerHeight);
    dirty = false;
  }

  function draw() {
    frame = 0;
    if (dirty) measure();
    const y = window.scrollY;
    const cue = y + (enabled ? height + 8 : Math.max(height, view * .28));
    const chapter = y >= end - 2 ? chapters.at(-1) : chapters.findLast(item => item.top <= cue);
    if (chapter !== activeChapter) {
      activeChapter?.link?.removeAttribute('aria-current');
      chapter?.link?.setAttribute('aria-current', 'true');
      activeChapter = chapter;
    }

    if (!enabled) return;
    progressBar.style.transform = `scaleX(${clamp(y / end)})`;

    for (const scene of stages) {
      const offset = y - scene.start;
      const entrance = clamp(offset / scene.entryLength);
      const time = clamp(offset / (scene.length + scene.spill));
      if (scene.entry !== entrance) {
        cut(scene.stage, scene.name, entrance, narrow);
        scene.entry = entrance;
      }
      if (scene.time !== time) {
        scene.sequence.timeline.time(time, true);
        if (scene.route) moveLabel(scene.route, time);
        scene.time = time;
      }
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function invalidate() {
    dirty = true;
    schedule();
  }

  function flush() {
    if (frame) cancelAnimationFrame(frame);
    draw();
  }

  function currentScene() {
    const y = window.scrollY;
    if (enabled) return stages.findLast(scene => scene.start <= y + 1);
    return stages.findLast(scene => scene.track.getBoundingClientRect().top <= Math.max(height + 1, view * .33));
  }

  function goTo(scene, time, target) {
    if (dirty) measure();
    let offset = Math.max(scene.spill ?? 0, ((scene.length ?? 0) + (scene.spill ?? 0)) * time);
    if (enabled && target && scene.spill > 1) {
      let targetTop = 0;
      for (let node = target; node && node !== scene.stage; node = node.offsetParent) {
        targetTop += node.offsetTop;
      }
      if (targetTop < scene.spill + 8) {
        offset = Math.max(scene.entryLength + 1, targetTop - 8);
      }
    }
    const y = enabled ? scene.start + offset : scene.track.getBoundingClientRect().top + window.scrollY - height;
    window.scrollTo(0, Math.round(y));
    flush();
  }

  function updateMode(keepPlace) {
    const next = !preference.matches && root.dataset.motion !== 'reduced';
    toggle.setAttribute('aria-pressed', String(!next));
    if (enabled === next) return;
    const previous = keepPlace && window.scrollY > 1 ? currentScene() : null;
    enabled = next;
    root.toggleAttribute('data-film-active', enabled);
    if (!enabled) {
      for (const scene of stages) {
        scene.sequence?.context.revert();
        scene.sequence = null;
        scene.stage.style.removeProperty('clip-path');
        if (scene.route) {
          scene.route.label.style.removeProperty('transform');
          scene.route.trace.style.removeProperty('transform');
          scene.route = null;
        }
      }
      progressBar.style.removeProperty('transform');
    }
    dirty = true;
    if (previous) {
      const readable = { opening: 0, gallery: .16, contract: .85, pipeline: .83, bank: .76, archive: .88, contact: .78 };
      goTo(previous, readable[previous.name]);
    } else {
      flush();
    }
  }

  function fragment() {
    try {
      return decodeURIComponent(location.hash.slice(1));
    } catch {
      return '';
    }
  }

  function navigate(id, focusTarget) {
    const [name, time, heading] = Object.hasOwn(anchors, id) ? anchors[id] : [];
    const target = document.getElementById(id);
    if (!target) return;
    const scene = stages.find(item => item.name === name) || stages.find(item => item.track.contains(target));
    const destination = heading ? document.getElementById(heading) : target;
    if (id === 'main' || id === 'top' || id === 'about' && enabled) {
      window.scrollTo(0, 0);
      flush();
    } else if (enabled && scene) {
      goTo(scene, time ?? .68, destination);
    } else {
      target.scrollIntoView({ block: 'start' });
      flush();
    }

    if (focusTarget) {
      if (!destination.hasAttribute('tabindex')) destination.setAttribute('tabindex', '-1');
      handlingFocus = true;
      destination.focus({ preventScroll: true });
      handlingFocus = false;
    }
  }

  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    if (preference.matches) return;
    if (enabled) root.dataset.motion = 'reduced';
    else delete root.dataset.motion;
    try {
      localStorage.setItem('portfolio-reduce-motion', String(root.dataset.motion === 'reduced'));
    } catch {}
    updateMode(true);
  });

  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const id = link.hash.slice(1);
    if (!document.getElementById(id)) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    navigate(id, true);
  });

  document.addEventListener('focusin', event => {
    if (!enabled || handlingFocus) return;
    const scene = stages.find(item => item.stage.contains(event.target));
    if (!scene) return;
    const rect = event.target.getBoundingClientRect();
    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    if (scene !== currentScene() || !event.target.contains(hit)) {
      const time = { opening: 0, gallery: .16, contact: .78 };
      if (Object.hasOwn(time, scene.name)) goTo(scene, time[scene.name], event.target);
    }
  });

  const resize = new ResizeObserver(invalidate);
  [header, footer, viewportProbe, ...stages.map(scene => scene.stage)].forEach(node => resize.observe(node));
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', () => {
    // Expanding iOS browser chrome changes innerHeight without changing the svh stage.
    if (measureWidth !== root.clientWidth || measureView !== viewportProbe.getBoundingClientRect().height) {
      invalidate();
    } else {
      end = Math.max(1, root.scrollHeight - window.innerHeight);
      schedule();
    }
  }, { passive: true });
  addEventListener('hashchange', () => {
    if (fragment()) navigate(fragment(), false);
    else flush();
  });
  addEventListener('pageshow', invalidate);
  preference.addEventListener('change', () => updateMode(true));
  updateMode(false);

  const initialHash = fragment();
  if (initialHash) {
    navigate(initialHash, false);
    // Native fragment scrolling can run at load after a deferred module has laid out the tracks.
    if (document.readyState !== 'complete') {
      addEventListener('load', () => {
        if (fragment() === initialHash) navigate(initialHash, false);
      }, { once: true });
    }
  }
}
