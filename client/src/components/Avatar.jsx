import './ui.css';

// <Avatar name="Resident B" initial="B" color="#3A7BD5" />
export default function Avatar({ name, initial, color = '#0F4C5C', size = 32 }) {
  return (
    <span
      className="avatar"
      title={name}
      aria-label={name}
      style={{ background: color, width: size, height: size, fontSize: size * 0.42 }}
    >
      {initial ?? name?.[0]?.toUpperCase()}
    </span>
  );
}