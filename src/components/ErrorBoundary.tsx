import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application error caught by ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#060908] text-[#F5EFE0] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-[#D4AF37]/40 bg-[#0D2B22]/90 p-6 text-center space-y-4 shadow-2xl">
            <h1 className="font-display text-xl font-bold text-[#FFF8C4]">
              Unable to Load Invitation
            </h1>
            <p className="text-sm text-[#D8CFAF]">
              Something interrupted loading this page. Please refresh to try again.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F5B800] to-[#D4AF37] text-[#060908] text-sm font-bold cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
