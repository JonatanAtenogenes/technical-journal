import 'server-only';
import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { SITE_NAME, SITE_URL } from '@/lib/config/site';

// The standard Open Graph size, what LinkedIn, WhatsApp and Slack expect.
export const OG_SIZE = { width: 1200, height: 630 };

// Dark theme colors from globals.css, converted to hex: the image
// renderer doesn't understand oklch.
const COLORS = {
  background: '#090b0c',
  foreground: '#f9fbfb',
  muted: '#9ca8ab',
  primary: '#00776e',
};

// Started once per server process and shared by every image.
const fontsDir = join(process.cwd(), 'src/assets/fonts');
const ralewayRegular = readFile(join(fontsDir, 'Raleway-Regular.ttf'));
const ralewaySemiBold = readFile(join(fontsDir, 'Raleway-SemiBold.ttf'));

type OgCardProps = {
  eyebrow?: string;
  title: string;
  description?: string;
};

// Long texts are cut in code: the renderer has no reliable line clamp,
// and an overflowing title would push the footer out of the image.
function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

// The shared-link card used by every page: an accent bar, an optional
// eyebrow (series or category), the title, the description and a footer
// with the site's name and address.
export async function renderOgImage({
  eyebrow,
  title,
  description,
}: OgCardProps) {
  const [regular, semiBold] = await Promise.all([
    ralewayRegular,
    ralewaySemiBold,
  ]);

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        background: COLORS.background,
        fontFamily: 'Raleway',
      }}
    >
      <div style={{ width: 16, height: '100%', background: COLORS.primary }} />

      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {eyebrow && (
            <div
              style={{
                fontSize: 28,
                color: COLORS.muted,
                letterSpacing: 2,
                textTransform: 'uppercase',
              }}
            >
              {eyebrow}
            </div>
          )}
          <div
            style={{
              // Long titles get a smaller size so they fit in two lines.
              fontSize: title.length > 50 ? 56 : 68,
              fontWeight: 600,
              color: COLORS.foreground,
              lineHeight: 1.15,
            }}
          >
            {truncate(title, 90)}
          </div>
          {description && (
            <div style={{ fontSize: 30, color: COLORS.muted, lineHeight: 1.4 }}>
              {truncate(description, 160)}
            </div>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 26,
            color: COLORS.muted,
          }}
        >
          <span style={{ color: COLORS.foreground, fontWeight: 600 }}>
            {SITE_NAME}
          </span>
          <span>{new URL(SITE_URL).host}</span>
        </div>
      </div>
    </div>,
    {
      ...OG_SIZE,
      fonts: [
        { name: 'Raleway', data: regular, weight: 400, style: 'normal' },
        { name: 'Raleway', data: semiBold, weight: 600, style: 'normal' },
      ],
    },
  );
}
