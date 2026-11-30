import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import App from './App'

test('renderiza a barra de navegação com as abas', () => {
  render(<App />)
  for (const label of ['Hoje', 'Evolução', 'Carreira', 'Brevês', 'Hábitos', 'Ajustes'])
    expect(screen.getByRole('button', { name: label })).toBeInTheDocument()
})
