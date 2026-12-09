# MesaFlow AI — dados persistidos e isolamento por restaurante

## Antes de executar

Nenhuma alteração no banco foi executada. Após a aprovação deste plano, conectar o Lovable Cloud, criar o esquema e adaptar as telas. A resposta sobre perfis definirá se será necessária uma tabela adicional de perfis; o vínculo de acesso ao restaurante será separado dela.

## Esquema proposto

Todos os IDs serão UUIDs. Datas e horários de eventos serão `timestamptz`, armazenados em UTC e exibidos no horário do restaurante. Campos essenciais terão `NOT NULL` e valores padrão quando apropriado.


| Tabela                                        | Campos e regras                                                                                                                                                                                                                                                                                                       |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `restaurants`                                 | `id` PK, `name` texto obrigatório, `total_tables` inteiro não negativo, `created_at` com padrão `now()`. Acrescentar `timezone` para interpretar reservas e o dia operacional. `total_tables` será mantido automaticamente pela quantidade de mesas cadastradas, sem edição direta.                                   |
| `tables`                                      | `id` PK, `restaurant_id` FK, `table_number` inteiro positivo, `capacity` entre 1 e 20, `status`, `updated_at` automático. Número de mesa único dentro do restaurante. Acrescentar `area`, `party_size`, `occupied_at` e `released_at` para preservar as informações atuais das telas.                                 |
| `reservations`                                | `id` PK, `restaurant_id` FK, `customer_name` texto, `party_size` inteiro positivo, `reservation_time`, `status`, `created_at`. Acrescentar `table_id` opcional para preservar a atribuição de mesas. Os registros iniciais usarão nomes fictícios.                                                                    |
| `queue`                                       | `id` PK, `restaurant_id` FK, `party_size` inteiro positivo, `arrival_time` com padrão `now()`, `status`, `estimated_wait_minutes` não negativo. Acrescentar `customer_name` fictício nos registros iniciais e `closed_at` para preservar a identificação do grupo e o histórico de espera.                            |
| `operational_events`                          | `id` PK, `restaurant_id` FK, `event_type`, `table_id` opcional, `event_timestamp` com padrão `now()`, `duration_minutes` opcional e não negativo, `metadata` JSONB com padrão `{}`. Cadastros, atualizações e exclusões autorizadas de mesas e reservas gerarão eventos automaticamente, sem substituir os anteriores. `metadata` preservará a identificação e os valores relevantes antes/depois; o histórico de ocupação virá de eventos persistidos, não de uma curva fixa. |
| `simulations`                                 | `id` PK, `restaurant_id` FK, `input_parameters` JSONB, `calculated_results` JSONB, `created_at`. Acrescentar `created_by` FK para a conta que realizou a simulação. Parâmetros e resultados terão formato validado, versão do modelo e unidades explícitas.                                                           |
| `restaurant_memberships` — apoio de segurança | `restaurant_id` FK, `user_id` FK para a conta de acesso, `role` obrigatório com valores permitidos `admin`, `operator` ou `viewer`, chave única composta por restaurante e usuário. O papel vale apenas naquele restaurante; não fica no perfil e não pode ser atribuído pelo navegador.                                                                                                                     |


### Relacionamentos e integridade

- Cada uma das cinco tabelas operacionais pertence a um restaurante.
- Mesas vinculadas a reservas ou eventos precisam pertencer ao mesmo restaurante, garantido por chaves estrangeiras compostas envolvendo `restaurant_id` e `table_id`.
- Status de mesas: `disponivel`, `ocupada`, `reservada`, `limpeza`, obrigatórios e restritos no banco por enum ou `CHECK`.
- Status de reservas: `confirmada`, `pendente`, `concluida`, `cancelada`, `no_show`, obrigatórios e restritos no banco por enum ou `CHECK`.
- Status da fila: `aguardando`, `chamado`, `atendido`, `desistiu`, obrigatórios e restritos no banco por enum ou `CHECK`. Valores fora dessas listas serão rejeitados também em gravações diretas, não apenas nos formulários.
- Criar índices por restaurante e pelos filtros de status/data utilizados nas telas.
- Impedir a exclusão de mesas com referências históricas ou reservas; permitir excluir mesas sem vínculos. Reservas, grupos da fila e simulações poderão ser excluídos mediante confirmação. Eventos não terão edição ou exclusão pelas telas.
- Eventos serão registros históricos imutáveis: nenhuma atualização ou exclusão de mesa ou reserva poderá apagá-los ou reescrevê-los. Não haverá `ON DELETE CASCADE` de entidades operacionais para eventos; referências históricas bloquearão a exclusão física de mesas, e reservas excluídas continuarão identificáveis pelos dados preservados em `metadata`.
- Exclusão completa de restaurante não será exposta nesta etapa; os relacionamentos impedirão remoção acidental de dados associados.

## Políticas de acesso RLS

**O isolamento será aplicado no banco, não apenas nas telas.**

1. Pessoas sem login não poderão ler nem alterar restaurantes, mesas, reservas, fila, eventos ou simulações.
2. Uma pessoa autenticada poderá consultar um restaurante apenas se houver um vínculo em `restaurant_memberships` com seu próprio ID de conta.
3. Todas as tabelas operacionais (`tables`, `reservations`, `queue`, `operational_events` e `simulations`) terão RLS por restaurante. `SELECT` exigirá vínculo; `INSERT`, `UPDATE` e `DELETE`, onde permitidos, exigirão vínculo com papel `admin` ou `operator`. `viewer` terá somente leitura. Verificar o registro atual e o resultado (`USING` e `WITH CHECK`); `restaurant_id` não poderá ser trocado após a criação, mesmo por quem pertence a dois restaurantes.
4. Dados de restaurante poderão ser consultados pelos membros e seu nome atualizado apenas por membros com papel `admin`; criação e vínculos serão feitos por um procedimento confiável, sem permitir que alguém se associe a um restaurante existente pelo navegador.
5. Eventos poderão ser lidos pelos membros. A gravação será automática em operações autorizadas; não haverá escrita direta, edição ou exclusão de eventos pelo usuário.
6. Cada usuário poderá ler apenas seus próprios vínculos. Criar ou alterar vínculos não será permitido diretamente pelo cliente. A verificação de vínculo e `role` será feita no banco por uma função restrita, com configuração segura, evitando recursão das próprias políticas. Não confiar em papéis ou IDs de usuário enviados pelo navegador; nenhum usuário poderá promover a si mesmo.
7. `created_by` das simulações será a conta autenticada validada, não um valor arbitrário enviado pela tela. Resultados serão calculados no servidor, não aceitos como resultado confiável do navegador.
8. Toda nova tabela terá permissões explícitas coerentes com suas políticas, além de RLS habilitada. Sem acesso anônimo aos dados operacionais.
9. Credenciais administrativas permanecerão fora do navegador. Operações comuns usarão a identidade autenticada e respeitarão RLS; nenhuma chave administrativa será usada para contornar o isolamento.

**Restaurante inicial:** criar os registros fictícios sem torná-los públicos. O vínculo com a conta responsável precisa ser feito explicitamente por um caminho confiável. Não permitir que o primeiro visitante reivindique o restaurante inicial. Se a conta ainda não estiver identificada, manter o restaurante protegido e informar a ação pendente.

## Telas e persistência

- Adicionar acesso por conta para identificar os membros. Usar confirmação de e-mail e recuperação de senha, sem considerar cadastro confirmado antes da verificação.
- Manter os endereços atuais `/`, `/mesas` e `/reservas`, com acesso protegido e a aparência existente.
- Dashboard: consultar mesas, reservas, fila e eventos do restaurante autorizado; manter as fórmulas atuais de indicadores, usar horários reais e filtrar o dia operacional.
- Remover a fonte estática da experiência normal; não usar dados fictícios locais como fallback quando o banco falhar. Exibir estados de carregamento, vazio e erro.
- Adaptar cadastros e alterações de status para gravações persistidas. Confirmar sucesso somente após o banco aceitar a operação; atualizar os indicadores após cada mudança.
- Acrescentar edição de dados e exclusão com confirmação onde apropriado, respeitando as restrições de histórico.
- Ativar uma tela de simulações com parâmetros, execução, resultado e histórico persistido. A fórmula será explicitada antes da implementação; não apresentar previsões fictícias como resultados calculados.

## Registros iniciais

Migrar para um restaurante fictício exatamente as 20 mesas atuais (números 1 a 20), as 8 reservas, os 4 grupos de fila, os 3 eventos e os 10 pontos do histórico de ocupação atual, estes como eventos de ocupação persistidos. Preservar capacidades, áreas, status, nomes fictícios, tamanhos dos grupos e vínculos entre registros. Os IDs de demonstração serão mapeados para UUIDs mantendo todas as relações. Datas serão ajustadas ao dia operacional inicial, preservando os horários e intervalos da demonstração. Gravar os registros na criação do esquema, nunca ao abrir a página. O histórico e os indicadores seguintes serão derivados das operações reais persistidas.

## Verificação

- Testar números de mesa únicos por restaurante, limites de capacidade, status válidos e referências de mesas do mesmo restaurante.
- Confirmar exatamente 20 mesas numeradas de 1 a 20, 8 reservas, 4 grupos de fila, 3 eventos de movimentação e 10 pontos de ocupação migrados, comparando os campos e relações com a fonte. Conferir os indicadores de referência (13 mesas ocupadas, 3 disponíveis, 2 reservadas, 2 em limpeza e 65% de ocupação) antes de novas operações, além da disponibilidade dos dados após recarregar com a conta autorizada.
- Testar a rejeição de cada status não permitido no banco, a leitura sem escrita para `viewer` e a impossibilidade de autoatribuir ou alterar `role`.
- Atualizar uma mesa e uma reserva e excluir uma reserva de teste; confirmar que os eventos anteriores e seus dados históricos continuam disponíveis. Tentar excluir uma mesa com histórico e confirmar o bloqueio sem perda de eventos.
- Com sessão autenticada: cadastrar, consultar, editar e excluir registros de teste; recarregar a página e confirmar persistência.
- Executar uma simulação, consultar seu resultado salvo após recarregar e excluir o registro de teste.
- Com duas contas e dois restaurantes: confirmar que cada pessoa só acessa seus próprios dados; tentar leitura, inserção, alteração, exclusão e troca de `restaurant_id` no restaurante alheio e confirmar bloqueio.
- Confirmar bloqueio sem login e ausência de credenciais administrativas no conteúdo entregue ao navegador.
- Reexecutar os testes de indicadores e verificar desktop e celular. Remover dados temporários de verificação.

## Detalhes técnicos

Preservar as versões e a inicialização do projeto TanStack. Acesso interno ao servidor por funções autenticadas; consultas integradas ao cache existente. Esquema e políticas por migração, com permissões explícitas em cada tabela. Transações e regras no banco manterão contagem de mesas, timestamps e eventos consistentes. Registrar a substituição do estado de demonstração pela persistência como atualização da regra de arquitetura atual.

1. **Isolamento por restaurante:** precisa existir uma tabela de vínculo entre usuários e restaurantes, por exemplo `restaurant_memberships`, com `user_id`, `restaurant_id` e `role`.
2. **RLS:** todas as tabelas operacionais devem ter políticas que impeçam um usuário de consultar ou alterar dados de outro restaurante.
3. **Histórico:** eventos não devem desaparecer quando uma reserva ou mesa for atualizada ou excluída.
4. **Status:** os campos de status precisam ter valores permitidos definidos, evitando estados inconsistentes.
5. **Demonstração:** precisamos garantir que os 20 registros de mesas e os dados atuais continuem disponíveis depois da migração.
