'use strict';
/**
 * Regras de negócio dos agendamentos, separadas do servidor HTTP
 * para poderem ser testadas isoladamente.
 */

class ErroValidacao extends Error {
  constructor(mensagem, status = 400) {
    super(mensagem);
    this.status = status;
  }
}

function validarAgendamento(dados) {
  if (!dados || typeof dados !== 'object') throw new ErroValidacao('Corpo JSON inválido.');
  const { titulo, recurso, inicio, fim, responsavel } = dados;
  if (!titulo || typeof titulo !== 'string' || titulo.trim().length < 3)
    throw new ErroValidacao('Campo "titulo" é obrigatório (mín. 3 caracteres).');
  if (!recurso || typeof recurso !== 'string')
    throw new ErroValidacao('Campo "recurso" é obrigatório (ex.: sala, equipamento).');
  if (!responsavel || typeof responsavel !== 'string')
    throw new ErroValidacao('Campo "responsavel" é obrigatório.');
  const ini = new Date(inicio);
  const fimData = new Date(fim);
  if (Number.isNaN(ini.getTime())) throw new ErroValidacao('Campo "inicio" deve ser uma data ISO válida.');
  if (Number.isNaN(fimData.getTime())) throw new ErroValidacao('Campo "fim" deve ser uma data ISO válida.');
  if (fimData <= ini) throw new ErroValidacao('"fim" deve ser posterior a "inicio".');
  return {
    titulo: titulo.trim(),
    recurso: recurso.trim(),
    responsavel: responsavel.trim(),
    inicio: ini.toISOString(),
    fim: fimData.toISOString(),
  };
}

/** Dois intervalos [aIni,aFim) e [bIni,bFim) se sobrepõem? */
function sobrepoe(aIni, aFim, bIni, bFim) {
  return new Date(aIni) < new Date(bFim) && new Date(bIni) < new Date(aFim);
}

class RepositorioAgendamentos {
  constructor() {
    this.itens = new Map();
    this.proximoId = 1;
  }

  listar(filtros = {}) {
    let lista = [...this.itens.values()];
    if (filtros.recurso) lista = lista.filter((a) => a.recurso === filtros.recurso);
    if (filtros.responsavel) lista = lista.filter((a) => a.responsavel === filtros.responsavel);
    return lista.sort((a, b) => a.inicio.localeCompare(b.inicio));
  }

  obter(id) {
    return this.itens.get(Number(id)) || null;
  }

  criar(dados) {
    const agendamento = validarAgendamento(dados);
    this.#garantirSemConflito(agendamento);
    const registro = { id: this.proximoId++, ...agendamento, criadoEm: new Date().toISOString() };
    this.itens.set(registro.id, registro);
    return registro;
  }

  atualizar(id, dados) {
    const atual = this.obter(id);
    if (!atual) throw new ErroValidacao('Agendamento não encontrado.', 404);
    const agendamento = validarAgendamento({ ...atual, ...dados });
    this.#garantirSemConflito(agendamento, atual.id);
    const registro = { ...atual, ...agendamento, atualizadoEm: new Date().toISOString() };
    this.itens.set(registro.id, registro);
    return registro;
  }

  remover(id) {
    return this.itens.delete(Number(id));
  }

  #garantirSemConflito(candidato, ignorarId = null) {
    for (const outro of this.itens.values()) {
      if (outro.id === ignorarId) continue;
      if (outro.recurso !== candidato.recurso) continue;
      if (sobrepoe(candidato.inicio, candidato.fim, outro.inicio, outro.fim)) {
        throw new ErroValidacao(
          `Conflito: o recurso "${candidato.recurso}" já está reservado no horário (agendamento #${outro.id}).`,
          409,
        );
      }
    }
  }
}

module.exports = { RepositorioAgendamentos, validarAgendamento, sobrepoe, ErroValidacao };
