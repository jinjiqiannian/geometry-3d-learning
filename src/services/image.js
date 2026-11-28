/**
 * 图片工具。
 *
 * 从 photoOcr.js 抽出来的唯一保留函数：压缩图片到 dataURL。
 * 云端识图相关代码已随数理功能一并移除（见 docs/DECISIONS.md D6）。
 *
 * @param {File} file 原始图片文件
 * @param {number} max 最长边像素上限
 * @param {number} quality JPEG 质量 0–1
 * @returns {Promise<string>} dataURL
 */
export function compressComposeImage(file, max = 1280, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        let w = img.width
        let h = img.height
        const scale = Math.min(1, max / Math.max(w, h))
        w = Math.round(w * scale)
        h = Math.round(h * scale)
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('无法压缩图片'))
          return
        }
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.onerror = () => reject(new Error('图片损坏'))
      img.src = reader.result
    }
    reader.onerror = () => reject(new Error('读取失败'))
    reader.readAsDataURL(file)
  })
}
