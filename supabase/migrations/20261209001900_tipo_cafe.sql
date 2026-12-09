-- Tipo de negócio "café" (café ou padaria): mesmo funcionamento do restaurante,
-- com o vocabulário do painel e os avisos falando "café".
alter table public.estabelecimentos drop constraint if exists estabelecimentos_tipo_negocio_check;
alter table public.estabelecimentos
  add constraint estabelecimentos_tipo_negocio_check
  check (tipo_negocio in ('restaurante', 'cafe', 'bar', 'pousada'));
