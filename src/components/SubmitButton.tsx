"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";

export default function SubmitButton({
  children,
  className = "btn-primary",
  pendingLabel,
  title,
  onClick
}: {
  children: ReactNode;
  className?: string;
  pendingLabel?: string;
  title?: string;
  onClick?: () => void;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} title={title} onClick={onClick}>
      {pending ? (
        <>
          <Loader2 size={15} className="animate-spin" />
          {pendingLabel ?? "…"}
        </>
      ) : (
        children
      )}
    </button>
  );
}
