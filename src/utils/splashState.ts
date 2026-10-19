import { useEffect, useState } from 'react';
import { isNativePlatform } from './platformUtils';

// Estado global de la splash nativa: en web (o si ya terminó) está "lista".
// Sirve para que avisos/modales esperen a que la splash termine antes de mostrarse.
let done = !isNativePlatform();
const listeners = new Set<() => void>();

export const isSplashDone = () => done;

export const markSplashDone = () => {
  if (done) return;
  done = true;
  listeners.forEach(l => l());
  listeners.clear();
};

export const useSplashDone = (): boolean => {
  const [value, setValue] = useState(done);
  useEffect(() => {
    if (done) { setValue(true); return; }
    const l = () => setValue(true);
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);
  return value;
};
