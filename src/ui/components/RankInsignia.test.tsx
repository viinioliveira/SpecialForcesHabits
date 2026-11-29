import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { RankInsignia } from './RankInsignia'

test('insígnia expõe o nome da patente', () => {
  render(<RankInsignia level={15} />)
  expect(screen.getByRole('img', { name: 'Sergeant II' })).toBeInTheDocument()
})

test('renderiza todos os níveis sem erro', () => {
  for (let l = 0; l <= 145; l += 1) {
    const { unmount } = render(<RankInsignia level={l} />)
    unmount()
  }
})
