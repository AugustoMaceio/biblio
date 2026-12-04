-- UC03 Reservar Exemplar (feature 006-reservar-exemplar). Só índices, sem perda de dados.

-- FE05 e P-10: uma reserva ativa por usuário e obra.
CREATE UNIQUE INDEX ux_reserva_ativa ON reserva (usuario_id, obra_id)
  WHERE situacao IN ('AGUARDANDO','DISPONIVEL');

-- P-10: fila da obra por ordem de pedido.
CREATE INDEX ix_reserva_fila ON reserva (obra_id, data_reserva) WHERE situacao = 'AGUARDANDO';

-- P-07: rotina de expiração das reservas disponíveis.
CREATE INDEX ix_reserva_expiracao ON reserva (disponivel_ate) WHERE situacao = 'DISPONIVEL';
