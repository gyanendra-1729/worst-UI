import TortureAuth from './TortureAuth'

export function Signup({ onBack, onSwitchToLogin, onAuthSuccess }) {
  return (
    <TortureAuth
      mode="signup"
      onBack={onBack}
      onSwitchMode={onSwitchToLogin}
      onAuthSuccess={onAuthSuccess}
    />
  )
}

export default Signup
