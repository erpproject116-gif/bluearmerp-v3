import { Icon } from "./Icon";

export type SearchFieldProps = {
  value: string;
  placeholder?: string;
  onInput: (value: string) => void;
  class?: string;
};

export function SearchField(props: SearchFieldProps) {
  return (
    <label class={`search${props.class ? ` ${props.class}` : ""}`}>
      <Icon name="act-search" size={16} />
      <input
        type="search"
        placeholder={props.placeholder ?? "Search"}
        value={props.value}
        onInput={(e) => props.onInput(e.currentTarget.value)}
      />
    </label>
  );
}