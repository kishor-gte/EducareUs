'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * Lightweight 2D vector educational illustration for Sign In & Sign Up.
 * Respects prefers-reduced-motion and renders a clean static fallback when disabled.
 */
export function AuthEducationAnimation() {
  const prefersReduced = useReducedMotion();

  return (
    <div className="w-full max-w-[560px] mx-auto select-none" aria-hidden="true">
      <svg
        viewBox="0 0 560 340"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto"
      >
        {/* Soft Background Glow */}
        <ellipse cx="280" cy="295" rx="240" ry="26" fill="#FAF6ED" opacity="0.85" />

        {/* Minimal University Campus Silhouette */}
        <g opacity="0.55">
          <rect x="85" y="135" width="390" height="150" rx="8" fill="#E7D5B3" />
          <polygon points="280,82 195,135 365,135" fill="#CBD5E1" />
          <rect x="215" y="135" width="130" height="150" fill="#F1F5F9" />
          {/* Campus Pillars */}
          <rect x="230" y="148" width="12" height="137" rx="2" fill="#CBD5E1" />
          <rect x="260" y="148" width="12" height="137" rx="2" fill="#CBD5E1" />
          <rect x="290" y="148" width="12" height="137" rx="2" fill="#CBD5E1" />
          <rect x="320" y="148" width="12" height="137" rx="2" fill="#CBD5E1" />
          {/* Campus Windows */}
          <rect x="112" y="160" width="22" height="32" rx="4" fill="#FFFFFF" />
          <rect x="150" y="160" width="22" height="32" rx="4" fill="#FFFFFF" />
          <rect x="388" y="160" width="22" height="32" rx="4" fill="#FFFFFF" />
          <rect x="426" y="160" width="22" height="32" rx="4" fill="#FFFFFF" />
        </g>

        {/* Floating Graduation Cap (Top Left) */}
        <motion.g
          animate={prefersReduced ? undefined : { y: [0, -7, 0], rotate: [-2, 2, -2] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '110px 70px' }}
        >
          <circle cx="110" cy="70" r="26" fill="#FFFFFF" stroke="#E7D5B3" strokeWidth="1.5" />
          <path d="M110 56L90 65L110 74L130 65L110 56Z" fill="#2851BD" />
          <path d="M98 69V76C98 78.5 103.4 81 110 81C116.6 81 122 78.5 122 76V69L110 74.5L98 69Z" fill="#102445" />
          <path d="M126 67V76" stroke="#E5B85C" strokeWidth="2" strokeLinecap="round" />
        </motion.g>

        {/* Floating Open Book (Top Right) */}
        <motion.g
          animate={prefersReduced ? undefined : { y: [0, -6, 0], rotate: [2, -2, 2] }}
          transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
          style={{ transformOrigin: '448px 78px' }}
        >
          <circle cx="448" cy="78" r="25" fill="#FFFFFF" stroke="#E7D5B3" strokeWidth="1.5" />
          <path
            d="M432 72C438 69 444 70.5 448 74C452 70.5 458 69 464 72V85C458 82 452 83.5 448 87C444 83.5 438 82 432 85V72Z"
            fill="#B98B42"
          />
        </motion.g>

        {/* Subtle Amber Sparkle */}
        <motion.path
          d="M280 42L283 50L291 53L283 56L280 64L277 56L269 53L277 50L280 42Z"
          fill="#E5B85C"
          animate={prefersReduced ? undefined : { scale: [1, 1.18, 1], opacity: [0.75, 1, 0.75] }}
          transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: '280px 53px' }}
        />

        {/* Male Student (Navy Blue Shirt + Backpack + Books) */}
        <motion.g
          animate={prefersReduced ? undefined : { y: [0, -3, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        >
          {/* Backpack */}
          <rect x="166" y="182" width="38" height="70" rx="12" fill="#334155" />
          {/* Torso - Navy Blue Shirt */}
          <path
            d="M178 186C178 172 190 164 206 164H232C248 164 260 172 260 186V292H178V186Z"
            fill="#102445"
          />
          {/* White Collar */}
          <path d="M206 164L219 180L232 164H206Z" fill="#FFFFFF" />
          {/* Neck & Head */}
          <rect x="211" y="144" width="16" height="22" rx="6" fill="#F1C2A0" />
          <circle cx="219" cy="126" r="24" fill="#F1C2A0" />
          {/* Hair */}
          <path
            d="M195 123C195 106 206 98 220 98C234 98 244 107 243 123C237 115 227 113 218 114C209 115 201 118 195 123Z"
            fill="#1E293B"
          />
          {/* Eyes with Natural Blink */}
          <motion.ellipse
            cx="211"
            cy="126"
            rx="2.3"
            ry="2.6"
            fill="#102445"
            animate={prefersReduced ? undefined : { scaleY: [1, 1, 0.1, 1] }}
            transition={{ duration: 4.2, repeat: Infinity, times: [0, 0.92, 0.96, 1] }}
            style={{ transformOrigin: '211px 126px' }}
          />
          <motion.ellipse
            cx="227"
            cy="126"
            rx="2.3"
            ry="2.6"
            fill="#102445"
            animate={prefersReduced ? undefined : { scaleY: [1, 1, 0.1, 1] }}
            transition={{ duration: 4.2, repeat: Infinity, times: [0, 0.92, 0.96, 1] }}
            style={{ transformOrigin: '227px 126px' }}
          />
          {/* Smile */}
          <path d="M213 135C216 138 222 138 225 135" stroke="#7C2D12" strokeWidth="2" strokeLinecap="round" />
          {/* Academic Books Held */}
          <rect x="234" y="216" width="38" height="12" rx="3" fill="#2851BD" />
          <rect x="236" y="229" width="36" height="12" rx="3" fill="#E5B85C" />
        </motion.g>

        {/* Female Student (Cream/Lavender Outfit + Backpack + Books) */}
        <motion.g
          animate={prefersReduced ? undefined : { y: [0, -3, 0] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
        >
          {/* Backpack */}
          <rect x="356" y="188" width="36" height="66" rx="12" fill="#2851BD" />
          {/* Torso - Cream/Lavender Outfit */}
          <path
            d="M298 190C298 176 310 168 326 168H350C366 168 378 176 378 190V292H298V190Z"
            fill="#FAF6ED"
          />
          <path
            d="M322 168L338 184L354 168"
            stroke="#2851BD"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Neck & Head */}
          <rect x="330" y="148" width="16" height="22" rx="6" fill="#F1C2A0" />
          <circle cx="338" cy="130" r="23" fill="#F1C2A0" />
          {/* Hair */}
          <path
            d="M313 132C313 111 324 102 338 102C352 102 363 111 363 132V160C357 152 355 142 354 130C345 122 331 122 322 130C321 142 319 152 313 160V132Z"
            fill="#1E293B"
          />
          {/* Eyes with Natural Blink */}
          <motion.ellipse
            cx="330"
            cy="131"
            rx="2.2"
            ry="2.5"
            fill="#102445"
            animate={prefersReduced ? undefined : { scaleY: [1, 1, 0.1, 1] }}
            transition={{ duration: 4.6, repeat: Infinity, times: [0, 0.92, 0.96, 1], delay: 0.8 }}
            style={{ transformOrigin: '330px 131px' }}
          />
          <motion.ellipse
            cx="346"
            cy="131"
            rx="2.2"
            ry="2.5"
            fill="#102445"
            animate={prefersReduced ? undefined : { scaleY: [1, 1, 0.1, 1] }}
            transition={{ duration: 4.6, repeat: Infinity, times: [0, 0.92, 0.96, 1], delay: 0.8 }}
            style={{ transformOrigin: '346px 131px' }}
          />
          {/* Smile */}
          <path d="M332 139C335 142 341 142 344 139" stroke="#7C2D12" strokeWidth="2" strokeLinecap="round" />
          {/* Books Held */}
          <rect x="288" y="218" width="36" height="12" rx="3" fill="#B98B42" />
          <rect x="290" y="231" width="34" height="12" rx="3" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
        </motion.g>

        {/* Bottom Lavender Decorative Wave */}
        <path
          d="M20 296C110 278 200 310 290 294C380 278 460 304 540 292V324H20V296Z"
          fill="#FAF6ED"
        />
      </svg>
    </div>
  );
}
