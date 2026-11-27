/** 图片统一压缩为 base64：MySQL TEXT 约 64KB，控制在 60000 字符内。 */
export const MAX_BASE64 = 60000

export function readImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) return Promise.reject(new Error('请选择图片文件'))
  if (file.size > 5 * 1024 * 1024) return Promise.reject(new Error('图片不能超过 5MB'))
  if (file.size <= 40 * 1024) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => {
        const data = String(reader.result)
        if (data.length > MAX_BASE64) reject(new Error('图片过大，请换一张'))
        else resolve(data)
      }
      reader.onerror = () => reject(new Error('读取图片失败'))
      reader.readAsDataURL(file)
    })
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, 800 / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(img.width * scale))
      canvas.height = Math.max(1, Math.round(img.height * scale))
      const ctx = canvas.getContext('2d')
      if (!ctx) { URL.revokeObjectURL(url); reject(new Error('图片处理失败')); return }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      let data = canvas.toDataURL('image/png')
      if (data.length > MAX_BASE64) data = canvas.toDataURL('image/jpeg', 0.75)
      if (data.length > MAX_BASE64) { reject(new Error('图片压缩后仍过大，请换一张')); return }
      resolve(data)
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('图片读取失败')) }
    img.src = url
  })
}
