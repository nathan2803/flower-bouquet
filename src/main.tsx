import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './app.css';
import { takePrivateLink } from './replies/api';

const openPrivateLink = () =>
  takePrivateLink(() =>
    window.confirm('Read your replies in this browser?\n\nContinue only if you copied this private link yourself. Gifts you make here will send their replies to it.'),
  );
openPrivateLink();
// Pasting the link into a tab already on the maker changes only the part after #.
window.addEventListener('hashchange', () => {
  if (openPrivateLink()) window.location.reload();
});

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
