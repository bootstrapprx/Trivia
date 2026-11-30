import {
  Check,
  ChevronRight,
} from "lucide-react";

export function Agenda({
  time,
  title,
  detail,
  duration,
  icon,
  active,
  done,
  onClick,
}: {
  time: string;
  title: string;
  detail: string;
  duration: string;
  icon: React.ReactNode;
  active?: boolean;
  done?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className={`agenda-row ${active ? "active" : ""}`}
      onClick={onClick}
    >
      <time>{time}</time>
      <span className={`agenda-icon ${done ? "done" : ""}`}>
        {done ? <Check size={15} /> : icon}
      </span>
      <span className="agenda-copy">
        <b>{title}</b>
        <small>{detail}</small>
      </span>
      <span className="agenda-duration">{duration}</span>
      <ChevronRight size={15} />
    </button>
  );
}
