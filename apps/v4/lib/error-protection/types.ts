// 异常类型定义
export enum ExceptionType {
  NULL_POINTER = 'NULL_POINTER',
  NETWORK_ERROR = 'NETWORK_ERROR',
  DATA_ERROR = 'DATA_ERROR',
  RESOURCE_ERROR = 'RESOURCE_ERROR',
  UNKNOWN = 'UNKNOWN',
}

// 异常上下文接口
export interface ExceptionContext {
  type: ExceptionType
  message: string
  stack?: string
  scene?: string
  environment?: Record<string, any>
  timestamp: number
}

// 异常处理函数类型
export type ExceptionHandler = (context: ExceptionContext) => void

// 重试策略配置
export interface RetryStrategyConfig {
  maxRetries: number
  initialDelay: number
  backoffFactor: number
}

// 安全请求配置
export interface SafeFetchConfig {
  retryStrategy?: RetryStrategyConfig
  timeout?: number
  fallbackData?: any
  scene?: string
}

// 错误防护配置
export interface ErrorProtectionConfig {
  enabled: boolean
  logLevel: 'debug' | 'info' | 'warn' | 'error'
  retryStrategy: RetryStrategyConfig
  networkTimeout: number
  memoryThreshold: number
  domUpdateThrottle: number
}

// 异常统计数据
export interface ExceptionStats {
  total: number
  byType: Record<ExceptionType, number>
  topScenes: Array<{ scene: string; count: number }>
  successRate: number
}

// 性能指标数据
export interface PerformanceMetrics {
  apiResponseTime: Array<{ url: string; time: number; timestamp: number }>
  componentRenderTime: Array<{ component: string; time: number; timestamp: number }>
  memoryUsage: Array<{ usage: number; timestamp: number }>
}
