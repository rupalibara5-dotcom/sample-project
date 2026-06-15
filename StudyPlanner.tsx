
"use client";

import { useState } from 'react';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  CheckCircle, 
  Flame, 
  Target, 
  TrendingUp, 
  BarChart3, 
  ListTodo, 
  Plus, 
  ChevronRight, 
  Sparkles,
  BookOpen,
  X,
  ArrowRight,
  GraduationCap
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppStore } from '@/lib/store';
import { 
  Bar, 
  BarChart, 
  XAxis, 
  YAxis, 
  Cell 
} from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

export function StudyPlanner({ initialTab = 'schedule' }: { initialTab?: 'schedule' | 'analytics' }) {
  const { profile, updateProfile } = useAppStore();
  const [newSubject, setNewSubject] = useState('');
  const [subjects, setSubjects] = useState<string[]>(profile?.syllabus || []);
  const [isSettingUp, setIsSettingUp] = useState(!profile?.syllabus || profile.syllabus.length === 0);

  const handleAddSubject = () => {
    if (newSubject.trim() && !subjects.includes(newSubject.trim())) {
      setSubjects([...subjects, newSubject.trim()]);
      setNewSubject('');
    }
  };

  const handleRemoveSubject = (index: number) => {
    setSubjects(subjects.filter((_, i) => i !== index));
  };

  const handleSaveSyllabus = () => {
    if (subjects.length > 0) {
      updateProfile({ syllabus: subjects });
      setIsSettingUp(false);
    }
  };

  // Generate a mock schedule based on the student's actual subjects
  const generateDynamicSchedule = () => {
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    const times = ["09:00 AM", "11:30 AM", "02:00 PM", "04:30 PM"];
    
    return days.map(day => ({
      day,
      tasks: subjects.slice(0, 3).map((sub, i) => ({
        title: `${sub}: ${i === 0 ? 'Foundation Concepts' : i === 1 ? 'Deep Dive Revision' : 'Practical Workshop'}`,
        time: times[i % times.length],
        category: sub,
        status: i === 0 ? "Done" : "Pending"
      }))
    }));
  };

  const schedule = subjects.length > 0 ? generateDynamicSchedule() : [];

  const chartData = subjects.map((sub, i) => ({
    day: sub.substring(0, 3),
    hours: 2 + Math.random() * 4,
    score: 70 + Math.random() * 25,
    subject: sub
  }));

  const chartConfig = {
    hours: { label: "Study Hours", color: "hsl(var(--primary))" },
    score: { label: "Quiz Accuracy", color: "hsl(var(--accent))" },
  };

  if (isSettingUp) {
    return (
      <div className="p-6 max-w-xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4">
        <div className="text-center space-y-3">
          <div className="inline-flex p-4 rounded-3xl bg-primary/10 mb-2">
            <GraduationCap className="w-12 h-12 text-primary" />
          </div>
          <h2 className="text-3xl font-bold tracking-tight">Set Your Syllabus</h2>
          <p className="text-sm text-muted-foreground leading-relaxed px-8">
            Tell Saarthi what you're studying. I will build your personalized routine, subject folders, and progress trackers around these topics.
          </p>
        </div>

        <Card className="border-border bg-card shadow-xl rounded-3xl overflow-hidden">
          <CardHeader className="p-6 pb-2">
            <CardTitle className="text-lg">What are your subjects?</CardTitle>
            <CardDescription>Add the subjects or topics from your academic syllabus.</CardDescription>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <div className="flex gap-2">
              <Input 
                placeholder="e.g. Quantum Physics, Marketing..." 
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddSubject()}
                className="bg-secondary/30 h-12 rounded-xl"
              />
              <Button onClick={handleAddSubject} size="icon" className="h-12 w-12 rounded-xl shrink-0">
                <Plus className="w-5 h-5" />
              </Button>
            </div>

            <div className="flex flex-wrap gap-2">
              {subjects.map((sub, i) => (
                <Badge key={i} className="pl-3 pr-1 py-1.5 rounded-full text-sm font-bold bg-secondary text-foreground hover:bg-secondary flex items-center gap-2 border border-border">
                  {sub}
                  <button onClick={() => handleRemoveSubject(i)} className="p-1 hover:bg-destructive/10 rounded-full text-muted-foreground hover:text-destructive transition-colors">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </Badge>
              ))}
              {subjects.length === 0 && (
                <div className="w-full py-8 text-center border-2 border-dashed border-border rounded-2xl opacity-40">
                  <p className="text-xs font-bold uppercase tracking-widest">No subjects added yet</p>
                </div>
              )}
            </div>

            <Button 
              className="w-full h-14 rounded-2xl text-lg font-bold gap-2 shadow-lg shadow-primary/20" 
              disabled={subjects.length === 0}
              onClick={handleSaveSyllabus}
            >
              Generate My Plan <ArrowRight className="w-5 h-5" />
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-8 max-w-4xl mx-auto pb-20">
      <div className="flex justify-between items-start">
        <div className="space-y-1">
          <h2 className="text-3xl font-bold tracking-tight">Academic Routine</h2>
          <p className="text-xs text-muted-foreground uppercase font-black tracking-widest">Personalized for your syllabus</p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setIsSettingUp(true)} className="text-primary font-bold hover:bg-primary/5">
          Edit Syllabus
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Syllabus Load", value: `${subjects.length} Subjects`, icon: BookOpen, color: "text-orange-500", bg: "bg-orange-500/10" },
          { label: "Current Progress", value: "12%", icon: Target, color: "text-primary", bg: "bg-primary/10" },
          { label: "Today's Focus", value: schedule[0]?.tasks[0]?.category || "None", icon: Clock, color: "text-blue-500", bg: "bg-blue-500/10" },
          { label: "Learning Level", value: "B+", icon: TrendingUp, color: "text-accent", bg: "bg-accent/10" },
        ].map((stat, i) => (
          <Card key={i} className="border-border bg-card shadow-sm hover:shadow-md transition-all">
            <CardContent className="p-4 flex flex-col items-center text-center">
              <div className={`${stat.bg} p-2 rounded-xl mb-2`}>
                <stat.icon className={`w-5 h-5 ${stat.color}`} />
              </div>
              <span className="text-lg font-bold tracking-tight truncate w-full">{stat.value}</span>
              <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider">{stat.label}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue={initialTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 bg-secondary/50 p-1 rounded-2xl h-12">
          <TabsTrigger value="schedule" className="rounded-xl data-[state=active]:bg-primary font-bold transition-all">
            <ListTodo className="w-4 h-4 mr-2" /> Daily Routine
          </TabsTrigger>
          <TabsTrigger value="analytics" className="rounded-xl data-[state=active]:bg-primary font-bold transition-all">
            <BarChart3 className="w-4 h-4 mr-2" /> Academic Progress
          </TabsTrigger>
        </TabsList>

        <TabsContent value="schedule" className="mt-6 space-y-6 animate-in fade-in slide-in-from-bottom-2">
          {schedule.map((dayGroup, di) => (
            <div key={di} className="space-y-4">
              <div className="flex items-center gap-4">
                <span className="text-sm font-black text-primary uppercase tracking-[0.2em] whitespace-nowrap">{dayGroup.day}</span>
                <div className="h-px w-full bg-gradient-to-r from-primary/30 to-transparent" />
              </div>
              <div className="grid gap-3">
                {dayGroup.tasks.map((task, i) => (
                  <Card key={i} className={`group border-border hover:border-primary/50 transition-all overflow-hidden ${task.status === 'Done' ? 'bg-secondary/20 opacity-60' : 'bg-card'} shadow-sm rounded-2xl`}>
                    <CardContent className="p-0">
                      <div className="flex">
                        <div className={`w-1.5 ${task.status === 'Done' ? 'bg-accent' : 'bg-primary'} transition-colors duration-500`} />
                        <div className="flex-1 p-4 flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${task.status === 'Done' ? 'bg-accent/10' : 'bg-primary/10'} group-hover:scale-110 transition-transform`}>
                              {task.status === 'Done' ? <CheckCircle className="w-5 h-5 text-accent" /> : <Clock className="w-5 h-5 text-primary" />}
                            </div>
                            <div>
                              <h4 className="font-bold text-sm group-hover:text-primary transition-colors">{task.title}</h4>
                              <div className="flex items-center gap-2 mt-0.5">
                                <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-tight">{task.time}</p>
                                <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
                                <Badge variant="ghost" className="h-4 px-1.5 text-[8px] uppercase font-black tracking-widest bg-muted/50 text-muted-foreground">{task.category}</Badge>
                              </div>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="analytics" className="mt-6 space-y-6 animate-in fade-in slide-in-from-bottom-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="border-border bg-card shadow-lg rounded-2xl overflow-hidden">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Clock className="w-4 h-4 text-primary" />
                  Syllabus Focus
                </CardTitle>
                <CardDescription>Estimated hours spent per subject this week</CardDescription>
              </CardHeader>
              <CardContent className="pt-0 px-2">
                <ChartContainer config={chartConfig} className="h-[250px] w-full">
                  <BarChart data={chartData}>
                    <XAxis dataKey="day" stroke="#888888" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="#888888" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}h`} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="hours" radius={[6, 6, 0, 0]} fill="var(--color-hours)">
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fillOpacity={0.8 + (entry.hours / 10)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card className="border-border bg-card shadow-lg rounded-2xl overflow-hidden">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-accent" />
                  Mastery Levels
                </CardTitle>
                <CardDescription>Accuracy achieved in quizzes across syllabus</CardDescription>
              </CardHeader>
              <CardContent className="pt-0 px-2">
                <ChartContainer config={chartConfig} className="h-[250px] w-full">
                  <BarChart data={chartData}>
                    <XAxis dataKey="day" stroke="#888888" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="#888888" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}%`} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="score" radius={[6, 6, 0, 0]} fill="var(--color-score)" />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>
          </div>

          <Card className="border-primary/20 bg-primary/5 rounded-3xl overflow-hidden shadow-inner">
            <CardHeader className="flex flex-row items-center gap-4 p-6">
              <div className="bg-primary/20 p-3 rounded-2xl shadow-lg shadow-primary/10">
                <Sparkles className="w-6 h-6 text-primary" />
              </div>
              <div>
                <CardTitle className="text-xl">Syllabus Insights</CardTitle>
                <CardDescription>Personalized tips for your subjects</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 p-6 pt-0">
              <div className="p-5 bg-card border border-border rounded-2xl shadow-sm">
                <p className="text-sm leading-relaxed">
                  I've detected you have <span className="font-bold text-primary">{subjects.length} subjects</span> in your current syllabus. I recommend focusing on the most complex one during your peak alertness hours.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
