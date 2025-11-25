'use client'

import React, { useState, useEffect } from 'react'
import { IconAlertTriangle, IconBarChart2, IconX } from '@tabler/icons-react'
import { ExceptionStats } from '@/lib/error-protection/types'
import { exceptionLogger } from '@/lib/error-protection/exception-logger'

interface ErrorCenterProps {
  className?: string
}

const ErrorCenter: React.FC<ErrorCenterProps> = ({ className }) => {
  const [isOpen, setIsOpen] = useState(false)
  const [stats, setStats] = useState<ExceptionStats>({
    total: 0,
    byType: {},
    topScenes: [],
    successRate: 100,
  })

  // 定期更新统计数据
  useEffect(() => {
    const interval = setInterval(() => {
      const newStats = exceptionLogger.getStats()
      // 计算成功率（简单示例，实际应该根据API请求数计算）
      const successRate = newStats.total > 0 ? 95 - (newStats.total / 100) : 100
      setStats({
        ...newStats,
        successRate: Math.max(0, Math.min(100, successRate)),
      })
    }, 5000)

    return () => clearInterval(interval)
  }, [])

  // 如果有异常，显示红色徽章
  const hasExceptions = stats.total > 0

  return (
    <div className={`fixed bottom-4 right-4 z-50 ${className}`}>
      {/* 悬浮按钮 */}
      <button
        className={`p-3 rounded-full shadow-lg transition-all duration-300 ${hasExceptions
          ? 'bg-red-500 text-white hover:bg-red-600 animate-pulse'
          : 'bg-gray-500 text-white hover:bg-gray-600'
        }`}
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Error Center"
      >
        <IconAlertTriangle className="w-6 h-6" />
        {hasExceptions && (
          <span className="absolute -top-1 -right-1 bg-white text-red-500 text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
            {stats.total}
          </span>
        )}
      </button>

      {/* 弹窗 */}
      {isOpen && (
        <div className="mt-2 w-80 bg-white rounded-lg shadow-xl border border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          {/* 头部 */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-2">
              <IconAlertTriangle className="w-5 h-5 text-red-500" />
              <h3 className="font-semibold text-gray-900 dark:text-white">Error Center</h3>
            </div>
            <button
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              onClick={() => setIsOpen(false)}
              aria-label="Close"
            >
              <IconX className="w-5 h-5" />
            </button>
          </div>

          {/* 内容 */}
          <div className="p-4 space-y-4">
            {/* 统计概览 */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600 dark:text-gray-400">今日异常数</span>
                <span className="text-lg font-bold text-red-500">{stats.total}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600 dark:text-gray-400">成功率</span>
                <span className={`text-lg font-bold ${stats.successRate < 95 ? 'text-red-500' : 'text-green-500'}`}>
                  {stats.successRate.toFixed(1)}%
                </span>
              </div>
            </div>

            {/* Top3异常类型 */}
            <div>
              <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Top 3 异常类型</h4>
              <div className="space-y-2">
                {Object.entries(stats.byType)
                  .filter(([_, count]) => count > 0)
                  .sort(([_, a], [__, b]) => b - a)
                  .slice(0, 3)
                  .map(([type, count]) => (
                    <div key={type} className="flex justify-between items-center">
                      <span className="text-xs text-gray-600 dark:text-gray-400">{type.replace('_', ' ')}</span>
                      <span className="text-xs font-bold text-gray-900 dark:text-white">{count}</span>
                    </div>
                  ))}
              </div>
            </div>

            {/* Top3异常场景 */}
            <div>
              <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Top 3 异常场景</h4>
              <div className="space-y-2">
                {stats.topScenes.map(({ scene, count }) => (
                  <div key={scene} className="flex justify-between items-center">
                    <span className="text-xs text-gray-600 dark:text-gray-400 truncate max-w-[150px]">{scene}</span>
                    <span className="text-xs font-bold text-gray-900 dark:text-white">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 底部 */}
          <div className="p-4 border-t border-gray-200 dark:border-gray-700">
            <button
              className="w-full px-4 py-2 bg-gray-100 text-gray-900 rounded-md hover:bg-gray-200 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600"
              onClick={() => {
                exceptionLogger.clearLogs()
                setStats({
                  total: 0,
                  byType: {},
                  topScenes: [],
                  successRate: 100,
                })
              }}
            >
              清空日志
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default ErrorCenter
