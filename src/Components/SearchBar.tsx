
type SearchBarProps = {
  search: string;
  setSearch: (value: string) => void;
  placeholder?: string;
};

function SearchBar({
  search,
  setSearch,
  placeholder = "Search student...",
}: SearchBarProps) {
  return (
    <div style={{ marginBottom: "20px" }}>
      <input
        type="text"
        placeholder={placeholder}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={{
          width: "350px",
          maxWidth: "100%",
          padding: "10px",
          border: "1px solid #ccc",
          borderRadius: "5px",
          fontSize: "16px",
          boxSizing: "border-box",
        }}
      />
    </div>
  );
}

export default SearchBar;
