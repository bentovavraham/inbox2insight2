
import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link, NavLink } from 'react-router-dom'
import Onboarding from './pages/Onboarding.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Document from './pages/Document.jsx'
import Settings from './pages/Settings.jsx'
import './styles.css'

function Layout() {
  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">Inbox2Insight</div>
        <nav className="nav">
          <NavLink to="/" end>Onboarding</NavLink>
          <NavLink to="/dashboard">Inbox</NavLink>
          <NavLink to="/settings">Settings</NavLink>
          <a className="cta" href="https://automatelever.com" target="_blank">Automate Lever</a>
        </nav>
      </header>
      <main className="container">
        <Routes>
          <Route path="/" element={<Onboarding />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/doc/:id" element={<Document />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </main>
      <footer className="foot">© {new Date().getFullYear()} Automate Lever — Inbox2Insight</footer>
    </div>
  )
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <Layout />
  </BrowserRouter>
)
