# TODO — portal de cursos e aulas

## Catálogo real de cursos e navegação para aulas

- [x] O portal apresenta cursos/trilhas provenientes do conteúdo importado do Trivia, sem criar cursos, aulas, totais, durações ou progresso fictícios.
- [x] Cada curso abre uma página de detalhes com título e descrição do banco; suas aulas são apresentadas em ordem e cada aula abre a sala correspondente. A duração só é exibida quando consta na origem para todas as aulas; caso contrário, aparece como não informada.
- [x] A página Minha rota deixa de rotular aulas como concluídas sem dados e cada cartão de aula abre a sala certa, não o Tutor.
- [x] A navegação da sala oferece retorno ao curso e anterior/próxima; rotas inválidas e estados sem conteúdo têm respostas visíveis e caminhos de saída funcionais.

## Conteúdo de aula do Frappe e sala de aula

- [x] A integração existente conserva o corpo de texto/HTML e o endereço de vídeo das lições publicadas ao importá-las para o modelo de conteúdo do Trivia.
- [x] A sala apresenta conteúdo real com renderização segura; vídeo só é incorporado de hosts confiáveis. Duração ausente aparece como não informada. Se a importação não trouxe corpo ou mídia, a interface explica isso e direciona a pessoa ao curso sem inventar aula.
- [x] A migração de banco é aditiva e fica versionada; nenhum comando de migração foi executado contra um banco de produção durante o desenvolvimento.

## QuickLiquid e interface responsiva

- [x] O efeito do quickLiquid é aplicado em superfícies de navegação/conteúdo do portal e nas novas páginas, mantendo a identidade visual mostrada pelo usuário.
- [x] O portal continua legível e operável por teclado e em telas pequenas; oferece fallback visual nos navegadores sem refração Chromium e respeita preferências de movimento/efeito quando suportadas.

## Entrega

- [x] Os caminhos novos aparecem no manifesto de rotas do site.
- [x] Type-check, testes pertinentes, build de produção e formatação das fontes alteradas passam.
- [x] A branch é commitada e enviada, e um PR é aberto para `main`.

## Perfil do aluno e personalização visual

- [x] Clicar na badge do aluno abre `/perfil`, com identidade da conta e acesso direto à personalização; a página funciona em desktop, celular e teclado.
- [x] Para quem nunca personalizou, a aparência permanece no preset Trivia atual: paleta original, claro, fundo liso e sem efeito extra; somente uma escolha explícita do aluno altera esse padrão.
- [x] O aluno pode alternar entre visual original, QuickLiquid mais leve, vidro fosco e aurora, ajustar intensidade/movimento, escolher padrões de fundo e paletas, visualizar as escolhas imediatamente e restaurar o preset.
- [x] As preferências são salvas por usuário neste navegador, não vazam entre contas e incluem fallback legível; movimento reduzido do sistema desativa animações contínuas.
- [x] A nova página está no manifesto de rotas; type-check, testes pertinentes, build de produção e formatação passam.

## Pré-requisito de ativação após merge

- [ ] Aplicar a migração `0019_module_lesson_content.sql` no ambiente de implantação e sincronizar novamente o conteúdo do Frappe para preencher os corpos das aulas já existentes. Esta tarefa não acessou nem alterou banco algum.
