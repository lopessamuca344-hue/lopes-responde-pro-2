# Privacidade, sigilo e proteção de documentos — Lopes Responde Pro

## Regras obrigatórias do produto
1. O aplicativo deve funcionar sem exigir acesso a mensagens privadas, arquivos pessoais, contatos ou dados internos das contas sociais do cliente.
2. Orientações, ideias, textos, calendários e materiais de divulgação devem ser produzidos com as informações que o próprio cliente fornecer voluntariamente.
3. Integrações com redes sociais devem solicitar consentimento explícito, granular e revogável, usar somente permissões estritamente necessárias e respeitar os termos oficiais de cada plataforma.
4. Não coletar nem consultar documentos pessoais por padrão. Se uma função exigir um documento, explicar a finalidade, pedir envio voluntário e limitar o tratamento àquela finalidade.
5. Documentos privados e conteúdo pessoal do cliente não podem ser exibidos ao Administrador Master, ao Administrador Ajudante, a divulgadores, testadores ou outros usuários. A administração deve ver somente dados operacionais mínimos e indicadores agregados, sem conteúdo documental.
6. Nenhum usuário, inclusive administrador, pode compartilhar ou divulgar documentos privados de outra pessoa. Não criar função de exportação administrativa de documentos privados.
7. Acesso técnico excepcional para segurança, suporte ou cumprimento de obrigação legal deve ser restrito, justificado, registrado, limitado no tempo e submetido a controles apropriados. Não prometer sigilo absoluto contra ordens legais válidas ou incidentes inevitáveis.
8. Não vender dados pessoais nem usá-los para publicidade direcionada sem base legal e transparência. Não compartilhar dados com terceiros, exceto operadores necessários ao serviço, integrações escolhidas pelo usuário ou hipóteses legalmente permitidas, sempre com informação clara.
9. Proteger dados em trânsito e em repouso, aplicar controle de acesso no servidor e no banco, segregação por usuário, políticas RLS, retenção mínima, exclusão quando cabível, backups protegidos e auditoria sem registrar conteúdo sensível.
10. Revogar tokens de integração quando o usuário desconectar uma rede ou retirar consentimento.

## Limites e transparência
- O sigilo deve valer também para o Administrador Master e para o Administrador Ajudante quanto ao conteúdo privado dos usuários.
- O proprietário pode administrar planos, pagamentos, permissões e métricas agregadas, mas isso não lhe dá acesso ao conteúdo privado de documentos ou mensagens.
- A empresa pode precisar tratar dados mínimos de conta, cobrança, prevenção a fraude e suporte. Isso não deve ser descrito como acesso a documentos privados.
- Nenhum sistema pode prometer sigilo absoluto em todas as circunstâncias; obrigações legais, incidentes de segurança e operadores técnicos precisam ser tratados na política de privacidade.
- Antes de lançamento, publicar política de privacidade e termos em linguagem clara, definir controlador/operadores, bases legais, prazos de retenção, canal de direitos dos titulares e plano de resposta a incidentes, em conformidade com a LGPD.

## Critérios de implementação e teste
- Testar que usuário A não consegue ler documentos ou mensagens do usuário B.
- Testar que Administrador Master e Ajudante não conseguem consultar conteúdo privado dos usuários por painel, API ou banco.
- Testar que nenhuma rota administrativa exporta arquivos privados.
- Verificar RLS e autorização server-side em todas as rotas de documentos e integrações.
- Testar revogação de consentimento e desconexão de integrações.
- Revisar logs, analytics, backups, suporte e provedores para impedir exposição indevida.

## Estado
Este documento registra requisitos de privacidade. Não comprova que os controles já estejam implementados. Eles precisam ser codificados, configurados e testados antes de anunciar o sigilo como garantido ou disponibilizar funções sensíveis em produção.
