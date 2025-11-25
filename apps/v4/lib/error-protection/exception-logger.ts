import { ExceptionType, ExceptionContext, ErrorProtectionConfig } from './types'
import { exceptionRegistry } from './exception-registry'

class ExceptionLogger {
  private config: ErrorProtectionConfig
  private logs: ExceptionContext[] = []

  constructor(config: ErrorProtectionConfig) {
    this.config = config
  }

  /**
   * 记录异常日志
   * @param context 异常上下文
   */
  log(context: ExceptionContext): void {
    // 添加环境信息
    const enrichedContext = this.enrichContext(context)

    // 保存到内存日志
    this.logs.push(enrichedContext)

    // 限制日志数量，防止内存溢出
    if (this.logs.length > 1000) {
      this.logs.shift()
    }

    // 根据日志级别输出到控制台
    this.outputToConsole(enrichedContext)

    // 触发异常注册表中的处理函数
    exceptionRegistry.trigger(enrichedContext)
  }

  /**
   * 丰富异常上下文信息
   * @param context 原始异常上下文
   */
  private enrichContext(context: ExceptionContext): ExceptionContext {
    return {
      ...context,
      environment: {
        ...context.environment,
        browser: this.getBrowserInfo(),
        network: this.getNetworkInfo(),
        userAgent: navigator.userAgent,
        url: window.location.href,
      },
    }
  }

  /**
   * 获取浏览器信息
   */
  private getBrowserInfo(): Record<string, any> {
    const userAgent = navigator.userAgent
    let browserName = 'Unknown'
    let browserVersion = 'Unknown'

    // 简单的浏览器检测
    if (userAgent.includes('Chrome')) {
      browserName = 'Chrome'
      browserVersion = userAgent.match(/Chrome\/([0-9.]+)/)?.[1] || 'Unknown'
    } else if (userAgent.includes('Firefox')) {
      browserName = 'Firefox'
      browserVersion = userAgent.match(/Firefox\/([0-9.]+)/)?.[1] || 'Unknown'
    } else if (userAgent.includes('Safari')) {
      browserName = 'Safari'
      browserVersion = userAgent.match(/Version\/([0-9.]+)/)?.[1] || 'Unknown'
    } else if (userAgent.includes('Edge')) {
      browserName = 'Edge'
      browserVersion = userAgent.match(/Edge\/([0-9.]+)/)?.[1] || 'Unknown'
    }

    return {
      name: browserName,
      version: browserVersion,
      language: navigator.language,
      platform: navigator.platform,
    }
  }

  /**
   * 获取网络信息
   */
  private getNetworkInfo(): Record<string, any> {
    return {
      type: navigator.connection?.type || 'Unknown',
      effectiveType: navigator.connection?.effectiveType || 'Unknown',
      downlink: navigator.connection?.downlink || 'Unknown',
      rtt: navigator.connection?.rtt || 'Unknown',
    }
  }

  /**
   * 输出日志到控制台
   * @param context 异常上下文
   */
  private outputToConsole(context: ExceptionContext): void {
    if (!this.config.enabled) return

    const { type, message, scene, timestamp, environment } = context
    const time = new Date(timestamp).toISOString()

    const logMessage = `[${time}] [${type}] ${message}${scene ? ` (Scene: ${scene})` : ''}`

    switch (this.config.logLevel) {
      case 'debug':
        console.debug(logMessage, environment, context.stack)
        break
      case 'info':
        console.info(logMessage, environment)
        break
      case 'warn':
        console.warn(logMessage, environment)
        break
      case 'error':
        console.error(logMessage, environment, context.stack)
        break
    }
  }

  /**
   * 获取所有日志
   */
  getLogs(): ExceptionContext[] {
    return [...this.logs]
  }

  /**
   * 清空所有日志
   */
  clearLogs(): void {
    this.logs = []
  }

  /**
   * 获取异常统计数据
   */
  getStats(): any {
    const stats = {
      total: this.logs.length,
      byType: {} as Record<ExceptionType, number>,
      topScenes: [] as Array<{ scene: string; count: number }>,
    }

    // 初始化类型统计
    Object.values(ExceptionType).forEach(type => {
      stats.byType[type as ExceptionType] = 0
    })

    // 统计异常类型
    this.logs.forEach(log => {
      stats.byType[log.type]++
    })

    // 统计场景
    const sceneCounts = new Map<string, number>()
    this.logs.forEach(log => {
      if (log.scene) {
        sceneCounts.set(log.scene, (sceneCounts.get(log.scene) || 0) + 1)
      }
    })

    // 转换为Top场景数组
    stats.topScenes = Array.from(sceneCounts.entries())
      .map(([scene, count]) => ({ scene, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3)

    return stats
  }
}

// 默认配置
export const defaultErrorProtectionConfig: ErrorProtectionConfig = {
  enabled: process.env.NODE_ENV === 'production',
  logLevel: process.env.NODE_ENV === 'production' ? 'warn' : 'debug',
  retryStrategy: {
    maxRetries: 3,
    initialDelay: 1000,
    backoffFactor: 2,
  },
  networkTimeout: 10000,
  memoryThreshold: 500,
  domUpdateThrottle: 100,
}

// 创建全局异常日志器实例
export const exceptionLogger = new ExceptionLogger(defaultErrorProtectionConfig)
