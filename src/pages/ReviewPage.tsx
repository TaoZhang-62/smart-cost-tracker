import { useState, useEffect } from 'react'
import { format, addDays, subDays, startOfDay, endOfDay } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, Check, Edit2, X, Save } from 'lucide-react'
import { getTransactionsByDateRange, getCategories, getTags, updateTransaction } from '../db'
import type { Transaction, Category, Tag } from '../types'
import styles from './ReviewPage.module.css'

export default function ReviewPage() {
  const [currentDate, setCurrentDate] = useState(new Date())
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<Partial<Transaction>>({})

  useEffect(() => {
    loadData()
  }, [currentDate])

  async function loadData() {
    const cats = await getCategories()
    const tgs = await getTags()
    setCategories(cats)
    setTags(tgs)

    const start = startOfDay(currentDate)
    const end = endOfDay(currentDate)
    const txs = await getTransactionsByDateRange(start, end)
    setTransactions(txs)
  }

  const goToPrevDay = () => setCurrentDate(subDays(currentDate, 1))
  const goToNextDay = () => setCurrentDate(addDays(currentDate, 1))
  const isToday = format(currentDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd')

  const getCategoryInfo = (categoryId: string) => {
    return categories.find(c => c.id === categoryId) || { name: '其他', icon: '📦', color: '#64748b' }
  }

  const getTagInfo = (tagId: string) => {
    return tags.find(t => t.id === tagId)
  }

  const startEdit = (tx: Transaction) => {
    setEditingId(tx.id)
    setEditForm({
      categoryId: tx.categoryId,
      tagIds: [...tx.tagIds],
      description: tx.description,
      note: tx.note
    })
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditForm({})
  }

  const saveEdit = async (tx: Transaction) => {
    const updated: Transaction = {
      ...tx,
      ...editForm,
      isReviewed: true,
      updatedAt: new Date()
    }
    await updateTransaction(updated)
    setEditingId(null)
    setEditForm({})
    loadData()
  }

  const markAsReviewed = async (tx: Transaction) => {
    const updated: Transaction = {
      ...tx,
      isReviewed: true,
      updatedAt: new Date()
    }
    await updateTransaction(updated)
    loadData()
  }

  const markAllReviewed = async () => {
    for (const tx of transactions) {
      if (!tx.isReviewed) {
        await updateTransaction({
          ...tx,
          isReviewed: true,
          updatedAt: new Date()
        })
      }
    }
    loadData()
  }

  const toggleTag = (tagId: string) => {
    const current = editForm.tagIds || []
    if (current.includes(tagId)) {
      setEditForm({ ...editForm, tagIds: current.filter(id => id !== tagId) })
    } else {
      setEditForm({ ...editForm, tagIds: [...current, tagId] })
    }
  }

  const totalExpense = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0)
  const totalIncome = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0)
  const unreviewedCount = transactions.filter(t => !t.isReviewed).length

  return (
    <div className={styles.page}>
      {/* 日期导航 */}
      <header className={styles.header}>
        <button className={styles.navBtn} onClick={goToPrevDay}>
          <ChevronLeft size={24} />
        </button>
        <div className={styles.dateInfo}>
          <h1>{format(currentDate, 'M月d日', { locale: zhCN })}</h1>
          <p>{format(currentDate, 'EEEE', { locale: zhCN })}</p>
        </div>
        <button 
          className={styles.navBtn} 
          onClick={goToNextDay}
          disabled={isToday}
        >
          <ChevronRight size={24} />
        </button>
      </header>

      {/* 日汇总 */}
      <section className={styles.summary}>
        <div className={styles.summaryItem}>
          <span className={styles.summaryLabel}>支出</span>
          <span className={styles.summaryValue} style={{ color: 'var(--accent-danger)' }}>
            ¥{totalExpense.toFixed(2)}
          </span>
        </div>
        <div className={styles.summaryDivider} />
        <div className={styles.summaryItem}>
          <span className={styles.summaryLabel}>收入</span>
          <span className={styles.summaryValue} style={{ color: 'var(--accent-success)' }}>
            ¥{totalIncome.toFixed(2)}
          </span>
        </div>
        <div className={styles.summaryDivider} />
        <div className={styles.summaryItem}>
          <span className={styles.summaryLabel}>待审</span>
          <span className={styles.summaryValue}>{unreviewedCount}</span>
        </div>
      </section>

      {/* 一键审核 */}
      {unreviewedCount > 0 && (
        <button className={styles.markAllBtn} onClick={markAllReviewed}>
          <Check size={16} />
          全部标记为已审核
        </button>
      )}

      {/* 交易列表 */}
      <section className={styles.transactions}>
        {transactions.length === 0 ? (
          <div className={styles.empty}>
            <p>这一天没有记录</p>
          </div>
        ) : (
          transactions.map(tx => {
            const category = getCategoryInfo(tx.categoryId)
            const isEditing = editingId === tx.id

            return (
              <div 
                key={tx.id} 
                className={`${styles.txCard} ${!tx.isReviewed ? styles.unreviewed : ''}`}
              >
                {isEditing ? (
                  /* 编辑模式 */
                  <div className={styles.editMode}>
                    <div className={styles.editHeader}>
                      <span className={styles.editAmount}>
                        {tx.type === 'expense' ? '-' : '+'}¥{tx.amount.toFixed(2)}
                      </span>
                      <div className={styles.editActions}>
                        <button className={styles.cancelBtn} onClick={cancelEdit}>
                          <X size={18} />
                        </button>
                        <button className={styles.saveBtn} onClick={() => saveEdit(tx)}>
                          <Save size={18} />
                        </button>
                      </div>
                    </div>

                    {/* 描述编辑 */}
                    <div className={styles.editField}>
                      <label>描述</label>
                      <input
                        type="text"
                        value={editForm.description || ''}
                        onChange={e => setEditForm({ ...editForm, description: e.target.value })}
                      />
                    </div>

                    {/* 分类选择 */}
                    <div className={styles.editField}>
                      <label>分类</label>
                      <div className={styles.categoryGrid}>
                        {categories.map(cat => (
                          <button
                            key={cat.id}
                            className={`${styles.categoryOption} ${editForm.categoryId === cat.id ? styles.selected : ''}`}
                            onClick={() => setEditForm({ ...editForm, categoryId: cat.id })}
                            style={{ 
                              '--cat-color': cat.color 
                            } as React.CSSProperties}
                          >
                            <span className={styles.catIcon}>{cat.icon}</span>
                            <span className={styles.catName}>{cat.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 标签选择 */}
                    <div className={styles.editField}>
                      <label>标签</label>
                      <div className={styles.tagGrid}>
                        {tags.map(tag => (
                          <button
                            key={tag.id}
                            className={`${styles.tagOption} ${(editForm.tagIds || []).includes(tag.id) ? styles.selected : ''}`}
                            onClick={() => toggleTag(tag.id)}
                            style={{ '--tag-color': tag.color } as React.CSSProperties}
                          >
                            {tag.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 备注 */}
                    <div className={styles.editField}>
                      <label>备注</label>
                      <input
                        type="text"
                        value={editForm.note || ''}
                        onChange={e => setEditForm({ ...editForm, note: e.target.value })}
                        placeholder="添加备注..."
                      />
                    </div>
                  </div>
                ) : (
                  /* 显示模式 */
                  <div className={styles.txContent}>
                    <div 
                      className={styles.txIcon}
                      style={{ backgroundColor: `${category.color}20`, color: category.color }}
                    >
                      {category.icon}
                    </div>
                    
                    <div className={styles.txInfo}>
                      <div className={styles.txTitle}>
                        <span>{tx.description}</span>
                        {!tx.isReviewed && <span className={styles.badge}>待审</span>}
                      </div>
                      <div className={styles.txMeta}>
                        <span>{category.name}</span>
                        <span className={styles.dot}>·</span>
                        <span>{tx.time}</span>
                      </div>
                      {tx.tagIds.length > 0 && (
                        <div className={styles.txTags}>
                          {tx.tagIds.map(tagId => {
                            const tag = getTagInfo(tagId)
                            return tag ? (
                              <span 
                                key={tagId} 
                                className={styles.tag}
                                style={{ backgroundColor: `${tag.color}20`, color: tag.color }}
                              >
                                {tag.name}
                              </span>
                            ) : null
                          })}
                        </div>
                      )}
                    </div>
                    
                    <div className={styles.txRight}>
                      <span 
                        className={styles.txAmount}
                        style={{ 
                          color: tx.type === 'expense' ? 'var(--accent-danger)' : 'var(--accent-success)' 
                        }}
                      >
                        {tx.type === 'expense' ? '-' : '+'}¥{tx.amount.toFixed(2)}
                      </span>
                      <div className={styles.txActions}>
                        {!tx.isReviewed && (
                          <button 
                            className={styles.checkBtn}
                            onClick={() => markAsReviewed(tx)}
                            title="标记为已审核"
                          >
                            <Check size={16} />
                          </button>
                        )}
                        <button 
                          className={styles.editBtn}
                          onClick={() => startEdit(tx)}
                          title="编辑"
                        >
                          <Edit2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })
        )}
      </section>
    </div>
  )
}
