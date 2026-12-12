import Link from "next/link";

const base = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

export const EyeIcon = () => (<svg {...base}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>);
export const PencilIcon = () => (<svg {...base}><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" /></svg>);
export const TrashIcon = () => (<svg {...base}><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6M14 11v6" /></svg>);

type Kind = "view" | "edit" | "delete";
const ICON = { view: EyeIcon, edit: PencilIcon, delete: TrashIcon };
const cls = (k: Kind) => `icon-btn${k === "delete" ? " icon-btn-danger" : ""}`;

/** Icon-only link with an accessible name and tooltip. */
export function IconLink({ kind, href, label, external }: { kind: Kind; href: string; label: string; external?: boolean }) {
  const I = ICON[kind];
  return <Link href={href} className={cls(kind)} aria-label={label} title={label} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}><I /></Link>;
}

/** Icon-only button with an accessible name and tooltip. */
export function IconButton({ kind, label, onClick, disabled }: { kind: Kind; label: string; onClick?: () => void; disabled?: boolean }) {
  const I = ICON[kind];
  return <button type="button" className={cls(kind)} aria-label={label} title={label} onClick={onClick} disabled={disabled}><I /></button>;
}
