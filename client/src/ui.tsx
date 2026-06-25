import { forwardRef } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "./lib";

// Minimal shadcn-style primitives (cva + cn), themed to the LUIH tokens. Kept in one file —
// the design only needs a button and an input; everything else is composed with Tailwind directly.

const button = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none",
  {
    variants: {
      variant: {
        primary: "bg-accent text-white hover:bg-accent-hover",
        outline: "bg-white text-slate-900 border border-slate-200 hover:bg-slate-100",
        ghost: "bg-transparent text-slate-500 hover:text-slate-900",
        dashed:
          "bg-transparent text-accent border border-dashed border-accent/40 hover:bg-accent/5",
      },
      size: {
        md: "h-10 px-4 text-[13.5px]",
        sm: "h-9 px-3.5 text-[13px]",
        icon: "h-[30px] w-[30px] rounded-[7px]",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof button> {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button ref={ref} className={cn(button({ variant, size }), className)} {...props} />
  ),
);
Button.displayName = "Button";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  mono?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, mono, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-[14px] text-slate-900 transition-colors duration-150 outline-none",
        "focus:border-accent focus:ring-[3px] focus:ring-accent/15",
        mono && "num",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";
