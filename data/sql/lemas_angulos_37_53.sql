-- Seis lemas novos de ângulos notáveis: seno, cosseno e tangente de 37° e 53° (triângulo 3, 4, 5).
-- Executado em produção em 24/12/2026 (lemas 3001 a 3006). Só acrescenta linhas; rodar de novo não duplica.
begin;

-- O catálogo pode ter entrado com id escrito à mão: acerta o contador para o próximo id não bater em um que já existe.
select setval(pg_get_serial_sequence('public.lemmas', 'id'), (select max(id) from public.lemmas));

insert into public.lemmas (codigo, titulo, materia, topico, nivel, formula_latex, gatilho_reconhecimento, intuicao_prova) values
  ('LEMA-3001', 'Valor de seno de 37°', 'Trigonometria', 'Ângulos Notáveis', 'Fundamentos', '$$\sin 37^\circ \approx \frac{3}{5}$$', 'Aparece 37° num triângulo retângulo e o enunciado dá a hipotenusa ou o cateto oposto.', 'No triângulo de lados 3, 4 e 5, o ângulo oposto ao lado 3 mede cerca de 36,87°. Por isso o valor é aproximado.'),
  ('LEMA-3002', 'Valor de cosseno de 37°', 'Trigonometria', 'Ângulos Notáveis', 'Fundamentos', '$$\cos 37^\circ \approx \frac{4}{5}$$', 'Aparece 37° num triângulo retângulo e o enunciado dá a hipotenusa ou o cateto adjacente.', 'No triângulo de lados 3, 4 e 5, o lado 4 fica junto do ângulo de cerca de 36,87°. É o mesmo valor do seno de 53°, o complementar.'),
  ('LEMA-3003', 'Valor de tangente de 37°', 'Trigonometria', 'Ângulos Notáveis', 'Fundamentos', '$$\tan 37^\circ \approx \frac{3}{4}$$', 'Aparece 37° e o problema liga os dois catetos, como altura e distância no chão.', 'No triângulo de lados 3, 4 e 5, o cateto oposto ao ângulo de cerca de 36,87° é 3 e o adjacente é 4.'),
  ('LEMA-3004', 'Valor de seno de 53°', 'Trigonometria', 'Ângulos Notáveis', 'Fundamentos', '$$\sin 53^\circ \approx \frac{4}{5}$$', 'Aparece 53° num triângulo retângulo e o enunciado dá a hipotenusa ou o cateto oposto.', 'No triângulo de lados 3, 4 e 5, o ângulo oposto ao lado 4 mede cerca de 53,13°. Por isso o valor é aproximado.'),
  ('LEMA-3005', 'Valor de cosseno de 53°', 'Trigonometria', 'Ângulos Notáveis', 'Fundamentos', '$$\cos 53^\circ \approx \frac{3}{5}$$', 'Aparece 53° entre dois lados conhecidos, ou num triângulo retângulo com a hipotenusa ou o cateto adjacente.', 'No triângulo de lados 3, 4 e 5, o lado 3 fica junto do ângulo de cerca de 53,13°. É o mesmo valor do seno de 37°, o complementar.'),
  ('LEMA-3006', 'Valor de tangente de 53°', 'Trigonometria', 'Ângulos Notáveis', 'Fundamentos', '$$\tan 53^\circ \approx \frac{4}{3}$$', 'Aparece 53° e o problema liga os dois catetos, como um objeto e a sombra dele.', 'No triângulo de lados 3, 4 e 5, o cateto oposto ao ângulo de cerca de 53,13° é 4 e o adjacente é 3.')
on conflict (codigo) do nothing;

-- Se algum código já era de outro lema, nada é gravado.
do $confere$ begin
  if (select count(*) from public.lemmas where codigo between 'LEMA-3001' and 'LEMA-3006' and topico = 'Ângulos Notáveis' and titulo ~ '(37|53)°$') <> 6 then
    raise exception 'Os seis lemas não entraram como esperado';
  end if;
end $confere$;

commit;
