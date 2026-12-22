import '@testing-library/jest-dom/vitest'

import { afterEach } from 'vitest'

import { resetViewport } from '@/test/viewport'

resetViewport()

afterEach(() => {
  resetViewport()
})
