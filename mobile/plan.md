# Trivia — plano do app móvel

## Objetivo e abordagem

Planejar e evoluir a experiência móvel da plataforma **Trivia** para Android e iOS no diretório `mobile/`, preservando a estrutura Expo Router / React Native / TypeScript / NativeWind. O app móvel é uma versão da mesma plataforma Trivia, ao lado da versão web em `../web/`.

A plataforma Trivia tem backend de aplicação responsável por autenticação, progresso e interações; o conteúdo de cursos e questões vem do Frappe LMS, backend externo integrado no servidor web. A implementação móvel atual pode ter limitações locais/demonstrativas enquanto integrações completas não são implementadas, mas o plano deve tratar essas limitações como estado atual, não como identidade do produto.

## Produto e estrutura

- **Início (`app/(tabs)/index.tsx`)**: cabeçalho da plataforma, mensagem de foco, cartão de meta diária com progresso, ação de registrar sessão de estudo, jornada Trivia → 180 → 360 e resumo de sequência/pontos.
- **Agenda (`app/(tabs)/agenda.tsx`)**: semana navegável, seleção de dia e sessões planejadas; marcar uma sessão concluída atualiza o estado de estudo.
- **Evolução (`app/(tabs)/evolucao.tsx`)**: tempo de estudo da semana, consistência, sequência e indicadores de progresso.
- **Perfil (`app/(tabs)/perfil.tsx`)**: identidade do usuário, meta diária editável e visão da etapa atual.
- **Praticar (`app/(tabs)/praticar.tsx`)**: hub com entradas para Quiz/Trivia e Simulados.
- **Quiz/Trivia (`app/quiz.tsx`)**: rota de quiz com perguntas de múltipla escolha, explicação após resposta, navegação entre questões e resultado final.
- **Simulados (`app/simulados.tsx`)**: rota com simulados, fluxo de resposta e resultado.
- **Estado compartilhado (`lib/study-store.tsx`)**: estado tipado para minutos diários/semanais, dias estudados, meta, sequência, pontos e itens da agenda; hidratação e gravação local quando aplicável.
- **Navegação (`app/(tabs)/_layout.tsx`)**: cinco destinos principais — Início, Agenda, Praticar, Evolução e Perfil; Quiz/Trivia e Simulados ficam em rotas próprias abertas a partir de Praticar.

## Identidade visual

- **Movimento visual:** editorial de estudo contemporâneo, com clareza de planner e energia discreta.
- **Princípios:** leitura imediata em uma mão; progresso visível sem pressão; uma ação principal por bloco; feedback de conclusão positivo.
- **Paleta indicativa:** ink `#163A35`, brand `#176B5B`, jade `#D8F1E7`, paper `#F7F7F2`, white `#FFFFFF`, amber `#E8AA45`, text secondary `#71817B`, line `#E6EAE5`.
- **Layout:** coluna vertical editorial, cartões com espaçamento generoso, destaque principal no começo da tela e navegação inferior persistente.
- **Elementos assinatura:** trilha de aprendizagem em três etapas; anel de progresso com marca de meta; selos/raios de recompensa em âmbar.
- **Tipografia:** SF Pro/Roboto nativas, títulos de peso 700–800, corpo 14–16 pt, números de progresso com hierarquia de 24–32 pt.
- **Essência da marca:** preparação para concursos que transforma constância diária em uma jornada clara de Trivia a 360.
- **Tom de voz:** conciso e orientado à ação, sem cobrança.

## Estrutura principal

```text
app/
  _layout.tsx                 # providers e Stack com rotas de Quiz/Simulados
  (tabs)/
    _layout.tsx               # cinco destinos inferiores e ícones
    index.tsx                 # início e jornada
    agenda.tsx                # calendário semanal e sessões
    evolucao.tsx              # evolução e gamificação
    perfil.tsx                # perfil e meta diária
    praticar.tsx              # entradas para prática e simulados
  quiz.tsx                    # perguntas de Quiz/Trivia
  simulados.tsx               # simulados
lib/
  study-store.tsx             # estado compartilhado + persistência local
assets/images/                # ícones e splash da marca
app.config.ts                 # identidade Expo/metadata
```

## Restrições e estado atual

- O app móvel é parte da plataforma Trivia, não um produto separado.
- O backend da aplicação cuida de autenticação, progresso e interações; o Frappe LMS é a fonte externa de conteúdo.
- A implementação atual pode usar dados locais/demonstrativos e persistência local no dispositivo; não alegar conta, sincronização, banco conectado ou publicação nas lojas quando isso não existir.
- Manter a stack Expo fixa; build de loja é etapa posterior, não realizada neste plano.
