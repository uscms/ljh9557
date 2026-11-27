-- 游戏注册用户管理系统 · PostgreSQL 18 表结构

CREATE TABLE IF NOT EXISTS users (
  id             BIGSERIAL PRIMARY KEY,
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
  wallet         NUMERIC(18,2) NOT NULL DEFAULT 0,      -- 钱包
  shared_quota   NUMERIC(18,2) NOT NULL DEFAULT 0,      -- 共享额度
  points         NUMERIC(18,2) NOT NULL DEFAULT 0,      -- 积分
  voucher        NUMERIC(18,2) NOT NULL DEFAULT 0,      -- 抵用券
  role           VARCHAR(10)  NOT NULL DEFAULT 'user',  -- user / admin
  status         SMALLINT     NOT NULL DEFAULT 1,       -- 1 正常 / 0 禁用
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_inviter_no ON users (inviter_no);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users (created_at DESC);

-- 管理员操作日志
CREATE TABLE IF NOT EXISTS admin_logs (
  id         BIGSERIAL PRIMARY KEY,
  admin_id   BIGINT      NOT NULL REFERENCES users(id),
  target_id  BIGINT,
  action     VARCHAR(64) NOT NULL,
  detail     TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
