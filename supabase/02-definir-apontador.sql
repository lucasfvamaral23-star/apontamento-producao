-- Define quem é o APONTADOR (único usuário que registra as etapas).
-- 1) Crie o usuário antes em Authentication → Users → Add user (marque "Auto Confirm User").
-- 2) Troque o e-mail e o nome abaixo e rode.
update public.perfis
   set papel = 'apontador', nome = 'Nome do Apontador'
 where id = (select id from auth.users where email = 'apontador@empresa.com.br');

-- Para dar nome a um leitor:
-- update public.perfis set nome = 'Fulano (Gerência)' where id = (select id from auth.users where email = 'fulano@empresa.com.br');

-- Conferir:
select u.email, p.nome, p.papel from public.perfis p join auth.users u on u.id = p.id order by p.papel, u.email;
