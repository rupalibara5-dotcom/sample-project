
"use client";

import { Wifi, WifiOff, Sparkles, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useUser } from "@/firebase";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function AppHeader({ isOffline, onProfileClick }: { isOffline: boolean, onProfileClick?: () => void }) {
  const { user } = useUser();

  return (
    <header className="sticky top-0 w-full z-40 bg-background/80 backdrop-blur-md border-b border-border py-4 px-6 flex justify-between items-center">
      <div className="flex items-center gap-2">
        <div className="bg-primary p-2 rounded-lg shadow-lg shadow-primary/20">
          <Sparkles className="w-5 h-5 text-white" />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-primary">Saarthi <span className="text-foreground">AI</span></h1>
      </div>
      
      <div className="flex items-center gap-3">
        {isOffline ? (
          <Badge variant="destructive" className="flex items-center gap-1.5 px-2 py-0.5">
            <WifiOff className="w-3 h-3" />
            <span className="text-[10px] uppercase font-bold tracking-tight">Offline</span>
          </Badge>
        ) : (
          <Badge variant="secondary" className="bg-accent/20 text-accent border-accent/20 flex items-center gap-1.5 px-2 py-0.5">
            <Wifi className="w-3 h-3" />
            <span className="text-[10px] uppercase font-bold tracking-tight">Synced</span>
          </Badge>
        )}
        <button 
          onClick={onProfileClick}
          className="w-10 h-10 rounded-full bg-muted flex items-center justify-center border-2 border-border hover:border-primary/50 transition-all overflow-hidden"
        >
          {user ? (
            <Avatar className="w-full h-full">
              <AvatarImage src={user.photoURL || ''} />
              <AvatarFallback className="bg-primary text-white font-bold">
                {user.displayName?.charAt(0) || user.email?.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          ) : (
            <User className="w-5 h-5 text-muted-foreground" />
          )}
        </button>
      </div>
    </header>
  );
}
