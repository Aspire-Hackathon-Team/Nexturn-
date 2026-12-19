import { forwardRef, useId } from 'react';

const BASE_FIELD =
  'w-full rounded-xl border bg-white text-sm text-slate-900 placeholder:text-slate-400 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all duration-150 outline-none focus:ring-3';

export const Input = forwardRef(function Input(
  { label, error, hint, className = '', id: propId, icon: Icon, ...props },
  ref
) {
  const autoId = useId();
  const id = propId || autoId;

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-xs font-semibold text-slate-700 mb-1.5 tracking-[0.005em]">
          {label}
          {props.required && <span className="text-rose-600 ml-0.5">*</span>}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
            aria-hidden="true"
          />
        )}
        <input
          ref={ref}
          id={id}
          aria-invalid={error ? 'true' : undefined}
          className={`${BASE_FIELD} h-10 ${Icon ? 'pl-10 pr-3.5' : 'px-3.5'} ${
            error
              ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/12'
              : 'border-slate-200 hover:border-slate-300 focus:border-[#1E3A8A] focus:ring-[#1E3A8A]/10'
          } disabled:bg-slate-50 disabled:text-slate-500 disabled:shadow-none ${className}`}
          {...props}
        />
      </div>
      {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
      {!error && hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
});

export const Select = forwardRef(function Select(
  { label, error, hint, className = '', id: propId, children, ...props },
  ref
) {
  const autoId = useId();
  const id = propId || autoId;

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-xs font-semibold text-slate-700 mb-1.5 tracking-[0.005em]">
          {label}
          {props.required && <span className="text-rose-600 ml-0.5">*</span>}
        </label>
      )}
      <select
        ref={ref}
        id={id}
        aria-invalid={error ? 'true' : undefined}
        className={`${BASE_FIELD} h-10 px-3 ${
          error
            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/12'
            : 'border-slate-200 hover:border-slate-300 focus:border-[#1E3A8A] focus:ring-[#1E3A8A]/10'
        } disabled:bg-slate-50 disabled:text-slate-500 ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
      {!error && hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
});

export const Textarea = forwardRef(function Textarea(
  { label, error, hint, className = '', id: propId, rows = 3, ...props },
  ref
) {
  const autoId = useId();
  const id = propId || autoId;

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="block text-xs font-semibold text-slate-700 mb-1.5 tracking-[0.005em]">
          {label}
          {props.required && <span className="text-rose-600 ml-0.5">*</span>}
        </label>
      )}
      <textarea
        ref={ref}
        id={id}
        rows={rows}
        aria-invalid={error ? 'true' : undefined}
        className={`${BASE_FIELD} px-3.5 py-2.5 leading-relaxed ${
          error
            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/12'
            : 'border-slate-200 hover:border-slate-300 focus:border-[#1E3A8A] focus:ring-[#1E3A8A]/10'
        } disabled:bg-slate-50 disabled:text-slate-500 ${className}`}
        {...props}
      />
      {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
      {!error && hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
});
