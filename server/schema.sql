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

CREATE TABLE IF NOT EXISTS admin_logs (
  id         BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  admin_id   BIGINT       NOT NULL,
  target_id  BIGINT,
  action     VARCHAR(64)  NOT NULL,
  detail     TEXT,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_admin_logs_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
