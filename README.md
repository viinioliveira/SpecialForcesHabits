# Special Forces Habits

App pessoal de hábitos com progressão de **patentes** (estrutura do Battlefield 3) e **brevês** por especialidade.
PWA 100% offline: os dados ficam só no aparelho (IndexedDB), sem conta, sem nuvem, sem integrações.

Design e regras: `docs/superpowers/specs/2026-11-29-app-habitos-patentes-design.md`

## Rodar localmente

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # testes (Vitest)
npm run build      # gera dist/
```

### Testar no iPhone pela rede local

```bash
npm run dev -- --host
```

Abra no Safari do iPhone o endereço `Network:` mostrado no terminal (mesma rede Wi-Fi).
Observação: o modo offline/instalação completo só funciona em HTTPS, ou seja, depois do deploy.

## Publicar (grátis)

A hospedagem só entrega os arquivos do app; nenhum dado sai do iPhone.

**Cloudflare Pages** (ou Netlify, igual):
1. Conecte o repositório do GitHub.
2. Build command: `npm run build` · Output directory: `dist`.
3. Cada push na branch principal publica uma nova versão; o app se atualiza sozinho ao abrir.

## Instalar no iPhone

1. Abra o endereço publicado no **Safari**.
2. Toque em **Compartilhar** → **Adicionar à Tela de Início**.
3. Abra pelo ícone: o app roda em tela cheia e funciona offline.

## Backup

Os dados vivem só no aparelho. Em **Ajustes → Exportar**, salve o arquivo `.json` em Arquivos/iCloud.
Para restaurar (celular novo, dados apagados): **Ajustes → Importar**. O app avisa se passar 7 dias sem backup.

## Regras (resumo)

- Meta diária por hábito (quantidade ou sim/não), em dias da semana escolhidos.
- Cumpriu: **+2** · 50–99%: **0** · abaixo de 50% / Não: **−2** · dia perfeito **+3** · semana perfeita **+10**.
- Dá para lançar/corrigir até 2 dias atrás; penalidades só valem depois disso.
- Promoção imediata; rebaixamento só no fechamento da semana, no máximo 1 nível.
- Licença: até 20 dias por ano, não avaliados.
- Excedente da meta gera pontos de especialista → brevês Básico (30), Avançado (100), Mestre (250). Brevês nunca são perdidos.

## Ícones

`public/icon.svg` é a fonte. Depois de alterar, rode `npm run icons`.
