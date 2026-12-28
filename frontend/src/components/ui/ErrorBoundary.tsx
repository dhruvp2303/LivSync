import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { logger } from '@/utils/logger';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    logger.error('ui_uncaught_error', error, { componentStack: info.componentStack });
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F7F7] text-[#222222] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-[28px] p-6 shadow-[0_14px_34px_rgba(24,22,20,0.08)] text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FFF1F3] text-[#FF385C] flex items-center justify-center">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-[#222222]">Something went wrong</h1>
              <p className="text-xs text-[#6A6A6A] mt-1.5 leading-relaxed">
                LivSync encountered an unexpected error. Reloading the page usually resolves this right away.
              </p>
            </div>
            {this.state.errorMessage && (
              <p className="text-[11px] text-rose-700 bg-rose-50 rounded-xl px-3 py-2 font-mono break-words">
                {this.state.errorMessage}
              </p>
            )}
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full py-3 rounded-2xl bg-[#FF385C] hover:bg-[#E00B41] text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload LivSync</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
