import React from 'react';

export default function AppHeader({ user, showBack, onBack, onLogout }) {
  return (
    <header className="app-header">
      <div className="app-header-left">
        {showBack && (
          <button className="header-back" type="button" onClick={onBack}>
            <span aria-hidden="true">←</span> Back
          </button>
        )}
        <div className="header-brand">
          <span className="header-brand-mark">FH</span>
          <strong>Fashion Hub</strong>
        </div>
      </div>
      <div className="header-user">
        <span className="header-avatar">
          {(user?.name || user?.email || 'U').charAt(0).toUpperCase()}
        </span>
        <span className="header-user-name">{user?.name || user?.email || 'Member'}</span>
        <button className="header-logout" type="button" onClick={onLogout}>
          Log out
        </button>
      </div>
    </header>
  );
}
