import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Login from './pages/Login'
import Register from './pages/Register'
import Home from './pages/Home'
import Me from './pages/Me'
import Shop from './pages/Shop'
import Cart from './pages/Cart'
import Orders from './pages/Orders'
import Profile from './pages/Profile'
import Recharge from './pages/Recharge'
import Transfer from './pages/Transfer'
import AssetLogs from './pages/AssetLogs'
import AssetCenter from './pages/AssetCenter'
import Shared from './pages/Shared'
import Rewards from './pages/Rewards'
import ShopApply from './pages/ShopApply'
import PasswordSettings from './pages/PasswordSettings'
import Promotion from './pages/Promotion'
import Announcements from './pages/Announcements'
import Messages from './pages/Messages'
import Feedback from './pages/Feedback'
import Admin from './pages/Admin'

export default function App() {
  const { user, loading } = useAuth()

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-slate-400">加载中…</div>
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route path="/home" element={<Home />} />
      <Route path="/shop" element={<Shop />} />
      <Route path="/cart" element={<Cart />} />
      <Route path="/me" element={<Me />} />
      <Route path="/orders" element={<Orders />} />
      <Route path="/orders/:id" element={<Orders />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/recharge" element={<Recharge />} />
      <Route path="/transfer" element={<Transfer />} />
      <Route path="/asset-logs" element={<AssetLogs />} />
      <Route path="/asset-center" element={<AssetCenter />} />
      <Route path="/shared" element={<Shared />} />
      <Route path="/rewards" element={<Rewards />} />
      <Route path="/shop-apply" element={<ShopApply />} />
      <Route path="/login-password" element={<PasswordSettings kind="login" />} />
      <Route path="/secondary-password" element={<PasswordSettings kind="secondary" />} />
      <Route path="/promotion" element={<Promotion />} />
      <Route path="/announcements" element={<Announcements />} />
      <Route path="/announcements/:id" element={<Announcements />} />
      <Route path="/messages" element={<Messages />} />
      <Route path="/messages/:id" element={<Messages />} />
      <Route path="/feedback" element={<Feedback />} />
      <Route path="/admin" element={user.role === 'admin' ? <Admin /> : <Navigate to="/home" replace />} />
      <Route path="*" element={<Navigate to={user.role === 'admin' ? '/admin' : '/home'} replace />} />
    </Routes>
  )
}
