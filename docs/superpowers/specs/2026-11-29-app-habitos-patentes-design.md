# App de Hábitos com Patentes e Brevês — Design

Data: 2026-11-29
Status: aguardando aprovação

## 1. Intenção

App pessoal (um único usuário, sem lançamento) para se organizar e criar hábitos mais saudáveis.
A motivação vem de uma gamificação militar:

- **Patente** mede **constância**: cumprir as metas diárias sobe de patente; falhar tira pontos e pode rebaixar.
- **Brevê** mede **excelência**: fazer além da meta acumula pontos de especialista que viram brevês por especialidade.

## 2. Objetivos, não-objetivos, anti-objetivos

**Objetivos**
- Registrar hábitos diários no iPhone em poucos toques.
- Ver patente atual, progresso até a próxima e brevês conquistados.
- Funcionar 100% offline, com os dados só no aparelho.

**Não-objetivos (v1)**
- Nenhuma conexão com outros apps ou serviços: sem Apple Saúde, sem login, sem nuvem, sem sincronização.
- Sem notificações/lembretes (em PWA iOS exigiriam um servidor de push, o que viola a regra acima).
- Sem multiusuário, social ou publicação na App Store.

**Anti-objetivos (falharia mesmo funcionando)**
- Punição tão dura que dê vontade de abandonar o app.
- Perder o histórico.
- Registrar ser trabalhoso a ponto de virar obrigação chata.

## 3. Restrições

- Usuário em Windows + iPhone: sem Mac e sem conta Apple Developer paga.
- Custo zero.
- Dados apenas locais (IndexedDB do Safari).

## 4. Abordagens consideradas

| Abordagem | Prós | Contras | Decisão |
|---|---|---|---|
| **PWA local (React + Vite + IndexedDB)** | Grátis, instala na tela inicial, offline, sem conta Apple | Sem notificações, sem HealthKit | **Escolhida** |
| Expo Go / React Native | Sensação mais nativa | Depende do PC rodando ou de conta Apple paga para instalar de verdade | Descartada |
| PWA + Supabase (nuvem) | Dados sobrevivem a troca de celular | Conexão externa, contra o pedido | Descartada pelo usuário (escolheu dados só no iPhone) |

## 5. Regras do jogo (decididas com o usuário)

### 5.1 Hábitos
- Cada hábito pertence a uma **especialidade** (ex.: Atividade Física, Leitura, Alimentação).
- Dois tipos:
  - **Quantidade**: meta diária numérica com unidade (Exercício 30 min, Leitura 10 páginas).
  - **Sim/Não**: cumpriu ou não (ex.: "Comi bem hoje").
- Cada hábito define **em quais dias da semana vale** (ex.: exercício seg–sex). Dias fora disso não são avaliados.
- Registros podem ser lançados/corrigidos até **2 dias atrás** (hoje, ontem, anteontem). Depois disso o dia fica fechado.

### 5.2 Pontos de Mérito (patente) — avaliação diária, por hábito ativo no dia

| Resultado | Pontos |
|---|---|
| Meta cumprida (ou "Sim") | +2 |
| 50%–99% da meta (só Quantidade) | 0 |
| Menos de 50% (ou "Não"/sem registro) | −2 |
| Dia perfeito (todos os hábitos ativos cumpridos) | +3 bônus |
| Semana perfeita (seg–dom, todos os dias perfeitos) | +10 bônus |

### 5.3 Patentes (estrutura do Battlefield 3, pedido do usuário)

Mesma estrutura de progressão do BF3: níveis 0–45 terminando em Colonel, depois **100 estrelas de serviço** de Colonel.
Nomes em inglês, como no jogo (chamada minha; ficam numa tabela de configuração, fácil de traduzir).
Os níveis 37–42 foram reconstruídos e devem ser conferidos pelo usuário contra o jogo.

| Nível | Patente |
|---|---|
| 0 | Recruit |
| 1–4 | Private First Class, PFC I, PFC II, PFC III |
| 5–8 | Lance Corporal, LCpl I–III |
| 9–12 | Corporal, Cpl I–III |
| 13–16 | Sergeant, Sgt I–III |
| 17–20 | Staff Sergeant, SSgt I–III |
| 21–24 | Gunnery Sergeant, GySgt I–III |
| 25–28 | Master Sergeant, MSgt I–III |
| 29–32 | First Sergeant, 1stSgt I–III |
| 33–36 | Master Gunnery Sergeant, MGySgt I–III |
| 37–40 | Sergeant Major, SgtMaj I–III |
| 41 | Second Lieutenant |
| 42 | Captain |
| 43 | Major |
| 44 | Lieutenant Colonel |
| 45 | Colonel |
| 46+ | Colonel ★1 … ★100 (estrelas de serviço) |

**Pontos mínimos do nível n (0–45):** `3·n² + 40·n` (arredondado).
Ex.: nível 1 = 43 · nível 5 = 275 · nível 13 (Sergeant) = 1027 · nível 45 (Colonel) = 7875.
**Estrelas de serviço:** cada estrela exige +500 pontos depois de Colonel.

Ritmo esperado: ~100 pts/semana perfeita com 5 hábitos → Lance Corporal em ~3 semanas, Sergeant em ~2,5 meses, Colonel em ~1,5 ano; estrelas a cada ~5 semanas depois disso.

- **Promoção**: imediata ao atingir o mínimo.
- **Rebaixamento**: só no fechamento da semana (domingo), e no máximo **uma patente por semana**.
- **Licença**: marcar um dia inteiro como licença (doença, viagem). Não é avaliado, não ganha nem perde, não quebra sequências. Limite de **20 dias por ano civil**.

### 5.4 Pontos de Especialista (brevês)
- **Quantidade**: cada 10% acima da meta diária = 1 PE (45 min numa meta de 30 = 5 PE). Teto de **5 PE por hábito por dia**.
- **Sim/Não**: a cada **7 dias ativos seguidos de "Sim"**, +5 PE.
- Os PE de todos os hábitos de uma especialidade somam para o brevê dela.
- Níveis por especialidade: **Básico 30 · Avançado 100 · Mestre 250**.
- **Brevês nunca são perdidos.**

## 6. Arquitetura (chamadas minhas, revisáveis)

- **Stack**: React + TypeScript + Vite, `vite-plugin-pwa` (manifest + service worker para offline), Dexie (IndexedDB), date-fns, Vitest para testes.
- **Pontuação derivada, não armazenada**: o banco guarda só fatos (hábitos, registros, licenças). Pontos, patente e brevês são calculados por funções puras que reprocessam o histórico em ordem cronológica. Assim, correções dentro da janela de 2 dias e ajustes futuros nas regras recalculam tudo de forma consistente. O rebaixamento limitado por semana exige esse replay em ordem.
- **Dia em aberto**: o dia de hoje mostra os pontos ganhos até agora, mas penalidades só se aplicam depois que o dia termina (hoje nunca aparece negativo).
- **Pontos de mérito não ficam abaixo de 0.**
- **Mudança de meta**: metas têm vigência (`validoDesde`). Alterar uma meta vale de hoje em diante; dias passados usam a meta que valia na época.
- **Excluir hábito** = arquivar (o histórico e os pontos já ganhos permanecem).
- **Persistência**: chamar `navigator.storage.persist()` na abertura.
- **Backup**: "Exportar" gera um arquivo JSON (salvar em Arquivos/iCloud pelo menu de compartilhar do iOS). "Importar" substitui todos os dados após confirmação. Aviso na tela se o último backup tiver mais de 7 dias.
- **Deploy**: build estático publicado em hospedagem gratuita (Cloudflare Pages ou Netlify). Instalação pelo Safari → "Adicionar à Tela de Início". A hospedagem só serve os arquivos; nenhum dado sai do aparelho.

### 6.1 Modelo de dados

- `especialidade { id, nome, icone }`
- `habito { id, nome, especialidadeId, tipo: 'quantidade'|'simnao', unidade?, diasDaSemana: number[], metas: [{ validoDesde, valor }], arquivado }`
- `registro { habitoId, data (AAAA-MM-DD), valor (número ou 1/0) }` — um por hábito por dia
- `licenca { data }`
- `config { ultimoBackup }`

## 7. Telas (chamadas minhas, revisáveis)

1. **Hoje** (tela inicial): patente atual + barra até a próxima; lista dos hábitos ativos do dia com entrada rápida (botões +5/+10 ou campo para quantidade; toque para Sim/Não); seletor para voltar até 2 dias.
2. **Carreira**: patente, pontos totais, histórico semanal, escala de patentes.
3. **Brevês**: cada especialidade com nível atual e progresso.
4. **Hábitos**: criar/editar/arquivar hábitos e especialidades.
5. **Ajustes**: exportar/importar backup, marcar licença (com saldo de dias restantes).

```
┌──────────────────────────────┐
│ ★ 2º SARGENTO      512 pts   │
│ ▓▓▓▓░░░░░░  238 p/ 1º Sgt    │
├──────────────────────────────┤
│ Hoje · sáb 29/11   ‹ ontem   │
│                              │
│ 🏃 Exercício   20/30 min [+5]│
│ 📖 Leitura     12/10 pág  ✓  │
│ 🥗 Comi bem hoje    [Sim][Não]│
│ 💧 Água         6/8 copos[+1]│
├──────────────────────────────┤
│  Hoje  Carreira  Brevês  ⚙   │
└──────────────────────────────┘
```

## 7.1 Visual (pedido do usuário: forças especiais, tema preto, componentes modernos)

- **Fundo preto** (`#0A0B0D`), superfícies em cinza-grafite (`#14161A`, `#1C1F24`), bordas finas (`#2A2E35`).
- **Acento**: verde-oliva tático (`#8FA65A`) para progresso e ações; âmbar (`#E0A33A`) para pontos ganhos/brevês; vermelho (`#D9534F`) para penalidades.
- **Tipografia**: títulos e números em fonte condensada estilo HUD (Rajdhani), texto em Inter. Fontes empacotadas no app (`@fontsource`), sem CDN, para funcionar offline.
- **Componentes**: Tailwind CSS, ícones lucide-react, cartões com cantos levemente cortados/linhas de HUD, barras de progresso finas, animação curta de promoção (tela cheia "PROMOTED") com a lib `motion`.
- **Insígnias**: desenhadas do zero em SVG (divisas, barras, estrelas) seguindo o padrão militar real. Não copiar arte, logos ou ícones do Battlefield.
- Layout pensado para iPhone (safe areas, barra inferior de navegação, toque mínimo de 44px).

## 8. Deixado para quem constrói

- Desenho exato de cada insígnia SVG.
- Estrutura de pastas e componentes.
- Detalhes de UX da entrada rápida.
