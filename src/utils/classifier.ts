import type { Category, Tag, Transaction, TransactionType, PaymentSource } from '../types'
import { getCategories, getTags } from '../db'

// 智能分类系统
export async function classifyTransaction(
  description: string,
  merchant: string,
  amount: number
): Promise<{ categoryId: string; tagIds: string[] }> {
  const categories = await getCategories()
  const tags = await getTags()
  
  const text = `${description} ${merchant}`.toLowerCase()
  
  // 根据关键词匹配分类
  let matchedCategory: Category | null = null
  let maxMatchScore = 0
  
  for (const category of categories) {
    let score = 0
    for (const keyword of category.keywords) {
      if (text.includes(keyword.toLowerCase())) {
        score += keyword.length // 更长的关键词权重更高
      }
    }
    if (score > maxMatchScore) {
      maxMatchScore = score
      matchedCategory = category
    }
  }
  
  // 默认分类
  const categoryId = matchedCategory?.id || 'other'
  
  // 自动打标签
  const tagIds: string[] = []
  
  // 根据金额判断
  if (amount > 500) {
    // 大额消费可能是冲动消费
    const impulsiveTag = tags.find(t => t.id === 'impulsive')
    if (impulsiveTag && !isNecessaryExpense(categoryId)) {
      tagIds.push('impulsive')
    }
  }
  
  // 固定支出判断
  if (isRegularExpense(categoryId, text)) {
    tagIds.push('regular')
  }
  
  // 必要支出判断
  if (isNecessaryExpense(categoryId)) {
    tagIds.push('necessary')
  } else if (tagIds.length === 0) {
    tagIds.push('optional')
  }
  
  return { categoryId, tagIds }
}

// 判断是否为固定支出
function isRegularExpense(categoryId: string, text: string): boolean {
  const regularKeywords = ['水费', '电费', '燃气', '物业', '房租', '网费', '话费', '会员', 'VIP', '月费']
  if (categoryId === 'living') return true
  return regularKeywords.some(k => text.includes(k))
}

// 判断是否为必要支出
function isNecessaryExpense(categoryId: string): boolean {
  return ['food', 'transport', 'living', 'medical'].includes(categoryId)
}

// 判断交易类型
export function determineTransactionType(
  amount: number,
  description: string,
  typeHint?: string
): TransactionType {
  const text = `${description} ${typeHint || ''}`.toLowerCase()
  
  if (text.includes('退款') || text.includes('退货') || text.includes('退回')) {
    return 'refund'
  }
  
  if (text.includes('转账') && !text.includes('收款')) {
    return 'transfer'
  }
  
  if (
    text.includes('工资') ||
    text.includes('收入') ||
    text.includes('收款') ||
    text.includes('利息') ||
    text.includes('分红') ||
    text.includes('奖金') ||
    text.includes('报销') ||
    amount < 0 // 有些系统用负数表示收入
  ) {
    return 'income'
  }
  
  return 'expense'
}

// 判断支付来源
export function determinePaymentSource(text: string): PaymentSource {
  const lowerText = text.toLowerCase()
  
  if (lowerText.includes('微信') || lowerText.includes('wechat')) {
    return 'wechat'
  }
  if (lowerText.includes('支付宝') || lowerText.includes('alipay')) {
    return 'alipay'
  }
  if (
    lowerText.includes('银行') ||
    lowerText.includes('bank') ||
    lowerText.includes('信用卡') ||
    lowerText.includes('储蓄卡')
  ) {
    return 'bank'
  }
  if (lowerText.includes('现金') || lowerText.includes('cash')) {
    return 'cash'
  }
  
  return 'other'
}

// 生成交易ID
export function generateTransactionId(): string {
  return `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

// 创建新交易
export async function createTransaction(
  data: {
    amount: number
    description: string
    merchant: string
    date: Date
    time: string
    source: PaymentSource
    typeHint?: string
    rawData?: string
  }
): Promise<Transaction> {
  const type = determineTransactionType(data.amount, data.description, data.typeHint)
  const { categoryId, tagIds } = await classifyTransaction(
    data.description,
    data.merchant,
    Math.abs(data.amount)
  )
  
  return {
    id: generateTransactionId(),
    type,
    amount: Math.abs(data.amount),
    description: data.description,
    merchant: data.merchant,
    categoryId,
    tagIds,
    source: data.source,
    date: data.date,
    time: data.time,
    isReviewed: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    rawData: data.rawData
  }
}
