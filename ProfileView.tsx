
"use client";

import { useState } from 'react';
import { useUser, useAuth } from '@/firebase';
import { signOut } from 'firebase/auth';
import { User, Mail, LogOut, Shield, Settings, Bell, BookOpen, UserCircle, Check } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { useAppStore } from '@/lib/store';
import { useToast } from '@/hooks/use-toast';

export function ProfileView() {
  const { user } = useUser();
  const auth = useAuth();
  const { notes, chatHistory, voiceHistory, profile, updateProfile } = useAppStore();
  const { toast } = useToast();

  const [editName, setEditName] = useState(profile?.displayName || '');
  const [editEmail, setEditEmail] = useState(profile?.email || '');
  const [isEditing, setIsEditing] = useState(false);

  const handleSignOut = async () => {
    if (!auth) return;
    await signOut(auth);
  };

  const handleSaveProfile = () => {
    updateProfile({
      displayName: editName,
      email: editEmail
    });
    setIsEditing(false);
    toast({
      title: "Profile Updated",
      description: "Your personal information has been successfully saved.",
    });
  };

  return (
    <div className="p-4 md:p-8 space-y-8 max-w-2xl mx-auto pb-24">
      <div className="text-center space-y-4">
        <div className="relative inline-block">
          <Avatar className="w-24 h-24 border-4 border-primary/20 shadow-2xl">
            <AvatarImage src={user?.photoURL || ''} />
            <AvatarFallback className="bg-primary text-white text-2xl font-bold">
              {profile?.displayName?.charAt(0) || profile?.email?.charAt(0).toUpperCase() || 'S'}
            </AvatarFallback>
          </Avatar>
          {user && (
            <div className="absolute bottom-0 right-0 bg-accent p-1.5 rounded-full border-2 border-background">
              <Shield className="w-3 h-3 text-white" />
            </div>
          )}
        </div>
        <div>
          <h2 className="text-2xl font-bold">{profile?.displayName || 'Saarthi Student'}</h2>
          <p className="text-sm text-muted-foreground flex items-center justify-center gap-2">
            <Mail className="w-3 h-3" /> {profile?.email || 'guest@saarthi.ai'}
          </p>
        </div>
        <div className="flex justify-center gap-2">
          {user ? (
            <>
              <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">Synced Account</Badge>
              <Badge variant="outline" className="border-accent/20 text-accent">Cloud Storage Active</Badge>
            </>
          ) : (
            <>
              <Badge variant="outline" className="text-muted-foreground">Guest Mode</Badge>
              <Badge variant="secondary" className="bg-muted text-muted-foreground">Local Storage Only</Badge>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <Card className="border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Account Settings</CardTitle>
            <CardDescription>Manage your study profile and preferences</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Dialog open={isEditing} onOpenChange={setIsEditing}>
                <DialogTrigger asChild>
                  <button className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-muted/50 transition-colors text-left group">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-secondary text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                        <UserCircle className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-bold">Personal Information</p>
                        <p className="text-[10px] text-muted-foreground">Update your name and email</p>
                      </div>
                    </div>
                  </button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px] bg-card border-border">
                  <DialogHeader>
                    <DialogTitle>Edit Profile</DialogTitle>
                    <DialogDescription>
                      Make changes to your profile information here. Click save when you're done.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Display Name</label>
                      <Input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="Your Name"
                        className="bg-secondary/30"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Email Address</label>
                      <Input
                        value={editEmail}
                        onChange={(e) => setEditEmail(e.target.value)}
                        placeholder="your@email.com"
                        className="bg-secondary/30"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button onClick={handleSaveProfile} className="w-full gap-2">
                      <Check className="w-4 h-4" /> Save Changes
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              {[
                { label: 'Notifications', icon: Bell, desc: 'Study reminders and alerts' },
                { label: 'Privacy & Security', icon: Shield, desc: 'Password and session' },
                { label: 'App Settings', icon: Settings, desc: 'Theme and language' },
              ].map((item, i) => (
                <button 
                  key={i} 
                  className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-muted/50 transition-colors text-left group"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-secondary text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                      <item.icon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-bold">{item.label}</p>
                      <p className="text-[10px] text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
            
            {user && (
              <>
                <Separator className="bg-border" />
                <Button 
                  variant="destructive" 
                  className="w-full h-12 rounded-xl gap-2 font-bold bg-destructive/10 text-destructive hover:bg-destructive hover:text-white transition-all border border-destructive/20"
                  onClick={handleSignOut}
                >
                  <LogOut className="w-4 h-4" /> Sign Out
                </Button>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" />
              Learning Statistics
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-card border border-border rounded-2xl text-center">
              <p className="text-2xl font-black text-primary">{notes.length}</p>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Notes Created</p>
            </div>
            <div className="p-4 bg-card border border-border rounded-2xl text-center">
              <p className="text-2xl font-black text-accent">{chatHistory.length + voiceHistory.length}</p>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">AI Queries</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
