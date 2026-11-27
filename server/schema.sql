-- 游戏注册用户管理系统 · MySQL 表结构

CREATE TABLE IF NOT EXISTS users (
  id             BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_no        VARCHAR(20)  NOT NULL UNIQUE,          -- 会员编号（作为邀请人编号给他人填写）
  phone          VARCHAR(20)  NOT NULL UNIQUE,          -- 手机号（登录账号）
  password_hash  TEXT         NOT NULL,                 -- 一级密码（bcrypt）
  secondary_hash TEXT         NOT NULL,                 -- 二级密码（bcrypt）
  inviter_no     VARCHAR(20),                           -- 注册验证码（邀请人编号）
  province       VARCHAR(64),
  city           VARCHAR(64),
  county         VARCHAR(64),
  bank_name      VARCHAR(128),                          -- 开户行
  real_name      VARCHAR(64),                           -- 姓名
  bank_account   VARCHAR(64),                           -- 账号
  qr_code_url    TEXT,                                  -- 收款码（压缩后的图片 base64，约 48KB 上限）
  wallet         DECIMAL(18,2) NOT NULL DEFAULT 0,      -- 钱包
  shared_quota   DECIMAL(18,2) NOT NULL DEFAULT 0,      -- 共享额度
  points         DECIMAL(18,2) NOT NULL DEFAULT 0,      -- 积分
  voucher        DECIMAL(18,2) NOT NULL DEFAULT 0,      -- 抵用券
  role           VARCHAR(10)  NOT NULL DEFAULT 'user',  -- user / admin
  status         TINYINT      NOT NULL DEFAULT 1,       -- 1 正常 / 0 禁用
  agreed_at      DATETIME     NULL DEFAULT NULL,           -- 注册时同意会员协议的时间
  created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NULL DEFAULT NULL,
  INDEX idx_users_inviter_no (inviter_no),
  INDEX idx_users_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 系统配置（会员协议等），管理员可在后台修改
CREATE TABLE IF NOT EXISTS app_settings (
  setting_key   VARCHAR(64)  NOT NULL PRIMARY KEY,
  setting_value TEXT,
  updated_at    DATETIME     NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 会员钱包汇款单（用户提交凭证，管理员后台核对处理）
CREATE TABLE IF NOT EXISTS recharge_orders (
  id           BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id      BIGINT       NOT NULL,
  user_no      VARCHAR(20)  NOT NULL,                    -- 提交时的会员编号快照
  real_name    VARCHAR(64),                              -- 提交时的会员姓名快照
  amount       DECIMAL(18,2) NOT NULL,                   -- 汇款金额
  phone        VARCHAR(20)  NOT NULL,                    -- 联系电话
  proof_url    TEXT,                                     -- 汇款凭证截图（压缩 base64）
  status       TINYINT      NOT NULL DEFAULT 0,          -- 0 待处理 / 1 已确认 / 2 已驳回
  submitted_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  processed_at DATETIME     NULL DEFAULT NULL,
  INDEX idx_recharge_user (user_id),
  INDEX idx_recharge_status (status),
  INDEX idx_recharge_submitted (submitted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 会员间转账记录（钱包 / 积分，实时到账）
CREATE TABLE IF NOT EXISTS transfers (
  id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  from_user_id  BIGINT       NOT NULL,
  from_user_no  VARCHAR(20)  NOT NULL,
  to_user_id    BIGINT       NOT NULL,
  to_user_no    VARCHAR(20)  NOT NULL,
  type          VARCHAR(10)  NOT NULL,                  -- wallet / points
  amount        DECIMAL(18,2) NOT NULL,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_transfer_from (from_user_id),
  INDEX idx_transfer_to (to_user_id),
  INDEX idx_transfer_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 会员资产收支明细（钱包 / 共享额度 / 积分 / 抵用券）
CREATE TABLE IF NOT EXISTS asset_logs (
  id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id       BIGINT       NOT NULL,
  user_no       VARCHAR(20)  NOT NULL,
  asset_type    VARCHAR(20)  NOT NULL,                  -- wallet / shared_quota / points / voucher
  direction     TINYINT      NOT NULL,                  -- 1 收入 / 0 支出
  amount        DECIMAL(18,2) NOT NULL,
  balance_after DECIMAL(18,2) NOT NULL,
  remark        VARCHAR(128),
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_asset_logs_user_type (user_id, asset_type, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 公告（管理员发布）
CREATE TABLE IF NOT EXISTS announcements (
  id          BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  title       VARCHAR(128) NOT NULL,
  content     TEXT,
  status      TINYINT      NOT NULL DEFAULT 1,            -- 1 发布 / 0 下架
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NULL DEFAULT NULL,
  INDEX idx_announcements_status (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 系统消息（管理员发布，会员收件箱）
CREATE TABLE IF NOT EXISTS system_messages (
  id          BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  title       VARCHAR(128) NOT NULL,
  content     TEXT,
  status      TINYINT      NOT NULL DEFAULT 1,            -- 1 发布 / 0 下架
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NULL DEFAULT NULL,
  INDEX idx_messages_status (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 会员已读标记
CREATE TABLE IF NOT EXISTS message_reads (
  id          BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id     BIGINT       NOT NULL,
  message_id  BIGINT       NOT NULL,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_message_read (user_id, message_id),
  INDEX idx_message_reads_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 会员留言反馈
CREATE TABLE IF NOT EXISTS feedbacks (
  id          BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id     BIGINT       NOT NULL,
  user_no     VARCHAR(20)  NOT NULL,
  phone       VARCHAR(20)  NOT NULL,
  content     TEXT         NOT NULL,
  reply       TEXT,
  status      TINYINT      NOT NULL DEFAULT 0,            -- 0 待处理 / 1 已回复
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  replied_at  DATETIME     NULL DEFAULT NULL,
  INDEX idx_feedbacks_user (user_id),
  INDEX idx_feedbacks_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 店铺申请
CREATE TABLE IF NOT EXISTS shop_applications (
  id          BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id     BIGINT       NOT NULL,
  user_no     VARCHAR(20)  NOT NULL,
  real_name   VARCHAR(64),
  phone       VARCHAR(20)  NOT NULL,
  shop_name   VARCHAR(128) NOT NULL,
  category    VARCHAR(64),
  reason      TEXT,
  status      TINYINT      NOT NULL DEFAULT 0,            -- 0 待审 / 1 通过 / 2 驳回
  remark      VARCHAR(256),
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at DATETIME     NULL DEFAULT NULL,
  INDEX idx_shop_apps_user (user_id),
  INDEX idx_shop_apps_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 商城商品
CREATE TABLE IF NOT EXISTS products (
  id          BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(128) NOT NULL,
  description TEXT,
  image_url   TEXT,
  price       DECIMAL(18,2) NOT NULL DEFAULT 0,
  stock       INT          NOT NULL DEFAULT 0,
  status      TINYINT      NOT NULL DEFAULT 1,            -- 1 上架 / 0 下架
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NULL DEFAULT NULL,
  INDEX idx_products_status (status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 购物车
CREATE TABLE IF NOT EXISTS cart_items (
  id          BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id     BIGINT       NOT NULL,
  product_id  BIGINT       NOT NULL,
  quantity    INT          NOT NULL DEFAULT 1,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NULL DEFAULT NULL,
  UNIQUE KEY uk_cart_user_product (user_id, product_id),
  INDEX idx_cart_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 订单
CREATE TABLE IF NOT EXISTS orders (
  id           BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_no     VARCHAR(40)  NOT NULL UNIQUE,
  user_id      BIGINT       NOT NULL,
  user_no      VARCHAR(20)  NOT NULL,
  total_amount DECIMAL(18,2) NOT NULL,
  status       TINYINT      NOT NULL DEFAULT 0,           -- 0 待付款 / 1 已付款 / 2 已发货 / 3 完成 / 4 取消
  remark       VARCHAR(256),
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME     NULL DEFAULT NULL,
  INDEX idx_orders_user (user_id),
  INDEX idx_orders_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 订单明细
CREATE TABLE IF NOT EXISTS order_items (
  id           BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_id     BIGINT       NOT NULL,
  product_id   BIGINT       NOT NULL,
  product_name VARCHAR(128) NOT NULL,
  price        DECIMAL(18,2) NOT NULL,
  quantity     INT          NOT NULL,
  INDEX idx_order_items_order (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_logs (
  id         BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  admin_id   BIGINT       NOT NULL,
  target_id  BIGINT,
  action     VARCHAR(64)  NOT NULL,
  detail     TEXT,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_admin_logs_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
