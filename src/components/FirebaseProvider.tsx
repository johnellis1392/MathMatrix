import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User, signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { auth, db } from '../lib/firebase';
import { collection, query, onSnapshot, addDoc, serverTimestamp, setDoc, doc, deleteDoc } from 'firebase/firestore';
import { EquationTemplate } from '../types/math';

interface FirebaseContextType {
  user: User | null;
  loading: boolean;
  equations: EquationTemplate[];
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  saveEquation: (eq: Partial<EquationTemplate>) => Promise<void>;
  deleteEquation: (id: string) => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextType | undefined>(undefined);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [equations, setEquations] = useState<EquationTemplate[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user) {
      setEquations([]);
      return;
    }

    const q = query(collection(db, 'equations'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const eqs = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as EquationTemplate));
      setEquations(eqs);
    });

    return unsubscribe;
  }, [user]);

  const signIn = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const saveEquation = async (eq: Partial<EquationTemplate>) => {
    if (!user) throw new Error('Must be signed in to save');
    
    const eqData = {
      ...eq,
      authorId: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (eq.id) {
      await setDoc(doc(db, 'equations', eq.id), eqData, { merge: true });
    } else {
      await addDoc(collection(db, 'equations'), eqData);
    }
  };

  const deleteEquation = async (id: string) => {
    if (!user) throw new Error('Must be signed in to delete');
    await deleteDoc(doc(db, 'equations', id));
  };

  return (
    <FirebaseContext.Provider value={{ user, loading, equations, signIn, signOut: handleSignOut, saveEquation, deleteEquation }}>
      {children}
    </FirebaseContext.Provider>
  );
};

export const useFirebase = () => {
  const context = useContext(FirebaseContext);
  if (context === undefined) {
    throw new Error('useFirebase must be used within a FirebaseProvider');
  }
  return context;
};
