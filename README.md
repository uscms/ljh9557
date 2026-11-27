# 游戏注册用户管理系统

移动端优先的会员管理应用。React 18 + TypeScript + Vite + TailwindCSS 前端，Node.js + Express + MySQL 后端。

## 功能

- 注册：手机号、一级密码、二级密码、注册验证码（邀请人编号）、省 / 市 / 县，必须勾选会员协议
- 登录：手机号 + 一级密码，JWT 鉴权，7 天有效
- 会员资料：登录后查看自己的会员编号与钱包 / 共享额度 / 积分 / 抵用券
- 资料修改：手机号、省市区、开户行、姓名、账号、收款码（需二级密码验证）
- 一级密码修改（需原密码 + 二级密码）
- 管理后台：用户搜索分页、编辑全部资料及数值字段、禁用账号、重置一级密码、操作日志、在线编辑会员协议
- 响应式：同一套后台手机为卡片列表，桌面自动变宽并按多列展示

[公司机 2026-11-27] 钱包充值与后台升级：
- 会员端钱包卡片右侧「充值」按钮；充值页展示当前会员编号、后台设置的收款银行 / 账号 / 收款码、温馨提示，并可提交汇款金额、联系电话、汇款凭证截图
- 管理后台升级为侧边栏多模块：会员管理 / 汇款管理 / 系统设置，手机端为横向标签
- 系统设置：钱包功能开关、收款银行 / 账号 / 收款码上传、会员协议
- 汇款管理：搜索 / 状态筛选 / 分页，查看汇款凭证，确认或驳回，记录提交与处理时间

[公司机 2026-11-27] 会员转账：
- 会员间钱包 / 积分转账，金额只能是 100 的倍数，需二级密码，同一事务扣款与入账，实时到账
- 转账页只读展示会员编号、当前积分、当前钱包；目标账号可填手机号或会员编号
- 管理后台新增「转账记录」模块：搜索、类型筛选、分页，查看转出 / 转入会员、类型、金额与时间

[公司机 2026-11-27] 资产收支明细：
- 新增 `asset_logs` 表，记录钱包 / 共享额度 / 积分 / 抵用券的每一次收入与支出（转账双方、管理员调整均记账）
- 会员资料页四个资产卡片均有「明细」入口，按资产类型切换查看收支、备注、余额与时间，支持分页

[公司机 2026-11-27] 底部菜单与会员中心：
- 会员底部固定四菜单：首页 / 商城 / 购物车 / 我的；管理员在页头进入「管理」
- 「我的」共 16 个入口：共享查询、内部转账、店铺申请、钱包中心、奖励明细、账户明细、我的订单、我的资产、登录密码、二级密码、个人资料、推广链接、公告、系统消息、留言反馈、退出登录
- 首页展示资产概览、快捷入口与最新公告；推广链接携带 `?invite=会员编号`，好友注册时自动预填邀请人编号
- 商城 / 购物车 / 订单：商品由后台上架，加入购物车后提交订单，订单不自动扣钱包，状态由后台管理
- 公告与系统消息由后台发布，系统消息带已读标记；留言反馈可提交并查看管理员回复；店铺申请可提交并查看审核结果
- 管理后台扩展为 10 个模块：会员管理 / 汇款管理 / 转账记录 / 公告管理 / 系统消息 / 留言反馈 / 店铺申请 / 商品管理 / 订单管理 / 系统设置

## 本地启动

[公司机 2026-11-27] 环境：Node 22，MySQL 5.5+（远程服务器需放行 3306 端口并把本机 IP 加入账号授权白名单）。

```bash
# 1. 安装依赖（请自行执行）
npm install

# 2. 配置环境变量
cp .env.example .env
# 编辑 .env：填写 DATABASE_URL / JWT_SECRET / 管理员账号

# 3. 初始化数据库（建表 + 创建初始管理员）
npm run db:init

# 4. 启动前端（5174 起，端口占用自动顺延）+ 后端（3001）
npm run dev
```

访问 http://localhost:5174 。初始管理员账号为 `.env` 中的 `ADMIN_PHONE` / `ADMIN_PASSWORD`，登录后进入「管理」页。

## 常用命令

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 同时启动前后端 |
| `npm run dev:web` | 仅前端 |
| `npm run dev:api` | 仅后端 |
| `npm run typecheck` | 前后端 TypeScript 检查 |
| `npm run build` | 生产构建 |
| `npm run db:init` | 建表并创建初始管理员（幂等） |

## 数据库说明

`server/schema.sql` 定义 `users`、`recharge_orders`、`transfers`、`asset_logs`、`announcements`、`system_messages`、`message_reads`、`feedbacks`、`shop_applications`、`products`、`cart_items`、`orders`、`order_items`、`admin_logs`、`app_settings` 十五张表（协议、钱包开关、收款银行 / 账号 / 收款码均存 `app_settings`）。四个金额字段使用 `DECIMAL(18,2)`，避免浮点误差。所有密码使用 bcrypt 哈希存储，明文不会落库。远程 MySQL 需在服务商后台放行 3306 端口并把你的公网 IP 加入账号授权（报 `ERROR 1130` 即 IP 未授权，报 `Access denied to database` 即库名或库权限不对）。建表脚本兼容 MySQL 5.5：只用 `TIMESTAMP DEFAULT CURRENT_TIMESTAMP`，`updated_at` 由代码层 `NOW()` 维护。**收款码字段必须用 `TEXT` 不能用 `MEDIUMTEXT`**——MySQL 5.5 + mysql2 读取 MEDIUMTEXT 每行要数秒甚至卡死；图片在前端压缩到 base64 ≤ 60000 字符。

## 接口一览

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/auth/register` | 注册 |
| POST | `/api/auth/login` | 登录 |
| GET | `/api/user/me` | 当前用户 |
| PATCH | `/api/user/me` | 修改资料（需二级密码） |
| PATCH | `/api/user/me/password` | 修改一级密码 |
| GET | `/api/admin/users` | 用户列表（搜索/分页） |
| PATCH | `/api/admin/users/:id` | 管理员修改用户 |
| POST | `/api/admin/users/:id/reset-password` | 重置密码 |
| GET | `/api/admin/logs` | 操作日志 |
| GET | `/api/settings/agreement` | 读取会员协议（公开） |
| PUT | `/api/settings/agreement` | 管理员保存会员协议 |
| GET | `/api/settings/recharge` | 读取钱包开关与收款信息（公开） |
| PUT | `/api/settings/recharge` | 管理员保存钱包开关与收款信息 |
| POST | `/api/recharge` | 会员提交汇款金额 / 电话 / 凭证 |
| GET | `/api/admin/recharges` | 汇款列表（搜索 / 状态 / 分页） |
| GET | `/api/admin/recharges/:id` | 汇款单详情（含凭证） |
| PATCH | `/api/admin/recharges/:id` | 确认（1）或驳回（2）汇款 |
| POST | `/api/transfer` | 会员钱包 / 积分转账（实时到账） |
| GET | `/api/admin/transfers` | 转账记录（搜索 / 类型 / 分页） |
| GET | `/api/user/asset-logs` | 会员资产收支明细（类型 / 分页） |
| PATCH | `/api/user/me/secondary-password` | 修改二级密码 |
| POST / GET | `/api/user/shop-applications` | 提交 / 查看店铺申请 |
| GET | `/api/content/announcements` | 会员公告列表 / 详情 |
| GET | `/api/content/messages` | 会员系统消息列表 / 详情（自动标记已读） |
| POST / GET | `/api/content/feedbacks` | 提交 / 查看留言反馈 |
| GET | `/api/shop/products` | 上架商品 |
| GET / POST / PATCH / DELETE | `/api/shop/cart` | 购物车 |
| POST / GET | `/api/shop/orders` | 提交 / 查看订单 |
| GET / POST / PUT / DELETE | `/api/admin/announcements`、`/api/admin/messages` | 公告与系统消息管理 |
| GET / PATCH | `/api/admin/feedbacks`、`/api/admin/shop-applications` | 留言回复 / 店铺审核 |
| GET / POST / PUT / DELETE | `/api/admin/products` | 商品管理 |
| GET / PATCH | `/api/admin/orders` | 订单管理 |
