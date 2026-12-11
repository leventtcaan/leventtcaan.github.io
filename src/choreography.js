import { gsap } from 'gsap';

export const clamp = value => Math.max(0, Math.min(1, value));
const ease = value => value * value * (3 - 2 * value);
const between = (value, start, end) => clamp((value - start) / (end - start));

export function dressStage(stage, name) {
  const add = (parent, className, tag = 'div') => {
    const node = document.createElement(tag);
    node.className = className;
    node.setAttribute('aria-hidden', 'true');
    parent.append(node);
    return node;
  };

  if (name !== 'contact') {
    const art = add(stage, 'film-art');
    add(art, 'film-grid');
    add(art, 'film-field');
  }
  if (name === 'opening') add(stage, 'film-aperture film-decoration');
  if (name === 'gallery') {
    const meter = add(stage.querySelector('.screen-wall'), 'gallery-meter film-decoration');
    add(meter, '', 'span');
  }
  if (name === 'pipeline') {
    stage.querySelectorAll('.pipeline li').forEach(row => add(row, 'scan-band film-decoration', 'span'));
  }
}

export function cut(stage, name, progress, narrow) {
  const p = ease(progress);
  if (progress === 1 || name === 'opening') {
    stage.style.clipPath = '';
  } else if (progress === 0) {
    stage.style.clipPath = 'inset(50% 50% 50% 50%)';
  } else {
    const rest = 1 - p;
    const amount = rest * 100;
    switch (name) {
      case 'gallery':
        stage.style.clipPath = `circle(${p * 118}% at ${narrow ? '70% 61%' : '74% 50%'})`;
        break;
      case 'contract':
        stage.style.clipPath = `polygon(0 0, ${Math.min(100, p * 132)}% 0, ${Math.max(0, p * 132 - 32)}% 100%, 0 100%)`;
        break;
      case 'pipeline':
        stage.style.clipPath = `inset(${amount / 2}% 0 ${amount / 2}% 0)`;
        break;
      case 'bank':
        stage.style.clipPath = `inset(0 0 0 ${amount}%)`;
        break;
      case 'archive':
        stage.style.clipPath = `inset(0 ${amount / 2}% 0 ${amount / 2}%)`;
        break;
      case 'contact':
        stage.style.clipPath = `circle(${p * 100}% at 50% 52%)`;
        break;
    }
  }
}

function opening(t, q, narrow) {
  const [first, last] = q('.hero h1 span');
  t.to(q('.film-grid'), { scale: 1.45, xPercent: -8, yPercent: 11, duration: .8 }, 0)
    .fromTo(q('.film-field'), { scaleX: .68, skewX: -9 }, { scaleX: 1.65, skewX: 10, duration: .8 }, 0)
    .to(q('.portrait'), { scale: 1.17, xPercent: narrow ? -6 : -12, yPercent: 8, rotation: -5, duration: .57, ease: 'power2.inOut' }, .04)
    .to(first, { xPercent: narrow ? -4 : 12, scale: .86, transformOrigin: 'left center', duration: .62 }, .13)
    .to(last, { xPercent: narrow ? 11 : 24, scale: 1.07, transformOrigin: 'left center', duration: .55 }, .18)
    .to(q('.portrait-mat'), { scale: .8, xPercent: narrow ? -12 : -22, rotation: 10, duration: .48, ease: 'power2.inOut' }, .35)
    .to(q('.hero-index .arrow'), { y: 12, opacity: .34, stagger: .06, duration: .25 }, .49)
    .fromTo(q('.film-aperture'), { xPercent: -50, yPercent: -50, scale: 0, rotation: -27 },
      { scale: narrow ? .64 : .67, rotation: 0, duration: .32, ease: 'power3.inOut' }, .63)
    .to(q('.portrait-mat'), { opacity: .26, duration: .18 }, .65);
}

function galleryPose(distance, index, narrow) {
  const depth = Math.min(2.2, Math.abs(distance));
  const direction = Math.sign(distance);
  const flip = index % 2 ? -1 : 1;
  return {
    xPercent: -50 + direction * (narrow ? 85 : 132) * depth,
    yPercent: -50 + depth * (flip * 15 + direction * 6),
    z: -depth * 101,
    scale: 1.02 - depth * .24,
    rotation: direction * (narrow ? 13 : 18) + flip * depth * 2,
    rotationY: -direction * Math.min(36, depth * 25),
    opacity: 1 - depth * .41,
  };
}

function gallery(t, q, narrow) {
  const screens = q('.app-screen');
  const times = [.16, .34, .52, .69, .85];
  const camera = q('.screen-depth');
  t.from(q('.next-copy .display'), { xPercent: -9, opacity: .55, scale: .91, transformOrigin: 'left', duration: .26, ease: 'power3.out' }, 0)
    .from(q('.film-field'), { scaleX: 0, opacity: .24, duration: .23 }, 0)
    .to(q('.film-field'), { scaleX: .36, opacity: .17, duration: .54 }, .25)
    .fromTo(q('.film-grid'), { scale: 1.4, xPercent: 13 }, { scale: .88, xPercent: -5, duration: .92 }, 0)
    .fromTo(q('.gallery-meter span'), { scaleX: 0 }, { scaleX: 1, duration: .86 }, 0);

  times.slice(0, -1).forEach((time, index) => {
    const angle = index % 2 ? -1 : 1;
    const interval = times[index + 1] - time;
    t.to(camera, {
      rotation: angle * 5,
      scale: narrow ? 1.18 : 1.21,
      xPercent: angle * -3,
      yPercent: angle * 2,
      duration: interval * .34,
      ease: 'power2.in',
    }, time + interval * .18)
      .to(camera, {
        rotation: 0, scale: 1, xPercent: 0, yPercent: 0,
        duration: interval * .48, ease: 'power3.out',
      }, time + interval * .52);
  });

  screens.forEach((screen, index) => {
    t.set(screen, { ...galleryPose(index + .84, index, narrow), force3D: true }, 0);
    let previous = 0;
    times.forEach((time, beat) => {
      const hold = beat ? .043 : 0;
      t.to(screen, { ...galleryPose(index - beat, index, narrow), duration: time - previous - hold, ease: 'power2.inOut' }, previous + hold);
      previous = time;
    });
    t.to(screen, {
      xPercent: -50 + (index - 2) * 39,
      yPercent: -70 + (index % 2) * 18,
      scale: .25,
      opacity: .3,
      z: -310,
      rotation: (index - 2) * 25,
      duration: .115,
      ease: 'power3.in',
    }, .885);
  });
}

function contract(t, q, narrow) {
  const [client, backend] = q('.system-node:not(.spec)');
  const [up, down] = q('.system-join');
  t.from(q('.architecture-title'), { xPercent: -11, opacity: .45, duration: .27, ease: 'power3.out' }, 0)
    .from(q('.film-field'), { scaleX: 0, duration: .49 }, .05)
    .to(q('.film-grid'), { scale: 1.33, yPercent: -5, duration: .83 }, .02)
    .from(q('.system'), { x: narrow ? 12 : 62, opacity: .35, scale: .9, duration: .3, ease: 'power2.out' }, .06)
    .from(q('.system-node.spec'), { scaleX: .25, y: -12, opacity: 0, duration: .19, ease: 'power2.out' }, .16)
    .from(up, { scaleY: 0, x: -10, opacity: 0, duration: .17 }, .31)
    .from(client, { x: -26, y: 18, scale: .88, opacity: 0, duration: .2, ease: 'power2.out' }, .39)
    .from(down, { scaleY: 0, x: -10, opacity: 0, duration: .16 }, .52)
    .from(backend, { x: 26, y: -16, scale: .9, opacity: 0, duration: .18, ease: 'power2.out' }, .6)
    .from(q('.system-foot'), { y: 9, opacity: 0, duration: .13 }, .7);
}

const scanStops = [.17, .33, .49, .65, .82];

function pipeline(t, q, narrow) {
  t.from(q('.nutri .display'), { scale: .83, x: -24, opacity: .47, transformOrigin: 'left', duration: .23 }, 0)
    .from(q('.pipeline'), { x: narrow ? 15 : 40, opacity: .45, duration: .25, ease: 'power2.out' }, .03)
    .fromTo(q('.film-field'), { scaleX: .37, scaleY: .2 }, { scaleX: 1.25, scaleY: 1, duration: .66 }, .08)
    .to(q('.film-grid'), { xPercent: -8, yPercent: 6, scale: 1.2, duration: .85 }, .05)
    .from(q('.label-carrier'), { opacity: 0, duration: .1 }, .08);
  q('.pipeline li').forEach((row, i) => {
    const band = row.querySelector('.scan-band');
    const dot = row.querySelector('.step-number');
    t.fromTo(band, { scaleX: 0, opacity: 0 }, { scaleX: 1, opacity: 1, duration: .11, ease: 'power3.out' }, scanStops[i] - .023)
      .to(band, { opacity: i === 4 ? .9 : .25, duration: .09 }, scanStops[i] + .09)
      .to(dot, { scale: 1.15, duration: .045, yoyo: true, repeat: 1 }, scanStops[i] - .015);
  });
}

export function measureLabel(stage) {
  const flow = stage.querySelector('.pipeline-flow');
  const label = flow.querySelector('.label-carrier');
  const trace = flow.querySelector('.pipeline-trace');
  const stops = Array.from(flow.querySelectorAll('li'), row => row.offsetTop);
  flow.style.setProperty('--rail-length', `${stops.at(-1)}px`);
  return { label, trace, stops };
}

export function moveLabel({ label, trace, stops }, progress) {
  let y = stops[0];
  for (let i = 1; i < stops.length; i++) {
    const travel = ease(between(progress, scanStops[i - 1] + .057, scanStops[i]));
    y += (stops[i] - stops[i - 1]) * travel;
  }
  label.style.transform = `translate3d(0, ${y}px, 0)`;
  trace.style.transform = `scaleY(${y / Math.max(1, stops.at(-1))})`;
}

function bank(t, q, narrow) {
  t.from(q('.experience .display'), { xPercent: -13, scale: .87, opacity: .5, transformOrigin: 'left', duration: .25, ease: 'power2.out' }, 0)
    .from(q('.film-field'), { scaleX: .18, xPercent: 35, duration: .57 }, .08)
    .to(q('.film-grid'), { scale: 1.2, xPercent: -11, duration: .83 }, .08)
    .from(q('.bank'), { opacity: .62, x: narrow ? 20 : 87, scale: .92, duration: .36, ease: 'power3.out' }, .06)
    .from(q('.bank-field'), { scaleX: 0, skewX: -14, opacity: .4, duration: .43, ease: 'power3.out' }, .17)
    .from(q('.bank-heading h3'), { x: narrow ? -12 : -30, scale: .87, transformOrigin: 'left', duration: .27, ease: 'power2.out' }, .19)
    .from(q('.bank-copy p'), { x: narrow ? 10 : 28, opacity: 0, stagger: .13, duration: .19, ease: 'power2.out' }, .34);
}

function archive(t, q, narrow) {
  t.from(q('.film-field'), { scaleX: 0, opacity: .18, duration: .29 }, 0)
    .to(q('.film-field'), { opacity: 0, duration: .18 }, .29)
    .to(q('.film-grid'), { scale: 1.3, yPercent: 9, duration: .81 }, 0);
  q('.experience-row').forEach((row, i) => {
    const at = .1 + i * .13;
    t.from(row, { x: (i % 2 ? -1 : 1) * (narrow ? 19 : 56), opacity: .1, duration: .25, ease: 'power2.out' }, at)
      .to(row, { '--row-rule': 1, duration: .22, ease: 'power2.out' }, at + .02);
  });
}

function contact(t, q) {
  t.from(q('.contact .display'), { scale: .81, opacity: .45, transformOrigin: 'left', duration: .39, ease: 'power2.out' }, 0)
    .from(q('.contact .lede'), { y: 12, opacity: .35, duration: .25 }, .17)
    .from(q('.email-link'), { x: 14, duration: .34, ease: 'power2.out' }, .2)
    .to(q('.email-link'), { '--mail-rule': 1, duration: .33, ease: 'power2.out' }, .24)
    .from(q('.contact-link:not(.email-link)'), { y: 8, opacity: .48, duration: .25, stagger: .08 }, .42);
}

const sequences = { opening, gallery, contract, pipeline, bank, archive, contact };

export function createSequence(stage, name, narrow) {
  let timeline;
  const context = gsap.context(() => {
    const select = gsap.utils.selector(stage);
    timeline = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    timeline.to({}, { duration: 1 });
    sequences[name](timeline, select, narrow);
  }, stage);
  return { timeline, context };
}
