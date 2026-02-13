import Papa from 'papaparse'
import type { PaymentSource } from '../types'
import { createTransaction, determinePaymentSource } from './classifier'

// 微信账单解析
interface WeChatBillRow {
  '交易时间': string
  '交易类型': string
  '交易对方': string
  '商品': string
  '收/支': string
  '金额(元)': string
  '支付方式': string
  '当前状态': string
  '交易单号': string
  '商户单号': string
  '备注': string
}

// 支付宝账单解析
interface AlipayBillRow {
  '交易时间'?: string
  '交易创建时间'?: string
  '交易对方': string
  '商品名称'?: string
  '商品说明'?: string
  '收/支': string
  '金额（元）'?: string
  '金额'?: string
  '交易状态': string
  '交易订单号': string
  '商家订单号': string
  '备注': string
}

// 通用银行账单格式
interface BankBillRow {
  '交易日期'?: string
  '交易时间'?: string
  '日期'?: string
  '时间'?: string
  '摘要'?: string
  '交易摘要'?: string
  '交易说明'?: string
  '对方户名'?: string
  '交易对方'?: string
  '收入金额'?: string
  '支出金额'?: string
  '金额'?: string
  '交易金额'?: string
  '余额'?: string
}

export type ParsedTransaction = Awaited<ReturnType<typeof createTransaction>>

// 检测CSV类型
function detectCSVType(headers: string[]): PaymentSource {
  const headerStr = headers.join(',').toLowerCase()
  
  if (headerStr.includes('微信') || headerStr.includes('支付方式')) {
    return 'wechat'
  }
  if (headerStr.includes('支付宝') || headerStr.includes('商品说明')) {
    return 'alipay'
  }
  if (headerStr.includes('银行') || headerStr.includes('余额')) {
    return 'bank'
  }
  
  return 'other'
}

// 解析CSV文件
export async function parseCSV(file: File): Promise<{
  transactions: ParsedTransaction[]
  source: PaymentSource
  errors: string[]
}> {
  return new Promise((resolve) => {
    const errors: string[] = []
    
    // 读取文件内容
    const reader = new FileReader()
    reader.onload = async (e) => {
      let content = e.target?.result as string
      
      // 处理微信账单的特殊格式（前面有标题行）
      const lines = content.split('\n')
      let startIndex = 0
      
      for (let i = 0; i < Math.min(lines.length, 20); i++) {
        if (lines[i].includes('交易时间') || lines[i].includes('交易日期')) {
          startIndex = i
          break
        }
      }
      
      if (startIndex > 0) {
        content = lines.slice(startIndex).join('\n')
      }
      
      Papa.parse(content, {
        header: true,
        skipEmptyLines: true,
        complete: async (results) => {
          const data = results.data as Record<string, string>[]
          const headers = results.meta.fields || []
          const source = detectCSVType(headers)
          
          const transactions: ParsedTransaction[] = []
          
          for (let i = 0; i < data.length; i++) {
            try {
              const row = data[i]
              const transaction = await parseRow(row, source, i)
              if (transaction) {
                transactions.push(transaction)
              }
            } catch (err) {
              errors.push(`第${i + 1}行解析失败: ${err}`)
            }
          }
          
          resolve({ transactions, source, errors })
        },
        error: (err) => {
          errors.push(`CSV解析失败: ${err.message}`)
          resolve({ transactions: [], source: 'other', errors })
        }
      })
    }
    
    reader.onerror = () => {
      resolve({
        transactions: [],
        source: 'other',
        errors: ['文件读取失败']
      })
    }
    
    reader.readAsText(file, 'UTF-8')
  })
}

// 解析单行数据
async function parseRow(
  row: Record<string, string>,
  source: PaymentSource,
  _index: number
): Promise<ParsedTransaction | null> {
  let dateTime: string
  let merchant: string
  let description: string
  let amountStr: string
  let typeHint: string
  
  if (source === 'wechat') {
    const wechatRow = row as unknown as WeChatBillRow
    dateTime = wechatRow['交易时间'] || ''
    merchant = wechatRow['交易对方'] || ''
    description = wechatRow['商品'] || ''
    amountStr = wechatRow['金额(元)'] || ''
    typeHint = `${wechatRow['交易类型'] || ''} ${wechatRow['收/支'] || ''} ${wechatRow['当前状态'] || ''}`
    
    // 跳过未完成的交易
    if (wechatRow['当前状态'] && !['支付成功', '已存入零钱', '已收钱', '已转账', '充值完成'].some(s => wechatRow['当前状态'].includes(s))) {
      return null
    }
  } else if (source === 'alipay') {
    const alipayRow = row as unknown as AlipayBillRow
    dateTime = alipayRow['交易时间'] || alipayRow['交易创建时间'] || ''
    merchant = alipayRow['交易对方'] || ''
    description = alipayRow['商品名称'] || alipayRow['商品说明'] || ''
    amountStr = alipayRow['金额（元）'] || alipayRow['金额'] || ''
    typeHint = `${alipayRow['收/支'] || ''} ${alipayRow['交易状态'] || ''}`
    
    // 跳过未完成的交易
    if (alipayRow['交易状态'] && !['交易成功', '支付成功', '已收款', '已转账'].some(s => alipayRow['交易状态'].includes(s))) {
      return null
    }
  } else if (source === 'bank') {
    const bankRow = row as unknown as BankBillRow
    const dateStr = bankRow['交易日期'] || bankRow['日期'] || ''
    const timeStr = bankRow['交易时间'] || bankRow['时间'] || '00:00:00'
    dateTime = `${dateStr} ${timeStr}`
    merchant = bankRow['对方户名'] || bankRow['交易对方'] || ''
    description = bankRow['摘要'] || bankRow['交易摘要'] || bankRow['交易说明'] || ''
    
    // 银行账单可能有收入和支出分开的列
    const incomeAmount = parseFloat((bankRow['收入金额'] || '0').replace(/[,，]/g, ''))
    const expenseAmount = parseFloat((bankRow['支出金额'] || '0').replace(/[,，]/g, ''))
    const generalAmount = parseFloat((bankRow['金额'] || bankRow['交易金额'] || '0').replace(/[,，]/g, ''))
    
    if (incomeAmount > 0) {
      amountStr = String(incomeAmount)
      typeHint = '收入'
    } else if (expenseAmount > 0) {
      amountStr = String(expenseAmount)
      typeHint = '支出'
    } else {
      amountStr = String(Math.abs(generalAmount))
      typeHint = generalAmount < 0 ? '收入' : '支出'
    }
  } else {
    // 尝试通用解析
    dateTime = row['交易时间'] || row['时间'] || row['日期'] || ''
    merchant = row['交易对方'] || row['商户'] || row['对方'] || ''
    description = row['商品'] || row['描述'] || row['备注'] || row['摘要'] || ''
    amountStr = row['金额'] || row['金额(元)'] || row['金额（元）'] || ''
    typeHint = row['类型'] || row['收/支'] || ''
  }
  
  // 解析金额
  const cleanAmount = amountStr.replace(/[¥￥,，\s]/g, '')
  const amount = parseFloat(cleanAmount)
  
  if (isNaN(amount) || amount === 0) {
    return null
  }
  
  // 解析日期时间
  const parsedDate = parseDateTime(dateTime)
  if (!parsedDate) {
    return null
  }
  
  return createTransaction({
    amount,
    description: description.trim() || merchant.trim() || '未知交易',
    merchant: merchant.trim() || '未知商户',
    date: parsedDate.date,
    time: parsedDate.time,
    source,
    typeHint,
    rawData: JSON.stringify(row)
  })
}

// 解析日期时间
function parseDateTime(dateTimeStr: string): { date: Date; time: string } | null {
  if (!dateTimeStr) return null
  
  // 清理字符串
  const cleaned = dateTimeStr.trim().replace(/\s+/g, ' ')
  
  // 常见格式: 2024-01-15 14:30:00, 2024/01/15 14:30, 2024年1月15日 14:30
  const patterns = [
    /(\d{4})[-/年](\d{1,2})[-/月](\d{1,2})[日]?\s*(\d{1,2}):(\d{2})(?::(\d{2}))?/,
    /(\d{4})[-/](\d{1,2})[-/](\d{1,2})/
  ]
  
  for (const pattern of patterns) {
    const match = cleaned.match(pattern)
    if (match) {
      const year = parseInt(match[1])
      const month = parseInt(match[2]) - 1
      const day = parseInt(match[3])
      const hour = parseInt(match[4] || '0')
      const minute = parseInt(match[5] || '0')
      const second = parseInt(match[6] || '0')
      
      const date = new Date(year, month, day, hour, minute, second)
      const time = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
      
      if (!isNaN(date.getTime())) {
        return { date, time }
      }
    }
  }
  
  return null
}

// 导出解析结果为CSV
export function exportToCSV(transactions: ParsedTransaction[]): string {
  const rows = transactions.map(t => ({
    '日期': new Date(t.date).toLocaleDateString('zh-CN'),
    '时间': t.time,
    '类型': t.type === 'expense' ? '支出' : t.type === 'income' ? '收入' : t.type === 'refund' ? '退款' : '转账',
    '金额': t.amount.toFixed(2),
    '商户': t.merchant,
    '描述': t.description,
    '分类': t.categoryId,
    '来源': t.source,
    '已审核': t.isReviewed ? '是' : '否'
  }))
  
  return Papa.unparse(rows, { header: true })
}
