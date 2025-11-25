'use client'

import React, { useState, useEffect } from 'react'
import { IconBarChart2, IconClock, IconMemoryStick, IconX } from '@tabler/icons-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts'
import { PerformanceMetrics } from '@/lib/error-protection/types'

interface PerformanceDashboardProps {
  className?: string
}

const PerformanceDashboard: React.FC<PerformanceDashboardProps> = ({ className }) => {
  const [isOpen, setIsOpen] = useState(false)
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    apiResponseTime: [],
    componentRenderTime: [],
    memoryUsage: [],
  })

  // 模拟性能数据
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now()

      // 模拟API响应时间（100-500ms）
      const apiTime = Math.floor(Math.random() * 400) + 100

      // 模拟组件渲染时间（10-100ms）
      const componentTime = Math.floor(Math.random() * 90) + 10

      // 模拟内存占用（50-200MB）
      const memoryUsage = Math.floor(Math.random() * 150) + 50

      setMetrics(prev => ({
        apiResponseTime: [...prev.apiResponseTime, { url: '/api/data', time: apiTime, timestamp: now }].slice(-20),
        componentRenderTime: [...prev.componentRenderTime, { component: 'DataTable', time: componentTime, timestamp: now }].slice(-20),
        memoryUsage: [...prev.memoryUsage, { usage: memoryUsage, timestamp: now }].slice(-20),
      }))
    }, 3000)

    return () => clearInterval(interval)
  }, [])

  // 格式化时间戳
  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp)
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}:${date.getSeconds().toString().padStart(2, '0')}`
  }

  // 检查是否有性能指标超过阈值
  const hasPerformanceIssues = () => {
    // API响应时间超过300ms
    const slowApi = metrics.apiResponseTime.some(item => item.time > 300)
    // 组件渲染时间超过50ms
    const slowComponent = metrics.componentRenderTime.some(item => item.time > 50)
    // 内存占用超过150MB
    const highMemory = metrics.memoryUsage.some(item => item.usage > 150)

    return slowApi || slowComponent || highMemory
  }

  return (
    <div className={`fixed bottom-20 right-4 z-50 ${className}`}>
      {/* 悬浮按钮 */}
      <button
        className={`p-3 rounded-full shadow-lg transition-all duration-300 ${hasPerformanceIssues()
          ? 'bg-yellow-500 text-white hover:bg-yellow-600 animate-pulse'
          : 'bg-blue-500 text-white hover:bg-blue-600'
        }`}
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Performance Dashboard"
      >
        <IconBarChart2 className="w-6 h-6" />
      </button>

      {/* 弹窗 */}
      {isOpen && (
        <div className="mt-2 w-96 bg-white rounded-lg shadow-xl border border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          {/* 头部 */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-2">
              <IconBarChart2 className="w-5 h-5 text-blue-500" />
              <h3 className="font-semibold text-gray-900 dark:text-white">Performance Dashboard</h3>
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
          <div className="p-4 space-y-6">
            {/* API响应时间 */}
            <div>
              <div className="flex items-center space-x-2 mb-3">
                <IconClock className="w-4 h-4 text-blue-500" />
                <h4 className="text-sm font-medium text-gray-900 dark:text-white">API Response Time</h4>
              </div>
              <div className="h-32">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={metrics.apiResponseTime}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" dark:stroke="#374151" />
                    <XAxis dataKey="timestamp" tickFormatter={formatTime} tick={{ fontSize: 10 }} stroke="#6b7280" dark:stroke="#9ca3af" />
                    <YAxis tick={{ fontSize: 10 }} stroke="#6b7280" dark:stroke="#9ca3af" />
                    <Tooltip formatter={(value) => [`${value}ms`, 'Time']} labelFormatter={formatTime} />
                    <Line type="monotone" dataKey="time" stroke="#3b82f6" strokeWidth={2} dot={{ r: 2 }} activeDot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 组件渲染时间 */}
            <div>
              <div className="flex items-center space-x-2 mb-3">
                <IconClock className="w-4 h-4 text-green-500" />
                <h4 className="text-sm font-medium text-gray-900 dark:text-white">Component Render Time</h4>
              </div>
              <div className="h-32">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics.componentRenderTime}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" dark:stroke="#374151" />
                    <XAxis dataKey="timestamp" tickFormatter={formatTime} tick={{ fontSize: 10 }} stroke="#6b7280" dark:stroke="#9ca3af" />
                    <YAxis tick={{ fontSize: 10 }} stroke="#6b7280" dark:stroke="#9ca3af" />
                    <Tooltip formatter={(value) => [`${value}ms`, 'Time']} labelFormatter={formatTime} />
                    <Bar dataKey="time" radius={[4, 4, 0, 0]}>
                      {metrics.componentRenderTime.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.time > 50 ? '#ef4444' : '#10b981'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 内存占用 */}
            <div>
              <div className="flex items-center space-x-2 mb-3">
                <IconMemoryStick className="w-4 h-4 text-purple-500" />
                <h4 className="text-sm font-medium text-gray-900 dark:text-white">Memory Usage</h4>
              </div>
              <div className="h-32">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={metrics.memoryUsage}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" dark:stroke="#374151" />
                    <XAxis dataKey="timestamp" tickFormatter={formatTime} tick={{ fontSize: 10 }} stroke="#6b7280" dark:stroke="#9ca3af" />
                    <YAxis tick={{ fontSize: 10 }} stroke="#6b7280" dark:stroke="#9ca3af" />
                    <Tooltip formatter={(value) => [`${value}MB`, 'Usage']} labelFormatter={formatTime} />
                    <Line type="monotone" dataKey="usage" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 2 }} activeDot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default PerformanceDashboard
