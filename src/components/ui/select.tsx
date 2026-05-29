import { SelectHTMLAttributes, forwardRef } from "react";

type SelectProps = {} & SelectHTMLAttributes<HTMLSelectElement>;

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className = "", children, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={`w-full rounded-xl border border-[#e5e7eb] bg-white px-4 py-2.5 text-sm text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#3285e6] focus:border-transparent transition-colors ${className}`}
        {...props}
      >
        {children}
      </select>
    );
  }
);

Select.displayName = "Select";
