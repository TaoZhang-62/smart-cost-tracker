import { openDB, DBSchema, IDBPDatabase } from 'idb'
import type { Transaction, Category, Tag, ImportRecord, ClassifyRule, DailySummary } from '../types'

interface CostTrackerDB extends DBSchema {
  transactions: {
    key: string
    value: Transaction
    indexes: {
      'by-date': string
      'by-category': string
      'by-source': string
    }
  }
  categories: {
    key: string
    value: Category
  }
  tags: {
    key: string
    value: Tag
  }
  importRecords: {
    key: string
    value: ImportRecord
  }
  classifyRules: {
    key: string
    value: ClassifyRule
    indexes: {
      'by-priority': number
    }
  }
  dailySummaries: {
    key: string
    value: DailySummary
  }
}

let db: IDBPDatabase<CostTrackerDB> | null = null

export async function getDB(): Promise<IDBPDatabase<CostTrackerDB>> {
  if (db) return db

  db = await openDB<CostTrackerDB>('cost-tracker', 1, {
    upgrade(database) {
      // 交易记录表
      const transactionStore = database.createObjectStore('transactions', {
        keyPath: 'id'
      })
      transactionStore.createIndex('by-date', 'date')
      transactionStore.createIndex('by-category', 'categoryId')
      transactionStore.createIndex('by-source', 'source')

      // 分类表
      database.createObjectStore('categories', { keyPath: 'id' })

      // 标签表
      database.createObjectStore('tags', { keyPath: 'id' })

      // 导入记录表
      database.createObjectStore('importRecords', { keyPath: 'id' })

      // 分类规则表
      const rulesStore = database.createObjectStore('classifyRules', {
        keyPath: 'id'
      })
      rulesStore.createIndex('by-priority', 'priority')

      // 每日汇总表
      database.createObjectStore('dailySummaries', { keyPath: 'date' })
    }
  })

  // 初始化默认分类
  await initDefaultCategories(db)
  await initDefaultTags(db)

  return db
}

async function initDefaultCategories(database: IDBPDatabase<CostTrackerDB>) {
  const existingCategories = await database.getAll('categories')
  if (existingCategories.length > 0) return

  const defaultCategories: Category[] = [
    { id: 'food', name: '餐饮', icon: '🍜', color: '#f59e0b', keywords: ['餐厅', '美团', '饿了么', '外卖', '食品', '饭店', '小吃', '咖啡', '奶茶', '肯德基', '麦当劳', '星巴克', '瑞幸', '便利店'] },
    { id: 'transport', name: '交通', icon: '🚗', color: '#3b82f6', keywords: ['滴滴', '出租', '地铁', '公交', '高铁', '火车', '机票', '加油', '停车', '摩拜', '哈啰', '青桔'] },
    { id: 'shopping', name: '购物', icon: '🛒', color: '#ec4899', keywords: ['淘宝', '京东', '拼多多', '天猫', '商城', '超市', '百货', '服装', '数码'] },
    { id: 'entertainment', name: '娱乐', icon: '🎮', color: '#8b5cf6', keywords: ['电影', '游戏', 'KTV', '演出', '门票', '会员', 'VIP', '视频', '音乐', '网易云', 'QQ音乐', '爱奇艺', '腾讯视频', 'B站'] },
    { id: 'living', name: '生活', icon: '🏠', color: '#10b981', keywords: ['水费', '电费', '燃气', '物业', '房租', '网费', '话费', '充值'] },
    { id: 'medical', name: '医疗', icon: '💊', color: '#ef4444', keywords: ['医院', '药店', '诊所', '体检', '挂号', '医药'] },
    { id: 'education', name: '教育', icon: '📚', color: '#06b6d4', keywords: ['书店', '培训', '课程', '学费', '文具', '考试'] },
    { id: 'social', name: '社交', icon: '🎁', color: '#f97316', keywords: ['红包', '转账', '礼物', '聚餐', '请客'] },
    { id: 'finance', name: '理财', icon: '💰', color: '#eab308', keywords: ['利息', '收益', '分红', '基金', '股票', '理财'] },
    { id: 'salary', name: '工资', icon: '💵', color: '#22c55e', keywords: ['工资', '薪资', '奖金', '补贴', '报销'] },
    { id: 'other', name: '其他', icon: '📦', color: '#64748b', keywords: [] }
  ]

  const tx = database.transaction('categories', 'readwrite')
  for (const category of defaultCategories) {
    await tx.store.add(category)
  }
  await tx.done
}

async function initDefaultTags(database: IDBPDatabase<CostTrackerDB>) {
  const existingTags = await database.getAll('tags')
  if (existingTags.length > 0) return

  const defaultTags: Tag[] = [
    { id: 'necessary', name: '必要支出', color: '#ef4444' },
    { id: 'optional', name: '可选支出', color: '#f59e0b' },
    { id: 'impulsive', name: '冲动消费', color: '#ec4899' },
    { id: 'regular', name: '固定支出', color: '#3b82f6' },
    { id: 'work', name: '工作相关', color: '#8b5cf6' },
    { id: 'family', name: '家庭支出', color: '#10b981' },
    { id: 'self', name: '个人提升', color: '#06b6d4' }
  ]

  const tx = database.transaction('tags', 'readwrite')
  for (const tag of defaultTags) {
    await tx.store.add(tag)
  }
  await tx.done
}

// 交易相关操作
export async function addTransaction(transaction: Transaction): Promise<void> {
  const database = await getDB()
  await database.add('transactions', transaction)
  await updateDailySummary(transaction.date)
}

export async function updateTransaction(transaction: Transaction): Promise<void> {
  const database = await getDB()
  transaction.updatedAt = new Date()
  await database.put('transactions', transaction)
  await updateDailySummary(transaction.date)
}

export async function deleteTransaction(id: string): Promise<void> {
  const database = await getDB()
  const transaction = await database.get('transactions', id)
  if (transaction) {
    await database.delete('transactions', id)
    await updateDailySummary(transaction.date)
  }
}

export async function getTransactionsByDate(date: Date): Promise<Transaction[]> {
  const database = await getDB()
  const all = await database.getAll('transactions')
  const dateStr = date.toISOString().split('T')[0]
  return all.filter(t => {
    const tDateStr = new Date(t.date).toISOString().split('T')[0]
    return tDateStr === dateStr
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
}

export async function getTransactionsByDateRange(start: Date, end: Date): Promise<Transaction[]> {
  const database = await getDB()
  const all = await database.getAll('transactions')
  return all.filter(t => {
    const tDate = new Date(t.date)
    return tDate >= start && tDate <= end
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
}

export async function getAllTransactions(): Promise<Transaction[]> {
  const database = await getDB()
  const all = await database.getAll('transactions')
  return all.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
}

// 分类相关操作
export async function getCategories(): Promise<Category[]> {
  const database = await getDB()
  return database.getAll('categories')
}

export async function getCategoryById(id: string): Promise<Category | undefined> {
  const database = await getDB()
  return database.get('categories', id)
}

// 标签相关操作
export async function getTags(): Promise<Tag[]> {
  const database = await getDB()
  return database.getAll('tags')
}

// 每日汇总更新
async function updateDailySummary(date: Date): Promise<void> {
  const database = await getDB()
  const dateStr = new Date(date).toISOString().split('T')[0]
  const transactions = await getTransactionsByDate(new Date(date))

  const summary: DailySummary = {
    date: dateStr,
    totalExpense: 0,
    totalIncome: 0,
    totalRefund: 0,
    transactionCount: transactions.length,
    categoryBreakdown: {},
    isReviewed: transactions.every(t => t.isReviewed)
  }

  for (const t of transactions) {
    if (t.type === 'expense') {
      summary.totalExpense += t.amount
      summary.categoryBreakdown[t.categoryId] = (summary.categoryBreakdown[t.categoryId] || 0) + t.amount
    } else if (t.type === 'income') {
      summary.totalIncome += t.amount
    } else if (t.type === 'refund') {
      summary.totalRefund += t.amount
    }
  }

  await database.put('dailySummaries', summary)
}

export async function getDailySummary(date: string): Promise<DailySummary | undefined> {
  const database = await getDB()
  return database.get('dailySummaries', date)
}

export async function getDailySummaries(startDate: string, endDate: string): Promise<DailySummary[]> {
  const database = await getDB()
  const all = await database.getAll('dailySummaries')
  return all.filter(s => s.date >= startDate && s.date <= endDate)
    .sort((a, b) => b.date.localeCompare(a.date))
}

// 导入记录
export async function addImportRecord(record: ImportRecord): Promise<void> {
  const database = await getDB()
  await database.add('importRecords', record)
}

export async function getImportRecords(): Promise<ImportRecord[]> {
  const database = await getDB()
  const all = await database.getAll('importRecords')
  return all.sort((a, b) => new Date(b.importedAt).getTime() - new Date(a.importedAt).getTime())
}
