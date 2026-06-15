
"use client";

import { Home, BookOpen, MessageSquare, BrainCircuit, Mic2, User } from "lucide-react";
import { cn } from "@/lib/utils";

type NavItem = {
  id: string;
  label: string;
  icon: any;
};

const items: NavItem[] = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'notes', label: 'Notes', icon: BookOpen },
  { id: 'voice', label: 'Voice', icon: Mic2 },
  { id: 'learning', label: 'Study', icon: BrainCircuit },
  { id: 'profile', label: 'Profile', icon: User },
];

export function BottomNav({ activeId, onSelect }: { activeId: string, onSelect: (id: string) => void }) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-background/80 backdrop-blur-lg border-t border-border flex justify-around items-center py-2 pb-6 px-4 z-50 md:hidden">
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => onSelect(item.id)}
          className={cn(
            "flex flex-col items-center gap-1 p-2 rounded-xl transition-all",
            activeId === item.id ? "text-primary scale-110" : "text-muted-foreground"
          )}
        >
          <item.icon className="w-5 h-5" strokeWidth={activeId === item.id ? 2.5 : 2} />
          <span className="text-[10px] font-medium">{item.label}</span>
        </button>
      ))}
    </nav>
  );
}
