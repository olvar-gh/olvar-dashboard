import layoutJson from '../../../design/layout.json';
import tokensJson from '../../../design/tokens.json';
import { agentLayout } from '../layout';
import * as motion from '../motion';
import { agentRadius, boxShadow, colors, elevation, moodColors, moodColorToken, spacing } from '../tokens';
import { typography } from '../typography';

const byToken = (token: string): string => {
  const [group, key] = token.split('/');
  const camelKey = key.replace(/-(.)/g, (_, c: string) => c.toUpperCase());
  return (colors as unknown as Record<string, Record<string, string>>)[group][camelKey];
};

describe('Agent space tokens match design/tokens.json', () => {
  it('maps every mood to its dot colour token', () => {
    expect(moodColorToken).toEqual(tokensJson.mood);
    for (const [mood, token] of Object.entries(tokensJson.mood)) {
      expect(moodColors[mood as keyof typeof moodColors]).toBe(byToken(token));
    }
  });

  it('uses the designed dot colours and status/warn for uneasy', () => {
    expect(moodColors.thriving).toBe('#4e9a44');
    expect(moodColors.thirsty).toBe('#4a90c8');
    expect(moodColors.needs_light).toBe('#e2a82b');
    expect(moodColors.too_cold).toBe('#5fa3a8');
    expect(moodColors.too_warm).toBe('#e07a4f');
    expect(moodColors.resting).toBe('#3b4630');
    expect(moodColors.offline).toBe('#9a9f92');
    expect(moodColors.uneasy).toBe('#d99a2b');
  });

  it('has the spacing scale, radii and elevations', () => {
    expect(Object.values(spacing)).toEqual(tokensJson.spacing);
    expect(agentRadius).toEqual(tokensJson.agentRadius);
    expect(elevation).toEqual(tokensJson.elevation);
  });

  it('writes shadows as CSS box-shadow', () => {
    expect(boxShadow(elevation.floating)).toBe('0px 1px 2px 0px #1e22190f, 0px 8px 24px 0px #1e22191a');
  });

  it('has the Title3 and Caption1 emphasized styles', () => {
    expect(typography.iosTitle3Emphasized).toEqual({
      fontSize: 20,
      lineHeight: 25,
      letterSpacing: -0.45,
      fontFamily: 'Inter-SemiBold',
    });
    expect(typography.iosCaption1Emphasized.fontFamily).toBe('Inter-SemiBold');
  });
});

describe('motion.ts matches design/tokens.json', () => {
  it('has every motion token', () => {
    const m = tokensJson.motion;
    expect(motion.duration).toEqual(m.duration);
    expect(motion.loop).toEqual(m.loop);
    expect(motion.easing).toEqual(m.easing);
    expect(motion.spring).toEqual(m.spring);
    expect(motion.delay).toEqual(m.delay);
    expect(motion.distance).toEqual(m.distance);
    expect(motion.scale).toEqual(m.scale);
  });

  it('keeps web durations between 150 and 300 ms', () => {
    for (const ms of Object.values(motion.duration)) {
      expect(ms).toBeGreaterThanOrEqual(150);
      expect(ms).toBeLessThanOrEqual(300);
    }
  });

  it('staggers a burst by 60 ms and caps the index at 3', () => {
    expect([0, 1, 2, 3, 4, 9].map(motion.burstDelay)).toEqual([0, 60, 120, 180, 180, 180]);
    expect(motion.burstDelay(-1)).toBe(0);
  });

  it('writes CSS easing', () => {
    expect(motion.cssEasing(motion.easing.out)).toBe('cubic-bezier(0.22, 1, 0.36, 1)');
  });
});

describe('agentLayout', () => {
  it('reads the Agent space frames from design/layout.json', () => {
    expect(agentLayout).toEqual(layoutJson.agent);
    expect(agentLayout.iphone.composer).toMatchObject({ width: 370, height: 56 });
    expect(agentLayout.lg.drawer).toMatchObject({ width: 820, padding: 32, scrim: 0.24 });
    expect(agentLayout.xl.rail.width).toBe(360);
  });
});
