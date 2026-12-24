-- Correção de gabaritos e enunciados achada na varredura de 22/12/2026.
-- NÃO foi executada em produção. Rodar inteira no SQL Editor do Supabase.
-- Cada linha só muda se o valor ainda for o antigo. Se a conta não fechar, a transação inteira volta.
-- 38 gabaritos com fonte oficial e 9 enunciados com fórmula quebrada.
--
-- Fora daqui, por falta de gabarito oficial em mãos: EFOMM 2023. Resolvendo as questões, deu diferente do banco em
-- 1171 (B), 1172 (C), 1174 (A), 1177 (D), 1180 (E), 1181 (E) e 1182 (A).

begin;

create temporary table correcao_gabarito (id bigint primary key, antigo text not null, novo text not null) on commit drop;
insert into correcao_gabarito (id, antigo, novo) values
  -- Colégio Naval 2025: o banco usou o gabarito da Escola Naval 2025
  -- Fonte: https://arquivos.qconcursos.com/prova/arquivo_gabarito/144365/marinha-2025-colegio-naval-aluno-1-dia-gabarito.pdf (prova amarela)
  (679, 'B', 'E'),
  (680, 'A', 'D'),
  (682, 'E', 'A'),
  (683, 'C', 'B'),
  (684, 'B', 'E'),
  (685, 'D', 'A'),
  (686, 'C', 'D'),
  (687, 'D', 'B'),
  (688, 'C', 'E'),
  (690, 'E', 'C'),
  (691, 'B', 'ANULADA'),
  (692, 'A', 'C'),
  (693, 'D', 'A'),
  (694, 'A', 'C'),
  (695, 'D', 'C'),
  (697, 'D', 'B'),
  (698, 'A', 'ANULADA'),
  -- EFOMM 2025: o banco usou o gabarito da EFOMM 2026
  -- Fonte: https://militares.estrategia.com/portal/eventos/gabaritos/gabarito-efomm-2024-2025/ (prova verde)
  (1251, 'B', 'D'),
  (1252, 'E', 'D'),
  (1253, 'E', 'A'),
  (1255, 'ANULADA', 'A'),
  (1256, 'D', 'B'),
  (1259, 'D', 'C'),
  (1260, 'A', 'C'),
  (1261, 'C', 'E'),
  (1264, 'A', 'E'),
  (1265, 'E', 'A'),
  (1267, 'B', 'E'),
  (1268, 'C', 'D'),
  (1269, 'E', 'B'),
  -- EFOMM 2022: letras trocadas na leitura do gabarito
  -- Fonte: gabarito oficial da EFOMM 2022 (prova verde)
  (1142, 'ANULADA', 'B'),
  (1143, 'A', 'D'),
  (1144, 'E', 'D'),
  (1146, 'B', 'C'),
  (1148, 'C', 'B'),
  (1149, 'D', 'B'),
  (1150, 'A', 'C'),
  -- EFOMM 2024: questão anulada depois dos recursos
  -- Fonte: gabarito oficial da EFOMM 2024 (prova azul)
  (1215, 'C', 'ANULADA');

create temporary table correcao_texto (ordem serial, id bigint not null, antigo text not null, novo text not null) on commit drop;
insert into correcao_texto (id, antigo, novo) values
  (1776, 'Considere: B\hat{A}C', 'Considere: $B\hat{A}C'),
  (1608, 'com \{m, n\} \subset', 'com $\{m, n\} \subset'),
  (3234, '(D) \frac', '(D) $\frac'),
  (3234, '(E) \frac', '(E) $\frac'),
  (9475, ', \ldots$', ', $\ldots$'),
  (23068, '(a) (x, y)', '(a) $f(x, y)'),
  (23068, '(b) (x, y)', '(b) $f(x, y)'),
  (690, '(B) $-\infty, -2[$', '(B) $]-\infty, -2[$'),
  (690, '(E) $-\infty, -2]$', '(E) $]-\infty, -2]$'),
  (691, '$8,6666\dots = 2,2$
$4,3333\dots$', '$\frac{8,6666\dots}{4,3333\dots} = 2,2$'),
  (694, '{imlm}', '{lmlm}'),
  (697, '\sqrt[5]{x} + \sqrt[5]{y} = 3', '\sqrt[4]{x} + \sqrt[5]{y} = 3');

do $$
declare
  feitas integer;
  item record;
begin
  update public.questoes q set gabarito = c.novo
  from correcao_gabarito c
  where q.id = c.id and upper(trim(q.gabarito)) = c.antigo;
  get diagnostics feitas = row_count;
  if feitas <> 38 then
    raise exception 'Esperava mudar % gabaritos e mudaria %. Nada foi gravado.', 38, feitas;
  end if;

  for item in select * from correcao_texto order by ordem loop
    update public.questoes set enunciado = replace(enunciado, item.antigo, item.novo)
    where id = item.id and position(item.antigo in enunciado) > 0;
    get diagnostics feitas = row_count;
    if feitas <> 1 then
      raise exception 'O enunciado % não está como esperado. Nada foi gravado.', item.id;
    end if;
  end loop;
end $$;

-- Confira antes de fechar:
select q.id, q.banca, q.ano, c.antigo, q.gabarito as novo from public.questoes q join correcao_gabarito c using (id) order by q.id;

commit;
