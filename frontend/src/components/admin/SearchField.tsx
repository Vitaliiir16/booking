import { useId, type FormEvent } from 'react';

/** A text filter that is applied when the admin presses Search or Enter, not on every key. */
export function SearchField({
  label,
  value,
  onSearch,
}: {
  label: string;
  value: string;
  onSearch: (text: string) => void;
}) {
  const id = useId();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = new FormData(event.currentTarget).get('q');
    onSearch(typeof text === 'string' ? text.trim() : '');
  }

  return (
    <form className="field search-field" role="search" onSubmit={submit}>
      <label htmlFor={id}>{label}</label>
      <div className="inline-controls">
        {/* The key restarts the input when the address changes (Clear filters, a link). */}
        <input id={id} key={value} name="q" type="search" maxLength={100} defaultValue={value} />
        <button type="submit" className="secondary">
          Search
        </button>
      </div>
    </form>
  );
}
