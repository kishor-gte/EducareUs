'use client';

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

type EndpointType = 'dot' | 'ring' | 'arrow';
type PlayMode = 'hero-entrance' | 'scroll';

interface ThreadSpec {
  id: string;
  d: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
  endpointType: EndpointType;
  endpointFill?: string;
  playMode: PlayMode;
  entranceDelay?: number;
  entranceDuration?: number;
  scrollTriggerKey?: string;
  scrollStart?: string;
  scrollEnd?: string;
  scrollScrub?: number;
}

interface ThreadLayoutMetrics {
  width: number;
  height: number;
  threads: ThreadSpec[];
}

interface AnchorBox {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
}

function measureBox(
  root: HTMLElement,
  rootRect: DOMRect,
  attr: 'anchor' | 'target' | 'thread-anchor',
  value: string,
): AnchorBox | null {
  const query =
    attr === 'thread-anchor'
      ? `[data-thread-anchor="${value}"]`
      : `[data-pathway-${attr}="${value}"]`;
  const el = root.querySelector<HTMLElement>(query);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return {
    top: r.top - rootRect.top,
    bottom: r.bottom - rootRect.top,
    left: r.left - rootRect.left,
    right: r.right - rootRect.left,
    width: r.width,
    height: r.height,
    cx: r.left - rootRect.left + r.width / 2,
    cy: r.top - rootRect.top + r.height / 2,
  };
}

function subscribeReducedMotion(cb: () => void) {
  if (typeof window === 'undefined') return () => {};
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener?.('change', cb);
  return () => mq.removeEventListener?.('change', cb);
}

function getReducedMotionSnapshot() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function getReducedMotionServerSnapshot() {
  return false;
}

function f(n: number): string {
  return n.toFixed(1);
}

/**
 * Synchronises both the visible stroke edge AND the moving endpoint (filled dot,
 * hollow ring, or tangent-rotated directional arrowhead) using SVG path length lookup.
 * Runs outside React state updates to avoid per-frame re-renders.
 */
function syncPathAndEndpoint(
  pathEl: SVGPathElement,
  endpointEl: SVGGElement | null,
  totalLen: number,
  progress: number,
  isDirectional: boolean,
) {
  const clamped = Math.max(0, Math.min(1, progress));
  const drawn = totalLen * clamped;
  pathEl.style.strokeDashoffset = String(totalLen - drawn);

  if (!endpointEl) return;
  if (clamped <= 0.012) {
    endpointEl.style.opacity = '0';
    return;
  }
  endpointEl.style.opacity = '1';

  const pt = pathEl.getPointAtLength(drawn);
  if (isDirectional) {
    const delta = Math.min(4, Math.max(0.75, drawn * 0.25));
    const p0 = pathEl.getPointAtLength(Math.max(0, drawn - delta));
    const p1 = pathEl.getPointAtLength(Math.min(totalLen, drawn + delta));
    const angle = (Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180) / Math.PI;
    endpointEl.setAttribute(
      'transform',
      `translate(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)}) rotate(${angle.toFixed(1)})`,
    );
  } else {
    endpointEl.setAttribute(
      'transform',
      `translate(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)})`,
    );
  }
}

export function LivingThreadOverlay({
  children,
}: {
  children: React.ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const heroProgressRef = useRef<Record<string, number>>({});
  const [layout, setLayout] = useState<ThreadLayoutMetrics | null>(null);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );

  // Compute DOM-anchored calligraphic trajectories on mount, resize, fonts & async content settle
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    let rafId: number | null = null;
    let lastW = 0;
    let lastH = 0;

    const buildLayout = () => {
      if (!rootRef.current) return;
      const el = rootRef.current;
      const rect = el.getBoundingClientRect();
      const closingR = measureBox(el, rect, 'anchor', 'closing');
      const width = Math.round(rect.width);
      // Measure true rendered section content bottom so removed sections or dynamic refilters shrink cleanly
      const height = Math.round(
        closingR && closingR.bottom > 0 ? closingR.bottom : rect.height,
      );
      if (width <= 0 || height <= 0) return;

      if (Math.abs(width - lastW) < 2 && Math.abs(height - lastH) < 12) {
        return;
      }
      lastW = width;
      lastH = height;

      const isDesktop = width >= 1024;
      const heroR = measureBox(el, rect, 'anchor', 'hero');
      const ecoR = measureBox(el, rect, 'anchor', 'ecosystem');
      const compassR = measureBox(el, rect, 'anchor', 'compass');
      const journeyR = measureBox(el, rect, 'anchor', 'journey');
      const coursesR = measureBox(el, rect, 'anchor', 'courses');
      const instR = measureBox(el, rect, 'anchor', 'institutions');
      const indiaR = measureBox(el, rect, 'anchor', 'india');
      const darkR = measureBox(el, rect, 'anchor', 'dark-compare');
      const workspaceR = measureBox(el, rect, 'anchor', 'workspace');
      const faqR = measureBox(el, rect, 'anchor', 'faq');

      const wordR = measureBox(el, rect, 'thread-anchor', 'hero-headline-end');
      const exploreBtnR = measureBox(el, rect, 'thread-anchor', 'hero-explore-btn');
      const heroStageR = measureBox(el, rect, 'target', 'hero-stage');
      const compassDialR = measureBox(el, rect, 'target', 'compass-dial');
      const campusBannerR = measureBox(el, rect, 'target', 'campus-banner');
      const darkMatrixR = measureBox(el, rect, 'target', 'dark-matrix');
      const guidancePhotoR = measureBox(el, rect, 'thread-anchor', 'guidance-photo');
      const closingCtaR = measureBox(el, rect, 'target', 'closing-cta');

      const threads: ThreadSpec[] = [];

      if (isDesktop) {
        // =========================================================
        // SEQUENCE A (0s - 2.4s Hero Entrance): Starts immediately right of final headline word
        // =========================================================
        if (heroR && wordR && heroStageR) {
          const sx = Math.min(wordR.right + 12, heroStageR.left - 30);
          const sy = wordR.cy + 2;
          const gapMidX = sx + Math.max(60, (heroStageR.left - sx) * 0.65);
          const loopCenterY = sy - 14;
          const dipX = heroStageR.cx + 42;
          const dipY = heroStageR.top + heroStageR.height * 0.64;
          const outX = Math.min(width - 28, heroStageR.right + 24);
          const outY = heroStageR.cy + 10;

          // Primary calligraphic Hero thread: starts at "possibilities.", draws rightward,
          // forms a delicate loop in the gap, flows in front of lower hero medallions, exits right -> ●
          const heroMainD = [
            `M ${f(sx)} ${f(sy)}`,
            `C ${f(sx + 38)} ${f(sy - 18)}, ${f(gapMidX - 10)} ${f(sy - 26)}, ${f(gapMidX + 10)} ${f(loopCenterY)}`,
            `C ${f(gapMidX + 26)} ${f(loopCenterY + 26)}, ${f(gapMidX - 18)} ${f(loopCenterY + 36)}, ${f(gapMidX - 6)} ${f(sy - 4)}`,
            `C ${f(gapMidX + 18)} ${f(sy - 24)}, ${f(heroStageR.left + 90)} ${f(dipY)}, ${f(dipX)} ${f(dipY)}`,
            `C ${f(dipX + 95)} ${f(dipY)}, ${f(outX - 42)} ${f(outY + 34)}, ${f(outX)} ${f(outY)}`,
          ].join(' ');

          threads.push({
            id: 'seq-a-hero-main',
            d: heroMainD,
            stroke: '#4F46E5',
            strokeWidth: 1.85,
            opacity: 0.78,
            endpointType: 'dot',
            endpointFill: '#FFFFFF',
            playMode: 'hero-entrance',
            entranceDelay: 0.25,
            entranceDuration: 1.55,
          });

          // Upper arching organic branch looping above top-center headline gap -> hollow ○
          const uBranchX = gapMidX - 2;
          const uBranchY = sy - 10;
          const uPeakY = Math.max(wordR.top - 58, heroR.top + 36);
          const heroUpperD = [
            `M ${f(uBranchX)} ${f(uBranchY)}`,
            `C ${f(uBranchX + 54)} ${f(uBranchY - 38)}, ${f(uBranchX + 36)} ${f(uPeakY - 12)}, ${f(wordR.right + 2)} ${f(uPeakY)}`,
          ].join(' ');

          threads.push({
            id: 'seq-a-hero-upper-loop',
            d: heroUpperD,
            stroke: '#6366F1',
            strokeWidth: 1.5,
            opacity: 0.62,
            endpointType: 'ring',
            endpointFill: '#FFFFFF',
            playMode: 'hero-entrance',
            entranceDelay: 0.55,
            entranceDuration: 0.95,
          });

          // Lower hero downward fork dipping cleanly from dipY across hero bottom into ecosystem -> hollow ○
          const dForkStartX = heroStageR.left + heroStageR.width * 0.24;
          const dForkStartY = heroStageR.bottom - 18;
          const heroDropD = [
            `M ${f(dForkStartX)} ${f(dForkStartY - 24)}`,
            `C ${f(dForkStartX - 20)} ${f(dForkStartY + 12)}, ${f(dForkStartX - 8)} ${f(heroR.bottom - 4)}, ${f(dForkStartX + 16)} ${f(heroR.bottom + 18)}`,
          ].join(' ');

          threads.push({
            id: 'seq-a-hero-drop',
            d: heroDropD,
            stroke: '#6366F1',
            strokeWidth: 1.55,
            opacity: 0.68,
            endpointType: 'ring',
            endpointFill: '#FFFFFF',
            playMode: 'hero-entrance',
            entranceDelay: 0.9,
            entranceDuration: 0.85,
          });
        }

        // =========================================================
        // SEQUENCE B (Scroll 2s - 4s): Explore Your Future -> Clears Action Links -> U-sweep & Arrowhead
        // =========================================================
        if (exploreBtnR && heroR && compassR) {
          const bx = exploreBtnR.cx;
          const by = exploreBtnR.bottom + 3;
          // Clear Discover Colleges / Explore Education row cleanly before sweeping right
          const clearLinksY = Math.max(by + 58, heroR.bottom - 18);
          const ecoY = ecoR ? ecoR.cy : clearLinksY + 75;
          const dialLeft = compassDialR ? compassDialR.left : width * 0.16;

          // Sub-thread B1: Drops below button links & sweeps right cleanly with directional arrowhead ➤
          const b1EndX = Math.min(width * 0.48, compassDialR?.cx ?? width * 0.34);
          const exploreArrowD = [
            `M ${f(bx)} ${f(by)}`,
            `C ${f(bx + 8)} ${f(clearLinksY - 6)}, ${f(bx + 18)} ${f(clearLinksY + 12)}, ${f(bx + 92)} ${f(clearLinksY + 14)}`,
            `C ${f(bx + 165)} ${f(clearLinksY + 16)}, ${f(b1EndX - 45)} ${f(clearLinksY + 8)}, ${f(b1EndX)} ${f(clearLinksY + 14)}`,
          ].join(' ');

          threads.push({
            id: 'seq-b-explore-arrow',
            d: exploreArrowD,
            stroke: '#4F46E5',
            strokeWidth: 1.75,
            opacity: 0.72,
            endpointType: 'arrow',
            playMode: 'scroll',
            scrollTriggerKey: 'hero',
            scrollStart: 'top+=24% top',
            scrollEnd: 'bottom+=25% center',
            scrollScrub: 0.45,
          });

          // Sub-thread B2: Wide sweeping U-ribbon diving beneath Explore -> Ecosystem -> Compass ●
          const uBottomY = ecoR ? ecoR.bottom + 42 : clearLinksY + 95;
          const compRightX = compassDialR
            ? Math.min(width - 42, compassDialR.right + 48)
            : width * 0.46;
          const compTopY = compassR.top + 68;
          const uSweepD = [
            `M ${f(bx + 28)} ${f(clearLinksY)}`,
            `C ${f(bx + 98)} ${f(clearLinksY + 72)}, ${f(width * 0.42)} ${f(uBottomY + 54)}, ${f(compRightX)} ${f(ecoY + 10)}`,
            `C ${f(compRightX + 18)} ${f(compTopY + 35)}, ${f(compRightX - 18)} ${f(compTopY - 12)}, ${f(compRightX - 2)} ${f(compTopY)}`,
          ].join(' ');

          threads.push({
            id: 'seq-b-u-sweep',
            d: uSweepD,
            stroke: '#6366F1',
            strokeWidth: 1.65,
            opacity: 0.62,
            endpointType: 'dot',
            playMode: 'scroll',
            scrollTriggerKey: 'ecosystem',
            scrollStart: 'top 85%',
            scrollEnd: 'bottom+=180px center',
            scrollScrub: 0.5,
          });

          // Compass left downward connector transitioning cleanly into Journey -> hollow ○
          const compExitX = Math.max(22, dialLeft - 38);
          const compassExitD = [
            `M ${f(compExitX)} ${f(compassR.cy + 40)}`,
            `C ${f(compExitX - 18)} ${f(compassR.bottom - 20)}, ${f(compExitX + 46)} ${f(compassR.bottom + 24)}, ${f(compExitX + 74)} ${f(compassR.bottom + 54)}`,
          ].join(' ');

          threads.push({
            id: 'seq-b-compass-drop',
            d: compassExitD,
            stroke: '#6366F1',
            strokeWidth: 1.5,
            opacity: 0.56,
            endpointType: 'ring',
            endpointFill: '#FFFFFF',
            playMode: 'scroll',
            scrollTriggerKey: 'compass',
            scrollStart: 'center center',
            scrollEnd: 'bottom 45%',
            scrollScrub: 0.4,
          });
        }

        // =========================================================
        // SEQUENCE C (Scroll): Separate Outer Left Sweeping Thread around Admission Journey
        // =========================================================
        if (journeyR) {
          const leftMargin = Math.max(18, Math.min(40, width * 0.028));
          const cStartX = leftMargin + 56;
          const cStartY = Math.max(journeyR.top + 8, compassR ? compassR.bottom - 24 : journeyR.top);
          const cMidX = leftMargin;
          const cBotY = journeyR.bottom - 22;
          const cCrossX = Math.min(width * 0.34, 420);
          const cEndY = coursesR ? coursesR.top + 38 : journeyR.bottom + 42;

          // Distinct from internal timeline: outer-left curve plunging downward, sweeping
          // underneath Admission Journey with tangent-rotated directional arrowhead ➤
          const outerJourneyD = [
            `M ${f(cStartX)} ${f(cStartY)}`,
            `C ${f(cStartX - 36)} ${f(journeyR.top + 40)}, ${f(cMidX - 14)} ${f(journeyR.cy - 20)}, ${f(cMidX + 8)} ${f(journeyR.cy + 140)}`,
            `C ${f(cMidX + 26)} ${f(cBotY + 34)}, ${f(cCrossX - 110)} ${f(cBotY + 72)}, ${f(cCrossX - 14)} ${f(cBotY + 32)}`,
            `C ${f(cCrossX + 44)} ${f(cBotY + 6)}, ${f(cCrossX + 72)} ${f(cEndY)}, ${f(cCrossX + 104)} ${f(cEndY)}`,
          ].join(' ');

          threads.push({
            id: 'seq-c-journey-outer-ribbon',
            d: outerJourneyD,
            stroke: '#4F46E5',
            strokeWidth: 1.8,
            opacity: 0.72,
            endpointType: 'arrow',
            playMode: 'scroll',
            scrollTriggerKey: 'journey',
            scrollStart: 'top 78%',
            scrollEnd: 'bottom 38%',
            scrollScrub: 0.45,
          });
        }

        // =========================================================
        // SEQUENCE D1: Popular Courses -> College Discovery Cross-Boundary Loop & Sweeps
        // =========================================================
        if (coursesR && instR) {
          const crRightX = Math.min(width - 28, width * 0.94);
          const crTopY = coursesR.top + 76;
          const instLeftX = Math.max(20, width * 0.045);
          const instHeaderY = instR.top + 115;

          const coursesToInstD = [
            `M ${f(crRightX - 95)} ${f(crTopY - 22)}`,
            `C ${f(crRightX + 18)} ${f(crTopY)}, ${f(crRightX)} ${f(coursesR.cy)}, ${f(crRightX - 24)} ${f(coursesR.bottom - 18)}`,
          ].join(' ');

          threads.push({
            id: 'seq-d1-courses-sweep',
            d: coursesToInstD,
            stroke: '#6366F1',
            strokeWidth: 1.55,
            opacity: 0.56,
            endpointType: 'ring',
            endpointFill: '#FFFFFF',
            playMode: 'scroll',
            scrollTriggerKey: 'courses',
            scrollStart: 'top 75%',
            scrollEnd: 'bottom 45%',
            scrollScrub: 0.45,
          });

          // Loop wrapping top-left corner of College Discovery + campus banner accent
          const instLoopD = [
            `M ${f(instLeftX + 120)} ${f(instR.top - 24)}`,
            `C ${f(instLeftX + 18)} ${f(instR.top + 28)}, ${f(instLeftX - 18)} ${f(instHeaderY - 30)}, ${f(instLeftX + 26)} ${f(instHeaderY + 12)}`,
            `C ${f(instLeftX + 62)} ${f(instHeaderY + 46)}, ${f(instLeftX + 8)} ${f(instHeaderY + 95)}, ${f(instLeftX + 16)} ${f(instHeaderY + 155)}`,
          ].join(' ');

          threads.push({
            id: 'seq-d1-inst-left-loop',
            d: instLoopD,
            stroke: '#4F46E5',
            strokeWidth: 1.7,
            opacity: 0.65,
            endpointType: 'dot',
            playMode: 'scroll',
            scrollTriggerKey: 'institutions',
            scrollStart: 'top 80%',
            scrollEnd: 'center center',
            scrollScrub: 0.45,
          });

          if (campusBannerR) {
            const cbR = Math.min(width - 18, campusBannerR.right + 28);
            const campusArcD = [
              `M ${f(cbR - 36)} ${f(campusBannerR.top + 20)}`,
              `C ${f(cbR + 18)} ${f(campusBannerR.cy - 10)}, ${f(cbR + 16)} ${f(campusBannerR.bottom + 24)}, ${f(campusBannerR.right - 90)} ${f(campusBannerR.bottom + 46)}`,
            ].join(' ');

            threads.push({
              id: 'seq-d1-campus-arc',
              d: campusArcD,
              stroke: '#6366F1',
              strokeWidth: 1.55,
              opacity: 0.58,
              endpointType: 'ring',
              endpointFill: '#FFFFFF',
              playMode: 'scroll',
              scrollTriggerKey: 'institutions',
              scrollStart: 'top 68%',
              scrollEnd: 'bottom 55%',
              scrollScrub: 0.45,
            });
          }
        }

        // =========================================================
        // SEQUENCE D2: Explore India -> Dark Comparison Showcase Transition Loop
        // =========================================================
        if (indiaR && darkR) {
          const exLeftX = Math.max(22, width * 0.028);
          const exLoopY = indiaR.bottom - 38;
          const darkEntryX = Math.min(width * 0.42, 460);
          const indiaToDarkD = [
            `M ${f(exLeftX + 68)} ${f(indiaR.top + 52)}`,
            `C ${f(exLeftX - 10)} ${f(indiaR.cy - 10)}, ${f(exLeftX - 8)} ${f(exLoopY + 26)}, ${f(exLeftX + 26)} ${f(exLoopY - 14)}`,
            `C ${f(exLeftX + 44)} ${f(exLoopY - 36)}, ${f(exLeftX + 18)} ${f(exLoopY - 48)}, ${f(exLeftX + 14)} ${f(exLoopY - 12)}`,
            `C ${f(exLeftX + 12)} ${f(indiaR.bottom + 24)}, ${f(darkEntryX - 110)} ${f(darkR.top + 38)}, ${f(darkEntryX)} ${f(darkR.top + 18)}`,
          ].join(' ');

          threads.push({
            id: 'seq-d2-india-to-dark',
            d: indiaToDarkD,
            stroke: '#4F46E5',
            strokeWidth: 1.65,
            opacity: 0.65,
            endpointType: 'ring',
            endpointFill: '#FFFFFF',
            playMode: 'scroll',
            scrollTriggerKey: 'india',
            scrollStart: 'top 76%',
            scrollEnd: 'bottom 35%',
            scrollScrub: 0.45,
          });
        }

        // =========================================================
        // SEQUENCE D3: Dark Comparison Intelligence Luminous Thread (#A5B4FC)
        // =========================================================
        if (darkR) {
          const darkTopX = width * 0.56;
          const darkLoopY = darkR.top + 78;
          const leftSideX = Math.max(24, width * 0.032);
          const drawerX = darkMatrixR ? darkMatrixR.right - 16 : width * 0.92;
          const drawerY = darkMatrixR ? darkMatrixR.bottom - 20 : darkR.bottom - 38;

          // Expressive loop above right side of Dark heading plunging diagonally across panel -> luminous ●
          const darkMainD = [
            `M ${f(darkTopX + 120)} ${f(darkR.top - 26)}`,
            `C ${f(darkTopX + 36)} ${f(darkLoopY - 38)}, ${f(darkTopX - 48)} ${f(darkLoopY + 34)}, ${f(darkTopX - 18)} ${f(darkLoopY - 22)}`,
            `C ${f(darkTopX + 2)} ${f(darkLoopY - 56)}, ${f(darkTopX - 58)} ${f(darkLoopY - 62)}, ${f(darkTopX - 92)} ${f(darkLoopY - 10)}`,
            `C ${f(darkTopX - 160)} ${f(darkR.cy - 40)}, ${f(leftSideX)} ${f(darkR.cy + 85)}, ${f(leftSideX + 64)} ${f(darkR.bottom - 36)}`,
            `C ${f(width * 0.34)} ${f(darkR.bottom + 18)}, ${f(drawerX - 140)} ${f(drawerY + 26)}, ${f(drawerX)} ${f(drawerY)}`,
          ].join(' ');

          threads.push({
            id: 'seq-d3-dark-luminous',
            d: darkMainD,
            stroke: '#A5B4FC',
            strokeWidth: 1.85,
            opacity: 0.8,
            endpointType: 'dot',
            playMode: 'scroll',
            scrollTriggerKey: 'dark-compare',
            scrollStart: 'top 78%',
            scrollEnd: 'bottom 35%',
            scrollScrub: 0.45,
          });

          // Right dark edge downward fork leaving toward Workspace -> hollow ○
          const darkRightEdgeD = [
            `M ${f(Math.min(width - 44, drawerX + 20))} ${f(darkR.cy - 30)}`,
            `C ${f(width - 14)} ${f(darkR.cy + 40)}, ${f(width - 28)} ${f(darkR.bottom - 20)}, ${f(width - 68)} ${f(darkR.bottom + 36)}`,
          ].join(' ');

          threads.push({
            id: 'seq-d3-dark-exit',
            d: darkRightEdgeD,
            stroke: '#818CF8',
            strokeWidth: 1.5,
            opacity: 0.65,
            endpointType: 'ring',
            endpointFill: '#1E1B4B',
            playMode: 'scroll',
            scrollTriggerKey: 'dark-compare',
            scrollStart: 'center 70%',
            scrollEnd: 'bottom 35%',
            scrollScrub: 0.45,
          });
        }

        // =========================================================
        // SEQUENCE D4: Workspace -> Guidance Portrait Orbit -> FAQ -> Closing Convergence
        // =========================================================
        if (workspaceR && guidancePhotoR) {
          const gpL = guidancePhotoR.left - 18;
          const gpR = guidancePhotoR.right + 20;
          const gpT = guidancePhotoR.top - 14;
          const gpB = guidancePhotoR.bottom + 18;

          // Calligraphic elliptical ribbon wrapping cleanly around guidance photo -> arrow + ring!
          const guidanceOrbitD = [
            `M ${f(gpL - 36)} ${f(guidancePhotoR.cy + 36)}`,
            `C ${f(gpL - 44)} ${f(gpT - 12)}, ${f(gpR - 12)} ${f(gpT - 26)}, ${f(gpR + 26)} ${f(guidancePhotoR.cy + 6)}`,
            `C ${f(gpR + 48)} ${f(gpB + 32)}, ${f(gpL + 22)} ${f(gpB + 26)}, ${f(gpL - 2)} ${f(gpB - 4)}`,
          ].join(' ');

          threads.push({
            id: 'seq-d4-guidance-orbit',
            d: guidanceOrbitD,
            stroke: '#4F46E5',
            strokeWidth: 1.75,
            opacity: 0.72,
            endpointType: 'arrow',
            playMode: 'scroll',
            scrollTriggerKey: 'workspace',
            scrollStart: 'center 72%',
            scrollEnd: 'bottom 35%',
            scrollScrub: 0.45,
          });
        }

        if (faqR && closingR) {
          const fqL = Math.max(24, width * 0.04);
          const fqR = Math.min(width - 24, width * 0.96);
          const fqBottomD = [
            `M ${f(fqL + 42)} ${f(faqR.cy + 38)}`,
            `C ${f(fqL - 22)} ${f(faqR.bottom - 26)}, ${f(width * 0.46)} ${f(faqR.bottom + 14)}, ${f(fqR - 120)} ${f(faqR.bottom - 34)}`,
            `C ${f(fqR - 20)} ${f(faqR.bottom - 62)}, ${f(fqR + 12)} ${f(closingR.top - 10)}, ${f(fqR - 46)} ${f(closingR.top + 48)}`,
          ].join(' ');

          threads.push({
            id: 'seq-d4-faq-to-closing',
            d: fqBottomD,
            stroke: '#6366F1',
            strokeWidth: 1.65,
            opacity: 0.65,
            endpointType: 'dot',
            playMode: 'scroll',
            scrollTriggerKey: 'faq',
            scrollStart: 'top 78%',
            scrollEnd: 'bottom 38%',
            scrollScrub: 0.45,
          });
        }

        if (closingR && closingCtaR) {
          const closingFinalD = [
            `M ${f(Math.max(36, width * 0.08))} ${f(closingR.top + 46)}`,
            `C ${f(width * 0.2)} ${f(closingR.cy + 38)}, ${f(closingCtaR.left - 80)} ${f(closingCtaR.cy + 42)}, ${f(closingCtaR.left - 18)} ${f(closingCtaR.cy + 6)}`,
          ].join(' ');

          threads.push({
            id: 'seq-d4-closing-arrow',
            d: closingFinalD,
            stroke: '#C7D2FE',
            strokeWidth: 1.85,
            opacity: 0.82,
            endpointType: 'arrow',
            playMode: 'scroll',
            scrollTriggerKey: 'closing',
            scrollStart: 'top 85%',
            scrollEnd: 'bottom 95%',
            scrollScrub: 0.4,
          });
        }
      } else {
        // =========================================================
        // MOBILE / TABLET (< 1024px) ADAPTIVE RIBBON PATHWAYS
        // Strictly within [10px, width - 10px] so zero horizontal overflow or text blocking
        // =========================================================
        if (heroR && wordR) {
          const sx = Math.min(wordR.right + 8, width - 80);
          const sy = wordR.cy + 2;
          const endX = Math.min(width - 14, sx + 92);
          const heroMobileD = [
            `M ${f(sx)} ${f(sy)}`,
            `C ${f(sx + 28)} ${f(sy - 20)}, ${f(endX - 18)} ${f(sy + 26)}, ${f(endX)} ${f(sy - 4)}`,
            `C ${f(endX + 6)} ${f(sy + 18)}, ${f(endX - 24)} ${f(sy + 54)}, ${f(endX - 8)} ${f(sy + 86)}`,
          ].join(' ');

          threads.push({
            id: 'm-hero-thread',
            d: heroMobileD,
            stroke: '#4F46E5',
            strokeWidth: 1.65,
            opacity: 0.72,
            endpointType: 'dot',
            playMode: 'hero-entrance',
            entranceDelay: 0.45,
            entranceDuration: 1.6,
          });
        }

        if (exploreBtnR && compassR) {
          const bx = exploreBtnR.cx;
          const by = exploreBtnR.bottom + 2;
          const mobExploreD = [
            `M ${f(bx)} ${f(by)}`,
            `C ${f(bx + 12)} ${f(by + 36)}, ${f(Math.min(width - 28, bx + 90))} ${f(by + 28)}, ${f(Math.min(width - 18, bx + 118))} ${f(by + 74)}`,
          ].join(' ');

          threads.push({
            id: 'm-explore-arrow',
            d: mobExploreD,
            stroke: '#4F46E5',
            strokeWidth: 1.65,
            opacity: 0.7,
            endpointType: 'arrow',
            playMode: 'scroll',
            scrollTriggerKey: 'hero',
            scrollStart: 'top+=18% top',
            scrollEnd: 'bottom center',
            scrollScrub: 0.45,
          });
        }

        const mobSections = [
          { key: 'journey', r: journeyR, dir: 'left', dark: false, ep: 'arrow' as EndpointType },
          { key: 'courses', r: coursesR, dir: 'right', dark: false, ep: 'ring' as EndpointType },
          { key: 'institutions', r: instR, dir: 'left', dark: false, ep: 'dot' as EndpointType },
          { key: 'india', r: indiaR, dir: 'right', dark: false, ep: 'ring' as EndpointType },
          { key: 'dark-compare', r: darkR, dir: 'right', dark: true, ep: 'dot' as EndpointType },
          { key: 'workspace', r: workspaceR, dir: 'left', dark: false, ep: 'arrow' as EndpointType },
          { key: 'closing', r: closingR, dir: 'left', dark: true, ep: 'arrow' as EndpointType },
        ];

        for (const ms of mobSections) {
          if (!ms.r) continue;
          const sideX = ms.dir === 'left' ? 12 : width - 12;
          const ctrlX = ms.dir === 'left' ? 32 : width - 32;
          const y1 = ms.r.top + 32;
          const y2 = ms.r.bottom - 26;
          const d = [
            `M ${f(sideX)} ${f(y1)}`,
            `C ${f(ctrlX)} ${f(y1 + (y2 - y1) * 0.35)}, ${f(sideX)} ${f(y1 + (y2 - y1) * 0.7)}, ${f(ctrlX)} ${f(y2)}`,
          ].join(' ');

          threads.push({
            id: `m-${ms.key}`,
            d,
            stroke: ms.dark ? '#A5B4FC' : '#6366F1',
            strokeWidth: 1.5,
            opacity: ms.dark ? 0.68 : 0.48,
            endpointType: ms.ep,
            endpointFill: ms.dark ? '#1E1B4B' : '#FFFFFF',
            playMode: 'scroll',
            scrollTriggerKey: ms.key,
            scrollStart: 'top 82%',
            scrollEnd: 'bottom 45%',
            scrollScrub: 0.45,
          });
        }
      }

      setLayout({ width, height, threads });
    };

    const scheduleBuild = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => buildLayout());
    };

    scheduleBuild();

    const ro = new ResizeObserver(() => scheduleBuild());
    ro.observe(root);
    window.addEventListener('resize', scheduleBuild);

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        lastH = 0;
        scheduleBuild();
        ScrollTrigger.refresh();
      });
    }

    const t1 = window.setTimeout(() => {
      lastH = 0;
      scheduleBuild();
    }, 650);
    const t2 = window.setTimeout(() => {
      lastH = 0;
      scheduleBuild();
      ScrollTrigger.refresh();
    }, 1600);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', scheduleBuild);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  // GSAP Time-Driven Hero Timeline + Section-Synced ScrollTrigger Choreography
  useEffect(() => {
    const root = rootRef.current;
    const svg = svgRef.current;
    if (!root || !svg || !layout) return;

    const ctx = gsap.context(() => {
      const heroTl = gsap.timeline();

      layout.threads.forEach((spec) => {
        const pathEl = svg.querySelector<SVGPathElement>(
          `path[data-thread-id="${spec.id}"]`,
        );
        const endpointEl = svg.querySelector<SVGGElement>(
          `g[data-endpoint-id="${spec.id}"]`,
        );
        if (!pathEl) return;

        const len = pathEl.getTotalLength();
        if (!len || !Number.isFinite(len)) return;

        const isDir = spec.endpointType === 'arrow';
        pathEl.style.strokeDasharray = String(len);

        if (reducedMotion) {
          syncPathAndEndpoint(pathEl, endpointEl, len, 1, isDir);
          return;
        }

        if (spec.playMode === 'hero-entrance') {
          const prevProg = heroProgressRef.current[spec.id] ?? 0;
          const proxy = { progress: prevProg };
          syncPathAndEndpoint(pathEl, endpointEl, len, prevProg, isDir);
          if (prevProg < 0.995) {
            const fullDur = spec.entranceDuration ?? 1.4;
            const remainingDur = Math.max(0.2, fullDur * (1 - prevProg));
            const delayPos = prevProg > 0 ? 0 : (spec.entranceDelay ?? 0.25);
            heroTl.to(
              proxy,
              {
                progress: 1,
                duration: remainingDur,
                ease: 'power2.inOut',
                onUpdate: () => {
                  heroProgressRef.current[spec.id] = proxy.progress;
                  syncPathAndEndpoint(
                    pathEl,
                    endpointEl,
                    len,
                    proxy.progress,
                    isDir,
                  );
                },
              },
              delayPos,
            );
          }
        } else {
          const triggerEl = spec.scrollTriggerKey
            ? root.querySelector<HTMLElement>(
                `[data-pathway-anchor="${spec.scrollTriggerKey}"]`,
              )
            : pathEl;

          const proxy = { progress: 0 };
          syncPathAndEndpoint(pathEl, endpointEl, len, 0, isDir);

          gsap.to(proxy, {
            progress: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: triggerEl || pathEl,
              start: spec.scrollStart ?? 'top 80%',
              end: spec.scrollEnd ?? 'bottom 45%',
              scrub: spec.scrollScrub ?? 0.45,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                syncPathAndEndpoint(
                  pathEl,
                  endpointEl,
                  len,
                  self.progress,
                  isDir,
                );
              },
            },
          });
        }
      });
    }, svg);

    return () => ctx.revert();
  }, [layout, reducedMotion]);

  return (
    <div ref={rootRef} className="relative overflow-x-clip">
      {children}

      {layout && layout.threads.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[15] overflow-hidden"
        >
          <svg
            ref={svgRef}
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            width={layout.width}
            height={layout.height}
            fill="none"
            className="block"
          >
            {layout.threads.map((t) => (
              <g key={t.id}>
                <path
                  data-thread-id={t.id}
                  d={t.d}
                  stroke={t.stroke}
                  strokeWidth={t.strokeWidth}
                  strokeOpacity={reducedMotion ? t.opacity * 0.45 : t.opacity}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                <g
                  data-endpoint-id={t.id}
                  style={{ opacity: reducedMotion ? t.opacity * 0.7 : 0 }}
                >
                  {t.endpointType === 'dot' && (
                    <circle r="3.8" fill={t.stroke} />
                  )}
                  {t.endpointType === 'ring' && (
                    <circle
                      r="4.2"
                      fill={t.endpointFill ?? '#FFFFFF'}
                      stroke={t.stroke}
                      strokeWidth="1.75"
                    />
                  )}
                  {t.endpointType === 'arrow' && (
                    <polygon
                      points="-5,-3.6 6,0 -5,3.6 -2.4,0"
                      fill={t.stroke}
                    />
                  )}
                </g>
              </g>
            ))}
          </svg>
        </div>
      )}
    </div>
  );
}
