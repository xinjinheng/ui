/**
 * 内存监控模块，用于防止内存占用过高和 DOM 节点溢出
 */

import { exceptionLogger } from './exception-logger';

/**
 * 内存监控配置
 */
export interface MemoryGuardConfig {
  // 是否启用内存监控
  enabled: boolean;
  // 单页任务数据阈值（超过时启用虚拟滚动）
  taskListThreshold: number;
  // DOM 节点数量阈值（超过时触发告警）
  domNodeThreshold: number;
  // 内存占用阈值（MB，超过时触发告警）
  memoryThreshold: number;
  // 监控间隔（毫秒）
  monitoringInterval: number;
  // 虚拟滚动启用回调
  onVirtualScrollEnabled?: () => void;
  // DOM 节点溢出告警回调
  onDomNodeOverflow?: (nodeCount: number) => void;
  // 内存占用过高告警回调
  onMemoryHigh?: (memoryUsage: number) => void;
}

/**
 * 内存监控模块类
 */
export class MemoryGuard {
  private config: MemoryGuardConfig;
  private monitoringIntervalId: number | null = null;
  private static instance: MemoryGuard;

  private constructor(config: Partial<MemoryGuardConfig> = {}) {
    this.config = {
      enabled: true,
      taskListThreshold: 500,
      domNodeThreshold: 10000,
      memoryThreshold: 500, // 500 MB
      monitoringInterval: 5000, // 5 seconds
      ...config,
    };
  }

  /**
   * 获取单例实例
   * @param config 配置
   * @returns 内存监控模块实例
   */
  public static getInstance(config: Partial<MemoryGuardConfig> = {}): MemoryGuard {
    if (!MemoryGuard.instance) {
      MemoryGuard.instance = new MemoryGuard(config);
    }
    return MemoryGuard.instance;
  }

  /**
   * 更新配置
   * @param config 配置
   */
  public updateConfig(config: Partial<MemoryGuardConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * 启动内存监控
   */
  public startMonitoring(): void {
    if (!this.config.enabled || this.monitoringIntervalId) {
      return;
    }

    this.monitoringIntervalId = window.setInterval(() => {
      this.checkMemoryUsage();
      this.checkDomNodeCount();
    }, this.config.monitoringInterval);

    exceptionLogger.info('MemoryGuard monitoring started');
  }

  /**
   * 停止内存监控
   */
  public stopMonitoring(): void {
    if (this.monitoringIntervalId) {
      window.clearInterval(this.monitoringIntervalId);
      this.monitoringIntervalId = null;
      exceptionLogger.info('MemoryGuard monitoring stopped');
    }
  }

  /**
   * 检查内存占用
   */
  private checkMemoryUsage(): void {
    if (!navigator || !navigator.deviceMemory) {
      // 浏览器不支持内存监控
      return;
    }

    // 注意：navigator.deviceMemory 返回的是设备内存大小，而不是当前使用量
    // 要获取当前内存使用量，需要使用 Performance API（部分浏览器支持）
    if ('memory' in performance) {
      const memoryUsage = (performance as any).memory.usedJSHeapSize / 1024 / 1024; // MB
      
      if (memoryUsage > this.config.memoryThreshold) {
        exceptionLogger.warn(`High memory usage detected: ${memoryUsage.toFixed(2)} MB`);
        if (this.config.onMemoryHigh) {
          this.config.onMemoryHigh(memoryUsage);
        }
      }
    }
  }

  /**
   * 检查 DOM 节点数量
   */
  private checkDomNodeCount(): void {
    const nodeCount = document.body.getElementsByTagName('*').length;
    
    if (nodeCount > this.config.domNodeThreshold) {
      exceptionLogger.warn(`DOM node overflow detected: ${nodeCount} nodes`);
      if (this.config.onDomNodeOverflow) {
        this.config.onDomNodeOverflow(nodeCount);
      }
    }
  }

  /**
   * 检查任务列表大小，决定是否启用虚拟滚动
   * @param taskCount 任务数量
   * @returns 是否需要启用虚拟滚动
   */
  public shouldEnableVirtualScroll(taskCount: number): boolean {
    if (taskCount > this.config.taskListThreshold) {
      exceptionLogger.info(`Task list exceeds threshold (${taskCount} > ${this.config.taskListThreshold}), enabling virtual scroll`);
      if (this.config.onVirtualScrollEnabled) {
        this.config.onVirtualScrollEnabled();
      }
      return true;
    }
    return false;
  }

  /**
   * 节流函数，用于控制高频操作
   * @param func 要节流的函数
   * @param delay 节流延迟（毫秒）
   * @returns 节流后的函数
   */
  public throttle<T extends (...args: any[]) => any>(func: T, delay: number = 100): (...args: Parameters<T>) => void {
    let lastCall = 0;
    return (...args: Parameters<T>) => {
      const now = Date.now();
      if (now - lastCall >= delay) {
        lastCall = now;
        func(...args);
      }
    };
  }

  /**
   * 防抖函数，用于控制高频操作
   * @param func 要防抖的函数
   * @param delay 防抖延迟（毫秒）
   * @returns 防抖后的函数
   */
  public debounce<T extends (...args: any[]) => any>(func: T, delay: number = 100): (...args: Parameters<T>) => void {
    let timeoutId: number | null = null;
    return (...args: Parameters<T>) => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      timeoutId = window.setTimeout(() => {
        func(...args);
        timeoutId = null;
      }, delay);
    };
  }

  /**
   * 清理 DOM 节点，防止节点堆积
   * @param container 要清理的容器元素
   */
  public cleanDomNodes(container: HTMLElement): void {
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }
    exceptionLogger.info(`Cleaned DOM nodes in container: ${container.tagName}`);
  }

  /**
   * 获取当前内存使用情况
   * @returns 内存使用情况（MB）
   */
  public getCurrentMemoryUsage(): number | null {
    if ('memory' in performance) {
      return (performance as any).memory.usedJSHeapSize / 1024 / 1024;
    }
    return null;
  }

  /**
   * 获取当前 DOM 节点数量
   * @returns DOM 节点数量
   */
  public getCurrentDomNodeCount(): number {
    return document.body.getElementsByTagName('*').length;
  }
}

/**
 * 内存监控模块实例
 */
export const memoryGuard = MemoryGuard.getInstance();
