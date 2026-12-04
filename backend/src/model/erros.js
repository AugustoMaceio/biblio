// Violação de regra de negócio ou fluxo de exceção do UC (FE01, FE02, FA01...).
export class RegraNegocioError extends Error {
  constructor(codigo, mensagem, { http = 422, ...extra } = {}) {
    super(mensagem);
    this.codigo = codigo;
    this.http = http;
    this.extra = extra;
  }
}

// SIGAA fora do ar, com erro ou sem resposta dentro do tempo-limite.
// O código é o FE de cada UC: FE05 no UC01, FE03 no UC03.
export class SigaaIndisponivelError extends Error {
  constructor(mensagem = 'Não foi possível consultar o SIGAA. Tente novamente.', codigo = 'FE05') {
    super(mensagem);
    this.codigo = codigo;
    this.http = 503;
    this.extra = {};
  }
}
