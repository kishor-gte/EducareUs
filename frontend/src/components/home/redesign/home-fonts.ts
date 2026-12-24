import { DM_Serif_Display, Inter, Plus_Jakarta_Sans } from 'next/font/google';

export const homeHeadingFont = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-home-heading',
});

export const homeSerifFont = DM_Serif_Display({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-home-serif',
});

export const homeBodyFont = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-home-body',
});
