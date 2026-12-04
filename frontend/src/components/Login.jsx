import TortureAuth from './TortureAuth'

export function Login({ onBack, onSwitchToSignup, onAuthSuccess }) {
  return (
    <TortureAuth
      mode="login"
      onBack={onBack}
      onSwitchMode={onSwitchToSignup}
      onAuthSuccess={onAuthSuccess}
    />
  )
}

export default Login
