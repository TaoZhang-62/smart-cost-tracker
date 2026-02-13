import { useState, useEffect } from 'react'
import { format, startOfMonth, endOfMonth, startOfDay, endOfDay } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { TrendingDown, TrendingUp, RefreshCw, Calendar, ChevronRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { getTransactionsByDateRange, getCategories } from '../db'
import type { Transaction, Category } from '../types'
import TransactionItem from '../components/TransactionItem'
import styles from './HomePage.module.css'

export default function HomePage() {
  const navigate = useNavigate()
  const [todayTransactions, setTodayTransactions] = useState<Transaction[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [monthStats, setMonthStats] = useState({
    expense: 0,
    income: 0,
    refund: 0
  })
  const [todayStats, setTodayStats] = useState({
    expense: 0,
    income: 0,
    count: 0
  })
  const [unreviewedCount, setUnreviewedCount] = useState(0)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    const cats = await getCategories()
    setCategories(cats)

    const today = new Date()
    const todayStart = startOfDay(today)
    const todayEnd = endOfDay(today)
    const monthStart = startOfMonth(today)
    const monthEnd = endOfMonth(today)

    // 今日交易
    const todayTxs = await getTransactionsByDateRange(todayStart, todayEnd)
    setTodayTransactions(todayTxs)

    // 今日统计
    const todayExpense = todayTxs.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0)
    const todayIncome = todayTxs.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0)
    setTodayStats({
      expense: todayExpense,
      income: todayIncome,
      count: todayTxs.length
    })

    // 未审核数量
    setUnreviewedCount(todayTxs.filter(t => !t.isReviewed).length)

    // 本月统计
    const monthTxs = await getTransactionsByDateRange(monthStart, monthEnd)
    const monthExpense = monthTxs.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0)
    const monthIncome = monthTxs.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0)
    const monthRefund = monthTxs.filter(t => t.type === 'refund').reduce((sum, t) => sum + t.amount, 0)
    setMonthStats({
      expense: monthExpense,
      income: monthIncome,
      refund: monthRefund
    })
  }

  const getCategoryInfo = (categoryId: string) => {
    return categories.find(c => c.id === categoryId) || { name: '其他', icon: '📦', color: '#64748b' }
  }

  return (
    <div className={styles.page}>
      {/* 头部 */}
      <header className={styles.header}>
        <div>
          <p className={styles.greeting}>👋 今天好</p>
          <h1 className={styles.date}>
            {format(new Date(), 'M月d日 EEEE', { locale: zhCN })}
          </h1>
        </div>
        <button className={styles.calendarBtn} onClick={() => navigate('/review')}>
          <Calendar size={20} />
        </button>
      </header>

      {/* 本月概览卡片 */}
      <section className={styles.overviewCard}>
        <h2 className={styles.cardTitle}>
          {format(new Date(), 'yyyy年M月')} 概览
        </h2>
        <div className={styles.statsGrid}>
          <div className={styles.statItem}>
            <div className={styles.statIcon} style={{ background: 'var(--gradient-danger)' }}>
              <TrendingDown size={18} />
            </div>
            <div className={styles.statInfo}>
              <span className={styles.statLabel}>支出</span>
              <span className={styles.statValue}>¥{monthStats.expense.toFixed(2)}</span>
            </div>
          </div>
          <div className={styles.statItem}>
            <div className={styles.statIcon} style={{ background: 'var(--gradient-success)' }}>
              <TrendingUp size={18} />
            </div>
            <div className={styles.statInfo}>
              <span className={styles.statLabel}>收入</span>
              <span className={styles.statValue}>¥{monthStats.income.toFixed(2)}</span>
            </div>
          </div>
          <div className={styles.statItem}>
            <div className={styles.statIcon} style={{ background: 'var(--gradient-secondary)' }}>
              <RefreshCw size={18} />
            </div>
            <div className={styles.statInfo}>
              <span className={styles.statLabel}>退款</span>
              <span className={styles.statValue}>¥{monthStats.refund.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </section>

      {/* 今日汇总 */}
      <section className={styles.todaySummary}>
        <div className={styles.todayHeader}>
          <h2>今日账单</h2>
          {unreviewedCount > 0 && (
            <button 
              className={styles.reviewBtn}
              onClick={() => navigate('/review')}
            >
              {unreviewedCount} 笔待审核
              <ChevronRight size={16} />
            </button>
          )}
        </div>
        
        <div className={styles.todayStats}>
          <div className={styles.todayStat}>
            <span className={styles.todayStatLabel}>支出</span>
            <span className={styles.todayStatValue} style={{ color: 'var(--accent-danger)' }}>
              -¥{todayStats.expense.toFixed(2)}
            </span>
          </div>
          <div className={styles.todayStatDivider} />
          <div className={styles.todayStat}>
            <span className={styles.todayStatLabel}>收入</span>
            <span className={styles.todayStatValue} style={{ color: 'var(--accent-success)' }}>
              +¥{todayStats.income.toFixed(2)}
            </span>
          </div>
          <div className={styles.todayStatDivider} />
          <div className={styles.todayStat}>
            <span className={styles.todayStatLabel}>笔数</span>
            <span className={styles.todayStatValue}>{todayStats.count}</span>
          </div>
        </div>
      </section>

      {/* 今日交易列表 */}
      <section className={styles.transactionList}>
        {todayTransactions.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>📝</div>
            <p>今天还没有记录</p>
            <button 
              className={styles.addBtn}
              onClick={() => navigate('/add')}
            >
              开始记账
            </button>
          </div>
        ) : (
          <div className={styles.transactions}>
            {todayTransactions.slice(0, 5).map((tx, index) => (
              <TransactionItem
                key={tx.id}
                transaction={tx}
                category={getCategoryInfo(tx.categoryId)}
                style={{ animationDelay: `${index * 0.05}s` }}
                onClick={() => navigate('/review')}
              />
            ))}
            {todayTransactions.length > 5 && (
              <button 
                className={styles.viewMoreBtn}
                onClick={() => navigate('/review')}
              >
                查看全部 {todayTransactions.length} 笔
                <ChevronRight size={16} />
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  )
}
