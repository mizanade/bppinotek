import { ReactNode } from "react";

type CardProps = {
  children: ReactNode;
  className?: string;
};

export function Card({ children, className = "" }: CardProps) {
  return (
    <div
      className={`bg-white rounded-2xl border border-[#e5e7eb] shadow-sm p-6 ${className}`}
    >
      {children}
    </div>
  );
}
