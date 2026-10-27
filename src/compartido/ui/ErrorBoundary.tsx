import { Component, type ReactNode } from 'react'
import { ErrorPagina } from './ErrorPagina'
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false }
  static getDerivedStateFromError() { return { error: true } }
  render() { return this.state.error ? <ErrorPagina /> : this.props.children }
}
