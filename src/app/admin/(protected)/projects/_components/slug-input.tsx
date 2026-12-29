type SlugInputProps = {
  id: string;
  value: string;
  onChange: (slug: string) => void;
  // Where it goes in the address, like "/projects/".
  prefix: string;
  placeholder: string;
};

// The box is the div: next to the prefix, the input starts where the
// prefix ends, whatever the font.
export function SlugInput({
  id,
  value,
  onChange,
  prefix,
  placeholder,
}: SlugInputProps) {
  return (
    <div className="flex h-9 items-center rounded-3xl border border-transparent bg-input/50 pl-3 text-base transition-[color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30 md:text-sm">
      <span aria-hidden="true" className="text-muted-foreground">
        {prefix}
      </span>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoCapitalize="none"
        autoComplete="off"
        spellCheck={false}
        className="h-full min-w-0 flex-1 rounded-r-3xl bg-transparent pr-3 pl-0.5 outline-none placeholder:text-muted-foreground"
      />
    </div>
  );
}
