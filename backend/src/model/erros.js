// Violação de regra de negócio ou fluxo de exceção do UC (FE01, FE02, FA01...).
export class RegraNegocioError extends Error {
  constructor(codigo, mensagem, { http = 422, ...extra } = {}) {
    super(mensagem);
    this.codigo = codigo;
    this.http = http;
    this.extra = extra;
  }
}

// FE05: SIGAA fora do ar, com erro ou sem resposta dentro do tempo-limite.
export class SigaaIndisponivelError extends Error {
  constructor(mensagem = 'Não foi possível consultar o SIGAA. Tente novamente.') {
    super(mensagem);
    this.codigo = 'FE05';
    this.http = 503;
    this.extra = {};
  }
}
