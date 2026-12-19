import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { formatINR, formatLakhsCrores, monthsToYearsLabel } from '../utils/formatters';
import { cn } from '../lib/utils';
import { ThemeProvider, useTheme } from '../context/ThemeContext';

describe('formatters', () => {
  it('formatINR formats Indian currency and handles invalid values safely', () => {
    expect(formatINR(0)).toBe('₹0');
    expect(formatINR(250000)).toBe('₹2,50,000');
    expect(formatINR(Number.NaN)).toBe('₹0');
  });

  it('formatLakhsCrores formats Crores, Lakhs, and sub-Lakh values', () => {
    expect(formatLakhsCrores(0)).toBe('₹0');
    expect(formatLakhsCrores(50000)).toBe('₹50,000');
    expect(formatLakhsCrores(2500000)).toBe('₹25 Lakh');
    expect(formatLakhsCrores(2550000)).toBe('₹25.5 Lakh');
    expect(formatLakhsCrores(10000000)).toBe('₹1 Cr');
    expect(formatLakhsCrores(12500000)).toBe('₹1.25 Cr');
  });

  it('monthsToYearsLabel renders months, exact years, and mixed yr/mo labels', () => {
    expect(monthsToYearsLabel(0)).toBe('Immediate');
    expect(monthsToYearsLabel(6)).toBe('6 months');
    expect(monthsToYearsLabel(12)).toBe('1 year (12 mo)');
    expect(monthsToYearsLabel(36)).toBe('3 years (36 mo)');
    expect(monthsToYearsLabel(18)).toBe('1 yr 6 mo (18 mo)');
  });
});

describe('cn utility', () => {
  it('merges conditional classes and resolves Tailwind conflicts', () => {
    expect(cn('px-2 py-1', false && 'hidden', 'px-4')).toBe('py-1 px-4');
  });
});

function ThemeProbe() {
  const { theme, toggleTheme, setTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme-val">{theme}</span>
      <button onClick={toggleTheme}>Toggle</button>
      <button onClick={() => setTheme('light')}>Set Light</button>
    </div>
  );
}

describe('ThemeContext', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark', 'light');
  });

  it('persists theme choice to localStorage and toggles document root class', async () => {
    const user = userEvent.setup();
    localStorage.setItem('goalfinder_theme', 'dark');

    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>
    );

    expect(screen.getByTestId('theme-val')).toHaveTextContent('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    await user.click(screen.getByText('Toggle'));
    expect(screen.getByTestId('theme-val')).toHaveTextContent('light');
    expect(document.documentElement.classList.contains('light')).toBe(true);
    expect(localStorage.getItem('goalfinder_theme')).toBe('light');

    await user.click(screen.getByText('Toggle'));
    await user.click(screen.getByText('Set Light'));
    expect(screen.getByTestId('theme-val')).toHaveTextContent('light');
  });

  it('throws when useTheme is called outside ThemeProvider', () => {
    expect(() => render(<ThemeProbe />)).toThrow(/ThemeProvider/);
  });
});
