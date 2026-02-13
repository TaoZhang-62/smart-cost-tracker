import { useState, useEffect } from 'react'
import { format, startOfMonth, endOfMonth, subMonths, addMonths } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, TrendingDown, TrendingUp, PieChart } from 'lucide-react'
import { PieChart as RechartsPie, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts'
import { getTransactionsByDateRange, getCategories } from '../db'
import type { Transaction, Category } from '../types'
import styles from './StatsPage.module.css'

export default function StatsPage() {
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [activeTab, setActiveTab] = useState<'expense' | 'income'>('expense')

  useEffect(() => {
    loadData()
  }, [currentMonth])

  async function loadData() {
    const cats = await getCategories()
    setCategories(cats)

    const start = startOfMonth(currentMonth)
    const end = endOfMonth(currentMonth)
    const txs = await getTransactionsByDateRange(start, end)
    setTransactions(txs)
  }

  const goPrevMonth = () => setCurrentMonth(subMonths(currentMonth, 1))
  const goNextMonth = () => setCurrentMonth(addMonths(currentMonth, 1))
  const isCurrentMonth = format(currentMonth, 'yyyy-MM') === format(new Date(), 'yyyy-MM')

  // 统计数据
  const expenseTransactions = transactions.filter(t => t.type === 'expense')
  const incomeTransactions = transactions.filter(t => t.type === 'income')
  const refundTransactions = transactions.filter(t => t.type === 'refund')

  const totalExpense = expenseTransactions.reduce((sum, t) => sum + t.amount, 0)
  const totalIncome = incomeTransactions.reduce((sum, t) => sum + t.amount, 0)
  const totalRefund = refundTransactions.reduce((sum, t) => sum + t.amount, 0)
  const netAmount = totalIncome + totalRefund - totalExpense

  // 分类统计
  const categoryStats = categories.map(cat => {
    const catTxs = (activeTab === 'expense' ? expenseTransactions : incomeTransactions)
      .filter(t => t.categoryId === cat.id)
    const amount = catTxs.reduce((sum, t) => sum + t.amount, 0)
    return {
      ...cat,
      amount,
      count: catTxs.length,
      percentage: 0
    }
  }).filter(c => c.amount > 0)
    .sort((a, b) => b.amount - a.amount)

  const totalForTab = activeTab === 'expense' ? totalExpense : totalIncome
  categoryStats.forEach(c => {
    c.percentage = totalForTab > 0 ? (c.amount / totalForTab) * 100 : 0
  })

  // 每日统计（用于柱状图）
  const dailyStats: Record<string, number> = {}
  const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate()
  
  for (let i = 1; i <= daysInMonth; i++) {
    dailyStats[String(i)] = 0
  }
  
  expenseTransactions.forEach(t => {
    const day = new Date(t.date).getDate()
    dailyStats[String(day)] = (dailyStats[String(day)] || 0) + t.amount
  })

  const dailyChartData = Object.entries(dailyStats).map(([day, amount]) => ({
    day: Number(day),
    amount
  }))

  // 饼图颜色
  const COLORS = categoryStats.map(c => c.color)

  return (
    <div className={styles.page}>
      {/* 月份导航 */}
      <header className={styles.header}>
        <button className={styles.navBtn} onClick={goPrevMonth}>
          <ChevronLeft size={24} />
        </button>
        <div className={styles.monthInfo}>
          <h1>{format(currentMonth, 'yyyy年M月', { locale: zhCN })}</h1>
        </div>
        <button 
          className={styles.navBtn} 
          onClick={goNextMonth}
          disabled={isCurrentMonth}
        >
          <ChevronRight size={24} />
        </button>
      </header>

      {/* 总览卡片 */}
      <section className={styles.overviewCards}>
        <div className={styles.overviewCard}>
          <div className={styles.cardIcon} style={{ background: 'var(--gradient-danger)' }}>
            <TrendingDown size={20} />
          </div>
          <div className={styles.cardContent}>
            <span className={styles.cardLabel}>总支出</span>
            <span className={styles.cardValue}>¥{totalExpense.toFixed(2)}</span>
          </div>
        </div>
        <div className={styles.overviewCard}>
          <div className={styles.cardIcon} style={{ background: 'var(--gradient-success)' }}>
            <TrendingUp size={20} />
          </div>
          <div className={styles.cardContent}>
            <span className={styles.cardLabel}>总收入</span>
            <span className={styles.cardValue}>¥{totalIncome.toFixed(2)}</span>
          </div>
        </div>
      </section>

      {/* 结余 */}
      <div className={styles.netAmount}>
        <span>月结余</span>
        <span style={{ color: netAmount >= 0 ? 'var(--accent-success)' : 'var(--accent-danger)' }}>
          {netAmount >= 0 ? '+' : ''}¥{netAmount.toFixed(2)}
        </span>
      </div>

      {/* 每日支出趋势 */}
      <section className={styles.chartSection}>
        <h2 className={styles.sectionTitle}>
          <PieChart size={18} />
          每日支出趋势
        </h2>
        <div className={styles.barChart}>
          <ResponsiveContainer width="100%" height={150}>
            <BarChart data={dailyChartData}>
              <XAxis 
                dataKey="day" 
                tick={{ fontSize: 10, fill: '#64748b' }}
                tickLine={false}
                axisLine={{ stroke: '#1e293b' }}
                interval="preserveStartEnd"
              />
              <YAxis hide />
              <Tooltip
                contentStyle={{
                  background: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  fontSize: '12px'
                }}
                formatter={(value: number) => [`¥${value.toFixed(2)}`, '支出']}
                labelFormatter={(label) => `${label}日`}
              />
              <Bar 
                dataKey="amount" 
                fill="url(#barGradient)"
                radius={[4, 4, 0, 0]}
              />
              <defs>
                <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#ec4899" />
                </linearGradient>
              </defs>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 分类统计 */}
      <section className={styles.chartSection}>
        <div className={styles.tabHeader}>
          <button 
            className={`${styles.tab} ${activeTab === 'expense' ? styles.active : ''}`}
            onClick={() => setActiveTab('expense')}
          >
            支出分类
          </button>
          <button 
            className={`${styles.tab} ${activeTab === 'income' ? styles.active : ''}`}
            onClick={() => setActiveTab('income')}
          >
            收入分类
          </button>
        </div>

        {categoryStats.length > 0 ? (
          <>
            {/* 饼图 */}
            <div className={styles.pieChart}>
              <ResponsiveContainer width="100%" height={200}>
                <RechartsPie>
                  <Pie
                    data={categoryStats}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="amount"
                  >
                    {categoryStats.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                </RechartsPie>
              </ResponsiveContainer>
              <div className={styles.pieCenter}>
                <span className={styles.pieCenterLabel}>总计</span>
                <span className={styles.pieCenterValue}>¥{totalForTab.toFixed(0)}</span>
              </div>
            </div>

            {/* 分类列表 */}
            <div className={styles.categoryList}>
              {categoryStats.map((cat, index) => (
                <div key={cat.id} className={styles.categoryItem}>
                  <div className={styles.categoryLeft}>
                    <span 
                      className={styles.categoryIcon}
                      style={{ backgroundColor: `${cat.color}20`, color: cat.color }}
                    >
                      {cat.icon}
                    </span>
                    <div className={styles.categoryInfo}>
                      <span className={styles.categoryName}>{cat.name}</span>
                      <span className={styles.categoryCount}>{cat.count}笔</span>
                    </div>
                  </div>
                  <div className={styles.categoryRight}>
                    <span className={styles.categoryAmount}>¥{cat.amount.toFixed(2)}</span>
                    <span className={styles.categoryPercentage}>{cat.percentage.toFixed(1)}%</span>
                  </div>
                  <div 
                    className={styles.categoryBar}
                    style={{ 
                      width: `${cat.percentage}%`,
                      background: cat.color
                    }}
                  />
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className={styles.emptyChart}>
            <p>暂无{activeTab === 'expense' ? '支出' : '收入'}数据</p>
          </div>
        )}
      </section>
    </div>
  )
}
