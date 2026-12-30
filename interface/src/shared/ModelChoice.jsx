export default function ModelChoice({ models, value, onChange }) {
  const chosen = models.find((model) => model.value === value);

  return (
    <label>
      Model
      <select value={value ?? ""} onChange={(event) => onChange(event.target.value)}>
        {!chosen && <option value={value ?? ""}>Loading…</option>}
        {models.map((model) => (
          <option key={model.value} value={model.value}>
            {model.name}
          </option>
        ))}
      </select>
    </label>
  );
}
