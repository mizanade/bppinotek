import { TextareaHTMLAttributes, forwardRef } from "react";

type TextareaProps = {} & TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className = "", ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={`w-full rounded-xl border border-[#e5e7eb] bg-white px-4 py-2.5 text-sm text-[#172033] placeholder:text-[#667085] focus:outline-none focus:ring-2 focus:ring-[#3285e6] focus:border-transparent transition-colors resize-vertical min-h-[100px] ${className}`}
        {...props}
      />
    );
  }
);

Textarea.displayName = "Textarea";
