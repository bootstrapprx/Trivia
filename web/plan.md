# Plano — cursos, aulas e sala de aula do aluno

## Escopo

Ampliar somente o portal web do aluno Trivia. O conteúdo continua tendo o Frappe LMS (`kodoo.online`) como origem e o backend web do Trivia como camada de leitura/sessão. Não misturar este trabalho com `trivia_sync` nem criar conteúdo demonstrativo. Tornar os registros reais já importados (`tracks` e `modules`) navegáveis por páginas de cursos, detalhes do curso e sala de aula.

## Estrutura existente e responsabilidades

- `client/src/app/`: `nav.ts` mantém os caminhos e o menu; `Portal.tsx` seleciona views dentro de `Shell.tsx`; `App.tsx` declara as rotas wouter.
- `client/src/features/route/`: rota de estudo existente que hoje inventa módulos concluídos e não abre a aula. Será preservada como atalho de estudo, com progresso sem afirmações falsas e links para cursos/aulas.
- `client/src/features/courses/`: novos componentes para catálogo, detalhe do curso e sala de aula, com CSS local e navegação explícita para aulas anteriores/próximas e retorno ao curso.
- `server/modules/content/`: consultas tRPC autenticadas/publicáveis à camada de conteúdo existente, sem chamadas do navegador diretamente ao Frappe.
- `server/integrations/frappe/`: adaptação do corpo, vídeo e identificadores das lições publicados pelo LMS para o modelo persistido do Trivia.
- `drizzle/schema.ts` e `drizzle/`: coluna aditiva para o corpo da lição e migração, sem alterações destrutivas ou execução contra o banco de produção.
- `quick-liquid`: pacote React quick-liquid para superfícies selecionadas (barra de navegação/superfícies da aprendizagem e páginas novas), com fallback CSS em navegadores sem refração Chromium. Manter contraste, movimento reduzido e controles acessíveis.

## Experiência e design

Seguir a referência fornecida e a marca já presente no portal: verde-petróleo, coral Trivia e tons de marfim no tema claro; títulos DM Serif Display e corpo DM Sans. Criar uma hierarquia editorial com cabeçalho de página, contexto do curso, lista ordenada de aulas e leitura sem distrações na sala. O efeito QuickLiquid deve ser um material sutil e legível, não uma camada translúcida sobre texto denso; baixa qualidade/fallback onde apropriado, `respectPreferences` habilitado e sem exigir a refração avançada fora do Chromium. Nenhum percentual de conclusão será fabricado.

## Rotas e comportamento

- `/cursos`: catálogo de cursos/trilhas reais da camada ativa; cada cartão abre `/cursos/:courseId`.
- `/cursos/:courseId`: descrição real, total de aulas e lista ordenada derivados dos registros importados; só exibir duração quando ela estiver informada em todas as aulas, caso contrário mostrar que não foi informada. Cada aula abre `/aulas/:moduleId`.
- `/aulas/:moduleId`: sala com corpo da lição seguro, vídeo quando o endereço é reconhecido como YouTube, duração, progresso posicional `aula N de M`, retorno ao curso e navegação anterior/próxima. Conteúdo vazio deve mostrar uma mensagem honesta, sem placeholder didático.
- `/rota`: mantém a trilha principal da camada ativa, remove conclusão inventada e leva qualquer aula selecionada à respectiva sala.

## Personalização visual do aluno

Manter o estilo atual Trivia como estado inicial para alunos sem preferências: paleta original, tema claro, fundo liso e sem efeito adicional. Permitir substituir esse preset por efeitos mutuamente exclusivos (incluindo QuickLiquid mais leve, vidro fosco e aurora), escolher padrões discretos de fundo e paletas de cores; intensidade e movimento devem ser ajustáveis e respeitar `prefers-reduced-motion`. A página `/perfil` será aberta pela badge do aluno e reunirá identidade e aparência. As preferências serão pré-visualizadas imediatamente, salvas por usuário no navegador e restauráveis ao padrão inicial, sem migração nem alteração de dados do LMS. Vidro fica restrito a superfícies decorativas, com parâmetros leves e fallback estático.

## Dados e segurança

Persistir o corpo HTML de Frappe em uma coluna `modules.content` usando a importação existente e identificar ligações por `source/sourceId`. Duração ausente é representada como desconhecida, nunca como uma estimativa inventada. Sanitizar rich text com uma allowlist antes de renderizar; vídeos só são incorporados quando o URL pertence a um domínio permitido. Leituras devolvem apenas dados necessários para exibir o catálogo e a sala. Não introduzir schema de conclusão individual nesta entrega, pois não há hoje um registro autoritativo de conclusão de aula que possa ser reutilizado sem alterar outros fluxos; a UI não afirmará progresso concluído.
