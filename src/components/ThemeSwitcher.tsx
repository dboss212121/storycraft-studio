import { Moon, Sparkles, Sun } from 'lucide-react';
import type { StudioTheme } from '../types/storybook';

interface ThemeSwitcherProps {
  theme: StudioTheme;
  onChange: (theme: StudioTheme) => void;
  compact?: boolean;
}

const OPTIONS: Array<{ id: StudioTheme; label: string; title: string; icon: typeof Sun }> = [
  { id: 'warm', label: 'Warm', title: 'Warm Storybook Art Studio', icon: Sun },
  { id: 'dark', label: 'Dark', title: 'Sleek Dark Creative Studio', icon: Moon },
  { id: 'playful', label: 'Playful', title: 'Bright Playful Kids Studio', icon: Sparkles },
];

export function ThemeSwitcher({ theme, onChange, compact }: ThemeSwitcherProps) {
  return (
    <div className="theme-switcher" role="group" aria-label="Studio visual theme">
      {OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = theme === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            id={`theme-btn-${opt.id}`}
            className={`theme-pill ${active ? 'active' : ''}`}
            onClick={() => onChange(opt.id)}
            title={opt.title}
            aria-pressed={active}
          >
            <Icon size={13} />
            {!compact && <span className="hide-narrow">{opt.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
