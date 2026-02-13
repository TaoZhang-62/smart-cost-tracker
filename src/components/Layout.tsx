import { ReactNode } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Home, Upload, CheckSquare, BarChart3, Plus } from 'lucide-react'
import styles from './Layout.module.css'

interface LayoutProps {
  children: ReactNode
}

const navItems = [
  { path: '/', icon: Home, label: '首页' },
  { path: '/import', icon: Upload, label: '导入' },
  { path: '/add', icon: Plus, label: '记账', isMain: true },
  { path: '/review', icon: CheckSquare, label: '回顾' },
  { path: '/stats', icon: BarChart3, label: '统计' }
]

export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate()
  const location = useLocation()

  return (
    <div className={styles.layout}>
      <main className={styles.main}>
        {children}
      </main>
      
      <nav className={styles.nav}>
        <div className={styles.navInner}>
          {navItems.map(item => {
            const Icon = item.icon
            const isActive = location.pathname === item.path
            
            return (
              <button
                key={item.path}
                className={`${styles.navItem} ${isActive ? styles.active : ''} ${item.isMain ? styles.mainBtn : ''}`}
                onClick={() => navigate(item.path)}
              >
                {item.isMain ? (
                  <div className={styles.mainIcon}>
                    <Icon size={24} />
                  </div>
                ) : (
                  <>
                    <Icon size={20} />
                    <span>{item.label}</span>
                  </>
                )}
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
