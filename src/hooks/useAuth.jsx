import { useContext } from 'react';
import { Context } from '../context/createContext.jsx';

export const useAuth = () => {
  const context = useContext(Context);

  if (!context) {
    throw new Error('useAuth must be used within an AppProvider');
  }

  return context;
};