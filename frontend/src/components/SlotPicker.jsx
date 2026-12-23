export default function SlotPicker({ slots, selected, onSelect }) {
  if (!slots.length) {
    return <p className="text-sm text-slate-500">The doctor has no slots on this day. Try another date.</p>;
  }

  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {slots.map((slot) => {
        const disabled = slot.status !== 'available';
        const isSelected = selected === slot.time;

        let style = 'border-brand-500 text-brand-700 hover:bg-brand-50';
        if (isSelected) style = 'border-brand-600 bg-brand-600 text-white';
        if (slot.status === 'booked') style = 'border-slate-200 bg-slate-100 text-slate-400 line-through';
        if (slot.status === 'past') style = 'border-slate-200 bg-slate-50 text-slate-300';

        return (
          <button
            key={slot.time}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(slot.time)}
            className={`rounded-lg border px-2 py-2 text-sm ${style} ${disabled ? 'cursor-not-allowed' : ''}`}
          >
            {slot.time}
            {slot.status === 'booked' && <span className="block text-[10px] no-underline">Booked</span>}
          </button>
        );
      })}
    </div>
  );
}
