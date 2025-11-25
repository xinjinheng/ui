import { ExceptionType, ExceptionContext, ErrorProtectionConfig } from './types'
import { exceptionLogger, defaultErrorProtectionConfig } from './exception-logger'

class ResourceGuard {
  private config: ErrorProtectionConfig
  private memoryCheckInterval?: NodeJS.Timeout
  private domUpdateTimers: Map<string, NodeJS.Timeout> = new Map()

  constructor(config: ErrorProtectionConfig) {
    this.config = config
  }

  /**
   * 初始化资源监控
   */
  initialize(): void {
    if (this.config.enabled) {
      // 启动内存监控
      this.startMemoryMonitoring()
    }
  }

  /**
   * 销毁资源监控
   */
  destroy(): void {
    // 停止内存监控
    if (this.memoryCheckInterval) {
      clearInterval(this.memoryCheckInterval)
    }

    // 清除所有DOM更新定时器
    this.domUpdateTimers.forEach(timer => clearTimeout(timer))
    this.domUpdateTimers.clear()
  }

  /**
   * 启动内存监控
   */
  private startMemoryMonitoring(): void {
    // 每30秒检查一次内存占用
    this.memoryCheckInterval = setInterval(() => {
      this.checkMemoryUsage()
    }, 30000)
  }

  /**
   * 检查内存占用
   */
  private checkMemoryUsage(): void {
    if (typeof performance !== 'undefined' && 'memory' in performance) {
      const memory = (performance as any).memory
      const usedMemoryMB = memory.usedJSHeapSize / 1024 / 1024

      // 如果内存占用超过阈值，记录警告
      if (usedMemoryMB > this.config.memoryThreshold) {
        const context: ExceptionContext = {
          type: ExceptionType.RESOURCE_ERROR,
          message: `High memory usage detected: ${usedMemoryMB.toFixed(2)} MB`,
          environment: {
            usedMemoryMB,
            totalMemoryMB: memory.totalJSHeapSize / 1024 / 1024,
            jsHeapSizeLimitMB: memory.jsHeapSizeLimit / 1024 / 1024,
          },
          timestamp: Date.now(),
        }

        exceptionLogger.log(context)
      }
    }
  }

  /**
   * 节流DOM更新
   * @param key 唯一标识，用于区分不同的DOM更新操作
   * @param callback 要执行的DOM更新回调
   */
  throttleDomUpdate(key: string, callback: () => void): void {
    // 如果已经有定时器在运行，清除它
    if (this.domUpdateTimers.has(key)) {
      clearTimeout(this.domUpdateTimers.get(key)!)
    }

    // 创建新的定时器
    const timer = setTimeout(() => {
      try {
        callback()
      } catch (error) {
        const context: ExceptionContext = {
          type: ExceptionType.RESOURCE_ERROR,
          message: error instanceof Error ? error.message : 'DOM update failed',
          scene: `DOM update: ${key}`,
          timestamp: Date.now(),
        }

        exceptionLogger.log(context)
      }

      // 清除定时器
      this.domUpdateTimers.delete(key)
    }, this.config.domUpdateThrottle)

    this.domUpdateTimers.set(key, timer)
  }

  /**
   * 检查任务列表大小，超过阈值时建议使用虚拟滚动
   * @param taskCount 任务数量
   * @param scene 触发场景
   */
  checkTaskListSize(taskCount: number, scene?: string): void {
    if (taskCount > this.config.memoryThreshold) {
      const context: ExceptionContext = {
        type: ExceptionType.RESOURCE_ERROR,
        message: `Large task list detected: ${taskCount} items. Consider using virtual scrolling.`,
        scene,
        timestamp: Date.now(),
      }

      exceptionLogger.log(context)
    }
  }

  /**
   * 检查DOM节点数量
   * @param container 容器元素
   * @param maxNodes 最大节点数量阈值
   * @param scene 触发场景
   */
  checkDomNodeCount(container: HTMLElement, maxNodes: number, scene?: string): void {
    const nodeCount = container.querySelectorAll('*').length

    if (nodeCount > maxNodes) {
      const context: ExceptionContext = {
        type: ExceptionType.RESOURCE_ERROR,
        message: `High DOM node count detected: ${nodeCount} nodes.`,
        scene,
        environment: {
          container: container.tagName,
          nodeCount,
          maxNodes,
        },
        timestamp: Date.now(),
      }

      exceptionLogger.log(context)
    }
  }
}

// 创建全局资源监控实例
export const resourceGuard = new ResourceGuard(defaultErrorProtectionConfig)
