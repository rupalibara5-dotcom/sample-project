"use client";

import { useState, useEffect } from 'react';
import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  query, 
  orderBy, 
  onSnapshot,
  where,
  updateDoc
} from 'firebase/firestore';
import { useUser, useFirestore } from '@/firebase';

export type UserProfile = {
  displayName: string;
  email: string;
  photoURL?: string;
  createdAt: number;
  syllabus?: string[]; // Array of subject names
};

export type Folder = {
  id: string;
  name: string;
  userId: string;
  createdAt: number;
};

export type Note = {
  id: string;
  title: string;
  content: string;
  folderId: string;
  isFavorite: boolean;
  isDeleted: boolean;
  updatedAt: number;
  userId: string;
};

export type AIMessage = {
  id: string;
  role: 'user' | 'ai';
  content: string;
  type: 'chat' | 'voice' | 'analysis';
  timestamp: number;
  userId: string;
};

export function useAppStore() {
  const { user } = useUser();
  const firestore = useFirestore();
  const [notes, setNotes] = useState<Note[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [chatHistory, setChatHistory] = useState<AIMessage[]>([]);
  const [voiceHistory, setVoiceHistory] = useState<AIMessage[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updateOnlineStatus = () => setIsOffline(!navigator.onLine);
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    updateOnlineStatus();

    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, []);

  useEffect(() => {
    if (!user || !firestore) {
      const savedNotes = localStorage.getItem('saarthi_notes');
      if (savedNotes) setNotes(JSON.parse(savedNotes));
      
      const savedFolders = localStorage.getItem('saarthi_folders');
      if (savedFolders) setFolders(JSON.parse(savedFolders));

      const savedChat = localStorage.getItem('saarthi_chat_history');
      if (savedChat) setChatHistory(JSON.parse(savedChat));
      
      const savedVoice = localStorage.getItem('saarthi_voice_history');
      if (savedVoice) setVoiceHistory(JSON.parse(savedVoice));

      const savedProfile = localStorage.getItem('saarthi_profile');
      if (savedProfile) {
        setProfile(JSON.parse(savedProfile));
      } else {
        setProfile({
          displayName: 'Guest Student',
          email: 'guest@saarthi.ai',
          createdAt: Date.now(),
          syllabus: []
        });
      }
      return;
    }

    const profileRef = doc(firestore, 'users', user.uid);
    const unsubscribeProfile = onSnapshot(profileRef, (snapshot) => {
      if (snapshot.exists()) {
        setProfile(snapshot.data() as UserProfile);
      } else {
        const initialProfile: UserProfile = {
          displayName: user.displayName || 'New Student',
          email: user.email || '',
          photoURL: user.photoURL || '',
          createdAt: Date.now(),
          syllabus: []
        };
        setDoc(profileRef, initialProfile);
        setProfile(initialProfile);
      }
    });

    const foldersRef = collection(firestore, 'users', user.uid, 'folders');
    const foldersQuery = query(foldersRef, orderBy('createdAt', 'asc'));
    const unsubscribeFolders = onSnapshot(foldersQuery, (snapshot) => {
      setFolders(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })) as Folder[]);
    });

    const notesRef = collection(firestore, 'users', user.uid, 'notes');
    const notesQuery = query(notesRef, orderBy('updatedAt', 'desc'));
    const unsubscribeNotes = onSnapshot(notesQuery, (snapshot) => {
      setNotes(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })) as Note[]);
    });

    const convRef = collection(firestore, 'users', user.uid, 'conversations');
    const chatQuery = query(convRef, where('type', 'in', ['chat', 'analysis']), orderBy('timestamp', 'asc'));
    const unsubscribeChat = onSnapshot(chatQuery, (snapshot) => {
      setChatHistory(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })) as AIMessage[]);
    });

    const voiceQuery = query(convRef, where('type', '==', 'voice'), orderBy('timestamp', 'asc'));
    const unsubscribeVoice = onSnapshot(voiceQuery, (snapshot) => {
      setVoiceHistory(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })) as AIMessage[]);
    });

    return () => {
      unsubscribeProfile();
      unsubscribeFolders();
      unsubscribeNotes();
      unsubscribeChat();
      unsubscribeVoice();
    };
  }, [firestore, user]);

  const updateProfile = (data: Partial<UserProfile>) => {
    const newProfile = { ...profile, ...data } as UserProfile;
    setProfile(newProfile);
    if (user && firestore) {
      setDoc(doc(firestore, 'users', user.uid), newProfile, { merge: true });
    } else {
      localStorage.setItem('saarthi_profile', JSON.stringify(newProfile));
    }

    if (data.syllabus) {
      data.syllabus.forEach(subject => {
        const existing = folders.find(f => f.name.toLowerCase() === subject.toLowerCase());
        if (!existing) {
          addFolder(subject);
        }
      });
    }
  };

  const addFolder = (name: string) => {
    const id = name.toLowerCase().replace(/\s+/g, '-');
    const createdAt = Date.now();
    if (user && firestore) {
      setDoc(doc(firestore, 'users', user.uid, 'folders', id), { id, name, userId: user.uid, createdAt });
    } else {
      const updated = [...folders, { id, name, userId: 'guest', createdAt }];
      setFolders(updated);
      localStorage.setItem('saarthi_folders', JSON.stringify(updated));
    }
  };

  const deleteFolder = (id: string) => {
    if (user && firestore) {
      deleteDoc(doc(firestore, 'users', user.uid, 'folders', id));
    } else {
      const updated = folders.filter(f => f.id !== id);
      setFolders(updated);
      localStorage.setItem('saarthi_folders', JSON.stringify(updated));
    }
  };

  const addNote = (noteData: Omit<Note, 'id' | 'updatedAt' | 'userId' | 'isFavorite' | 'isDeleted'>) => {
    const id = Math.random().toString(36).substr(2, 9);
    const updatedAt = Date.now();
    const newNote = { 
      ...noteData, 
      id, 
      updatedAt, 
      userId: user?.uid || 'guest', 
      isFavorite: false, 
      isDeleted: false 
    };

    if (user && firestore) {
      setDoc(doc(firestore, 'users', user.uid, 'notes', id), newNote);
    } else {
      const updated = [newNote, ...notes];
      setNotes(updated);
      localStorage.setItem('saarthi_notes', JSON.stringify(updated));
    }
  };

  const updateNote = (id: string, data: Partial<Note>) => {
    const updatedAt = Date.now();
    if (user && firestore) {
      updateDoc(doc(firestore, 'users', user.uid, 'notes', id), { ...data, updatedAt });
    } else {
      const updated = notes.map(n => n.id === id ? { ...n, ...data, updatedAt } : n);
      setNotes(updated);
      localStorage.setItem('saarthi_notes', JSON.stringify(updated));
    }
  };

  const deleteNotePermanently = (id: string) => {
    if (user && firestore) {
      deleteDoc(doc(firestore, 'users', user.uid, 'notes', id));
    } else {
      const updated = notes.filter(n => n.id !== id);
      setNotes(updated);
      localStorage.setItem('saarthi_notes', JSON.stringify(updated));
    }
  };

  const addMessage = (role: 'user' | 'ai', content: string, type: 'chat' | 'voice' | 'analysis') => {
    const id = Math.random().toString(36).substr(2, 9);
    const timestamp = Date.now();
    if (user && firestore) {
      setDoc(doc(firestore, 'users', user.uid, 'conversations', id), {
        id, role, content, type, timestamp, userId: user.uid
      });
    } else {
      const newMessage: AIMessage = { id, role, content, type, timestamp, userId: 'guest' };
      if (type === 'chat' || type === 'analysis') {
        const updated = [...chatHistory, newMessage];
        setChatHistory(updated);
        localStorage.setItem('saarthi_chat_history', JSON.stringify(updated));
      } else if (type === 'voice') {
        const updated = [...voiceHistory, newMessage];
        setVoiceHistory(updated);
        localStorage.setItem('saarthi_voice_history', JSON.stringify(updated));
      }
    }
  };

  return {
    notes,
    folders,
    chatHistory,
    voiceHistory,
    profile,
    isOffline,
    updateProfile,
    addFolder,
    deleteFolder,
    addNote,
    updateNote,
    deleteNotePermanently,
    addMessage,
  };
}
