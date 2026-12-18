import React from 'react';
import ReactDOM from 'react-dom/client';
import '../styles/tokens.css';
import '../index.css';
import DesignSystemLab from './DesignSystemLab';

// Solo desarrollo: `npm run design:lab` → http://localhost:8080/design-system.html
ReactDOM.createRoot(document.getElementById('root')!).render(<DesignSystemLab />);
