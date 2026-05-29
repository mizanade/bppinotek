import { InputHTMLAttributes, forwardRef } from "react";

type InputProps = {} & InputHTMLAttributes<HTMLInputElement>;

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className = "", ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={`w-full rounded-xl border border-[#e5e7eb] bg-white px-4 py-2.5 text-sm text-[#172033] placeholder:text-[#667085] focus:outline-none focus:ring-2 focus:ring-[#3285e6] focus:border-transparent transition-colors ${className}`}
        {...props}
      />
    );
  }
);

Input.displayName = "Input";
