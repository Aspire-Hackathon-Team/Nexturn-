import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';

const VARIANT_MAP = {
  primary:
    'bg-[#0F172A] text-white hover:bg-[#1B2A4A] border border-slate-900/90 shadow-[0_1px_2px_rgba(15,23,42,0.16),inset_0_1px_0_rgba(255,255,255,0.08)]',
  indigo:
    'bg-[#1E3A8A] text-white hover:bg-[#172D6E] border border-[#1E3A8A] shadow-[0_1px_2px_rgba(30,58,138,0.25),inset_0_1px_0_rgba(255,255,255,0.12)]',
  secondary:
    'bg-white text-slate-800 border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:bg-slate-50 hover:border-slate-300 hover:text-slate-950',
  ghost:
    'bg-transparent text-slate-600 border border-transparent hover:bg-slate-100/80 hover:text-slate-900',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700 border border-rose-600 shadow-[0_1px_2px_rgba(225,29,72,0.22)]',
  dangerOutline:
    'bg-white text-rose-700 border border-rose-200 hover:bg-rose-50 hover:border-rose-300',
};

const SIZE_MAP = {
  sm: 'h-9 px-3.5 text-xs gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-11 px-5 text-sm gap-2 rounded-xl',
  icon: 'h-9 w-9 p-0 justify-center rounded-lg',
};

export const Button = forwardRef(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    type = 'button',
    className = '',
    children,
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-medium whitespace-nowrap shrink-0 transition-all duration-150 ease-out active:scale-[0.985] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 ${VARIANT_MAP[variant] || VARIANT_MAP.primary} ${SIZE_MAP[size] || SIZE_MAP.md} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
});
