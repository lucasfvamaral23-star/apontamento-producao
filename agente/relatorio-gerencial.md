# Engenheiro de Planejamento — agente Claude de relatório gerencial

Agente da Enigma Serviços que acompanha o avanço da produção e escreve a leitura gerencial.
Funciona de dois jeitos: **agendado** (por turno) e **sob demanda** (pedido no chat do Claude, ex.: “Engenheiro de Planejamento, como está a PRG-02 da Mineração Serra Azul?”).

## O que o agente faz em cada execução

1. Lê todas as peças: `GET {SUPABASE_URL}/rest/v1/pecas?select=*`
2. Calcula, por cliente / projeto / programação:
   - peças e peso total, % do peso concluído em cada etapa e % expedido;
   - peças com etapa atrasada (data prevista < hoje sem data real) e dias de atraso;
   - gargalo (etapa com mais peso parado esperando por ela);
   - previsão de expedição (datas previstas x ritmo real dos últimos 7 dias);
   - apontamentos feitos desde o relatório anterior.
3. Escreve um relatório curto em português (máx. ~25 linhas): situação geral, atrasos críticos, gargalo, previsão e 3 ações recomendadas.
4. Grava o relatório: `POST {SUPABASE_URL}/rest/v1/relatorios` com `{"escopo":"Geral","texto":"...","autor":"Engenheiro de Planejamento"}` — aparece na hora no app.
5. (Opcional) Envia o mesmo texto por e-mail para a gerência.

## Acesso que o agente precisa

- O endereço do projeto (`https://xxxx.supabase.co`) liberado na rede do ambiente do Claude.
- A **secret key / service_role key** do Supabase, salva pelo formulário seguro do Claude (nunca no chat, nunca no GitHub).

## Agendamento sugerido

Por turno, dias úteis: 7h40, 12h10 e 17h20 (horário de Brasília).
