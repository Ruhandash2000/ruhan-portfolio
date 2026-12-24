import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

/* Load stylesheets in cascade order: tokens -> preloader -> page sections -> responsive overrides */
import './styles/tokens.css';
import './styles/preloader.css';
import './styles/sections.css';
import './styles/responsive.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
