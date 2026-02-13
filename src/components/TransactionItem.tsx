import { CSSProperties } from 'react'
import type { Transaction, Category } from '../types'
import styles from './TransactionItem.module.css'

interface Props {
  transaction: Transaction
  category: Category
  style?: CSSProperties
  onClick?: () => void
  showDate?: boolean
}

const sourceLabels: Record<string, string> = {
  wechat: '微信',
  alipay: '支付宝',
  bank: '银行卡',
  cash: '现金',
  other: '其他'
}

const typeLabels: Record<string, { text: string; color: string }> = {
  expense: { text: '-', color: 'var(--accent-danger)' },
  income: { text: '+', color: 'var(--accent-success)' },
  refund: { text: '+', color: 'var(--accent-tertiary)' },
  transfer: { text: '', color: 'var(--text-secondary)' }
}

export default function TransactionItem({ transaction, category, style, onClick, showDate }: Props) {
  const typeInfo = typeLabels[transaction.type]
  
  return (
    <div 
      className={`${styles.item} animate-fade-in`} 
      style={style}
      onClick={onClick}
    >
      <div 
        className={styles.icon}
        style={{ backgroundColor: `${category.color}20`, color: category.color }}
      >
        {category.icon}
      </div>
      
      <div className={styles.info}>
        <div className={styles.title}>
          <span className={styles.description}>{transaction.description}</span>
          {!transaction.isReviewed && (
            <span className={styles.unreviewedBadge}>待审</span>
          )}
        </div>
        <div className={styles.meta}>
          <span>{category.name}</span>
          <span className={styles.dot}>·</span>
          <span>{sourceLabels[transaction.source]}</span>
          {showDate && (
            <>
              <span className={styles.dot}>·</span>
              <span>{new Date(transaction.date).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })}</span>
            </>
          )}
        </div>
      </div>
      
      <div className={styles.amount} style={{ color: typeInfo.color }}>
        {typeInfo.text}¥{transaction.amount.toFixed(2)}
      </div>
    </div>
  )
}
