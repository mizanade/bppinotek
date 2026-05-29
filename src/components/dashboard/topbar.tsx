export function Topbar() {
  return (
    <header className="h-16 bg-white border-b border-[#e5e7eb] flex items-center justify-between px-6 shrink-0">
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-[#172033]">
          ION / ONIX MVP
        </span>
        <span className="inline-flex items-center rounded-full bg-[#e8f0fe] text-[#3285e6] px-2.5 py-0.5 text-xs font-medium">
          Sandbox
        </span>
      </div>
    </header>
  );
}
