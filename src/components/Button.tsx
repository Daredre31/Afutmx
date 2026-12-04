import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "danger" };

const styles = {
  primary: "bg-brand-600 text-white shadow-md shadow-brand-600/25 active:bg-brand-700",
  ghost: "bg-white/60 text-brand-800 border border-white/70 active:bg-white/90",
  danger: "bg-red-600 text-white shadow-md shadow-red-600/25 active:bg-red-700",
};

export function Button({ variant = "primary", className = "", type = "button", ...props }: Props) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-medium transition active:scale-[0.99] disabled:opacity-50 ${styles[variant]} ${className}`}
      {...props}
    />
  );
}
