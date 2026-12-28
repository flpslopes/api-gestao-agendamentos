'use strict';
/**
 * API REST de agendamentos usando apenas o módulo http nativo do Node.js
 * (zero dependências). Autenticação simples por token Bearer.
 */
const http = require('node:http');
const { RepositorioAgendamentos, ErroValidacao } = require('./agendamentos');

const TOKEN = process.env.API_TOKEN || 'demo-token';

function enviarJson(res, status, corpo) {
  const texto = JSON.stringify(corpo);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(texto);
}

function lerCorpo(req) {
  return new Promise((resolve, reject) => {
    let dados = '';
    req.on('data', (trecho) => {
      dados += trecho;
      if (dados.length > 1_000_000) reject(new ErroValidacao('Corpo muito grande.', 413));
    });
    req.on('end', () => {
      if (!dados) return resolve({});
      try {
        resolve(JSON.parse(dados));
      } catch {
        reject(new ErroValidacao('JSON inválido no corpo da requisição.'));
      }
    });
    req.on('error', reject);
  });
}

function criarServidor(repositorio = new RepositorioAgendamentos()) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const partes = url.pathname.split('/').filter(Boolean);

    try {
      if (url.pathname === '/health' && req.method === 'GET') {
        return enviarJson(res, 200, { status: 'ok' });
      }

      // Autenticação por token em todas as rotas de agendamentos.
      if (req.headers.authorization !== `Bearer ${TOKEN}`) {
        return enviarJson(res, 401, { erro: 'Não autorizado. Envie Authorization: Bearer <token>.' });
      }

      if (partes[0] !== 'agendamentos' || partes.length > 2) {
        return enviarJson(res, 404, { erro: 'Rota não encontrada.' });
      }
      const id = partes[1];

      if (req.method === 'GET' && !id) {
        const filtros = {
          recurso: url.searchParams.get('recurso') || undefined,
          responsavel: url.searchParams.get('responsavel') || undefined,
        };
        return enviarJson(res, 200, { agendamentos: repositorio.listar(filtros) });
      }
      if (req.method === 'GET' && id) {
        const item = repositorio.obter(id);
        if (!item) return enviarJson(res, 404, { erro: 'Agendamento não encontrado.' });
        return enviarJson(res, 200, item);
      }
      if (req.method === 'POST' && !id) {
        const criado = repositorio.criar(await lerCorpo(req));
        return enviarJson(res, 201, criado);
      }
      if (req.method === 'PUT' && id) {
        return enviarJson(res, 200, repositorio.atualizar(id, await lerCorpo(req)));
      }
      if (req.method === 'DELETE' && id) {
        if (!repositorio.remover(id)) return enviarJson(res, 404, { erro: 'Agendamento não encontrado.' });
        res.writeHead(204);
        return res.end();
      }
      return enviarJson(res, 405, { erro: 'Método não permitido.' });
    } catch (erro) {
      const status = erro instanceof ErroValidacao ? erro.status : 500;
      return enviarJson(res, status, { erro: erro.message });
    }
  });
}

if (require.main === module) {
  const porta = Number(process.env.PORT || 3000);
  criarServidor().listen(porta, () => {
    console.log(`API de agendamentos em http://localhost:${porta} (token: ${TOKEN})`);
  });
}

module.exports = { criarServidor };
