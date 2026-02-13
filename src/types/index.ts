// 交易类型
export type TransactionType = 'expense' | 'income' | 'refund' | 'transfer'

// 支付来源
export type PaymentSource = 'wechat' | 'alipay' | 'bank' | 'cash' | 'other'

// 分类
export interface Category {
  id: string
  name: string
  icon: string
  color: string
  keywords: string[] // 用于自动分类的关键词
}

// 标签
export interface Tag {
  id: string
  name: string
  color: string
}

// 交易记录
export interface Transaction {
  id: string
  type: TransactionType
  amount: number
  description: string
  merchant: string
  categoryId: string
  tagIds: string[]
  source: PaymentSource
  date: Date
  time: string
  note?: string
  isReviewed: boolean // 是否已矫正
  createdAt: Date
  updatedAt: Date
  rawData?: string // 原始导入数据
}

// 每日汇总
export interface DailySummary {
  date: string // YYYY-MM-DD
  totalExpense: number
  totalIncome: number
  totalRefund: number
  transactionCount: number
  categoryBreakdown: Record<string, number>
  isReviewed: boolean
}

// 导入记录
export interface ImportRecord {
  id: string
  source: PaymentSource
  fileName: string
  importedAt: Date
  transactionCount: number
  totalAmount: number
}

// 分类规则
export interface ClassifyRule {
  id: string
  keyword: string
  categoryId: string
  tagIds: string[]
  priority: number
}
