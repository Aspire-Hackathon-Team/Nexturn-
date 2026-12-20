/** The centred card used by all account pages. */
export function AccountCard({ title, text, children }) {
  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-2xl bg-white border border-slate-200 p-7 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        {text && <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{text}</p>}
        <div className="mt-6 space-y-4">{children}</div>
      </div>
    </div>
  );
}

export const linkStyle = 'font-medium text-[#1E3A8A] hover:underline';
