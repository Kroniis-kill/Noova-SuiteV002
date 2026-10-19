import React, { useState, useEffect } from 'react';
import MobileLayout from './MobileLayout';
import DesktopLayout from './DesktopLayout';

import { ViewState } from '../types';

interface LayoutSelectorProps {
  currentView: ViewState;
  setView: (view: ViewState) => void;
  viewLabels: Record<ViewState, string>;
  children: React.ReactNode;
  toggleSidebar: () => void;
  isMobileOpen: boolean;
  setIsMobileOpen: (isOpen: boolean) => void;
}

const LayoutSelector: React.FC<LayoutSelectorProps> = (props) => {
  // Se calcula de forma síncrona para no renderizar un frame vacío (parpadeo) al arrancar.
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 1024);

  useEffect(() => {
    // Initial check
    const checkLayout = () => {
      // Usamos 1024px como punto de quiebre para Desktop completo
      setIsMobile(window.innerWidth < 1024);
    };
    
    checkLayout();

    // Listener
    window.addEventListener('resize', checkLayout);
    return () => window.removeEventListener('resize', checkLayout);
  }, []);

  return (
    <>
      
      {isMobile ? (
        <MobileLayout {...props} />
      ) : (
        <DesktopLayout 
          currentView={props.currentView}
          setView={props.setView}
          viewLabels={props.viewLabels}
        >
          {props.children}
        </DesktopLayout>
      )}
    </>
  );
};

export default LayoutSelector;