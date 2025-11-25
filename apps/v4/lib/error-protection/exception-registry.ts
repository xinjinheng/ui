import { ExceptionType, ExceptionContext, ExceptionHandler } from './types'

class ExceptionRegistry {
  private handlers: Map<ExceptionType | string, ExceptionHandler[]>

  constructor() {
    this.handlers = new Map()
  }

  /**
   * 注册异常处理函数
   * @param type 异常类型或自定义类型字符串
   * @param handler 异常处理函数
   */
  register(type: ExceptionType | string, handler: ExceptionHandler): void {
    if (!this.handlers.has(type)) {
      this.handlers.set(type, [])
    }
    this.handlers.get(type)!.push(handler)
  }

  /**
   * 注销异常处理函数
   * @param type 异常类型或自定义类型字符串
   * @param handler 异常处理函数
   */
  unregister(type: ExceptionType | string, handler: ExceptionHandler): void {
    const handlers = this.handlers.get(type)
    if (handlers) {
      const index = handlers.indexOf(handler)
      if (index > -1) {
        handlers.splice(index, 1)
      }
    }
  }

  /**
   * 触发异常处理
   * @param context 异常上下文
   */
  trigger(context: ExceptionContext): void {
    // 处理特定类型的异常
    const typeHandlers = this.handlers.get(context.type) || []
    typeHandlers.forEach(handler => handler(context))

    // 处理所有类型的异常
    const allHandlers = this.handlers.get('*') || []
    allHandlers.forEach(handler => handler(context))
  }

  /**
   * 获取所有注册的异常类型
   */
  getRegisteredTypes(): Array<ExceptionType | string> {
    return Array.from(this.handlers.keys())
  }
}

// 创建全局异常注册表实例
export const exceptionRegistry = new ExceptionRegistry()
