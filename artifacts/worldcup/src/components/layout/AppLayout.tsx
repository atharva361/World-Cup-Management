import React from "react";
import { Link, useLocation } from "wouter";
import { ShieldAlert, Trophy, MapPin, Users, LayoutDashboard, DoorOpen } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/matches", label: "Matches", icon: Trophy },
  { href: "/teams", label: "Teams", icon: Users },
  { href: "/stadiums", label: "Stadiums", icon: MapPin },
  { href: "/gates", label: "Gates", icon: DoorOpen },
  { href: "/alerts", label: "Alerts", icon: ShieldAlert },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="flex min-h-[100dvh] w-full bg-muted/20">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-10 w-64 flex-col border-r bg-primary text-primary-foreground hidden md:flex">
        <div className="flex h-16 items-center gap-3 px-6 border-b border-primary-foreground/10">
          <ShieldAlert className="h-6 w-6 text-accent" aria-hidden="true" />
          <span className="font-bold tracking-tight text-lg tracking-wider">
            WC26 OPS
          </span>
        </div>
        
        <nav className="flex-1 overflow-auto py-6 px-4 flex flex-col gap-1.5" aria-label="Main Navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link 
                key={item.href} 
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors",
                  isActive 
                    ? "bg-accent text-accent-foreground" 
                    : "text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground"
                )}
                aria-current={isActive ? "page" : undefined}
                data-testid={`nav-${item.label.toLowerCase()}`}
              >
                <item.icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        
        <div className="p-4 border-t border-primary-foreground/10 text-xs text-primary-foreground/50 font-mono">
          SYSTEM STATUS: ONLINE<br/>
          CONNECTION: SECURE
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col md:pl-64">
        {/* Mobile Header */}
        <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b bg-background px-6 md:hidden">
          <ShieldAlert className="h-6 w-6 text-primary" aria-hidden="true" />
          <span className="font-bold tracking-tight text-lg">WC26 OPS</span>
        </header>

        <main className="flex-1 p-6 lg:p-8" role="main">
          {children}
        </main>
      </div>
    </div>
  );
}
