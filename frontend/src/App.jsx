import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'

import Home from './pages/public/Home'
import Login from './pages/public/Login'
import Register from './pages/public/Register'
import RegisterEmployee from './pages/public/RegisterEmployee'
import Catalog from './pages/public/Catalog'

import CEODashboard from './pages/ceo/Dashboard'
import CEOProjects from './pages/ceo/Projects'
import CEOTeam from './pages/ceo/Team'
import CEOClients from './pages/ceo/Clients'
import CEOSalary from './pages/ceo/Salary'
import CEOAttendance from './pages/ceo/Attendance'
import CEOInquiries from './pages/ceo/Inquiries'
import CEOPayments from './pages/ceo/Payments'
import CEOEmail from './pages/ceo/Email'
import CEOEstimator from './pages/ceo/Estimator'

import TeamDashboard from './pages/team/Dashboard'
import TeamProjects from './pages/team/Projects'
import TeamAttendance from './pages/team/Attendance'
import TeamSalary from './pages/team/Salary'

import ClientDashboard from './pages/client/Dashboard'
import ClientProjects from './pages/client/Projects'
import ClientPayments from './pages/client/Payments'

import Chat from './pages/shared/Chat'
import TeamInquiries from './pages/team/Inquiries'

function Protected({ children, roles }) {
  const { user, loading } = useAuth()
  if (loading) return (
    <div style={{ display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',background:'var(--bg)',flexDirection:'column',gap:16 }}>
      <div className="spinner" />
      <div style={{ fontFamily:"'Cinzel',serif",fontSize:'0.8rem',color:'var(--text3)',letterSpacing:'0.14em' }}>ARVIKA TECH</div>
    </div>
  )
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />
  return children
}

export default function App() {
  const { user } = useAuth()
  const dash = user ? (user.role==='CEO'?'/ceo':user.role==='CLIENT'?'/client':'/team') : '/login'
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/catalog" element={<Catalog />} />
      <Route path="/login" element={user ? <Navigate to={dash} /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to={dash} /> : <Register />} />
      <Route path="/register-employee" element={<RegisterEmployee />} />

      <Route path="/ceo" element={<Protected roles={['CEO']}><CEODashboard /></Protected>} />
      <Route path="/ceo/projects" element={<Protected roles={['CEO']}><CEOProjects /></Protected>} />
      <Route path="/ceo/team" element={<Protected roles={['CEO']}><CEOTeam /></Protected>} />
      <Route path="/ceo/clients" element={<Protected roles={['CEO']}><CEOClients /></Protected>} />
      <Route path="/ceo/salary" element={<Protected roles={['CEO']}><CEOSalary /></Protected>} />
      <Route path="/ceo/attendance" element={<Protected roles={['CEO']}><CEOAttendance /></Protected>} />
      <Route path="/ceo/inquiries" element={<Protected roles={['CEO']}><CEOInquiries /></Protected>} />
      <Route path="/ceo/payments" element={<Protected roles={['CEO']}><CEOPayments /></Protected>} />
      <Route path="/ceo/chat" element={<Protected roles={['CEO']}><Chat /></Protected>} />
      <Route path="/ceo/estimator" element={<Protected roles={['CEO']}><CEOEstimator /></Protected>} />
      <Route path="/ceo/email" element={<Protected roles={['CEO']}><CEOEmail /></Protected>} />
      <Route path="/ceo/email/:id" element={<Protected roles={['CEO']}><CEOEmail /></Protected>} />

      <Route path="/team" element={<Protected roles={['TEAM','HR']}><TeamDashboard /></Protected>} />
      <Route path="/team/projects" element={<Protected roles={['TEAM','HR']}><TeamProjects /></Protected>} />
      <Route path="/team/attendance" element={<Protected roles={['TEAM','HR']}><TeamAttendance /></Protected>} />
      <Route path="/team/salary" element={<Protected roles={['TEAM','HR']}><TeamSalary /></Protected>} />
      <Route path="/team/chat" element={<Protected roles={['TEAM','HR']}><Chat /></Protected>} />
      <Route path="/team/inquiries" element={<Protected roles={['TEAM','HR']}><TeamInquiries /></Protected>} />

      <Route path="/client" element={<Protected roles={['CLIENT']}><ClientDashboard /></Protected>} />
      <Route path="/client/projects" element={<Protected roles={['CLIENT']}><ClientProjects /></Protected>} />
      <Route path="/client/payments" element={<Protected roles={['CLIENT']}><ClientPayments /></Protected>} />
      <Route path="/client/chat" element={<Protected roles={['CLIENT']}><Chat /></Protected>} />

      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  )
}
