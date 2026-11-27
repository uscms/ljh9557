/** 常用银行 / 收款渠道，用于开户行下拉选择。末尾保留「其他」由用户手填。 */
export const banks = [
  '中国工商银行',
  '中国农业银行',
  '中国银行',
  '中国建设银行',
  '交通银行',
  '中国邮政储蓄银行',
  '招商银行',
  '中信银行',
  '中国光大银行',
  '华夏银行',
  '中国民生银行',
  '广发银行',
  '兴业银行',
  '平安银行',
  '上海浦东发展银行',
  '渤海银行',
  '浙商银行',
  '恒丰银行',
  '北京银行',
  '上海银行',
  '江苏银行',
  '宁波银行',
  '南京银行',
  '杭州银行',
  '广州银行',
  '成都银行',
  '重庆银行',
  '农村信用社',
  '北京农村商业银行',
  '上海农村商业银行',
  '深圳农村商业银行',
  '支付宝',
  '微信支付',
]

/** 把数据库里存的「工商银行 XX 支行」拆成下拉项 + 支行文本，兼容历史手输数据。 */
export function splitBank(value: string): { bank: string; branch: string } {
  if (!value) return { bank: '', branch: '' }
  const hit = banks
    .filter(b => value === b || value.startsWith(b))
    .sort((a, b) => b.length - a.length)[0]
  if (!hit) return { bank: '', branch: value }
  return { bank: hit, branch: value.slice(hit.length).trim() }
}
