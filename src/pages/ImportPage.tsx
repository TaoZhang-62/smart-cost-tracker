import { useState, useRef } from 'react'
import { Upload, FileText, CheckCircle, AlertCircle, HelpCircle } from 'lucide-react'
import { parseCSV, ParsedTransaction } from '../utils/parser'
import { addTransaction, addImportRecord } from '../db'
import type { PaymentSource } from '../types'
import styles from './ImportPage.module.css'

export default function ImportPage() {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [result, setResult] = useState<{
    success: boolean
    count: number
    source: PaymentSource
    errors: string[]
  } | null>(null)
  const [previewData, setPreviewData] = useState<ParsedTransaction[] | null>(null)

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const files = e.dataTransfer.files
    if (files.length > 0) {
      await processFile(files[0])
    }
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      await processFile(files[0])
    }
  }

  const processFile = async (file: File) => {
    if (!file.name.endsWith('.csv')) {
      setResult({
        success: false,
        count: 0,
        source: 'other',
        errors: ['请上传CSV格式的文件']
      })
      return
    }

    setIsProcessing(true)
    setResult(null)
    setPreviewData(null)

    try {
      const { transactions, source, errors } = await parseCSV(file)
      
      if (transactions.length === 0) {
        setResult({
          success: false,
          count: 0,
          source,
          errors: errors.length > 0 ? errors : ['未能解析出任何交易记录']
        })
        setIsProcessing(false)
        return
      }

      setPreviewData(transactions)
      setResult({
        success: true,
        count: transactions.length,
        source,
        errors
      })
    } catch (err) {
      setResult({
        success: false,
        count: 0,
        source: 'other',
        errors: [`解析失败: ${err}`]
      })
    }

    setIsProcessing(false)
  }

  const confirmImport = async () => {
    if (!previewData || !result) return

    setIsProcessing(true)

    try {
      // 保存所有交易
      for (const tx of previewData) {
        await addTransaction(tx)
      }

      // 记录导入历史
      await addImportRecord({
        id: `import_${Date.now()}`,
        source: result.source,
        fileName: `账单_${new Date().toLocaleDateString('zh-CN')}`,
        importedAt: new Date(),
        transactionCount: previewData.length,
        totalAmount: previewData.reduce((sum, t) => sum + t.amount, 0)
      })

      setResult({
        ...result,
        success: true
      })
      setPreviewData(null)
      
      // 显示成功提示
      alert(`成功导入 ${previewData.length} 条记录！`)
    } catch (err) {
      setResult({
        ...result,
        success: false,
        errors: [...result.errors, `保存失败: ${err}`]
      })
    }

    setIsProcessing(false)
  }

  const sourceNames: Record<string, string> = {
    wechat: '微信',
    alipay: '支付宝',
    bank: '银行',
    cash: '现金',
    other: '其他'
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1>导入账单</h1>
        <p>支持微信、支付宝、银行账单CSV文件</p>
      </header>

      {/* 帮助信息 */}
      <section className={styles.helpCard}>
        <div className={styles.helpHeader}>
          <HelpCircle size={18} />
          <span>如何导出账单？</span>
        </div>
        <div className={styles.helpContent}>
          <div className={styles.helpItem}>
            <strong>微信：</strong>
            <span>我 → 服务 → 钱包 → 账单 → 右上角... → 账单下载</span>
          </div>
          <div className={styles.helpItem}>
            <strong>支付宝：</strong>
            <span>我的 → 账单 → 右上角... → 开具交易流水证明</span>
          </div>
        </div>
      </section>

      {/* 上传区域 */}
      <section
        className={`${styles.uploadArea} ${isDragging ? styles.dragging : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleFileSelect}
          style={{ display: 'none' }}
        />
        
        {isProcessing ? (
          <div className={styles.processing}>
            <div className={styles.spinner}></div>
            <p>正在解析...</p>
          </div>
        ) : (
          <>
            <div className={styles.uploadIcon}>
              <Upload size={32} />
            </div>
            <p className={styles.uploadText}>点击或拖拽CSV文件到这里</p>
            <p className={styles.uploadHint}>支持微信、支付宝、银行账单</p>
          </>
        )}
      </section>

      {/* 解析结果 */}
      {result && (
        <section className={styles.resultCard}>
          <div className={`${styles.resultHeader} ${result.success ? styles.success : styles.error}`}>
            {result.success ? (
              <>
                <CheckCircle size={20} />
                <span>解析成功</span>
              </>
            ) : (
              <>
                <AlertCircle size={20} />
                <span>解析失败</span>
              </>
            )}
          </div>

          {result.success && (
            <div className={styles.resultInfo}>
              <div className={styles.resultItem}>
                <FileText size={16} />
                <span>来源: {sourceNames[result.source]}</span>
              </div>
              <div className={styles.resultItem}>
                <span>共 {result.count} 条记录</span>
              </div>
            </div>
          )}

          {result.errors.length > 0 && (
            <div className={styles.errorList}>
              {result.errors.slice(0, 5).map((err, i) => (
                <p key={i} className={styles.errorItem}>{err}</p>
              ))}
              {result.errors.length > 5 && (
                <p className={styles.errorMore}>还有 {result.errors.length - 5} 条错误...</p>
              )}
            </div>
          )}

          {previewData && previewData.length > 0 && (
            <>
              <div className={styles.preview}>
                <h3>预览（前5条）</h3>
                <div className={styles.previewList}>
                  {previewData.slice(0, 5).map((tx, i) => (
                    <div key={i} className={styles.previewItem}>
                      <span className={styles.previewDate}>
                        {new Date(tx.date).toLocaleDateString('zh-CN')}
                      </span>
                      <span className={styles.previewDesc}>{tx.description}</span>
                      <span 
                        className={styles.previewAmount}
                        style={{ 
                          color: tx.type === 'expense' ? 'var(--accent-danger)' : 'var(--accent-success)' 
                        }}
                      >
                        {tx.type === 'expense' ? '-' : '+'}¥{tx.amount.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <button 
                className={styles.confirmBtn}
                onClick={confirmImport}
                disabled={isProcessing}
              >
                确认导入 {result.count} 条记录
              </button>
            </>
          )}
        </section>
      )}
    </div>
  )
}
