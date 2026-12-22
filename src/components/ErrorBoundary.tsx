import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application boundary caught error:', error, info);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      let friendlyText =
        'Something went wrong while loading this view. Please refresh and try again.';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendlyText =
          'Your account does not have permission to view or change that record.';
      }
      return (
        <div className="min-h-screen bg-[#FCF9F7] flex items-center justify-center px-6 py-16">
          <div className="max-w-md w-full bg-white border border-[#E8DFE0] rounded-3xl p-8 text-center">
            <h1 className="font-display text-3xl text-[#C91852] mb-3">
              Simply Kate&apos;s
            </h1>
            <p className="text-sm text-[#625A5C] leading-relaxed mb-6">
              {friendlyText}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.hash = '#/home';
              }}
              className="px-6 py-2.5 rounded-full bg-[#1F1D1E] text-white text-sm font-medium hover:bg-[#3A3537] transition-colors"
            >
              Return Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
