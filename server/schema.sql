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
  qr_code_url    TEXT,                                  -- 收款码（图片地址/base64）
  wallet         DECIMAL(18,2) NOT NULL DEFAULT 0,      -- 钱包
  shared_quota   DECIMAL(18,2) NOT NULL DEFAULT 0,      -- 共享额度
  points         DECIMAL(18,2) NOT NULL DEFAULT 0,      -- 积分
  voucher        DECIMAL(18,2) NOT NULL DEFAULT 0,      -- 抵用券
  role           VARCHAR(10)  NOT NULL DEFAULT 'user',  -- user / admin
  status         TINYINT      NOT NULL DEFAULT 1,       -- 1 正常 / 0 禁用
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_inviter_no (inviter_no),
  INDEX idx_users_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admin_logs (
  id         BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
  admin_id   BIGINT       NOT NULL,
  target_id  BIGINT,
  action     VARCHAR(64)  NOT NULL,
  detail     TEXT,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_admin_logs_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
