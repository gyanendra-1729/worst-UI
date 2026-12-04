const TOKEN_STORAGE_KEY = 'spotifail_auth_token'
const DEFAULT_PROD_API_URL = 'https://worst-ui.onrender.com'

function getApiBaseUrl() {
  const raw = import.meta.env.VITE_API_URL
  if (typeof raw === 'string' && raw.trim()) {
    return raw.trim().replace(/\/+$/, '')
  }
  return import.meta.env.PROD ? DEFAULT_PROD_API_URL : ''
}

export function getStoredToken() {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function clearStoredToken() {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}

async function requestJson(path, { method = 'GET', body, token, headers = {} } = {}) {
  const requestHeaders = { ...headers }
  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json'
  }
  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`
  }

  let response
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      method,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    const error = new Error('Unable to reach Spotifail™ backend server')
    error.status = 0
    throw error
  }

  const text = await response.text()
  let data = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = { message: text }
    }
  }

  if (!response.ok) {
    const error = new Error(
      data?.error || data?.message || `Request failed (${response.status})`
    )
    error.status = response.status
    error.data = data
    throw error
  }

  return data
}

export function checkHealth() {
  return requestJson('/api/health')
}

export function signupUser({ username, email, password, confirmPassword }) {
  return requestJson('/api/auth/signup', {
    method: 'POST',
    body: {
      username,
      email,
      password,
      confirmPassword,
    },
  })
}

export function loginUser({ identifier, password }) {
  return requestJson('/api/auth/login', {
    method: 'POST',
    body: {
      identifier,
      password,
    },
  })
}

export function fetchCurrentUser(token = getStoredToken()) {
  if (!token) {
    const error = new Error('Authorization token required')
    error.status = 401
    return Promise.reject(error)
  }
  return requestJson('/api/auth/me', {
    method: 'GET',
    token,
  })
}

export function logoutUser() {
  clearStoredToken()
}
