'use client'

import React, { Component, ErrorInfo, ReactNode } from 'react'
import { ExceptionType, ExceptionContext } from './types'
import { exceptionLogger } from './exception-logger'

interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: ReactNode
  scene?: string
}

interface ErrorBoundaryState {
  hasError: boolean
  error?: Error
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = {
      hasError: false,
    }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    // 更新状态，以便下一次渲染显示降级UI
    return {
      hasError: true,
      error,
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // 记录异常日志
    const context: ExceptionContext = {
      type: ExceptionType.RESOURCE_ERROR,
      message: error.message,
      stack: error.stack,
      scene: this.props.scene,
      environment: {
        componentStack: errorInfo.componentStack,
      },
      timestamp: Date.now(),
    }

    exceptionLogger.log(context)
  }

  render(): ReactNode {
    if (this.state.hasError) {
      // 你可以自定义降级UI
      return (
        this.props.fallback || (
          <div className="p-4 bg-red-50 border border-red-200 rounded-md">
            <h2 className="text-lg font-semibold text-red-800 mb-2">Something went wrong.</h2>
            <p className="text-sm text-red-600">
              {this.state.error?.message || 'An unexpected error occurred.'}
            </p>
            <button
              className="mt-4 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
              onClick={() => this.setState({ hasError: false, error: undefined })}
            >
              Try again
            </button>
          </div>
        )
      )
    }

    // 如果没有错误，正常渲染子组件
    return this.props.children
  }
}

// 高阶组件版本
export function withErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  fallback?: ReactNode,
  scene?: string
): React.ComponentType<P> {
  return class WithErrorBoundary extends React.Component<P> {
    render() {
      return (
        <ErrorBoundary fallback={fallback} scene={scene}>
          <Component {...this.props} />
        </ErrorBoundary>
      )
    }
  }
}

export default ErrorBoundary
