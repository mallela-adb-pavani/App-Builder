import React, { useState } from 'react';
import AuthForm from './AuthForm';
import AppHeader from './AppHeader';
import ProductListPage from './ProductListPage';
import ProductDetailPage from './ProductDetailPage';
import {
  clearAuthSession,
  getAuthToken,
  getStoredUser
} from '../services/authStorage';

export default function App() {
  const [user, setUser] = useState(() => getStoredUser());
  const [isAuthenticated, setIsAuthenticated] = useState(() => Boolean(getAuthToken()));
  const [selectedSku, setSelectedSku] = useState('');

  function handleAuthenticated(loggedInUser) {
    setUser(loggedInUser || getStoredUser());
    setIsAuthenticated(true);
    setSelectedSku('');
  }

  function handleLogout() {
    clearAuthSession();
    setUser(null);
    setIsAuthenticated(false);
    setSelectedSku('');
  }

  if (!isAuthenticated) {
    return (
      <main className="auth-shell">
        <AuthForm onAuthenticated={handleAuthenticated} />
      </main>
    );
  }

  return (
    <main className="app-shell">
      <AppHeader
        user={user}
        showBack={Boolean(selectedSku)}
        onBack={() => setSelectedSku('')}
        onLogout={handleLogout}
      />

      {selectedSku ? (
        <ProductDetailPage
          sku={selectedSku}
          onBack={() => setSelectedSku('')}
        />
      ) : (
        <ProductListPage onSelectProduct={(sku) => setSelectedSku(sku)} />
      )}
    </main>
  );
}