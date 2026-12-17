import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import Classroom from './Classroom.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Classroom />
  </StrictMode>
);

