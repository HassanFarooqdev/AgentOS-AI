"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV, NAV_GROUPS } from "@/components/nav";
import { IconSparkles } from "@/components/icons";

export default function Sidebar({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();

  return (
    <>
      {/* mobile backdrop */}
      {open && (
        <div className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden" onClick={onClose} />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r border-edge bg-panel/95 backdrop-blur transition-transform duration-200 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center gap-2 border-b border-edge px-5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand to-cyan-500 text-white">
            <IconSparkles width={18} height={18} />
          </span>
          <div className="leading-tight">
            <p className="font-bold">
              Agent<span className="text-brand-soft">OS</span>
            </p>
            <p className="text-[10px] uppercase tracking-widest text-slate-500">AI Operating System</p>
          </div>
        </div>

        <nav className="space-y-6 overflow-y-auto px-3 py-5" style={{ height: "calc(100vh - 4rem)" }}>
          {NAV_GROUPS.map((group) => (
            <div key={group}>
              <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-600">
                {group}
              </p>
              <div className="space-y-1">
                {NAV.filter((n) => n.group === group).map((item) => {
                  const active = pathname === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onClose}
                      className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                        active
                          ? "bg-brand/15 text-white shadow-inner ring-1 ring-brand/30"
                          : "text-slate-400 hover:bg-edge/50 hover:text-slate-100"
                      }`}
                    >
                      <span className={active ? "text-brand-soft" : "text-slate-500 group-hover:text-slate-300"}>
                        <Icon width={18} height={18} />
                      </span>
                      {item.label}
                      {item.badge && (
                        <span className="ml-auto rounded-md bg-edge px-1.5 py-0.5 text-[9px] font-bold text-slate-400">
                          {item.badge}
                        </span>
                      )}
                      {active && !item.badge && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-soft" />}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
