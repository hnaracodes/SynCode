import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DemoFilm } from '../DemoFilm.js';
import { CHAPTERS, DURATION, POSTER } from '../script.js';

const clock = (ms: number): string => {
  const sec = Math.floor(ms / 1000);
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
};

function mockReducedMotion(reduce: boolean): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reduce && query.includes('prefers-reduced-motion'),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('DemoFilm', () => {
  it('does not autoplay under reduced motion, and opens on a still', () => {
    mockReducedMotion(true);
    render(<DemoFilm />);
    expect(screen.getByRole('button', { name: /play the demo/i })).toBeInTheDocument();
    expect(screen.getByText(`${clock(POSTER)} / ${clock(DURATION)}`)).toBeInTheDocument();
  });

  it('jumps to a chapter and shows its caption', () => {
    mockReducedMotion(true);
    render(<DemoFilm />);
    const chapters = screen.getAllByRole('button', { name: CHAPTERS[5]?.title });
    act(() => {
      fireEvent.click(chapters[0] as HTMLElement);
    });
    expect(chapters[0]).toHaveAttribute('aria-current', 'step');
    expect(screen.getAllByText(CHAPTERS[5]?.caption ?? '').length).toBeGreaterThan(0);
  });

  it('offers every chapter caption as a transcript, whatever is on screen', () => {
    mockReducedMotion(false);
    render(<DemoFilm />);
    for (const chapter of CHAPTERS) {
      expect(screen.getAllByText(chapter.caption).length).toBeGreaterThan(0);
    }
  });
});
