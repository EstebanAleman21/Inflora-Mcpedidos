/** Demo mode (mock data) unless VITE_USE_MOCKS=false. Kept import-free to avoid cycles. */
export const USE_MOCKS = import.meta.env.VITE_USE_MOCKS !== 'false'
