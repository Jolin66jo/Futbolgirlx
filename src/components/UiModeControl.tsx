import type { UiMode } from '../types';
import { InfoTip } from './ui';

const choices: Array<{ value: UiMode; label: string; description: string }> = [
  { value: 'simple', label: 'Simple', description: 'The essentials for a quick trade.' },
  { value: 'advanced', label: 'Advanced', description: 'Extra sizing and market detail.' },
];

export function UiModeControl({
  value,
  onChange,
  ariaLabel = 'Trading mode',
}: {
  value: UiMode;
  onChange: (mode: UiMode) => void;
  ariaLabel?: string;
}) {
  return (
    <div>
      <div role="radiogroup" aria-label={ariaLabel} className="grid grid-cols-2 gap-1 rounded-xl bg-ink-100 p-1 dark:bg-ink-800">
        {choices.map((choice) => (
          <button
            key={choice.value}
            type="button"
            role="radio"
            aria-checked={value === choice.value}
            onClick={() => onChange(choice.value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault();
                const next = choices.find((item) => item.value !== choice.value)!;
                onChange(next.value);
                event.currentTarget.parentElement
                  ?.querySelectorAll<HTMLButtonElement>('[role="radio"]')
                  .forEach((radio) => {
                    if (radio.textContent === next.label) radio.focus();
                  });
              }
            }}
            className={`tap tap-scale min-h-11 rounded-lg px-3 text-sm font-semibold ${
              value === choice.value
                ? 'bg-white text-primary-700 shadow-card dark:bg-ink-900 dark:text-primary-300'
                : 'text-ink-500 dark:text-ink-400'
            }`}
          >
            {choice.label}
          </button>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-2 gap-1 text-[10px] leading-4 text-ink-400">
        {choices.map((choice) => (
          <p key={choice.value} className="flex items-center gap-1">
            {choice.description}
            {choice.value === 'advanced' && <InfoTip id="advanced_mode" />}
          </p>
        ))}
      </div>
    </div>
  );
}
