/**
 * 安全访问工具类，用于防止空指针异常
 * 支持通过点路径访问嵌套对象字段
 */
export class SafeAccessor {
  /**
   * 安全获取对象字段值
   * @param obj 要访问的对象
   * @param path 字段路径，支持点分隔符，如 'a.b.c'
   * @param defaultValue 默认值，当字段不存在或为 null/undefined 时返回
   * @returns 字段值或默认值
   */
  static safeGet<T = any>(obj: any, path: string, defaultValue?: T): T {
    if (!obj || typeof obj !== 'object' || !path) {
      return defaultValue as T;
    }

    const keys = path.split('.');
    let current: any = obj;

    for (const key of keys) {
      if (current === null || current === undefined) {
        return defaultValue as T;
      }

      // 处理数组索引
      if (Array.isArray(current)) {
        const index = parseInt(key, 10);
        if (isNaN(index) || index < 0 || index >= current.length) {
          return defaultValue as T;
        }
        current = current[index];
      } else {
        // 处理对象属性
        if (!(key in current)) {
          return defaultValue as T;
        }
        current = current[key];
      }
    }

    return current !== undefined ? current : (defaultValue as T);
  }

  /**
   * 安全设置对象字段值
   * @param obj 要修改的对象
   * @param path 字段路径，支持点分隔符，如 'a.b.c'
   * @param value 要设置的值
   * @returns 是否设置成功
   */
  static safeSet(obj: any, path: string, value: any): boolean {
    if (!obj || typeof obj !== 'object' || !path) {
      return false;
    }

    const keys = path.split('.');
    let current: any = obj;

    for (let i = 0; i < keys.length - 1; i++) {
      const key = keys[i];
      let nextCurrent: any;

      // 处理数组索引
      if (Array.isArray(current)) {
        const index = parseInt(key, 10);
        if (isNaN(index)) {
          return false;
        }
        // 如果索引超出范围，创建新数组
        if (index >= current.length) {
          current.length = index + 1;
        }
        nextCurrent = current[index];
      } else {
        // 处理对象属性
        nextCurrent = current[key];
      }

      // 如果下一级不存在，创建新对象或数组
      if (nextCurrent === null || nextCurrent === undefined) {
        const nextKey = keys[i + 1];
        const isArrayIndex = !isNaN(parseInt(nextKey, 10));
        nextCurrent = isArrayIndex ? [] : {};
        current[key] = nextCurrent;
      }

      current = nextCurrent;
    }

    // 设置最终值
    const lastKey = keys[keys.length - 1];
    current[lastKey] = value;
    return true;
  }

  /**
   * 安全删除对象字段
   * @param obj 要修改的对象
   * @param path 字段路径，支持点分隔符，如 'a.b.c'
   * @returns 是否删除成功
   */
  static safeDelete(obj: any, path: string): boolean {
    if (!obj || typeof obj !== 'object' || !path) {
      return false;
    }

    const keys = path.split('.');
    let current: any = obj;

    for (let i = 0; i < keys.length - 1; i++) {
      const key = keys[i];

      if (current === null || current === undefined) {
        return false;
      }

      // 处理数组索引
      if (Array.isArray(current)) {
        const index = parseInt(key, 10);
        if (isNaN(index) || index < 0 || index >= current.length) {
          return false;
        }
        current = current[index];
      } else {
        // 处理对象属性
        if (!(key in current)) {
          return false;
        }
        current = current[key];
      }
    }

    // 删除最终字段
    const lastKey = keys[keys.length - 1];
    if (Array.isArray(current)) {
      const index = parseInt(lastKey, 10);
      if (isNaN(index) || index < 0 || index >= current.length) {
        return false;
      }
      current.splice(index, 1);
    } else {
      if (!(lastKey in current)) {
        return false;
      }
      delete current[lastKey];
    }

    return true;
  }
}

/**
 * 安全访问对象字段的便捷函数
 * @param obj 要访问的对象
 * @param path 字段路径，支持点分隔符，如 'a.b.c'
 * @param defaultValue 默认值，当字段不存在或为 null/undefined 时返回
 * @returns 字段值或默认值
 */
export const safeGet = <T = any>(obj: any, path: string, defaultValue?: T): T => {
  return SafeAccessor.safeGet(obj, path, defaultValue);
};

/**
 * 安全设置对象字段的便捷函数
 * @param obj 要修改的对象
 * @param path 字段路径，支持点分隔符，如 'a.b.c'
 * @param value 要设置的值
 * @returns 是否设置成功
 */
export const safeSet = (obj: any, path: string, value: any): boolean => {
  return SafeAccessor.safeSet(obj, path, value);
};

/**
 * 安全删除对象字段的便捷函数
 * @param obj 要修改的对象
 * @param path 字段路径，支持点分隔符，如 'a.b.c'
 * @returns 是否删除成功
 */
export const safeDelete = (obj: any, path: string): boolean => {
  return SafeAccessor.safeDelete(obj, path);
};
