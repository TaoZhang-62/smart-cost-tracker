# 智能记账 PWA 应用

一款智能记账PWA应用，支持自动分类、智能打标、账单导入和每日回顾矫正。

## ✨ 功能特点

### 📥 账单导入
- 支持微信账单CSV导入
- 支持支付宝账单CSV导入  
- 支持银行账单CSV导入
- 自动识别账单格式

### 🤖 智能分类
- 基于商户名称和描述自动分类
- 内置11个常用分类（餐饮、交通、购物等）
- 支持关键词匹配自动识别

### 🏷️ 自动打标
- 根据消费特征自动添加标签
- 识别必要支出/可选支出
- 识别固定支出/冲动消费

### ✏️ 每日回顾
- 查看每日交易明细
- 矫正分类和标签
- 一键标记已审核

### 📊 统计报表
- 月度收支概览
- 分类支出占比（饼图）
- 每日支出趋势（柱状图）

### 📱 PWA支持
- 可安装到手机桌面
- 离线可用
- 原生App体验

## 📱 手机独立访问（推荐）

**让应用24/7在线，不依赖电脑开关和IP变化！**

### 快速部署到Vercel（5分钟）

1. **创建GitHub仓库并推送代码**
   ```bash
   git init
   git add .
   git commit -m "初始提交"
   # 在GitHub创建仓库后
   git remote add origin https://github.com/你的用户名/仓库名.git
   git push -u origin main
   ```

2. **部署到Vercel**
   - 访问 https://vercel.com
   - 用GitHub账号登录
   - 点击 "Add New Project" → 选择你的仓库
   - Framework选择：**Vite**
   - 点击 "Deploy"
   - 等待1-2分钟完成

3. **获取固定地址**
   - 部署完成后会显示地址，如：`https://your-app.vercel.app`
   - **这个地址永远不会变！**

4. **手机访问**
   - 用手机浏览器打开这个地址
   - 添加到主屏幕，完成！

**详细步骤请查看：`手机独立访问说明.md`**

## 🚀 快速开始（本地开发）

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

### 构建生产版本

```bash
npm run build
```

### 预览生产版本

```bash
npm run preview
```

## 📋 导出账单指南

### 微信账单导出
1. 打开微信 → 我 → 服务 → 钱包
2. 点击「账单」→ 右上角「...」
3. 选择「账单下载」
4. 选择时间范围，申请下载
5. 等待邮件，下载CSV文件

### 支付宝账单导出
1. 打开支付宝 → 我的 → 账单
2. 右上角「...」→ 开具交易流水证明
3. 选择时间范围
4. 等待生成，下载CSV文件

## 🛠️ 技术栈

- **框架**: React 18 + TypeScript
- **构建工具**: Vite
- **路由**: React Router DOM
- **图表**: Recharts
- **日期处理**: date-fns
- **CSV解析**: PapaParse
- **本地存储**: IndexedDB (idb)
- **PWA**: vite-plugin-pwa
- **图标**: Lucide React

## 📁 项目结构

```
src/
├── components/          # 通用组件
│   ├── Layout.tsx      # 布局组件
│   └── TransactionItem.tsx  # 交易项组件
├── pages/              # 页面组件
│   ├── HomePage.tsx    # 首页
│   ├── ImportPage.tsx  # 导入页
│   ├── ReviewPage.tsx  # 回顾页
│   ├── StatsPage.tsx   # 统计页
│   └── AddPage.tsx     # 记账页
├── db/                 # 数据库
│   └── index.ts        # IndexedDB 操作
├── utils/              # 工具函数
│   ├── classifier.ts   # 智能分类
│   └── parser.ts       # 账单解析
├── types/              # 类型定义
│   └── index.ts
├── styles/             # 全局样式
│   └── global.css
├── App.tsx             # 主应用
└── main.tsx            # 入口文件
```

## 📝 数据说明

所有数据存储在浏览器本地 IndexedDB 中，不会上传到任何服务器。

### 默认分类
- 🍜 餐饮
- 🚗 交通
- 🛒 购物
- 🎮 娱乐
- 🏠 生活
- 💊 医疗
- 📚 教育
- 🎁 社交
- 💰 理财
- 💵 工资
- 📦 其他

### 默认标签
- 必要支出
- 可选支出
- 冲动消费
- 固定支出
- 工作相关
- 家庭支出
- 个人提升

## 📄 License

MIT
