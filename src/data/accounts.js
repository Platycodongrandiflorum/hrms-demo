export const ACCOUNTS = [
  { phone: '15810805380', password: '123456', name: '张太亮', role: 'admin', roleName: '管理员' },
  { phone: '13810719785', password: '123456', name: '王亮', role: 'admin', roleName: '管理员' },
  { phone: '13810369857', password: '123456', name: '康伟民', role: 'user', roleName: '使用人' }
]

export const SMS_CODE = '123456'

export function findAccount(phone) {
  return ACCOUNTS.find((a) => a.phone === String(phone || '').trim()) || null
}
