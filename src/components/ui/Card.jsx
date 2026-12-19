export function Card({ className = '', children, padding = 'p-5 md:p-6', ...props }) {
  return (
    <div
      className={`rounded-2xl bg-white border border-slate-200/90 ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
