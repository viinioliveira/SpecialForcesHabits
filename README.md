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

### Evolução, ofensivas e bônus

- **Ofensiva** (por hábito): dias programados seguidos com a meta cumprida. Licença e dias de folga não contam nem quebram;
  hoje (e os dias ainda editáveis) só quebram a ofensiva depois de fechar ou com um "Não" explícito.
- **Ofensiva geral**: dias seguidos com pelo menos um hábito cumprido.
- **Meta de ofensiva** (opcional, mínimo 3 dias): a cada ciclo completo (ex.: 7, 14, 21… dias) o hábito ganha um
  **troféu** e **+1 pt de carreira por dia da meta** (máx. 50). Mudar a meta vale de hoje em diante.
- **Missão bônus**: todo dia um hábito ativo é sorteado e vale **+3 a +6 pts** extras se for cumprido.
  O sorteio é determinístico pela data (o histórico não muda ao recalcular) e começa em 30/11/2026.
- Aba **Evolução**: ofensiva geral com os últimos 7 dias, missão bônus, troféus, e por hábito ofensiva/recorde,
  taxa de cumprimento em 30 dias, mapa das últimas 12 semanas e, para hábitos de quantidade, os últimos 14 dias contra a meta.

### Mascote e Quartel

- O soldado 8 bits aparece no topo da tela **Hoje**; toque nele para abrir o **Quartel** (loja).
- Seis slots: capacete, colete, camuflagem, bota, luvas e mochila. Cada um tem um item de fábrica grátis e
  itens melhores liberados por nível (até visão noturna quádrupla e mochila de operações especiais no topo).
- A moeda são os pontos de carreira: **saldo = pontos − o que já foi gasto**. Comprar **não** reduz os pontos
  nem a patente. Se penalidades derrubarem os pontos, o saldo fica em 0, mas os itens comprados continuam seus.
- Dá para provar qualquer item antes de comprar. Itens comprados entram no backup.

## Ícones

`public/icon.svg` é a fonte. Depois de alterar, rode `npm run icons`.
