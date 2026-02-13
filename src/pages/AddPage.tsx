import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import { Check, Calculator } from 'lucide-react'
import { getCategories, getTags, addTransaction } from '../db'
import { classifyTransaction, generateTransactionId } from '../utils/classifier'
import type { Category, Tag, TransactionType, PaymentSource, Transaction } from '../types'
import styles from './AddPage.module.css'

export default function AddPage() {
  const navigate = useNavigate()
  const [categories, setCategories] = useState<Category[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  
  // 表单状态
  const [type, setType] = useState<TransactionType>('expense')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('food')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [source, setSource] = useState<PaymentSource>('wechat')
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [time, setTime] = useState(format(new Date(), 'HH:mm'))
  const [note, setNote] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    const cats = await getCategories()
    const tgs = await getTags()
    setCategories(cats)
    setTags(tgs)
  }

  // 智能分类
  const handleDescriptionChange = async (value: string) => {
    setDescription(value)
    if (value.length >= 2) {
      const result = await classifyTransaction(value, value, parseFloat(amount) || 0)
      setCategoryId(result.categoryId)
      setSelectedTags(result.tagIds)
    }
  }

  const toggleTag = (tagId: string) => {
    if (selectedTags.includes(tagId)) {
      setSelectedTags(selectedTags.filter(id => id !== tagId))
    } else {
      setSelectedTags([...selectedTags, tagId])
    }
  }

  const handleSubmit = async () => {
    const amountNum = parseFloat(amount)
    if (isNaN(amountNum) || amountNum <= 0) {
      alert('请输入有效金额')
      return
    }
    if (!description.trim()) {
      alert('请输入描述')
      return
    }

    setIsSubmitting(true)

    try {
      const transaction: Transaction = {
        id: generateTransactionId(),
        type,
        amount: amountNum,
        description: description.trim(),
        merchant: description.trim(),
        categoryId,
        tagIds: selectedTags,
        source,
        date: new Date(`${date}T${time}`),
        time,
        note: note.trim() || undefined,
        isReviewed: true, // 手动添加的默认已审核
        createdAt: new Date(),
        updatedAt: new Date()
      }

      await addTransaction(transaction)
      
      // 清空表单
      setAmount('')
      setDescription('')
      setCategoryId('food')
      setSelectedTags([])
      setNote('')
      
      // 返回首页
      navigate('/')
    } catch (err) {
      alert(`保存失败: ${err}`)
    }

    setIsSubmitting(false)
  }

  const typeOptions: { value: TransactionType; label: string; color: string }[] = [
    { value: 'expense', label: '支出', color: 'var(--accent-danger)' },
    { value: 'income', label: '收入', color: 'var(--accent-success)' },
    { value: 'refund', label: '退款', color: 'var(--accent-tertiary)' },
    { value: 'transfer', label: '转账', color: 'var(--text-secondary)' }
  ]

  const sourceOptions: { value: PaymentSource; label: string; icon: string }[] = [
    { value: 'wechat', label: '微信', icon: '💬' },
    { value: 'alipay', label: '支付宝', icon: '🔷' },
    { value: 'bank', label: '银行卡', icon: '💳' },
    { value: 'cash', label: '现金', icon: '💵' }
  ]

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1>记一笔</h1>
      </header>

      {/* 金额输入 */}
      <section className={styles.amountSection}>
        <div className={styles.amountInput}>
          <span className={styles.currency}>¥</span>
          <input
            type="number"
            inputMode="decimal"
            placeholder="0.00"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            className={styles.amountField}
          />
        </div>
      </section>

      {/* 类型选择 */}
      <section className={styles.typeSection}>
        {typeOptions.map(opt => (
          <button
            key={opt.value}
            className={`${styles.typeBtn} ${type === opt.value ? styles.active : ''}`}
            onClick={() => setType(opt.value)}
            style={{ '--type-color': opt.color } as React.CSSProperties}
          >
            {opt.label}
          </button>
        ))}
      </section>

      {/* 描述输入 */}
      <section className={styles.formSection}>
        <label className={styles.label}>描述</label>
        <div className={styles.inputWrapper}>
          <input
            type="text"
            placeholder="输入描述会自动分类..."
            value={description}
            onChange={e => handleDescriptionChange(e.target.value)}
            className={styles.input}
          />
          <Calculator size={18} className={styles.inputIcon} />
        </div>
      </section>

      {/* 分类选择 */}
      <section className={styles.formSection}>
        <label className={styles.label}>分类</label>
        <div className={styles.categoryGrid}>
          {categories.map(cat => (
            <button
              key={cat.id}
              className={`${styles.categoryBtn} ${categoryId === cat.id ? styles.active : ''}`}
              onClick={() => setCategoryId(cat.id)}
              style={{ '--cat-color': cat.color } as React.CSSProperties}
            >
              <span className={styles.catIcon}>{cat.icon}</span>
              <span className={styles.catName}>{cat.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 标签选择 */}
      <section className={styles.formSection}>
        <label className={styles.label}>标签</label>
        <div className={styles.tagGrid}>
          {tags.map(tag => (
            <button
              key={tag.id}
              className={`${styles.tagBtn} ${selectedTags.includes(tag.id) ? styles.active : ''}`}
              onClick={() => toggleTag(tag.id)}
              style={{ '--tag-color': tag.color } as React.CSSProperties}
            >
              {tag.name}
            </button>
          ))}
        </div>
      </section>

      {/* 支付方式 */}
      <section className={styles.formSection}>
        <label className={styles.label}>支付方式</label>
        <div className={styles.sourceGrid}>
          {sourceOptions.map(opt => (
            <button
              key={opt.value}
              className={`${styles.sourceBtn} ${source === opt.value ? styles.active : ''}`}
              onClick={() => setSource(opt.value)}
            >
              <span>{opt.icon}</span>
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 日期时间 */}
      <section className={styles.formSection}>
        <label className={styles.label}>日期时间</label>
        <div className={styles.dateTimeRow}>
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            className={styles.dateInput}
          />
          <input
            type="time"
            value={time}
            onChange={e => setTime(e.target.value)}
            className={styles.timeInput}
          />
        </div>
      </section>

      {/* 备注 */}
      <section className={styles.formSection}>
        <label className={styles.label}>备注（可选）</label>
        <input
          type="text"
          placeholder="添加备注..."
          value={note}
          onChange={e => setNote(e.target.value)}
          className={styles.input}
        />
      </section>

      {/* 提交按钮 */}
      <button 
        className={styles.submitBtn}
        onClick={handleSubmit}
        disabled={isSubmitting || !amount || !description}
      >
        <Check size={20} />
        {isSubmitting ? '保存中...' : '保存'}
      </button>
    </div>
  )
}
