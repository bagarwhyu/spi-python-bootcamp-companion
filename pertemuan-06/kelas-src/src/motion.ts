// "Kulit" halaman kelas.html dengan GSAP: transisi terarah, judul bertahap, poin satu per tekanan →, kode dengan highlight baris, Flip.
// Animasi konsep (Remotion) tidak disentuh di sini. Semua gerak mati lewat gsap.matchMedia saat prefers-reduced-motion:
// kondisi akhir dipasang langsung (poin tetap muncul satu per tekanan, tanpa animasi).
import {gsap} from 'gsap';
import {Flip} from 'gsap/Flip';
import {SplitText} from 'gsap/SplitText';

gsap.registerPlugin(Flip, SplitText);

let motion = true;
gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => { motion = true; return () => { motion = false; }; });
gsap.matchMedia().add('(prefers-reduced-motion: reduce)', () => { motion = false; });
const dur = (d: number) => (motion ? d : 0);

const SEL = '.lead, li, .body-l, .tbl:not(.symbols), .symbols tbody tr, .panel, .pillars > div, .cmds, .demo, .code-s, pre.out';
const EXCLUDE = '.with-anim, .anim-frame, .interp, .demo, .no-reveal';

/** Blok yang muncul satu per tekanan →: elemen terluar yang cocok, urut DOM. Halaman beranimasi Remotion tidak punya blok. */
export function collectBlocks(body: HTMLElement | null): HTMLElement[] {
  if (!body || body.querySelector(':scope > .with-anim, :scope .with-anim')) return [];
  const all = [...body.querySelectorAll<HTMLElement>(SEL)].filter((e) => !e.closest(EXCLUDE));
  return all.filter((e) => !all.some((o) => o !== e && o.contains(e)));
}

export function pageIn(root: HTMLElement | null, dir: number) {
  if (!root) return;
  gsap.killTweensOf(root);
  if (!motion || !dir) { gsap.set(root, {clearProps: 'all'}); return; }
  gsap.fromTo(root, {x: dir * 90, opacity: 0}, {x: 0, opacity: 1, duration: 0.5, ease: 'power3.out', clearProps: 'transform,opacity'});
}

export function titleIn(stage: HTMLElement | null) {
  const kind = stage?.querySelector<HTMLElement>('.head .kind');
  const h1 = stage?.querySelector<HTMLElement>('.head h1');
  if (!motion || !h1) return;
  const parts = [kind].filter(Boolean) as HTMLElement[];
  if (parts.length) gsap.fromTo(parts, {y: 14, opacity: 0}, {y: 0, opacity: 1, duration: 0.4, ease: 'power2.out', clearProps: 'transform,opacity'});
  const sp = SplitText.create(h1, {type: 'words'});
  gsap.from(sp.words, {y: 26, opacity: 0, duration: 0.55, ease: 'power3.out', stagger: 0.045, delay: 0.08, onComplete: () => sp.revert()});
}

export function hide(blocks: HTMLElement[]) {
  if (!blocks.length) return;
  blocks.forEach((b) => b.closest('.two')?.classList.remove('solo-left'));
  gsap.killTweensOf(blocks);
  gsap.set(blocks, (motion ? {autoAlpha: 0, y: 16} : {autoAlpha: 0}));
  // panel di kolom kanan: kolom kiri dulu melebar penuh, lalu mengecil dengan Flip saat panel muncul
  blocks.filter((b) => b.classList.contains('panel') && b.parentElement?.classList.contains('two')).forEach((b) => {
    b.parentElement!.classList.add('solo-left'); gsap.set(b, {display: 'none'});
  });
}

export function show(b: HTMLElement, instant = false) {
  gsap.killTweensOf(b);
  const two = b.parentElement?.classList.contains('two') && b.classList.contains('panel') ? b.parentElement : null;
  if (two) {
    const left = two.firstElementChild as HTMLElement;
    const state = Flip.getState(left);
    two.classList.remove('solo-left'); gsap.set(b, {display: ''});
    if (motion && !instant) {
      Flip.from(state, {duration: 0.6, ease: 'power3.inOut', absolute: false, scale: false});
      gsap.to(b, {autoAlpha: 1, y: 0, duration: 0.5, delay: 0.25, ease: 'power3.out', clearProps: 'transform'});
      b.querySelectorAll<HTMLElement>('pre.out, .code-s').forEach((c) => codeSweep(c, 0.7));
    } else gsap.set(b, {autoAlpha: 1, y: 0, clearProps: 'transform'});
    return;
  }
  if (!motion || instant) { gsap.set(b, {autoAlpha: 1, y: 0, clearProps: 'transform,visibility,opacity'}); return; }
  const isTbl = b.classList.contains('tbl') || b.tagName === 'TR';
  gsap.fromTo(b, {autoAlpha: 0, y: isTbl ? 28 : 16, scale: isTbl ? 0.97 : 1}, {autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: 'power3.out', clearProps: 'transform,visibility,opacity'});
  if (b.matches('.code-s, pre.out')) codeSweep(b);
  else if (b.matches('li, .lead, .body-l')) gsap.from(b, {x: -10, duration: 0.5, ease: 'power3.out', clearProps: 'transform'});
}

export function unhide(b: HTMLElement) {
  gsap.killTweensOf(b);
  const two = b.parentElement?.classList.contains('two') && b.classList.contains('panel') ? b.parentElement : null;
  if (two) { two.classList.add('solo-left'); gsap.set(b, {display: 'none'}); return; }
  gsap.set(b, (motion ? {autoAlpha: 0, y: 16} : {autoAlpha: 0}));
}

export function showAll(blocks: HTMLElement[]) {
  if (!blocks.length) return;
  blocks.forEach((b) => b.closest('.two')?.classList.remove('solo-left'));
  gsap.killTweensOf(blocks);
  gsap.set(blocks, {clearProps: 'all'});
}

/** Blok kode: sorotan satu baris menyapu dari atas ke bawah (baris yang "sedang berjalan"), lalu hilang. Teks tidak berubah. */
function codeSweep(pre: HTMLElement, lead = 0.2) {
  const text = pre.textContent || '';
  const lines = text.split('\n');
  if (lines.length > 14) return;
  pre.innerHTML = lines.map((l) => `<span class="cl">${l.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`).join('\n');
  const spans = [...pre.querySelectorAll<HTMLElement>('.cl')];
  const tl = gsap.timeline({onComplete: () => { pre.textContent = text; }});
  spans.forEach((s, i) => {
    tl.set(s, {backgroundColor: 'rgba(79,134,207,.38)'}, lead + i * 0.16);
    tl.to(s, {backgroundColor: 'rgba(79,134,207,0)', duration: 0.3, ease: 'power1.out'}, lead + i * 0.16);
  });
}
