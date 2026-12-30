import { Component, type ReactNode } from 'react'

/** Without this, an error while showing the page leaves a blank screen. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" className="mx-auto max-w-lg px-5 py-12">
        <p>
          The page stopped working. Turn off page translation if it is on, then reload the page. If
          it happens again, write to{' '}
          <a href="mailto:vm@cethos.com" className="underline">vm@cethos.com</a>.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 rounded-md bg-cethos-teal px-4 py-2 font-semibold text-white"
        >
          Reload the page
        </button>
      </div>
    )
  }
}
