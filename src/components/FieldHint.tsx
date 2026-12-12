import { HelpCircle } from 'lucide-react';

interface FieldHintButtonProps {
  open: boolean;
  onToggle: () => void;
  ariaLabel: string;
}

export function FieldHintButton({ open, onToggle, ariaLabel }: FieldHintButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-label={ariaLabel}
      className={`inline-flex items-center justify-center w-8 h-8 -my-1.5 rounded-lg transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-teal-400 ${
        open
          ? 'text-teal-300 bg-teal-500/15'
          : 'text-slate-400 hover:text-teal-300 hover:bg-slate-800/60'
      }`}
    >
      <HelpCircle className="w-4 h-4" />
    </button>
  );
}

interface FieldHintBoxProps {
  open: boolean;
  text: string;
}

export function FieldHintBox({ open, text }: FieldHintBoxProps) {
  if (!open) return null;

  return (
    <p className="mt-1.5 px-3 py-2 rounded-lg bg-[#0A101C] border border-slate-700/80 text-xs text-slate-300 leading-relaxed break-words">
      {text}
    </p>
  );
}
