import styles from "./panel.module.css";

export function Field({ field, path, value, onChange, invalid, placeholder }) {
  const id = `field-${path.replaceAll(".", "-")}`;
  const props = { id, value, onChange: (event) => onChange(path, event.target.value), "aria-invalid": invalid || undefined, required: !field.optional };
  const direction = ["email", "tel", "date"].includes(field.type) || path === "slug" ? "ltr" : "auto";
  return (
    <label className={styles.field} htmlFor={id}>
      <span>{field.label} {field.optional && <small>اختیاری</small>}</span>
      {field.choices ? (
        <select {...props}>
          {Object.entries(field.choices).map(([key, caption]) => <option key={key} value={key}>{caption}</option>)}
        </select>
      ) : field.type === "textarea" ? (
        <textarea {...props} maxLength={field.limit} dir="auto" rows={path === "body" ? 8 : 4} />
      ) : (
        <input {...props} maxLength={field.limit} type={field.type} dir={direction} placeholder={placeholder} />
      )}
    </label>
  );
}
