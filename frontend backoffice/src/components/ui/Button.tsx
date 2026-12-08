import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "accent" | "ghost" | "danger" | "outline-danger" | "link";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
    primary: "bg-brand-700 text-white hover:bg-brand-800 active:bg-brand-900 shadow-sm",
    secondary: "bg-white text-ink border border-line hover:bg-canvas hover:border-slate-300",
    accent: "bg-accent-500 text-brand-900 hover:bg-accent-400 shadow-sm",
    ghost: "text-muted hover:bg-slate-100 hover:text-ink",
    danger: "bg-red-600 text-white hover:bg-red-700 shadow-sm",
    "outline-danger": "bg-white text-red-700 border border-red-200 hover:bg-red-50",
    link: "text-brand-600 hover:text-brand-800 underline-offset-2 hover:underline px-0",
};
const SIZES: Record<Size, string> = {
    sm: "h-8 px-3 text-[13px] gap-1.5",
    md: "h-10 px-4 text-sm gap-2",
    lg: "h-11 px-5 text-[15px] gap-2",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: Variant;
    size?: Size;
    loading?: boolean;
    icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
    { variant = "primary", size = "md", loading, icon, className, children, disabled, type = "button", ...rest },
    ref,
) {
    return (
        <button
            ref={ref}
            type={type}
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            className={cn(
                "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-55",
                VARIANTS[variant],
                variant !== "link" && SIZES[size],
                className,
            )}
            {...rest}
        >
            {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
            {children}
        </button>
    );
});

export const IconButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { label: string; size?: "sm" | "md" }>(function IconButton(
    { label, className, size = "md", children, type = "button", ...rest },
    ref,
) {
    return (
        <button
            ref={ref}
            type={type}
            aria-label={label}
            title={label}
            className={cn(
                "inline-flex shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-slate-100 hover:text-ink disabled:opacity-50",
                size === "sm" ? "size-8" : "size-10",
                className,
            )}
            {...rest}
        >
            {children}
        </button>
    );
});
