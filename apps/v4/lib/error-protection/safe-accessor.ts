import { ExceptionType, ExceptionContext } from './types'
import { exceptionLogger } from './exception-logger'

class SafeAccessor {
  /**
   * 安全访问嵌套字段
   * @param obj 要访问的对象
   * @param path 字段路径，如 'a.b.c'
   * @param defaultValue 默认值
   * @param scene 触发场景
   */
  safeGet<T = any>(obj: any, path: string, defaultValue: T, scene?: string): T {
    try {
      const keys = path.split('.')
      let result: any = obj

      for (const key of keys) {
        if (result === null || result === undefined) {
          throw new Error(`Field ${key} is null or undefined in path ${path}`)
        }
        result = result[key]
      }

      return result !== undefined ? result : defaultValue
    } catch (error) {
      const context: ExceptionContext = {
        type: ExceptionType.NULL_POINTER,
        message: error instanceof Error ? error.message : 'Safe access failed',
        scene,
        timestamp: Date.now(),
      }

      exceptionLogger.log(context)
      return defaultValue
    }
  }

  /**
   * 安全解析JSON
   * @param json JSON字符串
   * @param defaultValue 默认值
   * @param scene 触发场景
   */
  safeParse<T = any>(json: string, defaultValue: T, scene?: string): T {
    try {
      return JSON.parse(json)
    } catch (error) {
      const context: ExceptionContext = {
        type: ExceptionType.DATA_ERROR,
        message: error instanceof Error ? error.message : 'JSON parse failed',
        scene,
        timestamp: Date.now(),
      }

      exceptionLogger.log(context)
      return defaultValue
    }
  }

  /**
   * 安全访问数组元素
   * @param array 数组
   * @param index 索引
   * @param defaultValue 默认值
   * @param scene 触发场景
   */
  safeArrayGet<T = any>(array: T[], index: number, defaultValue: T, scene?: string): T {
    try {
      if (!Array.isArray(array)) {
        throw new Error('Input is not an array')
      }

      if (index < 0 || index >= array.length) {
        throw new Error(`Array index ${index} out of bounds (length: ${array.length})`)
      }

      return array[index]
    } catch (error) {
      const context: ExceptionContext = {
        type: ExceptionType.DATA_ERROR,
        message: error instanceof Error ? error.message : 'Array access failed',
        scene,
        timestamp: Date.now(),
      }

      exceptionLogger.log(context)
      return defaultValue
    }
  }

  /**
   * 安全类型转换
   * @param value 要转换的值
   * @param type 目标类型
   * @param defaultValue 默认值
   * @param scene 触发场景
   */
  safeCast<T = any>(value: any, type: 'string' | 'number' | 'boolean' | 'object', defaultValue: T, scene?: string): T {
    try {
      switch (type) {
        case 'string':
          return String(value) as unknown as T
        case 'number':
          const num = Number(value)
          if (isNaN(num)) {
            throw new Error(`Cannot cast ${value} to number`)
          }
          return num as unknown as T
        case 'boolean':
          return Boolean(value) as unknown as T
        case 'object':
          if (typeof value !== 'object' || value === null) {
            throw new Error(`Cannot cast ${value} to object`)
          }
          return value as T
        default:
          throw new Error(`Unsupported type: ${type}`)
      }
    } catch (error) {
      const context: ExceptionContext = {
        type: ExceptionType.DATA_ERROR,
        message: error instanceof Error ? error.message : 'Type cast failed',
        scene,
        timestamp: Date.now(),
      }

      exceptionLogger.log(context)
      return defaultValue
    }
  }

  /**
   * 修复损坏的JSON数据
   * @param json JSON字符串
   * @param scene 触发场景
   */
  repairJson(json: string, scene?: string): any {
    try {
      // 尝试直接解析
      return JSON.parse(json)
    } catch (error) {
      // 尝试简单的修复，如去除多余的逗号
      let repairedJson = json

      // 去除最后一个逗号
      repairedJson = repairedJson.replace(/,(\s*[\]}])/g, '$1')

      // 尝试再次解析
      try {
        const result = JSON.parse(repairedJson)
        const context: ExceptionContext = {
          type: ExceptionType.DATA_ERROR,
          message: 'JSON repaired successfully',
          scene,
          timestamp: Date.now(),
        }

        exceptionLogger.log(context)
        return result
      } catch (secondError) {
        // 如果修复失败，记录错误并返回空对象
        const context: ExceptionContext = {
          type: ExceptionType.DATA_ERROR,
          message: `JSON repair failed: ${secondError instanceof Error ? secondError.message : 'Unknown error'}`,
          scene,
          timestamp: Date.now(),
        }

        exceptionLogger.log(context)
        return {}
      }
    }
  }
}

// 创建全局安全访问器实例
export const safeAccessor = new SafeAccessor()
