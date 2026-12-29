import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Unexpected application error.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('App boundary caught error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F5F2] text-[#171716] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-black/10 rounded-xl p-8 text-center space-y-4">
            <h1 className="font-display text-3xl font-medium">Something went wrong</h1>
            <p className="text-xs text-[#5A5955] leading-relaxed break-words">
              {this.state.message.slice(0, 240)}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#1F3A34] text-white text-xs font-medium rounded-lg cursor-pointer"
            >
              Reload Showroom
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
