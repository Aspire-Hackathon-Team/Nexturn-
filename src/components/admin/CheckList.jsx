/** Check boxes for a list of ids. */
export function CheckList({ label, items, value, onChange, empty }) {
  const toggle = (id) => onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);
  return (
    <fieldset>
      <legend className="text-sm font-medium text-slate-800 mb-2">{label}</legend>
      {items.length === 0 && <p className="text-xs text-slate-500">{empty}</p>}
      <div className="grid sm:grid-cols-2 gap-2">
        {items.map(({ id, name }) => (
          <label key={id} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input type="checkbox" checked={value.includes(id)} onChange={() => toggle(id)} className="h-4 w-4 accent-[#1E3A8A]" />
            {name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
